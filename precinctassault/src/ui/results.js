// What happened in a battle and in all battles before it. Everything read here may come from old or damaged storage:
// it goes through tidy() first and is never put on the page unescaped.
import { UNITS, STRUCTURES, DIFFICULTY, MATCH, ECONOMY } from '../config.js';
import { MAPS, mapById } from '../maps/index.js';
import { clock } from './hud.js';
import { MODES, ruleTexts, drawMaps, arrowKeys } from './setup.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const obj = (v) => (v && typeof v === 'object' ? v : {});
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : null);
const tr = (v, digits = 0) => v.toLocaleString('tr-TR', { maximumFractionDigits: digits });
const short = (v) => (v >= 10000 ? `${tr(v / 1000, 1)} bin` : tr(Math.round(v)));
const WORD = { win: 'Zafer', loss: 'Yenilgi', draw: 'Berabere' };

/** A stored result in a shape that can be shown. Missing numbers are null, a missing map means the desert: there was no other one at that time. */
export function tidy(result) {
  const r = obj(result), S = [0, 1].map((i) => obj(obj(r.stats)[i])), when = new Date(typeof r.date === 'string' ? r.date : NaN), id = r.map === undefined ? 'desert' : r.map;
  return {
    outcome: r.win === true ? 'win' : r.draw === true ? 'draw' : 'loss', reason: r.reason === 'time' ? 'time' : 'hq', time: num(r.time), map: MAPS.some((m) => m.id === id) ? id : null,
    mode: has(MODES, r.mode) ? r.mode : null, difficulty: has(DIFFICULTY, r.difficulty) ? r.difficulty : null, rules: ruleTexts(obj(r.rules)), date: Number.isNaN(+when) ? null : when,
    territory: num(r.territory), hq: [0, 1].map((i) => num(obj(r.hq)[i])), stats: S.map((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => num(v) !== null))),
    built: S.map((s) => Object.fromEntries(Object.keys(UNITS).map((k) => [k, num(obj(s.built)[k]) || 0]))), hasBuilt: S.some((s) => s.built && typeof s.built === 'object'), record: r.record && typeof r.record === 'object' ? r.record : null,
  };
}
const mapName = (r) => (r.map ? mapById(r.map).name : 'Bilinmeyen harita');
const list = (results) => (Array.isArray(results) ? results : []).filter((r) => r && typeof r === 'object');

/** Numbers over all battles, oldest first: { battles, wins, draws, losses, rate (%), best (seconds or null), map (id or null), streak: { outcome, count } or null }. */
export function summary(results) {
  const l = list(results).map(tidy), n = (o) => l.filter((r) => r.outcome === o).length, times = l.filter((r) => r.outcome === 'win' && r.time !== null).map((r) => r.time), maps = {};
  for (const r of l) if (r.map) maps[r.map] = (maps[r.map] || 0) + 1;
  const last = l[l.length - 1]; let count = 0; while (last && count < l.length && l[l.length - 1 - count].outcome === last.outcome) count++;
  return { battles: l.length, wins: n('win'), draws: n('draw'), losses: n('loss'), rate: l.length ? Math.round((n('win') / l.length) * 100) : 0, best: times.length ? Math.min(...times) : null, map: Object.keys(maps).sort((a, b) => maps[b] - maps[a])[0] || null, streak: last ? { outcome: last.outcome, count } : null };
}

// The two curves of one kind, or null. Both sides must have been measured at least twice.
function curves(r, key) {
  const c = r.record && r.record[key], l = [0, 1].map((i) => (c && Array.isArray(c[i]) ? c[i].map((v) => num(v) ?? 0) : [])), n = Math.min(l[0].length, l[1].length);
  return n > 1 ? l.map((q) => q.slice(0, n)) : null;
}

/** Why the battle ended like this, in one sentence. With a time limit: the first criterion of World.clock() that fits the outcome. */
export function reasonText(r) {
  if (r.reason !== 'time') return { win: 'Düşman karargâhı yıkıldı.', loss: 'Karargâhımız yıkıldı.', draw: 'İki karargâh aynı anda yıkıldı.' }[r.outcome];
  if (r.outcome === 'draw') return 'Süre doldu, iki taraf da üstünlük kuramadı.';
  const win = r.outcome === 'win', ahead = (a, b, min) => a !== null && b !== null && (win ? a - b : b - a) >= min, s = curves(r, 'sites'), held = s ? s.map((l) => l[l.length - 1]) : [null, null], dmg = r.stats.map((q) => q.damage ?? null);
  if (ahead(r.hq[0], r.hq[1], MATCH.margin * 100)) return `Süre doldu. ${win ? 'Karargâhımız daha sağlamdı' : 'Düşman karargâhı daha sağlamdı'}: %${tr(Math.max(...r.hq))} ve %${tr(Math.min(...r.hq))}.`;
  if (ahead(held[0], held[1], 1)) return `Süre doldu, karargâhlar eşitti. ${win ? 'Daha çok nokta bizdeydi' : 'Daha çok nokta düşmandaydı'}: ${Math.max(...held)} ve ${Math.min(...held)}.`;
  if (ahead(dmg[0], dmg[1], 1)) return `Süre doldu, karargâhlar ve noktalar eşitti. ${win ? 'Daha çok hasarı biz verdik.' : 'Daha çok hasarı düşman verdi.'}`;
  return win ? 'Süre doldu, durum bizim lehimizeydi.' : 'Süre doldu, durum düşmanın lehineydi.';
}

/** At most two pieces of advice that follow from the numbers of this battle, the most important first. */
export function hints(r) {
  const [a, b] = r.stats, [ours, theirs] = r.built, out = [], points = (s) => (s.towers || 0) + (s.outposts || 0), air = theirs.viper + theirs.phantom, lost = r.outcome !== 'win', levels = Object.keys(DIFFICULTY), next = levels[levels.indexOf(r.difficulty) + 1];
  if (points(b) >= 4 && points(a) < points(b) * 0.7) out.push(`Düşman ${points(b)} kez nokta ele geçirdi, sen ${points(a)} kez. Savaşın başında Raptorları boş kulelere gönder: her nokta gelir getirir.`);
  if (air >= 4 && !ours.phantom) out.push(`Düşman ${air} hava aracı üretti, senin hiç Phantom'un yoktu. Phantom üret ya da cephedeki bir kuleyi hava savunmasına çevir.`);
  if (lost && b.produced >= 10 && (a.produced || 0) < b.produced * 0.65) out.push(`Düşman ${b.produced} birlik üretti, sen ${a.produced || 0}. Üretim sırasını boş bırakma: fabrikaya aynı anda ${ECONOMY.queueMax} birlik yazabilirsin.`);
  if (a.mechLost >= 4 && a.mechLost > (b.mechLost || 0)) out.push(`Mech'in ${a.mechLost} kez yok edildi. Zırhın azalınca üssüne ya da bir ileri üsse dön: orada hızla onarılırsın.`);
  if (a.lost >= 10 && a.lost > (a.kills || 0) * 1.4) out.push(`Yok ettiğinden çok birlik kaybettin. Tek tek değil toplu saldır, yanlarına bir Onarım Destek Aracı ver.`);
  if (r.hasBuilt && lost && r.hq[1] >= 60 && !ours.siege) out.push('Hiç Kuşatma Topçusu üretmedin. Kuleleri ve karargâhı onların menziline girmeden döver.');
  if (!lost && next && r.hq[0] >= 70) out.push(`Karargâhımız %${tr(r.hq[0])} sağlıkla ayakta kaldı. Bir de ${DIFFICULTY[next].name} düzeyini dene.`);
  return out.slice(0, 2);
}

// --- Story of the battle ---
// See NOTES in sim/record.js. type: [weight, whose good it is, text]. team there means who did it for captured, bridges and the end, otherwise whom it happened to.
const and = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ve ${l[l.length - 1]}` : l[0]), both = (own, foe) => (e) => (e.team === 0 ? own : foe);
const STORY = {
  captured: [3, (t) => t, (e) => `${and(e.names)} ${e.team === 0 ? 'bizim elimize geçti' : 'düşmanın eline geçti'}`],
  bridgeDestroyed: [3, (t) => t, (e) => `${and(e.names)} yıkıldı`],
  mechDestroyed: [4, (t) => 1 - t, both('Mech\'imiz yok edildi', 'Düşman mech\'i yok edildi')],
  buildingDestroyed: [6, (t) => 1 - t, (e) => (e.names.includes(STRUCTURES.hq.name) ? both('Karargâhımız yıkıldı', 'Düşman karargâhı yıkıldı')(e) : `${both('Kaybettiğimiz yapı', 'Yıkılan düşman yapısı')(e)}: ${and(e.names)}`)],
  shieldDown: [7, (t) => 1 - t, both('Karargâhımızın kalkanı düştü', 'Düşman karargâhının kalkanı düştü')],
  megaDeployed: [8, (t) => t, both('Dreadnought\'umuz cepheye çıktı', 'Düşman Dreadnought\'u cepheye çıktı')],
  megaDestroyed: [9, (t) => 1 - t, both('Dreadnought\'umuz yok edildi', 'Düşman Dreadnought\'u yok edildi')],
  end: [99, (t) => t, (e) => (e.names[0] === 'time' ? 'Süre doldu' : e.team === 0 ? 'Savaşı kazandık' : e.team === 1 ? 'Savaşı kaybettik' : 'Savaş berabere bitti')],
};
const JOIN = 45, MOMENTS = 14; // seconds within which the same kind of news becomes one line, longest list
/** The decisive moments in order: [{ t, side (whose good it was, -1: nobody's), text }]. */
export function story(r) {
  const out = [];
  for (const e of (r.record && Array.isArray(r.record.log) ? r.record.log : []).map(obj)) {
    const t = num(e.t), team = [-1, 0, 1].includes(e.team) ? e.team : null, s = has(STORY, e.type) && STORY[e.type]; if (t === null || team === null || !s || (team < 0 && !['end', 'bridgeDestroyed'].includes(e.type))) continue;
    const name = String(e.name ?? '').slice(0, 60), same = ['captured', 'buildingDestroyed'].includes(e.type) && [...out].reverse().find((o) => t - o.t < JOIN && o.type === e.type && o.team === team);
    if (same) { if (!same.names.includes(name)) same.names.push(name); } else out.push({ t, type: e.type, team, names: [name], weight: s[0], side: team < 0 ? -1 : s[1](team) });
  }
  // Too long: the least important line goes, of several the one that follows most closely on another.
  while (out.length > MOMENTS) { let k = 0, bad = Infinity; out.forEach((e, i) => { const b = e.weight * 1e5 + (i ? e.t - out[i - 1].t : 9e4); if (b < bad) { bad = b; k = i; } }); out.splice(k, 1); }
  return out.map((e) => ({ t: e.t, side: e.side, text: STORY[e.type][2](e) }));
}

// --- Curves ---
const CHARTS = {
  sites: { name: 'Bölge', unit: 'Elde tutulan nokta sayısı', whole: true }, army: { name: 'Ordu', unit: 'Sahadaki ordunun büyüklüğü', whole: true }, income: { name: 'Gelir', unit: 'Dakikada gelen enerji ve alaşım' },
  damage: { name: 'Hasar', unit: 'O ana kadar verilen hasar' }, hq: { name: 'Karargâh', unit: 'Karargâh sağlığı, yüzde', max: 100 },
};
const step = (max, n, whole) => { const raw = max / n, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].find((k) => k * p >= raw) * p; return whole ? Math.max(1, Math.ceil(s)) : s; };
// SVG of the size of its box, so that text is never stretched. Our line is solid, that of the enemy dashed, both carry their name.
// F: size of the letters in pixels.
function chart(l, d, every, W, H, F) {
  const n = l[0].length, T = (n - 1) * every, top = d.max || Math.max(1, ...l[0], ...l[1]), dy = d.max ? 25 : step(top, 4, d.whole), max = d.max || Math.ceil(top / dy) * dy, names = l.map((q, i) => `${i ? 'Düşman' : 'Biz'} ${short(q[n - 1])}`), L = F * 4.2, R = F * (0.9 + 0.58 * Math.max(...names.map((s) => s.length))), B = F * 2, U = F * 0.8, X = (t) => L + (t / T) * (W - L - R), Y = (v) => U + (1 - v / max) * (H - U - B);
  const mins = T / 60, dx = [0.5, 1, 2, 5, 10, 15, 20, 30].find((k) => mins / k <= Math.max(3, W / (F * 7))) || 60, line = (q) => q.map((v, i) => `${i ? 'L' : 'M'}${X(i * every).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  let grid = ''; for (let v = 0; v <= max + 1e-6; v += dy) grid += `<path class="grid" d="M${L} ${Y(v).toFixed(1)}H${W - R}"/><text x="${L - F * 0.65}" y="${(Y(v) + F * 0.34).toFixed(1)}" text-anchor="end">${short(v)}</text>`;
  for (let m = 0; m <= mins + 1e-6; m += dx) grid += `<path class="tick" d="M${X(m * 60).toFixed(1)} ${H - B}v5"/><text x="${X(m * 60).toFixed(1)}" y="${H - F * 0.4}" text-anchor="middle">${tr(m, 1)}${m ? '' : ' dk'}</text>`;
  const end = l.map((q) => Y(q[n - 1])), gap = F * 1.35, low = H - B - 2, mid = (end[0] + end[1]) / 2, near = Math.abs(end[0] - end[1]) < gap, up = end[0] <= end[1] ? 0 : 1, at = end.map((y, i) => near ? Math.max(U + gap / 2, Math.min(low - gap / 2, mid)) + (i === up ? -gap / 2 : gap / 2) : Math.min(low, y)); // the names never cover each other
  return { X, T, low, svg: `<svg width="${W}" height="${H}" role="img" aria-label="${d.name}: ${d.unit}. Sonda biz ${short(l[0][n - 1])}, düşman ${short(l[1][n - 1])}.">${grid}<path class="foe" d="${line(l[1])}"/><path class="own" d="${line(l[0])}"/>${['own', 'foe'].map((c, i) => `<circle class="${c}" cx="${X(T).toFixed(1)}" cy="${end[i].toFixed(1)}" r="3.5"/><text class="${c}" x="${W - R + F * 0.7}" y="${(at[i] + F * 0.34).toFixed(1)}">${names[i]}</text>`).join('')}<path class="now" d=""/></svg>` };
}

// --- Comparison ---
const ROWS = [
  ['Ordu', [['Üretilen birlik', 'produced'], ['Yok edilen birlik', 'kills'], ['Kaybedilen birlik', 'lost'], ['Kaybedilen mech', 'mechLost'], ['Verilen hasar', 'damage'], ['Alınan hasar', 'received'], ['Onarılan hasar', 'healed']]],
  ['Bölge ve kaynak', [['Alınan kule', 'towers'], ['Alınan ileri üs', 'outposts'], ['Yıkılan yapı', 'structures'], ['Yeniden kurulan', 'rebuilt'], ['Toplanan kaynak', 'collected'], ['Savunma enerjisi', 'upkeep']]],
];
// Rows with our bar growing to the left and that of the enemy to the right.
const versus = (title, rows) => { const part = (v, m) => `<i style="width:${m ? ((v / m) * 100).toFixed(1) : 0}%"></i>`; return `<table class="versus"><caption>${title}</caption><colgroup><col class="n"><col><col class="name"><col><col class="n"></colgroup><thead><tr><th colspan="2" scope="col">Biz</th><td></td><th colspan="2" scope="col">Düşman</th></tr></thead><tbody>${rows.map(([name, a, b]) => { const m = Math.max(a || 0, b || 0); return `<tr><td class="n">${a === null ? '–' : short(a)}</td><td class="b own">${part(a || 0, m)}</td><th scope="row">${name}</th><td class="b foe">${part(b || 0, m)}</td><td class="n">${b === null ? '–' : short(b)}</td></tr>`; }).join('')}</tbody></table>`; };

/**
 * Draws the end of a battle into el. result: as stored, also from earlier versions of the game. Buttons without a function are left out.
 * Returns { cancel } to stop work that is still going on.
 */
export function resultScreen(el, { result, onAgain, onSetup, onMenu, onHistory }) {
  const r = tidy(result), log = story(r), every = r.record && num(r.record.every) ? r.record.every : 10, kinds = Object.keys(CHARTS).filter((k) => curves(r, k)), advice = hints(r), pages = [['course', 'Savaşın seyri'], ...(log.length || r.hasBuilt ? [['events', 'Olaylar ve birlikler']] : [])];
  const facts = [[r.time === null ? '–' : clock(r.time), 'Süre'], ...(r.territory === null ? [] : [[`%${tr(r.territory)}`, 'Bölge']]), [short(r.stats[0].kills || 0), 'Yok edilen birlik'], [short(r.stats[0].lost || 0), 'Kaybedilen birlik']];
  const health = r.hq.some((v) => v !== null) ? `<div class="hqs">${['Karargâhımız', 'Düşman karargâhı'].map((n, i) => `<div class="${i ? 'foe' : 'own'}"><span>${n}</span><b>${r.hq[i] === null ? '–' : `%${tr(r.hq[i])}`}</b><i style="--v:${Math.min(1, (r.hq[i] || 0) / 100)}"></i></div>`).join('')}</div>` : '';
  const buttons = [['again', 'Tekrar oyna', onAgain], ['setup', 'Savaşı ayarla', onSetup], ['past', 'Savaş geçmişi', onHistory], ['back', 'Ana menü', onMenu]].filter(([, , f]) => f), where = [mapName(r), r.difficulty && DIFFICULTY[r.difficulty].name, r.mode && MODES[r.mode].name].filter(Boolean).join(', ');
  el.innerHTML = `<div class="pa pa-result ${r.outcome}${onAgain ? ' brief' : ''}"><div class="stage-left"><h1>${WORD[r.outcome]}</h1><p class="why">${esc(reasonText(r))}</p><p class="where">${where}${r.rules.length ? `<small>${r.rules.map((q) => `${q.name}: ${q.text}`).join(', ')}</small>` : ''}</p>
      ${health}<dl class="facts">${facts.map(([v, n]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>${advice.length ? `<section class="advice"><h2>Bir sonraki savaş için</h2>${advice.map((t) => `<p>${esc(t)}</p>`).join('')}</section>` : ''}
      <footer>${buttons.map(([id, n], i) => `<button id="${id}" class="${i ? '' : 'primary'}">${n}</button>`).join('')}${onAgain ? '<button data-more aria-expanded="false">Ayrıntılar</button>' : ''}</footer></div>
    <aside>${pages.length > 1 ? `<nav aria-label="Sonuç sayfaları">${pages.map(([k, n], i) => `<button data-page="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</nav>` : ''}
      <div class="page" data-body="course">${kinds.length ? `<div class="kinds" role="group" aria-label="Grafik">${kinds.map((k, i) => `<button data-kind="${k}" aria-pressed="${!i}">${CHARTS[k].name}</button>`).join('')}<p class="unit-text"></p></div><div class="chart"></div>` : '<p class="none">Bu savaşın zaman çizelgesi kaydedilmemiş, bu yüzden grafik yok.</p>'}
        <div class="tables">${ROWS.map(([t, rows]) => versus(t, rows.map(([n, k]) => [n, r.stats[0][k] ?? null, r.stats[1][k] ?? null]))).join('')}</div></div>
      ${pages.length > 1 ? `<div class="page" data-body="events" hidden>${log.length ? `<section><h2>Belirleyici anlar</h2><p class="legend"><span class="own">Bize yaradı</span><span class="foe">Düşmana yaradı</span></p><ol class="log">${log.map((e) => `<li class="${['none', 'own', 'foe'][e.side + 1]}"><time>${clock(e.t)}</time><span>${esc(e.text)}</span></li>`).join('')}</ol></section>` : ''}
        ${r.hasBuilt ? `<section class="fleet">${versus('Üretilen birlikler', Object.keys(UNITS).filter((k) => r.built[0][k] + r.built[1][k]).map((k) => [UNITS[k].short, r.built[0][k], r.built[1][k]]))}</section>` : ''}</div>` : ''}</aside></div>`;
  const box = el.firstElementChild, all = (s) => [...box.querySelectorAll(s)], plot = box.querySelector('.chart'), text = box.querySelector('.unit-text'); let kind = kinds[0], now = null, data = null;
  const say = (i) => { text.textContent = i === null ? `${CHARTS[kind].unit}. Alt eksen dakikadır.` : `${clock(i * every)} anında biz ${short(data[0][i])}, düşman ${short(data[1][i])}`; };
  const draw = () => { if (!plot || !plot.clientWidth) return; data = curves(r, kind); now = chart(data, CHARTS[kind], every, plot.clientWidth, Math.max(120, plot.clientHeight), Math.max(12, 0.86 * parseFloat(getComputedStyle(plot).fontSize))); plot.innerHTML = now.svg; say(null); };
  if (plot) { // the values under the pointer
    plot.addEventListener('pointermove', (e) => { if (!now) return; const x = e.clientX - plot.getBoundingClientRect().left, i = Math.max(0, Math.min(data[0].length - 1, Math.round(((x - now.X(0)) / (now.X(now.T) - now.X(0))) * (data[0].length - 1)))); plot.querySelector('.now').setAttribute('d', `M${now.X(i * every).toFixed(1)} 6V${now.low}`); say(i); });
    plot.addEventListener('pointerleave', () => { if (!now) return; plot.querySelector('.now').setAttribute('d', ''); say(null); });
  }
  box.addEventListener('click', (e) => {
    const x = e.target.closest('button'); if (!x) return;
    if ('more' in x.dataset) { x.setAttribute('aria-expanded', !box.classList.toggle('brief')); draw(); } // right after a battle only the outcome is shown, the numbers wait behind this button
    else if (x.dataset.kind) { kind = x.dataset.kind; all('[data-kind]').forEach((q) => q.setAttribute('aria-pressed', q === x)); draw(); } else if (x.dataset.page) { all('[data-page]').forEach((q) => q.setAttribute('aria-pressed', q === x)); all('[data-body]').forEach((q) => { q.hidden = q.dataset.body !== x.dataset.page; }); draw(); } else buttons.find(([id]) => id === x.id)[2]();
  });
  const watch = plot && new ResizeObserver(draw); if (watch) watch.observe(plot);
  arrowKeys(box); draw(); el.scrollTop = 0; box.querySelector('footer button')?.focus({ preventScroll: true });
  return { cancel: () => { if (watch) watch.disconnect(); } };
}

const STREAK = { win: (n) => (n > 1 ? `Üst üste ${n} zafer` : 'Son savaş zafer'), loss: (n) => (n > 1 ? `Üst üste ${n} yenilgi` : 'Son savaş yenilgi'), draw: (n) => (n > 1 ? `Üst üste ${n} beraberlik` : 'Son savaş berabere') };
const dateText = (d) => (d ? `${d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })}, ${d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : 'Tarih yok');

/**
 * Draws all stored battles into el, the newest first. onOpen(index): index in results as given. onClear() must empty the storage, the page then shows that nothing is left.
 * Returns { cancel } to stop work that is still going on.
 */
export function historyScreen(el, { results, onOpen = () => {}, onBack = () => {}, onClear }) {
  let stop = () => {}, timer = 0;
  function draw(all) {
    stop(); const rows = all.map((r, i) => [r, i]).filter(([r]) => r && typeof r === 'object').map(([r, i]) => [tidy(r), i]).reverse(), s = summary(all);
    const facts = [[`%${s.rate}`, 'Kazanma oranı'], [s.best === null ? '–' : clock(s.best), 'En hızlı zafer'], [s.map ? mapById(s.map).name : '–', 'En çok oynanan harita']];
    el.innerHTML = `<div class="pa pa-history"><div class="stage-left"><h1>Savaş geçmişi</h1>${rows.length ? `<p class="total"><b>${s.battles}</b> savaş, <b class="win">${s.wins}</b> zafer${s.draws ? `, <b>${s.draws}</b> beraberlik` : ''}</p><dl class="facts">${facts.map(([v, n]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="streak ${s.streak.outcome}">${STREAK[s.streak.outcome](s.streak.count)}</p>` : '<p class="total">Henüz savaş yok. İlk savaşın bitince sonucu burada görünür.</p>'}
        <footer><button id="back" class="primary">Geri</button>${rows.length && onClear ? '<button id="clear">Geçmişi sil</button>' : ''}</footer></div>
      ${rows.length ? `<aside><ol class="battles">${rows.map(([r, i]) => `<li><button data-open="${i}" class="${r.outcome}">${r.map ? `<canvas data-art="${r.map}" width="42" height="70" aria-hidden="true"></canvas>` : '<span class="no-art"></span>'}<b>${WORD[r.outcome]}</b><span class="map">${mapName(r)}</span><span>${r.difficulty ? DIFFICULTY[r.difficulty].name : '–'}</span><span class="time">${r.time === null ? '–' : clock(r.time)}</span><span class="date">${dateText(r.date)}</span></button></li>`).join('')}</ol></aside>` : ''}</div>`;
    const box = el.firstElementChild, wipe = box.querySelector('#clear'), calm = () => { clearTimeout(timer); if (wipe) { wipe.textContent = 'Geçmişi sil'; wipe.classList.remove('sure'); } };
    box.addEventListener('click', (e) => {
      const x = e.target.closest('button'); if (!x) return;
      if (x.dataset.open) onOpen(+x.dataset.open); else if (x.id === 'back') onBack();
      else if (x === wipe) { if (!wipe.classList.contains('sure')) { wipe.textContent = 'Emin misin? Hepsini sil'; wipe.classList.add('sure'); timer = setTimeout(calm, 5000); } else { calm(); onClear(); draw([]); } } // one click alone never deletes anything
    });
    if (wipe) wipe.addEventListener('blur', calm);
    arrowKeys(box); el.scrollTop = 0; (box.querySelector('[data-open]') || box.querySelector('#back')).focus({ preventScroll: true }); stop = drawMaps([...box.querySelectorAll('[data-art]')].map((c) => [c, mapById(c.dataset.art)]));
  }
  draw(Array.isArray(results) ? results : []);
  return { cancel: () => { stop(); clearTimeout(timer); } };
}
