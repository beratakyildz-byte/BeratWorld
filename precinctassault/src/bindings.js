// Remappable controls. Plain data and rules, no DOM, so the rules can be tested.
// Codes are KeyboardEvent.code values (physical keys) or Mouse0..Mouse4.
export const ACTIONS = {
  forward: { group: 'Hareket', name: 'İleri', key: 'KeyW' },
  back: { group: 'Hareket', name: 'Geri', key: 'KeyS' },
  left: { group: 'Hareket', name: 'Sola', key: 'KeyA' },
  right: { group: 'Hareket', name: 'Sağa', key: 'KeyD' },
  boost: { group: 'Hareket', name: 'Hızlanma', key: 'ShiftLeft' },
  jump: { group: 'Hareket', name: 'Zıpla / fren', key: 'Space' },
  transform: { group: 'Hareket', name: 'Dönüşüm', key: 'KeyF' },
  fire1: { group: 'Savaş', name: 'Ana silah', key: 'Mouse0' },
  fire2: { group: 'Savaş', name: 'Güdümlü füze', key: 'Mouse2' },
  melee: { group: 'Savaş', name: 'Yakın dövüş', key: 'KeyV' },
  ability: { group: 'Savaş', name: 'Şok dalgası', key: 'KeyQ' },
  reload: { group: 'Savaş', name: 'Şarjör değiştir', key: 'KeyR' },
  lockOn: { group: 'Savaş', name: 'Hedefe kilitlen', key: 'KeyT' },
  weapon1: { group: 'Silah seçimi', name: 'Otomatik top', key: 'Digit1' },
  weapon2: { group: 'Silah seçimi', name: 'Plazma topu', key: 'Digit2' },
  weapon3: { group: 'Silah seçimi', name: 'Ray topu', key: 'Digit3' },
  weapon4: { group: 'Silah seçimi', name: 'Havan', key: 'Digit4' },
  interact: { group: 'Komuta', name: 'Ele geçir / onar', key: 'KeyE' },
  command: { group: 'Komuta', name: 'Savaş menüsü', key: 'Tab' },
  map: { group: 'Komuta', name: 'Harita', key: 'KeyM' },
  topView: { group: 'Komuta', name: 'Tepeden görünüm', key: 'KeyC' },
};
// Escape always pauses (the browser itself uses it to release the mouse). The rest belong to the browser or the system.
const RESERVED = /^(Escape|F\d+|Control(Left|Right)|Alt(Left|Right)|Meta(Left|Right)|ContextMenu|)$/;
const NAMES = {
  Mouse0: 'Sol tık', Mouse1: 'Orta tık', Mouse2: 'Sağ tık', Mouse3: 'Yan tuş 1', Mouse4: 'Yan tuş 2', Space: 'Space', Tab: 'Tab', Enter: 'Enter', Backspace: 'Backspace', CapsLock: 'Caps Lock',
  ShiftLeft: 'Sol Shift', ShiftRight: 'Sağ Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
};

export class Bindings {
  constructor(saved = {}) {
    this.layout = null; this.map = {};
    if (saved && !saved.v && saved.command === 'KeyM' && saved.map === 'Tab') saved = { ...saved, command: 'Tab', map: 'KeyM' }; // keys saved before the battle menu moved to Tab
    for (const a in ACTIONS) this.map[a] = ACTIONS[a].key;
    // Accept a saved set only if it is complete and free of conflicts.
    const all = Object.keys(ACTIONS).map((a) => (saved && saved[a]) || ACTIONS[a].key);
    if (all.every((c) => typeof c === 'string' && !RESERVED.test(c)) && new Set(all).size === all.length) Object.keys(ACTIONS).forEach((a, i) => { this.map[a] = all[i]; });
    this.index();
  }
  index() { this.byCode = new Map(Object.entries(this.map).map(([a, c]) => [c, a])); }
  action(code) { return this.byCode.get(code); }
  // A key that is already used is swapped, so no action is ever left without a key.
  set(action, code) {
    if (RESERVED.test(code)) return { ok: false, reason: 'Bu tuşu tarayıcı kullanıyor, başka bir tuş seç' };
    const other = this.byCode.get(code), old = this.map[action];
    if (other === action) return { ok: true };
    this.map[action] = code; if (other) this.map[other] = old;
    this.index(); return { ok: true, swapped: other };
  }
  reset() { for (const a in ACTIONS) this.map[a] = ACTIONS[a].key; this.index(); }
  label(action) { return this.map[action] ? this.name(this.map[action]) : ''; }
  /** The text printed on a key. */
  name(c) {
    const l = this.layout && this.layout.get(c); // the letter printed on this keyboard, e.g. Turkish F
    return NAMES[c] || (l && l.trim() ? l.toLocaleUpperCase('tr') : c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '));
  }
}
