// Controls screen: key remapping, sensitivity and the gamepad layout.
import { ACTIONS } from '../bindings.js';
import { PAD } from '../gamepad.js';

const PAD_NAMES = { weaponNext: 'Sonraki silah', weaponPrev: 'Önceki silah', pause: 'Duraklat' };
const groups = () => { const g = {}; for (const [a, d] of Object.entries(ACTIONS)) (g[d.group] ||= []).push(a); return g; };

// Short list for the menu and pause screens. Always shows the current keys.
export function keyList(input) {
  const b = input.bindings, move = ['forward', 'left', 'back', 'right'].map((a) => b.label(a)).join(' ');
  const rows = [[move, 'Hareket'], [b.label('fire1'), 'Ana silah'], ...['transform', 'fire2', 'boost', 'melee', 'jump', 'ability', 'interact', 'lockOn', 'command', 'reload', 'map', 'topView'].map((a) => [b.label(a), ACTIONS[a].name]),
    [['weapon1', 'weapon2', 'weapon3', 'weapon4'].map((a) => b.label(a)).join(' '), 'Silah seçimi'], ['Tekerlek', 'Yakınlaştırma'], ['Esc', 'Duraklat']];
  return `<div class="keys">${rows.map(([k, n]) => `<kbd>${k}</kbd><span>${n}</span>`).join('')}</div>`;
}

export function controlsScreen(el, { input, settings, onChange, onBack }) {
  const b = input.bindings; let waiting = null, message = '';
  const range = (id, name, key) => `<div class="field"><label for="${id}">${name}</label><input id="${id}" data-set="${key}" type="range" min="0.3" max="2.5" step="0.1" value="${settings[key]}"></div>`;
  const check = (id, name, key) => `<div class="field"><label for="${id}">${name}</label><input id="${id}" data-set="${key}" type="checkbox" ${settings[key] ? 'checked' : ''}></div>`;

  function draw(focus) {
    el.innerHTML = `<div class="wide"><h1>Kontroller</h1><p id="msg" role="status">${message || 'Değiştirmek istediğin tuşa tıkla, sonra yeni tuşa ya da fare düğmesine bas. Vazgeçmek için Esc.'}</p>
      <div class="binds">${Object.entries(groups()).map(([g, list]) => `<section><h2>${g}</h2>${list.map((a) => `<div class="bind"><span id="n-${a}">${ACTIONS[a].name}</span><button data-bind="${a}" aria-labelledby="n-${a}" class="${waiting === a ? 'on' : ''}">${waiting === a ? 'Tuşa bas…' : b.label(a)}</button></div>`).join('')}</section>`).join('')}
      <section><h2>Hassasiyet</h2>${range('ms', 'Fare', 'sensitivity')}${range('ps', 'Gamepad', 'padSpeed')}${check('iy', 'Dikey ters', 'invertY')}${check('rb', 'Titreşim', 'rumble')}</section></div>
      <details ${input.pad.connected ? 'open' : ''}><summary>Gamepad düzeni (${input.pad.connected ? 'bağlı' : 'bağlı değil'})</summary><div class="keys"><kbd>Sol çubuk</kbd><span>Hareket</span><kbd>Sağ çubuk</kbd><span>Kamera, kilitliyken hedef değiştir</span>${Object.entries(PAD).map(([i, a]) => `<kbd>${input.pad.names[i]}</kbd><span>${PAD_NAMES[a] || ACTIONS[a].name}</span>`).join('')}</div></details>
      <button id="back" class="primary big">Tamam</button><button id="defaults" class="big">Varsayılana dön</button></div>`;
    el.querySelectorAll('[data-bind]').forEach((x) => x.addEventListener('click', () => ask(x.dataset.bind)));
    el.querySelectorAll('[data-set]').forEach((x) => x.addEventListener('input', () => { settings[x.dataset.set] = x.type === 'checkbox' ? x.checked : +x.value; onChange(); }));
    el.querySelector('#back').addEventListener('click', onBack);
    el.querySelector('#defaults').addEventListener('click', () => { b.reset(); message = 'Tüm tuşlar varsayılana döndü.'; onChange(); draw('#defaults'); });
    if (focus) el.querySelector(focus)?.focus({ preventScroll: true }); // redrawing must not move the page
  }
  function ask(a) {
    waiting = a; message = `“${ACTIONS[a].name}” için yeni tuşa bas. Vazgeçmek için Esc.`; draw(`[data-bind="${a}"]`);
    input.listen((code) => {
      waiting = null; message = '';
      if (code) { const r = b.set(a, code); message = !r.ok ? r.reason : r.swapped ? `${b.label(a)} artık “${ACTIONS[a].name}”. “${ACTIONS[r.swapped].name}” ise ${b.label(r.swapped)} oldu.` : `“${ACTIONS[a].name}” artık ${b.label(a)}.`; if (r.ok) onChange(); }
      draw(`[data-bind="${a}"]`);
    });
  }
  draw('[data-bind]'); el.scrollTop = 0;
  return { cancel: () => { if (input.capture) input.captured(null); } };
}
