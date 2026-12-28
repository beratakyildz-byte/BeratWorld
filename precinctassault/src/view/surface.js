// Fine detail for every surface: grain, stones and rock layers on the land, plates, worn edges and dust on machines, moving water, wind in the plants.
// It is added to the standard materials of three.js, so light, shadow and fog stay as they are. Low graphics quality switches it off (setDetail).
import * as THREE from 'three';

/** Shared by all surfaces. dust: colour of the soil of this map (linear), time: seconds, for water and wind. */
export const surface = { time: { value: 0 }, dust: { value: new THREE.Color(0xc79a63) }, map: { value: null } };
const live = new Set(); let fine = true;

/** Switches the detail of all surfaces on or off. */
export function setDetail(on) { if (on === fine) return; fine = on; for (const m of live) { if (on) m.defines.FINE = ''; else delete m.defines.FINE; m.needsUpdate = true; } }

// One tiling picture for everything. r: grain, g and b: slope of the small stones and cracks, a: large soft spots.
function detailMap() {
  const n = 256, wrap = (v) => (v + n) % n, hash = (i) => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
  const noise = (cells, seed) => { const out = new Float32Array(n * n); let amp = 0.5333, c = cells; for (let o = 0; o < 4; o++, c *= 2, amp /= 2) { const g = Float32Array.from({ length: c * c }, (_, i) => hash(i + seed + o * 977)), k = c / n; for (let y = 0; y < n; y++) { const v = y * k, j = Math.floor(v), f = v - j, w = f * f * (3 - 2 * f), a = (j % c) * c, b = ((j + 1) % c) * c; for (let x = 0; x < n; x++) { const u = x * k, i = Math.floor(u), e = u - i, s = e * e * (3 - 2 * e), p = i % c, q = (i + 1) % c; out[y * n + x] += amp * ((g[a + p] * (1 - s) + g[a + q] * s) * (1 - w) + (g[b + p] * (1 - s) + g[b + q] * s) * w); } } } return out; };
  const grain = noise(20, 1), large = noise(4, 5000), crack = noise(9, 9000), H = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) H[i] = grain[i] * 1.5 + Math.min(0.16, Math.abs(crack[i] - 0.5) * 3) * 2.2;
  for (let s = 0; s < 90; s++) { // small round stones, some lie in groups
    const cx = hash(s * 3) * n, cy = hash(s * 3 + 1) * n, r = 2 + hash(s * 3 + 2) ** 3 * 8; for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) { const d = Math.hypot(x, y) / r; if (d < 1) { const k = wrap(Math.round(cy + y)) * n + wrap(Math.round(cx + x)); H[k] = Math.max(H[k], 0.75 + Math.sqrt(1 - d * d) * r * 0.13); } }
  }
  const data = new Uint8Array(n * n * 4), b = (v) => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; data.set([b(grain[i] * 1.7 - 0.35), b(0.5 + (H[y * n + wrap(x + 1)] - H[y * n + wrap(x - 1)]) * 0.9), b(0.5 + (H[wrap(y + 1) * n + x] - H[wrap(y - 1) * n + x]) * 0.9), b(large[i] * 1.9 - 0.45)], i * 4); }
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

const VERTEX = 'varying vec3 vWp, vWn;\n', PLACE = `
#include <project_vertex>
{ vec4 q = vec4( transformed, 1. ); vec3 r = normal;
#ifdef USE_INSTANCING
q = instanceMatrix * q; r = mat3( instanceMatrix ) * r;
#endif
vWp = ( modelMatrix * q ).xyz; vWn = mat3( modelMatrix ) * r; }`;
const FRAGMENT = 'varying vec3 vWp, vWn; uniform sampler2D detail; uniform vec3 dustTint; uniform float clock; float fineRough = 0., fineWet = 0.; vec3 fineBump = vec3( 0. );\n';
const BUMP = '#include <normal_fragment_maps>\n#ifdef FINE\nnormal = normalize( normal - ( viewMatrix * vec4( fineBump, 0. ) ).xyz );\n#endif\n';

const KINDS = {
  // land.x: road, land.y: metres below the water level
  ground: {
    vertex: 'attribute vec2 land; varying vec2 vLand;', place: 'vLand = land;', fragment: 'varying vec2 vLand; uniform float snow;',
    map: `#ifdef FINE
      diffuseColor.rgb *= 0.553;
      #else
      #include <map_fragment>
      #endif`,
    color: `vec3 n = normalize( vWn ), w = abs( n ); w = w * w * w * w; w /= w.x + w.y + w.z; float far = length( vViewPosition ), steep = smoothstep( 0.86, 0.62, n.y );
      vec4 dy = texture2D( detail, vWp.xz * 0.17 ), dx = texture2D( detail, vWp.zy * 0.13 ), dz = texture2D( detail, vWp.xy * 0.13 ), big = texture2D( detail, vWp.zx * 0.019 ), d = dy * w.y + dx * w.x + dz * w.z;
      float layer = texture2D( detail, vec2( vWp.y * 0.055 + big.a * 0.16, 0.31 + ( vWp.x - vWp.z ) * 0.0012 ) ).a;
      vec3 c = diffuseColor.rgb; c *= mix( 0.8 + d.r * 0.42, 0.72 + d.r * 0.5, steep ) * ( 0.8 + big.a * 0.42 );
      c = mix( c, c * mix( vec3( 0.62, 0.58, 0.56 ), vec3( 1.32, 1.24, 1.16 ), smoothstep( 0.25, 0.75, layer ) ), steep * ( 1. - snow * 0.5 ) );
      c = mix( c, c * ( 0.86 + dy.a * 0.26 ), vLand.x ); // roads are pressed flat
      fineWet = smoothstep( -0.8, -0.05, vLand.y ) * ( 1. - steep ); c *= 1. - fineWet * 0.38;
      float edge = abs( vLand.y + 0.05 + sin( clock * 0.9 + big.a * 22. ) * 0.05 + ( dy.r - 0.5 ) * 0.34 ); c = mix( c, vec3( 0.75, 0.8, 0.8 ), smoothstep( 0.2, 0.0, edge ) * ( 1. - steep ) * 0.42 ); // foam at the shore
      float k = ( 1. - smoothstep( 45., 150., far ) ) * mix( 1., 0.45, max( vLand.x, snow ) );
      fineBump = ( vec3( dy.g - 0.5, 0., dy.b - 0.5 ) * w.y + vec3( 0., dx.b - 0.5, dx.g - 0.5 ) * w.x * 1.5 + vec3( dz.g - 0.5, dz.b - 0.5, 0. ) * w.z * 1.5 ) * 1.7 * k;
      fineRough = -d.r * 0.12 - fineWet * 0.62; diffuseColor.rgb = c;`,
  },
  // face.xy: place on the plate in metres, face.zw: size of the plate, 0 where nothing is known
  metal: {
    vertex: 'attribute vec4 face; varying vec4 vFace; varying vec3 vOp;', place: 'vFace = face; vOp = position;', fragment: 'varying vec4 vFace; varying vec3 vOp;',
    color: `vec3 c = diffuseColor.rgb; vec2 at = vFace.z > 0.01 ? vFace.xy * 0.16 + fract( vFace.zw * 3.7 ) : vOp.xy * 0.16 + vOp.zz * vec2( 0.13, 0.19 ); vec4 a = texture2D( detail, at ), b = texture2D( detail, at * 2.9 + 0.4 ); float lum = dot( c, vec3( 0.3, 0.6, 0.1 ) );
      if ( vFace.z > 0.01 ) {
        vec2 s = vFace.zw, p = vFace.xy, e = min( p, s - p ), f = fwidth( p ); float edge = min( e.x, e.y ), size = min( s.x, s.y ), px = max( f.x, f.y );
        #ifdef PLATES
        if ( size > 0.85 ) { // joints between plates, every plate has a slightly different tone
          vec2 m = max( vec2( 1. ), floor( s / clamp( max( s.x, s.y ) * 0.3, 1.15, 3.2 ) + 0.5 ) ), q = p / s * m; q.x += 0.5 * mod( floor( q.y ), 2. ) * step( 1.5, m.x ); vec2 g = ( 0.5 - abs( fract( q ) - 0.5 ) ) * s / m;
          float w = 0.02 + size * 0.0035, line = ( 1. - smoothstep( w, w + px * 1.2, min( g.x, g.y ) ) ) * step( w * 3., edge ) * clamp( w * 2.5 / px, 0., 1. );
          float tone = fract( sin( dot( floor( q ) + floor( s * 7. ), vec2( 12.99, 78.23 ) ) ) * 43758.55 ); c *= 0.94 + tone * 0.1; fineRough += ( tone - 0.5 ) * 0.2; c *= 1. - line * 0.55; fineRough += line * 0.3;
        }
        #endif
        float wide = 0.035 + size * 0.022, worn = ( 1. - smoothstep( 0., wide * ( 0.35 + b.r * 1.3 ), edge ) ) * smoothstep( 0.3, 0.62, a.a * 0.6 + b.a * 0.5 );
        c = mix( c, mix( vec3( 0.5, 0.48, 0.45 ), c * 1.5 + 0.05, smoothstep( 0.05, 0.5, lum ) * 0.55 ), worn * 0.7 ); fineRough -= worn * 0.16; // paint is gone at the edges
      }
      float up = smoothstep( 0.35, 0.95, normalize( vWn ).y ), dirt = smoothstep( 0.42, 0.85, a.a * 0.75 + b.r * 0.35 );
      c *= 1. - dirt * 0.18; c = mix( c, dustTint, up * ( 0.1 + dirt * 0.3 ) + dirt * 0.05 ); fineRough += dirt * 0.22 + up * 0.12 + ( b.r - 0.5 ) * 0.14; diffuseColor.rgb = c;`,
  },
  wall: {
    color: `vec3 n = abs( normalize( vWn ) ); vec2 p = n.y > 0.7 ? vWp.xz : n.x > n.z ? vWp.zy : vWp.xy; vec4 a = texture2D( detail, p * 0.045 ), b = texture2D( detail, p * vec2( 0.21, 0.05 ) ), g = texture2D( detail, p * 0.33 ); float solid = vColor.a, flat_ = step( 0.7, n.y );
      float streak = smoothstep( 0.45, 0.85, b.a ) * ( 1. - flat_ ), foot = ( 1. - smoothstep( 0., 5., vWp.y ) ) * ( 1. - flat_ ); vec3 c = diffuseColor.rgb;
      c *= mix( 1., ( 0.8 + a.a * 0.34 ) * ( 0.92 + g.r * 0.16 ) * ( 1. - streak * 0.3 ), solid ); c = mix( c, dustTint * 0.6, foot * ( 0.15 + a.a * 0.45 ) * solid );
      fineRough = ( a.a - 0.5 ) * 0.2 * solid + ( 1. - solid ) * a.a * 0.12; fineBump = ( n.y > 0.7 ? vec3( g.g - 0.5, 0., g.b - 0.5 ) : n.x > n.z ? vec3( 0., g.b - 0.5, g.g - 0.5 ) : vec3( g.g - 0.5, g.b - 0.5, 0. ) ) * 0.2 * solid * ( 1. - smoothstep( 25., 90., length( vViewPosition ) ) ); diffuseColor.rgb = c;`,
  },
  stone: { color: 'vec4 a = texture2D( detail, vWp.xz * 0.31 + vWp.y * 0.23 ); diffuseColor.rgb *= 0.72 + a.r * 0.55; fineBump = vec3( a.g - 0.5, 0., a.b - 0.5 ) * 0.8; diffuseColor.rgb = mix( diffuseColor.rgb, dustTint, smoothstep( 0.4, 0.95, normalize( vWn ).y ) * 0.25 );' },
  plant: { bend: `#ifdef USE_INSTANCING
      { vec2 o = vec2( instanceMatrix[3].x, instanceMatrix[3].z ); float k = max( 0., transformed.y ), t = clock * 1.5 + dot( o, vec2( 0.09, 0.06 ) ); k *= min( k, 1.6 ); transformed.x += ( sin( t ) + sin( t * 2.3 + o.x ) * 0.4 ) * 0.045 * k; transformed.z += cos( t * 0.8 + o.y ) * 0.03 * k; }
      #endif`, color: 'diffuseColor.rgb *= 0.82 + texture2D( detail, vWp.xz * 0.06 ).a * 0.4;' },
  water: { // two layers of ripples that drift past each other. The normal always points up, whichever way the triangle is wound.
    normal: `#ifdef FINE
      { vec2 a = texture2D( detail, vWp.xz * 0.045 + clock * vec2( 0.012, 0.007 ) ).gb - 0.5, b = texture2D( normalMap, vWp.zx * 0.17 - clock * vec2( 0.024, 0.015 ) ).xy - 0.5; float k = 1. - smoothstep( 60., 220., length( vViewPosition ) ) * 0.75;
      normal = normalize( ( viewMatrix * vec4( ( a.x * 0.55 + b.x * 0.36 ) * k, 1., ( a.y * 0.55 + b.y * 0.36 ) * k, 0. ) ).xyz ); float f = pow( 1. - clamp( dot( normalize( vViewPosition ), normal ), 0., 1. ), 3. ); diffuseColor.a = mix( diffuseColor.a * 0.88, 1., f ); }
      #endif`, color: 'diffuseColor.rgb *= 0.42 + texture2D( detail, vWp.xz * 0.013 ).a * 0.3; fineRough = -0.08;',
  },
};

/** Adds the detail of one kind (ground, metal, prop, wall, stone, plant, water) to a standard material and returns it. */
export function detailed(material, kind, { snow = 0 } = {}) {
  const K = KINDS[kind === 'prop' ? 'metal' : kind], old = material.onBeforeCompile; surface.map.value ||= detailMap(); material.defines = { ...material.defines }; if (fine) material.defines.FINE = ''; if (kind === 'metal') material.defines.PLATES = '';
  material.onBeforeCompile = (s) => {
    old.call(material, s); Object.assign(s.uniforms, { detail: surface.map, dustTint: surface.dust, clock: surface.time, snow: { value: snow } });
    s.vertexShader = `uniform float clock; ${VERTEX}${K.vertex || ''}\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef FINE\n${K.bend || ''}\n#endif`).replace('#include <project_vertex>', `${PLACE}\n${K.place || ''}`);
    s.fragmentShader = `${FRAGMENT}${K.fragment || ''}\n${s.fragmentShader}`.replace('#include <map_fragment>', K.map || '#include <map_fragment>').replace('#include <color_fragment>', `#include <color_fragment>\n#ifdef FINE\n{ ${K.color} }\n#endif`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + fineRough, 0.05, 1. );').replace('#include <normal_fragment_maps>', K.normal ? `#include <normal_fragment_maps>\n${K.normal}` : BUMP);
  };
  material.customProgramCacheKey = () => kind; live.add(material); material.addEventListener('dispose', () => live.delete(material)); return material;
}

/** Lets a material made elsewhere know through its define FINE whether fine detail is wanted. Its uniform detail can use surface.map. */
export function follow(material) { surface.map.value ||= detailMap(); material.defines = { ...material.defines }; if (fine) material.defines.FINE = ''; live.add(material); material.addEventListener('dispose', () => live.delete(material)); return material; }

/** Where every corner lies on its plate, in metres, with the size of the plate: vec4 per corner. Boxes and the sides of cylinders have plates, everything else gets zeros. g: not indexed, with uv. */
export function plates(g) {
  const p = g.attributes.position, u = g.attributes.uv, n = p.count, out = new Float32Array(n * 4); if (!u) return out; const A = new THREE.Vector3(), B = new THREE.Vector3(), size = [];
  for (let i = 0; i < n; i += 3) {
    const a1 = u.getX(i + 1) - u.getX(i), b1 = u.getY(i + 1) - u.getY(i), a2 = u.getX(i + 2) - u.getX(i), b2 = u.getY(i + 2) - u.getY(i), det = a1 * b2 - a2 * b1, full = [0, 1, 2].every((k) => u.getY(i + k) % 1 === 0); if (Math.abs(det) < 1e-7 || !full) { size.push(null); continue; }
    A.set(p.getX(i + 1) - p.getX(i), p.getY(i + 1) - p.getY(i), p.getZ(i + 1) - p.getZ(i)); B.set(p.getX(i + 2) - p.getX(i), p.getY(i + 2) - p.getY(i), p.getZ(i + 2) - p.getZ(i)); const s = A.clone().multiplyScalar(b2).addScaledVector(B, -b1).length() / Math.abs(det), t = B.clone().multiplyScalar(a1).addScaledVector(A, -a2).length() / Math.abs(det); size.push([s, t]);
  }
  for (let i = 0; i < size.length; i++) { const a = size[i], b = size[i ^ 1] || a; if (!a) continue; const s = (a[0] + b[0]) / 2, t = (a[1] + b[1]) / 2; for (let k = 0; k < 3; k++) out.set([u.getX(i * 3 + k) * s, u.getY(i * 3 + k) * t, s, t], (i * 3 + k) * 4); }
  return out;
}
