// Zbieracz geometrii: wszystkie budynki kafla lądują w jednej siatce, a shader wie z atrybutów, co jest oknem, dachem czy neonem.
import * as THREE from 'three';

export const T = { WIN: 0, ROOF: 1, TREE: 2, STONE: 3, GLOW: 4, SCREEN: 5 };
export const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

export function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Geo {
  constructor() { this.p = []; this.n = []; this.w = []; this.d = []; this.c = []; this.lamps = []; this.cars = []; this.ox = 0; this.oz = 0; this.or = 0; }
  // lokalny układ: przesunięcie i obrót całej grupy brył
  at(x, z, rot, fn) { const o = [this.ox, this.oz, this.or]; this.ox = x; this.oz = z; this.or = rot; fn(); [this.ox, this.oz, this.or] = o; return this; }
  tf(x, y, z) { const c = Math.cos(this.or), s = Math.sin(this.or); return [this.ox + x * c + z * s, y, this.oz - x * s + z * c]; }
  tn(x, y, z) { const c = Math.cos(this.or), s = Math.sin(this.or); return [x * c + z * s, y, -x * s + z * c]; }
  quad(a, b, c, d, nrm, uv, dat, tint) {
    const P = [a, b, c, a, c, d], U = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]], N = this.tn(...nrm);
    for (let i = 0; i < 6; i++) { this.p.push(...this.tf(...P[i])); this.n.push(...N); this.w.push(...U[i]); this.d.push(...dat); this.c.push(...tint); }
  }
  tri(a, b, c, nrm, dat, tint) {
    const N = this.tn(...nrm);
    for (const v of [a, b, c]) { this.p.push(...this.tf(...v)); this.n.push(...N); this.w.push(0, 0); this.d.push(...dat); this.c.push(...tint); }
  }
  // prostopadłościan, opcjonalnie zwężany ku górze; win = rozmiar okna
  box(x, z, w, d, h, o = {}) {
    const { rot = 0, y = 0, type = T.WIN, roof = T.ROOF, tint = [1, 1, 1], roofTint = tint, delay = 0, seed = Math.random() * 99, win = 0.046, floor = 0.05, taper = 1 } = o;
    const go = () => {
      const a = w / 2, b = d / 2, A = a * taper, B = b * taper, t = y + h;
      const lo = [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]], hi = [[-A, t, B], [A, t, B], [A, t, -B], [-A, t, -B]];
      const N = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]], L = [w, d, w, d];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, nu = Math.max(1, Math.round(L[i] / win)), nv = Math.max(1, Math.round(h / floor));
        const v0 = type === T.WIN ? 0 : 0, v1 = type === T.WIN ? nv : 1, u1 = type === T.WIN ? nu : 1;
        this.quad(lo[i], lo[j], hi[j], hi[i], N[i], [[0, v0], [u1, v0], [u1, v1], [0, v1]], [type, seed < 0 ? seed : seed + i * 7.3, delay, h], tint);
      }
      this.quad(hi[0], hi[1], hi[2], hi[3], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [roof, seed, delay, h], roofTint);
    };
    const [px, , pz] = this.tf(x, 0, z), r = this.or + rot;
    return this.at(px, pz, r, go);
  }
  // dach dwuspadowy
  gable(x, z, w, d, y, h, o = {}) {
    const { rot = 0, tint = [1, 1, 1], delay = 0, seed = 1, over = 0.008 } = o;
    const [px, , pz] = this.tf(x, 0, z), r = this.or + rot;
    return this.at(px, pz, r, () => {
      const a = w / 2 + over, b = d / 2 + over, t = y + h, l = Math.hypot(b, h), dat = [T.ROOF, seed, delay, h];
      this.quad([-a, y, b], [a, y, b], [a, t, 0], [-a, t, 0], [0, b / l, h / l], [[0, 0], [1, 0], [1, 1], [0, 1]], dat, tint);
      this.quad([a, y, -b], [-a, y, -b], [-a, t, 0], [a, t, 0], [0, b / l, -h / l], [[0, 0], [1, 0], [1, 1], [0, 1]], dat, tint);
      this.tri([a, y, b], [a, y, -b], [a, t, 0], [1, 0, 0], dat, tint);
      this.tri([-a, y, -b], [-a, y, b], [-a, t, 0], [-1, 0, 0], dat, tint);
    });
  }
  // bryła obrotowa z profilu [[promień, wysokość], …]
  lathe(x, z, prof, o = {}) {
    const { seg = 12, type = T.STONE, tint = [1, 1, 1], delay = 0, seed = 3, sx = 1, sz = 1, from = 0, to = Math.PI * 2, H = prof.at(-1)[1] || 1 } = o;
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1;
      for (let s = 0; s < seg; s++) {
        const a = from + (to - from) * s / seg, b = from + (to - from) * (s + 1) / seg, m = (a + b) / 2;
        const P = (r, y, t) => [x + Math.cos(t) * r * sx, y, z - Math.sin(t) * r * sz];
        this.quad(P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a), [Math.cos(m) * (y1 - y0) / l, (r0 - r1) / l, -Math.sin(m) * (y1 - y0) / l],
          [[s * 1.0, y0 / H], [s + 1, y0 / H], [s + 1, y1 / H], [s, y1 / H]], [type, seed, delay, H], tint);
      }
    }
    return this;
  }
  // cienka belka między dwoma punktami: neony, kratownice, liny
  bar(a, b, r, o = {}) {
    const { type = T.GLOW, tint = [1, 1, 1], delay = 0, seed = 5, H = 1 } = o;
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A).normalize();
    const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const s = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(r), t = new THREE.Vector3().crossVectors(s, dir).normalize().multiplyScalar(r);
    const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => s.clone().multiplyScalar(i).add(t.clone().multiplyScalar(j)));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, n = c[i].clone().add(c[j]).normalize(), f = v => [v.x, v.y, v.z];
      this.quad(f(A.clone().add(c[j])), f(A.clone().add(c[i])), f(B.clone().add(c[i])), f(B.clone().add(c[j])), f(n),
        [[0, a[1] / H], [1, a[1] / H], [1, b[1] / H], [0, b[1] / H]], [type, seed, delay, H], tint);
    }
    return this;
  }
  lamp(x, y, z, color, size = 0.05, blink = 0) { const [a, b, c] = this.tf(x, y, z); this.lamps.push([a, b, c, ...color, size, blink]); return this; }
  // auto jadące po obwodzie heksa
  car(offset, dir, speed) { this.cars.push([offset, dir, speed]); return this; }

  mesh() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aWin', f(this.w, 2));
    g.setAttribute('aDat', f(this.d, 4)); g.setAttribute('aTint', f(this.c, 3));
    return g;
  }
  points() {
    const g = new THREE.BufferGeometry(), pos = [], col = [], dat = [];
    for (const l of this.lamps) { pos.push(l[0], l[1], l[2]); col.push(l[3], l[4], l[5]); dat.push(l[6], l[7], 0, 0); }
    for (const c of this.cars) { pos.push(0, 0.03, 0); col.push(...(c[1] > 0 ? [1, 0.93, 0.8] : [1, 0.16, 0.08])); dat.push(0.045, 0, c[0], c[1] * c[2]); }
    const f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(pos, 3)); g.setAttribute('aCol', f(col, 3)); g.setAttribute('aDat', f(dat, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
    return g;
  }
}
