// Volcanic Front: a volcano in the middle, rivers of lava with two bridges on each side and cracks that erupt on the way.
import { fence, row, block, site, pair, SIZE, BASE, HOME, OUTWORKS } from './common.js';

export const volcanic = {
  id: 'volcanic', name: 'Volkan Cephesi', ...SIZE, base: BASE,
  about: 'Lav nehirleri ve düzenli patlayan çatlaklar. Güvenli yol az; köprüleri tutan savaşı yönetir.',
  noise: 3.2, weather: 'ash', flora: 'basalt',
  rocks: [
    { x: 0, z: 0, rx: 42, rz: 36, h: 46, crater: true }, { x: -82, z: 132, rx: 32, rz: 42, h: 24 }, { x: 84, z: 134, rx: 34, rz: 42, h: 26 }, { x: -186, z: 96, rx: 14, rz: 24, h: 16 }, { x: 186, z: 96, rx: 14, rz: 24, h: 16 },
    { x: -128, z: 0, rx: 12, rz: 22, h: 13 }, { x: 130, z: 0, rx: 12, rz: 22, h: 13 }, { x: -132, z: 258, rx: 28, rz: 22, h: 18 }, { x: 132, z: 258, rx: 28, rz: 22, h: 18 },
  ],
  pads: [HOME, { x: -84, z: 0, r: 26 }, { x: 86, z: 0, r: 20 }, { x: -168, z: 0, r: 20 }, { x: 168, z: 0, r: 20 }, { x: 160, z: 164, r: 25 }, { x: -160, z: 164, r: 20 }],
  rivers: [{ path: [[-124, 66, 9], [-70, 59, 7], [0, 66, 9], [68, 59, 7], [122, 68, 10]], depth: 3.5, level: -0.8, lava: true, fords: [] }],
  bridges: [
    { name: 'Güneybatı Köprüsü', mirror: 'Kuzeybatı Köprüsü', x: -70, z: 59, hw: 7.5, hl: 14.5, rise: 1.1 }, { name: 'Güneydoğu Köprüsü', mirror: 'Kuzeydoğu Köprüsü', x: 68, z: 59, hw: 7.5, hl: 14.5, rise: 1.1 },
  ],
  vents: [{ x: -150, z: 92 }, { x: 150, z: 96 }, { x: -44, z: 38 }, { x: 46, z: 38 }, { x: -6, z: 108 }, { x: -118, z: 122 }, { x: 122, z: 126 }],
  blocks: [block('plant', 0, 172, 40, 24, 12), block('tank', -40, 180, 16, 16, 10), block('tank', 40, 180, 16, 16, 10), block('bunker', -112, 194, 16, 12, 5), block('bunker', 112, 194, 16, 12, 5)],
  props: [
    ...row('fuel', [[-58, 80], [-55, 83], [80, 80], [83, 83], [-28, 164], [28, 164], [-120, 34], [122, 34], [88, 304], [92, 300]]), ...row('barricade', [[-82, 84], [-76, 85.5], [-64, 85.5], [56, 85.5], [62, 86], [80, 84.5], [-150, 40], [-144, 40], [146, 40], [152, 40]]),
    ...row('container', [[-60, 188, 0.2], [60, 190, 1.5], [142, 138, 0.3], [-140, 140, 1.4], [-100, 30, 0.2], [104, 28, 1.5]]), ...row('house', [[-174, 128, 0.2], [176, 134, 1.6], [-24, 190, 0]]), ...row('car', [[-16, 140, 0.4], [18, 128, 2]]),
    ...fence(-20, 152, 20, 152), ...OUTWORKS,
  ],
  roads: [[[0, 290], [0, 222]], [[0, 222], [-60, 196], [-32, 132], [-70, 88], [-70, 30], [-84, 0]], [[0, 222], [60, 196], [34, 132], [68, 88], [68, 30], [86, 0]], [[0, 222], [-130, 214], [-164, 140], [-158, 40], [-168, 0]], [[0, 222], [130, 214], [164, 140], [160, 40], [168, 0]]],
  roadWidth: 6,
  sites: [
    site('missileTower', 'Batı Yamacı', -168), site('outpost', 'Krater Üssü', -84), site('plasmaTower', 'Lav Kulesi', 86), site('aaTower', 'Doğu Yamacı', 168),
    ...pair('outpost', 'Güney Maden Üssü', 'Kuzey Maden Üssü', 160, 164), ...pair('tower', 'Güney Kulesi', 'Kuzey Kulesi', -160, 164),
  ],
  colors: { sand: 0x5a4d47, sandDark: 0x3f3532, rock: 0x332b2b, rockTop: 0x6b4438, road: 0x71655b, pad: 0x7a7068, shore: 0x8a3a1a, bed: 0x3a1a12, water: 0xff5a14 },
  mini: { land: [84, 68, 62], road: [124, 108, 96], wall: [38, 29, 29] },
  sky: { top: 0x2f2024, horizon: 0xc96236, fog: 0x7c4634, sun: 0xffa870, power: 2.7, ground: 0x4a2c22, hemi: [0xb08a88, 0x7a3a24, 1.2], near: 130, far: 520 },
  tint: { house: 0x9c8c86 },
};
