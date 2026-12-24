// FarhanOS icons: one hand-drawn set on a 48-unit grid, thick ink outline, a slab of shadow down the right side.
const O = '#191c21', P = '#f2ead8', D = '#d3c6a8', R = '#b4232c', RD = '#7f1620', B = '#4f7d92', BD = '#335665', Y = '#d9a441', G = '#5b8a64', M = '#8b8577';
const s = (body: string) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g stroke="${O}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const f = (d: string, c: string, x = '') => `<path d="${d}" fill="${c}" ${x}/>`, l = (d: string, c = O, w = 2.2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
export const ICONS: Record<string, string> = {
  start: s(f('M8 12h28v22H8z', P) + f('M36 12l5 4v22H13l-5-4h28z', D) + f('M12 16h20v14H12z', O) + l('M16 26l4-4-4-4', Y, 2.6) + l('M23 27h5', P, 2.6)),
  resume: s(f('M10 5h20l8 8v30H10z', P) + f('M30 5v8h8z', D) + f('M15 14h9v10h-9z', R) + l('M15 30h18M15 35h18M28 20h5M28 25h5')),
  projects: s(f('M5 12h15l4 5h19v24H5z', RD) + f('M10 20h33l-4 21H5z', R) + l('M17 28l-4 4 4 4M27 28l4 4-4 4', P, 2.6)),
  writeups: s(f('M8 8h9v32H8z', B) + f('M17 11h8v29h-8z', P) + f('M25.5 10.5l8.5-2.3 8 30-8.5 2.3z', R) + l('M11 14h3M20 17h2M30 15l3-.8') + l('M5 41h38')),
  certs: s(f('M6 8h36v25H6z', P) + l('M13 15h22M13 21h14') + f('M30 30l-3 13 6-4 6 4-3-13z', RD) + `<circle cx="33" cy="27" r="6.5" fill="${R}"/>` + l('M30.5 27l2 2 3.5-4', P, 2)),
  contact: s(f('M5 12h38v26H5z', P) + f('M5 38l14-14M43 38L29 24', D) + f('M5 12l19 16 19-16z', D) + `<circle cx="37" cy="13" r="6" fill="${R}"/>`),
  terminal: s(f('M5 9h38v31H5z', O) + `<path d="M5 9h38v7H5z" fill="${M}"/>` + l('M12 23l6 5-6 5', G, 3) + l('M23 34h10', P, 3)),
  method: s(f('M6 7h36v34H6z', '#b98a5a') + f('M10 12h11v8H10z', P) + f('M27 15h11v8H27z', P) + f('M17 28h12v8H17z', P) + l('M16 14L33 17 23 30', R, 2)),
  flaw: s(f('M7 6h25v34H7z', P) + l('M12 13h13M12 19h9M12 25h11') + `<circle cx="30" cy="27" r="9" fill="${B}" fill-opacity=".75"/>` + l('M37 34l6 7', O, 4) + l('M27 27h6', R, 2.6)),
  honey: s(f('M14 14h20l5 8v14l-6 6H15l-6-6V22z', Y) + f('M12 8h24v7H12z', P) + l('M15 27c4 4 7-3 10 0s5 3 8 0', O) + `<circle cx="24" cy="34" r="2.2" fill="${O}"/>`),
  worm: s(`<path d="M8 34c0-8 9-8 9-14s-4-8 2-11 13 1 11 9-6 7-4 13 12 6 14-2" fill="none" stroke="${O}" stroke-width="9.5"/><path d="M8 34c0-8 9-8 9-14s-4-8 2-11 13 1 11 9-6 7-4 13 12 6 14-2" fill="none" stroke="${G}" stroke-width="5.5"/><circle cx="40" cy="27" r="1.6" fill="${O}"/>`),
  lock: s(l('M15 22v-6a9 9 0 0 1 18 0v6', O, 6.5) + l('M15 22v-6a9 9 0 0 1 18 0v6', M, 2.4) + f('M9 21h30v21H9z', Y) + `<circle cx="24" cy="30" r="3.5" fill="${O}"/>` + l('M24 32v5', O, 3)),
  tape: s(f('M5 11h38v27H5z', O) + f('M9 15h30v13H9z', P) + `<circle cx="17" cy="22" r="4" fill="${R}"/><circle cx="31" cy="22" r="4" fill="${R}"/>` + f('M14 38l3-6h14l3 6z', M)),
  notes: s(f('M9 6h30v29l-8 8H9z', Y) + f('M31 43v-8h8z', '#a87b26') + l('M15 15h18M15 22h18M15 29h9')),
  found: s(`<circle cx="21" cy="21" r="14" fill="${P}"/>` + l('M21 11v5M21 26v5M11 21h5M26 21h5', R, 2.6) + l('M31.5 31.5L42 42', O, 5)),
  settings: s(l('M9 14h30M9 24h30M9 34h30', O, 4) + `<circle cx="17" cy="14" r="5" fill="${R}"/><circle cx="31" cy="24" r="5" fill="${B}"/><circle cx="21" cy="34" r="5" fill="${Y}"/>`),
  trash: s(f('M11 15h26l-3 28H14z', P) + f('M8 10h32v6H8z', D) + l('M18 10V6h12v4M19 22l1 14M24 22v14M29 22l-1 14')),
  ai: s(f('M9 6h22v36H9z', '#343941') + f('M31 6l8 5v31h-8z', O) + `<circle cx="20" cy="20" r="6.5" fill="${RD}"/>` + l('M20 14v12M14 20h12', P, 1.6) + l('M14 34h12', Y, 3)),
  file: s(f('M11 5h18l8 8v30H11z', P) + f('M29 5v8h8z', D) + l('M17 22h14M17 28h14M17 34h9')),
  folder: s(f('M5 12h15l4 5h19v24H5z', Y) + f('M5 21h38v20H5z', '#e8bd62')),
  room: s(f('M6 20L24 6l18 14v22H6z', P) + f('M19 27h10v15H19z', R) + `<circle cx="26.5" cy="35" r="1" fill="${P}"/>`),
  lab: s(f('M18 6h12v12l10 20a3 3 0 0 1-3 4H11a3 3 0 0 1-3-4l10-20z', P) + f('M13 29h22l5 10a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z', G) + l('M15 6h18')),
};
export const mark = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></g><rect x="9" y="9" width="6" height="6" fill="#e0454c"/></svg>`;
export const icon = (k: string) => ICONS[k] ?? ICONS.file;
