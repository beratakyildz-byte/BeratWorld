// Desert Frontier: open ground for tanks, two rock massifs, a river with bridges and a ford, and sandstorms.
import { fence, row, block } from './common.js';

export const desert = {
  id: 'desert', name: 'Çöl Sınırı',
  halfX: 240, halfZ: 380,        // terrain extents
  playX: 200, playZ: 340,        // playable extents
  about: 'Geniş açık alanlar, kaya kütleleri ve köprülü bir nehir. Tank savaşı için ideal; kum fırtınaları görüşü keser.',
  noise: 2.6, weather: 'sand', flora: 'scrub',
  blocks: [block('bunker', -60, 194, 16, 12, 5), block('bunker', 60, 194, 16, 12, 5), block('bunker', -184, 34, 16, 12, 5), block('bunker', 184, 34, 16, 12, 5)],
  // steep rock masses: x, z, rx, rz, h. mirrored when z != 0
  rocks: [
    { x: -76, z: 130, rx: 40, rz: 58, h: 25 }, { x: 76, z: 130, rx: 40, rz: 58, h: 25 },
    { x: -98, z: 0, rx: 23, rz: 34, h: 19 }, { x: 104, z: 0, rx: 23, rz: 34, h: 19 },
    { x: 5, z: 0, rx: 14, rz: 20, h: 12 },
    { x: -178, z: 82, rx: 18, rz: 24, h: 14 }, { x: 178, z: 82, rx: 18, rz: 24, h: 14 },
    { x: -140, z: 262, rx: 30, rz: 26, h: 18 }, { x: 140, z: 262, rx: 30, rz: 26, h: 18 },
  ],
  // flattened building ground: x, z, r. mirrored when z != 0
  pads: [
    { x: 0, z: 288, r: 72 }, { x: -150, z: 0, r: 20 }, { x: -45, z: 0, r: 20 },
    { x: 55, z: 0, r: 27 }, { x: 150, z: 0, r: 20 },
    { x: -168, z: 158, r: 25 }, { x: 168, z: 158, r: 20 },
  ],
  // Rivers: path of [x, z, half width], depth of the bed below the banks, height of the water. fords: shallow places every vehicle can cross.
  // The river ends before the outer lanes, so losing every bridge never cuts the map in two.
  rivers: [{
    path: [[-116, 61, 10], [-80, 57, 7], [-37.5, 58, 7], [2.5, 59, 7.5], [42.5, 58, 7], [82, 56, 7], [118, 60, 10]],
    depth: 3.5, level: -0.9, fords: [{ x: 2.5, z: 59, r: 10, depth: 1.5 }],
  }],
  // Bridges run north to south. half width, half length and rise of the deck.
  bridges: [
    { name: 'Güneybatı Köprüsü', mirror: 'Kuzeybatı Köprüsü', x: -37.5, z: 58, hw: 7.5, hl: 14.5, rise: 1.1 },
    { name: 'Güneydoğu Köprüsü', mirror: 'Kuzeydoğu Köprüsü', x: 42.5, z: 58, hw: 7.5, hl: 14.5, rise: 1.1 },
  ],
  // Destructible scenery, see PROPS in config.js.
  props: [
    // hamlets beside the outer lanes
    ...row('house', [[-132, 106, 0.2], [-128, 90, 1.7], [-135, 76, 0.1], [132, 106, -0.2], [128, 90, 1.4], [135, 76, 0]]),
    ...row('fuel', [[-138, 97], [138, 97], [141, 93]]), ...fence(-122, 114, -140, 116), ...fence(-121, 76, -129, 77), ...fence(122, 114, 140, 116), ...fence(121, 76, 129, 77),
    // bridgeheads: fuel depots close enough to hurt whoever crosses
    ...row('fuel', [[-24, 78], [-20, 75], [56, 78], [60, 75]]), ...fence(-28, 84, -14, 84), ...fence(44, 84, 56, 84),
    // the ford is watched from behind concrete
    ...row('barricade', [[-9, 80], [-3.5, 81.5], [9, 81.5], [14.5, 80]]),
    // ruins of the old town around the middle
    ...row('house', [[-70, 32, 0.4], [80, 35, 0.3], [24, 34, 1.5]]), ...row('fuel', [[-63, 38], [30, 28]]), ...row('barricade', [[-58, 28, 0.5], [-32, 27, -0.4], [74, 27, -0.5]]), ...fence(-76, 40, -66, 42), ...fence(84, 42, 92, 38),
    // storage near the second line
    ...row('house', [[-128, 152, 0.6], [130, 152, -0.6]]), ...row('fuel', [[-134, 158], [136, 158], [185, 172]]), ...fence(150, 176, 164, 182),
    // around the base: huts, a fuel depot and barricades covering the flanks
    ...row('house', [[-86, 270, 0.1], [-84, 256, 0.1], [88, 262, 1.6]]), ...row('fuel', [[88, 304], [93, 301], [89, 298]]), ...row('barricade', [[-39, 226, 0.2], [-44.5, 224.5, 0.3], [-50, 222.5, 0.4], [39, 226, -0.2], [44.5, 224.5, -0.3], [50, 222.5, -0.4]]), ...fence(80, 312, 96, 310), ...fence(98, 308, 98, 294),
  ],
  roads: [
    [[0, 290], [0, 222]],
    [[0, 222], [-20, 130], [-37.5, 86], [-37.5, 34], [-45, 14], [-45, 0]],
    [[0, 222], [20, 130], [42.5, 86], [42.5, 34], [55, 20], [55, 0]],
    [[0, 222], [-100, 212], [-150, 150], [-150, 0]],
    [[0, 222], [100, 212], [150, 150], [150, 0]],
  ],
  roadWidth: 6,
  base: {
    spawn: { x: 0, z: 268 }, rally: { x: 0, z: 215 }, service: { x: -17, z: 283 }, // service: where damaged vehicles stop for repairs
    hq: { x: 0, z: 310 }, factory: { x: 60, z: 292 }, shieldgen: { x: -44, z: 304 },
    turrets: [{ x: -27, z: 248 }, { x: 27, z: 248 }], barriers: [{ x: -27, z: 235.5 }, { x: 27, z: 235.5 }],
    battery: { x: -56, z: 260 }, radar: { x: -68, z: 284 }, generator: { x: 34, z: 323 }, repairbay: { x: -33, z: 283 }, platform: { x: 0, z: 268 },
    exits: [{ x: 60, z: 268 }, { x: 49, z: 265 }, { x: 71, z: 265 }, { x: 60, z: 256 }],
  },
  sites: [
    { type: 'missileTower', name: 'Batı Kulesi', x: -150, z: 0 },
    { type: 'plasmaTower', name: 'Merkez Kule', x: -45, z: 0 },
    { type: 'outpost', name: 'Merkez İleri Üs', x: 55, z: 0, exits: [{ x: 55, z: 19 }, { x: 55, z: -19 }, { x: 40, z: 17 }, { x: 40, z: -17 }, { x: 70, z: 17 }, { x: 70, z: -17 }] },
    { type: 'aaTower', name: 'Doğu Kulesi', x: 150, z: 0 },
    // One outpost and one tower on each side, exact mirror images.
    { type: 'outpost', name: 'Güney İleri Üs', x: -168, z: 158, exits: [{ x: -168, z: 138 }, { x: -168, z: 178 }, { x: -151, z: 146 }, { x: -151, z: 170 }, { x: -185, z: 144 }, { x: -185, z: 172 }] },
    { type: 'outpost', name: 'Kuzey İleri Üs', x: -168, z: -158, exits: [{ x: -168, z: -138 }, { x: -168, z: -178 }, { x: -151, z: -146 }, { x: -151, z: -170 }, { x: -185, z: -144 }, { x: -185, z: -172 }] },
    { type: 'tower', name: 'Güney Kulesi', x: 168, z: 158 },
    { type: 'tower', name: 'Kuzey Kulesi', x: 168, z: -158 },
  ],
  colors: { sand: 0xc79a63, sandDark: 0xa87b4b, rock: 0x8d5a3c, rockTop: 0xb98555, road: 0x6f6257, pad: 0x7b756d, shore: 0x8f9a52, bed: 0x5d5238, water: 0x1f6f78 },
  mini: { land: [104, 78, 53], road: [128, 113, 98], wall: [62, 44, 34] },
  sky: { top: 0x3d6a94, horizon: 0xf0c794, fog: 0xdcb58a, sun: 0xffe2b8 },
};
