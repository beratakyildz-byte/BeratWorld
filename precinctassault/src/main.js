// Boot, game states and the fixed-step loop. Connects input > simulation > view, audio and HUD.
import { MECH, MATCH, DIFFICULTY } from './config.js';
import { siteAt } from './sim/capture.js';
import { seenBy } from './sim/combat.js';
import { bridgeNear } from './sim/props.js';
import { World } from './sim/world.js';
import { saveWorld, loadWorld, describeSave } from './sim/save.js';
import { View, QUALITY } from './view/view.js';
import { Input } from './input.js';
import { Bindings } from './bindings.js';
import { PAD, navigate } from './gamepad.js';
import { Targeting } from './targeting.js';
import { Audio } from './audio.js';
import { Radio, RadioVoice } from './radio.js';
import { Hud, clock } from './ui/hud.js';
import { icon } from './ui/icons.js';
import { siteHome } from './site.js';
import { CommandPanel } from './ui/command.js';
import { TacticalMap } from './ui/tacmap.js';
import { controlsScreen, keyList } from './ui/controls.js';
import { clean, configOf, setupScreen } from './ui/setup.js';
import { resultScreen, historyScreen } from './ui/results.js';

const DT = 1 / 60;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('pa.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('pa.' + k, JSON.stringify(v)); return true; } catch { return false; } }; // storage may be disabled or full

const settings = { quality: 'high', sensitivity: 1, padSpeed: 1, invertY: false, rumble: true, volume: 0.6, music: 0.7, radio: 0.8, captions: true, ...load('settings', {}) };
settings.battle = clean(settings.battle || { difficulty: settings.difficulty }); // the last battle that was set up: { mode, map, difficulty, rules }
if (!QUALITY[settings.quality]) settings.quality = 'high';

const canvas = document.getElementById('game'), screen = document.getElementById('screen');
const view = new View(canvas), audio = new Audio(), hud = new Hud();
const radio = new Radio({ say: (who, text, p, seconds) => { if (settings.captions) hud.radio(who, text, p, seconds); }, voice: new RadioVoice(audio) });
const loud = () => audio.setVolumes({ master: settings.volume, music: settings.music, radio: settings.radio });
loud(); view.quality = settings.quality; view.onThunder = () => { if (state === 'playing' || state === 'ending') audio.thunder(0.9); };
const AUTOSAVE = 45; // seconds of play between two silent saves
let world, state = 'menu', keepIn = AUTOSAVE, acc = 0, last = 0, endT = 0, fps = 60, battle = settings.battle;
let page = null; // work of the screen that is open, cancelled when another one replaces it

const command = new CommandPanel({ onClose: () => toggleCommand(false), onNote: (t, k) => hud.note(t, k), onOrder: answer, onMap: () => toggleMap(true), label: (a) => input.label(a), keyName: (c) => input.bindings.name(c), target: () => targeting.locked || targeting.candidate });
const targeting = new Targeting(view, (on) => audio.lockOn(on));
const input = new Input(canvas, new Bindings(load('bindings', {})), {
  onAction, onZoom: (d) => { view.cam.dist = Math.max(8, Math.min(30, view.cam.dist + d * 1.6)); },
  onLook: (x, y) => { if (targeting.locked) targeting.look(world, x); else { const k = 0.0023 * settings.sensitivity; look(x * k, y * k); } },
  onLockLost: () => { if (state === 'playing' && !command.open && !tacmap.open) pause(); },
});
const tacmap = new TacticalMap({ picked: command.picked, onClose: () => toggleMap(false), onOrder: answer, input });
input.onPanel = (code, repeat) => { if (!command.open) return false; if (repeat) return /^(Digit|Key[ZXCVB]$)/.test(code); return command.key(code); };
input.onRelease = (a) => { if (a === 'command' && command.open && command.used) toggleCommand(false); }; // held like a shift key: choose, let go, back in the fight
view.onStep = (m) => audio.step(m);
function answer(count, type) { radio.acknowledge(world, count, type); } // the vehicles confirm an order

// Turn the camera by radians. In the tactical view up and down moves the aim point further away or closer.
function look(x, y) {
  const c = view.cam; if (settings.invertY) y = -y;
  c.yaw -= x;
  if (c.top) c.reach = Math.max(0, Math.min(130, c.reach - y * 60)); else c.pitch = Math.max(-0.55, Math.min(1.1, c.pitch + y));
}

function useWorld(w) { targeting.reset(); world = w; view.setWorld(world); acc = 0; }
function newWorld() { useWorld(new World({ ...configOf(battle), seed: (Math.random() * 1e9) | 0 })); }

function start() {
  battle = clean(settings.battle); newWorld(); enter();
  hud.note(`Bir kuleye git, ${input.label('interact')} ile ele geçir`); setTimeout(() => state === 'playing' && hud.note(`${input.label('command')} ile birlik üret`), 3500);
}
function enter() {
  audio.start(); radio.reset(); keepIn = AUTOSAVE; hud.reset(); command.reset(); tacmap.reset(); input.panel = false;
  Object.assign(view.cam, { yaw: Math.PI, pitch: 0.12, dist: 15, shake: 0, top: false, topK: 0, reach: 35, lift: 0 }); view.orbit = false; endT = 0;
  setState('playing'); input.lock();
}

// One battle can be kept. It is written silently while playing, on every pause and when the page is left, and goes away when the battle is decided.
function keep() {
  if ((state !== 'playing' && state !== 'paused') || world.over) return false; keepIn = AUTOSAVE;
  try { return save('save', { battle, cam: { yaw: view.cam.yaw, pitch: view.cam.pitch, dist: view.cam.dist }, world: saveWorld(world) }); } catch (e) { console.error(e); return false; }
}
function forget() { try { localStorage.removeItem('pa.save'); } catch { /* storage may be disabled */ } }
function goOn() {
  const kept = load('save', null); let w; try { w = loadWorld(kept && kept.world); } catch (e) { menuScreen(e.message); return; }
  battle = clean(kept.battle); useWorld(w); enter(); const c = kept.cam || {}; for (const k of ['yaw', 'pitch', 'dist']) if (Number.isFinite(c[k])) view.cam[k] = c[k];
  hud.note(`Savaş ${clock(world.time)} anından devam ediyor`);
}
addEventListener('pagehide', keep);
function setState(s) {
  closePage(); state = s; input.active = s === 'playing'; view.aimable = s === 'playing'; input.clear(); hud.show(s === 'playing' || s === 'ending');
  if (s === 'menu') menuScreen(); else if (s === 'paused') pauseScreen(); else if (s === 'over') overScreen(); else screen.innerHTML = '';
  audio.suspend(s === 'paused');
}
// Shows another page on top of the current state, like the controls in the menu or while paused.
function closePage() { if (page && page.cancel) page.cancel(); page = null; }
function open(draw) { closePage(); screen.scrollTop = 0; page = draw(screen); }
function pause() { if (state !== 'playing') return; input.release(); command.toggle(world, false); tacmap.toggle(world, false); input.panel = false; setState('paused'); keep(); }
function resume() { setState('playing'); input.lock(); }
// The map frees the mouse but the mech can still be driven and the battle goes on.
function toggleMap(on) { if (on) { command.toggle(world, false); input.release(); } tacmap.toggle(world, on); if (!on) input.lock(); input.panel = on ? 'map' : false; input.clear(); }
function toggleCommand(on) { if (on) { tacmap.toggle(world, false); input.release(); command.toggle(world, true); } else { command.toggle(world, false); input.lock(); } input.panel = on ? 'menu' : false; input.clear(); if (on && input.device === 'pad') command.el.querySelector('button').focus(); }

function onAction(a) {
  const act = (type, extra) => { const r = world.exec({ type, team: 0, ...extra }); if (!r.ok && r.reason) hud.note(r.reason, 'bad'); };
  if (!world.mech.alive && a.startsWith('weapon')) { // while waiting, the weapon keys choose where to return
    const l = world.respawnOptions(0), cur = Math.max(0, l.findIndex((s) => s && s.id === world.factions[0].respawnAt));
    const i = a === 'weaponNext' ? (cur + 1) % l.length : a === 'weaponPrev' ? (cur + l.length - 1) % l.length : a.slice(-1) - 1;
    if (i < l.length) act('respawnAt', l[i] ? { building: l[i].id } : {});
    return;
  }
  switch (a) {
    case 'pause': if (command.open) toggleCommand(false); else if (tacmap.open) toggleMap(false); else pause(); break;
    case 'command': toggleCommand(!command.open); break;
    case 'map': toggleMap(!tacmap.open); break;
    case 'transform': act('transform'); break;
    case 'jump': if (world.mech.mode === 'walker') act('jump'); break;
    case 'interact': { // repairs what is already ours and any bridge
      const m = world.mech, s = m.alive && siteAt(world, m), b = m.alive && !s && bridgeNear(world, m, 14);
      if (s && s.team === 0) act('repair', { building: s.id }); else if (b && !(b.alive && b.hp > b.maxHp * 0.99)) act(b.alive ? 'repair' : 'rebuild', { building: b.id }); else act('capture'); break;
    }
    case 'ability': act('ability'); break;
    case 'reload': world.input.reload = true; break;
    case 'weapon1': case 'weapon2': case 'weapon3': case 'weapon4': act('weapon', { weapon: MECH.weapons[a.slice(-1) - 1] }); break;
    case 'weaponNext': case 'weaponPrev': { const l = MECH.weapons, i = l.indexOf(world.mech.weapon) + (a === 'weaponNext' ? 1 : -1); act('weapon', { weapon: l[(i + l.length) % l.length] }); break; }
    case 'melee': act('melee'); break;
    case 'lockOn': if (world.mech.alive && !targeting.toggle(world)) hud.note('Kilitlenecek görünür hedef yok', 'bad'); break;
    case 'topView': view.cam.top = !view.cam.top; if (view.cam.top) view.cam.reach = 35; break;
  }
}

function readInput() {
  const i = world.input, v = input.move(); i.mz = v.z; i.mx = v.x; i.yaw = view.cam.yaw; i.boost = input.down('boost'); i.brake = input.down('jump');
  const armed = state === 'playing' && !command.open && !tacmap.open; i.fire1 = armed && input.pressed('fire1'); i.fire2 = armed && input.pressed('fire2');
}

// Gamepad: plays the mech in battle and moves the focus when a menu or panel is open.
function updatePad(dt) {
  const p = input.pad, change = p.poll(dt);
  if (change === 'connected') hud.note('Gamepad bağlandı');
  if (change === 'lost' && input.device === 'pad') { input.useKeys(); pause(); return; }
  if (!p.connected) return;
  if (p.used) input.usePad();
  const menu = state === 'menu' || state === 'paused' || state === 'over';
  if (menu || command.open) {
    p.held.clear(); p.move = { x: 0, y: 0 }; const root = menu ? screen : command.el;
    if (input.capture) return; // waiting for a key, the pad must not press buttons meanwhile
    if (p.nav) navigate(root, p.nav);
    for (const b of p.edges) {
      if (b === 0) { const a = document.activeElement; if (root.contains(a) && (a.tagName === 'BUTTON' || a.type === 'checkbox' || a.tagName === 'SUMMARY')) a.click(); else navigate(root, 'down'); }
      else if (command.open && (b === 1 || b === 8)) toggleCommand(false);
      else if (menu && (b === 1 || b === 9) && document.getElementById('back')) document.getElementById('back').click();
      else if (state === 'paused' && (b === 1 || b === 9)) resume();
    }
    return;
  }
  if (state !== 'playing') return;
  if (tacmap.open) { p.held.clear(); tacmap.pad(p, dt); return; }
  for (const b of p.edges) { const a = PAD[b]; if (a) onAction(a); if (state !== 'playing' || command.open || tacmap.open) return; }
  if (targeting.locked) { const f = p.flick(); if (f) targeting.switchTo(world, f); return; }
  const curve = (v) => Math.sign(v) * Math.abs(v) ** 1.7, slow = targeting.candidate ? 0.55 : 1, k = dt * 2.9 * settings.padSpeed * slow;
  look(curve(p.look.x) * k, curve(p.look.y) * k * 0.7);
}
function rumble(e) {
  if (!settings.rumble || input.device !== 'pad') return;
  if (e.type === 'mechHit' && e.team === 0) input.pad.rumble(Math.min(0.8, 0.2 + e.dmg / 60), 120); else if ((e.type === 'meleeHit' || e.type === 'ability') && e.team === 0) input.pad.rumble(0.9, 220);
  else if (e.type === 'fire' && e.src === world.mech.id && e.weapon !== 'autocannon') input.pad.rumble(0.45, 110);
}

// What the enemy mech does where nobody on our side can see it stays unknown.
const OVER = { hq: ['Düşman komuta çekirdeği yok edildi', 'Karargâhımız düştü', 'İki karargâh aynı anda yıkıldı'], time: ['Süre doldu: üstünlük bizde', 'Süre doldu: üstünlük düşmanda', 'Süre doldu: berabere'] };
const PRIVATE = new Set(['transform', 'jump', 'weapon', 'melee', 'ability', 'land', 'respawn', 'captureStart']);
function events() {
  const f = world.factions[0];
  for (const e of world.drainEvents()) { if (e.team === 1 && PRIVATE.has(e.type) && !seenBy(world, 0, world.mechs[1])) continue; view.handle(e); audio.handle(e, world); radio.handle(e, world); rumble(e); if (hud.handle(e, world)) audio.alarm(); if (e.type === 'over') { command.toggle(world, false); tacmap.toggle(world, false); input.panel = false; endT = 0; setState('ending'); hud.note(OVER[e.reason === 'time' ? 'time' : 'hq'][e.winner === 0 ? 0 : e.winner === 1 ? 1 : 2], e.winner === 0 ? 'good' : 'bad'); input.release(); saveResult(); } }
  if (world.over) return;
  if (world.time - Math.max(f.hq.lastHit, f.hq.shieldHit) < 1 && hud.alert('hq', f.hq.hp < f.hq.maxHp * 0.35 ? 'Karargâhımız kritik hasar alıyor!' : 'Karargâhımız saldırı altında!', 18, world.time)) audio.alarm();
  for (const s of world.sites) if (s.team === 0 && world.time - s.lastHit < 1 && hud.alert('hit' + s.id, `${s.siteName} saldırı altında`, 25, world.time)) audio.alarm();
  const hit = world.entities.find((s) => s.kind === 'structure' && s.team === 0 && !s.siteName && s.type !== 'hq' && s.alive && world.time - s.lastHit < 1); if (hit && hud.alert('base', `Üssümüz saldırı altında: ${hit.name}`, 25, world.time)) audio.alarm();
}

// One frame. Exposed for tests, which can advance the game without a visible window.
function frame(dt) {
  updatePad(dt);
  if (state === 'playing' || state === 'ending') {
    readInput(); if (state === 'playing') targeting.update(world, dt);
    acc = Math.min(acc + dt, 0.1); while (acc >= DT) { world.step(DT); acc -= DT; }
    events(); radio.update(dt, world); if (state === 'playing' && (keepIn -= dt) <= 0) keep(); if (state === 'ending' && (endT += dt) > 7) setState('over');
  }
  audio.ear = { x: world.mech.x, z: world.mech.z, yaw: view.cam.yaw }; audio.engine(world.mech, state === 'playing'); const heard = state === 'playing' || state === 'ending'; audio.vehicles(world, heard); audio.ambience(world, heard); audio.score(dt, world, state);
  if (state !== 'paused') view.sync(dt, state === 'menu' ? 1 : acc / DT);
  view.render();
  if (state === 'playing' || state === 'ending') { hud.update(dt, world, view, targeting, input); if (command.open) { if (hud.slow === 0.1) command.update(); } if (tacmap.open) { tacmap.camYaw = view.cam.yaw; tacmap.frame(dt); } }
}
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; if (dt > 0) fps += (1 / dt - fps) * 0.05; frame(dt); }

// Screens
const opt = (obj, cur) => Object.entries(obj).map(([k, n]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${n}</option>`).join('');
const settingsForm = (shown) => `<details class="fold" ${shown ? 'open' : ''}><summary>Ses ve görüntü</summary><div class="field"><label for="q">Grafik</label><select id="q">${opt({ low: 'Düşük', medium: 'Orta', high: 'Yüksek' }, settings.quality)}</select></div>
  <div class="field"><label for="v">Ses</label><input id="v" type="range" min="0" max="1" step="0.05" value="${settings.volume}"></div>
  <div class="field"><label for="vm">Müzik</label><input id="vm" type="range" min="0" max="1" step="0.05" value="${settings.music}"></div>
  <div class="field"><label for="vr">Telsiz</label><input id="vr" type="range" min="0" max="1" step="0.05" value="${settings.radio}"></div>
  <div class="field"><label for="cap">Telsiz yazıları</label><input id="cap" type="checkbox" ${settings.captions ? 'checked' : ''}></div></details>`;
const keysHelp = (shown) => `<details class="fold" ${shown ? 'open' : ''}><summary>Tuşlar</summary>${keyList(input)}</details>`;
function bind() {
  const on = (id, ev, f) => document.getElementById(id)?.addEventListener(ev, f), store = () => save('settings', settings), level = (id, key) => on(id, 'input', (e) => { settings[key] = +e.target.value; loud(); store(); });
  on('q', 'change', (e) => { settings.quality = e.target.value; view.setQuality(settings.quality); store(); });
  level('v', 'volume'); level('vm', 'music'); level('vr', 'radio'); on('cap', 'change', (e) => { settings.captions = e.target.checked; store(); });
  on('controls', 'click', openControls); on('play', 'click', start); on('goon', 'click', goOn); on('setup', 'click', openSetup); on('past', 'click', () => openHistory()); on('resume', 'click', resume); on('restart', 'click', start); on('menu', 'click', openMenu); on('site', 'click', () => { location.href = siteHome(location.href); });
}
const home = () => { closePage(); if (state === 'paused') pauseScreen(); else menuScreen(); };
function openControls() {
  open((el) => controlsScreen(el, { input, settings, onChange: () => { save('settings', settings); save('bindings', { ...input.bindings.map, v: 2 }); }, onBack: () => { home(); document.getElementById('controls').focus(); } }));
}
function openSetup() {
  if (state !== 'menu') openMenu(); const shown = () => [settings.battle.map, settings.battle.rules.weather].join(); let drawn = shown();
  open((el) => setupScreen(el, { battle: settings.battle, onChange: (b) => { settings.battle = clean(b); save('settings', settings); if (shown() !== drawn) { drawn = shown(); clearTimeout(preview); preview = setTimeout(() => { if (state === 'menu') showcase(); }, 350); } }, onStart: (b) => { settings.battle = clean(b); save('settings', settings); start(); }, onBack: () => { home(); document.getElementById('setup').focus(); } }));
}
let preview = 0;
function openHistory() {
  open((el) => historyScreen(el, { results: load('results', []), onClear: () => save('results', []), onBack: () => { state === 'over' ? overScreen() : (home(), document.getElementById('past')?.focus()); },
    onOpen: (i) => open((q) => resultScreen(q, { result: load('results', [])[i], onHistory: openHistory, onMenu: openMenu })) }));
}
function menuScreen(problem = '') {
  const kept = load('save', null), old = kept && describeSave(kept.world), b = configOf(settings.battle); document.body.dataset.state = 'menu';
  screen.innerHTML = `<div class="main"><button id="site" class="out">${icon('home')}Ana sayfa</button><h1>Precinct Assault</h1>
    ${problem ? `<p class="bad" role="alert">${problem}</p>` : ''}<nav>${old ? `<button id="goon" class="primary big">Savaşa devam et<small>${old.mapName}, ${DIFFICULTY[old.difficulty].name}, ${clock(old.time)}</small></button>` : ''}
      <button id="play" class="${old ? '' : 'primary '}big">${old ? 'Yeni savaş' : 'Savaşa başla'}<small>${b.map.name}, ${DIFFICULTY[b.difficulty].name}</small></button>
      <button id="setup" class="big">Savaşı ayarla</button><button id="past" class="big">Savaş geçmişi</button><button id="controls" class="big">Kontroller</button></nav>
    <div class="folds">${keysHelp()}${settingsForm()}</div></div>`; bind(); document.getElementById(old ? 'goon' : 'play').focus({ preventScroll: true });
}
function pauseScreen() { screen.innerHTML = `<div class="main"><h1>Duraklatıldı</h1><p>${world.map.name}, ${DIFFICULTY[battle.difficulty].name}</p><nav><button id="resume" class="primary big">Devam et</button><button id="restart" class="big">Yeniden başlat</button><button id="controls" class="big">Kontroller</button><button id="menu" class="big">Kaydet ve çık</button></nav><div class="folds">${settingsForm()}${keysHelp()}</div></div>`; bind(); document.getElementById('resume').focus({ preventScroll: true }); }
function result() {
  const w = world, o = w.over;
  return { win: o.winner === 0, draw: o.draw, reason: o.reason === 'time' ? 'time' : 'hq', time: Math.round(o.time), map: w.map.id, mode: battle.mode, difficulty: battle.difficulty, rules: configOf(battle).rules, date: new Date().toISOString(),
    territory: Math.round((w.ownedSites(0).length / w.sites.length) * 100), stats: w.factions.map((f) => f.stats), hq: w.factions.map((f) => Math.round((f.hq.hp / f.hq.maxHp) * 100)), record: w.record || null };
}
let lastResult = null;
function saveResult() {
  forget();
  lastResult = result(); const list = [...load('results', []), lastResult].slice(-MATCH.history); // the curves of old battles are dropped to save space
  save('results', list.map((r, i) => (i < list.length - 8 && r.record ? { ...r, record: null } : r)));
}
function overScreen() { open((el) => resultScreen(el, { result: lastResult, onAgain: start, onSetup: openSetup, onHistory: openHistory, onMenu: openMenu })); }

// The battlefield behind the menu.
function showcase() { battle = clean(settings.battle); newWorld(); view.orbit = true; view.cam.d = 62; }
function openMenu() { if (state === 'paused') keep(); showcase(); view.cam.yaw = -0.9; setState('menu'); }
openMenu(); requestAnimationFrame(loop);
window.__game = { get world() { return world; }, get state() { return state; }, get fps() { return fps; }, view, input, command, tacmap, hud, targeting, audio, radio, frame, start, goOn, keep, pause, resume, onAction };
