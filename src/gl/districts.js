// Budowanie dzielnic: co stoi na kaflu danego rodzaju. Jednostka = promień heksa.
import { Geo, T, rgb, rng } from './geo.js';

const AP = 0.866;
const hexd = (x, z) => { x = Math.abs(x); z = Math.abs(z); return Math.max(x, x * 0.5 + z * AP); };
const AMBER = rgb('#ffb04a'), COOL = rgb('#cfe9ff'), PINK = rgb('#ff4f86'), CYAN = rgb('#46d8ff'), GOLD = rgb('#ffcf87'), RED = rgb('#ff2a1c'), GREEN = rgb('#b6ffb0');
const ROOFS = ['#3a2a26', '#43302a', '#2d2a30', '#38302c'].map(rgb);

function ringRoad(g, R, color, cars = 6) {
  for (let s = 0; s < 6; s++) for (let i = 0; i < 4; i++) {
    const a = Math.PI / 6 + s * Math.PI / 3, b = a + Math.PI / 3, t = (i + 0.5) / 4, r = 0.915;
    g.lamp((Math.cos(a) * (1 - t) + Math.cos(b) * t) * r, 0.045, (Math.sin(a) * (1 - t) + Math.sin(b) * t) * r, color, 0.05);
  }
  for (let i = 0; i < cars; i++) g.car(R(), i % 2 ? 1 : -1, 0.014 + R() * 0.012);
}

function house(g, x, z, rot, R, delay) {
  const w = 0.095 + R() * 0.035, d = 0.075 + R() * 0.02, h = 0.05 + R() * 0.03;
  const warm = R() < 0.85 ? AMBER : rgb('#ffe1b0');
  g.box(x, z, w, d, h, { rot, tint: warm, delay, seed: R() * 90, win: 0.045, floor: 0.045 });
  g.gable(x, z, w, d, h, 0.035 + R() * 0.02, { rot, tint: ROOFS[Math.floor(R() * 4)], delay });
}

const BUILD = {
  dom(g, R, v) {
    if (v % 2 === 0) {
      // osiedle domków wzdłuż dwóch łuków
      for (const [r, n] of [[0.165, 5], [0.41, 13], [0.68, 21]]) for (let i = 0; i < n; i++) {
        const a = (i + (R() - 0.5) * 0.25) / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (hexd(x, z) > 0.735 || (Math.abs(Math.sin(a)) < 0.12 && r > 0.2) || R() < 0.08) continue;
        house(g, x, z, -a + Math.PI / 2, R, r * 0.9);
      }
      for (const [r, n] of [[0.285, 7], [0.55, 13]]) for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + 0.2; g.lamp(Math.cos(a) * r, 0.05, Math.sin(a) * r, AMBER, 0.05);
      }
    } else {
      // kamienice z podwórkami: sześć kwartałów wokół placu
      for (let s = 0; s < 6; s++) {
        const a = s * Math.PI / 3, tan = a + Math.PI / 2;
        for (const [r, len, w] of [[0.655, 0.6, 0.095], [0.3, 0.2, 0.085]]) {
          const n = Math.max(1, Math.round(len / 0.15));
          for (let i = 0; i < n; i++) {
            const o = ((i + 0.5) / n - 0.5) * len, h = 0.13 + R() * 0.075;
            const x = Math.cos(a) * r + Math.cos(tan) * o, z = Math.sin(a) * r + Math.sin(tan) * o;
            g.box(x, z, w, len / n - 0.006, h, { rot: -a, tint: AMBER, delay: r * 0.8, seed: R() * 90 });
            g.gable(x, z, len / n - 0.006, w, h, 0.03, { rot: -a + Math.PI / 2, tint: ROOFS[Math.floor(R() * 4)], delay: r * 0.8, over: 0.003 });
          }
        }
        for (const sd of [-1, 1]) {
          const r = 0.475, off = sd * 0.2, h = 0.12 + R() * 0.06;
          const x = Math.cos(a) * r + Math.cos(tan) * off, z = Math.sin(a) * r + Math.sin(tan) * off, rot = -a - sd * 0.52;
          g.box(x, z, 0.24, 0.08, h, { rot, tint: AMBER, delay: 0.4, seed: R() * 90 });
          g.gable(x, z, 0.24, 0.08, h, 0.03, { rot, tint: ROOFS[Math.floor(R() * 4)], delay: 0.4, over: 0.003 });
        }
        const b = a + Math.PI / 6;
        for (const r of [0.2, 0.42, 0.62]) g.lamp(Math.cos(b) * r, 0.05, Math.sin(b) * r, AMBER, 0.05);
      }
      g.lathe(0, 0, [[0.05, 0], [0.045, 0.02], [0.012, 0.03], [0.008, 0.16], [0, 0.17]], { seg: 8, tint: GOLD });
    }
    ringRoad(g, R, AMBER);
  },

  biuro(g, R) {
    const s = 0.3;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const x = i * s, z = j * s;
      if (hexd(x, z) > 0.62) continue;
      const near = 1 - Math.hypot(x, z) / 0.75;
      let h = 0.2 + near * 0.5 * (0.45 + R() * 0.9) + R() * 0.14, w = 0.15 + R() * 0.07, d = 0.15 + R() * 0.07;
      const tint = R() < 0.72 ? COOL : R() < 0.6 ? rgb('#a9d6ff') : rgb('#fff0d2'), delay = (1 - near) * 0.7, seed = R() * 90;
      const px = x + (R() - 0.5) * 0.03, pz = z + (R() - 0.5) * 0.03;
      if (R() < 0.45 && h > 0.35) {
        // wieża ze schodkowym zwężeniem
        g.box(px, pz, w * 1.15, d * 1.15, h * 0.45, { tint, delay, seed, win: 0.06, floor: 0.055 });
        g.box(px, pz, w * 0.86, d * 0.86, h * 0.4, { y: h * 0.45, tint, delay, seed: seed + 3, win: 0.055, floor: 0.055 });
        g.box(px, pz, w * 0.5, d * 0.5, h * 0.2, { y: h * 0.85, tint, delay, seed: seed + 5 }); h *= 1.05;
      } else if (R() < 0.25) g.box(px, pz, w, d, h, { tint, delay, seed, taper: 0.62, win: 0.06, floor: 0.055 });
      else { g.box(px, pz, w, d, h, { tint, delay, seed, win: 0.06, floor: 0.055 }); g.box(px + w * 0.15, pz, w * 0.4, d * 0.4, 0.025, { y: h, type: T.ROOF, delay }); }
      if (h > 0.5) { g.bar([px, h, pz], [px, h + 0.13, pz], 0.004, { type: T.ROOF, delay }); g.lamp(px, h + 0.14, pz, RED, 0.06, 0.6 + R()); }
    }
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = (i + 0.5) * s, z = (j + 0.5) * s; if (hexd(x, z) < 0.74) g.lamp(x, 0.05, z, COOL, 0.045); }
    ringRoad(g, R, rgb('#ffd9a0'), 9);
  },

  neon(g, R, v) {
    for (let i = 0; i < 13; i++) {
      const a = i / 13 * Math.PI * 2 + R() * 0.2, r = i % 2 ? 0.6 : 0.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (hexd(x, z) > 0.72) continue;
      const w = 0.13 + R() * 0.06, d = 0.12 + R() * 0.05, h = 0.14 + R() * 0.26, rot = -a, delay = r * 0.8;
      const tube = R() < 0.68 ? PINK : R() < 0.55 ? CYAN : rgb('#ff9a3d');
      g.box(x, z, w, d, h, { rot, tint: rgb('#ff9db8'), delay, seed: R() * 90, roofTint: [0.5, 0.2, 0.3] });
      g.at(...(() => { const p = g.tf(x, 0, z); return [p[0], p[2]]; })(), g.or + rot, () => {
        const A = w / 2, B = d / 2, c = [[-A, h, B], [A, h, B], [A, h, -B], [-A, h, -B]];
        for (let k = 0; k < 4; k++) g.bar(c[k], c[(k + 1) % 4], 0.0055, { tint: tube, delay, seed: R() * 9 });
        if (R() < 0.5) { // szyld na ścianie od placu
          const sw = d * 0.8, sh = Math.min(h * 0.5, 0.13), y = h - sh - 0.02, xx = -A - 0.004;
          g.quad([xx, y, -sw / 2], [xx, y, sw / 2], [xx, y + sh, sw / 2], [xx, y + sh, -sw / 2], [-1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [T.SCREEN, R() * 90, delay, h], tube);
        }
      });
    }
    if (v % 3 === 0) wheel(g, 0, 0, 0.27, PINK, R() * 3);
    else if (v % 3 === 1) {
      g.lathe(0, 0, [[0.21, 0], [0.24, 0.1], [0.2, 0.115], [0.13, 0.03]], { seg: 20, tint: rgb('#ff8fb0'), sx: 1.15 });
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.7; g.bar([Math.cos(a) * 0.27, 0, Math.sin(a) * 0.24], [Math.cos(a) * 0.27, 0.22, Math.sin(a) * 0.24], 0.005, { type: T.ROOF }); g.lamp(Math.cos(a) * 0.27, 0.23, Math.sin(a) * 0.24, [1, 1, 1], 0.12); }
    } else {
      g.box(0, 0, 0.16, 0.16, 0.5, { tint: rgb('#ffb0c4'), seed: 4 });
      for (const y of [0.18, 0.34, 0.5]) for (const [a, b] of [[[-0.085, y, 0.085], [0.085, y, 0.085]], [[0.085, y, 0.085], [0.085, y, -0.085]], [[0.085, y, -0.085], [-0.085, y, -0.085]], [[-0.085, y, -0.085], [-0.085, y, 0.085]]]) g.bar(a, b, 0.008, { tint: y === 0.34 ? CYAN : PINK });
      g.bar([0, 0.5, 0], [0, 0.72, 0], 0.007, { tint: PINK }); g.lamp(0, 0.74, 0, PINK, 0.1, 1.2);
    }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.lamp(Math.cos(a) * 0.29, 0.05, Math.sin(a) * 0.29, i % 3 ? PINK : CYAN, 0.055); }
    ringRoad(g, R, rgb('#ff9d7a'), 9);
  },

  park(g, R) {
    let n = 0, guard = 0;
    while (n < 46 && guard++ < 400) {
      const x = (R() - 0.5) * 1.6, z = (R() - 0.5) * 1.7;
      if (hexd(x, z) > 0.74 || Math.hypot(x - 0.24, (z + 0.14) * 1.35) < 0.33 || Math.abs(z - Math.sin(x * 3.2) * 0.2 - 0.26) < 0.075) continue;
      tree(g, x, z, 0.05 + R() * 0.05, R); n++;
    }
    for (let i = 0; i < 9; i++) { const x = -0.7 + i * 0.175; g.lamp(x, 0.055, Math.sin(x * 3.2) * 0.2 + 0.26, GREEN, 0.062); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.lamp(0.24 + Math.cos(a) * 0.34, 0.04, -0.14 + Math.sin(a) * 0.26, rgb('#e9ffd0'), 0.045); }
    // palmiarnia
    g.lathe(-0.36, -0.3, [[0.13, 0], [0.13, 0.05], [0.115, 0.1], [0.075, 0.14], [0, 0.155]], { seg: 14, type: T.GLOW, tint: [0.09, 0.20, 0.11], seed: 0.2 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.bar([-0.36 + Math.cos(a) * 0.131, 0.05, -0.3 + Math.sin(a) * 0.131], [-0.36, 0.158, -0.3], 0.004, { type: T.ROOF }); }
    ringRoad(g, R, rgb('#e8ffc9'), 4);
  },

  dworzec(g, R) {
    for (const s of [-1, 1]) {
      const P = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; P.push([Math.cos(a) * 0.15, Math.sin(a) * 0.17 + 0.03]); }
      for (let i = 0; i < 8; i++) {
        const [x0, y0] = P[i], [x1, y1] = P[i + 1], m = Math.PI * (i + 0.5) / 8;
        for (let k = 0; k < 8; k++) {
          const z0 = -0.42 + k * 0.105, z1 = z0 + 0.097;
          g.quad([s * 0.165 + x0, y0, z1], [s * 0.165 + x0, y0, z0], [s * 0.165 + x1, y1, z0], [s * 0.165 + x1, y1, z1], [Math.cos(m), Math.sin(m), 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [T.GLOW, k, 0.1 + k * 0.05, 0.2], k % 2 ? [0.42, 0.30, 0.16] : [0.16, 0.11, 0.06]);
        }
      }
    }
    g.box(0, 0.5, 0.66, 0.1, 0.17, { tint: GOLD, type: T.STONE }); g.box(0, 0.5, 0.12, 0.12, 0.42, { tint: GOLD, type: T.STONE });
    g.lathe(0, 0.5, [[0.085, 0.42], [0, 0.56]], { seg: 4, tint: rgb('#6fbfa8') }); g.lamp(0, 0.34, 0.57, [1, 0.95, 0.8], 0.11);
    for (const x of [-0.46, 0.46, -0.6, 0.6]) for (let i = 0; i < 4; i++) house(g, x, -0.32 + i * 0.17, Math.PI / 2, R, 0.5);
    ringRoad(g, R, rgb('#fff0d0'), 10);
  },
};

export function tree(g, x, z, r, R) {
  const h = r * (1.2 + R() * 0.7), t = 0.75 + R() * 0.5, tint = [0.1 * t, 0.26 * t, 0.12 * t], delay = R() * 0.6;
  const w = 0.88 + R() * 0.24;
  g.lathe(x, z, [[r * 0.35, 0.01], [r, h * 0.45], [r * 0.82, h * 0.85], [r * 0.4, h * 1.15], [0, h * 1.25]], { seg: 6, type: T.TREE, tint, delay, sx: w, sz: 2 - w, H: h * 1.25, seed: R() * 9, from: R() });
}
export function wheel(g, x, z, r, tint, rot = 0) {
  g.at(...[g.tf(x, 0, z)].flatMap(p => [p[0], p[2]]), g.or + rot, () => {
    const cy = r + 0.06, n = 20, P = (i, q) => [Math.cos(i / n * Math.PI * 2) * q, cy + Math.sin(i / n * Math.PI * 2) * q, 0];
    for (let i = 0; i < n; i++) {
      g.bar(P(i, r), P(i + 1, r), 0.007, { tint });
      if (i % 2 === 0) { g.bar([0, cy, 0], P(i, r), 0.0028, { tint: tint.map(v => v * 0.55) }); const c = P(i, r + 0.018); g.lamp(c[0], c[1], c[2], [1, 0.95, 0.9], 0.05); }
    }
    for (const s of [-1, 1]) for (const e of [-1, 1]) g.bar([e * r * 0.55, 0, s * 0.09], [0, cy, s * 0.012], 0.008, { type: T.STONE, tint: [0.9, 0.9, 1] });
    g.lamp(0, cy, 0.02, tint, 0.12);
  });
}

// --- zabytki
const STONE = rgb('#ffcf8a'), PALE = rgb('#ffe9c8'), MARBLE = rgb('#ffe6bd');
function lattice(g, H, base, tint, bands) {
  // cztery nogi po krzywej i kratownica
  const prof = t => base * Math.pow(1 - t, 2.1) + 0.018 * (1 - t) + 0.006, n = 12;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, a = prof(t0), b = prof(t1), y0 = t0 * H, y1 = t1 * H, c = bands && i % 4 > 1 ? [0.42, 0.38, 0.35] : tint, w = 0.013 * (1 - t0) + 0.005;
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) g.bar([sx * a, y0, sz * a], [sx * b, y1, sz * b], w, { tint: c, delay: t0 * 0.7, H });
    if (i > 1) for (const [p, q] of [[[1, 1], [-1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]], [[1, -1], [1, 1]]]) {
      g.bar([p[0] * a, y0, p[1] * a], [q[0] * b, y1, q[1] * b], w * 0.5, { tint: c.map(v => v * 0.7), delay: t0 * 0.7 });
      g.bar([q[0] * a, y0, q[1] * a], [p[0] * b, y1, p[1] * b], w * 0.5, { tint: c.map(v => v * 0.7), delay: t0 * 0.7 });
    }
  }
  for (const [t, w] of [[0.2, 1.25], [0.42, 1.4]]) g.box(0, 0, prof(t) * 2 * w, prof(t) * 2 * w, 0.03, { y: t * H, type: T.STONE, tint: bands ? PALE : tint, delay: 0.3 });
  g.bar([0, H, 0], [0, H + 0.12, 0], 0.005, { tint }); g.lamp(0, H + 0.13, 0, bands ? RED : [1, 0.95, 0.8], 0.16, 0.7);
}
const dome = (g, x, z, r, y, tint, o = {}) => { const p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([Math.cos(a) * r, y + Math.sin(a) * r * (o.k || 0.9)]); } g.lathe(x, z, p, { seg: 16, tint, delay: 0.35, H: y + r, ...o }); };
const minaret = (g, x, z, h) => { g.lathe(x, z, [[0.028, 0], [0.022, h * 0.6], [0.034, h * 0.62], [0.034, h * 0.65], [0.018, h * 0.66], [0.016, h * 0.84], [0, h]], { seg: 8, tint: PALE, delay: 0.5 }); g.lamp(x, h * 0.64, z, [1, 0.9, 0.6], 0.07); };

const MARK = {
  wieza(g) { lattice(g, 1.35, 0.27, rgb('#ffc24d').map(v => v * 0.42)); },
  tokio(g) { lattice(g, 1.3, 0.25, rgb('#ff5a34').map(v => v * 0.55), true); },
  zamek(g) {
    g.box(0, 0.06, 0.62, 0.36, 0.13, { type: T.STONE, tint: PALE }); g.box(-0.08, -0.04, 0.3, 0.28, 0.6, { type: T.STONE, tint: PALE, delay: 0.2 });
    g.box(-0.08, -0.04, 0.35, 0.33, 0.05, { y: 0.42, type: T.STONE, tint: STONE, delay: 0.3 });
    for (const [x, z] of [[-0.24, -0.19], [0.08, -0.19], [-0.24, 0.11], [0.08, 0.11]]) { g.lathe(x, z, [[0.035, 0.42], [0.04, 0.55], [0.03, 0.6], [0, 0.68]], { seg: 8, tint: PALE, delay: 0.4 }); }
    for (const [x, z] of [[-0.31, 0.24], [0.31, 0.24], [0.31, -0.12]]) g.lathe(x, z, [[0.045, 0], [0.045, 0.17], [0.055, 0.18], [0.045, 0.22], [0, 0.26]], { seg: 8, tint: STONE });
  },
  koloseum(g) {
    for (const [r, h, y] of [[0.5, 0.13, 0], [0.485, 0.12, 0.13], [0.47, 0.11, 0.25]]) for (let i = 0; i < 28; i++) {
      if (y > 0.2 && i > 15) continue;
      const a = i / 28 * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.82;
      g.box(x, z, 0.045, 0.05, h, { rot: -a, y, type: T.STONE, tint: STONE, delay: 0.1 + y });
      const b = (i + 0.5) / 28 * Math.PI * 2; g.box(Math.cos(b) * r, Math.sin(b) * r * 0.82, 0.05, 0.115, 0.03, { rot: -b, y: y + h - 0.03, type: T.STONE, tint: PALE, delay: 0.1 + y });
      if (y < 0.2) g.lamp(Math.cos(b) * (r - 0.05), y + 0.04, Math.sin(b) * (r - 0.05) * 0.82, rgb('#ff9a3a'), 0.05);
    }
    g.lathe(0, 0, [[0.42, 0.2], [0.24, 0.03], [0.2, 0.02]], { seg: 28, sz: 0.82, tint: rgb('#d98a4a'), H: 0.4 });
  },
  wiatrak(g) {
    g.lathe(0, 0, [[0.2, 0], [0.19, 0.16], [0.24, 0.17], [0.24, 0.19], [0.15, 0.2], [0.1, 0.56], [0.115, 0.58], [0.08, 0.66], [0, 0.69]], { seg: 8, tint: rgb('#e8a765') });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.45, c = Math.cos(a), s = Math.sin(a), y = 0.6, z = 0.15;
      g.bar([0, y, z], [c * 0.46, y + s * 0.46, z], 0.009, { type: T.GLOW, tint: [0.45, 0.36, 0.22] });
      for (let k = 1; k < 7; k++) { const t = 0.08 + k * 0.058; g.bar([c * t, y + s * t, z], [c * t - s * 0.075, y + s * t + c * 0.075, z], 0.0035, { tint: [0.34, 0.25, 0.14] }); }
      g.bar([c * 0.13 - s * 0.075, y + s * 0.13 + c * 0.075, z], [c * 0.43 - s * 0.075, y + s * 0.43 + c * 0.075, z], 0.004, { tint: [0.34, 0.25, 0.14] });
    }
    const R = rng(4); for (const [x, z, r] of [[-0.45, 0.2, 0.3], [-0.4, 0.38, 0.2], [0.46, 0.16, -0.3], [0.44, 0.34, -0.2]]) house(g, x, z, r, R, 0.4);
  },
  swiatynia(g) {
    g.lathe(0, 0, [[0.62, 0], [0.52, 0.1], [0.5, 0.17], [0, 0.18]], { seg: 11, tint: rgb('#8a5f3c'), H: 0.6, seed: -9 });
    g.box(0, 0, 0.66, 0.4, 0.03, { y: 0.17, type: T.STONE, tint: MARBLE }); g.box(0, 0, 0.42, 0.2, 0.2, { y: 0.2, type: T.STONE, tint: rgb('#ffb35c'), delay: 0.2 });
    for (let i = 0; i < 9; i++) for (const z of [-0.165, 0.165]) g.lathe(-0.29 + i * 0.0725, z, [[0.018, 0.2], [0.015, 0.42]], { seg: 6, tint: MARBLE, delay: 0.2, H: 0.6 });
    for (let i = 1; i < 4; i++) for (const x of [-0.29, 0.29]) g.lathe(x, -0.165 + i * 0.0825, [[0.018, 0.2], [0.015, 0.42]], { seg: 6, tint: MARBLE, delay: 0.2, H: 0.6 });
    g.box(0, 0, 0.64, 0.38, 0.035, { y: 0.42, type: T.STONE, tint: MARBLE, delay: 0.4 }); g.gable(0, 0, 0.64, 0.38, 0.455, 0.085, { tint: rgb('#7a5a40'), delay: 0.4 });
  },
  kampanila(g) {
    g.box(-0.18, 0.05, 0.13, 0.13, 0.78, { type: T.STONE, tint: rgb('#e88a5a') }); g.box(-0.18, 0.05, 0.15, 0.15, 0.12, { y: 0.78, type: T.STONE, tint: PALE, delay: 0.3 });
    g.lathe(-0.18, 0.05, [[0.1, 0.9], [0, 1.14]], { seg: 4, tint: rgb('#7fc7ae'), delay: 0.4 }); g.lamp(-0.18, 1.16, 0.05, GOLD, 0.12);
    g.box(0.2, -0.08, 0.4, 0.34, 0.2, { type: T.STONE, tint: PALE }); for (const [x, z, r] of [[0.2, -0.08, 0.1], [0.07, -0.08, 0.065], [0.33, -0.08, 0.065], [0.2, 0.05, 0.065], [0.2, -0.2, 0.065]]) dome(g, x, z, r, 0.2, rgb('#c9d6c4'), { k: 1.2 });
    for (let i = 0; i < 10; i++) g.lamp(-0.45 + i * 0.1, 0.05, 0.36, GOLD, 0.05);
  },
  kosciol(g) {
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const h = 0.86 * Math.pow(1 - i / 9, 1.35) + 0.07; g.box(s * (0.035 + i * 0.043), 0.24 - i * 0.012, 0.04, 0.09, h, { type: T.STONE, tint: rgb('#dfe9ff'), delay: i * 0.05 }); }
    g.box(0, 0.22, 0.09, 0.1, 0.92, { type: T.STONE, tint: rgb('#eef3ff') }); g.lathe(0, 0.22, [[0.06, 0.92], [0, 1.1]], { seg: 4, tint: rgb('#dfe9ff') });
    g.box(0, -0.12, 0.2, 0.56, 0.24, { type: T.STONE, tint: rgb('#b9c8e8') }); g.gable(0, -0.12, 0.56, 0.2, 0.24, 0.13, { rot: Math.PI / 2, tint: rgb('#39445a') });
    g.lamp(0, 1.12, 0.22, [1, 1, 1], 0.12);
    const R = rng(9); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3; house(g, Math.cos(a) * 0.6, Math.sin(a) * 0.6, -a, R, 0.5); }
  },
  kolo(g) { wheel(g, 0, 0, 0.52, rgb('#9fc4ff').map(v => v * 0.6), 0.45); g.box(0.34, 0.42, 0.34, 0.14, 0.15, { rot: 0.3, tint: AMBER }); g.box(-0.4, -0.38, 0.3, 0.16, 0.2, { rot: 0.4, tint: GOLD }); },
  kopula(g) {
    g.box(0, 0, 0.5, 0.46, 0.2, { type: T.STONE, tint: rgb('#ffb489') }); g.box(0, 0, 0.36, 0.36, 0.11, { y: 0.2, type: T.STONE, tint: STONE, delay: 0.2 });
    g.lathe(0, 0, [[0.175, 0.31], [0.175, 0.37]], { seg: 16, tint: PALE, delay: 0.3 }); dome(g, 0, 0, 0.18, 0.37, rgb('#a9b8c9'), { k: 0.85 });
    for (const [x, z] of [[0, 0.21], [0, -0.21], [0.22, 0], [-0.22, 0]]) dome(g, x, z, 0.11, 0.2, rgb('#93a4b8'));
    for (const [x, z] of [[0.36, 0.33], [-0.36, 0.33], [0.36, -0.33], [-0.36, -0.33]]) minaret(g, x, z, 0.72);
    g.lamp(0, 0.56, 0, GOLD, 0.1);
  },
  piramida(g) {
    for (const [x, z, r, h] of [[-0.14, -0.12, 0.44, 0.5], [0.32, 0.2, 0.3, 0.33], [0.5, 0.47, 0.13, 0.14]]) for (let i = 0; i < 12; i++) {
      const t = i / 12; g.box(x, z, r * 1.42 * (1 - t), r * 1.42 * (1 - t), h / 12, { rot: 0.35, y: t * h, type: T.STONE, tint: rgb('#ffbf6b').map(v => v * (1.05 - t * 0.55)), seed: -9, roof: T.ROOF, roofTint: rgb('#7a5a36'), delay: t * 0.6 });
    }
    for (let i = 0; i < 9; i++) g.lamp(-0.6 + i * 0.15, 0.03, 0.62 - i * 0.02, GOLD, 0.05);
  },
  iglica(g) {
    const H = 1.75; let y = 0;
    for (let i = 0; i < 9; i++) { const r = 0.17 * Math.pow(1 - i / 9.6, 1.05) + 0.008, h = H * 0.098; for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + i * 0.32, l = r * (0.95 - ((i + k) % 3) * 0.17); g.box(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, l, r * 0.8, h, { rot: -a, y, tint: COOL, delay: i * 0.08, seed: i * 3 + k }); } y += h; }
    g.bar([0, y, 0], [0, H + 0.12, 0], 0.008, { tint: COOL, delay: 0.8 }); g.lamp(0, H + 0.14, 0, [1, 1, 1], 0.2, 0.9);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lamp(Math.cos(a) * 0.42, 0.04, Math.sin(a) * 0.42, rgb('#8fd6ff'), 0.06); }
  },
  empire(g) {
    let y = 0; for (const [w, d, h] of [[0.4, 0.3, 0.2], [0.3, 0.24, 0.3], [0.22, 0.19, 0.44], [0.16, 0.14, 0.1], [0.1, 0.1, 0.07]]) { g.box(0, 0, w, d, h, { y, tint: y > 0.85 ? GOLD.map(v => v * 0.7) : PALE.map(v => v * 0.24), type: y > 0.85 ? T.STONE : T.WIN, delay: y * 0.6, seed: y * 40 }); y += h; }
    g.lathe(0, 0, [[0.03, y], [0.02, y + 0.08], [0.006, y + 0.12], [0.004, y + 0.3]], { seg: 8, type: T.GLOW, tint: GOLD.map(v => v * 0.5), delay: 0.7 }); g.lamp(0, y + 0.31, 0, RED, 0.14, 0.8);
    const R = rng(8); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.box(Math.cos(a) * 0.55, Math.sin(a) * 0.52, 0.15, 0.13, 0.15 + R() * 0.25, { tint: AMBER.map(v => v * 0.38), delay: 0.5 }); }
  },
  stadion(g) {
    g.lathe(0, 0, [[0.5, 0], [0.56, 0.13], [0.55, 0.17], [0.3, 0.13], [0.3, 0.12]], { seg: 30, sz: 0.82, tint: rgb('#cfe6ff') }); g.lathe(0, 0, [[0.31, 0.11], [0.26, 0.02], [0, 0.021]], { seg: 24, sz: 0.8, type: T.GLOW, tint: [0.1, 0.42, 0.14], H: 1 });
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; g.lamp(Math.cos(a) * 0.31, 0.15, Math.sin(a) * 0.25, [1, 1, 1], 0.085); g.lamp(Math.cos(a) * 0.57, 0.08, Math.sin(a) * 0.47, i % 2 ? rgb('#ffe14d') : rgb('#4dff88'), 0.05); }
  },
  marina(g) {
    for (const x of [-0.34, 0, 0.34]) { g.box(x, 0.02, 0.13, 0.2, 0.66, { tint: COOL, taper: 0.88, seed: x * 9 + 5 }); }
    g.lathe(0.02, 0, [[0.0, 0.665], [0.115, 0.68], [0.12, 0.715], [0, 0.72]], { seg: 20, sx: 4.7, type: T.STONE, tint: PALE, delay: 0.6, H: 0.9 });
    for (let i = 0; i < 12; i++) g.lamp(-0.46 + i * 0.085, 0.735, 0, i % 3 ? GOLD : GREEN, 0.05);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI, x = Math.cos(a) * 0.52, z = 0.28 + Math.sin(a) * 0.24; g.lathe(x, z, [[0.012, 0], [0.014, 0.16], [0.08, 0.25]], { seg: 8, type: T.GLOW, tint: i % 2 ? rgb('#b05cff').map(v => v * 0.8) : rgb('#ff5d8f'), delay: 0.4 }); }
  },
  opera(g) {
    g.box(0, 0.03, 1.12, 0.74, 0.07, { type: T.STONE, tint: rgb('#a87450'), seed: -9 });
    // żagiel: ostry łuk od frontu zwęża się ku tyłowi do jednego punktu, przód wychyla się do przodu
    const shell = (x, z, s, rot = 0) => {
      const p = g.tf(x, 0, z);
      g.at(p[0], p[2], g.or + rot, () => {
        const n = 8, m = 7, w = s * 0.40, h = s * 1.06, L = s * 0.52, y0 = 0.07;
        const arch = t => { const y = h * Math.sin(t * 1.36) / Math.sin(1.36); return [w * (1 - Math.pow(t, 1.9)), y, s * 0.46 * Math.pow(y / h, 1.5)]; };
        const P = (e, t, u) => { const [ax, ay, az] = arch(t); return [e * ax * Math.pow(1 - u, 0.7), y0 + ay * Math.sqrt(1 - u * u), az + (-L - az) * u]; };
        const out = (q, N) => { const a = q[1].map((v, k) => v - q[0][k]), b = q[2].map((v, k) => v - q[0][k]); if ((a[1] * b[2] - a[2] * b[1]) * N[0] + (a[2] * b[0] - a[0] * b[2]) * N[1] + (a[0] * b[1] - a[1] * b[0]) * N[2] < 0) q.reverse(); return q; };
        for (const e of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
          const q = [P(e, i / n, j / m), P(e, (i + 1) / n, j / m), P(e, (i + 1) / n, (j + 1) / m), P(e, i / n, (j + 1) / m)], U = q[2].map((v, k) => v - q[0][k]), V = q[3].map((v, k) => v - q[1][k]);
          let N = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]]; const l = Math.hypot(...N) || 1; N = N.map(v => v / l); if (N[0] * e + N[1] < 0) N = N.map(v => -v); out(q, N);
          const k = (0.62 + 0.30 * Math.max(0, N[1])) * (i % 2 ? 0.90 : 1);
          g.quad(...q, N, [[0, 0.1], [1, 0.1], [1, 0.4], [0, 0.4]], [T.STONE, -9, 0.15 + j * 0.04, 1.5], [k, k * 0.95, k * 0.87]);
        }
        // przeszklenie w łuku
        for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const a = arch(i / n), b = arch((i + 1) / n), f = v => [e * v[0] * 0.86, y0 + v[1] * 0.9, v[2] - s * 0.09]; g.quad(...out([f(a), f(b), [0, y0 + b[1] * 0.9, b[2] - s * 0.09], [0, y0 + a[1] * 0.9, a[2] - s * 0.09]], [0, 0, 1]), [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [T.GLOW, 5, 0.5, 1], i % 2 ? [0.16, 0.09, 0.03] : [0.30, 0.17, 0.06]); }
      });
    };
    for (const [x, z, k, r] of [[0.03, -0.17, 1, 1.22], [-0.05, 0.21, 0.74, 1.42]]) g.at(x, z, r, () => { shell(0, 0.29 * k, 0.40 * k); shell(0, 0.02 * k, 0.52 * k); shell(0, -0.25 * k, 0.36 * k); shell(0, -0.34 * k, 0.25 * k, Math.PI); });
    for (let i = 0; i < 10; i++) g.lamp(-0.5 + i * 0.111, 0.09, 0.41, GOLD, 0.05);
  },
};

export function buildDistrict(kind, seed) {
  const g = new Geo(), R = rng(seed * 7919 + 13), v = seed % 6;
  BUILD[kind](g, R, v);
  return { geo: g.mesh(), pts: g.points(), variant: v };
}
export function buildMark(id) {
  const g = new Geo(), R = rng(77); MARK[id](g); ringRoad(g, R, GOLD, 6);
  return { geo: g.mesh(), pts: g.points(), variant: 0 };
}
