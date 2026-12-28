// What a storm looks like: haze, dimmer light and drops, flakes or dust around the camera. How far everybody sees is decided in sim/weather.js.
import * as THREE from 'three';

// near, far: share of the normal fog distances in a full storm. tint, mix: colour of the haze and how much of it. dim: loss of sunlight.
// n: pieces, size, fall and wind in metres per second, streak: length of a drop, glow: share of glowing embers, flash: lightning.
const LOOK = {
  sand: { near: 0.05, far: 0.42, tint: 0xc99a62, mix: 0.75, dim: 0.5, n: 2600, size: 0.32, fall: 1.2, wind: 30, color: 0xe2b880, alpha: 0.5, streak: 1.3 },
  snow: { near: 0.05, far: 0.5, tint: 0xd9e4ec, mix: 0.7, dim: 0.35, n: 3200, size: 0.26, fall: 6, wind: 9, color: 0xffffff, alpha: 0.95 },
  rain: { near: 0.25, far: 0.62, tint: 0x6d7680, mix: 0.6, dim: 0.5, n: 3400, size: 0.05, fall: 44, wind: 6, color: 0xc4d4e4, alpha: 0.38, streak: 1.5, flash: 0.07 },
  ash: { near: 0.12, far: 0.5, tint: 0x4a332e, mix: 0.6, dim: 0.35, n: 2200, size: 0.24, fall: 3.2, wind: 5, color: 0x8a807c, alpha: 0.8, glow: 0.14 },
  fog: { near: 0.02, far: 0.4, tint: 0xccdade, mix: 0.8, dim: 0.35, n: 0 },
};
const BOX = 46;
const COMMON = `uniform float time,level; uniform vec3 eye,drift; attribute vec4 seed; varying float vA; varying float vHot;
  vec3 place(){ vec3 p=seed.xyz*${BOX.toFixed(1)}+drift*time*(.75+.5*seed.w); p.x+=sin(time*.9+seed.w*40.)*.8; p.z+=cos(time*.7+seed.w*60.)*.8; p=mod(p-eye,${BOX.toFixed(1)})-${(BOX / 2).toFixed(1)}; vA=step(fract(seed.w*17.),level)*(1.-smoothstep(${(BOX * 0.32).toFixed(1)},${(BOX / 2).toFixed(1)},length(p))); return p+eye; }`;

export class Weather {
  constructor(scene, world, light) {
    this.w = world; this.light = light; this.flash = 0; this.level = world.weather.level; this.time = 0; const k = (this.look = LOOK[world.weather.kind] || null), sky = world.map.sky;
    this.fog = scene.fog; this.base = { near: sky.near ?? 150, far: sky.far ?? 620, color: new THREE.Color(sky.fog), sun: light.sun.intensity, hemi: light.hemi.intensity }; this.color = new THREE.Color();
    if (!k) return; this.tint = new THREE.Color(k.tint); if (!k.n) return;
    const streak = !!k.streak, n = k.n, per = streak ? 2 : 1, seed = new Float32Array(n * per * 4), end = new Float32Array(n * per);
    for (let i = 0; i < n; i++) { const s = [Math.random(), Math.random(), Math.random(), Math.random()]; for (let j = 0; j < per; j++) { seed.set(s, (i * per + j) * 4); end[i * per + j] = j; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4)); g.setAttribute('end', new THREE.BufferAttribute(end, 1)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * per * 3), 3));
    const a = 0.6, drift = new THREE.Vector3(Math.cos(a) * k.wind, -k.fall, Math.sin(a) * k.wind), dir = drift.clone().normalize();
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, level: { value: 0 }, eye: { value: new THREE.Vector3() }, drift: { value: drift }, dir: { value: dir.multiplyScalar(k.streak || 0) }, scale: { value: 700 }, color: { value: new THREE.Color(k.color) }, alpha: { value: k.alpha }, glow: { value: k.glow || 0 } },
      vertexShader: `${COMMON} attribute float end; uniform vec3 dir; uniform float scale,glow; void main(){ vec3 p=place()+dir*end; vHot=step(seed.w,glow); vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(${k.size.toFixed(2)}*(.6+.8*seed.y)*scale/max(.5,-mv.z),1.,26.); }`,
      fragmentShader: `varying float vA,vHot; uniform vec3 color; uniform float alpha; void main(){ float a=vA*alpha; ${streak ? '' : 'float d=length(gl_PointCoord-.5)*2.; a*=smoothstep(1.,.3,d);'} if(a<.01) discard; gl_FragColor=vec4(mix(color,vec3(3.,.9,.2),vHot),a); }` });
    this.drops = new (streak ? THREE.LineSegments : THREE.Points)(g, mat); this.drops.frustumCulled = false; this.drops.renderOrder = 4; this.drops.userData.own = true; scene.add(this.drops);
  }
  // sky: uniforms of the sky dome, scale: pixels per metre at distance one.
  update(dt, camera, sky, scale) {
    const k = this.look, B = this.base, L = this.light; this.time += dt; if (!k) return;
    const want = this.w.weather.level; this.level += (want - this.level) * Math.min(1, dt * 2); const v = this.level;
    this.color.copy(B.color).lerp(this.tint, k.mix * v); this.fog.color.copy(this.color); this.fog.near = B.near * (1 + (k.near - 1) * v); this.fog.far = B.far * (1 + (k.far - 1) * v);
    if (k.flash && v > 0.6) { if (Math.random() < dt * k.flash) { this.flash = 1; this.onFlash && this.onFlash(); } } this.flash = Math.max(0, this.flash - dt * 3.2); const bolt = this.flash > 0 ? this.flash * (0.5 + 0.5 * Math.sin(this.time * 60)) : 0;
    L.sun.intensity = B.sun * (1 - k.dim * v); L.hemi.intensity = B.hemi * (1 - k.dim * 0.25 * v) + bolt * 2.4; sky.haze.value.copy(this.color); sky.mist.value = v * 0.92; sky.flash.value = bolt * 0.6;
    const d = this.drops; if (!d) return; d.visible = v > 0.02; if (!d.visible) return; const u = d.material.uniforms; u.time.value = this.time; u.level.value = v; u.eye.value.copy(camera.position); u.scale.value = scale;
  }
}
