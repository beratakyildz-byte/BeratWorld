// All balance values live here. Simulation code must not hard-code gameplay numbers.

export const NEUTRAL = -1, PLAYER = 0, ENEMY = 1;
export const TEAM_NAMES = ['Kızıl Komuta', 'Mavi Komuta'];

// vs: damage multiplier per target class. pen: share of armor ignored.
export const WEAPONS = {
  autocannon: { name: 'Otomatik Top', short: 'Top', dmg: 13, interval: 0.115, speed: 210, range: 130, pen: 0.2, mag: 70, reload: 1.8, spread: 0.008, vs: { light: 1, mech: 1, structure: 0.4 } },
  plasma: { name: 'Plazma Topu', short: 'Plazma', dmg: 120, interval: 1.1, speed: 120, range: 160, pen: 0.55, splash: 7, mag: 5, reload: 2.8, vs: { light: 1, mech: 1, structure: 1 } },
  // hitscan: hits the moment it is fired. gravity: lobbed in an arc, speed is only the upper limit.
  railgun: { name: 'Ray Topu', short: 'Ray', dmg: 170, interval: 1.7, hitscan: true, range: 240, pen: 0.85, mag: 4, reload: 3.4, vs: { light: 1, mech: 1, structure: 0.5 } },
  mortar: { name: 'Havan', short: 'Havan', dmg: 130, interval: 1.5, speed: 80, gravity: 40, range: 150, pen: 0.5, splash: 13, mag: 3, reload: 4, vs: { light: 0.9, mech: 0.8, structure: 1.4 } },
  missile: { name: 'Güdümlü Füze', short: 'Füze', dmg: 95, interval: 0.3, speed: 85, range: 190, pen: 0.4, splash: 5, mag: 6, recharge: 3.2, homing: 2.6, vs: { light: 1.2, mech: 1, structure: 0.8 } },
  // Vehicles. noAir: cannot be aimed at aircraft. minRange: too close to hit. fly: like air, but for real aircraft only.
  raptorCannon: { name: 'Raptor Topu', dmg: 42, interval: 1.05, speed: 150, range: 56, pen: 0.35, splash: 2.5, spread: 0.012, vs: { light: 1, heavy: 0.75, fly: 0.6, mech: 0.7, structure: 0.95 } },
  titanCannon: { name: 'Titan Ağır Topu', dmg: 150, interval: 2.7, speed: 165, range: 66, pen: 0.6, splash: 4, spread: 0.008, noAir: true, vs: { light: 0.8, heavy: 1.25, mech: 0.85, structure: 1.35 } },
  viperGun: { name: 'Viper Makinelisi', dmg: 8, interval: 0.13, speed: 220, range: 62, pen: 0.15, spread: 0.022, vs: { light: 1, heavy: 0.5, fly: 0.9, mech: 0.6, structure: 0.4 } },
  viperMissile: { name: 'Viper Füzesi', dmg: 62, interval: 3.4, speed: 80, range: 82, pen: 0.45, splash: 4, homing: 2.6, vs: { light: 1.1, heavy: 1, fly: 0.8, mech: 0.7, structure: 0.7 } },
  phantomGun: { name: 'Phantom Darbe Topu', dmg: 20, interval: 0.16, speed: 260, range: 78, pen: 0.3, spread: 0.01, vs: { light: 0.9, heavy: 0.6, fly: 1.4, mech: 0.6, structure: 0.4 } },
  phantomMissile: { name: 'Phantom Füzesi', dmg: 95, interval: 3, speed: 125, range: 130, pen: 0.5, splash: 4, homing: 3.4, vs: { light: 0.9, heavy: 1, fly: 1.5, mech: 0.7, structure: 0.7 } },
  siegeCannon: { name: 'Kuşatma Obüsü', dmg: 230, interval: 6, speed: 120, gravity: 40, range: 170, minRange: 42, pen: 0.6, splash: 11, noAir: true, vs: { light: 0.7, heavy: 0.8, mech: 0.6, structure: 1.6 } },
  dreadCannon: { name: 'Dreadnought Ana Topu', dmg: 210, interval: 1.7, speed: 150, range: 82, pen: 0.65, splash: 8, spread: 0.008, noAir: true, vs: { light: 0.9, heavy: 1.2, mech: 0.75, structure: 1.4 } },
  dreadGun: { name: 'Dreadnought Savunma Topu', dmg: 11, interval: 0.14, speed: 210, range: 66, pen: 0.2, spread: 0.02, vs: { light: 1, heavy: 0.5, fly: 1.1, mech: 0.6, structure: 0.3 } },
  repairGun: { name: 'Hafif Makineli', dmg: 7, interval: 0.35, speed: 190, range: 40, pen: 0.1, spread: 0.03, vs: { light: 1, heavy: 0.4, fly: 0.7, mech: 0.6, structure: 0.3 } },
  droneGun: { name: 'Drone Lazeri', dmg: 5, interval: 0.3, speed: 220, range: 45, pen: 0.1, spread: 0.02, vs: { light: 1, heavy: 0.4, fly: 1, mech: 0.6, structure: 0.3 } },
  // Structures. energy: taken from the faction for every shot. groundRange: reach against targets that are not airborne.
  // vs.air also applies to a mech that hovers or jumps.
  towerGun: { name: 'Kule Makinelisi', dmg: 9, interval: 0.16, speed: 200, range: 62, pen: 0.15, spread: 0.02, energy: 0.02, vs: { light: 1, heavy: 0.6, fly: 0.8, mech: 0.65, structure: 0.5 } },
  towerPlasma: { name: 'Ağır Plazma', dmg: 135, interval: 2.4, speed: 95, range: 72, pen: 0.6, splash: 5, energy: 2.5, vs: { light: 0.85, heavy: 1.5, mech: 1, air: 0.35, structure: 0.6 } },
  towerMissile: { name: 'Savunma Füzesi', dmg: 105, interval: 3, speed: 62, range: 135, groundRange: 88, pen: 0.4, splash: 4, homing: 2.4, energy: 1.6, vs: { light: 0.65, heavy: 0.6, mech: 0.6, air: 1.5, structure: 0.5 } },
  flak: { name: 'Uçaksavar', dmg: 15, interval: 0.2, speed: 230, range: 120, groundRange: 48, pen: 0.2, splash: 3, spread: 0.02, energy: 0.05, vs: { light: 0.3, heavy: 0.15, mech: 0.3, air: 1.5, structure: 0.2 } },
  baseMissile: { name: 'Üs Füzesi', dmg: 80, interval: 4, speed: 66, range: 140, groundRange: 78, pen: 0.4, splash: 4, homing: 2.6, energy: 1.6, vs: { light: 0.7, heavy: 0.7, mech: 0.6, air: 1.5, structure: 0.5 } },
  baseGun: { name: 'Üs Tareti', dmg: 44, interval: 0.85, speed: 170, range: 76, pen: 0.4, splash: 2, spread: 0.01, energy: 0.15, vs: { light: 1, heavy: 0.9, fly: 0.7, mech: 0.75, structure: 0.5 } },
};

// Blade strike: only in walker mode. arc is the half angle in front of the torso, reach is measured from the hull.
export const MELEE = { name: 'Enerji Kılıcı', short: 'Kılıç', dmg: 190, pen: 0.7, reach: 4.6, arc: 1.1, windup: 0.16, time: 0.48, cooldown: 1.1, lunge: 26, vs: { light: 1, mech: 1, structure: 0.45 } };
export const ABILITY = { name: 'Şok Dalgası', short: 'Şok', dmg: 170, radius: 20, cooldown: 18, pen: 0.6 };

export const MECH = {
  name: 'Komuta Mech', cls: 'mech', hp: 950, armor: 0.3, radius: 2.4, height: 6.4, sight: 190,
  walk: 15, sprint: 23, hover: 34, boost: 58, accelWalk: 9, accelHover: 2.6, brake: 6,
  jump: 17, gravity: 30, maxClimb: 1.25,
  energy: 100, energyRegen: 15, sprintCost: 16, boostCost: 26,
  weapons: ['autocannon', 'plasma', 'railgun', 'mortar'], swapDelay: 0.25,
  transformTime: 1.1, respawn: 8, outpostRespawn: 12, passiveRegen: 4, repairRegen: 45,
  respawnFrom: 120, respawnGrow: 2, respawnMax: 24, // from this second on every minute of battle adds this many seconds to the return, up to a limit: late victories in a duel decide the war
  reward: { energy: 60, alloy: 40, cp: 3 }, // for the side that destroys it
};

// ai: behaviour, see sim/unitAI.js (ground) and sim/flight.js (air). captures: may take towers and outposts.
// second: another gun with its own turret; own: it also picks its own target. alt: flying height above the ground.
export const UNITS = {
  raptor: {
    name: 'Raptor Saldırı Tankı', short: 'Raptor', role: 'Standart kara taarruzu', cls: 'light', ai: 'assault', captures: true,
    desc: 'Dengeli zırh ve seri atışlı top. Rotasını kendi bulur, nokta ele geçirir, gruptaki tanklarla birlikte saldırır.',
    good: 'Hafif araçlar', bad: 'Ağır tanklar, plazma kuleleri',
    cost: { energy: 100, alloy: 50, cp: 0 }, time: 14, pop: 1,
    hp: 430, armor: 0.25, speed: 12.5, accel: 9, turn: 1.9, turretTurn: 2.6,
    radius: 3.1, height: 3, muzzle: 2.7, muzzleFwd: 5.2, weapon: 'raptorCannon', detect: 88,
    reward: { energy: 25, alloy: 10, cp: 1 },
  },
  titan: {
    name: 'Titan Ağır Tankı', short: 'Titan', role: 'Zırhlı yarma', cls: 'heavy', ai: 'breaker', captures: true,
    desc: 'Kalın zırh ve ağır top. Önce ağır düşmanlara ve kulelere yönelir, yanındaki hafif araçları korur, kaçanı kovalamaz.',
    good: 'Ağır araçlar, kuleler, binalar', bad: 'Hava araçları (ateş edemez)',
    cost: { energy: 220, alloy: 130, cp: 0 }, time: 26, pop: 2,
    hp: 1180, armor: 0.42, speed: 8, accel: 5, turn: 1.2, turretTurn: 1.5,
    radius: 4, height: 3.9, muzzle: 3.35, muzzleFwd: 7.6, weapon: 'titanCannon', detect: 90,
    reward: { energy: 55, alloy: 35, cp: 2 },
  },
  viper: {
    name: 'Viper Saldırı Helikopteri', short: 'Viper', role: 'Yakın hava desteği', cls: 'air', air: true, ai: 'gunship',
    desc: 'Araziyi aşar, kara birliklerinin üstünde devriye gezer. Hedefin çevresinde dönerek makineli ve güdümlü füze atar.',
    good: 'Tanklar', bad: 'Hava savunma ve füze kuleleri, Phantom',
    cost: { energy: 180, alloy: 110, cp: 3 }, time: 22, pop: 2, avoid: 0.62,
    hp: 400, armor: 0.18, speed: 27, accel: 16, turn: 2.4, turretTurn: 3, arc: 1.7, alt: 16,
    radius: 3, height: 3, muzzle: 0.5, muzzleFwd: 3.2, weapon: 'viperGun', detect: 110,
    second: { weapon: 'viperMissile', turn: 9, arc: 0.6, muzzle: 0.9, muzzleFwd: 1, side: 2.1 },
    reward: { energy: 45, alloy: 30, cp: 2 },
  },
  phantom: {
    name: 'Phantom Savaş Uçağı', short: 'Phantom', role: 'Hava üstünlüğü', cls: 'air', air: true, ai: 'fighter',
    desc: 'Hiç durmaz: dalar, ateş eder, geçer ve yeniden döner. Önce düşman hava araçlarını, sonra değerli hedefleri avlar.',
    good: 'Hava araçları, değerli hedefler', bad: 'Hava savunma kuleleri',
    cost: { energy: 250, alloy: 180, cp: 6 }, time: 30, pop: 2, avoid: 0.55,
    hp: 480, armor: 0.24, speed: 54, minSpeed: 27, accel: 22, turn: 1.5, turretTurn: 6, arc: 0.5, alt: 28,
    radius: 3.2, height: 2.4, muzzle: 0.6, muzzleFwd: 4, side: 0.9, weapon: 'phantomGun', detect: 170,
    second: { weapon: 'phantomMissile', turn: 9, arc: 0.7, muzzle: 0.2, muzzleFwd: 1, side: 2.4 },
    reward: { energy: 65, alloy: 45, cp: 3 },
  },
  siege: {
    name: 'Kuşatma Topçusu', short: 'Kuşatma', role: 'Uzun menzilli topçu', cls: 'light', ai: 'siege',
    desc: 'Cephenin gerisinde ayaklarını açıp yapıları döver. Araçlara ancak gördüğünde ya da drone işaretlediğinde ateş eder.',
    good: 'Kuleler, ileri üsler, karargâh', bad: 'Yakın dövüş, hava araçları',
    cost: { energy: 200, alloy: 140, cp: 3 }, time: 26, pop: 2,
    hp: 420, armor: 0.15, speed: 7.5, accel: 4, turn: 1.1, turretTurn: 0.8, deploy: 1.5,
    radius: 3.7, height: 3.8, muzzle: 7, muzzleFwd: 3.8, weapon: 'siegeCannon', detect: 80,
    reward: { energy: 50, alloy: 35, cp: 2 },
  },
  repair: {
    name: 'Onarım Destek Aracı', short: 'Onarım', role: 'Cephe desteği', cls: 'light', ai: 'repair',
    desc: 'Zırhlı birlikleri izler, hasarlı araçları ve mechini sahada onarır. Tehlike yaklaşınca geri çekilir.',
    good: 'Uzun süren saldırılar', bad: 'Doğrudan çatışma',
    cost: { energy: 100, alloy: 60, cp: 0 }, time: 16, pop: 1,
    hp: 340, armor: 0.2, speed: 13, accel: 9, turn: 2, turretTurn: 3, heal: 24, healRange: 15,
    radius: 3, height: 3.2, muzzle: 3, muzzleFwd: 1.6, weapon: 'repairGun', detect: 70,
    reward: { energy: 25, alloy: 15, cp: 1 },
  },
  scout: {
    name: 'Keşif Dronu', short: 'Drone', role: 'Keşif', cls: 'air', air: true, ai: 'scout',
    desc: 'Noktaları sırayla gezer, gördüğü düşmanı işaretler. İşaretli hedef haritada parlar ve fazladan hasar alır.',
    good: 'Topçuya ve taarruza hedef göstermek', bad: 'Her tür ateş',
    cost: { energy: 60, alloy: 30, cp: 0 }, time: 8, pop: 1, avoid: 0.95,
    hp: 110, armor: 0, speed: 36, accel: 30, turn: 4, turretTurn: 6, arc: 3.2, alt: 23, spot: true,
    radius: 1.7, height: 1.4, muzzle: 0, muzzleFwd: 1.2, weapon: 'droneGun', detect: 130,
    reward: { energy: 12, alloy: 6, cp: 1 },
  },
  dreadnought: {
    name: 'Dreadnought', short: 'Dreadnought', role: 'Nihai ağır taarruz', cls: 'heavy', ai: 'dreadnought', captures: true, limit: 1,
    desc: 'Savaşın kaderini değiştiren zırhlı kale. İkiz ana top, kendi hedefini seçen savunma topu. Aynı anda yalnızca bir tane.',
    good: 'Her tür kara hedefi ve savunma hattı', bad: 'Yavaşlık, toplu hava saldırısı',
    cost: { energy: 650, alloy: 420, cp: 15 }, time: 75, pop: 5,
    phases: ['İskelet kuruluyor', 'Zırh plakaları takılıyor', 'Ana toplar monte ediliyor', 'Reaktör ateşleniyor'],
    hp: 5600, armor: 0.52, speed: 5.6, accel: 2.5, turn: 0.55, turretTurn: 0.8,
    radius: 6.4, height: 8.5, muzzle: 6.5, muzzleFwd: 10.7, side: 1.3, weapon: 'dreadCannon', detect: 105,
    second: { weapon: 'dreadGun', turn: 3, muzzle: 8.3, muzzleFwd: 2, own: true },
    reward: { energy: 200, alloy: 150, cp: 12 },
  },
};

export const STRUCTURES = {
  // hint: what the building does, shown in the command panel. loss: what its owner misses once it is destroyed.
  // minor: vehicles shoot at it in passing but do not stop for it. flat: driven over, never in the way. offline: switches back on by itself after this many seconds.
  hq: { name: 'Karargâh', hp: 8000, armor: 0.45, radius: 14, height: 22, cls: 'structure', sight: 150, hint: 'Yıkılırsa savaş kaybedilir. Hasar aldıkça kalkanın dolması yavaşlar', loss: 'savaş kaybedildi' },
  factory: { name: 'Araç Fabrikası', hp: 2400, armor: 0.35, radius: 11, height: 11, cls: 'structure', offline: 50, sight: 70, hint: 'Bütün birlikleri üretir. Hasar aldıkça üretim yavaşlar', loss: 'üretim durdu' },
  shieldgen: { name: 'Kalkan Jeneratörü', hp: 1700, armor: 0.3, radius: 5.5, height: 10, cls: 'structure', sight: 70, hint: 'Karargâhın kalkanını besler', loss: 'karargâh kalkansız kaldı' },
  turret: { name: 'Üs Tareti', hp: 1300, armor: 0.35, radius: 3.4, height: 8, cls: 'structure', sight: 105, weapon: 'baseGun', turn: 2, muzzle: 6.6, muzzleFwd: 4.5 },
  battery: { name: 'Füze Bataryası', hp: 1100, armor: 0.3, radius: 4, height: 6.5, cls: 'structure', sight: 95, weapon: 'baseMissile', turn: 1.8, muzzle: 5.4, muzzleFwd: 2.2, hint: 'Uçaklara ve yaklaşan araçlara güdümlü füze atar. Radar yıkılırsa menzili yarıya iner', loss: 'üssün füze savunması yok' },
  radar: { name: 'Radar Kulesi', hp: 900, armor: 0.2, radius: 4, height: 15, cls: 'structure', sight: 80, radar: 260, scan: 150, minor: true, hint: 'Çevresindeki her aracı tepelerin ardından bile görür, füze bataryasını yönlendirir', loss: 'üssün erken uyarısı kesildi' },
  generator: { name: 'Enerji Santrali', hp: 1300, armor: 0.3, radius: 5.5, height: 9, cls: 'structure', sight: 60, minor: true, blast: { radius: 18, dmg: 320 }, hint: 'Üssün enerjisini üretir. Yıkılırsa enerji geliri düşer, üs silahları yavaşlar, bariyerler söner', loss: 'enerji geliri düştü, üs acil güçte' },
  repairbay: { name: 'Onarım Tesisi', hp: 1200, armor: 0.3, radius: 6, height: 7, cls: 'structure', sight: 60, minor: true, hint: 'Üsse dönen araçları ve hasarlı üs yapılarını onarır', loss: 'üste onarım çok yavaşladı' },
  platform: { name: 'Sevk Platformu', hp: 1000, armor: 0.35, radius: 8, height: 1.2, cls: 'structure', sight: 50, minor: true, flat: true, hint: 'Mech buradan döner, üretilen araçlar buradan sevk edilir', loss: 'üretim ve mech dönüşü yavaşladı' },
  barrier: { name: 'Enerji Bariyeri', hp: 650, armor: 0.2, radius: 5.5, height: 7, cls: 'structure', sight: 40, minor: true, offline: 60, regen: 12, hint: 'Doğrudan ateşi keser, havan ve topçu üstünden aşar. Santralden beslenir', loss: 'taretin önü açıldı' },
  tower: { name: 'Makineli Kule', short: 'Makineli', family: 'tower', hint: 'Seri ateş, hafif araçlara karşı', hp: 1000, armor: 0.3, radius: 3.6, height: 13, cls: 'structure', sight: 95, weapon: 'towerGun', turn: 3, muzzle: 11.2, muzzleFwd: 3.4, zone: 17 },
  plasmaTower: { name: 'Ağır Plazma Kulesi', short: 'Plazma', family: 'tower', hint: 'Yavaş, güçlü, çok enerji harcar', hp: 1200, armor: 0.38, radius: 3.6, height: 13, cls: 'structure', sight: 95, weapon: 'towerPlasma', turn: 1.6, muzzle: 11.4, muzzleFwd: 4.2, zone: 17 },
  missileTower: { name: 'Füze Savunma Kulesi', short: 'Füze', family: 'tower', hint: 'Uzun menzil, güdümlü, havaya karşı', hp: 1000, armor: 0.3, radius: 3.6, height: 13, cls: 'structure', sight: 100, radar: 160, weapon: 'towerMissile', turn: 2, muzzle: 12, muzzleFwd: 1.8, zone: 17 },
  aaTower: { name: 'Hava Savunma Kulesi', short: 'Hava savunma', family: 'tower', hint: 'Hava hedeflerinin uzmanı, yere karşı zayıf', hp: 950, armor: 0.28, radius: 3.6, height: 13, cls: 'structure', sight: 95, radar: 160, weapon: 'flak', turn: 4, muzzle: 11.4, muzzleFwd: 3.6, zone: 17 },
  outpost: { name: 'İleri Üs', hp: 1900, armor: 0.35, radius: 8.5, height: 11, cls: 'structure', sight: 125, weapon: 'towerGun', turn: 3, muzzle: 10, muzzleFwd: 3.4, zone: 24 },
};

// Destructible scenery, neutral and in the way of both sides. thin: shots pass, any vehicle breaks it. low: only heavy vehicles may drive through.
// crush: weight class that flattens it (1 any vehicle, 2 heavy tanks, 3 Dreadnought). blast: explodes and hurts everybody near it.
export const PROPS = {
  house: { name: 'Bina', hp: 300, armor: 0.1, radius: 4, height: 5.6, crush: 3 },
  fuel: { name: 'Yakıt Tankı', hp: 90, armor: 0, radius: 2.2, height: 4.4, crush: 3, blast: { radius: 15, dmg: 290 } },
  barricade: { name: 'Barikat', hp: 340, armor: 0.35, radius: 2.3, height: 1.9, crush: 2, low: true },
  container: { name: 'Konteyner', hp: 420, armor: 0.3, radius: 2.9, height: 2.9, crush: 3 },
  car: { name: 'Araç enkazı', hp: 110, armor: 0.1, radius: 1.8, height: 1.5, crush: 2, low: true },
  fence: { name: 'Çit', hp: 24, armor: 0, radius: 1.9, height: 1.7, crush: 1, thin: true },
  bridge: { name: 'Köprü', hp: 2600, armor: 0.3, radius: 7, height: 1.4 },
};
// fuse: seconds until a neighbour explodes too. ram: the mech breaks scenery above this speed, dmg per metre per second. fall: damage to vehicles on a bridge that gives way.
export const SCENERY = { fuse: 0.16, ram: { speed: 28, dmg: 9 }, fall: 1500, blastPen: 0.3 };
// Water. deep: vehicles cannot enter. The mech wades slowly or hovers over it. ford, wade, deepWade: share of the normal speed.
export const WATER = { deep: 1.1, wet: 0.15, ford: 0.55, wade: 0.7, deepWade: 0.45 };
// Slopes: share of speed lost per unit of gradient uphill, gained downhill, within these limits.
export const SLOPE = { k: 0.9, min: 0.6, max: 1.12 };
// Five stages of damage. stages: health below which the next one begins, the fifth is destruction. work: how well a building still does its job in each stage.
export const DAMAGE = { stages: [0.8, 0.6, 0.4, 0.2], work: [1, 1, 0.85, 0.7, 0.5, 0] };
// What the base loses with its buildings. income: share of the base energy income. fire: guns shoot this many times slower. shield, repair, build: share of the normal speed.
// mend: buildings out of combat repair themselves, faster with a repair bay, but not once they are about to collapse.
// blind: range of the missile battery without radar. respawn: extra seconds for the mech.
export const BASE = { income: 0.45, fire: 1.6, shield: 0.4, repair: 0.35, build: 0.75, blind: 0.5, respawn: 4, mend: { delay: 20, rate: 3, bay: 3 } };
// Both headquarters destroyed at the same moment. draw: nobody wins. damage: the side that dealt more damage wins.
// warn: seconds before the end of a battle with a time limit at which both sides are told. margin: difference in headquarters health that decides such a battle, otherwise territory and then damage count.
// late: this long before the end the commander attacks with whatever it has.
export const MATCH = { history: 40, bothFall: 'draw', warn: [300, 60, 10], margin: 0.02, late: 210 };

// Rules of a battle, the same for both sides. def: what a skirmish uses unless somebody changes it. custom: offered only in a custom battle.
export const RULES = {
  duration: { name: 'Maç süresi', def: 0, values: [[0, 'Sınırsız'], [10, '10 dakika'], [15, '15 dakika'], [20, '20 dakika'], [30, '30 dakika'], [45, '45 dakika']] },
  start: { name: 'Başlangıç kaynağı', def: 1, values: [[0.5, 'Az (x0,5)'], [1, 'Normal'], [2, 'Çok (x2)'], [4, 'Dolu depo (x4)']] },
  economy: { name: 'Kaynak hızı', def: 1, values: [[0.75, 'Kıt (x0,75)'], [1, 'Normal'], [1.5, 'Bol (x1,5)'], [2.5, 'Çok bol (x2,5)']] },
  popCap: { name: 'Birlik sınırı', def: 20, values: [[12, '12'], [20, '20'], [28, '28'], [36, '36']] },
  startUnits: { name: 'Başlangıç birliği', def: 1, values: [[0, 'Yok'], [1, '1 Raptor'], [3, '3 Raptor'], [6, '6 Raptor']] },
  weather: { name: 'Hava durumu', def: 'auto', values: [['auto', 'Değişken'], ['clear', 'Hep açık'], ['storm', 'Hep fırtına']] },
  production: { name: 'Üretim hızı', def: 1, custom: true, values: [[0.5, 'Yavaş (x0,5)'], [1, 'Normal'], [2, 'Hızlı (x2)'], [4, 'Çok hızlı (x4)']] },
  baseHp: { name: 'Üs sağlığı', def: 1, custom: true, values: [[0.5, 'Zayıf (x0,5)'], [1, 'Normal'], [2, 'Güçlü (x2)'], [3, 'Kale (x3)']] },
  capture: { name: 'Ele geçirme süresi', def: 1, custom: true, values: [[0.5, 'Kısa (x0,5)'], [1, 'Normal'], [2, 'Uzun (x2)']] },
  aggression: { name: 'Düşman tavrı', def: 1, custom: true, values: [[0.6, 'Savunmacı'], [1, 'Dengeli'], [1.7, 'Saldırgan']] },
  rival: { name: 'Düşman mech\'i', def: 1, custom: true, values: [[1, 'Var'], [0, 'Yok']] },
};
// Weather comes and goes in turns. sight: share of the normal sight at its height, for everybody. Radar is not affected.
// calm, last: shortest and longest time in seconds between storms and of a storm. fade: seconds until a storm has built up.
export const WEATHER = {
  calm: [100, 190], last: [45, 80], fade: 14,
  sand: { name: 'Kum fırtınası', sight: 0.55 }, snow: { name: 'Kar fırtınası', sight: 0.55 }, rain: { name: 'Sağanak yağmur', sight: 0.75 }, ash: { name: 'Kül yağmuru', sight: 0.65 }, fog: { name: 'Deniz sisi', sight: 0.5 },
};
// Dangerous ground. lava: damage per second in it, hover: for a mech floating above it. vent: a crack in the ground that erupts again and again, announced warn seconds before.
export const HAZARD = { lava: 170, hover: 40, tick: 0.25, vent: { every: [24, 36], warn: 3.2, radius: 13, dmg: 330 } };
// Smooth ice: share of the normal acceleration and turning. The mech slides in walker mode, hovering is not affected.
export const ICE = { mech: 0.22, accel: 0.4, turn: 0.75 };

export const SHIELD = { max: 3000, regen: 32, regenDelay: 10, overload: 28, radius: 24 };

export const CAPTURE = {
  neutralTime: 8, enemyTime: 15, decayDelay: 4, decayTime: 12, extraUnitBonus: 0.25, maxBonusUnits: 3,
  rebuildHp: 0.6, reward: { energy: 40, alloy: 20, cp: 2 },
};

export const ECONOMY = {
  start: { energy: 220, alloy: 130, cp: 4 },
  // Storage: the base holds this much, every active outpost adds more.
  cap: { energy: 1000, alloy: 700, cp: 40 }, capOutpost: { energy: 250, alloy: 175, cp: 10 },
  // per minute
  base: { energy: 95, alloy: 50, cp: 3 },
  tower: { energy: 40, alloy: 15, cp: 1.5 },
  outpost: { energy: 34, alloy: 28, cp: 3 },
  siteFalloff: [1, 0.85, 0.7, 0.55, 0.45, 0.35, 0.3, 0.25], // diminishing returns per extra site
  // front: holding this many contested sites pays command points only, so it cannot snowball.
  // comeback: extra base income for a side that holds at most this share of the enemy's sites.
  bonus: { front: { name: 'Cephe üstünlüğü', sites: 3, cp: 4 }, comeback: { name: 'Karşı taarruz desteği', share: 0.5, min: 3, k: 0.2 } },
  lowPower: 2.5, // guns without energy fire this many times slower
  queueMax: 5,
  refundActive: 0.75, rushCost: 5, rushSpeed: 2.2,
};

export const PRODUCERS = {
  factory: { units: ['raptor', 'titan', 'siege', 'repair', 'viper', 'phantom', 'scout', 'dreadnought'], speed: 1 },
  outpost: { units: ['raptor', 'repair', 'scout'], speed: 0.65 }, // light vehicles only
};

export const UNIT_AI = {
  think: 0.22, retreatHp: 0.28, returnHp: 0.85, retreatCooldown: 40, chaseTime: 6, repairRate: 28, autoGroup: 7, // autoGroup in population
};
// climb: metres per second. brave: group size that ignores anti-air guns. A lone aircraft stays out of the share of their reach given by its own avoid value.
export const FLIGHT = { climb: 9, brave: 3, retreatHp: 0.38, returnHp: 0.92 };
// Sight. Vehicles see as far as their detect value, the mech and buildings as far as sight; hills block the view. radar: sight against airborne targets.
// tick: seconds between looks. keep: how long something stays visible after the last look. flash, hit: a gun that fires, or whoever hits us, gives itself away this long.
// cell: size of the fog grid in metres. ghost: how long the map shows the last known position of a vehicle that went out of sight.
export const VISION = { tick: 0.2, keep: 0.8, flash: 2, hit: 4, cell: 10, fresh: 1.4, ghost: 45 };
// Targets seen by a scout drone: known to artillery and to the whole team, and easier to hit where it hurts.
export const SPOT = { time: 2.5, bonus: 0.12 };
export const FORMATIONS = { none: 'Serbest', line: 'Hat', defensive: 'Savunma', assault: 'Taarruz kaması', escort: 'Eskort halkası', dispersed: 'Dağınık' };
export const FORMATION = { spacing: 11, wide: 17, dissolve: 135 }; // dissolve: distance to the enemy headquarters where everyone attacks freely
export const REPAIR = { hqRadius: 48, outpostRadius: 30, delay: 4, energyPerHp: 0.03, alloyPerHp: 0.06, structureRate: 45, structureDelay: 3 };
// control: radius in which an outpost can rebuild ruins and lowers the energy use of towers.
export const OUTPOST = { control: 200, saving: 0.5 };
export const REBUILD = {
  hp: 0.6, clear: 45,
  tower: { cost: { energy: 90, alloy: 90 }, time: 18 }, outpost: { cost: { energy: 140, alloy: 160 }, time: 26 },
  turret: { cost: { energy: 100, alloy: 110 }, time: 22 }, shieldgen: { cost: { energy: 220, alloy: 260 }, time: 45 },
  battery: { cost: { energy: 110, alloy: 120 }, time: 24 }, radar: { cost: { energy: 80, alloy: 90 }, time: 20 }, generator: { cost: { energy: 60, alloy: 170 }, time: 32 },
  repairbay: { cost: { energy: 90, alloy: 110 }, time: 24 }, platform: { cost: { energy: 60, alloy: 80 }, time: 16 },
  bridge: { cost: { energy: 60, alloy: 90 }, time: 20 }, near: 45, // near: a bridge needs one of our vehicles this close
};
export const REFIT = { time: 12, tower: { energy: 60, alloy: 40 }, plasmaTower: { energy: 140, alloy: 110 }, missileTower: { energy: 130, alloy: 100 }, aaTower: { energy: 90, alloy: 60 } };
export const PRIORITY = { near: 'En yakın', capture: 'Ele geçiren', value: 'En değerli', weak: 'En zayıf', air: 'Hava hedefi' };

// raidTime: seconds before a raid on a single site is given up. reserve: kept for tanks before refitting towers.
// open: this many times stronger than the enemy's field army counts as an opening for an early assault.
// blindEvery: a new drone this often while the commander knows too little. assume: an enemy army that was not scouted counts as this share of our own.
// most: never more of these support units at once. mega: when a commander starts saving for a Dreadnought (seconds, front line population, sites).
export const COMMANDER = { raidTime: 90, reserve: { energy: 400, alloy: 200 }, most: { siege: 2, repair: 2, scout: 1, phantom: 3, viper: 4 }, scoutEvery: 120, blindEvery: 45, open: 2.2, assume: 0.9, lost: 0.45, bare: 0.55, strike: 0.6, mega: { time: 330, line: 7, enough: 9, sites: 4 }, spare: 60, rebuild: ['generator', 'shieldgen', 'turret', 'battery', 'repairbay', 'outpost', 'platform', 'radar'] };
// lost: weight of vehicles that were built and destroyed when the next type is chosen.
// bare: share of the usual assault force that is enough once all guns of the enemy base are down. strike: the same while the enemy mech is gone.
// spare: alloy kept back when rebuilding. rebuild: which ruins of the base come first.
// Planning of the best commander. habit: seconds over which it learns, sure: how clear a habit must be, wary: share of the enemy army on our half that makes reserves wait in its lane.
// gun: weight of an armed building in population. margin: superiority sent to defend a site. losing: called off when the enemy is this many times stronger around an attack.
// focus: vehicles that reach the same enemy shoot at it together. flank: share of a full assault that takes an outer lane, flankZ: where that group waits for the main force.
export const PLAN = { habit: 90, sure: 60, wary: 0.35, gun: 1.5, margin: 1.25, losing: 1.7, focus: true, flank: 0.3, flankZ: 165 };
// Hard only weighs its fights: it sends as many tanks as a place needs and breaks off a lost attack. It learns no habits, does not focus fire and comes from one side.
export const PLAN_HARD = { ...PLAN, sure: Infinity, wary: Infinity, losing: 2.1, focus: false, flank: 0 };
// The pilot of a mech that no person drives, see sim/pilot.js. It flies the same mech with the same controls as the player, these numbers are only its skill.
// react: seconds between two decisions. track: how fast the aim settles. miss: aiming error in radians. lead: how much of the target's movement it allows for. eyes: distance at which it looks for targets.
// guns: weapons it uses, swap: changes to a loaded one instead of waiting. salvo: missiles that must be ready. strafe: sideways movement in a fight. kite: stays out of reach and respawns at outposts.
// glide: distance from which it travels in hover mode. retreat, back: share of its health at which it leaves for repairs and returns. nerve: stays in a fight against this many times its own strength.
// help: distance at which it comes to the aid of a site. raid: takes enemy sites on its own. storm: joins an assault on the enemy base. shock: enemies in reach that are worth the shock wave.
export const PILOT = {
  easy: { react: 0.95, track: 2.4, miss: 0.05, lead: 0.2, eyes: 95, guns: ['autocannon', 'plasma'], swap: false, salvo: 6, strafe: 0.2, kite: false, glide: 110, retreat: 0.16, back: 0.55, nerve: 4, help: 0, raid: false, storm: false, shock: 4, blade: false },
  normal: { react: 0.55, track: 4, miss: 0.028, lead: 0.6, eyes: 120, guns: ['autocannon', 'plasma', 'railgun'], swap: false, salvo: 4, strafe: 0.6, kite: false, glide: 80, retreat: 0.28, back: 0.8, nerve: 2.4, help: 120, raid: true, storm: true, shock: 3, blade: true },
  hard: { react: 0.32, track: 7, miss: 0.014, lead: 0.9, eyes: 150, guns: ['autocannon', 'plasma', 'railgun', 'mortar'], swap: true, salvo: 3, strafe: 0.9, kite: true, glide: 65, retreat: 0.35, back: 0.9, nerve: 1.7, help: 200, raid: true, storm: true, shock: 2, blade: true },
  expert: { react: 0.2, track: 10, miss: 0.007, lead: 1, eyes: 180, guns: ['autocannon', 'plasma', 'railgun', 'mortar'], swap: true, salvo: 2, strafe: 1, kite: true, glide: 60, retreat: 0.4, back: 0.95, nerve: 1.35, help: 260, raid: true, storm: true, shock: 2, blade: true },
};
export const PILOT_WEIGHT = 3; // what a mech counts for when pilots and commanders compare forces, in population
// Difficulty changes how well the commander decides. It never changes unit stats or income.
// Group sizes count population, so one Titan weighs as much as two Raptors. mix: share of the army by population.
// patience: seconds before the first assault on the enemy base, the time a commander spends on building up.
// adapt: changes the mix to counter what the other side fields. memory: seconds a commander remembers vehicles it can no longer see.
// plan: reads the opponent's habits and plans around them, see sim/strategist.js.
export const DIFFICULTY = {
  easy: { name: 'Kolay', think: 9, patience: 540, wave: 2, baseWave: 6, reinforce: 0, queue: 1, skip: 0.6, memory: 12, rush: false, focus: false, manage: 1, adapt: false, pilot: PILOT.easy, mix: { raptor: 7, titan: 1, viper: 1, scout: 0.5 } },
  normal: { name: 'Normal', think: 3.5, patience: 360, wave: 4, baseWave: 8, reinforce: 4, queue: 2, skip: 0.12, memory: 30, rush: false, focus: false, manage: 1, adapt: false, pilot: PILOT.normal, mix: { raptor: 6, titan: 2.5, viper: 1.5, phantom: 1.2, siege: 1, repair: 0.6, scout: 0.4, dreadnought: 1 } },
  hard: { name: 'Zor', think: 1.7, patience: 180, wave: 5, baseWave: 13, reinforce: 2, queue: 3, skip: 0, memory: 70, rush: true, focus: true, manage: 2, adapt: true, plan: PLAN_HARD, pilot: PILOT.hard, mix: { raptor: 6, titan: 3, viper: 1.5, phantom: 1.2, siege: 1, repair: 0.8, scout: 0.4, dreadnought: 1.5 } },
  expert: { name: 'Uzman', think: 1.5, patience: 120, wave: 5, baseWave: 13, reinforce: 2, queue: 3, skip: 0, memory: 150, rush: true, focus: true, manage: 2, adapt: true, plan: PLAN, pilot: PILOT.expert, mix: { raptor: 6, titan: 3, viper: 1.5, phantom: 1.2, siege: 1, repair: 1, scout: 0.6, dreadnought: 1.5 } },
};
