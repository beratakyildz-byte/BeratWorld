// Arctic Warzone: two mountains with a pass between them, frozen lakes that make vehicles slide, and poor visibility.
import { fence, row, block, site, pair, SIZE, BASE, HOME, OUTWORKS } from './common.js';

export const arctic = {
  id: 'arctic', name: 'Kutup Cephesi', ...SIZE, base: BASE,
  about: 'Dağ geçidi, donmuş göller ve kar fırtınaları. Görüş kısa, buzda araçlar kayar; keşif dronları değerli.',
  noise: 3, weather: 'snow', sight: 0.82, flora: 'pine',
  rocks: [
    { x: -74, z: 122, rx: 44, rz: 50, h: 32 }, { x: 74, z: 122, rx: 44, rz: 50, h: 32 }, { x: -108, z: 0, rx: 15, rz: 24, h: 15 }, { x: 108, z: 0, rx: 15, rz: 24, h: 15 },
    { x: -184, z: 78, rx: 18, rz: 28, h: 18 }, { x: 186, z: 60, rx: 16, rz: 24, h: 18 }, { x: -132, z: 256, rx: 30, rz: 24, h: 20 }, { x: 132, z: 256, rx: 30, rz: 24, h: 20 },
  ],
  pads: [HOME, { x: -150, z: 0, r: 20 }, { x: 150, z: 0, r: 20 }, { x: 0, z: 126, r: 20 }, { x: -160, z: 165, r: 25 }, { x: 160, z: 170, r: 20 }],
  ice: [{ x: 0, z: 0, rx: 78, rz: 40 }, { x: 150, z: 104, rx: 24, rz: 28 }],
  blocks: [block('dome', -118, 170, 20, 20, 9), block('station', 120, 180, 32, 16, 7), block('dome', 36, 192, 16, 16, 7), block('station', -44, 194, 24, 12, 6)],
  rivers: [], bridges: [],
  props: [
    ...row('house', [[-126, 60, 0.2], [-132, 74, 1.4], [128, 50, -0.3], [-36, 60, 0.4], [40, 62, 1.8]]), ...row('fuel', [[-120, 68], [134, 58], [-46, 58], [100, 186], [98, 189], [-130, 158], [88, 304], [92, 300]]),
    ...row('container', [[-104, 186, 0.2], [142, 184, 1.5], [142, 176, 1.4], [50, 208, 0.3]]), ...row('barricade', [[-16, 98], [-10, 99.5], [10, 99.5], [16, 98], [-30, 52, 0.3], [30, 52, -0.3], [-140, 36], [140, 36]]),
    ...row('car', [[12, 160, 0.5], [-14, 178, 2.1]]), ...fence(-140, 52, -120, 48), ...fence(104, 194, 136, 194), ...OUTWORKS,
  ],
  roads: [[[0, 290], [0, 40]], [[0, 222], [-110, 212], [-146, 150], [-146, 40], [-150, 0]], [[0, 222], [110, 210], [146, 150], [128, 100], [140, 50], [150, 0]]],
  roadWidth: 6,
  sites: [
    site('missileTower', 'Batı Buzulu', -150), site('outpost', 'Buz Gölü Üssü', 0), site('plasmaTower', 'Doğu Buzulu', 150),
    ...pair('aaTower', 'Güney Geçidi', 'Kuzey Geçidi', 0, 126), ...pair('outpost', 'Güney İstasyonu', 'Kuzey İstasyonu', -160, 165), ...pair('tower', 'Güney Kulesi', 'Kuzey Kulesi', 160, 170),
  ],
  colors: { sand: 0xdfe8ee, sandDark: 0xb9c8d4, rock: 0x5f6a76, rockTop: 0xeef4f8, road: 0x8d959c, pad: 0x9aa3ab, shore: 0xb7c9d3, bed: 0x6f8794, water: 0x7fb2cc, ice: 0x8fc3dc },
  mini: { land: [128, 142, 153], road: [168, 178, 186], wall: [58, 66, 76] },
  sky: { top: 0x5f86a8, horizon: 0xdbe6ee, fog: 0xcfdce6, sun: 0xfff0dc, power: 2.6, ground: 0xc4d2dc, hemi: [0xc4d8ea, 0xaebfcc, 1.05], near: 110, far: 430 },
  tint: { house: 0xa8bccb },
};
