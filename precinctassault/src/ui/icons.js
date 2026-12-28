// Every small picture of the interface, drawn in a 24 x 24 box. icon('energy') gives the markup.
const RING = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12z', SHIELD = 'M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z';
const TANK = 'M4 14h16a2 2 0 0 1 2 2c0 2.2-1.8 4-4 4H6a4 4 0 0 1-4-4c0-1.100.900-2 2-2zM7 7h7v2h8v2h-8v2H5.500z';
const SHAPES = {
  energy: 'M13 1 4 14h6l-1 9 10-13h-6.500z', alloy: 'M8 6h8l5 12H3zM9.500 9l-2.500 6h3l1.500-6z', cp: 'M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.8z', army: TANK, hp: SHIELD,
  base: 'M3 21V8l4 2.500V6l5-4 5 4v4.500L21 8v13h-6.500v-5h-5v5z', walker: 'M8 2h8v3h3a2 2 0 0 1 2 2v7h-3V9h-1v4h-1v9h-3.500v-7h-1v7H8v-9H7V9H6v5H3V7a2 2 0 0 1 2-2h3z', hover: 'M2 13l4-6h12l4 6v3H2zM5 18h14l-2 3H7z',
  autocannon: 'M4 8.500a2 2 0 0 1 4 0V20H4zM10 5.500a2 2 0 0 1 4 0V20h-4zM16 8.500a2 2 0 0 1 4 0V20h-4z', plasma: 'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 0l1.500 4h-3zM12 24l1.500-4h-3zM0 12l4-1.500v3zM24 12l-4-1.500v3z',
  railgun: 'M1 10h15l7 2-7 2H1zM4 5h5v3.500H4zM4 15.500h5V19H4z', mortar: 'M3 19l6-10 5 3-5.500 10zM17 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8z', missile: 'M12 1c3 3 4 7 4 10.500l4 4V19l-5-1H9l-5 1v-3.500l4-4C8 8 9 4 12 1zM9.500 19.500h5L12 24z',
  ability: `${RING}M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z`, melee: 'M22 2v4L11.500 16.500l-4-4L18 2zM5.500 12l6.500 6.500-2 2-2-2L4.500 22 2 19.500 5.500 16l-2-2z',
  auto: 'M12 4.500a7.500 7.500 0 1 0 7.500 7.500h-3.200A4.300 4.300 0 1 1 12 7.700V11l7-5-7-5z', attack: 'M10.500 0h3v6h-3zM10.500 18h3v6h-3zM0 10.500h6v3H0zM18 10.500h6v3h-6zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z', defend: SHIELD,
  follow: 'M12 2l9 9-3 3-6-6-6 6-3-3zM12 11l9 9-3 3-6-6-6 6-3-3z', retreat: 'M10 3v5h5a6.500 6.500 0 0 1 0 13H5v-4h10a2.500 2.500 0 0 0 0-5h-5v5L1.500 10z',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 6v10l6 3V9z', close: 'M5 2.500l7 7 7-7L21.500 5l-7 7 7 7-2.500 2.500-7-7-7 7L2.500 19l7-7-7-7z', rush: 'M2 4l9 8-9 8zM12 4l10 8-10 8z', repair: 'M21 6.500l-4 4-3.500-3.500 4-4a6 6 0 0 0-7.500 7.500L2 18.500 5.500 22 13.500 14A6 6 0 0 0 21 6.500z',
  home: 'M12 1.500 1 11.500h3.500V22H10v-6.500h4V22h5.500V11.500H23z',
  air: 'M12 1l2 8 9 5.500V17l-9-2-1 5 3 2v1l-4-1-4 1v-1l3-2-1-5-9 2v-2.500L10 9z', all: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
};
/** Markup of one icon. Unknown names give an empty picture. */
export const icon = (name) => `<svg class="ic ic-${name}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SHAPES[name] || ''}"/></svg>`;
/** The price of something as small pictures. Resources that are missing are marked. */
export const cost = (c, have) => ['energy', 'alloy', 'cp'].filter((k) => c[k]).map((k) => `<span class="${have && have[k] < c[k] ? 'lack' : ''}">${icon(k)}${c[k]}</span>`).join('');
