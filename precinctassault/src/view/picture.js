// The way from the drawn scene to the finished picture: smooth edges, soft shade where things touch (ambient occlusion), and the final colours.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// radius: how far shade reaches in metres, power: how dark it gets, taps: samples per pixel, size: share of the picture it is worked out at, far: distance where it has faded away
const SHADE = { radius: 2.6, power: 1.15, taps: 10, size: 0.5, far: 150 };
const quad = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const shader = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: quad, fragmentShader: 'varying vec2 v;\n' + fragmentShader, depthTest: false, depthWrite: false });

/** Draws the scene with smooth edges (samples) into a picture of its own, adds the soft shade and hands the result on. All later passes work on a plain picture, which costs less. */
export class ScenePass extends Pass {
  constructor(scene, camera, { samples = 4, shade = false } = {}) {
    super(); this.scene = scene; this.camera = camera; this.shade = shade; this.quad = new FullScreenQuad();
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }); if (shade) this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.dark = shade ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) : null;
    this.find = shade && shader({ depth: { value: this.rt.depthTexture }, inv: { value: camera.projectionMatrixInverse }, px: { value: new THREE.Vector2() }, scale: { value: new THREE.Vector2() } }, `uniform sampler2D depth; uniform mat4 inv; uniform vec2 px, scale;
      vec3 at(vec2 p){ vec4 q=inv*vec4(vec3(p,texture2D(depth,p).r)*2.-1.,1.); return q.xyz/q.w; }
      void main(){ vec3 P=at(v); float z=-P.z; if(z>${SHADE.far.toFixed(1)}){ gl_FragColor=vec4(1.,z,0.,1.); return; }
        vec3 r=at(v+vec2(px.x,0.))-P, l=P-at(v-vec2(px.x,0.)), u=at(v+vec2(0.,px.y))-P, d=P-at(v-vec2(0.,px.y)); vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
        float turn=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))), s=0.; vec2 R=min(scale/z,vec2(.16)); 
        for(int i=0;i<${SHADE.taps};i++){ float k=(float(i)+.6)/${SHADE.taps.toFixed(1)}, a=turn+float(i)*2.39996; vec3 S=at(v+vec2(cos(a),sin(a))*k*R)-P; float q=dot(S,S); s+=max(0.,dot(S,N)-.03-z*.0022)/(q+.12)*max(0.,1.-q/${(SHADE.radius ** 2).toFixed(2)}); }
        float o=max(0.,1.-s*${(2 * SHADE.power / SHADE.taps).toFixed(4)}*${SHADE.radius.toFixed(1)}*.5); gl_FragColor=vec4(mix(o,1.,smoothstep(${(SHADE.far * 0.45).toFixed(1)},${SHADE.far.toFixed(1)},z)),z,0.,1.); }`);
    this.join = shader({ map: { value: this.rt.texture }, dark: { value: this.dark && this.dark.texture }, px: { value: new THREE.Vector2() } }, shade ? `uniform sampler2D map, dark; uniform vec2 px;
      void main(){ vec4 c=texture2D(map,v); vec2 m=texture2D(dark,v).rg; float s=0., n=0.; for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec2 q=texture2D(dark,v+(vec2(x,y)-.5)*px).rg; float w=1./(1e-3+abs(q.g-m.g)/m.g*30.+.04); s+=q.r*w; n+=w; }
        float o=s/n; o=mix(o,1.,smoothstep(.9,2.2,max(c.r,max(c.g,c.b)))); gl_FragColor=vec4(c.rgb*mix(vec3(.10,.09,.13),vec3(1.),o),c.a); }` : 'uniform sampler2D map; void main(){ gl_FragColor=texture2D(map,v); }');
  }
  setSize(w, h) { this.rt.setSize(w, h); if (!this.shade) return; const W = Math.max(1, Math.round(w * SHADE.size)), H = Math.max(1, Math.round(h * SHADE.size)); this.dark.setSize(W, H); this.join.uniforms.px.value.set(1 / W, 1 / H); this.find.uniforms.px.value.set(1 / w, 1 / h); }
  draw(renderer, material, to) { this.quad.material = material; renderer.setRenderTarget(to); this.quad.render(renderer); }
  render(renderer, writeBuffer) {
    const auto = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(this.rt); renderer.render(this.scene, this.camera); renderer.autoClear = auto;
    if (this.shade) { const e = this.camera.projectionMatrix.elements; this.find.uniforms.scale.value.set((SHADE.radius * e[0]) / 2, (SHADE.radius * e[5]) / 2); this.draw(renderer, this.find, this.dark); }
    this.draw(renderer, this.join, this.renderToScreen ? null : writeBuffer);
  }
  dispose() { this.rt.dispose(); if (this.rt.depthTexture) this.rt.depthTexture.dispose(); if (this.dark) { this.dark.dispose(); this.find.dispose(); } this.join.dispose(); this.quad.dispose(); }
}

/** Last step: tone mapping as before, then a touch more contrast and colour, darker corners, and a dot pattern too fine to see that keeps the sky free of bands. */
export function finishPass() {
  const p = new OutputPass(), f = p.material.fragmentShader, end = f.lastIndexOf('}');
  p.material.fragmentShader = f.slice(0, end) + `vec3 c=clamp(gl_FragColor.rgb,0.,1.); c=mix(c,c*c*(3.-2.*c),.14); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.08); c*=mix(vec3(.97,.99,1.05),vec3(1.03,1.,.97),smoothstep(.1,.7,l));
    vec2 q=vUv-.5; c*=1.-smoothstep(.18,.62,dot(q,q)*1.1)*.3; c+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.; gl_FragColor.rgb=c; }`;
  return p;
}
