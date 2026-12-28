// Pooled visual effects. Nothing here allocates scene objects during play.
import * as THREE from 'three';
import { surface, follow } from './surface.js';
import { Marks } from './marks.js';

// look: turn, seed, age from 0 to 1, kind (0 puff, 1 spark drawn out along its flight, 2 muzzle flash)
const VERT = `attribute float size; attribute vec4 tint, look; attribute vec3 vel; varying vec4 vTint, vLook; varying vec3 vDir; uniform float scale;
void main(){ vTint=tint; vLook=look; vec4 mv=modelViewMatrix*vec4(position,1.); float z=max(.5,-mv.z), px=size*scale/z; gl_Position=projectionMatrix*mv; vDir=vec3(cos(look.x),sin(look.x),1.);
#ifdef FINE
if(look.w>.5&&look.w<1.5){ vec2 d=(modelViewMatrix*vec4(vel,0.)).xy*.045; float l=length(d); vDir=vec3(l>1e-4?d/l:vec2(1.,0.),px/(px+l*scale/z)); px+=l*scale/z; } else { vTint.a*=smoothstep(.4,4.5,-mv.z); vec4 q=projectionMatrix*vec4(mv.xy,min(-.35,mv.z+size*.55),1.); gl_Position.z=q.z/q.w*gl_Position.w; } // counts as nearer than it is, so the ground does not cut a straight line through it
#endif
gl_PointSize=min(px,520.); }`;
const FRAG = `varying vec4 vTint, vLook; varying vec3 vDir; uniform sampler2D detail; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float d=length(p), a; vec3 c=vTint.rgb;
#ifdef FINE
p.y=-p.y; vec2 q=vec2(dot(p,vDir.xy),dot(p,vec2(-vDir.y,vDir.x)));
if(vLook.w>1.5){ float t=atan(q.y,q.x), r=.3+.7*pow(abs(cos(t*2.5)),5.); a=smoothstep(1.,.1,d/r); c*=.8+1.2*smoothstep(.45,0.,d); }
else if(vLook.w>.5){ a=smoothstep(1.,.25,abs(q.y)/vDir.z)*smoothstep(1.,.55,abs(q.x))*(.35+.65*smoothstep(-1.,.6,q.x)); }
else { float n=texture2D(detail,q*.13+vLook.y).a*.62+texture2D(detail,q*.3+vLook.yx*.37).r*.38, body=1.-d+(n-.5)*1.5-vLook.z*.22; a=smoothstep(0.,.5,body)*smoothstep(1.,.78,d);
  #ifdef GLOW
  c*=mix(vec3(.75,.42,.3),vec3(1.15,1.1,1.),smoothstep(.15,.85,body*(1.-vLook.z*.5)));
  #else
  c*=.72+.42*dot(p,vec2(-.35,.75))*(1.-d*.4)+n*.5;
  #endif
}
#else
a=smoothstep(1.,.15,d);
#endif
a*=vTint.a; if(a<.004) discard; gl_FragColor=vec4(c,a); }`;

class Particles {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0; this.p = [];
    const g = (this.geo = new THREE.BufferGeometry());
    this.additive = additive; this.pos = new Float32Array(max * 3); this.look = new Float32Array(max * 4); this.vel = new Float32Array(max * 3); this.tint = new Float32Array(max * 4); this.size = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('tint', new THREE.BufferAttribute(this.tint, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('look', new THREE.BufferAttribute(this.look, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('vel', new THREE.BufferAttribute(this.vel, 3).setUsage(THREE.DynamicDrawUsage));
    this.mat = follow(new THREE.ShaderMaterial({ defines: additive ? { GLOW: '' } : {}, vertexShader: VERT, fragmentShader: FRAG, uniforms: { scale: { value: 700 }, detail: surface.map }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    const m = new THREE.Points(g, this.mat); m.frustumCulled = false; m.renderOrder = additive ? 3 : 2; m.userData.own = true; scene.add(m);
    for (let i = 0; i < max; i++) this.p.push({});
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag = 1, grav = 0, kind = this.additive && grav >= 16 ? 1 : 0) {
    const q = this.p[this.n < this.max ? this.n++ : (Math.random() * this.max) | 0];
    q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.t = 0; q.life = life; q.s0 = s0; q.s1 = s1; q.r = r; q.g = g; q.b = b; q.a = a; q.drag = drag; q.grav = grav; q.kind = kind; q.turn = Math.random() * 6.28; q.spin = (Math.random() - 0.5) * 1.6; q.seed = Math.random();
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i]; q.t += dt;
      if (q.t >= q.life) { this.p[i] = this.p[--this.n]; this.p[this.n] = q; i--; continue; }
      const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy = q.vy * k - q.grav * dt; q.vz *= k;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      const f = q.t / q.life, j = i * 3, l = i * 4;
      this.pos[j] = q.x; this.pos[j + 1] = q.y; this.pos[j + 2] = q.z; this.size[i] = q.s0 + (q.s1 - q.s0) * Math.sqrt(f);
      this.tint[l] = q.r; this.tint[l + 1] = q.g; this.tint[l + 2] = q.b; this.tint[l + 3] = q.a * (1 - f) * Math.min(1, f * 12 + 0.3);
      this.look[l] = q.turn + q.spin * q.t; this.look[l + 1] = q.seed; this.look[l + 2] = f; this.look[l + 3] = q.kind; this.vel[j] = q.vx; this.vel[j + 1] = q.vy; this.vel[j + 2] = q.vz;
    }
    this.geo.setDrawRange(0, this.n);
    for (const a of Object.values(this.geo.attributes)) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
  }
}

const rnd = (a) => (Math.random() - 0.5) * 2 * a;
const STYLE = { autocannon: [3, 1.6, 0.6, 0.13, 3], plasma: [0.8, 2.6, 3, 0.5, 2.6], missile: [3, 1.5, 0.5, 0.25, 1.6], railgun: [1.4, 2.6, 3.2, 0.3, 1], mortar: [2.8, 1.7, 0.7, 0.42, 1], raptorCannon: [3, 1.4, 0.5, 0.2, 3.4], towerGun: [3, 2, 0.7, 0.12, 2.6], baseGun: [3, 1.3, 0.5, 0.26, 4], baseMissile: [3, 1.5, 0.5, 0.3, 2], towerPlasma: [0.8, 2.6, 3, 0.62, 2.4], towerMissile: [3, 1.5, 0.5, 0.3, 2], flak: [3, 2.2, 1, 0.1, 2.2],
  titanCannon: [3, 1.3, 0.4, 0.34, 4.4], viperGun: [3, 2.1, 0.8, 0.1, 2.4], viperMissile: [3, 1.5, 0.5, 0.22, 1.5], phantomGun: [2.6, 1.2, 3, 0.15, 3.6], phantomMissile: [3, 1.5, 0.5, 0.26, 2], siegeCannon: [3, 1.6, 0.6, 0.5, 1.6], dreadCannon: [3, 1.1, 0.35, 0.46, 5], dreadGun: [3, 1.8, 0.6, 0.13, 2.6], repairGun: [3, 2, 0.7, 0.09, 1.8], droneGun: [2.6, 0.9, 0.6, 0.07, 3] };
const TRAIL = new Set(['baseMissile', 'missile', 'towerMissile', 'viperMissile', 'phantomMissile', 'siegeCannon']), BLAST = { mortar: 0.75, siegeCannon: 0.95, dreadCannon: 0.65 };
const COOL = new Set(['plasma', 'towerPlasma', 'railgun']); // blue impacts
const BLUE = [0.6, 1.8, 3.4];

// A torn piece of plate.
function shard() { const g = new THREE.IcosahedronGeometry(0.42), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.5 * Math.abs(Math.sin(x * 31 + y * 17 + z * 23)); p.setXYZ(i, x * k * 1.15, y * k * 0.5, z * k * 0.8); } g.computeVertexNormals(); return g; }
const BRASS = new Set(['autocannon', 'raptorCannon', 'titanCannon', 'towerGun', 'dreadGun', 'viperGun']), SOOT = 0x2c2a29; // weapons that throw out cases

export class Effects {
  // ground: colour of the soil, dust has it too. terrain: for marks on the ground
  constructor(scene, ground = 0xc79a63, terrain = null) {
    this.terrain = terrain; this.marks = terrain && new Marks(scene, terrain);
    this.scene = scene; this.dustColor = [ground >> 16 & 255, ground >> 8 & 255, ground & 255].map((v) => (v / 255) * 0.95); this.soil = this.dustColor.map((v) => v * 0.82);
    this.smoke = new Particles(scene, 1400, false);
    this.fire = new Particles(scene, 1800, true);
    this.shots = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 320);
    this.shots.frustumCulled = false; this.shots.setColorAt(0, new THREE.Color()); this.shots.userData.own = true; scene.add(this.shots);
    this.debris = new THREE.InstancedMesh(shard(), new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.4, flatShading: true }), 160); this.debris.setColorAt(0, new THREE.Color());
    this.debris.frustumCulled = false; this.debris.castShadow = true; this.debris.userData.own = true; scene.add(this.debris); this.chunks = [];
    // A fixed set of lights: changing the light count would recompile every shader.
    this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffa050, 0, 60, 1.6); scene.add(l); return l; });
    this.rings = [0, 1, 2, 3].map(() => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.visible = false; m.userData.own = true; scene.add(m); return { m, t: 1, life: 1, r: 1 };
    });
    this.beams = [0, 1, 2, 3].map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.visible = false; m.frustumCulled = false; m.userData.own = true; scene.add(m); return { m, t: 1 };
    });
    this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.dir = new THREE.Vector3();
  }
  flash(x, y, z, power, color = 0xffa050) { const l = this.lights.reduce((a, b) => (a.intensity < b.intensity ? a : b)); l.position.set(x, y, z); l.intensity = power; l.color.set(color); }
  ring(x, y, z, r, life, color) { const q = this.rings.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b)); q.t = 0; q.life = life; q.r = r; q.m.visible = true; q.m.position.set(x, y + 0.4, z); q.m.material.color.set(color).multiplyScalar(2); }

  beam(e) {
    const q = this.beams.reduce((a, b) => (a.t > b.t ? a : b)), len = Math.hypot(e.tx - e.x, e.ty - e.y, e.tz - e.z); q.t = 0; q.len = len; q.m.visible = true;
    q.m.position.set((e.x + e.tx) / 2, (e.y + e.ty) / 2, (e.z + e.tz) / 2); q.m.lookAt(e.tx, e.ty, e.tz); q.m.material.color.setRGB(1.2, 2.4, 3.2);
    for (let d = 2; d < len; d += 4) { const k = d / len; this.fire.add(e.x + (e.tx - e.x) * k, e.y + (e.ty - e.y) * k, e.z + (e.tz - e.z) * k, rnd(1.5), rnd(1.5), rnd(1.5), 0.5, 0.7, 0.1, 0.8, 1.8, 2.8, 0.7, 1); }
  }
  slash(e) {
    this.flash(e.x, e.y, e.z, 160, 0xff8050); this.fire.add(e.x, e.y, e.z, 0, 0, 0, 0.16, 5, 7, 3, 1.4, 0.7, 0.9);
    for (let i = 0; i < 26; i++) this.fire.add(e.x, e.y, e.z, rnd(20), Math.random() * 16, rnd(20), 0.3 + Math.random() * 0.35, 0.8, 0.1, 3, 1.7, 0.7, 1, 1.2, 24);
  }

  muzzle(e) {
    const s = STYLE[e.weapon], c = e.team === 1 ? BLUE : s, big = s[3] > 0.18 ? 1.8 : 1;
    this.fire.add(e.x, e.y, e.z, e.dx * 4, e.dy * 4, e.dz * 4, 0.07, 2.6 * big, 1.5 * big, c[0], c[1], c[2], 1, 1, 0, 2); this.fire.add(e.x + e.dx * big, e.y + e.dy * big, e.z + e.dz * big, e.dx * 6, e.dy * 6, e.dz * 6, 0.06, 1.3 * big, 0.8 * big, c[0], c[1], c[2], 0.8);
    if (BRASS.has(e.weapon) && this.chunks.length < 90) { const k = 3 + Math.random() * 2.5; this.chunks.push({ x: e.x - e.dx * 1.6, y: e.y + 0.1, z: e.z - e.dz * 1.6, vx: -e.dz * k, vy: 3.5 + Math.random() * 2, vz: e.dx * k, r: Math.random() * 6, w: 9 + rnd(9), s: big > 1 ? 0.62 : 0.34, t: 1.6, brass: true }); }
    if (big > 1) { for (let i = 0; i < 4; i++) this.smoke.add(e.x, e.y, e.z, e.dx * 7 + rnd(1.5), rnd(1) + 0.6, e.dz * 7 + rnd(1.5), 0.8, 1, 3.4, 0.6, 0.55, 0.5, 0.3, 3); this.flash(e.x, e.y, e.z, 90, e.team === 1 ? 0x60b0ff : 0xffa050); }
  }
  impact(e) {
    const s = STYLE[e.weapon], heavy = s[3] > 0.18, n = heavy ? 12 : 4;
    if (BLAST[e.weapon]) this.explosion(e.x, e.y, e.z, BLAST[e.weapon]);
    if (e.water) { this.splash(e.x, e.y, e.z, heavy ? 1.6 : 0.6); return; }
    if (e.shield) { for (let i = 0; i < 6; i++) this.fire.add(e.x, e.y, e.z, rnd(8), rnd(8), rnd(8), 0.35, 1.4, 0.3, 0.6, 1.6, 3, 0.9, 3); return; }
    const c = COOL.has(e.weapon) ? s : [3, 1.6, 0.5];
    for (let i = 0; i < n; i++) this.fire.add(e.x, e.y, e.z, rnd(14), Math.random() * 13, rnd(14), 0.25 + Math.random() * 0.3, 0.7, 0.1, c[0], c[1], c[2], 1, 1.5, 22);
    this.fire.add(e.x, e.y, e.z, 0, 0, 0, 0.14, heavy ? 6 : 2, heavy ? 8 : 2.5, c[0], c[1], c[2], 0.8);
    for (let i = 0; i < (heavy ? 7 : 1); i++) this.smoke.add(e.x, e.y + 0.4, e.z, rnd(3.5), 1 + Math.random() * 3, rnd(3.5), 0.8 + Math.random() * 0.7, 1.2, heavy ? 5 : 2.4, ...(e.ground ? this.soil : [0.3, 0.28, 0.27]), 0.45, 2);
    if (heavy && e.ground && this.marks) this.marks.put('burn', e.x, e.z, Math.random() * 6, 3.4, 3.4);
    if (heavy) this.flash(e.x, e.y + 1, e.z, 120, COOL.has(e.weapon) ? 0x50d0ff : 0xffa050);
  }
  explosion(x, y, z, s = 1) {
    this.flash(x, y + 3, z, 500 * s); if (this.marks && s > 0.4 && y - this.terrain.height(x, z) < 5) this.marks.put('burn', x, z, Math.random() * 6, 11 * s, 11 * s);
    for (let i = 0; i < 26 * s; i++) this.fire.add(x + rnd(1.5 * s), y + rnd(s), z + rnd(1.5 * s), rnd(13 * s), 2 + Math.random() * 12 * s, rnd(13 * s), 0.35 + Math.random() * 0.5, 4 * s, 7 * s, 2.6, 0.9 + Math.random() * 0.6, 0.2, 0.75, 3.2);
    for (let i = 0; i < 22 * s; i++) this.fire.add(x, y, z, rnd(34 * s), Math.random() * 28 * s, rnd(34 * s), 0.6 + Math.random() * 0.7, 0.8, 0.1, 3, 1.7, 0.5, 1, 1, 26);
    for (let i = 0; i < 20 * s; i++) this.smoke.add(x + rnd(2 * s), y + 1, z + rnd(2 * s), rnd(7 * s), 2 + Math.random() * 7 * s, rnd(7 * s), 1.6 + Math.random() * 1.8, 3 * s, 11 * s, 0.16, 0.14, 0.13, 0.6, 1.6);
    for (let i = 0; i < 9 * s && this.chunks.length < 160; i++) this.chunks.push({ x, y: y + 1, z, vx: rnd(17 * s), vy: 8 + Math.random() * 17, vz: rnd(17 * s), r: Math.random() * 6, w: rnd(9), s: (0.6 + Math.random() * 1.5) * Math.sqrt(s), t: 5 });
    this.ring(x, y, z, 13 * s, 0.5, 0xffb060);
  }
  dust(x, y, z, n, s = 1) { for (let i = 0; i < n; i++) this.smoke.add(x + rnd(s), y + 0.3, z + rnd(s), rnd(2.5), 0.5 + Math.random() * 1.5, rnd(2.5), 0.7 + Math.random() * 0.6, 1, 3.6 * s, ...this.dustColor, 0.3, 2); }
  trail(x, y, z) { this.smoke.add(x, y, z, rnd(0.6), 0.4, rnd(0.6), 0.7, 0.6, 2.2, 0.75, 0.72, 0.7, 0.35, 1); }
  splash(x, y, z, s = 1) { // a shell or a wreck hits the water
    for (let i = 0; i < 12 * s; i++) this.smoke.add(x + rnd(0.6 * s), y + 0.2, z + rnd(0.6 * s), rnd(3 * s), 5 + Math.random() * 8 * Math.sqrt(s), rnd(3 * s), 0.7 + Math.random() * 0.5, 0.7, 1.8 * s, 0.82, 0.92, 0.95, 0.5, 0.8, 18);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; this.smoke.add(x + Math.cos(a) * s, y + 0.1, z + Math.sin(a) * s, Math.cos(a) * 5 * s, 0.2, Math.sin(a) * 5 * s, 0.8, 0.8, 2.6 * s, 0.85, 0.94, 0.96, 0.3, 2.5); }
  }
  spark(x, y, z, n = 6) { for (let i = 0; i < n; i++) this.fire.add(x, y, z, rnd(7), 1 + Math.random() * 7, rnd(7), 0.3 + Math.random() * 0.3, 0.55, 0.1, 2.8, 2.4, 1.6, 1, 1, 20); }
  rubble(x, y, z, n, color) { for (let i = 0; i < n && this.chunks.length < 160; i++) this.chunks.push({ x: x + rnd(1.5), y, z: z + rnd(1.5), vx: rnd(8), vy: 3 + Math.random() * 8, vz: rnd(8), r: Math.random() * 6, w: rnd(7), s: 0.6 + Math.random() * 1.2, t: 4, color }); }
  plume(x, y, z, s, fire) { // a burning building: a tall dark column with flames at its foot
    const g = fire > 0.3 ? 0.07 : 0.2;
    this.smoke.add(x + rnd(s), y, z + rnd(s), rnd(1) + 1.6, 4.5 + Math.random() * 3.5, rnd(1), 2.6 + Math.random() * 1.6, 1.8 * s, 7 * s, g, g * 0.95, g * 0.95, fire > 0.3 ? 0.72 : 0.42, 0.35);
    if (Math.random() < fire) for (let i = 0; i < 3; i++) this.fire.add(x + rnd(s * 1.2), y - 0.5 * s, z + rnd(s * 1.2), rnd(0.8), 2.5 + Math.random() * 4, rnd(0.8), 0.55 + Math.random() * 0.35, 2.6 * s, 0.3, 2.8, 0.95, 0.2, 0.75, 0.8);
  }
  burn(x, y, z, s, fire = 0.6) { // continuous damage smoke
    this.smoke.add(x + rnd(s), y, z + rnd(s), rnd(0.8) + 1.2, 3 + Math.random() * 3, rnd(0.8), 1.8 + Math.random(), 1.4 * s, 5 * s, 0.13, 0.12, 0.12, 0.45, 0.5);
    if (Math.random() < fire) this.fire.add(x + rnd(s), y, z + rnd(s), rnd(0.6), 2 + Math.random() * 3, rnd(0.6), 0.5, 1.6 * s, 0.4, 2.4, 0.9, 0.2, 0.6, 1);
  }

  update(dt, w, alpha, terrain, pixelScale) {
    this.smoke.mat.uniforms.scale.value = this.fire.mat.uniforms.scale.value = pixelScale;
    this.smoke.update(dt); this.fire.update(dt);
    const o = this.o; let n = 0;
    for (const p of w.projectiles) {
      if (n >= 320) break;
      const s = STYLE[p.weapon];
      o.position.set(p.px + (p.x - p.px) * alpha, p.py + (p.y - p.py) * alpha, p.pz + (p.z - p.pz) * alpha);
      o.lookAt(o.position.x + p.vx, o.position.y + p.vy, o.position.z + p.vz); o.scale.set(s[3], s[3], s[4]); o.updateMatrix();
      this.shots.setMatrixAt(n, o.matrix);
      const c = p.team === 1 ? BLUE : s; this.shots.setColorAt(n, this.c.setRGB(c[0], c[1], c[2])); n++;
      if (TRAIL.has(p.weapon) && Math.random() < dt * 60) this.trail(o.position.x, o.position.y, o.position.z);
    }
    this.shots.count = n; this.shots.instanceMatrix.needsUpdate = true; this.shots.instanceColor.needsUpdate = true;
    n = 0;
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const c = this.chunks[i]; c.t -= dt; if (c.t <= 0) { this.chunks.splice(i, 1); continue; }
      c.vy -= 26 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += c.w * dt;
      const g = terrain.height(c.x, c.z) + 0.2; if (c.y < g) { c.y = g; c.vy *= -0.3; c.vx *= 0.5; c.vz *= 0.5; c.w *= 0.5; }
      o.position.set(c.x, c.y, c.z); o.rotation.set(c.r, c.r * 0.7, 0); const k = c.s * Math.min(1, c.t); if (c.brass) o.scale.set(k * 0.55, k * 1.1, k * 1.5); else o.scale.setScalar(k); o.updateMatrix(); this.debris.setColorAt(n, this.c.setHex(c.brass ? 0xd9a441 : c.color ?? SOOT)); this.debris.setMatrixAt(n++, o.matrix);
    }
    this.debris.count = n; this.debris.instanceMatrix.needsUpdate = this.debris.instanceColor.needsUpdate = true;
    for (const b of this.beams) { if (!b.m.visible) continue; b.t += dt; const f = b.t / 0.35; if (f >= 1) { b.m.visible = false; continue; } const s = 0.34 * (1 - f) + 0.03; b.m.scale.set(s, s, b.len); b.m.material.opacity = 1 - f; }
    for (const l of this.lights) l.intensity *= Math.exp(-11 * dt);
    for (const r of this.rings) { if (!r.m.visible) continue; r.t += dt; const f = r.t / r.life; if (f >= 1) { r.m.visible = false; continue; } r.m.scale.setScalar(Math.max(0.1, r.r * Math.sqrt(f))); r.m.material.opacity = 1 - f; }
  }
}
