// Draws a World. Only reads simulation state, never changes it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaftPass } from './shafts.js';
import { ScenePass, finishPass } from './picture.js';
import { surface, setDetail } from './surface.js';
import { STRUCTURES, SHIELD, MELEE, REPAIR, UNITS } from '../config.js';
import { siteState } from '../sim/capture.js';
import { stageOf, powered } from '../sim/base.js';
import { wrap, seenBy } from '../sim/combat.js';
import { createModel, toWreck, PALETTE, bodyMat, glowMat } from './models.js';
import { damaged } from './damage.js';
import { Scenery } from './scenery.js';
import { buildTerrain, buildIce, buildFlora, buildHorizon, Hazards } from './ground.js';
import { buildBlocks } from './blocks.js';
import { Weather } from './weather.js';
import { Effects } from './effects.js';

export const QUALITY = {
  // detail: fine surfaces, shade: soft shade where things touch
  low: { ratio: 0.8, shadow: 0, bloom: false, shafts: false, detail: false, shade: false }, medium: { ratio: 1, shadow: 1024, bloom: true, shafts: true, detail: true, shade: false }, high: { ratio: 1.5, shadow: 2048, bloom: true, shafts: true, detail: true, shade: true },
};
const lerp = (a, b, t) => a + (b - a) * t, lerpA = (a, b, t) => a + wrap(b - a) * t;
const SYMBOLS = { neutral: new THREE.OctahedronGeometry(1.5), player: new THREE.ConeGeometry(1.7, 2.6, 3), enemy: new THREE.TorusGeometry(1.4, 0.4, 5, 6) }; // above every site
const walk0 = (speed) => Math.min(1, speed / 3); // 0 standing still, 1 on the move
const STATE_COLOR = { neutral: 0xffd27a, player: 0xff4a35, enemy: 0x46a8ff, contested: 0xffffff, disabled: 0x777777 };

const ALARM = new THREE.OctahedronGeometry(0.5), ALARM_MAT = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.25, 0.12) });
// Per second and stage: smoke puffs, share of them with flames, sparks, small explosions, share of the time the lights are out.
const STAGES = [null, { smoke: 1.4, fire: 0, spark: 1.1, blast: 0, dark: 0 }, { smoke: 5, fire: 0.1, spark: 2, blast: 0, dark: 0.18 }, { smoke: 11, fire: 0.7, spark: 2, blast: 0, dark: 0.45 }, { smoke: 15, fire: 0.95, spark: 3.5, blast: 0.5, dark: 0.75 }, { smoke: 7, fire: 0.5, spark: 0, blast: 0, dark: 1 }];

export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1500);
    this.cam = { yaw: Math.PI, pitch: 0.12, dist: 15, d: 15, fov: 62, shake: 0, top: false, topK: 0, reach: 35, lift: 0 };
    this.anchor = { x: 0, y: 0, z: 0, side: 0 }; // point the camera pivots around
    this.composer = null; this.quality = 'high'; this.time = 0;
    addEventListener('resize', () => this.resize());
  }

  setWorld(world) {
    this.w = world; this.finale = null; this.finales = []; this.focus = new THREE.Vector3(world.mech.x, world.mech.y, world.mech.z);
    if (this.scene) this.free(this.scene, this.sun);
    const s = (this.scene = new THREE.Scene()), sky = world.map.sky;
    s.fog = new THREE.Fog(sky.fog, sky.near ?? 150, sky.far ?? 620); this.sunDir = new THREE.Vector3(...(sky.dir || [-0.55, 0.62, 0.42])).normalize();
    surface.dust.value.set(world.map.colors.sand);
    this.buildSky(sky); buildTerrain(s, world.terrain); buildIce(s, world.terrain); buildFlora(s, world); this.blocks = buildBlocks(s, world);
    this.sun = new THREE.DirectionalLight(sky.sun, sky.power ?? 3.1); this.hemi = new THREE.HemisphereLight(...(sky.hemi || [0x9fc0e0, 0x8a6440, 0.9]));
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.35;
    Object.assign(this.sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 420 });
    s.add(this.sun, this.sun.target, this.hemi);
    this.fx = new Effects(s, world.map.colors.sand, world.terrain); this.nodes = new Map(); this.wrecks = []; this.chains = []; this.sites = new Map(); this.domes = [];
    for (const f of world.factions) this.domes.push(this.buildDome(f.hq, SHIELD.radius, SHIELD.radius));
    this.fields = world.factions.flatMap((f) => f.barriers.map((b) => ({ b, m: this.buildDome(b, b.radius, b.height) }))); this.scenery = new Scenery(s, world, this.fx); buildHorizon(s, world, this.scenery.wave);
    this.hazards = new Hazards(s, world, this.fx); this.weather = new Weather(s, world, { sun: this.sun, hemi: this.hemi }); this.weather.onFlash = () => this.onThunder && this.onThunder();
    for (const site of world.sites) this.sites.set(site.id, this.buildSiteMarker(site));
    this.setQuality(this.quality);
  }

  // Gives the memory of the graphics card back. Models are shared by all battles, only what is marked as own goes away with its scene.
  free(scene, sun) {
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.userData.own) { o.geometry.dispose(); for (const k of ['map', 'normalMap', 'emissiveMap']) if (o.material[k]) o.material[k].dispose(); o.material.dispose(); }
    });
    sun.dispose();
  }

  buildSky(sky) {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(sky.top) }, hor: { value: new THREE.Color(sky.horizon) }, sun: { value: this.sunDir }, disc: { value: new THREE.Color(sky.sun) }, haze: { value: new THREE.Color(sky.fog) }, mist: { value: 0 }, flash: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,hor,sun,disc,haze; uniform float mist,flash;
        float r(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float q(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec3 n=normalize(d); float h=max(n.y,0.); vec3 c=mix(hor,top,pow(h,.55)); float s=max(dot(n,sun),0.);
        vec2 p=n.xz/(h+.12); float k=q(p*1.1)*.5+q(p*2.3+7.)*.3+q(p*5.1+3.)*.2; c=mix(c,mix(hor,disc,.35)*1.08,smoothstep(.52,.86,k)*smoothstep(.02,.3,h)*.55); // thin clouds
        c+=disc*vec3(1.,.8,.55)*(pow(s,8.)*.25+pow(s,900.)*8.)*(1.-mist); c=mix(c,haze,max(mist*(1.-h*.45),smoothstep(.14,0.,h)*.96))+flash*vec3(.7,.8,1.); gl_FragColor=vec4(c,1.); }`,
    });
    const m = (this.sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 14), mat)); m.userData.own = true; m.frustumCulled = false; this.scene.add(m);
    // Metal needs something to reflect.
    const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 14), mat));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(49, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: sky.ground ?? 0x9a7248 })); ground.position.y = -2; env.add(ground);
    const pm = new THREE.PMREMGenerator(this.r); if (this.envRT) this.envRT.dispose();
    this.envRT = pm.fromScene(env, 0.03); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = 0.55; pm.dispose(); for (const o of env.children) o.geometry.dispose(); ground.material.dispose();
  }

  buildDome(hq, radius, height) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { color: { value: new THREE.Color(PALETTE[hq.team].glow) }, power: { value: 1 }, hit: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 n,v,p; void main(){ p=position; vec4 mv=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-mv.xyz; gl_Position=projectionMatrix*mv; }',
      fragmentShader: `varying vec3 n,v,p; uniform vec3 color; uniform float power,hit,time;
        void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.5); vec2 g=abs(fract(vec2(atan(p.z,p.x)*5.1,p.y*.32+time*.06))-.5); float l=smoothstep(.46,.5,max(g.x,g.y));
        gl_FragColor=vec4(color*(f*.55+l*.16+hit*.5),(.25+.6*power)*(f+l*.4+hit*.35+.03)); }`,
    }));
    m.position.set(hq.x, hq.y, hq.z); m.scale.y = height / radius; m.userData.own = true; m.renderOrder = 1; this.scene.add(m); return m;
  }

  buildSiteMarker(site) {
    const zone = STRUCTURES[site.type].zone, g = new THREE.Group(), y = 0.18;
    const mat = () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(zone - 0.5, zone, 64).rotateX(-Math.PI / 2), mat());
    const prog = new THREE.Mesh(new THREE.RingGeometry(zone - 2, zone - 0.8, 96).rotateX(-Math.PI / 2), mat()); prog.material.opacity = 0.9;
    const holo = new THREE.Mesh(SYMBOLS.neutral, new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.9 }));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.6, 60, 12, 1, true), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    ring.position.y = y; prog.position.y = y + 0.03; holo.position.y = STRUCTURES[site.type].height + 4.5; beam.position.y = 30 + holo.position.y;
    g.add(ring, prog, holo, beam); g.children.forEach((c) => (c.userData.own = true)); g.position.set(site.x, site.y, site.z); this.scene.add(g);
    return { g, ring, prog, holo, beam, wake: 9 };
  }

  setQuality(q) {
    this.quality = q; const s = QUALITY[q]; setDetail(s.detail); if (this.fx) this.fx.marks.mesh.visible = s.detail;
    this.r.shadowMap.enabled = !!s.shadow;
    if (this.sun) { this.sun.castShadow = !!s.shadow; if (s.shadow) { this.sun.shadow.mapSize.set(s.shadow, s.shadow); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } } }
    if (this.composer) { for (const p of this.composer.passes) p.dispose(); this.composer.dispose(); } this.shafts = null; // the passes own pictures as large as the screen
    this.composer = new EffectComposer(this.r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.composer.addPass(new ScenePass(this.scene, this.camera, { samples: q === 'low' ? 0 : 4, shade: s.shade }));
    if (s.shafts && this.w) { const sky = this.w.map.sky; this.shafts = new ShaftPass(this.camera, this.sunDir, sky.sun, sky.shafts ?? 1.4); this.composer.addPass(this.shafts); }
    if (s.bloom) this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.5, 1.05));
    this.composer.addPass(finishPass());
    this.resize();
  }
  resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), ratio = Math.min(devicePixelRatio, 2) >= QUALITY[this.quality].ratio ? QUALITY[this.quality].ratio : devicePixelRatio;
    this.r.setPixelRatio(ratio); this.r.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(ratio); this.composer.setSize(w, h); }
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  node(e) {
    let n = this.nodes.get(e.id);
    const look = (e.disabled ? 'off' : e.team) + e.type;
    if (n && n.look === look) return n;
    if (n) this.scene.remove(n.root);
    const root = createModel(e.type, e.team === -1 ? -1 : e.team), get = (k) => root.getObjectByName(k);
    n = { root, look, turret: get('turret'), spin: get('spin'), crane: get('crane'), burn: 0, recoil: 0, phase: 0, build: null };
    if (e.kind === 'unit') {
      const kids = root.children, all = (k) => kids.filter((o) => o.name.startsWith(k)); Object.assign(n, { gun: get('gun'), tail: get('tail'), arm: get('arm'), rotors: all('rotor'), braces: all('brace'), barrels: ['barrel', 'barrelL', 'barrelR'].map(get).filter(Boolean) });
      n.barrels.forEach((b) => { b.userData.z = b.position.z; });
    }
    if (e.type === 'mech') n.rig = { body: get('body'), torso: get('torso'), armL: get('armL'), armR: get('armR'), blade: get('blade'), wingL: get('wingL'), wingR: get('wingR'), legs: ['L', 'R'].map((s) => { const t = get('thigh' + s), sh = t.getObjectByName('shin'); return { thigh: t, shin: sh, foot: sh.getObjectByName('foot') }; }) };
    if (e.kind === 'structure') { // remember the intact shapes: damage stages swap them and the lights fail one by one
      n.stage = 0; n.solid = []; n.lights = []; root.traverse((o) => { if (!o.isMesh) return; if (o.material === bodyMat) n.solid.push([o, o.geometry]); else if (o.material === glowMat) n.lights.push(o); });
      if (!e.siteName) { n.alarm = new THREE.Mesh(ALARM, ALARM_MAT); n.alarm.position.y = e.type === 'hq' ? 21.5 : e.height + 1; n.alarm.scale.setScalar(e.type === 'hq' ? 2 : 1); n.alarm.visible = false; root.add(n.alarm); }
    }
    if (e.disabled) toWreck(root);
    this.scene.add(root); this.nodes.set(e.id, n); return n;
  }

  // World events become effects. The returned value is unused; audio and HUD read the same events.
  handle(ev) {
    const fx = this.fx, m = this.w.mech, near = (x, z, r) => Math.max(0, 1 - Math.hypot(x - m.x, z - m.z) / r);
    const jolt = (v, r) => { this.cam.shake = Math.max(this.cam.shake, ev.team ? v * near(ev.x, ev.z, r) : v); }; // what our own mech does is felt in full, the enemy's only from close by
    switch (ev.type) {
      case 'fire': { fx.muzzle(ev); const n = this.nodes.get(ev.src), src = n && this.w.byId.get(ev.src), d = src && UNITS[src.type]; if (n && !(d && d.second && d.second.weapon === ev.weapon)) n.recoil = 1; if (ev.src === m.id && ev.weapon !== 'autocannon' && ev.weapon !== 'missile') this.cam.shake = Math.max(this.cam.shake, 0.3); break; }
      case 'impact': fx.impact(ev); break;
      case 'destroyed': this.onDestroyed(ev, near); break;
      case 'deployed': { const u = this.w.byId.get(ev.id); if (u && !seenBy(this.w, 0, u)) break; } fx.ring(ev.x, ev.y, ev.z, 9, 0.9, PALETTE[ev.team].glow); fx.dust(ev.x, ev.y, ev.z, 14, 3); break;
      case 'captured': this.sites.get(ev.site).wake = 0; fx.ring(ev.x, ev.y, ev.z, 34, 1.4, PALETTE[ev.team].glow); break;
      case 'ability': fx.ring(ev.x, ev.y, ev.z, 21, 0.6, ev.team ? 0xa0d0ff : 0xffc090); fx.ring(ev.x, ev.y + 1.5, ev.z, 17, 0.45, ev.team ? 0x4090ff : 0xff7040); fx.dust(ev.x, ev.y, ev.z, 50, 7); fx.flash(ev.x, ev.y + 3, ev.z, 500); jolt(0.8, 60); break;
      case 'rebuilt': { const n = this.nodes.get(ev.id); if (n) { this.scene.remove(n.root); this.nodes.delete(ev.id); } fx.ring(ev.x, ev.y, ev.z, 20, 1.2, PALETTE[ev.team].glow); break; } // a new model replaces the ruin
      case 'refitted': fx.ring(ev.x, ev.y, ev.z, 14, 1, PALETTE[ev.team].glow); break;
      case 'beam': fx.beam(ev); break;
      case 'meleeHit': fx.slash(ev); jolt(0.6, 25); break;
      case 'melee': fx.dust(ev.x, ev.y, ev.z, 8, 1.6); break;
      case 'land': fx.dust(ev.x, ev.y, ev.z, 16, 2); jolt(0.4, 30); break;
      case 'mechHit': if (ev.team === 0) this.cam.shake = Math.max(this.cam.shake, Math.min(0.5, ev.dmg / 60)); break;
      case 'blast': fx.explosion(ev.x, ev.y, ev.z, ev.radius / 10); fx.ring(ev.x, ev.y, ev.z, ev.radius * 1.2, 0.6, 0xffa040); this.cam.shake = Math.max(this.cam.shake, near(ev.x, ev.z, 80) * 1.1); break;
      case 'propDestroyed': this.scenery.destroyed(ev); if (ev.prop === 'bridge') this.cam.shake = Math.max(this.cam.shake, near(ev.x, ev.z, 110)); break;
      case 'stage': { // plates come off
        const e = this.w.byId.get(ev.id), r = e ? e.radius * 0.7 : 4, h = e ? e.height : 4;
        for (let i = 0; i < ev.stage; i++) { const a = Math.random() * 6.28; fx.explosion(ev.x + Math.cos(a) * r, ev.y + h * (0.3 + Math.random() * 0.5), ev.z + Math.sin(a) * r, 0.35 + ev.stage * 0.12); }
        fx.rubble(ev.x, ev.y + h * 0.6, ev.z, 3 + ev.stage * 2, 0x4a4642); break;
      }
      case 'barrierDown': fx.ring(ev.x, ev.y, ev.z, 9, 0.8, 0x80d0ff); fx.spark(ev.x, ev.y + 3, ev.z, 16); break;
      case 'backOnline': fx.ring(ev.x, ev.y, ev.z, ev.unit === 'barrier' ? 9 : 18, 1, PALETTE[ev.team].glow); break;
      case 'shieldDown': fx.explosion(ev.x, ev.y + 20, ev.z, 1.5); fx.ring(ev.x, ev.y, ev.z, 40, 1.2, 0x80d0ff); break;
      case 'transform': fx.dust(ev.x, ev.y, ev.z, 14, 2.5); break;
      case 'erupt': this.hazards.erupt(ev); this.cam.shake = Math.max(this.cam.shake, near(ev.x, ev.z, 95)); break;
      case 'respawn': fx.ring(ev.x, ev.y, ev.z, 12, 1, PALETTE[ev.team].glow); break;
    }
  }
  onDestroyed(ev, near) {
    const d = UNITS[ev.unit], big = ev.unit === 'hq' ? 4 : ev.kind === 'structure' ? 2 : d ? Math.max(0.6, d.radius / 3.1) * 1.1 : 1.1;
    if (ev.unit === 'barrier') { this.fx.ring(ev.x, ev.y, ev.z, 11, 0.7, 0x80d0ff); this.fx.spark(ev.x, ev.y + 4, ev.z, 30); return; }
    this.fx.explosion(ev.x, ev.y + 2, ev.z, big); if (ev.unit === 'dreadnought') this.chains.push({ x: ev.x, y: ev.y, z: ev.z, t: 0, next: 0.3 }); this.cam.shake = Math.max(this.cam.shake, near(ev.x, ev.z, 90) * big * 0.7);
    const n = this.nodes.get(ev.id); if (!n) return; n.root.visible = true;
    if (ev.kind === 'unit' || ev.kind === 'mech') { toWreck(n.root); this.nodes.delete(ev.id); this.wrecks.push({ n, t: 0, vy: ev.air ? 1 : 9, spin: (Math.random() - 0.5) * 5, air: ev.air, vx: ev.vx * 0.6, vz: ev.vz * 0.6, size: d ? d.radius / 3.1 : 1 }); }
    if (ev.unit === 'hq') { this.finales.push({ x: ev.x, y: ev.y, z: ev.z, t: 0, next: 0, n }); this.finale ||= this.finales[0]; toWreck(n.root); }
    else if (ev.kind === 'structure' && !this.w.byId.get(ev.id).alive) { // comes down, in the end low enough to see over
      toWreck(n.root); n.dead = true; n.fall = 0; n.lean = (Math.random() - 0.5) * 0.3; n.low = Math.min(0.42, 3.4 / STRUCTURES[ev.unit].height); if (n.alarm) n.alarm.visible = false; this.fx.dust(ev.x, ev.y, ev.z, 40, 5);
    }
  }

  sync(dt, alpha) {
    const w = this.w; this.time += dt; surface.time.value = this.time;
    for (const e of w.entities) {
      if (!e.alive && e.kind !== 'structure') continue;
      const n = this.node(e), r = n.root;
      if (e.kind !== 'structure') { r.visible = seenBy(w, 0, e); if (!r.visible) continue; } // fog of war: nobody on our side can see it
      if (e.kind !== 'structure') {
        r.position.set(lerp(e.px, e.x, alpha), lerp(e.py, e.y, alpha), lerp(e.pz, e.z, alpha));
        if (e.kind === 'mech') this.poseMech(e, n, dt, alpha); else if (e.cls === 'air') this.poseAir(e, n, dt, alpha); else this.poseTank(e, n, dt, alpha);
      } else {
        r.position.set(e.x, e.y, e.z); r.rotation.y = e.yaw;
        if (e.project || (e.repair > 0 && w.time - e.lastHit > REPAIR.structureDelay)) this.weld(e, dt);
        if (n.dead) { this.collapse(e, n, dt); this.wear(e, n, 5, dt); continue; }
        if (n.turret) n.turret.visible = !(e.project && e.project.kind === 'refit'); // the old gun is taken down first
        if (n.turret && !e.disabled) {
          n.turret.rotation.y = lerpA(e.pturretYaw, e.turretYaw, alpha) - e.yaw;
          // Start-up after a capture: the gun rises out of the mast and turns once while the lights come on.
          const v = this.sites.get(e.id), k = v ? Math.min(1, v.wake / 1.8) : 1; if (n.baseY === undefined) n.baseY = n.turret.position.y;
          n.turret.position.y = n.baseY - (1 - k) ** 2 * 2.6; if (k < 1) n.turret.rotation.y += (1 - k) ** 2 * 6.28;
        }
        if (n.spin && e.alive) n.spin.rotation.y += dt * (e.type === 'hq' ? 0.7 : 1.8);
        if (e.type === 'factory') this.poseFactory(e, n);
      }
      // Buildings go through five stages of damage, vehicles just smoke and burn.
      if (e.kind === 'structure') { if (e.type !== 'barrier') this.wear(e, n, stageOf(e), dt); }
      else {
        const f = e.hp / e.maxHp, bad = f < 0.25 ? 1 : f < 0.5 ? 0.55 : 0;
        if (bad && (n.burn -= dt) <= 0) { n.burn = 0.16 / bad; this.fx.burn(r.position.x, e.y + e.height * 0.6, r.position.z, 0.7); }
      }
      if (n.recoil > 0) n.recoil = Math.max(0, n.recoil - dt * 5);
    }
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const k = this.wrecks[i]; k.t += dt;
      if (k.air) { this.crash(k, dt); continue; }
      const t = k.n.turret || (k.n.rig && k.n.rig.torso);
      if (t && k.t < 6) { k.vy -= 24 * dt; t.position.y = Math.max(k.n.rig ? 0.6 : 0.9, t.position.y + k.vy * dt); if (t.position.y > 1) { t.rotation.y += k.spin * dt; t.rotation.z += k.spin * 0.25 * dt; } }
      if (k.t < 7 && Math.random() < dt * 5) this.fx.burn(k.n.root.position.x, k.n.root.position.y + 1.4, k.n.root.position.z, 0.8 * k.size);
      if (k.t > 9) k.n.root.position.y -= dt * 0.7;
      if (k.t > 14) { this.scene.remove(k.n.root); this.wrecks.splice(i, 1); }
    }
    for (let i = this.chains.length - 1; i >= 0; i--) { // the Dreadnought goes down in a series of blasts
      const q = this.chains[i]; q.t += dt; q.next -= dt; if (q.next <= 0) { q.next = 0.28; this.fx.explosion(q.x + (Math.random() - 0.5) * 11, q.y + 2 + Math.random() * 5, q.z + (Math.random() - 0.5) * 11, 1.3); const m = w.mech; this.cam.shake = Math.max(this.cam.shake, 0.6 * Math.max(0, 1 - Math.hypot(q.x - m.x, q.z - m.z) / 120)); }
      if (q.t > 2.6) { this.fx.ring(q.x, q.y, q.z, 38, 1.2, 0xffb060); this.fx.explosion(q.x, q.y + 3, q.z, 2.6); this.chains.splice(i, 1); }
    }
    w.factions.forEach((f, i) => {
      const d = this.domes[i], u = d.material.uniforms, on = f.hq.alive && f.hq.shield > 0; d.visible = on; if (!on) return;
      u.power.value = f.hq.shield / SHIELD.max; u.hit.value = Math.max(0, 1 - (w.time - f.hq.shieldHit) * 5) * 0.5; u.time.value = this.time;
    });
    for (const { b, m } of this.fields) { m.visible = b.alive && !b.disabled; if (!m.visible) continue; const u = m.material.uniforms; u.power.value = b.hp / b.maxHp; u.hit.value = Math.max(0, 1 - (w.time - b.lastHit) * 5) * 0.7; u.time.value = this.time; }
    for (const s of w.sites) {
      const v = this.sites.get(s.id), st = siteState(s), blink = st === 'contested' && Math.sin(this.time * 12) > 0;
      const c = blink ? 0xff9030 : STATE_COLOR[st]; v.ring.material.color.set(c); v.holo.material.color.set(c).multiplyScalar(1.6); v.beam.material.color.set(c);
      v.holo.rotation.y += dt * (s.progress > 0 ? 5 : 1.2); v.holo.scale.setScalar(1 + s.progress * 0.8);
      v.holo.geometry = SYMBOLS[s.team === 0 ? 'player' : s.team === 1 ? 'enemy' : 'neutral'];
      if (v.wake < 1.8) { v.wake += dt; const k = v.wake / 1.8, a = v.wake * 9, q = s.team === 0 ? [3, 0.8, 0.4] : [0.5, 1.6, 3.2]; v.beam.material.opacity = 0.1 + 0.5 * (1 - k); for (const o of [0, 2.1, 4.2]) this.fx.fire.add(s.x + Math.cos(a + o) * (s.radius + 1), s.y + k * (s.height + 3), s.z + Math.sin(a + o) * (s.radius + 1), 0, 1, 0, 0.6, 1.4, 0.2, q[0], q[1], q[2], 0.9, 0.5); }
      else v.beam.material.opacity = 0.1;
      for (const link of w.mechs) if (s.mechCap[link.team] && link.alive && !s.contested && seenBy(w, 0, link) && Math.random() < dt * 45) { // energy flows from the mech into the mast
        const tx = s.x - link.x, ty = s.y + s.height * 0.7 - link.y - 4, tz = s.z - link.z; this.fx.fire.add(link.x, link.y + 4, link.z, tx * 1.7, ty * 1.7 + 3, tz * 1.7, 0.6, 1.1, 0.4, ...(link.team ? [0.5, 1.6, 3.2] : [3, 0.9, 0.45]), 0.9, 0.05, 5);
      }
      v.prog.visible = s.progress > 0; if (s.progress > 0) { v.prog.geometry.setDrawRange(0, Math.ceil(s.progress * 96) * 6); v.prog.material.color.set(s.capTeam === 0 ? 0xff4a35 : 0x46a8ff); }
      if (s.progress > 0 && Math.random() < dt * 22) { const a = Math.random() * 6.28, z = STRUCTURES[s.type].zone, q = s.capTeam === 0 ? [3, 0.8, 0.4] : [0.5, 1.6, 3.2]; this.fx.fire.add(s.x + Math.cos(a) * z, s.y + 0.5, s.z + Math.sin(a) * z, -Math.cos(a) * z, 8, -Math.sin(a) * z, 0.9, 1, 0.3, q[0], q[1], q[2], 0.9, 0.1); }
    }
    for (const f of this.finales) this.updateFinale(f, dt); if (this.finales[1] && this.finales[0].t > 3.2) this.finale = this.finales[1]; // a draw: show both headquarters
    this.scenery.update(dt, this.focus); this.hazards.update(dt, this.time, this.focus); this.blocks.update(dt, this.time);
    const m = this.nodes.get(w.mech.id); if (m) this.focus = m.root.position;
    this.updateCamera(dt);
    const f = this.focus; this.sun.target.position.set(Math.round(f.x / 4) * 4, 0, Math.round(f.z / 4) * 4); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 200);
    this.sky.position.copy(this.camera.position); const scale = (this.r.domElement.height / 2) / Math.tan((this.camera.fov * Math.PI) / 360);
    this.weather.update(dt, this.camera, this.sky.material.uniforms, scale); this.fx.update(dt, w, alpha, w.terrain, scale);
  }

  poseTank(e, n, dt, alpha) {
    const d = UNITS[e.type], r = n.root, t = this.w.terrain, s = Math.sin(e.yaw), c = Math.cos(e.yaw), L = d.radius * 0.84, W = d.radius * 0.58, big = d.radius / 3.1, h = (a, b) => t.height(e.x + s * a + c * b, e.z + c * a - s * b);
    const pitch = Math.atan2(h(-L, 0) - h(L, 0), 2 * L), roll = Math.atan2(h(0, W) - h(0, -W), 2 * W), k = Math.min(1, dt * 8 / big), ease = Math.min(1, dt * 5);
    // The hull follows the ground (lie). On top of it the springs work: braking dips the nose, a shot pushes the hull away from the gun.
    const lie = (n.lie ??= { x: pitch, z: roll, nod: 0, sway: 0, slow: e.speed }), ty = lerpA(e.pturretYaw, e.turretYaw, alpha), q = Math.min(1, dt * 7), kick = n.recoil * 0.055 / big, to = ty - lerpA(e.pyaw, e.yaw, alpha), lag = lie.slow - e.speed;
    lie.x += (pitch - lie.x) * k; lie.z += (roll - lie.z) * k; lie.slow += (e.speed - lie.slow) * Math.min(1, dt * 3.5); lie.nod += (Math.max(-0.08, Math.min(0.08, lag * 0.014)) / big - Math.cos(to) * kick - lie.nod) * q; lie.sway += (Math.sin(to) * kick - lie.sway) * q;
    r.rotation.order = 'YXZ'; r.rotation.y = lerpA(e.pyaw, e.yaw, alpha); r.rotation.x = lie.x + lie.nod; r.rotation.z = lie.z + lie.sway;
    n.turret.rotation.y = ty - r.rotation.y;
    n.barrels.forEach((b, i) => { b.position.z = b.userData.z - (n.barrels.length > 1 && (e.arm > 0) !== (i === 0) ? 0 : n.recoil) * 0.7 * big; });
    if (n.gun) n.gun.rotation.y = lerpA(e.pgunYaw, e.gunYaw, alpha) - ty;
    for (const b of n.braces) b.rotation.z = b.userData.side * lerp(1.25, -0.42, e.braced); // stabilisers fold out before the first shot
    if (n.arm) { const p = e.mending && this.w.alive(e.patient), want = p ? Math.atan2(p.x - e.x, p.z - e.z) - r.rotation.y : Math.PI; n.arm.rotation.y = lerpA(n.arm.rotation.y, want, ease); n.arm.rotation.x += ((p ? Math.sin(this.time * 9) * 0.06 : -0.35) - n.arm.rotation.x) * ease; if (p) this.weldBeam(e, p, dt); }
    r.scale.setScalar(Math.min(1, 0.3 + (this.w.time - e.bornAt) * 1.1));
    n.run = (n.run || 0) + Math.abs(e.speed) * dt; if (n.run > d.radius * 0.62) { n.run = 0; if (Math.hypot(e.x - this.focus.x, e.z - this.focus.z) < 150) this.fx.marks.put('track', e.x - s * d.radius * 0.5, e.z - c * d.radius * 0.5, r.rotation.y, d.radius * 1.7, d.radius * 0.7); }
    if (Math.abs(e.speed) > Math.min(4, d.speed * 0.5) && Math.random() < dt * 9 * big) { const x = e.x - s * d.radius + c * (Math.random() - 0.5) * d.radius, z = e.z - c * d.radius - s * (Math.random() - 0.5) * d.radius, y = t.surface(e.x, e.z); if (y > t.height(e.x, e.z) + 0.1) this.fx.splash(x, y, z, 0.35 * big); else this.fx.dust(x, e.y, z, 1, 1.3 * big); } // spray in the ford
    if (e.type === 'dreadnought') { // the ground trembles
      const m = this.w.mech, near = Math.max(0, 1 - Math.hypot(e.x - m.x, e.z - m.z) / 70); if (Math.abs(e.speed) > 1 && near > 0) this.cam.shake = Math.max(this.cam.shake, near * 0.14);
      if (Math.random() < dt * 14) for (const o of [1.7, -1.7]) this.fx.smoke.add(e.x - s * 5 + c * o, e.y + 8, e.z - c * 5 - s * o, 0, 2.5, 0, 1.4, 0.8, 2.6, 0.2, 0.19, 0.19, 0.3, 0.8);
    }
  }

  // Green arc from the repair arm into the damaged vehicle.
  weldBeam(e, p, dt) {
    if (Math.random() > dt * 40) return;
    const a = Math.atan2(p.x - e.x, p.z - e.z), x = e.x + Math.sin(a) * 2.6, z = e.z + Math.cos(a) * 2.6, y = e.y + 4.6, tx = p.x + (Math.random() - 0.5) * p.radius, ty = p.y + p.height * 0.6, tz = p.z + (Math.random() - 0.5) * p.radius;
    for (let i = 0; i <= 5; i++) { const k = i / 5; this.fx.fire.add(lerp(x, tx, k), lerp(y, ty, k) + Math.sin(k * 3.14) * 0.6, lerp(z, tz, k), 0, 0, 0, 0.16, 0.7, 0.3, 0.6, 2.8, 1.1, 0.7); }
    for (let i = 0; i < 3; i++) this.fx.fire.add(tx, ty, tz, (Math.random() - 0.5) * 8, Math.random() * 6, (Math.random() - 0.5) * 8, 0.4, 0.5, 0.1, 1.2, 3, 1.4, 1, 1, 16);
  }

  poseAir(e, n, dt, alpha) {
    const r = n.root, yaw = lerpA(e.pyaw, e.yaw, alpha), s = Math.sin(yaw), c = Math.cos(yaw), fwd = e.vx * s + e.vz * c, side = e.vx * c - e.vz * s, k = Math.min(1, dt * 5), up = r.position.y - this.w.terrain.height(e.x, e.z), wing = e.type === 'phantom';
    const lim = (v, m) => Math.max(-m, Math.min(m, v)), px = wing ? lim(-(e.y - e.py) * 1.6, 0.4) : lim(fwd * 0.011, 0.34), rz = wing ? -e.bank * 1.05 : lim(-side * 0.014, 0.4);
    r.rotation.order = 'YXZ'; r.rotation.y = yaw; r.rotation.x += (px - r.rotation.x) * k; r.rotation.z += (rz - r.rotation.z) * k;
    if (n.turret) n.turret.rotation.y = lerpA(e.pturretYaw, e.turretYaw, alpha) - yaw;
    n.phase += dt * (up < 1.5 ? 9 : 34); n.rotors.forEach((o, i) => { o.rotation.y = n.phase * (i % 2 ? -1 : 1) + i; }); if (n.tail) n.tail.rotation.x = n.phase * 1.7;
    r.scale.setScalar(Math.min(1, 0.3 + (this.w.time - e.bornAt) * 1.1));
    if (up < 8 && Math.random() < dt * 26) { const a = Math.random() * 6.28; this.fx.smoke.add(e.x + Math.cos(a) * 3, e.y - up + 0.4, e.z + Math.sin(a) * 3, Math.cos(a) * 9, 0.6, Math.sin(a) * 9, 0.7, 1.2, 3.4, ...this.fx.dustColor, 0.28, 2); } // downwash
    if (wing && Math.random() < dt * 70) for (const o of [0.72, -0.72]) this.fx.fire.add(r.position.x - s * 4.8 + c * o, r.position.y + 0.95, r.position.z - c * 4.8 - s * o, -s * 14, 0, -c * 14, 0.16, 1.3, 0.3, ...(e.team ? [0.5, 1.5, 3.2] : [3, 1.2, 0.45]), 0.75);
  }
  // A shot-down aircraft spins into the ground and explodes there.
  crash(k, dt) {
    const r = k.n.root, p = r.position, g = this.w.terrain.height(p.x, p.z);
    if (!k.down) {
      k.vy -= 17 * dt; p.x += k.vx * dt; p.y += k.vy * dt; p.z += k.vz * dt; r.rotation.y += k.spin * 1.3 * dt; r.rotation.z += k.spin * 0.4 * dt; r.rotation.x += 0.5 * dt; if (Math.random() < dt * 40) this.fx.burn(p.x, p.y + 1, p.z, 0.6);
      if (p.y > g + 0.6) return;
      k.down = true; k.t = 0; p.y = g + 0.2; r.rotation.x = 0.25; r.rotation.z = Math.sign(k.spin || 1) * 0.35; this.fx.explosion(p.x, g + 1, p.z, 0.9 * Math.max(0.5, k.size)); return;
    }
    if (k.t < 6 && Math.random() < dt * 5) this.fx.burn(p.x, p.y + 1, p.z, 0.7 * k.size);
    if (k.t > 8) p.y -= dt * 0.6; if (k.t > 13) { this.scene.remove(r); this.wrecks.splice(this.wrecks.indexOf(k), 1); }
  }

  // Welding sparks around a structure being repaired, rebuilt or refitted, plus a rising ring of light for the progress.
  weld(e, dt) {
    const p = e.project;
    if (Math.random() < dt * 9) { const a = Math.random() * 6.28, y = e.y + Math.random() * e.height * 0.8 + 1; for (let i = 0; i < 6; i++) this.fx.fire.add(e.x + Math.cos(a) * e.radius, y, e.z + Math.sin(a) * e.radius, (Math.random() - 0.5) * 9, Math.random() * 7, (Math.random() - 0.5) * 9, 0.45, 0.6, 0.1, 2.6, 2.3, 3, 1, 1, 16); }
    if (p && Math.random() < dt * 60) { const a = Math.random() * 6.28, r = e.radius + 1.5, c = p.team === 0 ? [3, 0.9, 0.5] : [0.5, 1.6, 3.2]; this.fx.fire.add(e.x + Math.cos(a) * r, e.y + (p.t / p.total) * (e.height + 2), e.z + Math.sin(a) * r, 0, 0.6, 0, 0.5, 0.9, 0.2, c[0], c[1], c[2], 0.9, 0.5); }
  }

  // Shows a damage stage: torn plates, failing lights, sparks, smoke, fire, alarm and, shortly before the end, explosions.
  wear(e, n, stage, dt) {
    if (n.stage !== stage && stage < 5) { n.stage = stage; for (const [m, g] of n.solid) m.geometry = stage ? damaged(g, stage) : g; }
    const S = STAGES[stage], cut = !this.w.over && !e.siteName && e.type !== 'hq' && !powered(this.w, e.team), dark = Math.max(S ? S.dark : 0, cut ? 0.6 : 0);
    if (n.alarm) n.alarm.visible = stage > 2 && stage < 5 && Math.sin(this.time * 9) > 0;
    if (stage < 5 && (dark || n.dim)) { n.dim = dark > 0; n.lights.forEach((l, i) => { l.visible = Math.sin(this.time * 11 + i * 2 + e.id) * Math.sin(this.time * 4.3 + e.id * 1.7 + i) * 0.5 + 0.5 >= dark; }); } // power failures
    const F = this.focus; if (!S || Math.hypot(e.x - F.x, e.z - F.z) > 320) return;
    n.age = stage === 5 ? (n.age || 0) + dt : 0; const calm = n.age > 45 ? 0.25 : 1, R = e.radius * 0.62, big = Math.min(2.2, 0.5 + e.radius * 0.13);
    const at = (f) => { const a = Math.random() * 6.28, q = R * (0.5 + Math.random() * 0.6); f(e.x + Math.cos(a) * q, e.y + (stage === 5 ? 0.25 : 0.3 + Math.random() * 0.5) * e.height, e.z + Math.sin(a) * q); };
    if (Math.random() < S.smoke * calm * dt) at((x, y, z) => this.fx.plume(x, y, z, big * (0.4 + stage * 0.12), S.fire));
    if (Math.random() < S.spark * dt) at((x, y, z) => this.fx.spark(x, y, z, 5 + stage * 2));
    if (Math.random() < S.blast * dt) at((x, y, z) => { this.fx.explosion(x, y, z, 0.45 * big); const m = this.w.mech; this.cam.shake = Math.max(this.cam.shake, 0.35 * Math.max(0, 1 - Math.hypot(e.x - m.x, e.z - m.z) / 70)); });
  }
  // A destroyed building comes down within a second and a half.
  collapse(e, n, dt) {
    if (n.fall >= 1) return; n.fall = Math.min(1, n.fall + dt / 1.5); const k = n.fall * n.fall;
    n.root.scale.y = lerp(1, n.low, k); n.root.rotation.z = n.lean * k; if (n.turret) n.turret.rotation.z = 0.4 * k; if (n.spin) { n.spin.rotation.z = 0.9 * k; n.spin.rotation.x = 0.4 * k; }
    if (Math.random() < dt * 14) { const a = Math.random() * 6.28; this.fx.dust(e.x + Math.cos(a) * e.radius, e.y, e.z + Math.sin(a) * e.radius, 4, 3); } if (n.fall >= 1) this.fx.rubble(e.x, e.y + 1.5, e.z, 10, 0x35322f);
  }

  poseFactory(e, n) {
    const q = e.queue[0], p = q ? q.t / q.total : 0;
    if (q && !e.disabled) {
      if (!n.build || n.buildType !== q.unit) { if (n.build) n.root.remove(n.build); n.build = createModel(q.unit, e.team); n.buildType = q.unit; n.build.children.forEach((o) => { o.userData.y = o.position.y; }); n.build.scale.setScalar(q.unit === 'dreadnought' ? 0.8 : 1); n.root.add(n.build); }
      const parts = n.build.children; n.build.position.set(0, 0.8, 0.5); n.build.visible = true; parts[0].scale.set(1, Math.max(0.05, Math.min(1, p * 1.9)), 1);
      for (let i = 1; i < parts.length; i++) { const at = 0.4 + (0.4 * i) / parts.length; parts[i].visible = p > at; parts[i].position.y = parts[i].userData.y + Math.max(0, at + 0.2 - p) * 8; } // the crane lowers the parts onto the hull one after another
      n.crane.position.set(Math.sin(this.time * 1.7) * (p < 0.85 ? 2.5 : 0), 7.4, Math.sin(this.time * 0.9) * 4);
      if (Math.random() < 0.12) { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), a = (Math.random() - 0.5) * 4, b = (Math.random() - 0.5) * 6; for (let i = 0; i < 4; i++) this.fx.fire.add(e.x + c * a + s * b, e.y + 2.5, e.z - s * a + c * b, (Math.random() - 0.5) * 9, Math.random() * 6, (Math.random() - 0.5) * 9, 0.4, 0.45, 0.1, 2.4, 2.2, 3, 1, 1, 16); }
    } else if (n.build) n.build.visible = false;
  }

  poseMech(e, n, dt, alpha) {
    const g = n.rig, m = lerp(e.pmorph, e.morph, alpha), k = m * m * (3 - 2 * m), yaw = lerpA(e.pyaw, e.yaw, alpha), sp = Math.hypot(e.vx, e.vz);
    const fwd = e.vx * Math.sin(yaw) + e.vz * Math.cos(yaw), side = e.vx * Math.cos(yaw) - e.vz * Math.sin(yaw);
    n.root.rotation.y = yaw; if (!e.grounded) n.drop = Math.min(n.drop ?? 0, e.vy); else if (n.drop) { n.squat = Math.min(1, n.drop / -22) * (1 - k); n.drop = 0; } n.squat = Math.max(0, (n.squat || 0) - dt * 2.6); const dip = Math.sin(Math.min(1, n.squat * 1.15) * Math.PI * 0.5) * n.squat, rest = (1 - walk0(sp)) * (1 - k);
    const old = n.phase; n.phase += dt * fwd * 0.42 * (1 - k); const walk = Math.min(1, sp / 8) * (1 - k) * (e.grounded ? 1 : 0.2);
    if (walk > 0.4 && Math.floor(old / Math.PI) !== Math.floor(n.phase / Math.PI)) { this.fx.dust(e.x, e.y, e.z, 5, 1.2); const o = Math.floor(n.phase / Math.PI) % 2 ? 1.15 : -1.15; if (e.grounded) this.fx.marks.put('foot', e.x + Math.cos(yaw) * o + Math.sin(yaw) * 0.8, e.z - Math.sin(yaw) * o + Math.cos(yaw) * 0.8, yaw, 1.5, 2.3); const p = this.w.mech, d = e === p ? 0 : Math.hypot(e.x - p.x, e.z - p.z); this.cam.shake = Math.max(this.cam.shake, 0.1 * Math.max(0, 1 - d / 40)); this.onStep && this.onStep(e); }
    g.legs.forEach((l, i) => {
      const a = n.phase + i * Math.PI, sw = Math.sin(a) * 0.62 * walk, lift = Math.max(0, Math.cos(a)) * 0.95 * walk, air = e.grounded ? 0 : 0.5 * (1 - k);
      l.thigh.rotation.x = lerp(-0.28 - sw - lift * 0.45 - air - dip * 0.6, 1.25, k); l.shin.rotation.x = lerp(0.56 + lift + air * 1.6 + dip * 1.15, 0.35, k); l.foot.rotation.x = lerp(-0.28 + sw * 0.7 - lift * 0.4 - dip * 0.55, 0.9, k); l.thigh.rotation.z = (i ? -1 : 1) * k * 0.22;
    });
    const bob = Math.abs(Math.sin(n.phase)) * 0.22 * walk, hoverBob = Math.sin(this.time * 2.6) * 0.16 * k;
    g.body.position.y = lerp(-0.12 - bob - dip * 0.85 + Math.sin(this.time * 1.7) * 0.035 * rest, -1.25 + hoverBob, k); const q = Math.min(1, dt * 6);
    g.body.rotation.x += (k * Math.max(-0.3, Math.min(0.4, fwd * 0.009)) - g.body.rotation.x) * q; g.body.rotation.z += (-k * Math.max(-0.4, Math.min(0.4, side * 0.013)) - g.body.rotation.z) * q;
    g.torso.rotation.y = lerpA(e.pturretYaw, e.turretYaw, alpha) - yaw; g.torso.rotation.x = k * 0.32 + dip * 0.22 - n.recoil * 0.05 + Math.sin(this.time * 1.7 + 0.6) * 0.012 * rest; g.torso.position.y = 3.45 - k * 0.35;
    g.armL.rotation.x = g.armR.rotation.x = -e.aimPitch - k * 0.32; g.armL.position.z = -(e.arm > 0 ? n.recoil : 0) * 0.35; g.armR.position.z = -(e.arm < 0 ? n.recoil : 0) * 0.35;
    // Blade strike: the torso winds up to the right and cuts across to the left.
    const cut = e.meleeT > 0, p = cut ? 1 - e.meleeT / MELEE.time : 0, sw = p * p * (3 - 2 * p); g.blade.visible = cut; g.armR.rotation.y = cut ? lerp(-0.9, 0.9, sw) : 0;
    if (cut) { g.torso.rotation.y += lerp(-0.7, 0.8, sw); g.armR.rotation.x = lerp(-1.1, 0.25, sw); }
    g.wingL.rotation.set(k * 0.9, 0, -0.12 - k * 1.15); g.wingR.rotation.set(k * 0.9, 0, 0.12 + k * 1.15);
    if (k > 0.3 && Math.random() < dt * 60) for (const s of [1, -1]) {
      const c = Math.cos(yaw), si = Math.sin(yaw); this.fx.fire.add(e.x + c * s * 1.1 - si * 1.6, e.y + 1.6, e.z - si * s * 1.1 - c * 1.6, -si * 9, -5, -c * 9, 0.2, e.boosting ? 2.6 : 1.5, 0.3, ...(e.team ? [0.5, 1.4, 3] : [2.6, 1, 0.4]), 0.7);
      if (sp > 10 && Math.random() < 0.35) { const t = this.w.terrain, y = t.surface(e.x, e.z); if (y > t.height(e.x, e.z) + 0.1) this.fx.splash(e.x, y, e.z, 0.5); else this.fx.dust(e.x, e.y, e.z, 1, 2); }
    }
  }

  updateFinale(f, dt) {
    f.t += dt; f.next -= dt;
    if (f.t < 5 && f.next <= 0) { f.next = 0.22; this.fx.explosion(f.x + (Math.random() - 0.5) * 24, f.y + Math.random() * 16, f.z + (Math.random() - 0.5) * 24, 1.3); this.cam.shake = 0.7; }
    if (f.t < 6) { f.n.root.position.y = f.y - f.t * 1.5; f.n.root.rotation.z = f.t * 0.025; } else { f.n.root.position.y = f.y - 9; f.n.root.rotation.z = 0.15; }
  }

  updateCamera(dt) {
    const c = this.cam, m = this.w.mech, cam = this.camera;
    let tx, ty, tz, dist = c.dist;
    if (this.orbit) { c.yaw += dt * 0.05; tx = 0; ty = 9; tz = 268; dist = 62; c.pitch = 0.24; }
    else if (this.finale && this.w.over) { c.yaw += dt * 0.18; tx = this.finale.x; ty = 10; tz = this.finale.z; dist = 75; c.pitch = 0.38; }
    else { const f = this.focus; tx = f.x; ty = f.y + lerp(6.2, 4.8, m.morph); tz = f.z; }
    const s = Math.sin(c.yaw), co = Math.cos(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), t = this.w.terrain, over = this.orbit || this.w.over ? 0 : 2.7 * Math.min(1, dist / 15);
    Object.assign(this.anchor, { x: tx, y: ty, z: tz, side: over });
    tx -= co * over; tz += s * over; // over the shoulder
    let free = dist;
    for (let d = 2; d <= dist; d += 1) if (t.height(tx - s * cp * d, tz - co * cp * d) > ty + sp * d - 0.9) { free = Math.max(3, d - 1); break; }
    for (const e of this.w.entities) { // keep buildings out of the lens
      if (e.kind !== 'structure' || !e.alive || e.flat || e.type === 'barrier' || this.orbit || this.w.over || Math.hypot(tx - e.x, tz - e.z) < e.radius + 0.8) continue;
      for (let d = 2; d <= free; d += 1) if (Math.hypot(tx - s * cp * d - e.x, tz - co * cp * d - e.z) < e.radius + 0.8 && ty + sp * d < e.y + e.height) { free = Math.max(3, d - 1); break; }
    }
    if (!this.orbit) for (const e of this.w.cover) { // the same for houses
      const r = Math.hypot(tx - e.x, tz - e.z); if (e.type !== 'house' || r < e.radius + 0.8 || r > dist + 6) continue;
      for (let d = 2; d <= free; d += 1) if (Math.hypot(tx - s * cp * d - e.x, tz - co * cp * d - e.z) < e.radius + 0.8 && ty + sp * d < e.y + e.height) { free = Math.max(3, d - 1); break; }
    }
    c.d += (free - c.d) * (free < c.d ? Math.min(1, dt * 18) : Math.min(1, dt * 5));
    const own = this.nodes.get(m.id); if (own) own.root.visible = c.d > 5.5 || c.topK > 0.2 || !!this.orbit || !!this.w.over; // pushed against a wall: look past the mech
    cam.position.set(tx - s * cp * c.d, ty + sp * c.d, tz - co * cp * c.d);
    cam.position.y = Math.max(cam.position.y, t.surface(cam.position.x, cam.position.z) + 0.8);
    let lx = cam.position.x + s * cp * 60, ly = cam.position.y - sp * 60, lz = cam.position.z + co * cp * 60;
    // Tactical view: high above the battlefield, the crosshair marks the ground point being aimed at.
    const top = c.top && !this.orbit && !this.w.over ? 1 : 0; c.topK += Math.sign(top - c.topK) * Math.min(Math.abs(top - c.topK), dt * 2.2);
    if (c.topK > 0) {
      const k = c.topK * c.topK * (3 - 2 * c.topK), f = this.focus, gx = f.x + s * c.reach, gz = f.z + co * c.reach, H = 40 + c.dist * 3.4 + c.lift, back = H * 0.55, gy = Math.max(0, t.height(gx, gz));
      cam.position.set(lerp(cam.position.x, gx - s * back, k), lerp(cam.position.y, gy + H, k), lerp(cam.position.z, gz - co * back, k));
      lx = lerp(lx, gx, k); ly = lerp(ly, gy, k); lz = lerp(lz, gz, k);
    }
    cam.lookAt(lx, ly, lz);
    c.shake *= Math.exp(-6 * dt); if (c.shake > 0.01) { cam.rotation.z += Math.sin(this.time * 61) * c.shake * 0.02; cam.position.x += Math.sin(this.time * 73) * c.shake * 0.3; cam.position.y += Math.sin(this.time * 87) * c.shake * 0.3; }
    const fov = 62 + (m.boosting && m.mode === 'hover' ? 12 : m.boosting ? 4 : 0); c.fov += (fov - c.fov) * Math.min(1, dt * 5);
    if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
  }

  render() { if (this.shafts) { this.shafts.level = 1 - this.sky.material.uniforms.mist.value; this.shafts.enabled = this.shafts.aim(); } this.composer.render(); }
  project(x, y, z) { // world to screen, null when behind the camera
    const v = (this._v ||= new THREE.Vector3()).set(x, y, z).project(this.camera); if (v.z > 1 || v.z < -1) return null;
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
  }
}
