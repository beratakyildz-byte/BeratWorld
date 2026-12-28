// Industrial Zone: factory halls with narrow lanes between them, an elevated road above the west lane and a container port in the east.
import { fence, row, block, site, pair, SIZE, BASE, HOME, OUTWORKS } from './common.js';

export const industrial = {
  id: 'industrial', name: 'Sanayi Bölgesi', ...SIZE, base: BASE,
  about: 'Fabrikalar arasında dar geçitler, batıda yükseltilmiş yol, doğuda konteyner limanı. Ağır tanklar ve savunma hatları için.',
  noise: 0.5, weather: 'rain', edge: { h: 16, noise: 12 }, flora: 'scrap',
  rocks: [{ x: -196, z: 214, rx: 16, rz: 34, h: 12 }, { x: 192, z: 226, rx: 18, rz: 26, h: 12 }],
  pads: [HOME, { x: -160, z: 0, r: 20 }, { x: -60, z: 0, r: 20 }, { x: 30, z: 0, r: 27 }, { x: 150, z: 0, r: 20 }, { x: 165, z: 165, r: 25 }, { x: -165, z: 160, r: 20 }],
  ridges: [{ path: [[-122, 28], [-122, 152]], w: 9, h: 7, ramp: 38 }],
  blocks: [
    block('plant', -70, 84, 60, 48, 16), block('plant', 76, 92, 56, 56, 18), block('warehouse', -64, 160, 48, 24, 10), block('warehouse', 60, 166, 40, 28, 10),
    block('tank', -170, 90, 20, 20, 14), block('tank', -170, 118, 20, 20, 12), block('stack', 130, 66, 12, 36, 8), block('stack', 158, 78, 12, 36, 8), block('stack', 186, 66, 12, 36, 8),
  ],
  rivers: [], bridges: [],
  props: [
    ...row('container', [[146, 40, 0.1], [172, 44, 1.5], [120, 30, 0.4], [96, 24, 1.5], [-20, 40, 0.2], [-13, 40, 0.15], [4, 60, 1.5], [22, 96, 0], [-22, 126, 1.4], [146, 128, 0.2], [153, 128, 0.2], [180, 120, 1.5], [-150, 60, 0.3], [-102, 178, 0], [-102, 185, 0.1], [96, 196, 1.5]]),
    ...row('fuel', [[-148, 90], [-150, 118], [36, 126], [32, 129], [-34, 64], [112, 140], [118, 143], [90, 304], [94, 300]]),
    ...row('barricade', [[-9, 78], [-3, 79.5], [3, 79.5], [9, 78], [-90, 26, 0.3], [-84, 28, 0.2], [66, 30, -0.2], [72, 28, -0.3], [-144, 30], [-138, 30], [178, 20, 0.4]]),
    ...row('car', [[-14, 150, 0.4], [12, 176, 2], [108, 170, 1], [-112, 206, 1.4], [40, 52, 0.7], [-92, 44, 2.4]]),
    ...fence(120, 104, 120, 124), ...fence(-30, 196, -54, 196), ...fence(34, 200, 58, 200), ...fence(-190, 140, -190, 176), ...OUTWORKS,
  ],
  roads: [[[0, 290], [0, 0]], [[0, 222], [100, 206], [114, 150], [114, 40], [150, 0]], [[0, 222], [-122, 190], [-122, 0]], [[-122, 190], [-148, 150], [-148, 20], [-160, 0]], [[0, 0], [-60, 0]]],
  roadWidth: 7,
  sites: [
    site('missileTower', 'Batı Deposu', -160), site('plasmaTower', 'Döküm Kulesi', -60), site('outpost', 'Merkez Fabrika', 30), site('aaTower', 'Liman Kulesi', 150),
    ...pair('outpost', 'Güney Santrali', 'Kuzey Santrali', 165, 165), ...pair('tower', 'Güney Kulesi', 'Kuzey Kulesi', -165, 160),
  ],
  colors: { sand: 0x807c74, sandDark: 0x67635d, rock: 0x56524c, rockTop: 0x77716a, road: 0x474543, pad: 0x928d84, shore: 0x6d7050, bed: 0x3c3b36, water: 0x35564f },
  mini: { land: [92, 88, 82], road: [126, 120, 112], wall: [46, 43, 41] },
  sky: { top: 0x54677a, horizon: 0xd2b894, fog: 0xa99c8b, sun: 0xffdcb0, power: 2.7, ground: 0x6b655c, hemi: [0xaebccb, 0x6b655c, 1] },
  tint: { house: 0xb9bcc0 },
};
