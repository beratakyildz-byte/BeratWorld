// Marks on the ground: burnt spots, the tracks of vehicles and the footprints of the mechs. One draw call, the oldest marks make room for new ones.
import * as THREE from 'three';
import { surface, follow } from './surface.js';

const MAX = 1100, KIND = { burn: 0, track: 1, foot: 2 }, LIFE = { burn: 80, track: 26, foot: 32 }; // seconds until a mark has faded

export class Marks {
  constructor(scene, terrain) {
    this.t = terrain; this.at = 0; this.o = new THREE.Object3D(); this.x = new THREE.Vector3(); this.y = new THREE.Vector3(); this.z = new THREE.Vector3(); this.m = new THREE.Matrix4();
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.info = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('info', this.info);
    const mat = follow(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { clock: surface.time, dust: surface.dust, detail: surface.map },
      vertexShader: 'attribute vec3 info; varying vec3 vInfo; varying vec2 v; varying vec3 vP; void main(){ vInfo=info; v=uv*2.-1.; vec4 p=instanceMatrix*vec4(position,1.); vP=p.xyz; vec4 mv=viewMatrix*p; vInfo.y=clamp((clock_()-info.y)/info.z,0.,1.); vInfo.z=1.-smoothstep(90.,170.,-mv.z); gl_Position=projectionMatrix*mv; }'.replace('void main', 'uniform float clock; float clock_(){ return clock; } void main'),
      fragmentShader: `varying vec3 vInfo; varying vec2 v; varying vec3 vP; uniform vec3 dust; uniform sampler2D detail;
        void main(){ float n=texture2D(detail,vP.xz*.21).a, a; vec3 c=dust*.16;
          if(vInfo.x<.5){ float d=length(v); a=smoothstep(1.,.25,d+(n-.5)*.9)*.82; c=mix(vec3(.012,.01,.009),dust*.22,smoothstep(.2,.9,d)); }
          else if(vInfo.x<1.5){ float x=abs(v.x), bar=smoothstep(.25,.5,abs(fract(vP.x*0.+v.y*2.5)-.5)*2.); a=smoothstep(.5,.58,x)*smoothstep(1.,.92,x)*(.35+.4*bar)*(.5+n*.7); }
          else { vec2 q=abs(v); a=smoothstep(1.,.75,max(q.x,q.y+q.x*.25))*(.45+.25*step(.2,abs(v.y)))*(.6+n*.6); }
          gl_FragColor=vec4(c,a*vInfo.z*(1.-vInfo.y*vInfo.y)); if(gl_FragColor.a<.01) discard;
          #include <colorspace_fragment>
        }`,
    }));
    const m = (this.mesh = new THREE.InstancedMesh(g, mat, MAX)); m.count = 0; m.frustumCulled = false; m.userData.own = true; m.renderOrder = 1; scene.add(m);
  }
  /** kind: burn, track or foot. yaw: direction, wide and long: size in metres. Nothing is left on water, bridges and steep rock. */
  put(kind, x, z, yaw, wide, long) {
    const t = this.t; if (!this.mesh.visible || t.riverAt(x, z) || t.deckAt(x, z)) return; const h = t.height(x, z), e = Math.max(1, long * 0.4), hx = (t.height(x + e, z) - t.height(x - e, z)) / (2 * e), hz = (t.height(x, z + e) - t.height(x, z - e)) / (2 * e); if (hx * hx + hz * hz > 0.8) return;
    this.y.set(-hx, 1, -hz).normalize(); this.z.set(Math.sin(yaw), 0, Math.cos(yaw)); this.x.crossVectors(this.y, this.z).normalize(); this.z.crossVectors(this.x, this.y); const i = this.at;
    this.m.makeBasis(this.x.multiplyScalar(wide), this.y, this.z.multiplyScalar(long)).setPosition(x, h + 0.05, z); this.mesh.setMatrixAt(i, this.m); this.info.setXYZ(i, KIND[kind], surface.time.value, LIFE[kind]);
    this.at = (i + 1) % MAX; this.mesh.count = Math.max(this.mesh.count, i + 1); this.mesh.instanceMatrix.addUpdateRange(i * 16, 16); this.info.addUpdateRange(i * 3, 3); this.mesh.instanceMatrix.needsUpdate = this.info.needsUpdate = true;
  }
}
