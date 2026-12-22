// Liczy krzywą trudności na samych zasadach (bez grafiki): npm run balance
// Gracz „ostrożny” patrzy jeden ruch w przód. Człowiek, który planuje, powinien wypaść lepiej.
import * as R from '../src/rules.js';
import { COLORS, CITIES, LEGS, SLOTS } from '../src/data.js';

function bestMove(s, sloppy) {
  let best = null;
  const free = Object.keys(s.map).filter(k => R.canPlace(s, k));
  for (let i = 0; i < s.hand.length; i++) for (const k of free) {
    const r = R.place(s, i, k, false);
    let v = r.gain;
    if (s.hand[i].k === 'park') {
      const pm = R.fxOf(s).parkMult ?? 1;
      v = r.touched.reduce((a, g) => a + g.cells.reduce((b, c) => b + R.tileLight(s, c), 0), 0) * pm * Math.max(0, s.fuel - 2) * 0.33;
      v += R.neighbours(s, k).filter(n => R.canPlace(s, n)).length * 0.3;
    } else {
      // miejsce na dalszy wzrost
      v += R.neighbours(s, k).filter(n => R.canPlace(s, n)).length * 0.4 + r.merged * 2;
    }
    v *= 1 + (Math.random() - 0.5) * sloppy;
    if (!best || v > best.v) best = { v, i, k };
  }
  return best;
}
function shopping(s) {
  for (let guard = 0; guard < 8; guard++) {
    const can = s.shop.items.map((_, i) => i).filter(i => R.canBuy(s, i));
    const mags = can.filter(i => s.shop.items[i].t === 'magnet');
    const c = mags.length ? mags : s.magnets.length >= SLOTS || s.miles > 7 ? can : [];
    if (c.length) R.buy(s, c[Math.floor(Math.random() * c.length)]);
    else if (s.miles >= s.shop.reroll + 5 && s.magnets.length < SLOTS) R.reroll(s); else break;
  }
}
function run(sloppy, ignoreTarget) {
  const s = R.newRun((Math.random() * 2 ** 32) >>> 0), scores = [];
  while (s.leg < LEGS) {
    R.fly(s, Math.random() < 0.5 ? 0 : 1);
    while (!R.legOver(s)) {
      if (!ignoreTarget && R.stars(s) >= 2) break;
      const m = bestMove(s, sloppy); R.place(s, m.i, m.k);
    }
    scores.push({ city: s.city, score: s.score });
    if (ignoreTarget) s.target = Math.max(1, Math.round(s.score / 1.7));
    if (!R.land(s).ok) return { leg: s.leg, scores };
    R.openShop(s); shopping(s); R.leaveShop(s);
  }
  return { leg: LEGS, scores };
}

const N = +process.argv[2] || 70;
const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)];
const open = Array.from({ length: N }, () => run(0.25, true));
console.log('Wyniki bez progu (10% / 25% / 50% / 75% / 90%):');
for (let l = 0; l < LEGS; l++) {
  const a = open.map(r => r.scores[l].score);
  console.log(`  lot ${l + 1}  próg ${String(R.targetFor(l)).padStart(5)}   ` + [0.1, 0.25, 0.5, 0.75, 0.9].map(p => String(q(a, p)).padStart(6)).join(''));
}
console.log('Miasta: wynik względem mediany swojego lotu');
const med = Array.from({ length: LEGS }, (_, l) => q(open.map(r => r.scores[l].score), 0.5));
for (const c of CITIES) {
  const a = []; open.forEach(r => r.scores.forEach((x, l) => x.city === c.id && a.push(x.score / med[l])));
  if (a.length) console.log(`  ${c.id} ${q(a, 0.5).toFixed(2)}  (${a.length})`);
}
for (const [name, sl] of [['uważny', 0.15], ['nieuważny', 0.9]]) {
  const g = Array.from({ length: N }, () => run(sl, false));
  console.log(`Gracz ${name}: dolatuje do końca ${(100 * g.filter(r => r.leg === LEGS).length / N).toFixed(0)}%, przeżywa loty: ` +
    Array.from({ length: LEGS }, (_, l) => (100 * g.filter(r => r.leg > l).length / N).toFixed(0) + '%').join(' '));
}
