// In-battle interface: DOM panels plus a 2D overlay for markers attached to the world.
import { MECH, WEAPONS, ABILITY, MELEE, UNITS, SHIELD, STRUCTURES, REBUILD, WEATHER, HAZARD, MATCH } from '../config.js';
import { siteAt, captureTime } from '../sim/capture.js';
import { canRepair, canRebuild, repairCost } from '../sim/structures.js';
import { STAGE_TEXT, lossOf } from '../sim/base.js';
import { bridgeNear } from '../sim/props.js';
import { population, producersOf } from '../sim/economy.js';
import { spottedBy, seenBy } from '../sim/combat.js';
import { drawMap, TEAM_COLOR } from './map.js';
import { phaseOf } from './units.js';
import { icon, cost } from './icons.js';

const $ = (id) => document.getElementById(id);
export const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const setHTML = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
const scale = (id, v) => { $(id).style.transform = `scaleX(${Math.max(0, Math.min(1, v)).toFixed(3)})`; };

// A place in the world as a shape: headquarters shield, outpost square, tower diamond.
function badge(g, kind, x, y, col) {
  g.beginPath(); if (kind === 'hq') { g.moveTo(x - 9, y - 8); g.lineTo(x + 9, y - 8); g.lineTo(x + 9, y + 2); g.lineTo(x, y + 10); g.lineTo(x - 9, y + 2); } else if (kind === 'post') g.roundRect(x - 7.5, y - 7.5, 15, 15, 4); else { g.moveTo(x, y - 10); g.lineTo(x + 8.5, y); g.lineTo(x, y + 10); g.lineTo(x - 8.5, y); }
  g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(20,14,10,.8)'; g.stroke(); g.fillStyle = col; g.fill();
}

export class Hud {
  constructor() { this.ov = $('overlay'); this.g = this.ov.getContext('2d'); this.slow = 0; this.mark = 0; this.alertAt = {}; }
  reset() { $('notes').innerHTML = ''; this.alertAt = {}; this.mark = 0; this.radioFor = 0; $('radio').hidden = true; }
  show(on) { $('hud').hidden = !on; if (!on) this.g.clearRect(0, 0, this.ov.width, this.ov.height); }

  /** Subtitle of a radio message. p: priority 0..5. */
  radio(who, text, p, seconds) { const el = $('radio'); el.hidden = false; el.className = p >= 5 ? 'urgent' : ''; el.firstElementChild.textContent = who; el.lastElementChild.textContent = text; this.radioFor = seconds + 0.6; }
  note(text, kind = 'info') {
    const box = $('notes'); for (const o of [...box.children]) if (o.textContent === text) o.remove(); // repeat = refresh
    const p = document.createElement('p'); p.className = kind; p.textContent = text; box.append(p);
    while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => p.remove(), 5000);
  }
  // Returns true when the alert was shown, so callers can add an alarm sound.
  alert(key, text, gap = 20, time = 0) { if (time - (this.alertAt[key] ?? -999) < gap) return false; this.alertAt[key] = time; this.note(text, 'bad'); return true; }

  handle(e, w) {
    switch (e.type) {
      case 'captured': this.note(e.team === 0 ? `${e.name} ele geçirildi` : e.prev === 0 ? `${e.name} düşmana kaptırıldı` : `Düşman ele geçirdi: ${e.name}`, e.team === 0 ? 'good' : 'bad'); break;
      case 'deployed':
        if (UNITS[e.unit].limit) this.note(e.team === 0 ? 'Dreadnought cepheye çıktı!' : 'Düşman Dreadnought\'u cepheye çıktı!', e.team === 0 ? 'good' : 'bad');
        else if (e.team === 0 && w.time > 1) this.note(`${UNITS[e.unit].name} cepheye çıktı`, 'good');
        break;
      case 'megaStart': this.note(e.team === 0 ? 'Dreadnought üretimi başladı' : `Düşman Dreadnought üretiyor, yaklaşık ${UNITS[e.unit].time} sn`, e.team === 0 ? 'good' : 'bad'); return e.team === 1;
      case 'spotted': if (e.team === 0) this.note(`Drone buldu: düşman ${UNITS[e.unit].name}`, 'info'); break;
      case 'contact': if (e.team === 0 && w.time - (this.alertAt.contact ?? -99) > 14) { // enemies that nobody had seen for a while
        this.alertAt.contact = w.time; const p = [...w.sites, ...w.factions.map((q) => ({ x: q.hq.x, z: q.hq.z, siteName: q.team ? 'Düşman karargâhı' : 'Karargâhımız' }))].sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0];
        this.note(`Düşman göründü: ${e.unit === 'mech' ? 'mech' : UNITS[e.unit].short}, en yakın yer ${p.siteName}`, 'info'); } break;
      case 'underCapture': if (e.team === 0) return this.alert('cap' + e.site, `${e.name} ele geçirilmek üzere!`, 12, w.time); break;
      case 'contested': this.alert('con' + e.site, `${e.name} için çatışma var`, 15, w.time); break;
      case 'shieldDown': this.note(e.team === 0 ? 'Kalkanımız düştü!' : 'Düşman kalkanı düştü, saldır!', e.team === 0 ? 'bad' : 'good'); return e.team === 0;
      case 'lowPower': if (e.team === 0) return this.alert('low', 'Enerji bitti: kuleler yavaş ateş ediyor', 20, w.time); break;
      case 'rebuilt': this.note(e.team === 0 ? `Yeniden kuruldu: ${e.name}` : `Düşman yeniden kurdu: ${e.name}`, e.team === 0 ? 'good' : 'bad'); break;
      case 'refitted': if (e.team === 0) this.note(`${e.name}: ${e.to} hazır`, 'good'); break;
      case 'shieldUp': this.note(e.team === 0 ? 'Kalkanımız yeniden devrede' : 'Düşman kalkanı yeniden devrede', e.team === 0 ? 'good' : 'bad'); break;
      case 'backOnline':
        if (e.unit === 'factory') this.note(e.team === 0 ? 'Fabrikamız onarıldı' : 'Düşman fabrikası onarıldı', e.team === 0 ? 'good' : 'bad'); else if (e.team === 0) this.note(`${STRUCTURES[e.unit].name} yeniden devrede`, 'good'); break;
      case 'barrierDown': if (e.team === 0) this.alert('barrier', 'Santral sustu: enerji bariyerleri söndü', 20, w.time); break;
      case 'stage': { // our buildings warn early, of the enemy only the headquarters is news
        const bad = e.team === 0, text = STAGE_TEXT[e.stage].toLocaleLowerCase('tr'); if (e.unit === 'barrier') break;
        if (e.unit === 'bridge') { if (e.stage > 2) this.note(`${e.name} ${text}`, 'info'); break; }
        if (e.stage < 2 || (!bad && e.unit !== 'hq')) break;
        this.note(`${e.unit === 'hq' ? (bad ? 'Karargâhımız' : 'Düşman karargâhı') : e.name}: ${text}`, bad ? 'bad' : 'good'); return bad && e.stage > 2;
      }
      case 'propDestroyed': if (e.prop === 'bridge') { this.note(`${e.name} yıkıldı, araçlar başka yol arıyor`, 'bad'); return true; } break;
      case 'destroyed':
        if (e.unit === 'dreadnought') this.note(e.team === 0 ? 'Dreadnought\'umuz yok edildi' : 'Düşman Dreadnought\'u yok edildi!', e.team === 0 ? 'bad' : 'good');
        else if (e.kind === 'mech') this.note(e.team === 0 ? 'Mech yok edildi, yenisi hazırlanıyor' : 'Düşman mech\'i yok edildi, birazdan yenisi gelecek', e.team === 0 ? 'bad' : 'good');
        else if (e.kind === 'structure' && e.unit !== 'hq') { const loss = lossOf(e.unit); this.note(e.team === 0 ? `Kaybettik: ${e.name}${loss ? `, ${loss}` : ''}` : `Düşman yapısı yıkıldı: ${e.name}`, e.team === 0 ? 'bad' : 'good'); }
        break;
      case 'mechHit': if (e.team === 0) $('hurt').style.opacity = Math.min(0.9, (+$('hurt').style.opacity || 0) + e.dmg / 130); break;
      case 'weather': this.note(e.on ? `${WEATHER[e.kind].name} başlıyor, görüş kısalacak` : `${WEATHER[e.kind].name} diniyor`, 'info'); break;
      case 'ventWarn': { const m = w.mech, d = Math.hypot(e.x - m.x, e.z - m.z); if (m.alive && d < HAZARD.vent.radius + 6) return this.alert('vent', 'Ayağının altındaki çatlak patlayacak, uzaklaş!', 6, w.time); break; }
      case 'timeLeft': this.note(e.seconds >= 60 ? `Savaşın bitmesine ${e.seconds / 60} dakika kaldı` : `Son ${e.seconds} saniye`, 'info'); break;
      case 'hitmark': if (e.team === 0) this.mark = e.kill ? 1.6 : 1, this.markKill = e.kill; break;
    }
    return false;
  }

  update(dt, w, view, aim, input) {
    this.key = (a) => { const l = input.label(a); return l ? `<kbd>${l}</kbd>` : ''; };
    const h = $('hurt'); h.style.opacity = Math.max(0, (+h.style.opacity || 0) - dt * 1.4); this.mark = Math.max(0, this.mark - dt * 6); if (this.radioFor > 0 && (this.radioFor -= dt) <= 0) $('radio').hidden = true;
    this.overlay(w, view, aim); this.slow -= dt; if (this.slow > 0) return; this.slow = 0.1;
    const m = w.mech, f = w.factions[0], e = w.factions[1];
    scale('hp', m.hp / m.maxHp); scale('en', m.energy / MECH.energy); $('mech').classList.toggle('low', m.alive && m.hp < m.maxHp * 0.3);
    setHTML($('mode'), icon(m.mode === 'walker' ? 'walker' : 'hover')); setHTML($('status'), m.alive && m.hp < m.maxHp && w.time - m.lastHit > 4 && w.repairZone(m) ? icon('repair') : '');
    for (const [i, q] of [[0, f], [1, e]]) { scale('hq' + i, q.hq.hp / q.hq.maxHp); scale('sh' + i, q.hq.shield / SHIELD.max); }
    const left = w.limit ? Math.max(0, w.left) : 0; $('timer').textContent = clock(w.limit ? Math.ceil(left) : w.time); $('timer').classList.toggle('late', !!w.limit && left <= MATCH.warn[1]);
    const S = w.weather, V = view.weather ? view.weather.level : S.level; setHTML($('sky'), S.kind && V > 0.15 ? WEATHER[S.kind].name : '');
    setHTML($('mega'), [0, 1].map((t) => { // a Dreadnought is an event for both sides: its progress and health are always visible
      const u = w.units(t).find((x) => x.type === 'dreadnought'), b = !u && w.factions[t].factory.queue[0], q = b && UNITS[b.unit].limit && b.t > 0 ? b : null; if (!u && !q) return '';
      const seen = !u || seenBy(w, 0, u), old = u && !seen && f.intel.get(u.id), hp = !u ? q.t / q.total : seen ? u.hp / u.maxHp : old ? old.hp / old.maxHp : 1; // out of sight: its health when it was last seen
      return `<div class="${t ? 'blue' : ''}"><span>${t ? 'Düşman Dreadnought\'u' : 'Dreadnought\'umuz'}${q ? `: ${t ? 'üretimde' : phaseOf(q).toLocaleLowerCase('tr')}` : seen ? '' : old ? `: ${Math.ceil(w.time - old.t)} sn önce görüldü` : ': yeri bilinmiyor'}</span><div class="bar"><i style="transform:scaleX(${hp.toFixed(2)})${q || !seen ? ';opacity:.5' : ''}"></i></div></div>`;
    }).join(''));
    const full = (k) => f[k] >= f.cap[k] * 0.98, pill = (k, v, cls = '') => `<span class="pill ${k}${cls}">${icon(k)}<b>${v}</b></span>`;
    setHTML($('res'), pill('energy', Math.floor(f.energy), f.drain > f.income.energy ? ' use' : full('energy') ? ' full' : '') + pill('alloy', Math.floor(f.alloy), full('alloy') ? ' full' : '') + pill('cp', Math.floor(f.cp)) + pill('army', `${population(w, 0)}/${w.rules.popCap}`));
    // One picture for every kind of vehicle in the field, then what is being built.
    const us = w.units(0), kinds = Object.keys(UNITS).map((k) => [k, us.filter((u) => u.type === k)]).filter(([, l]) => l.length), making = producersOf(w, 0).filter((b) => b.queue[0]).slice(0, 2);
    const chip = (k, em, part, cls = '') => `<span class="chip${cls}"><i class="thumb t-${k}"></i>${em ? `<em>${em}</em>` : ''}<span class="bar"><i style="transform:scaleX(${part.toFixed(2)})"></i></span></span>`;
    setHTML($('army'), `<span class="chip open">${this.key('command')}${us.length || making.length ? '' : '<b>Birlik üret</b>'}</span>` + kinds.map(([k, l]) => chip(k, l.length > 1 ? l.length : '', l.reduce((n, u) => n + u.hp / u.maxHp, 0) / l.length)).join('') + making.map(({ queue: q }) => chip(q[0].unit, q.length > 1 ? `+${q.length - 1}` : '', q[0].t / q[0].total, ' making')).join(''));
    const T = (act, pic, name, text, part, cls) => `<div class="wp${cls}">${this.key(act)}${icon(pic)}<b>${text}</b><div class="bar"><i style="transform:scaleX(${part.toFixed(2)})"></i></div>${cls.includes(' on') ? `<span>${name}</span>` : ''}</div>`;
    const W = (act, k) => { const a = m.ammo[k], d = WEAPONS[k]; if (!a) return ''; const empty = !d.recharge && a.reload > 0, p = d.recharge ? (a.n < d.mag ? a.reload / d.recharge : 1) : empty ? 1 - a.reload / d.reload : a.n / d.mag; return T(act, k, d.name, a.n, p, `${m.weapon === k ? ' on' : ''}${empty || !a.n ? ' wait' : ''}`); };
    const C = (act, d, cd, max) => T(act, act, d.short, cd > 0 ? Math.ceil(cd) : '', 1 - cd / max, cd > 0 ? ' wait' : '');
    setHTML($('weapons'), MECH.weapons.map((k, i) => W('weapon' + (i + 1), k)).join('') + W('fire2', 'missile') + C('ability', ABILITY, m.abilityCd, ABILITY.cooldown) + C('melee', MELEE, m.meleeCd, MELEE.cooldown));
    this.prompt(w, m); drawMap($('minimap'), w, view.cam.yaw);
  }

  prompt(w, m) {
    const el = $('prompt'), f = w.factions[0];
    if (!m.alive) { // choose where to return
      const p = w.respawnPoint(0), l = w.respawnOptions(0), sel = p.site ? p.site.id : 0; el.hidden = false;
      setHTML(el, `<b>Yeniden doğuş: ${Math.max(0, Math.ceil(p.time - m.respawn))} sn</b><div class="spots">${l.map((o, i) => `<span class="${(o ? o.id : 0) === sel ? 'on' : ''}">${this.key('weapon' + (i + 1))} ${o ? o.siteName : 'Karargâh'}</span>`).join('')}</div>`);
      return;
    }
    const b = !siteAt(w, m) && bridgeNear(w, m, 14);
    if (b && (!b.alive || b.hp < b.maxHp * 0.99)) { // the mech counts as the crew of a bridge
      const r = b.alive ? canRepair(w, f, b) : canRebuild(w, f, b), p = b.project, k = p ? p.t / p.total : b.hp / b.maxHp, c = b.alive ? repairCost(b) : REBUILD.bridge.cost; el.hidden = false;
      setHTML(el, `<b>${b.name}</b><br>${p ? `Yeniden kuruluyor, ${Math.ceil(p.total - p.t)} sn` : b.repair > 0 ? 'Onarılıyor' : r.ok ? `${this.key('interact')} ${b.alive ? 'Onar' : 'Yeniden kur'} <span class="cost">${cost(c, f)}</span>` : r.reason}<div class="bar"><i style="transform:scaleX(${k.toFixed(2)});background:var(--ok)"></i></div>`);
      return;
    }
    const s = siteAt(w, m), hurt = s && s.team === 0 && s.progress <= 0 && !s.project && s.hp < s.maxHp * 0.99;
    el.hidden = !s || (s.team === 0 && s.progress <= 0 && !hurt); if (el.hidden) return;
    if (hurt) {
      const c = repairCost(s), r = canRepair(w, f, s);
      setHTML(el, `<b>${s.siteName}</b><br>${s.repair > 0 ? 'Onarılıyor' : r.ok ? `${this.key('interact')} Onar <span class="cost">${cost(c, f)}</span>` : r.reason}<div class="bar"><i style="transform:scaleX(${(s.hp / s.maxHp).toFixed(2)});background:var(--ok)"></i></div>`);
      return;
    }
    let t;
    if (s.contested) t = 'Önce düşmanı temizle';
    else if (m.mode !== 'walker') t = `${this.key('transform')} Ayağa kalk`;
    else if (s.mechCap[0]) t = `Ele geçiriliyor, ${Math.max(0, Math.ceil((1 - (s.capTeam === 0 ? s.progress : 0)) * captureTime(w, s)))} sn`;
    else t = `${this.key('interact')} Ele geçir`;
    setHTML(el, `<b>${s.siteName}</b><br>${t}<div class="bar"><i style="transform:scaleX(${s.progress.toFixed(2)});background:${TEAM_COLOR[s.capTeam] || '#ffcf78'}"></i></div>`);
  }

  overlay(w, view, aim) {
    const lock = aim.locked || aim.candidate;
    const c = this.ov, g = this.g, r = Math.min(2, devicePixelRatio), W = innerWidth, H = innerHeight;
    if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); }
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); g.font = '900 14px Nunito, sans-serif'; g.textAlign = 'center';
    const m = w.mech, text = (s, x, y, col) => { g.lineWidth = 3; g.strokeStyle = 'rgba(20,14,10,.8)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
    for (const e of w.entities) {
      if (!e.alive || e === m || (e.team === -1 && !w.sites.includes(e)) || (e.kind !== 'structure' && !seenBy(w, 0, e))) continue;
      const d = Math.hypot(e.x - m.x, e.z - m.z), site = w.sites.includes(e), rival = e.kind === 'mech', spot = e.team === 1 && e.kind !== 'structure' && spottedBy(w, 0, e), show = rival ? 420 : site || e.type === 'hq' || e.type === 'dreadnought' ? 900 : spot ? 420 : e.kind === 'unit' ? 170 : 130; if (d > show) continue;
      const p = view.project(e.x, e.y + e.height + (site ? 8 : 2), e.z); if (!p || p.x < -50 || p.x > W + 50) continue;
      const col = e.team === -1 ? '#ffd27a' : TEAM_COLOR[e.team], bw = e.type === 'dreadnought' ? 84 : rival ? 60 : e.kind === 'unit' ? 38 : 60;
      if (spot) { g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y - 14); g.lineTo(p.x + 5, p.y - 9); g.lineTo(p.x, p.y - 4); g.lineTo(p.x - 5, p.y - 9); g.closePath(); g.stroke(); }
      if (rival) text(`Düşman mech'i  ${Math.round(d)} m`, p.x, p.y - (spot ? 20 : 7), col);
      if (e.type === 'dreadnought') text(`Dreadnought  ${Math.round(d)} m`, p.x, p.y - (spot ? 20 : 7), col);
      if (e.team !== -1 && (d < 200 || spot || rival)) { g.fillStyle = 'rgba(20,14,10,.75)'; g.fillRect(p.x - bw / 2 - 1, p.y - 1, bw + 2, 6); g.fillStyle = col; g.fillRect(p.x - bw / 2, p.y, (bw * e.hp) / e.maxHp, 4); }
      if (site || e.type === 'hq') { // a shape and the distance, the name only for the place in the crosshair or right beside us
        const near = d < 90 || (Math.abs(p.x - W / 2) < 46 && Math.abs(p.y - H / 2) < 110); badge(g, e.type === 'hq' ? 'hq' : e.type === 'outpost' ? 'post' : 'tower', p.x, p.y - 32, col);
        text(Math.round(d), p.x, p.y - 7, col); if (near) text(e.siteName || (e.team ? 'Düşman karargâhı' : 'Karargâhımız'), p.x, p.y - 50, col);
      }
    }
    for (const b of w.bridges) { // damaged bridges show how much they still bear
      const d = Math.hypot(b.x - m.x, b.z - m.z); if (d > 140 || (b.alive && b.hp > b.maxHp * 0.99)) continue; const p = view.project(b.x, 5, b.z); if (!p || p.x < -50 || p.x > W + 50) continue;
      g.fillStyle = 'rgba(20,14,10,.75)'; g.fillRect(p.x - 31, p.y - 1, 62, 6); g.fillStyle = b.project ? '#8fd694' : '#ffd27a'; g.fillRect(p.x - 30, p.y, 60 * (b.project ? b.project.t / b.project.total : b.hp / b.maxHp), 4); text(b.alive ? b.name : `${b.name} (yıkık)`, p.x, p.y - 7, '#ffd27a');
    }
    if (!m.alive || !view.aimable) return;
    const free = !(aim.locked && view.cam.top); // locked from above: the brackets mark the aim point, not the screen centre
    const x = W / 2, y = H / 2; g.strokeStyle = aim.outOfRange ? 'rgba(255,245,230,.4)' : lock ? '#ff8a6a' : 'rgba(255,245,230,.9)'; g.lineWidth = 2; g.beginPath();
    if (free) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * 7, y + b * 7); g.lineTo(x + a * 15, y + b * 15); } g.stroke(); g.fillStyle = '#fff'; if (free) g.fillRect(x - 1, y - 1, 2, 2);
    if (aim.outOfRange) text('Menzil dışı', x, y + 34, '#e8d9c8');
    if (this.mark > 0) { g.globalAlpha = Math.min(1, this.mark); g.strokeStyle = this.markKill ? '#ff5a42' : '#fff'; g.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(x + a * 8, y + b * 8); g.lineTo(x + a * 15, y + b * 15); } g.stroke(); g.globalAlpha = 1; }
    if (lock) { const p = view.project(lock.x, lock.y + lock.height / 2, lock.z); if (p) { const s = aim.locked ? 26 : 20; g.strokeStyle = aim.locked ? '#ff4a35' : '#ff8a6a'; g.lineWidth = aim.locked ? 3 : 2; g.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(p.x + a * s, p.y + b * (s - 9)); g.lineTo(p.x + a * s, p.y + b * s); g.lineTo(p.x + a * (s - 9), p.y + b * s); } g.stroke(); text(`${aim.locked ? 'Kilitli  ' : ''}${Math.round(Math.hypot(lock.x - m.x, lock.z - m.z))} m`, p.x, p.y + s + 14, '#ffb09c'); } }
  }
}
