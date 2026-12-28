// Command panel (M): production, structures and orders. Every button goes through world.exec.
import { UNITS, WEAPONS, ECONOMY, PRODUCERS, STRUCTURES, PRIORITY, REFIT, FORMATIONS } from '../config.js';
import { canProduce, producersOf, population, countOf, incomeParts, KEYS } from '../sim/economy.js';
import { powerFactor } from '../sim/combat.js';
import { STAGE_TEXT, stageOf, work, powered, radarRange, lossOf } from '../sim/base.js';
import { canRepair, canRebuild, canRefit, repairCost, isTower } from '../sim/structures.js';
import { Preview } from '../view/preview.js';
import { stateText, orderText, attackPower, reach, gunNames, phaseOf, price, offText } from './units.js';
import { DIFFICULTY, WEATHER } from '../config.js';
import { clock } from './hud.js';
import { recall } from '../sim/vision.js';
import { ruleTexts } from './setup.js';
import { story } from './results.js';

const VIEWS = { production: 'Üretim', units: 'Birlikler', orders: 'Emirler', structures: 'Yapılar', economy: 'Ekonomi', report: 'Rapor' };
const UNIT_ORDERS = [['auto', 'Otonom'], ['follow', 'Beni takip et'], ['hold', 'Mevzi koru'], ['retreat', 'Üsse çekil']]; // for a single vehicle
const NAMES = { energy: 'Enerji', alloy: 'Alaşım', cp: 'Komuta puanı' };
const ORDERS = [
  ['auto', 'Otonom'], ['attackBase', 'Düşman üssüne saldır'], ['attackTarget', 'Hedefime saldır'], ['defendBase', 'Üssü savun'], ['defendHere', 'Bulunduğum yeri savun'], ['patrolHere', 'Çevremde devriye gez'],
  ['follow', 'Beni takip et'], ['hold', 'Mevziyi koru'], ['retreat', 'Üsse çekil'],
];
const AT_SITE = { capture: 'Ele geçir ve koru', defend: 'Savun', patrol: 'Devriye gez' };
const FORMATION_HINT = {
  none: 'Her araç kendi yolunu ve yerini seçer.',
  line: 'Yan yana dizilir, ateş gücü tek yöne bakar. Topçu ve onarım araçları arkada kalır.',
  defensive: 'Düşmana dönük yay. Ağır araçlar ortada durur.',
  assault: 'En ağır araç ucunda, diğerleri kanatlarda. Lider geride kalanları bekler.',
  escort: 'İzlenen birliğin çevresinde halka.',
  dispersed: 'Geniş aralık: alan hasarı veren silahlara karşı.',
};
const btn = (act, arg, label, cls = '', dis = false) => `<button data-act="${act}" data-arg="${arg}" class="${cls}" ${dis ? 'disabled' : ''}>${label}</button>`;
const perMinute = (wp) => (60 / wp.interval) * (wp.energy || 0);
const empty = (t) => `<p style="color:var(--dim);margin:0">${t}</p>`;

export class CommandPanel {
  constructor({ onClose, onNote, onOrder = () => {}, onMap, label, target }) {
    this.label = label; this.target = target; this.onMap = onMap; this.preview = new Preview(0); this.picked = new Set();
    this.el = document.getElementById('command'); this.onClose = onClose; this.onNote = onNote; this.onOrder = onOrder; this.html = '';
    // pointerdown instead of click: the panel redraws while the battle runs, which would swallow clicks.
    this.el.addEventListener('pointerdown', (e) => { if (e.button === 0) this.press(e); });
    this.el.addEventListener('click', (e) => { if (e.detail === 0) this.press(e); }); // keyboard activation
  }
  get open() { return !this.el.hidden; }
  toggle(w, on = !this.open) {
    this.w = w; this.el.hidden = !on; this.html = ''; this.more = 0; if (!on) return;
    this.preview.thumbnails(Object.keys(UNITS)); this.building = w.factions[0].factory.id; this.update(); this.el.querySelector('.views .on')?.focus();
  }
  reset() { this.view = 'production'; this.unit = 'raptor'; this.group = 'all'; this.mode = 'capture'; this.picked.clear(); this.more = 0; this.el.hidden = true; }
  // Called every frame, so the model turns smoothly while the rest of the panel redraws ten times a second.
  draw(dt) { const s = this.open && this.view === 'production' && this.el.querySelector('.slot'); if (s) this.preview.frame(s, this.unit, dt); }

  press(e) {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const { act, arg } = b.dataset, w = this.w; let r = { ok: true };
    const base = { team: 0, building: this.building };
    if (act === 'close') return this.onClose();
    if (act === 'map') return this.onMap();
    if (act === 'view') { this.view = arg; this.el.scrollTop = 0; }
    else if (act === 'building') this.building = +arg;
    else if (act === 'unit') this.unit = arg;
    else if (act === 'group') { this.group = arg; this.picked.clear(); }
    else if (act === 'pick') { if (!this.picked.delete(+arg)) this.picked.add(+arg); }
    else if (act === 'mode') this.mode = arg;
    else if (act === 'formation') { r = w.exec({ team: 0, type: 'formation', value: arg }); if (r.ok) this.onNote(`Düzen: ${FORMATIONS[arg]}`, 'info'); }
    else if (act === 'produce') r = w.exec({ ...base, type: 'produce', unit: arg });
    else if (act === 'cancel' || act === 'moveUp') r = w.exec({ ...base, type: act, index: +arg });
    else if (act === 'rush') r = w.exec({ ...base, type: 'rush' });
    else if (act === 'more') this.more = this.more === +arg ? 0 : +arg;
    else if (act === 'repair' || act === 'rebuild') r = w.exec({ team: 0, type: act, building: +arg });
    else if (act === 'refit') { const [id, to] = arg.split(':'); r = w.exec({ team: 0, type: 'refit', building: +id, to }); if (r.ok) this.more = 0; }
    else if (act === 'priority') { const keys = Object.keys(PRIORITY), i = keys.indexOf(w.byId.get(+arg).priority); r = w.exec({ team: 0, type: 'priority', building: +arg, value: keys[(i + 1) % keys.length] }); }
    else if (act === 'priorityAll') { r = w.exec({ team: 0, type: 'priority', value: arg }); if (r.ok) this.onNote(`Tüm kulelerin önceliği: ${PRIORITY[arg]}`, 'info'); }
    else if (act === 'respawn') r = w.exec({ team: 0, type: 'respawnAt', ...(+arg ? { building: +arg } : {}) });
    else if (act === 'single') { const [id, type] = arg.split(':'); r = w.exec({ type: 'order', team: 0, order: { type }, units: [+id] }); if (r.ok) this.onOrder(r.count, type); }
    else if (act === 'order' || act === 'site' || act === 'escort') r = this.command(act, arg);
    if (!r.ok) this.onNote(r.reason, 'bad');
    this.update();
  }

  // Turn an order button into an order for the chosen units. An order for everyone also applies to units built later.
  command(act, arg) {
    const w = this.w, f = w.factions[0], here = { x: Math.round(w.mech.x), z: Math.round(w.mech.z) }, all = this.group === 'all' && !this.picked.size; let order;
    if (act === 'escort') order = { type: 'escort', unit: +arg };
    else if (act === 'site') { const s = w.byId.get(+arg); order = this.mode === 'capture' ? { type: 'capture', site: s.id } : { type: this.mode, x: s.x, z: s.z }; }
    else if (arg === 'attackTarget') { const t = this.target(); if (!t) return { ok: false, reason: 'Önce nişangâhını bir düşmana çevir ya da ona kilitlen' }; order = { type: 'attack', target: t.id }; }
    else if (arg === 'defendBase') order = { type: 'defend', x: f.rally.x, z: f.rally.z };
    else if (arg === 'defendHere') order = { type: 'defend', ...here };
    else if (arg === 'patrolHere') order = { type: 'patrol', ...here };
    else order = { type: arg };
    const r = all && act !== 'escort' ? w.exec({ type: 'orderAll', team: 0, order }) : w.exec({ type: 'order', team: 0, order, units: this.chosen(w).map((u) => u.id) });
    if (r.ok) this.onOrder(r.count, order.type);
    if (r.ok) this.onNote(r.count ? `Emir ${r.count} birliğe iletildi` : order.type === 'attack' ? 'Bu hedefi vurabilecek birlik yok' : 'Emir yeni üretilecek birlikler için kaydedildi', 'info');
    return r;
  }

  update() {
    if (!this.open) return;
    const w = this.w, f = w.factions[0];
    const h = `<div class="row"><h2>Komuta paneli</h2><span>${Math.floor(f.energy)}/${f.cap.energy} enerji, ${Math.floor(f.alloy)}/${f.cap.alloy} alaşım, ${Math.floor(f.cp)}/${f.cap.cp} KP &nbsp; ${btn('close', '', `Kapat (${this.label('command')})`)}</span></div>
      <div class="tabs views">${Object.entries(VIEWS).map(([k, n]) => btn('view', k, n, this.view === k ? 'on' : '')).join('')}</div>${this[this.view](w, f)}`;
    if (h !== this.html) {
      const a = document.activeElement, key = this.el.contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"][data-arg="${a.dataset.arg}"]` : null;
      this.html = h; this.el.innerHTML = h; if (key) this.el.querySelector(key)?.focus({ preventScroll: true });
    }
    // Bars move without redrawing the panel.
    for (const p of this.el.querySelectorAll('[data-hp]')) { const e = w.byId.get(+p.dataset.hp); if (e) p.style.transform = `scaleX(${(e.project ? e.project.t / e.project.total : e.hp / e.maxHp).toFixed(3)})`; }
    const b = w.byId.get(this.building);
    if (b) b.queue.forEach((q, i) => { const p = this.el.querySelector(`[data-p="${i}"]`); if (p) p.style.transform = `scaleX(${(q.t / q.total).toFixed(3)})`; });
  }

  production(w, f) {
    const list = producersOf(w, 0); let b = list.find((x) => x.id === this.building); if (!b) { b = list[0]; this.building = b.id; }
    const can = PRODUCERS[b.type].units; if (!can.includes(this.unit)) this.unit = can[0];
    const left = (q) => Math.ceil((q.total - q.t) / (q.rush ? ECONOMY.rushSpeed : 1)), time = (k) => Math.round(UNITS[k].time / PRODUCERS[b.type].speed);
    const cards = can.map((k) => {
      const d = UNITS[k], r = canProduce(w, f, b, k);
      return `<button data-act="unit" data-arg="${k}" class="card ${k === this.unit ? 'on' : ''} ${r.ok ? '' : 'off'}"><i class="thumb t-${k}"></i><span><b>${d.short}</b><small>${d.cost.energy} E, ${d.cost.alloy} A${d.cost.cp ? `, ${d.cost.cp} KP` : ''}</small></span></button>`;
    }).join('');
    const k = this.unit, d = UNITS[k], r = canProduce(w, f, b, k), field = w.units(0).filter((u) => u.type === k).length, queued = countOf(w, 0, k) - field;
    const detail = `<div class="unit"><div class="slot" title="Döndürmek için sürükle"></div><div class="info"><b>${d.name}</b><span class="role">${d.role}</span><p>${d.desc}</p>
        <dl><dt>Can</dt><dd>${d.hp}</dd><dt>Zırh</dt><dd>%${Math.round(d.armor * 100)}</dd><dt>Saldırı gücü</dt><dd>${attackPower(d)}/sn</dd><dt>Hız</dt><dd>${String(d.speed).replace('.', ',')} m/sn</dd><dt>Menzil</dt><dd>${reach(d)} m</dd><dt>Birlik payı</dt><dd>${d.pop}${d.limit ? `, en çok ${d.limit} adet` : ''}</dd></dl>
        <p class="tip">Güçlü: ${d.good}<br>Zayıf: ${d.bad}<br>Silah: ${gunNames(d)}${d.heal ? `<br>Onarım: saniyede ${d.heal} can` : ''}</p>
        <div class="buy">${btn('produce', k, `Üret (${time(k)} sn)`, 'primary', !r.ok)}<span>${price(d.cost)}</span><span class="${r.ok ? 'fine' : 'why'}">${r.ok ? 'Üretilebilir' : r.reason}</span><span class="have">Sahada ${field}, kuyrukta ${queued}</span></div></div></div>`;
    const queue = b.queue.map((q, i) => `<div class="q"><span>${UNITS[q.unit].name}${i ? '' : b.disabled ? ', durdu' : q.blocked ? ', çıkış dolu' : `, ${left(q)} sn`}${!i && UNITS[q.unit].phases ? `<small>${phaseOf(q)}</small>` : ''}</span><div class="bar"><i data-p="${i}"></i></div><span>${i === 0 ? btn('rush', '', `Hızlandır (${ECONOMY.rushCost} KP)`, '', q.rush || f.cp < ECONOMY.rushCost) : btn('moveUp', i, 'Öne al', '', i === 1)} ${btn('cancel', i, 'İptal')}</span></div>`).join('') || empty('Kuyruk boş.');
    return `<div class="tabs">${list.map((x) => btn('building', x.id, x.type === 'factory' ? 'Ana fabrika' : x.siteName, x === b ? 'on' : '')).join('')}</div>
      <div class="cards">${cards}</div>${detail}${b.type === 'outpost' ? '<p class="tip">İleri üsler yalnızca hafif birlik üretir. Ağır araçlar ve uçaklar ana fabrikadan çıkar.</p>' : ''}
      <h3>Üretim kuyruğu (${b.queue.length}/${ECONOMY.queueMax}), birlik ${population(w, 0)}/${w.rules.popCap}</h3>${queue}`;
  }

  // Units the next order goes to: hand-picked ones first, otherwise the chosen group.
  chosen(w) {
    const us = w.units(0); for (const id of [...this.picked]) if (!us.some((u) => u.id === id)) this.picked.delete(id);
    if (this.picked.size) return us.filter((u) => this.picked.has(u.id));
    return us.filter((u) => this.group === 'all' || (this.group === 'air' ? u.cls === 'air' : this.group === 'ground' ? u.cls !== 'air' : u.type === this.group));
  }

  orders(w, f) {
    const us = w.units(0), n = (k) => us.filter((u) => u.type === k).length, air = us.filter((u) => u.cls === 'air').length, sel = this.chosen(w), all = this.group === 'all' && !this.picked.size;
    const groups = [['all', `Tüm birlikler (${us.length})`], ['ground', `Kara (${us.length - air})`], ['air', `Hava (${air})`], ...Object.keys(UNITS).filter((k) => n(k) || k === this.group).map((k) => [k, `${UNITS[k].short} (${n(k)})`])];
    const one = (u) => `<button data-act="pick" data-arg="${u.id}" class="pick ${this.picked.has(u.id) ? 'on' : sel.includes(u) ? 'in' : ''}"><i class="thumb t-${u.type}"></i><span><b>${UNITS[u.type].short}</b><small>${stateText(u)}</small><small>${orderText(w, u.order)}</small><span class="bar"><i data-hp="${u.id}"></i></span></span></button>`;
    const same = (b) => { const k = b === 'attackTarget' ? 'attack' : b; return (us.length && sel.length && sel.every((u) => u.order.type === k) ? 'on' : !us.length && all && f.defaultOrder.type === k ? 'on' : ''); };
    return `<h3>Kime</h3><div class="orders">${groups.map(([k, t]) => btn('group', k, t, !this.picked.size && this.group === k ? 'on' : '')).join('')}</div>
      <div class="picks">${us.map(one).join('') || empty('Sahada birliğin yok. Emirler yeni üretilecek birlikler için kaydedilir.')}</div>
      <h3>Emir (${all ? 'tüm birlikler ve yeni üretilenler' : `${sel.length} birlik`})</h3><div class="orders">${ORDERS.map(([k, t]) => btn('order', k, t, same(k))).join('')}${btn('map', '', 'Haritada yer ya da hedef seç')}</div>
      <h3>Bir noktada</h3><div class="orders">${Object.entries(AT_SITE).map(([k, t]) => btn('mode', k, t, this.mode === k ? 'on' : '')).join('')}</div>
      <div class="orders sites">${w.sites.map((s) => btn('site', s.id, `${s.siteName}${s.team === 0 ? ' (bizim)' : s.team === 1 ? ' (düşman)' : ''}`)).join('')}</div>
      <h3>Bir birliğe eşlik et</h3><div class="orders">${us.filter((u) => UNITS[u.type].captures || u.type === 'siege').map((u) => btn('escort', u.id, `${UNITS[u.type].short}, %${Math.ceil((u.hp / u.maxHp) * 10) * 10}`)).join('') || empty('Eşlik edilecek kara birliği yok.')}</div>
      <h3>Düzen</h3><div class="orders">${Object.entries(FORMATIONS).map(([k, t]) => btn('formation', k, t, f.formation === k ? 'on' : '')).join('')}</div><p class="tip">${FORMATION_HINT[f.formation]}</p>`;
  }

  // Every vehicle in the field with its own orders, and what is known about the other army.
  units(w, f) {
    const us = w.units(0), m = w.mech, seen = recall(w, 0, 90).filter((e) => e.kind !== 'mech'), count = (l) => Object.keys(UNITS).map((k) => [k, l.filter((u) => u.type === k).length]).filter(([, n]) => n), pop = (l) => l.reduce((n, u) => n + UNITS[u.type].pop, 0);
    const army = (l, none) => (l.length ? `<div class="army">${count(l).map(([k, n]) => `<span><i class="thumb t-${k}"></i><b>${n}</b> ${UNITS[k].short}</span>`).join('')}</div>` : empty(none));
    const row = (u) => `<div class="st unit-row"><i class="thumb t-${u.type}"></i><div>${UNITS[u.type].name}<small>${stateText(u)}, emir: ${orderText(w, u.order).toLocaleLowerCase('tr')}</small></div><div><small>Can %${Math.ceil((u.hp / u.maxHp) * 100)}</small><div class="bar"><i data-hp="${u.id}"></i></div></div><div class="do">${UNIT_ORDERS.map(([k, t]) => btn('single', `${u.id}:${k}`, t, u.order.type === k ? 'on' : '')).join('')}</div></div>`;
    return `<h3>Bizim ordumuz (${pop(us)}/${w.rules.popCap} yer)</h3>${army(us, 'Sahada birliğin yok. Üretim sekmesinden birlik üret.')}
      <h3>Son 90 saniyede görülen düşman</h3>${army(seen, 'Yakın zamanda düşman birliği görülmedi. Keşif Drone\'u üret ya da ileri üs al.')}
      <h3>Birlikler</h3><div class="st unit-row"><span></span><div>Mech<small>${m.alive ? `${m.mode === 'walker' ? 'Yürüyüş' : 'Hover'} modunda, sen sürüyorsun` : 'Yok edildi, yenisi hazırlanıyor'}</small></div><div><small>Can %${Math.ceil((m.hp / m.maxHp) * 100)}</small><div class="bar"><i data-hp="${m.id}"></i></div></div><div class="do"></div></div>${us.map(row).join('')}`;
  }

  // Where the resources come from, where they go and what to do about it.
  economy(w, f) {
    const parts = incomeParts(w, 0), n = (v, d = 0) => (Math.abs(v) < 0.05 ? '–' : v.toLocaleString('tr-TR', { maximumFractionDigits: d })), theirs = w.ownedSites(1).length, mine = w.ownedSites(0).length, gen = f.generator;
    const store = KEYS.map((k) => { const need = f.cap[k] - f[k], t = f.income[k] > 0 ? need / f.income[k] : Infinity; return `<div><span>${NAMES[k]}</span><b>${Math.floor(f[k])}<small> / ${f.cap[k]}</small></b><div class="bar"><i class="${k}" style="transform:scaleX(${(f[k] / f.cap[k]).toFixed(3)})"></i></div><small>${need < 1 ? 'Depo dolu, gelir boşa gidiyor' : `Dakikada +${n(f.income[k], 1)}, depo ${t > 60 ? 'dolmaya uzak' : `${Math.max(1, Math.round(t))} dakikada dolar`}`}</small></div>`; }).join('');
    const rows = parts.map((p) => `<tr><td>${p.name}${p.kind === 'site' && p.share < 1 ? `<small>Verim %${Math.round(p.share * 100)}: sonraki noktalar daha az getirir</small>` : p.kind === 'base' && baseShare(p) < 0.99 ? '<small>Santral hasarlı ya da yok: enerji geliri düşük</small>' : p.kind === 'comeback' ? '<small>Düşmanın çok noktası var, sana destek verilir</small>' : p.kind === 'front' ? '<small>Orta hatta en az üç nokta sende</small>' : ''}</td>${KEYS.map((k) => `<td>${n(p[k], 1)}</td>`).join('')}</tr>`).join('');
    const tips = []; if (KEYS.some((k) => k !== 'cp' && f[k] > f.cap[k] * 0.95)) tips.push('Depon dolu. Birlik üret ya da kulelerini güçlendir, yoksa gelirin boşa gider.');
    if (!gen.alive || gen.hp < gen.maxHp * 0.6) tips.push('Santralin zarar görmüş. Yapılar sekmesinden onar ya da yeniden kur.'); if (f.drain > f.income.energy * 0.6) tips.push('Kulelerin çok enerji harcıyor. Saldıran düşmanı mech\'inle uzaklaştır.');
    if (mine < theirs) tips.push(`Düşmanda ${theirs} nokta var, sende ${mine}. En yakın boş kuleyi al.`); else if (f.cp > ECONOMY.rushCost * 3) tips.push(`Komuta puanın birikti. Üretim sekmesinde ${ECONOMY.rushCost} KP ile üretimi hızlandırabilirsin.`);
    function baseShare(p) { return p.energy / (ECONOMY.base.energy * w.rules.economy); }
    return `<div class="store">${store}</div><h3>Gelir, dakikada</h3><table class="sum"><tr><th>Kaynak</th>${KEYS.map((k) => `<th>${NAMES[k]}</th>`).join('')}</tr>${rows}
        ${f.drain > 1 ? `<tr class="use"><td>Kulelerin ateşi<small>Yalnızca ateş ederken harcanır</small></td><td>-${n(f.drain)}</td><td>–</td><td>–</td></tr>` : ''}<tr class="all"><td>Toplam</td><td>${n(f.income.energy - (f.drain > 1 ? f.drain : 0), 1)}</td><td>${n(f.income.alloy, 1)}</td><td>${n(f.income.cp, 1)}</td></tr></table>
      <h3>Öneri</h3>${tips.map((t) => `<p class="tip">${t}</p>`).join('') || empty('Her şey yolunda: gelirin düzenli, depoların taşmıyor.')}`;
  }

  // How the battle is going, with nothing the player could not know.
  report(w, f) {
    const S = f.stats, r = w.record, n = (v) => Math.round(v).toLocaleString('tr-TR'), pct = (e) => `%${Math.ceil((Math.max(0, e.hp) / e.maxHp) * 100)}`, own = w.ownedSites(0).length, foe = w.ownedSites(1).length, rules = ruleTexts(w.rules), W = 420, H = 90, T = Math.max(1, r.sites[0].length - 1);
    const line = (l, c) => `<path class="${c}" d="${l.map((v, i) => `${i ? 'L' : 'M'}${((i / T) * W).toFixed(1)} ${(H - 4 - (v / w.sites.length) * (H - 8)).toFixed(1)}`).join('')}"/>`;
    const fact = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`, log = story({ record: r }).slice(-9).reverse();
    return `<div class="report"><section><h3>Durum</h3><dl class="facts">${fact('Süre', clock(w.time) + (w.limit ? `, kalan ${clock(Math.max(0, w.left))}` : ''))}${fact('Harita', w.map.name)}${fact('Zorluk', DIFFICULTY[w.difficulty] ? DIFFICULTY[w.difficulty].name : '–')}${fact('Hava', w.weather.kind && w.weather.level > 0.3 ? WEATHER[w.weather.kind].name : 'Açık')}${fact('Karargâhımız', pct(f.hq))}${fact('Düşman karargâhı', pct(w.factions[1].hq))}</dl>${rules.length ? `<p class="tip">Özel kurallar: ${rules.map((q) => `${q.name} ${q.text}`).join(', ')}</p>` : ''}
        <h3>Bölge: biz ${own}, düşman ${foe}, boş ${w.sites.length - own - foe}</h3><svg class="lines" viewBox="0 0 ${W} ${H}" role="img" aria-label="Zamanla elde tutulan nokta sayısı"><path class="base" d="M0 ${H - 4}H${W}"/>${r.sites[0].length > 1 ? line(r.sites[1], 'foe') + line(r.sites[0], 'own') : ''}</svg><p class="tip">Kırmızı çizgi biz, mavi kesik çizgi düşman. Savaşın başından şimdiye.</p></section>
      <section><h3>Bizim sayılarımız</h3><dl class="facts">${fact('Üretilen birlik', n(S.produced))}${fact('Yok edilen düşman', n(S.kills))}${fact('Kaybedilen birlik', n(S.lost))}${fact('Kaybedilen mech', n(S.mechLost))}${fact('Alınan kule', n(S.towers))}${fact('Alınan ileri üs', n(S.outposts))}${fact('Verilen hasar', n(S.damage))}${fact('Alınan hasar', n(S.received))}${fact('Toplanan kaynak', n(S.collected))}${fact('Onarılan hasar', n(S.healed))}</dl></section>
      <section class="wide"><h3>Son önemli olaylar</h3>${log.length ? `<ol class="log">${log.map((e) => `<li class="${['own', 'foe'][e.side] || ''}"><time>${clock(e.t)}</time><span>${e.text}</span></li>`).join('')}</ol>` : empty('Henüz önemli bir olay yok.')}</section></div>`;
  }

  // Our sites, ruins that could be rebuilt, then the base.
  structures(w, f) {
    const row = (b) => {
      const d = STRUCTURES[b.type], wp = d.weapon && WEAPONS[d.weapon], p = b.project, ruin = b.siteName ? b.disabled : !b.alive, act = []; let more = '';
      let state = p ? `${p.kind === 'refit' ? STRUCTURES[p.to].name + ' takılıyor' : 'Yeniden kuruluyor'}, ${Math.ceil(p.total - p.t)} sn` : ruin ? 'Yıkıntı' : b.disabled ? offText(w, b) : b.contested ? 'Çekişmeli' : w.time - b.lastHit < 4 ? 'Saldırı altında' : b.repair > 0 ? 'Onarılıyor' : b.lowPower ? 'Enerji yetersiz' : 'Çalışıyor';
      const stage = stageOf(b), reach = (n) => Math.round(n * radarRange(w, b)); // what is left of it, and what it is good for
      if (!ruin && !b.disabled && stage) state += `. ${STAGE_TEXT[stage]}${work(b) < 1 && b.type !== 'barrier' ? `, verim %${Math.round(work(b) * 100)}` : ''}`;
      if (!b.siteName && !ruin && d.hint) state += `. ${d.hint}`; if (!b.siteName && ruin && lossOf(b.type)) state += `: ${lossOf(b.type)}`;
      if (wp && !b.siteName && !ruin && !powered(w, 0)) state += '. Santral yok: yavaş ateş ediyor';
      if (wp && !ruin && !p) state += `. ${wp.dmg} hasar, ${wp.groundRange ? `menzil yerde ${reach(wp.groundRange)}, havada ${reach(wp.range)} m` : `menzil ${reach(wp.range)} m`}, ateş ederken ${Math.round(perMinute(wp) * powerFactor(w, b))} enerji/dk`;
      if (ruin && !p) { const r = canRebuild(w, f, b); if (r.cost) act.push(btn('rebuild', b.id, `Yeniden kur (${price(r.cost)})`, 'primary', !r.ok)); if (!r.ok) state += `. ${r.reason}`; }
      else if (!ruin && !p) {
        if (wp) act.push(btn('priority', b.id, `Hedef: ${PRIORITY[b.priority]}`));
        if (b.siteName && isTower(b.type)) act.push(btn('more', b.id, 'Dönüştür', this.more === b.id ? 'on' : ''));
        if (b.hp < b.maxHp * 0.99 && !b.disabled && b.type !== 'hq' && !(b.repair > 0)) act.push(btn('repair', b.id, `Onar (${price(repairCost(b))})`, '', !canRepair(w, f, b).ok));
        if (this.more === b.id && isTower(b.type)) more = `<div class="more">${Object.keys(REFIT).filter((k) => STRUCTURES[k] && k !== b.type).map((k) => { const r = canRefit(w, f, b, k); return btn('refit', `${b.id}:${k}`, `<b>${STRUCTURES[k].name}</b><small>${STRUCTURES[k].hint}</small><small>${price(REFIT[k])}, ${REFIT.time} sn${r.ok ? '' : ` (${r.reason})`}</small>`, '', !r.ok); }).join('')}</div>`;
      }
      return `<div class="st"><div>${!b.siteName ? b.name : isTower(b.type) ? `${b.siteName}: ${b.name}` : b.siteName}<small>${state}</small></div><div class="bar"><i data-hp="${b.id}"></i></div><div class="do">${act.join('')}</div>${more}</div>`;
    };
    const span = (b) => { // a bridge belongs to nobody, the work needs one of our vehicles beside it
      const ruin = !b.alive, p = b.project, r = ruin ? canRebuild(w, f, b) : canRepair(w, f, b), busy = p || b.repair > 0;
      const state = p ? `Yeniden kuruluyor, ${Math.ceil(p.total - p.t)} sn` : `${STAGE_TEXT[stageOf(b)]}${b.repair > 0 ? ', onarılıyor' : ''}${!busy && !r.ok && (ruin || b.hp < b.maxHp * 0.99) ? `. ${r.reason}` : ''}`;
      return `<div class="st"><div>${b.name}<small>${state}</small></div><div class="bar"><i data-hp="${b.id}"></i></div><div class="do">${!busy && r.cost ? btn(ruin ? 'rebuild' : 'repair', b.id, `${ruin ? 'Yeniden kur' : 'Onar'} (${price(r.cost)})`, ruin ? 'primary' : '', !r.ok) : ''}</div></div>`;
    };
    const base = w.entities.filter((e) => e.kind === 'structure' && e.team === 0 && !e.siteName), sites = w.sites.filter((s) => s.team === 0), ruins = w.sites.filter((s) => s.disabled && !(s.project && s.project.team === 1));
    return `<h3>Kuleler ve ileri üsler</h3>${sites.map(row).join('') || empty('Henüz bir nokta ele geçirmedin.')}
      ${ruins.length ? `<h3>Yıkıntılar</h3>${ruins.map(row).join('')}` : ''}<h3>Üs</h3>${base.map(row).join('')}<h3>Köprüler</h3>${w.bridges.map(span).join('')}
      <h3>Tüm kulelerin hedef önceliği</h3><div class="orders">${Object.entries(PRIORITY).map(([k, n]) => btn('priorityAll', k, n, f.priority === k ? 'on' : '')).join('')}</div>
      <h3>Mech yok edilirse dönüş noktası</h3><div class="orders">${w.respawnOptions(0).map((o) => btn('respawn', o ? o.id : 0, o ? o.siteName : 'Karargâh', f.respawnAt === (o ? o.id : 0) ? 'on' : '')).join('')}</div>`;
  }
}
