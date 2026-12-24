// Çağlar Arası · Son işlem: ışık taşması (bloom), ortam gölgesi (GTAO), renk ayarı ve kenar karartma
// Düşük kalitede kapalı (doğrudan çizim). Orta: bloom + renk. Yüksek: + ortam gölgesi, 4x kenar yumuşatma.
import * as THREE from 'three';
import { EffectComposer } from '../lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../lib/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../lib/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../lib/addons/postprocessing/OutputPass.js';
import { GTAOPass } from '../lib/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from '../lib/addons/postprocessing/ShaderPass.js';

const RenkAyari = {
  uniforms: { tDiffuse: { value: null }, kontrast: { value: 1.06 }, doygunluk: { value: 1.08 }, kenar: { value: 0.32 }, sicak: { value: 0.0 }, hasar: { value: 0.0 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float kontrast, doygunluk, kenar, sicak, hasar; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 r = c.rgb;
      float l = dot(r, vec3(0.2126, 0.7152, 0.0722));
      r = mix(vec3(l), r, doygunluk);
      r = (r - 0.5) * kontrast + 0.5;
      r += vec3(0.012, 0.004, -0.01) * sicak;
      vec2 d = vUv - 0.5; float v = 1.0 - dot(d, d) * kenar * 2.2;
      r *= clamp(v, 0.0, 1.0);
      r = mix(r, r * vec3(1.0, 0.55, 0.5), hasar * smoothstep(0.15, 0.75, length(d) * 1.4));
      gl_FragColor = vec4(clamp(r, 0.0, 1.0), c.a);
    }`,
};

export class SonIslem {
  constructor(renderer, sahne, kamera, elSahne, elKamera) {
    Object.assign(this, { renderer, sahne, kamera, elSahne, elKamera });
    this.kalite = null; this.composer = null;
  }

  kur(kalite) {
    if (this.kalite === kalite) return;
    this.kalite = kalite;
    this.composer?.dispose?.();
    this.composer = null;
    if (kalite === 'dusuk') return;
    const r = this.renderer, pr = r.getPixelRatio(), w = innerWidth, h = innerHeight;
    const hedef = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: kalite === 'yuksek' ? 4 : 2 });
    const c = new EffectComposer(r, hedef);
    this.dunyaGecis = new RenderPass(this.sahne, this.kamera);
    c.addPass(this.dunyaGecis);
    if (kalite === 'yuksek') {
      const ao = new GTAOPass(this.sahne, this.kamera, w, h);
      ao.blendIntensity = 0.85;
      ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 12, distanceFallOff: 1.0 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      this.ao = ao;
      c.addPass(ao);
    } else this.ao = null;
    this.elGecis = new RenderPass(this.elSahne, this.elKamera);
    this.elGecis.clear = false; this.elGecis.clearDepth = true;
    c.addPass(this.elGecis);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.42, 0.55, 0.82);
    c.addPass(this.bloom);
    c.addPass(new OutputPass());
    this.renk = new ShaderPass(RenkAyari);
    c.addPass(this.renk);
    this.composer = c;
    this.boyut(w, h);
  }

  boyut(w, h) {
    if (!this.composer) return;
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.ao?.setSize(w, h);
  }

  // dunya: oyun sahnesi; elGoster: birinci şahıs silahı çizilsin mi
  ciz(elGoster, { hasar = 0, sicak = 0 } = {}) {
    const r = this.renderer;
    if (!this.composer) {
      r.clear(); r.render(this.sahne, this.kamera);
      if (elGoster) { r.clearDepth(); r.render(this.elSahne, this.elKamera); }
      return;
    }
    this.elGecis.enabled = !!elGoster;
    this.renk.uniforms.hasar.value = hasar;
    this.renk.uniforms.sicak.value = sicak;
    this.composer.render();
  }
}
