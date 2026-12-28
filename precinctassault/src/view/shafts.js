// Shafts of sunlight: whatever stands between the camera and the bright sky around the sun cuts them out of the haze.
// Works on the finished picture. A quarter-size copy keeps only the light of the sun, two short blurs draw it out away from the sun.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// from, full: brightness of the sky where it begins to count and where it counts completely. reach: share of the way to the sun one ray covers. size: share of the picture the copies measure.
const LOOK = { from: 0.55, full: 1.9, reach: 0.85, size: 0.25, taps: 10 };
const quad = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class ShaftPass extends Pass {
  /** sun: direction towards the sun, color: its light, power: strength on this map (0 switches the pass off). */
  constructor(camera, sun, color, power = 0.5) {
    super(); this.camera = camera; this.sun = sun; this.power = power; this.level = 1; this.at = new THREE.Vector3(); this.ahead = new THREE.Vector3();
    const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = target(); this.b = target();
    const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms: { map: { value: null }, sun: { value: new THREE.Vector2() }, ...uniforms }, vertexShader: quad, fragmentShader: 'varying vec2 v; uniform sampler2D map; uniform vec2 sun;' + fragmentShader, depthTest: false, depthWrite: false });
    this.mask = mat({ wide: { value: 1 } }, `uniform float wide; void main(){ vec3 c=min(texture2D(map,v).rgb,vec3(4.)); vec2 d=(v-sun)*vec2(wide,1.);
      float l=dot(c,vec3(.3,.5,.2)), k=smoothstep(${LOOK.from.toFixed(2)},${LOOK.full.toFixed(2)},l)*exp(-dot(d,d)*2.2); gl_FragColor=vec4(vec3(k),1.); }`);
    this.blur = mat({ step: { value: 1 } }, `uniform float step; void main(){ vec2 d=(sun-v)*step, p=v; float s=0., n=0., w=1.; for(int i=0;i<${LOOK.taps};i++){ if(p.x>=0.&&p.x<=1.&&p.y>=0.&&p.y<=1.) s+=texture2D(map,p).r*w; n+=w; w*=.93; p+=d; } gl_FragColor=vec4(vec3(s/n),1.); }`);
    this.join = mat({ rays: { value: this.a.texture }, tint: { value: new THREE.Color(color) }, k: { value: 0 } }, 'uniform sampler2D rays; uniform vec3 tint; uniform float k; void main(){ vec4 c=texture2D(map,v); gl_FragColor=vec4(c.rgb+tint*texture2D(rays,v).r*k,c.a); }');
    this.quad = new FullScreenQuad();
  }
  setSize(w, h) { const W = Math.max(1, Math.round(w * LOOK.size)), H = Math.max(1, Math.round(h * LOOK.size)); this.a.setSize(W, H); this.b.setSize(W, H); this.mask.uniforms.wide.value = w / Math.max(1, h); }
  /** How strong the shafts are right now: 1 looking at the sun, 0 with the sun behind the camera. Also finds the sun on the screen. */
  aim() {
    this.camera.getWorldDirection(this.ahead); const facing = this.ahead.dot(this.sun); if (facing < 0.15) return 0;
    this.at.copy(this.sun).multiplyScalar(1000).add(this.camera.position).project(this.camera); const x = this.at.x / 2 + 0.5, y = this.at.y / 2 + 0.5;
    for (const m of [this.mask, this.blur]) m.uniforms.sun.value.set(x, y); return Math.min(1, (facing - 0.15) / 0.45);
  }
  draw(renderer, material, map, to) { material.uniforms.map.value = map; this.quad.material = material; renderer.setRenderTarget(to); this.quad.render(renderer); }
  render(renderer, writeBuffer, readBuffer) {
    const k = this.aim() * this.power * this.level; this.join.uniforms.k.value = k;
    if (k > 0.01) {
      this.draw(renderer, this.mask, readBuffer.texture, this.a); this.blur.uniforms.step.value = LOOK.reach / LOOK.taps; this.draw(renderer, this.blur, this.a.texture, this.b);
      this.blur.uniforms.step.value = LOOK.reach / LOOK.taps / LOOK.taps; this.draw(renderer, this.blur, this.b.texture, this.a); // the second blur fills the gaps between the taps of the first
    }
    this.draw(renderer, this.join, readBuffer.texture, this.renderToScreen ? null : writeBuffer);
  }
  dispose() { for (const o of [this.a, this.b, this.mask, this.blur, this.join, this.quad]) o.dispose(); }
}
