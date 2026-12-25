// Çağlar Arası · Yakın dövüş savurma izi
// Kılıç, gladyus, balta, bıçak ve enerji kılıcı savrulunca havada parlayan bir yay kalır.
// Yayın dış kenarı silahın gerçek erişimidir: oyuncu menzili savururken görür.
// İz dünyaya sabitlenir (göz ile birlikte dönmez), duvarların arkasında kalınca görünmez.
import * as THREE from 'three';

// rulo: savurma düzleminin eğimi (sağ üst → sol alt için +), yon: -1 sağdan sola, +1 soldan sağa
export const SAVURMA = {
  // kılıçlar ve balta: yukarıdan aşağı (dikeye yakın düzlem)
  kilic: { rulo: -1.3, yon: 1, renk: [1.05, 1.25, 1.7] },
  pala: { rulo: -1.18, yon: 1, renk: [1.15, 1.2, 1.45] },
  balta: { rulo: -1.22, yon: 1, renk: [1.7, 1.2, 0.7] },
  bicak: { rulo: 0.3, yon: -1, renk: [1.2, 1.3, 1.5] },
  enerjiKilici: { rulo: -1.34, yon: 1, renk: [0.3, 2.0, 3.0] },
};


const VS = /* glsl */`
uniform float uT0, uT1, uR, uW;
varying vec2 vUv;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
  vUv = uv;
  // gözün çevresinde, erişim yarıçapında silindirik şerit: birinci şahıstan yüzü görünür
  float th = mix(uT0, uT1, uv.x);
#ifdef ZEMIN
  // yerde erişim yayı: ince, düz şerit
  float r = uR + (uv.y - 0.5) * uW;
  vec3 p = vec3(sin(th) * r, 0.0, -cos(th) * r);
#else
  float w = uW * pow(sin(3.14159265 * uv.x), 0.65);
  float r = uR * (1.0 - 0.06 * (1.0 - uv.y));
  vec3 p = vec3(sin(th) * r, (uv.y * 2.0 - 1.0) * w, -cos(th) * r);
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  #include <logdepthbuf_vertex>
}`;
const FS = /* glsl */`
uniform vec3 uRenk;
uniform float uBas, uKuyruk, uGovde, uKenar;
varying vec2 vUv;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  float u = vUv.x, v = vUv.y;
  float d = uBas - u;
  if (d < 0.0) discard;
  float iz = 1.0 - clamp(d / uKuyruk, 0.0, 1.0);
  iz *= iz;
  float bas = 1.0 - smoothstep(0.0, 0.12, d);
  float c = 1.0 - abs(v * 2.0 - 1.0);           // şeridin ortası 1, kenarları 0
  float govde = pow(c, 1.6);
  float cizgi = smoothstep(0.72, 0.95, c);       // erişim çizgisi: ince, parlak öz
  float uc = smoothstep(0.0, 0.04, u) * (1.0 - smoothstep(0.96, 1.0, u));
  float a = (govde * (0.42 * iz + 0.95 * bas) * uGovde + cizgi * (0.35 + 0.7 * iz) * uKenar) * uc;
  gl_FragColor = vec4(uRenk, clamp(a, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function malzeme(zemin) {
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, defines: zemin ? { ZEMIN: 1 } : {},
    uniforms: {
      uT0: { value: 0 }, uT1: { value: 1 }, uR: { value: 2 }, uW: { value: 0.2 },
      uRenk: { value: new THREE.Color() }, uBas: { value: 0 }, uKuyruk: { value: 0.6 }, uGovde: { value: 1 }, uKenar: { value: 1 },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    polygonOffset: zemin, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
}

export class Savurmalar {
  constructor(sahne, sayi = 10) {
    this.liste = [];
    const geo = new THREE.PlaneGeometry(1, 1, 56, 8);
    const geoZ = new THREE.PlaneGeometry(1, 1, 48, 2);
    for (let i = 0; i < sayi; i++) {
      const kok = new THREE.Object3D(); kok.rotation.order = 'YXZ';
      const rulo = new THREE.Object3D(); kok.add(rulo);
      const mat = malzeme(false);
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5;
      rulo.add(m);
      kok.visible = false; sahne.add(kok);
      // yerdeki erişim yayı
      const zemin = new THREE.Mesh(geoZ, malzeme(true)); zemin.frustumCulled = false; zemin.renderOrder = 4;
      zemin.visible = false; sahne.add(zemin);
      this.liste.push({ kok, rulo, m, mat, zemin, aktif: false, t: 0, bekle: 0, sure: 0.1, son: 0.32 });
    }
    this.sira = 0;
  }

  // goz: [x,y,z] göz konumu; ayak: [x,y,z] zemin noktası; yaw/pitch bakış; id silah; y: silahın yakın dövüş ayarı
  ekle({ goz, ayak = null, yaw, pitch, id, y, bekle = 0, sure = 0.1 }) {
    const st = SAVURMA[id]; if (!st || !y) return;
    const s = this.liste[this.sira]; this.sira = (this.sira + 1) % this.liste.length;
    const R = y.menzil + 0.2, A = Math.min(1.25, y.aci + 0.3);
    s.kok.position.set(goz[0], goz[1], goz[2]);
    s.kok.rotation.set(Math.max(-0.9, Math.min(0.9, pitch)), yaw, 0);
    s.rulo.rotation.set(0, 0, st.rulo);
    // yayın merkezi omuz hizasında (gözün biraz altında): iz düz çizgi değil, kavisli görünür;
    // düzlem hafif eğik, böylece yayın ortası tam nişangâhtan geçer
    const h = 0.32;
    s.m.position.set(0, -h, 0);
    s.m.rotation.set(Math.asin(Math.min(0.9, h / R)), 0, 0);
    const U = s.mat.uniforms;
    U.uT0.value = st.yon < 0 ? A : -A; U.uT1.value = st.yon < 0 ? -A : A;
    U.uR.value = R; U.uW.value = R * 0.06; U.uRenk.value.setRGB(...st.renk);
    U.uBas.value = 0; U.uGovde.value = 1; U.uKenar.value = 1;
    // zemin yayı: yatay erişim (göğüs hizasındaki hedefe göre)
    s.zeminVar = !!ayak;
    if (ayak) {
      s.zemin.position.set(ayak[0], ayak[1] + 0.03, ayak[2]);
      s.zemin.rotation.set(0, yaw, 0);
      const Z = s.zemin.material.uniforms;
      Z.uT0.value = -A; Z.uT1.value = A; Z.uR.value = y.menzil + 0.3; Z.uW.value = 0.13;
      Z.uRenk.value.setRGB(st.renk[0] * 1.3, st.renk[1] * 1.3, st.renk[2] * 1.3);
      Z.uBas.value = 0; Z.uGovde.value = 0.9; Z.uKenar.value = 1; Z.uKuyruk.value = 2;
    }
    s.aktif = true; s.t = 0; s.bekle = bekle; s.sure = Math.max(0.06, sure); s.son = 0.34;
    s.kok.visible = false; s.zemin.visible = false;
  }

  adim(dt) {
    for (const s of this.liste) {
      if (!s.aktif) continue;
      if (s.bekle > 0) { s.bekle -= dt; continue; }
      s.kok.visible = true; s.zemin.visible = s.zeminVar;
      s.t += dt;
      const U = s.mat.uniforms, Z = s.zemin.material.uniforms;
      const k = s.t / s.sure;
      U.uBas.value = Math.min(1.6, k);
      Z.uBas.value = Math.min(1.2, k * 1.6); // yerdeki yay her iki uca hızla açılır
      if (k > 1) {
        const f = (s.t - s.sure) / s.son;
        U.uGovde.value = Math.max(0, 1 - f * 1.6);
        U.uKenar.value = Math.max(0, 1 - f);
        Z.uKenar.value = Math.max(0, 1 - f * 0.7); Z.uGovde.value = Math.max(0, 0.9 - f);
        if (f >= 1.4) { s.aktif = false; s.kok.visible = false; s.zemin.visible = false; }
      }
    }
  }

  temizle() { for (const s of this.liste) { s.aktif = false; s.kok.visible = false; s.zemin.visible = false; } }
}
