// Island Fortress: three islands between two channels. Three bridges and two sandbars on each side are the only ways across.
import { fence, row, block, site, pair, SIZE, BASE, HOME, OUTWORKS } from './common.js';

export const island = {
  id: 'island', name: 'Ada Kalesi', ...SIZE, base: BASE,
  about: 'Üç adayı iki boğaz ayırır. Üç köprü ve iki sığlık dışında geçit yok; hover modu ve hava birlikleri suyu aşar.',
  noise: 2.4, weather: 'fog', edge: { sea: true, level: -0.9 }, flora: 'palm',
  rocks: [
    { x: -66, z: 0, rx: 18, rz: 24, h: 15 }, { x: 66, z: 0, rx: 18, rz: 24, h: 15 }, { x: -84, z: 156, rx: 30, rz: 24, h: 20 }, { x: 88, z: 158, rx: 30, rz: 24, h: 20 },
    { x: -178, z: 232, rx: 18, rz: 30, h: 17 }, { x: 178, z: 232, rx: 18, rz: 30, h: 17 },
  ],
  pads: [HOME, { x: 0, z: 0, r: 30 }, { x: -130, z: 0, r: 20 }, { x: 130, z: 0, r: 20 }, { x: -156, z: 152, r: 25 }, { x: 156, z: 152, r: 20 }, { x: 0, z: 130, r: 20 }],
  rivers: [{ path: [[-226, 80, 15], [-60, 75, 14], [60, 75, 14], [226, 80, 15]], depth: 5, level: -0.9, fords: [{ x: -170, z: 78, r: 13, depth: 1.5 }, { x: 170, z: 78, r: 13, depth: 1.5 }] }],
  bridges: [
    { name: 'Güneybatı Köprüsü', mirror: 'Kuzeybatı Köprüsü', x: -104, z: 76.5, hw: 7.5, hl: 22, rise: 1.5 }, { name: 'Güney Ana Köprüsü', mirror: 'Kuzey Ana Köprüsü', x: 0, z: 75, hw: 9, hl: 22, rise: 1.5 },
    { name: 'Güneydoğu Köprüsü', mirror: 'Kuzeydoğu Köprüsü', x: 104, z: 76.5, hw: 7.5, hl: 22, rise: 1.5 },
  ],
  blocks: [block('lighthouse', -186, 114, 12, 12, 26), block('ship', 52, 76, 64, 16, 9), block('crane', -46, 106, 12, 12, 18), block('warehouse', 48, 112, 32, 16, 8), block('bunker', -36, 42, 16, 12, 5), block('bunker', 36, 42, 16, 12, 5), block('crane', 186, 114, 12, 12, 18)],
  props: [
    ...row('container', [[-60, 104, 0.1], [-60, 111, 0.1], [-32, 108, 1.5], [70, 128, 1.5], [24, 108, 0.2], [-24, 26, 1.5], [26, 28, 1.4]]), ...row('house', [[-128, 110, 0.2], [128, 108, 1.7], [-146, 44, 0.3], [148, 42, 1.4]]), ...row('fuel', [[-116, 106], [116, 104], [16, 110], [20, 113], [-100, 40], [102, 40], [88, 304], [92, 300]]),
    ...row('barricade', [[-13, 104], [-7, 105.5], [7, 105.5], [13, 104], [-12, 46], [-6, 44.5], [6, 44.5], [12, 46], [-112, 48], [-96, 48], [96, 48], [112, 48]]), ...row('car', [[10, 176, 0.4], [-12, 194, 2]]), ...fence(-160, 108, -140, 106), ...fence(140, 106, 160, 108), ...OUTWORKS,
  ],
  roads: [[[0, 290], [0, 0]], [[0, 222], [-116, 210], [-128, 140], [-104, 104], [-104, 44], [-130, 0]], [[0, 222], [116, 210], [128, 140], [104, 104], [104, 44], [130, 0]], [[-128, 140], [-168, 104], [-168, 50], [-130, 0]], [[128, 140], [168, 104], [168, 50], [130, 0]]],
  roadWidth: 6,
  sites: [
    site('missileTower', 'Batı Burnu', -130), site('outpost', 'Ada Kalesi', 0), site('plasmaTower', 'Doğu Burnu', 130),
    ...pair('aaTower', 'Güney Köprübaşı', 'Kuzey Köprübaşı', 0, 130), ...pair('outpost', 'Güney Limanı', 'Kuzey Limanı', -156, 152), ...pair('tower', 'Güney Kulesi', 'Kuzey Kulesi', 156, 152),
  ],
  colors: { sand: 0xd8c792, sandDark: 0x7f9a55, rock: 0x7d7468, rockTop: 0x6f8f4c, road: 0x8b8272, pad: 0x98948a, shore: 0xe6d9a8, bed: 0x5f7f78, water: 0x1f86a0 },
  mini: { land: [120, 122, 78], road: [158, 148, 126], wall: [62, 58, 48] },
  sky: { top: 0x2f7cc0, horizon: 0xd6e8ea, fog: 0xb9d6de, sun: 0xfff0d2, power: 3.2, ground: 0x7a8a6a, hemi: [0xa8d0ec, 0x8a8a5a, 1], near: 170, far: 680 },
  tint: { house: 0xf0e2c8 },
};
