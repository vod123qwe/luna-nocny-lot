// Rysunki interfejsu: ikony, pieczątki, mapki na karcie pokładowej, towary z duty free.
import { KIND, CITY } from './data.js';
import { MAGNET_ART } from './magnets-art.js';

const ic = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
export const ICON = {
  sound: ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
  mute: ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>'),
  menu: ic('<path d="M5 8h14M5 16h14"/>'),
  close: ic('<path d="m6 6 12 12M18 6 6 18"/>'),
  swap: ic('<path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/>'),
  undo: ic('<path d="M8 5 4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-4"/>'),
  land: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M5 12.2 3.6 6.4l2 .5 2.3 3.6 5.6 1.5-1.9-8.2 2.6.7 5.3 9.2 6 1.6c1.5.4 2.4 1.5 2.1 2.6-.3 1.1-1.600 1.600-3.100 1.200z"/><path d="M4 26h24" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
  plane: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M29 16c0 1.300-1.500 2.200-3.400 2.200h-6L13 28h-2.900l3.200-9.800H7.600L5 21.400H2.900L4.500 16 2.900 10.600H5l2.600 3.200h5.700L10.100 4H13l6.600 9.800h6c1.900 0 3.400.9 3.400 2.200z"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.600 2.900 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/></svg>',
};

export const magnetSVG = (id, cls = '') => `<svg class="mag ${cls}" viewBox="0 0 96 96" aria-hidden="true">${MAGNET_ART[id]}</svg>`;

// heks z ikoną dzielnicy: kształt mówi to samo co kolor
const GLYPH = {
  dom: '<path d="M30 52V42l10-8 10 8v10zM50 52V38l8-6 8 6v14z"/>',
  biuro: '<path d="M32 60V38h10v22zM44 60V28h9v32zM55 60V42h9v18z"/>',
  neon: '<path d="M48 26 53 41l15 .2-12 9.200 4.400 14.800L48 56.300l-12.400 8.900L40 50.400 28 41.200 43 41z"/>',
  park: '<path d="M48 26c8.500 0 15 6.300 15 14.200S57 54 51 54.600V64h-6v-9.400C39 54 33 48.100 33 40.200S39.500 26 48 26z"/>',
  dworzec: '<path d="M30 60V48c0-10 8-18 18-18s18 8 18 18v12h-8V48a10 10 0 0 0-20 0v12zM44 50h8v10h-8z"/>',
};
export const hexSVG = (k, badge = '') => `<svg class="mag" viewBox="0 0 96 96" aria-hidden="true"><path d="M48 11 82 30.500v36L48 86 14 66.500v-36z" fill="#04080f" opacity=".45"/><path d="M48 6 82 25.500v37L48 82 14 62.500v-37z" fill="${KIND[k].hex}"/><path d="M48 6 82 25.500 48 45 14 25.500z" fill="#fff" opacity=".20"/><path d="M48 82V45l34-19.500v37z" fill="#04080f" opacity=".16"/><g fill="#0b1422">${GLYPH[k]}</g>${badge}</svg>`;
export const upgradeSVG = (id, c) => {
  const col = c ? KIND[c].hex : '';
  if (id === 'dworzec') return hexSVG('dworzec');
  if (id === 'jasny') return hexSVG(c, '<g fill="#fff"><path d="m78 4 3.400 9.600L91 17l-9.600 3.400L78 30l-3.400-9.600L65 17l9.600-3.400z"/><path d="m16 62 2.300 6.700L25 71l-6.700 2.300L16 80l-2.300-6.700L7 71l6.700-2.300z"/></g>');
  if (id === 'zarowki') return `<svg class="mag" viewBox="0 0 96 96" aria-hidden="true"><path d="M48 8c17 0 29 12.500 29 28.500 0 11-6 17.500-10.500 24C64 64 63 67 63 70H33c0-3-1-6-3.500-9.500C25 54 19 47.500 19 36.500 19 20.500 31 8 48 8z" fill="${col}"/><path d="M48 8c17 0 29 12.500 29 28.500 0 11-6 17.500-10.500 24C64 64 63 67 63 70H51c14-10 18-46-3-62z" fill="#04080f" opacity=".14"/><path d="M30 34c1-8 6-13 12-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/><path d="M39 70V50l9-7 9 7v20" fill="none" stroke="#0b1422" stroke-width="3.400" stroke-linejoin="round" opacity=".55"/><path d="M34 73h28v5H34zM36 80h24v5H36zM41 87h14l-3 4h-8z" fill="#aab6c8"/><path d="M50 73h12v5H50zM50 80h10v5H50z" fill="#7d8aa0"/></svg>`;
  if (id === 'parki') return '<svg class="mag" viewBox="0 0 96 96" aria-hidden="true"><path d="M46 58c0-14 1-22 4-30" fill="none" stroke="#3d7d47" stroke-width="5" stroke-linecap="round"/><path d="M49 34c-2-15-14-21-31-19 1 15 12 24 31 19z" fill="#5fae5a"/><path d="M49 34c-6-8-14-13-24-15" stroke="#3d7d47" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M48 46c0-13 10-21 29-20 1 14-10 24-29 20z" fill="#7cc86f"/><path d="M48 46c6-7 13-11 22-14" stroke="#3d7d47" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M22 56h50l-5 32H27z" fill="#cf7a4a"/><path d="M52 56h20l-5 32H50z" fill="#a85a35"/><path d="M18 52h58v10H18z" fill="#e39363"/><path d="M52 52h24v10H52z" fill="#bd6b40"/></svg>';
  return `<svg class="mag" viewBox="0 0 96 96" aria-hidden="true"><path d="M8 88h80v-6H8z" fill="#8a5535"/><path d="M50 82V46l8-6 8 6v36z" fill="${col}"/><path d="m50 58 7 5-4 6 8 6v7H50z" fill="#04080f" opacity=".35"/><path d="M18 82V14h8v68z" fill="#f0b13e"/><path d="M12 12h60v7H12z" fill="#f0b13e"/><path d="M22 14 12 24v-5z" fill="#c98522"/><path d="M58 19 44 40" stroke="#aab6c8" stroke-width="3"/><circle cx="41" cy="46" r="11" fill="#5c6a80"/><path d="M34 41a9 9 0 0 1 8-4" stroke="#aab6c8" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
};

// mapka miasta drukowana na karcie pokładowej
export function mapSVG(id, ink = '#1b2a41') {
  let o = ''; const S = 9;
  CITY[id].map.forEach((row, i) => { const r = i - 3, q0 = Math.max(-3, -r - 3); [...row].forEach((ch, j) => {
    const q = q0 + j, x = 1.732 * (q + r / 2) * S, y = 1.5 * r * S, hex = k => [0, 1, 2, 3, 4, 5].map(n => { const a = Math.PI / 6 + n * Math.PI / 3; return `${(x + Math.cos(a) * S * k).toFixed(1)},${(y + Math.sin(a) * S * k).toFixed(1)}`; }).join(' ');
    if (ch === '~') o += `<path d="M${(x - 4.500).toFixed(1)} ${y.toFixed(1)}q2.200-2.400 4.500 0t4.500 0" fill="none" stroke="${ink}" stroke-width="1.100" opacity=".45"/>`;
    else if (ch === '^') o += `<path d="M${(x - 6).toFixed(1)} ${(y + 4).toFixed(1)}l6-9 6 9z" fill="${ink}" opacity=".45"/>`;
    else if (ch === '*') o += `<polygon points="${hex(0.92)}" fill="${ink}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.600" fill="#ffb454"/>`;
    else o += `<polygon points="${hex(0.86)}" fill="${ch === 'p' ? '#4b9a5c' : ch === 'o' ? '#d9a21b' : 'none'}" stroke="${ink}" stroke-width="1.200"/>`;
  }); });
  return `<svg viewBox="-60 -54 120 108" class="mapka" aria-hidden="true">${o}</svg>`;
}

// pieczątka w paszporcie, cztery kształty na zmianę
const INK = ['#b23a48', '#2b5a8c', '#3b7a57', '#7a4a8c'];
export function stampSVG(id, stars, { date = '', empty = false } = {}) {
  const c = CITY[id], i = [...Object.keys(CITY)].indexOf(id), col = empty ? '#8d8068' : INK[(i * 3 + 1) % 4], sh = i % 4, uid = 'st' + id + Math.floor(performance.now() * 10 % 1e6);
  const frame = [
    '<circle cx="100" cy="100" r="88" stroke-width="5"/><circle cx="100" cy="100" r="78" stroke-width="1.600"/>',
    '<rect x="10" y="32" width="180" height="136" rx="16" stroke-width="5"/><rect x="19" y="41" width="162" height="118" rx="9" stroke-width="1.600"/>',
    '<path d="M100 10 178 55v90l-78 45-78-45V55z" stroke-width="5" stroke-linejoin="round"/><path d="M100 22 167.500 61v78L100 178l-67.500-39V61z" stroke-width="1.600"/>',
    '<ellipse cx="100" cy="100" rx="93" ry="70" stroke-width="5"/><ellipse cx="100" cy="100" rx="84" ry="61" stroke-width="1.600"/>'][sh];
  const size = c.name.length > 11 ? 23 : c.name.length > 8 ? 29 : 36;
  const st = [0, 1, 2].map(n => `<path transform="translate(${70 + n * 24} 124) scale(.52)" d="m12 2.600 2.900 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z" fill="${n < stars ? col : 'none'}" stroke="${col}" stroke-width="2.400"/>`).join('');
  return `<svg viewBox="0 0 200 200" class="stamp${empty ? ' empty' : ''}" role="img" aria-label="${c.name}${empty ? ', jeszcze bez pieczątki' : `, gwiazdki: ${stars} z 3`}">
    ${empty ? '' : `<defs><filter id="${uid}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${i}"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.500 2.500"/><feComposite in="SourceGraphic" operator="in" result="a"/><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${i + 9}"/><feDisplacementMap in="a" scale="3"/></filter></defs>`}
    <g ${empty ? '' : `filter="url(#${uid})"`}><g fill="none" stroke="${col}" ${empty ? 'stroke-dasharray="5 6"' : ''}>${frame}</g>
    <text x="100" y="72" text-anchor="middle" font-family="B612 Mono" font-size="15" fill="${col}">${c.id}</text>
    <text x="100" y="${88 + size * 0.36}" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="${size}" fill="${col}">${c.name}</text>
    ${empty ? '' : st + `<text x="100" y="152" text-anchor="middle" font-family="B612 Mono" font-size="10.500" fill="${col}">${date}</text>`}</g></svg>`;
}
export const barcode = seed => { let x = 0, o = '', s = seed || 7; while (x < 150) { s = (s * 1103515245 + 12345) & 0x7fffffff; const w = 1 + (s >> 8) % 4; if ((s >> 4) % 5 > 1) o += `<rect x="0" y="${x}" width="40" height="${w}"/>`; x += w + 1 + (s >> 12) % 2; } return `<svg viewBox="0 0 40 150" preserveAspectRatio="none" class="barcode" fill="#1b2a41" aria-hidden="true">${o}</svg>`; };
