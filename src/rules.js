// Zasady gry: czysty stan i funkcje, zero przeglądarki. Używa ich gra i tools/balance.mjs.
import { COLORS, CITIES, CITY, MAGNETS, MAGNET, UPGRADES, HOME, LEGS, SLOTS, BASE_LIGHT, LANDMARK_LIGHT, BASE_FUEL } from './data.js';

export const TARGETS = [120, 220, 360, 540, 800, 1150, 1650, 2400];
export { BASE_FUEL };
export const STAR = [1, 1.6, 2.5];

// --- losowość zapisana w stanie, więc cofnięcie ruchu niczego nie przelosowuje
export function rnd(s) {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
function shuffle(s, a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// --- heksy
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const key = (q, r) => q + ',' + r;
export const parse = k => k.split(',').map(Number);

export function buildMap(city) {
  const cells = {};
  CITY[city].map.forEach((row, i) => {
    const r = i - 3, q0 = Math.max(-3, -r - 3);
    [...row].forEach((ch, j) => {
      const q = q0 + j;
      const c = { q, r, t: 'land', tile: null };
      if (ch === '~') c.t = 'water';
      if (ch === '^') c.t = 'hill';
      if (ch === '*') c.t = 'mark';
      if (ch === 'o') c.glow = 1;
      if (ch === 'p') c.tile = { k: 'park', b: 0, pre: 1 };
      cells[key(q, r)] = c;
    });
  });
  return cells;
}

const has = (s, id) => s.magnets.some(m => m.id === id);
export const fxOf = s => (s.city ? CITY[s.city].fx : {});
export const handSize = s => 3 + (fxOf(s).hand || 0) + (has(s, 'plecak') ? 1 : 0);

export function neighbours(s, k) {
  const [q, r] = parse(k), out = [];
  for (const [dq, dr] of DIRS) { const n = key(q + dq, r + dr); if (s.map[n]) out.push(n); }
  return out;
}
// sąsiedzi do łączenia grup: w Wenecji i z Gondolą także przez jedno pole wody
function links(s, k) {
  const out = new Set(neighbours(s, k));
  if (fxOf(s).jump || has(s, 'gondola')) {
    const [q, r] = parse(k);
    for (const [dq, dr] of DIRS) {
      const mid = s.map[key(q + dq, r + dr)], far = key(q + 2 * dq, r + 2 * dr);
      if (mid && mid.t === 'water' && s.map[far]) out.add(far);
    }
  }
  return out;
}
const isColor = (s, kind, color) => kind === color || kind === 'dworzec' ||
  (has(s, 'kameleon') && color !== 'dom' && kind !== 'dom' && COLORS.includes(kind));

function inGroup(s, k, color) {
  const c = s.map[k];
  if (c.t === 'mark') return true;
  return !!c.tile && isColor(s, c.tile.k, color);
}

export function groupFrom(s, start, color) {
  const dist = { [start]: 0 }, queue = [start];
  while (queue.length) {
    const k = queue.shift();
    for (const n of links(s, k)) {
      if (n in dist || !inGroup(s, n, color)) continue;
      dist[n] = dist[k] + 1; queue.push(n);
    }
  }
  return dist;
}

export function tileLight(s, k) {
  const c = s.map[k], fx = fxOf(s);
  if (c.t === 'mark') return fx.landmark || LANDMARK_LIGHT;
  const t = c.tile;
  let v = BASE_LIGHT + (t.b || 0) + 2 * (s.levels[t.k] || 0) + (fx.all || 0);
  const near = neighbours(s, k);
  if (fx.coast && near.some(n => s.map[n].t === 'water')) v += fx.coast;
  if (fx.hill && near.some(n => s.map[n].t === 'hill')) v += fx.hill;
  if (fx.dbl === t.k) v *= 2;
  if (fx.dead === t.k) v = 0;
  return v;
}

// Rozbłysk jednej grupy w jednym kolorze po położeniu kafla na polu `at`.
function flash(s, at, color) {
  const fx = fxOf(s), dist = groupFrom(s, at, color), cells = Object.keys(dist).sort((a, b) => dist[a] - dist[b]);
  const steps = [], parks = new Set();
  let light = 0, mult = 1, times = 1, size = 0, landmarks = 0;
  const cellSteps = cells.map(k => {
    const v = tileLight(s, k); light += v;
    if (s.map[k].t === 'mark') landmarks++; else size++;
    for (const n of neighbours(s, k)) if (s.map[n].tile?.k === 'park') parks.add(n);
    return { k, v, d: dist[k] };
  });
  const parkMult = fx.parkMult ?? 1;
  mult += parks.size * parkMult;
  if (fx.landmarkMult) mult += fx.landmarkMult * landmarks;
  const near = neighbours(s, at);
  const others = new Set(near.map(n => s.map[n].tile?.k).filter(k => COLORS.includes(k) && !isColor(s, k, color)));
  const base = {
    color, size, parks: parks.size, landmarks, others: others.size, last: s.last, turn: s.turn,
    water: near.filter(n => s.map[n].t === 'water').length,
    busy: near.filter(n => s.map[n].tile || s.map[n].t === 'mark').length,
    onMap: Object.values(s.map).filter(c => c.tile).length,
    fuelAfter: s.fuel, leg: s.leg, freeSlots: SLOTS - s.magnets.length,
  };
  for (const m of s.magnets) {
    const def = MAGNET[m.id];
    if (!def.on) continue;
    def.on({
      ...base,
      light: v => { light += v; steps.push({ id: m.id, t: 'light', v }); },
      mult: v => { mult += v; steps.push({ id: m.id, t: 'mult', v }); },
      times: v => { times *= v; steps.push({ id: m.id, t: 'times', v }); },
    }, m);
  }
  if (fx.every && s.turn % fx.every === 0) { times *= 2; steps.push({ id: 'city', t: 'times', v: 2 }); }
  if (fx.carnival && s.map[at].glow) { times *= fx.carnival; steps.push({ id: 'city', t: 'times', v: fx.carnival }); }
  if (fx.small && size <= 3) { times *= fx.small; steps.push({ id: 'city', t: 'times', v: fx.small }); }
  return { color, cells: cellSteps, parks: [...parks], light, mult, times, size, steps, total: Math.round(light * mult * times) };
}

export const canPlace = (s, k) => !!s.map[k] && s.map[k].t === 'land' && !s.map[k].tile;

// Liczy skutek położenia kafla. Zmienia stan tylko gdy commit = true.
export function place(s, handIndex, k, commit = true) {
  const tile = s.hand[handIndex];
  if (!tile || !canPlace(s, k)) return null;
  const cell = s.map[k], prev = { last: s.last };
  // ile osobnych grup tego koloru łączymy
  let merged = 0;
  for (const c of tile.k === 'dworzec' ? COLORS : COLORS.includes(tile.k) ? [tile.k] : []) {
    const seen = new Set(); let m = 0;
    for (const n of links(s, k)) {
      const o = s.map[n]; if (seen.has(n) || !(o.t === 'mark' || (o.tile && isColor(s, o.tile.k, c)))) continue;
      const g = Object.keys(groupFrom(s, n, c)); g.forEach(x => seen.add(x));
      if (g.some(x => s.map[x].tile)) m++; // sam zabytek to jeszcze nie grupa
    }
    merged = Math.max(merged, m);
  }
  cell.tile = tile; s.turn++; s.fuel--;
  const flashes = [];
  if (COLORS.includes(tile.k)) flashes.push(flash(s, k, tile.k));
  if (tile.k === 'dworzec') {
    for (const c of COLORS) {
      if (c === 'neon' && has(s, 'kameleon') && flashes.some(f => f.color === 'biuro')) continue; // to ta sama grupa
      const f = flash(s, k, c);
      if (f.cells.some(x => s.map[x.k].tile?.k === c)) flashes.push(f);
    }
    if (!flashes.length) flashes.push(flash(s, k, 'dom'));
  }
  // park: pokazujemy, którym grupom podnosi mnożnik
  const touched = [];
  if (tile.k === 'park') {
    const seen = new Set();
    for (const n of neighbours(s, k)) {
      const t = s.map[n].tile;
      if (!t || !COLORS.includes(t.k) || seen.has(n)) continue;
      const g = Object.keys(groupFrom(s, n, t.k)); g.forEach(x => seen.add(x));
      touched.push({ color: t.k, cells: g });
    }
  }
  const gain = flashes.reduce((a, f) => a + f.total, 0);
  const res = { k, tile, flashes, touched, gain, merged };
  if (!commit) { cell.tile = null; s.turn--; s.fuel++; s.last = prev.last; return res; }

  s.score += gain;
  s.best = Math.max(s.best || 0, gain);
  if (COLORS.includes(tile.k)) s.last = tile.k;
  res.grown = [];
  for (const m of s.magnets) {
    if (m.id === 'muszla' && merged >= 2) { m.n = (m.n || 0) + 1; res.grown.push(m.id); }
    if (m.id === 'lampion' && tile.k === 'park') { m.n = (m.n || 0) + 3; res.grown.push(m.id); }
  }
  s.hand.splice(handIndex, 1);
  refill(s);
  return res;
}

function refill(s) {
  const n = Math.min(handSize(s), s.fuel);
  while (s.hand.length < n) {
    if (!s.draw.length) s.draw = shuffle(s, s.bag.map(t => ({ ...t })));
    s.hand.push(s.draw.pop());
  }
}

export function swapHand(s) {
  if (s.swaps <= 0 || !s.hand.length) return false;
  s.swaps--;
  const old = s.hand; s.hand = [];
  refill(s);
  s.draw.unshift(...old);
  return true;
}

export const stars = s => STAR.filter(x => s.score >= Math.round(s.target * x)).length;
export const legOver = s => s.fuel <= 0 || !Object.keys(s.map).some(k => canPlace(s, k));

// --- przebieg wyprawy
export function newRun(seed, daily = null) {
  const s = { v: 1, seed, rng: seed | 0, daily, phase: 'route', leg: 0, miles: 4, magnets: [], levels: { dom: 0, biuro: 0, neon: 0 },
    bag: [], city: null, from: HOME.code, visited: [], total: 0, best: 0, log: [] };
  for (const k of [...COLORS, 'park']) for (let i = 0; i < 6; i++) s.bag.push({ k, b: 0 });
  makeOffers(s);
  return s;
}

export function targetFor(leg) {
  if (leg < TARGETS.length) return TARGETS[leg];
  return Math.round(TARGETS.at(-1) * Math.pow(1.75, leg - TARGETS.length + 1) / 50) * 50;
}

export function makeOffers(s) {
  const tier = s.leg < 2 ? 0 : s.leg < 4 ? 1 : s.leg < 6 ? 2 : 3;
  const free = CITIES.filter(c => !s.visited.includes(c.id));
  const base = free.length >= 2 ? free : CITIES.filter(c => c.id !== s.from);
  let pool = base.filter(c => c.tier === tier);
  if (pool.length < 2) pool = pool.concat(shuffle(s, base.filter(c => c.tier !== tier)).slice(0, 2 - pool.length));
  s.offers = shuffle(s, pool.slice()).slice(0, 2).map(c => ({ city: c.id, target: Math.round(targetFor(s.leg) * c.k / 5) * 5 }));
  s.phase = 'route';
}

export function fly(s, i) {
  const o = s.offers[i];
  s.city = o.city; s.target = o.target; s.map = buildMap(o.city);
  s.fuel = BASE_FUEL + (fxOf(s).fuel || 0) + (has(s, 'brelok') ? 2 : 0);
  s.fuelMax = s.fuel;
  s.swaps = 2 + (has(s, 'bilet') ? 2 : 0);
  s.score = 0; s.turn = 0; s.last = null; s.best = 0;
  s.draw = shuffle(s, s.bag.map(t => ({ ...t }))); s.hand = [];
  refill(s);
  s.phase = 'play';
}

export function land(s) {
  if (s.phase !== 'play') return null;
  const st = stars(s);
  if (!st) { s.phase = 'over'; return { ok: false }; }
  const parts = [{ t: 'Za lot', v: 3 }];
  if (st > 1) parts.push({ t: st === 3 ? 'Trzy gwiazdki' : 'Dwie gwiazdki', v: (st - 1) * 2 });
  if (s.fuel > 0) parts.push({ t: 'Niewykorzystane kafle', v: Math.min(s.fuel, 6) });
  if (has(s, 'swinka')) { const v = Math.min(5, Math.floor(s.miles / 3)); if (v) parts.push({ t: 'Świnka skarbonka', v }); }
  const earned = parts.reduce((a, p) => a + p.v, 0);
  s.miles += earned; s.total += s.score;
  s.log.push({ city: s.city, score: s.score, stars: st });
  s.visited.push(s.city); s.from = s.city; s.leg++;
  s.phase = 'landed';
  return { ok: true, stars: st, parts, earned };
}

// --- duty free
export function openShop(s) {
  s.shop = { reroll: 1, items: [] }; stock(s); s.phase = 'shop';
}
function stock(s) {
  const items = [], pool = MAGNETS.filter(m => !has(s, m.id));
  for (let i = 0; i < 3 && pool.length; i++) {
    const x = rnd(s), rare = x < 0.56 ? 0 : x < 0.87 ? 1 : 2;
    let p = pool.filter(m => m.rare === rare); if (!p.length) p = pool;
    const m = pick(s, p); pool.splice(pool.indexOf(m), 1);
    items.push({ t: 'magnet', id: m.id, cost: m.cost });
  }
  const kinds = shuffle(s, ['zarowki', 'zarowki', 'parki', 'wyburz', 'dworzec', 'jasny']);
  const seen = new Set();
  for (const u of kinds) {
    if (items.length >= 5) break;
    if (seen.has(u)) continue; seen.add(u);
    const c = pick(s, COLORS);
    if (u === 'wyburz' && s.bag.filter(t => t.k === c && !t.b).length < 3) continue;
    items.push({ t: 'up', id: u, c, cost: UPGRADES[u].cost });
  }
  s.shop.items = items;
}
export function reroll(s) {
  if (s.miles < s.shop.reroll) return false;
  s.miles -= s.shop.reroll; s.shop.reroll++; stock(s); return true;
}
export function canBuy(s, i) {
  const it = s.shop.items[i];
  return !!it && !it.sold && s.miles >= it.cost && (it.t !== 'magnet' || s.magnets.length < SLOTS);
}
export function buy(s, i) {
  if (!canBuy(s, i)) return false;
  const it = s.shop.items[i];
  s.miles -= it.cost; it.sold = true;
  if (it.t === 'magnet') { s.magnets.push({ id: it.id, n: 0 }); return true; }
  if (it.id === 'zarowki') s.levels[it.c]++;
  if (it.id === 'parki') s.bag.push({ k: 'park', b: 0 }, { k: 'park', b: 0 });
  if (it.id === 'dworzec') s.bag.push({ k: 'dworzec', b: 0 });
  if (it.id === 'jasny') s.bag.push({ k: it.c, b: 10 });
  if (it.id === 'wyburz') for (let n = 0; n < 3; n++) { const j = s.bag.findIndex(t => t.k === it.c && !t.b); if (j >= 0) s.bag.splice(j, 1); }
  return true;
}
export const sellPrice = id => Math.max(1, Math.floor(MAGNET[id].cost / 2));
export function sell(s, i) {
  const m = s.magnets.splice(i, 1)[0];
  if (m) s.miles += sellPrice(m.id);
}
export function leaveShop(s) {
  if (s.leg === LEGS && !s.won) { s.won = true; s.phase = 'win'; return; }
  makeOffers(s);
}
export const dailySeed = d => { let h = 2166136261; for (const c of d) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
