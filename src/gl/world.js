// Scena: miasto z lotu ptaka, chmury, niebo, skrzydło i kafle na ręce. Zero zasad gry, tylko obraz.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import * as S from './shaders.js';
import { buildDistrict, buildMark } from './districts.js';
import { KIND } from '../data.js';

const Q3 = Math.sqrt(3), TYPE = { dom: 0, biuro: 1, neon: 2, park: 3, dworzec: 4, mark: 5 };
export const toXZ = (q, r) => [Q3 * (q + r / 2), 1.5 * r];
const lerp = (a, b, t) => a + (b - a) * t;
export const ease = { out: t => 1 - Math.pow(1 - t, 3), io: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, in: t => t * t * t, lin: t => t };

export function createWorld(canvas, opt = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'default', preserveDrawingBuffer: !!opt.shots });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 400); scene.add(cam);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.62, 0.62, 0.62); composer.addPass(bloom);
  const final = new ShaderPass(S.FINAL); composer.addPass(final);

  // mapa poświaty: miękkie plamy światła z góry
  const glowRT = new THREE.WebGLRenderTarget(160, 160, { type: THREE.HalfFloatType, depthBuffer: false });
  const glowScene = new THREE.Scene(), glowCam = new THREE.OrthographicCamera(-16, 16, 16, -16, 0, 10); glowCam.position.y = 5; glowCam.up.set(0, 0, -1); glowCam.lookAt(0, 0, 0);
  const GN = 64, gGeo = new THREE.BufferGeometry(), gPos = new Float32Array(GN * 3), gCol = new Float32Array(GN * 4);
  gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3)); gGeo.setAttribute('aC', new THREE.BufferAttribute(gCol, 4));
  const gPts = new THREE.Points(gGeo, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 aC; varying vec3 vC; void main(){ vC=aC.rgb; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=aC.a*160./32.; }',
    fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float k=clamp(1.-r,0.,1.); gl_FragColor=vec4(vC*k*k*(3.-2.*k),1.); }' }));
  gPts.frustumCulled = false; glowScene.add(gPts);

  const U = {
    uTime: { value: 0 }, uPx: { value: 1 }, uMoon: { value: new THREE.Vector3(-0.42, 0.62, -0.66).normalize() }, uHaze: { value: S.HAZE.clone() },
    uNoise: { value: S.noiseTexture() }, uGlow: { value: glowRT.texture }, uAurora: { value: 0 }, uCover: { value: 1 }, uClear: { value: 6.2 }, uDrift: { value: 0 }, uFog: { value: 24 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), S.skyMat(U)); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const gMat = S.groundMat(U), ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), gMat); scene.add(ground);
  const clouds = [[3.3, 0, 1], [5.6, 0.37, 1.25], [8.2, 0.71, 1.7]].map(([y, seed, clr], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), S.cloudMat(U, { uSeed: { value: seed }, uLow: { value: i } }));
    m.position.y = y; m.renderOrder = 20 + i; scene.add(m); return m;
  });

  // skrzydło w kadrze tytułowym
  const wing = makeWing(); scene.add(wing.g);

  // --- wspólne siatki kafla
  const hexShape = r => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
  const baseGeo = new THREE.ExtrudeGeometry(hexShape(0.965), { depth: 0.09, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.09, 0); baseGeo.computeVertexNormals();
  const plotGeo = new THREE.ShapeGeometry(hexShape(0.95)).rotateX(-Math.PI / 2);
  const cache = new Map(), hue = Object.fromEntries(Object.entries({ ...KIND, mark: { hex: '#ffcf87' } }).map(([k, v]) => [k, new THREE.Color(v.hex)]));

  function makeTile(kind, seed, bright = 0, mark = null) {
    const id = mark ? 'm' + mark : kind + (seed % 12);
    if (!cache.has(id)) cache.set(id, mark ? buildMark(mark) : buildDistrict(kind, seed % 12));
    const src = cache.get(id), g = new THREE.Group(), rot = mark ? 0 : (seed % 6) * Math.PI / 3;
    const st = { uGrow: { value: 0 }, uOn: { value: 0 }, uPulse: { value: 0 }, uDim: { value: 1 }, uSel: { value: 0 }, uHue: { value: hue[mark ? 'mark' : kind] }, uScale: { value: 1 } };
    const base = new THREE.Mesh(baseGeo, S.topMat(U, { ...st, uType: { value: TYPE[mark ? 'mark' : kind] }, uVar: { value: src.variant }, uRot: { value: 0 } }));
    const body = new THREE.Mesh(src.geo, S.districtMat(U, st)), pts = new THREE.Points(src.pts, S.lampMat(U, st));
    pts.renderOrder = 5; body.position.y = pts.position.y = 0.002;
    const inner = new THREE.Group(); inner.add(base, body, pts); inner.rotation.y = rot; g.add(inner);
    g.userData = { st, kind, mark, bright, inner, dispose() { for (const m of [base, body, pts]) m.material.dispose(); } };
    return g;
  }

  // --- stan sceny
  const api = {};
  let plots = {}, tiles = {}, hills = [], hand = [], W = 1, H = 1, view = 'title', running = true, saver = false;
  let hover = null, ghost = null, hintAll = 0;
  const board = new THREE.Group(); scene.add(board);
  const tweens = new Set();
  function tween(ms, fn, { delay = 0, e = ease.out, done } = {}) { const t = { t: -delay, ms: Math.max(1, ms), fn, e, done }; tweens.add(t); touch(); return t; }
  const wait = ms => new Promise(r => tween(ms, () => {}, { done: r }));

  // --- miasto
  function setCity(map, mark, fx = {}) {
    for (const p of Object.values(plots)) { board.remove(p); p.material.dispose(); }
    for (const t of Object.values(tiles)) { board.remove(t); t.userData.dispose(); }
    for (const h of hills) { board.remove(h); h.geometry.dispose(); h.material.dispose(); }
    plots = {}; tiles = {}; hills = []; setGhost(null); hover = null;
    U.uAurora.target = fx.every ? 1 : 0;
    field(map);
    for (const [k, c] of Object.entries(map)) {
      const [x, z] = toXZ(c.q, c.r);
      if (c.t === 'land') {
        const m = new THREE.Mesh(plotGeo, S.plotMat(U, { uHover: { value: 0 }, uCarn: { value: c.glow ? 1 : 0 }, uAppear: { value: 0 }, uHint: { value: 0 }, uHue: { value: new THREE.Color('#fff') } }));
        m.position.set(x, 0.03, z); m.renderOrder = 2; board.add(m); plots[k] = m;
        if (c.tile) addTile(k, c.tile, c.q, c.r, true);
      } else if (c.t === 'mark') { const t = makeTile('mark', 0, 0, mark); t.position.set(x, 0.07, z); board.add(t); tiles[k] = t; const st = t.userData.st; tween(1300, v => { st.uGrow.value = v; st.uOn.value = v; }, { delay: 500, e: ease.lin }); }
      else if (c.t === 'hill') { const m = makeHill(c.q * 7 + c.r * 13); m.position.set(x, -0.02, z); board.add(m); hills.push(m); }
    }
    const ks = Object.values(plots); ks.forEach((p, i) => tween(500, v => { p.material.uniforms.uAppear.value = v; }, { delay: 350 + i * 22 }));
    touch();
  }
  const seedOf = (k, tile) => Math.abs((k.charCodeAt(0) * 31 + k.length * 7 + [...k].reduce((a, c) => a * 5 + c.charCodeAt(0), 3) + (tile.b || 0)) | 0) % 997;
  function addTile(k, tile, q, r, instant) {
    const [x, z] = toXZ(q, r), t = makeTile(tile.k, seedOf(k, tile), tile.b); t.position.set(x, 0.07, z); board.add(t); tiles[k] = t;
    if (instant) { t.userData.st.uGrow.value = 1; t.userData.st.uOn.value = 1; } return t;
  }
  // brzeg: pole wody i lądu z komórek, dalej ciągnie się to, co na skraju mapy
  function field(map) {
    const n = 288, d = new Uint8Array(n * n * 4), pts = [];
    for (let q = -11; q <= 11; q++) for (let r = -11; r <= 11; r++) {
      if (Math.abs(q + r) > 11) continue;
      let c = map[q + ',' + r];
      if (!c) { const m = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)), a = q * 3 / m, b = r * 3 / m, s = -a - b; let rq = Math.round(a), rr = Math.round(b), rs = Math.round(s); const dq = Math.abs(rq - a), dr = Math.abs(rr - b), ds = Math.abs(rs - s); if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs; c = map[rq + ',' + rr]; }
      const [x, z] = toXZ(q, r); pts.push([x, z, c && c.t === 'water' ? 0 : 1]);
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const wx = ((x + 0.5) / n - 0.5) * 36, wz = ((y + 0.5) / n - 0.5) * 36; let a = 0, w = 1e-9;
      for (const p of pts) { const e = (p[0] - wx) ** 2 + (p[1] - wz) ** 2; if (e > 5) continue; const g = Math.exp(-e * 2.3); a += g * p[2]; w += g; }
      const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = a / w * 255; d[i + 3] = 255;
    }
    gMat.uniforms.uField.value?.dispose();
    const t = new THREE.DataTexture(d, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; gMat.uniforms.uField.value = t;
  }
  function makeHill(seed) {
    const rings = 16, seg = 40, p = [], idx = [], rnd = i => { const s = Math.sin(i * 127.1 + seed * 31.7) * 43758.5453; return s - Math.floor(s); };
    const peaks = [0, 1, 2, 3].map(i => [(rnd(i) - 0.5) * 0.85, (rnd(i + 9) - 0.5) * 0.85, 0.42 + rnd(i + 5) * 0.4, 0.42 + rnd(i + 3) * 0.24]);
    const h = (x, z) => { let m = 0; for (const [px, pz, ph, pr] of peaks) { const a = Math.atan2(z - pz, x - px), l = Math.hypot(x - px, z - pz) / pr * (1 + 0.16 * Math.sin(a * 5 + px * 20) + 0.09 * Math.sin(a * 11 + pz * 30)); m = Math.max(m, ph * Math.max(0, 1 - l) ** 1.15); } return m * Math.max(0, 1 - Math.pow(Math.hypot(x, z) / 1.02, 5)); };
    for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) { const r = i / rings * 1.02, a = j / seg * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; p.push(x, h(x, z), z); }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, e = b + seg; idx.push(a, b, c, b, e, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, S.hillMat(U));
  }
  function makeWing() {
    const g = new THREE.Group(), n = 26, m = 14, p = [], idx = [], L = 14;
    for (let i = 0; i <= n; i++) { const t = i / n, chord = lerp(3.1, 0.85, Math.pow(t, 0.85)), sweep = t * 4.6, up = 0.35 * t * t, th = lerp(0.20, 0.045, t);
      for (let j = 0; j < m; j++) { const a = j / m * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push(t * L, up + s * th * (0.55 + 0.45 * c) * (s > 0 ? 1 : 0.6), -sweep * -1 * 0.55 + c * -chord / 2 + chord * 0.1); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
    // winglet
    const o = p.length / 3; for (let i = 0; i <= 5; i++) { const t = i / 5, ch = lerp(0.85, 0.3, t); for (const s of [-1, 1]) for (const e of [-1, 1]) p.push(L + 0.42 * Math.sin(t * 1.35) + s * 0.012, 0.35 + 1.05 * t * t * 0.9 + t * 0.12, 2.53 + t * 0.55 + e * ch / 2 + 0.085); }
    for (let i = 0; i < 5; i++) { const a = o + i * 4, b = a + 4; for (const [x, y] of [[0, 1], [1, 3], [3, 2], [2, 0]]) idx.push(a + x, b + x, a + y, a + y, b + x, b + y); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mat = S.wingMat(U); mat.side = THREE.DoubleSide; g.add(new THREE.Mesh(geo, mat));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([L + 0.05, 0.42, 1.95, L + 0.42, 1.42, 3.1], 3)); lg.setAttribute('aCol', new THREE.Float32BufferAttribute([1, 0.1, 0.06, 1, 1, 1], 3)); lg.setAttribute('aDat', new THREE.Float32BufferAttribute([0.55, 0, 0, 0, 0.9, 0, 0, 0], 4));
    const lm = S.lampMat(U, { uGrow: { value: 1 }, uOn: { value: 1 }, uPulse: { value: 0 }, uDim: { value: 1 }, uScale: { value: 1 } }); g.add(new THREE.Points(lg, lm)); g.children[1].frustumCulled = false;
    return { g, mat, col: lg.getAttribute('aCol') };
  }

  const TILT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.24), IQ = new THREE.Quaternion();
  // --- ręka: kafle wiszą przed kamerą w tej samej perspektywie co miasto
  const HD = 11;
  function handSpot(i, n) {
    const portrait = W / H < 0.8, hy = Math.tan(cam.fov * Math.PI / 360) * HD, hx = hy * W / H;
    const s = Math.min(portrait ? hx * 0.235 : 0.6, hy * 0.215), gap = s * (portrait ? 2.02 : 2.12);
    const e = cam.projectionMatrix.elements, pad = (portrait ? 84 : H < 481 ? 32 : 42) * 2 * hy / H;
    return { x: (i - (n - 1) / 2) * gap + e[8] * hx, y: -hy + pad + s * 0.93 + e[9] * hy, s };
  }
  function setHand(list, sel = -1) {
    const old = hand.slice(); hand = [];
    list.forEach((tile, i) => {
      const j = old.findIndex(o => o && o.tile.k === tile.k && (o.tile.b || 0) === (tile.b || 0));
      if (j >= 0) { const o = old[j]; old[j] = null; o.tile = tile; hand.push(o); return; }
      const g = makeTile(tile.k, seedOf('h' + i + tile.k + Math.floor(U.uTime.value * 7), tile), tile.b);
      const spot = handSpot(i, list.length); g.position.set(spot.x + 2.2, spot.y - 2.6, -HD); g.scale.setScalar(spot.s); g.quaternion.copy(cam.quaternion).invert(); cam.add(g);
      const st = g.userData.st; tween(520, v => { st.uGrow.value = v; st.uOn.value = v; }, { delay: 120 + i * 70, e: ease.lin }); g.traverse(o => { o.renderOrder += 40; });
      hand.push({ g, tile, lift: 0 });
    });
    for (const o of old) if (o) tween(240, v => { o.g.position.y -= v * 0.3; }, { done: () => { cam.remove(o.g); o.g.userData.dispose(); } });
    select(sel); touch();
  }
  let sel = -1, handShown = 1;
  function select(i) { sel = i; touch(); }
  function handAt(px, py) {
    for (let i = 0; i < hand.length; i++) { const sp = handSpot(i, hand.length), v = new THREE.Vector3(sp.x, sp.y, -HD).applyMatrix4(cam.matrixWorld).project(cam), x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, r = sp.s / (Math.tan(cam.fov * Math.PI / 360) * HD) * H / 2; if (Math.abs(px - x) < r * 0.98 && Math.abs(py - y) < r * 0.95) return i; }
    return -1;
  }
  function handScreen(i) { const sp = handSpot(i, hand.length), v = new THREE.Vector3(sp.x, sp.y, -HD).applyMatrix4(cam.matrixWorld).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, r: sp.s / (Math.tan(cam.fov * Math.PI / 360) * HD) * H / 2 }; }

  // --- najazd: pole, duch kafla, rozświetlona grupa
  function setHover(k, kind, group = []) {
    hover = k; const c = kind ? hue[kind] : null;
    for (const [id, p] of Object.entries(plots)) { p.userData.h = id === k ? 1 : 0; if (id === k && c) p.material.uniforms.uHue.value.copy(c); }
    const set = new Set(group); for (const [id, t] of Object.entries(tiles)) t.userData.sel = set.has(id) ? 1 : 0;
    touch();
  }
  function setGhost(k, tile) {
    if (ghost && (!k || ghost.k !== k || ghost.kind !== tile.k)) { const g = ghost.g; board.remove(g); g.userData.dispose(); ghost = null; }
    if (k && !ghost && plots[k]) { const p = plots[k].position, g = makeTile(tile.k, seedOf(k, tile)); g.position.set(p.x, 0.16, p.z); g.userData.st.uDim.value = 0.62; board.add(g); ghost = { k, kind: tile.k, g }; tween(200, v => { g.userData.st.uGrow.value = v; g.userData.st.uOn.value = v; }, { e: ease.lin }); }
    touch();
  }
  // kafel leci z ręki na pole
  function fly(i, k, tile, q, r) {
    setGhost(null); setHover(null);
    const h = hand[i], old = h.g, [x, z] = toXZ(q, r); hand.splice(i, 1);
    scene.updateMatrixWorld(true); board.attach(old);
    const from = old.position.clone(), s0 = old.scale.x, q0 = old.quaternion.clone(), q1 = new THREE.Quaternion(), st = old.userData.st;
    old.traverse(o => { if (o.renderOrder >= 40) o.renderOrder -= 40; }); tiles[k] = old; st.uDim.value = 1; old.userData.sel = 0;
    st.uGrow.value = 1; tween(180, v => { st.uGrow.value = 1 - v; st.uOn.value = 1 - v * 0.7; });
    return new Promise(res => tween(360, v => { old.position.set(lerp(from.x, x, v), lerp(from.y, 0.07, v) + Math.sin(v * Math.PI) * 0.9, lerp(from.z, z, v)); old.scale.setScalar(lerp(s0, 1, v)); old.quaternion.slerpQuaternions(q0, q1, v); }, { e: ease.io, done: () => {
      if (tiles[k] !== old) return res(); // cofnięty w locie
      const p = plots[k]; if (p) tween(200, v => { p.material.uniforms.uAppear.value = 1 - v; });
      tween(620, v => { st.uGrow.value = v; st.uOn.value = Math.min(1, v * 1.4); }, { e: ease.lin }); ripple(x, z); res();
    } }));
  }
  function ripple(x, z) { for (const t of Object.values(tiles)) { const d = Math.hypot(t.position.x - x, t.position.z - z); if (d < 0.1 || d > 5) continue; tween(420, v => { t.position.y = 0.07 - Math.sin(v * Math.PI) * 0.05 / (0.6 + d * 0.5); }, { delay: d * 70, e: ease.lin, done: () => { t.position.y = 0.07; } }); } }
  function pulse(k, power = 1, ms = 620) { const t = tiles[k]; if (!t) return; const st = t.userData.st; t.userData.pk = power; tween(ms, v => { st.uPulse.value = Math.max(0, power * (v < 0.12 ? v / 0.12 : Math.pow(1 - (v - 0.12) / 0.88, 2))); }, { e: ease.lin }); }
  function dimAll(v, keep = []) { const s = new Set(keep); for (const [k, t] of Object.entries(tiles)) t.userData.dim = s.has(k) ? 1 : v; touch(); }
  function removeTile(k) { const t = tiles[k]; if (!t) return; delete tiles[k]; const st = t.userData.st; tween(260, v => { st.uGrow.value = 1 - v; st.uOn.value = 1 - v; }, { done: () => { board.remove(t); t.userData.dispose(); } }); const p = plots[k]; if (p) tween(260, v => { p.material.uniforms.uAppear.value = v; }); }

  // --- kamera
  const C = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30, sx: 0, sy: 0 }, par = { x: 0, y: 0, tx: 0, ty: 0 };
  const VIEWS = {
    title: () => ({ pos: [0, 10.2, 31], look: [0, 6.6, 0], fov: 46, sx: W / H < 0.8 ? 0 : 0.40, sy: W / H < 0.8 ? 0.43 : 0, cover: 0.12, clear: 12, hand: 0, fog: 34 }),
    sky: () => ({ pos: [0, 15.5, 30], look: [15.5, 14.9, 0], fov: 44, sx: 0, sy: 0, cover: 1, clear: 60, hand: 0 }),
    play: () => fitPlay(),
    look: () => { const f = fitPlay(); return { ...f, pos: f.pos.map((v, i) => i ? v * 0.80 : v), hand: 0, sy: 0 }; },
  };
  const SAFE = { t: 0.135, b: 0.21, l: 0.05, r: 0.05 }, LOW = { t: 0.05, b: 0.29, l: 0.24, r: 0.12 };
  function fitPlay() {
    const safe = H < 481 ? LOW : { ...SAFE, t: Math.max(SAFE.t, 112 / H) }; // telefon poziomo: opis miasta stoi z lewej, magnesy z prawej
    // odległość i przesunięcie tak, żeby cała plansza mieściła się między górnym napisem a ręką
    const a = 0.83, dir = new THREE.Vector3(0, Math.sin(a), Math.cos(a)), t = new THREE.PerspectiveCamera(30, W / H, 0.5, 400), pts = [];
    for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6; pts.push(new THREE.Vector3(Math.cos(an) * 6.25, i % 2 ? 0 : 0.35, Math.sin(an) * 5.75)); }
    let lo = 12, hi = 90, b;
    const box = d => { t.position.copy(dir).multiplyScalar(d); t.lookAt(0, 0, 0); t.updateMatrixWorld(); t.updateProjectionMatrix(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const v = p.clone().project(t); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (let i = 0; i < 22; i++) { const d = (lo + hi) / 2; b = box(d); if (b.x1 - b.x0 > 2 * (1 - safe.l - safe.r) || b.y1 - b.y0 > 2 * (1 - safe.t - safe.b)) lo = d; else hi = d; }
    b = box(hi); const cy = (1 - 2 * safe.t + (-1 + 2 * safe.b)) / 2, cx = (safe.l - safe.r);
    return { pos: [0, dir.y * hi, dir.z * hi], look: [0, 0, 0], fov: 30, sx: cx - (b.x0 + b.x1) / 2, sy: cy - (b.y0 + b.y1) / 2, cover: 0, clear: 6.2, hand: 1, fog: hi + 7 };
  }
  function setView(v, ms = 2200) {
    view = v; const to = VIEWS[v](), f = { pos: C.pos.toArray(), look: C.look.toArray(), fov: C.fov, sx: C.sx, sy: C.sy, cover: U.uCover.value, clear: U.uClear.value, hand: handShown, fog: U.uFog.value };
    for (const t of tweens) if (t.cam) tweens.delete(t);
    const apply = k => { C.pos.set(...f.pos.map((x, i) => lerp(x, to.pos[i], k))); C.look.set(...f.look.map((x, i) => lerp(x, to.look[i], k))); C.fov = lerp(f.fov, to.fov, k); C.sx = lerp(f.sx, to.sx, k); C.sy = lerp(f.sy, to.sy, k); U.uCover.value = lerp(f.cover, to.cover, k); U.uClear.value = lerp(f.clear, to.clear, k); U.uFog.value = lerp(f.fog, to.fog || 24, k); handShown = lerp(f.hand, to.hand, k); };
    if (!ms) { apply(1); touch(); return Promise.resolve(); }
    return new Promise(r => { tween(ms, apply, { e: ease.io, done: r }).cam = true; });
  }
  function applyCam() {
    const k = view === 'play' ? 0.35 : 0.5;
    cam.position.set(C.pos.x + par.x * k, C.pos.y - par.y * k * 0.35, C.pos.z); cam.lookAt(C.look.x + par.x * k * (view === 'play' ? 0.4 : 0.2), C.look.y, C.look.z);
    cam.fov = C.fov * (view !== 'play' && view !== 'look' && W / H < 0.8 ? 1.25 : 1); cam.aspect = W / H; cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -C.sx; cam.projectionMatrix.elements[9] = -C.sy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  }

  // --- wskazywanie
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function pick(px, py) {
    ray.setFromCamera(new THREE.Vector2(px / W * 2 - 1, 1 - py / H * 2), cam); if (!ray.ray.intersectPlane(plane, hit)) return null;
    const r = hit.z / 1.5, q = hit.x / Q3 - r / 2, s = -q - r; let a = Math.round(q), b = Math.round(r), c = Math.round(s); const dq = Math.abs(a - q), dr = Math.abs(b - r), ds = Math.abs(c - s);
    if (dq > dr && dq > ds) a = -b - c; else if (dr > ds) b = -a - c; return (a || 0) + ',' + (b || 0);
  }
  function project(k, y = 0.5) { const [q, r] = k.split(',').map(Number), [x, z] = toXZ(q, r), v = new THREE.Vector3(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; }

  // --- pętla
  let last = performance.now(), acc = 0, active = 0, speed = 0.4;
  function touch() { active = performance.now() + 2500; }
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; const pr = Math.min(devicePixelRatio || 1, saver ? 1 : 1.75);
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false); composer.setPixelRatio(pr); composer.setSize(W, H); bloom.setSize(W * pr / 2, H * pr / 2);
    setView(view, 0); touch();
  }
  const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running || document.hidden) { last = now; return; }
    const cap = saver ? 1000 / 25 : now < active || tweens.size ? 0 : 1000 / 31; if (now - last < cap - 2) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw();
  }
  function step(dt) {
    U.uTime.value += dt; acc += dt;
    for (const t of [...tweens]) { t.t += dt * 1000; if (t.t < 0) continue; const k = Math.min(1, t.t / t.ms); t.fn(t.e(k)); if (k >= 1) { tweens.delete(t); t.done && t.done(); } }
    par.x = damp(par.x, par.tx, 3, dt); par.y = damp(par.y, par.ty, 3, dt);
    speed = damp(speed, view === 'play' || view === 'look' ? 0.0016 : 0.0072, 1.5, dt); U.uDrift.value += speed * dt;
    U.uAurora.value = damp(U.uAurora.value, U.uAurora.target || 0, 1, dt);
    applyCam();
    for (const [k, p] of Object.entries(plots)) { const u = p.material.uniforms; u.uHover.value = damp(u.uHover.value, p.userData.h || 0, 16, dt); u.uHint.value = damp(u.uHint.value, hintAll, 6, dt); }
    for (const t of Object.values(tiles)) { const s = t.userData.st; s.uSel.value = damp(s.uSel.value, t.userData.sel || 0, 14, dt); s.uDim.value = damp(s.uDim.value, t.userData.dim ?? 1, 8, dt); }
    if (ghost) ghost.g.position.y = 0.16 + Math.sin(U.uTime.value * 3) * 0.02;
    const e = cam.projectionMatrix.elements;
    hand.forEach((h, i) => {
      const sp = handSpot(i, hand.length), on = i === sel ? 1 : 0; h.lift = damp(h.lift, on, 14, dt); const g = h.g;
      g.position.x = damp(g.position.x, sp.x, 11, dt); g.position.y = damp(g.position.y, sp.y + h.lift * sp.s * 0.20 - (1 - handShown) * 3.4 + Math.sin(U.uTime.value * 1.1 + i * 1.7) * 0.018, 11, dt); g.position.z = -HD;
      const s = sp.s * (1 + h.lift * 0.10); g.scale.setScalar(damp(g.scale.x, s, 12, dt)); g.quaternion.copy(TILT).multiply(IQ.copy(cam.quaternion).invert()); const st = g.userData.st; st.uScale.value = g.scale.x; st.uDim.value = damp(st.uDim.value, sel < 0 || on ? 1 : 0.6, 10, dt); st.uSel.value = h.lift; g.visible = handShown > 0.02;
    });
    wing.g.visible = view === 'title' || view === 'sky' || U.uCover.value > 0.3;
    const wide = W / H > 0.8; wing.g.position.set(C.pos.x - (wide ? 3.5 : 3.1) + par.x * 0.1, C.pos.y - 2.55 + Math.sin(U.uTime.value * 0.7) * 0.02, C.pos.z - 5.2); wing.g.rotation.set(0, 1.22, Math.sin(U.uTime.value * 0.9) * 0.004 + 0.035, 'YXZ'); wing.g.scale.setScalar(0.62);
    const strobe = (U.uTime.value % 1.6) < 0.07 || ((U.uTime.value % 1.6) > 0.16 && (U.uTime.value % 1.6) < 0.22) ? 1 : 0; wing.mat.uniforms.uStrobe.value = strobe; wing.col.setXYZ(1, strobe * 2.2, strobe * 2.2, strobe * 2.2); wing.col.needsUpdate = true;
    // poświata
    let n = 0; const put = (t, amp, y = 1) => { if (n >= GN) return; const s = t.userData.st, h = s.uHue.value, on = s.uOn.value * s.uDim.value * amp * (1 + s.uPulse.value * 2.6); gPos[n * 3] = t.position.x; gPos[n * 3 + 1] = 0; gPos[n * 3 + 2] = t.position.z; const k = t.userData.kind === 'park' ? 0.32 : 0.62; gCol[n * 4] = h.r * on * k; gCol[n * 4 + 1] = h.g * on * k; gCol[n * 4 + 2] = h.b * on * k; gCol[n * 4 + 3] = 4.3 + s.uPulse.value * 1.6; n++; };
    for (const t of Object.values(tiles)) put(t, 1); if (ghost) put(ghost.g, 0.5);
    gGeo.setDrawRange(0, n); gGeo.attributes.position.needsUpdate = gGeo.attributes.aC.needsUpdate = true;
    final.uniforms.uTime.value = U.uTime.value; U.uPx.value = H * renderer.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360));
  }
  function draw() { renderer.setRenderTarget(glowRT); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(glowScene, glowCam); renderer.setRenderTarget(null); composer.render(); api.onFrame && api.onFrame(); }

  addEventListener('resize', resize);
  addEventListener('pointermove', e => { par.tx = e.clientX / innerWidth * 2 - 1; par.ty = e.clientY / innerHeight * 2 - 1; touch(); }, { passive: true });
  resize(); requestAnimationFrame(frame);
  Object.assign(api, {
    setCity, setHand, select, setHover, setGhost, fly, pulse, dimAll, removeTile, addTile, setView, pick, project, handAt, handScreen, tween, wait, resize, touch,
    hint(v) { hintAll = v; touch(); }, saver(v) { saver = v; resize(); }, aurora(v) { U.uAurora.target = v; },
    // do zdjęć i testów: przewija czas bez czekania
    eye(p, l, f) { for (const t of tweens) if (t.cam) tweens.delete(t); C.pos.set(...p); C.look.set(...l); C.fov = f; C.sx = C.sy = 0; }, fast(sec) { for (let i = 0; i < sec * 30; i++) step(1 / 30); draw(); }, fade(v) { final.uniforms.uFade.value = v; }, renderer, info: () => ({ tiles: Object.keys(tiles).length, hand: hand.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  });
  return api;
}
