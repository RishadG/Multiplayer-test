// One picture for every power-up in CARDS, drawn on a 64 x 64 grid for a dark background.
const B = '#ffc94a', C = '#e0763a', S = '#e3ecee', G = '#8c9ea5', D = '#2b3a40', R = '#ff4d5e', L = '#74dcff', N = '#3ddc97', V = '#c58bff', W = '#ffffff';
const bul = (x, y, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-5-2c0-7 3-11 5-13 2 2 5 6 5 13z" fill="${C}"/><path d="M-5-2H5v16H-5z" fill="${B}"/><path d="M-2.600 0v10" stroke="#fff1c4" stroke-width="2"/><path d="M-6 11H6v4H-6z" fill="#b57f1c"/></g>`;
const line = (d, c, w = 4, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`, fill = (d, c) => `<path d="${d}" fill="${c}"/>`, dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const turn = (n, inner, a = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${a + i * 360 / n} 32 32)">${inner}</g>`).join('');
const star = (x, y, s, c) => fill(`M${x} ${y - s}l${s * 0.28} ${s * 0.72} ${s * 0.72} ${s * 0.28}-${s * 0.72} ${s * 0.28}-${s * 0.28} ${s * 0.72}-${s * 0.28}-${s * 0.72}-${s * 0.72}-${s * 0.28} ${s * 0.72}-${s * 0.28}z`, c);
const plus = (x, y, s, c) => fill(`M${x - s / 3} ${y - s}h${s * 2 / 3}v${s * 2 / 3}h${s * 2 / 3}v${s * 2 / 3}h-${s * 2 / 3}v${s * 2 / 3}h-${s * 2 / 3}v-${s * 2 / 3}h-${s * 2 / 3}v-${s * 2 / 3}h${s * 2 / 3}z`, c);
const flame = (x, y, s, a = '#ff7a1c', b = B) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M2-28c3 10 18 15 18 32A20 20 0 0 1-20 5c0-9 6-12 7-20 5 3 6 6 7 9 5-6 8-12 8-22z" fill="${a}"/><path d="M1-6c2 6 9 8 9 17a10 10 0 0 1-20 0c0-6 4-7 5-11 2 1 3 3 3 5 2-3 3-7 3-11z" fill="${b}"/></g>`;
const bolt = (x, y, s, c) => fill(`M${x + 4 * s} ${y - 28 * s}L${x - 17 * s} ${y + 5 * s}h${14 * s}l-${6 * s} ${23 * s} ${26 * s}-${33 * s}h-${15 * s}l${9 * s}-${23 * s}z`, c);
const drone = (eye, body) => `${line('M16 20 48 44M48 20 16 44', G, 5)}${[[14, 18], [50, 18], [14, 46], [50, 46]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="5" fill="${L}" opacity=".55"/>${dot(x, y, 3, S)}`).join('')}<rect x="20" y="22" width="24" height="20" rx="8" fill="${body}"/>${dot(32, 32, 6, D)}${dot(32, 32, 3.6, eye)}`;

const ART = {
  twin: bul(21, 33, 0, 1.55) + bul(43, 33, 0, 1.55),
  double: line('M4 48 11 41M16 60 23 53', L, 4) + bul(47, 17, 45, 1.05) + bul(23, 41, 45, 1.05),
  spread: bul(32, 24, 0, 1.15) + bul(13, 31, -30, 1.15) + bul(51, 31, 30, 1.15) + line('M32 46v12M23 50l-5 8M41 50l5 8', G, 4),
  rear: bul(32, 17, 0, 0.95) + bul(32, 47, 180, 0.95) + dot(32, 32, 5, S) + line('M10 32h12M42 32h12', G, 4),
  ricochet: line('M6 14 22 50 38 26', L, 4, 'stroke-dasharray="1 8"') + line('M10 58h26', G, 5) + star(22, 51, 11, B) + bul(47, 19, 38, 1.25),
  pierce: line('M4 32h20', L, 4) + `<rect x="17" y="8" width="8" height="48" rx="3" fill="${G}"/><rect x="33" y="8" width="8" height="48" rx="3" fill="${S}"/>` + fill('M14 26h30v12H14z', D) + bul(39, 32, 90, 1.35),
  rapid: line('M4 20h20M10 32h12M4 44h20', L, 5) + bul(40, 20, 90, 1) + bul(46, 32, 90, 1) + bul(40, 44, 90, 1),
  hollow: turn(8, fill('M32 2l7 20H25z', R)) + dot(32, 32, 17, '#ff8a5c') + bul(32, 32, 0, 1.6) + `<ellipse cx="32" cy="16" rx="4.500" ry="3" fill="${D}"/>`,
  barrel: fill('M4 27h20v13H17l-4 14H5l3-14H4z', '#a5673a') + `<rect x="20" y="25" width="16" height="12" rx="2" fill="${G}"/><rect x="34" y="27" width="26" height="6" rx="2" fill="${S}"/><rect x="55" y="24" width="5" height="12" rx="1.500" fill="${G}"/>` + fill('M26 37h7l-2 9h-6z', G) + `<rect x="20" y="15" width="18" height="7" rx="3.500" fill="${S}"/>` + line('M26 22v3', S, 3),
  fire: flame(32, 35, 1.05) + bul(32, 40, 0, 0.95),
  cryo: turn(6, line('M32 32V6M32 15l-7-6M32 15l7-6', L, 4.500)) + dot(32, 32, 5, W),
  blades: `<circle cx="32" cy="32" r="21" fill="none" stroke="${G}" stroke-width="2.500" stroke-dasharray="4 6"/>` + turn(3, fill('M20 17C27 6 42 5 50 15c-9-3-14-1-18 6z', S) + line('M22 15C28 8 39 6 46 11', L, 2.5)) + dot(32, 32, 7, B),
  lightning: bolt(32, 32, 1.08, B) + star(12, 14, 7, L) + star(53, 50, 7, L),
  field: `<circle cx="32" cy="32" r="26" fill="${V}" opacity=".2"/><circle cx="32" cy="32" r="26" fill="none" stroke="${V}" stroke-width="3.500"/>` + turn(5, line('M32 25l-4-5 7-4-3-6', L, 3.500)) + dot(32, 32, 7, W),
  molotov: flame(33, 13, 0.55) + fill('M27 20h11v11c7 3 9 7 9 13v12a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V44c0-6 2-10 9-13z', '#6fae63') + fill('M18 46h29v10a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5z', '#ff9a2c') + fill('M26 18h13v7H26z', S) + line('M23 45v10', '#d8f5cf', 3),
  drone: drone(L, S),
  vitality: fill('M32 58C2 36 10 8 26 11c3 1 5 3 6 6 1-3 3-5 6-6 16-3 24 25-6 47z', R) + plus(32, 32, 11, W),
  regen: line('M50 18A23 23 0 1 0 55 34', N, 5.500) + fill('M55 6v17H38z', N) + plus(32, 33, 12, W),
  kevlar: fill('M14 8h10c1 6 15 6 16 0h10l3 20-5 4v24c-10 5-22 5-32 0V32l-5-4z', '#5b7f9e') + fill('M20 27h24v11H20zM20 42h24v11H20z', '#8fb6d4') + line('M21 9l2 14M43 9l-2 14', '#2f4a60', 4),
  sprint: line('M3 24h12M3 34h9M3 44h7', L, 4.500) + fill('M19 18h15l5 12 15 6c5 2 7 5 7 10H19z', R) + fill('M17 46h44v6H21a4 4 0 0 1-4-4z', W) + line('M35 26l-6 4M39 32l-6 4', W, 3),
  magnet: `<g transform="rotate(35 32 34)">${line('M17 18v18a15 15 0 0 0 30 0V18', R, 12, 'style="stroke-linecap:butt"')}${line('M17 12v9M47 12v9', W, 12, 'style="stroke-linecap:butt"')}</g>` + star(12, 12, 7, L) + star(55, 50, 6, L),
  blood: fill('M32 4c4 12 20 22 20 37a20 20 0 0 1-40 0C12 26 28 16 32 4z', '#e0263c') + line('M21 41a11 11 0 0 0 8 10', '#ff9aa5', 4) + plus(35, 37, 9, W),
  wind: `<rect x="27" y="3" width="10" height="7" rx="2" fill="${G}"/>` + dot(32, 36, 24, N) + dot(32, 36, 18, W) + line('M32 36V24M32 36l8 5', D, 4.500) + line('M50 14l4 4', G, 5),
  ration: fill('M13 16h38v36c0 9-38 9-38 0z', G) + fill('M13 25h38v19c-6 5-32 5-38 0z', '#c94f38') + `<ellipse cx="32" cy="16" rx="19" ry="7" fill="${S}"/><ellipse cx="32" cy="16" rx="13" ry="4" fill="${G}"/>` + plus(32, 36, 8, W),
  aegis: turn(8, fill('M28 13c0-6 2-9 4-12 5 4 7 8 6 13z', S)) + fill('M32 13c6 4 11 5 17 5 0 17-5 28-17 34-12-6-17-17-17-34 6 0 11-1 17-5z', R) + fill('M32 19v27c8-5 11-12 12-23-5 0-8-1-12-4z', '#ff8a94'),
  storm: bolt(17, 46, 0.52, B) + bolt(33, 48, 0.58, B) + bolt(49, 46, 0.52, B) + fill('M15 34A11 11 0 0 1 15 13C19 1 38-1 43 10c13-3 19 6 16 14-1 6-5 10-10 10z', V) + fill('M15 34A11 11 0 0 1 6 27c14 3 38 3 53-3-1 6-5 10-10 10z', '#8d57d6'),
  pulse: turn(10, fill('M32 0l4 12h-8z', V)) + `<circle cx="32" cy="32" r="19" fill="none" stroke="${V}" stroke-width="4"/><circle cx="32" cy="32" r="11" fill="none" stroke="#ff8ac0" stroke-width="4"/>` + dot(32, 32, 5, W),
  inferno: flame(14, 42, 0.62, '#d92b0b', '#ff8a1c') + flame(50, 42, 0.62, '#d92b0b', '#ff8a1c') + flame(32, 34, 1.12, R, B),
  gunship: line('M22 44v13M42 44v13', G, 5) + drone(R, '#7d8f97') + fill('M19 52h6v9h-6zM39 52h6v9h-6z', B),
};
export const icon = id => `<svg viewBox="0 0 64 64" aria-hidden="true">${(ART[id] || star(32, 32, 26, B)).replace(/\.(\d)00/g, '.$1')}</svg>`;
export const ICON_IDS = Object.keys(ART);
