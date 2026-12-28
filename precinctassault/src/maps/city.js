// Future City: a grid of streets between skyscrapers, half of them in ruins. Short lines of sight, ambushes at every corner, one elevated highway.
import { fence, row, block, site, pair, SIZE, BASE, HOME, OUTWORKS } from './common.js';

export const city = {
  id: 'city', name: 'Gelecek Şehri', ...SIZE, base: BASE,
  about: 'Gökdelenler arasında sokak savaşı. Görüş hattı kısa, her köşe pusu yeri; yükseltilmiş otoyol merkeze tepeden bakar.',
  noise: 0.4, weather: 'rain', edge: { h: 7, noise: 5, skyline: true }, flora: 'rubble',
  rocks: [],
  pads: [HOME],
  ridges: [{ path: [[115, 26], [115, 190]], w: 9, h: 8, ramp: 42 }],
  blocks: [
    block('skyscraper', -32, 60, 32, 32, 30), block('ruin', 32, 60, 32, 32, 13), block('office', -84, 60, 32, 32, 22), block('skyscraper', 84, 60, 32, 32, 26), block('office', -150, 60, 44, 32, 16), block('ruin', 150, 60, 44, 32, 11),
    block('ruin', -32, 120, 32, 32, 15), block('skyscraper', 32, 120, 32, 32, 32), block('skyscraper', -150, 120, 44, 32, 28), block('office', 150, 120, 44, 32, 20),
    block('office', -32, 176, 32, 32, 18), block('office', 32, 176, 32, 32, 16), block('skyscraper', -84, 176, 32, 32, 24), block('ruin', 84, 176, 32, 32, 12), block('ruin', -150, 176, 44, 32, 10), block('skyscraper', 150, 176, 44, 32, 27),
  ],
  rivers: [], bridges: [],
  props: [
    ...row('car', [[-10, 52, 0.2], [11, 70, 3], [-9, 96, 0.4], [8, 118, 2.9], [-11, 140, 0.1], [10, 164, 3.3], [-58, 48, 0.1], [-56, 80, 0.4], [58, 66, 3], [60, 100, 0.2], [-58, 160, 0], [57, 178, 3.1], [-20, 90, 1.6], [22, 91, 1.5], [-118, 58, 0.1], [-112, 92, 0.7], [-116, 150, 3], [-186, 60, 0], [-182, 104, 0.3], [186, 72, 3.2], [182, 130, 0.1], [-60, 26, 1.2], [52, 28, 1.8], [104, 198, 1.5], [-104, 200, 1.4]]),
    ...row('barricade', [[-12, 42], [-6, 43.5], [6, 43.5], [12, 42], [-104, 34, 0.4], [-98, 36, 0.3], [-190, 44], [-184, 44], [184, 40], [190, 40], [-54, 104, 1.57], [-54, 112, 1.57]]),
    ...row('container', [[-110, 118, 0], [-110, 125, 0.1], [180, 152, 1.5], [64, 146, 0.3], [-64, 148, 1.5]]), ...row('fuel', [[-110, 134], [62, 140], [-190, 150], [-187, 153], [88, 304], [92, 300]]),
    ...fence(-20, 204, -44, 204), ...fence(20, 204, 44, 204), ...OUTWORKS,
  ],
  roads: [[[0, 290], [0, 0]], [[0, 206], [-115, 206], [-115, 0]], [[0, 206], [186, 206], [186, 0]], [[0, 206], [115, 206], [115, 0]], [[-115, 206], [-186, 200], [-186, 0]], [[-186, 90], [58, 90]], [[-186, 0], [96, 0]], [[-58, 206], [-58, 0]], [[58, 206], [58, 0]]],
  roadWidth: 8,
  sites: [
    site('aaTower', 'Batı Kapısı', -186), site('plasmaTower', 'Batı Kavşağı', -84), site('outpost', 'Meydan Üssü', 0), site('missileTower', 'Doğu Kavşağı', 84),
    ...pair('outpost', 'Güney Plazası', 'Kuzey Plazası', -84, 120), ...pair('tower', 'Güney Kulesi', 'Kuzey Kulesi', 84, 120),
  ],
  colors: { sand: 0x5d6068, sandDark: 0x4c4f58, rock: 0x43464f, rockTop: 0x5d616c, road: 0x32343b, pad: 0x737781, shore: 0x5d6068, bed: 0x33353c, water: 0x2b4a63 },
  mini: { land: [84, 87, 98], road: [122, 126, 140], wall: [38, 40, 50] },
  sky: { top: 0x27305a, horizon: 0xe08a68, fog: 0x7d6a7e, sun: 0xffb48a, power: 2.7, ground: 0x4a4c58, hemi: [0x8c9cd8, 0x5a5660, 1.25], dir: [-0.62, 0.42, 0.5], shafts: 2 },
  tint: { house: 0xa4a8b4 },
};
