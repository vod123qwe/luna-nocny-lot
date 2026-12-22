// Spina zasady, scenę i interfejs. Stan gry zapisuje się po każdym ruchu.
import * as R from './rules.js';
import { CITIES, CITY, MAGNETS, MAGNET, UPGRADES, KIND, HOME, LEGS, SLOTS, COLORS } from './data.js';
import { createWorld } from './gl/world.js';
import { ICON, magnetSVG, upgradeSVG, hexSVG, mapSVG, stampSVG, barcode } from './art.js';
import * as A from './audio.js';

// --- pamięć
const mem = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('luna.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('luna.' + k, JSON.stringify(v)); } catch { /* tryb prywatny: gra działa, tylko bez zapisu */ } },
};
const meta = { stamps: {}, seen: [], best: { legs: 0, total: 0 }, sound: true, saver: false, coached: false, ...mem.get('meta', {}) };
const saveMeta = () => mem.set('meta', meta);
let s = mem.get('save', null); if (s && (s.v !== 1 || !s.bag)) s = null;
const save = () => mem.set('save', s);

const form = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const mil = n => `${n} ${form(n, 'mila', 'mile', 'mil')}`;
const za = n => n === 1 ? '1 milę' : mil(n); // „za 1 milę”, ale „za 3 mile”
const num = n => n.toLocaleString('pl-PL').replace(/\u00a0/g, '\u202f');
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

// --- szkielet
const ui = document.getElementById('ui');
ui.innerHTML = `
<section class="screen ptr" id="title"><svg id="cabin" aria-hidden="true"></svg><div class="title-box"><h1 class="disp">Łuna</h1><p class="sub">Planszówka solo na nocny lot. Zapalasz miasta, które widać z okna.</p><nav class="menu"></nav><p class="best"></p></div></section>
<section class="screen" id="play">
  <div class="hud tl"><h2 class="disp" id="city"></h2><p class="rule" id="rule"></p><p class="rtext" id="rtext"></p></div>
  <div class="hud tc"><div class="score" aria-live="polite"><span id="score"></span><span class="goal" id="goal"></span></div><div class="route"><div class="line"></div><div class="done"></div><i class="st" style="left:62%">${ICON.star}</i><i class="st" style="left:81%">${ICON.star}</i><i class="st" style="left:100%">${ICON.star}</i><span class="code" style="left:0" id="cfrom"></span><span class="code" style="left:62%" id="cto"></span><div class="pl">${ICON.plane}</div></div></div>
  <div class="hud tr"><span class="miles" id="miles"></span><button class="round" id="bsound" aria-label="Dźwięk"></button><button class="round" id="bmenu" aria-label="Menu">${ICON.menu}</button></div>
  <div class="fridge" id="fridge" aria-label="Twoje magnesy"></div>
  <div id="labs"></div>
  <div class="hud bl"><div class="fuel" id="fuel"><span id="fueln"></span><span class="l" id="fuell"></span></div></div>
  <div class="hud br"><button class="act" id="bundo">${ICON.undo}<span>Cofnij</span></button><button class="act" id="bswap">${ICON.swap}<span></span></button></div>
  <div class="coach" id="coach" aria-live="polite"><span></span></div>
  <div class="landbtn" id="landbtn"><button class="go" id="bland">${ICON.land}<span>Ląduj</span></button></div>
  <div class="meter" id="meter"><div class="in"></div></div>
</section>
<section class="screen ptr center" id="route"></section>
<section class="screen ptr center" id="landed"></section>
<section class="screen ptr center shop" id="shop"></section>
<section class="screen ptr center end" id="end"></section>
<section class="screen ptr center veil" id="menu"></section>
<section class="screen ptr center veil" id="how"></section>
<section class="screen ptr center veil" id="passport"></section>
<div id="tip" role="tooltip"></div>`;
const $ = q => ui.querySelector(q);
let world; // powstaje po pierwszym odmalowaniu kabiny, żeby okno było widać od razu

const BASE = ['title', 'play', 'route', 'landed', 'shop', 'end'];
let cur = 'title';
function show(name) { for (const b of BASE) $('#' + b).classList.toggle('on', b === name); cur = name; hideTip(); }
const over = (name, on) => { $('#' + name).classList.toggle('on', on); ui.classList.toggle('over', !!overlay()); hideTip(); if (on) $('#' + name).querySelector('button')?.focus({ preventScroll: true }); };
const overlay = () => ['menu', 'how', 'passport'].find(n => $('#' + n).classList.contains('on'));

// cyfry przewijane jak licznik
function roll(host, value) {
  const str = String(value); let r = host.firstElementChild;
  if (!r || r.children.length !== str.length) { host.innerHTML = `<span class="sr"></span>`; r = el(`<span class="roll" aria-hidden="true">${[...str].map(() => `<span class="d"><span class="c">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<b>${n}</b>`).join('')}</span></span>`).join('')}</span>`); host.prepend(r); void r.offsetWidth; }
  [...str].forEach((c, i) => { r.children[i].firstChild.style.transform = `translateY(${-c * 1}em)`; }); host.lastElementChild.textContent = str;
}

// --- kabina samolotu na ekranie tytułowym
function cabin() {
  const W = innerWidth, H = innerHeight, tall = W / H < 0.8, h = tall ? H * 0.47 : Math.min(H * 0.80, W * 0.56), w = h * 0.70, cx = tall ? W * 0.5 : W * 0.70, cy = tall ? H * 0.285 : H * 0.5, x = cx - w / 2, y = cy - h / 2, rx = w * 0.47, ry = h * 0.35;
  const r = (g, extra) => `<rect x="${x - g}" y="${y - g}" width="${w + 2 * g}" height="${h + 2 * g}" rx="${rx + g}" ry="${ry + g}" ${extra}/>`, b = Math.max(26, w * 0.12), svg = $('#cabin');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.transformOrigin = `${cx}px ${cy}px`;
  svg.innerHTML = `<defs>
    <mask id="hole"><rect width="100%" height="100%" fill="#fff"/>${r(0, 'fill="#000"')}</mask><clipPath id="glass">${r(0, '')}</clipPath>
    <radialGradient id="wl" gradientUnits="userSpaceOnUse" cx="${tall ? W * 0.3 : W * 0.24}" cy="${tall ? H * 0.72 : H * 0.36}" r="${Math.max(W, H) * 0.72}"><stop offset="0" stop-color="#1d2637"/><stop offset=".45" stop-color="#111927"/><stop offset="1" stop-color="#070b13"/></radialGradient>
    <linearGradient id="bz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b374b"/><stop offset=".5" stop-color="#18212f"/><stop offset="1" stop-color="#0b111b"/></linearGradient>
    <linearGradient id="bi" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#060a11"/><stop offset=".6" stop-color="#101826"/><stop offset="1" stop-color="#33435c"/></linearGradient>
    <linearGradient id="bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#202b3c"/><stop offset=".9" stop-color="#2b384c"/><stop offset="1" stop-color="#3d4d66"/></linearGradient>
    <linearGradient id="gl" x1="0" y1="0" x2="1" y2=".75"><stop offset="0" stop-color="#cfe2ff" stop-opacity=".10"/><stop offset=".32" stop-color="#cfe2ff" stop-opacity=".02"/><stop offset=".33" stop-color="#cfe2ff" stop-opacity="0"/><stop offset=".62" stop-color="#cfe2ff" stop-opacity="0"/><stop offset=".63" stop-color="#cfe2ff" stop-opacity=".035"/><stop offset=".78" stop-color="#cfe2ff" stop-opacity=".01"/><stop offset=".79" stop-color="#cfe2ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="fr"><stop offset="0" stop-color="#dcecff" stop-opacity=".34"/><stop offset=".4" stop-color="#dcecff" stop-opacity=".10"/><stop offset="1" stop-color="#dcecff" stop-opacity="0"/></radialGradient>
    <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${b * 0.55}"/></filter></defs>
    <g mask="url(#hole)"><rect width="${W}" height="${H}" fill="url(#wl)"/>
      ${tall ? '' : [cx - w * 0.85, cx + w * 0.85].filter(v => v > Math.min(W * 0.09, 150) + 440).map(v => `<path d="M${v} 0V${H}" stroke="#04070c" stroke-width="3"/><path d="M${v + 2.5} 0V${H}" stroke="#2a3649" stroke-width="1" opacity=".55"/>`).join('')}
      ${r(b * 1.1, 'fill="#02040a" opacity=".75" filter="url(#sh)"')}${r(b, 'fill="url(#bz)"')}${r(b, 'fill="none" stroke="#4a5b76" stroke-opacity=".38" stroke-width="1.500"')}${r(b * 0.42, 'fill="url(#bi)"')}${r(b * 0.42, 'fill="none" stroke="#02050a" stroke-width="2"')}</g>
    <g clip-path="url(#glass)">${r(0, 'fill="url(#gl)"')}<circle cx="${cx}" cy="${y + h * 0.925}" r="${w * 0.17}" fill="url(#fr)"/><circle cx="${cx}" cy="${y + h * 0.925}" r="2.600" fill="#05080e" stroke="#9fb4d2" stroke-opacity=".6"/>
      <rect x="${x}" y="${y - 4}" width="${w}" height="${h * 0.115}" fill="url(#bl)"/><rect x="${x}" y="${y + h * 0.111}" width="${w}" height="9" fill="#02050a" opacity=".35"/><rect x="${cx - w * 0.10}" y="${y + h * 0.083}" width="${w * 0.20}" height="6" rx="3" fill="#526480"/>
      ${r(-1, 'fill="none" stroke="#02050a" stroke-width="7" opacity=".55"')}</g>`;
}

let armed = false;
function title() {
  $('#title').classList.remove('out'); cabin(); world.setCity(demoCity(), CITY.IST.mark, {}); world.setHand([]); world.setView('title', cur === 'title' ? 0 : 1600); titleMenu(); show('title');
}
function titleMenu() {
  const nav = $('#title .menu'); armed = false;
  nav.innerHTML = `<button class="go" data-do="${s ? 'resume' : 'new'}">${s ? 'Wracam na pokład' : 'Lecimy'}</button>${s ? '<button class="txt" data-do="new">Nowa wyprawa</button>' : ''}<button class="txt" data-do="daily">Lot dnia</button><button class="txt" data-do="passport">Paszport</button><button class="txt" data-do="how">Jak grać</button>`;
  $('#title .best').textContent = meta.best.legs ? `Najdalej: ${meta.best.legs} ${form(meta.best.legs, 'lot', 'loty', 'lotów')}, ${num(meta.best.total)} światła` : '';
}
function demoCity() { const m = R.buildMap('IST'), k = ['dom', 'biuro', 'dom', 'neon', 'park', 'dom', 'biuro', 'neon', 'dom']; Object.values(m).filter(c => c.t === 'land').forEach((c, i) => { if (i % 7 !== 5) c.tile = { k: k[(i * 5) % 9], b: 0 }; }); return m; }

function leaveTitle(next) { if ($('#title').classList.contains('out')) return; A.unlock(); A.sfx.whoosh(); $('#title').classList.add('out'); world.setView('sky', 1500); const my = ++tok; setTimeout(() => my === tok && next(), 950); }
function start(seed, daily) { if (!ready(() => start(seed, daily))) return; s = R.newRun(seed, daily); undo = []; save(); leaveTitle(route); }
// klik przed końcem ładowania sceny nie przepada: ruszamy, gdy scena jest gotowa
let queued = null; const ready = fn => { if (world) return true; queued = fn; $('#title .go')?.classList.add('wait'); return false; };
function resume() {
  if (!ready(resume)) return;
  leaveTitle(() => { if (s.phase === 'play') enter(false); else if (s.phase === 'landed') { R.openShop(s); shop(); } else if (s.phase === 'shop') shop(true); else if (s.phase === 'win') end(true); else route(); });
}

// --- wybór lotu
const seat = i => `${7 + (s.rng >>> 3) % 26 + i}${i ? 'F' : 'A'}`;
function route() {
  world.setView('sky', 1600);
  const n = s.leg + 1, from = s.from === HOME.code ? HOME.name : CITY[s.from].name;
  $('#route').innerHTML = `<div class="head"><h2 class="disp">${s.leg ? 'Dokąd dalej?' : 'Dokąd lecimy?'}</h2><p>${s.leg < LEGS ? `Lot ${n} z ${LEGS}` : `Lot ${n}, bilet dookoła świata`}. Startujesz z: ${from}.</p></div><div class="passes">${s.offers.map((o, i) => {
    const c = CITY[o.city], fuel = R.BASE_FUEL + (c.fx.fuel || 0) + (s.magnets.some(m => m.id === 'brelok') ? 2 : 0);
    return `<button class="pass" data-fly="${i}" aria-label="${c.name}. ${c.rule}: ${c.text} Cel ${o.target}, kafli ${fuel}."><span class="main"><span class="info"><span class="codes"><b class="f">${s.from}</b>${ICON.plane}<b>${c.id}</b></span><span class="nm">${c.name}, ${c.country}</span><span class="ru"><b>${c.rule}</b><p>${c.text}</p></span></span>${mapSVG(o.city)}</span><span class="stub"><dl><div><dt>Cel światła</dt><dd>${o.target}</dd></div><div><dt>Kafle</dt><dd>${fuel}</dd></div><div><dt>Miejsce</dt><dd>${seat(i)}</dd></div></dl>${barcode(c.id.charCodeAt(0) * 977 + c.id.charCodeAt(1) * 31 + s.leg)}</span></button>`;
  }).join('')}</div>`;
  $('#route').querySelectorAll('.pass').forEach(p => p.addEventListener('animationend', () => { p.style.opacity = 1; p.style.animation = 'none'; }, { once: true }));
  show('route'); save();
}
let busy = false;
function choose(i) {
  if (busy) return; busy = true; const ps = [...$('#route').querySelectorAll('.pass')];
  ps.forEach((p, j) => { p.style.opacity = ''; p.style.animation = ''; p.classList.add(j === i ? 'torn' : 'away'); }); A.sfx.tear();
  R.fly(s, i); undo = []; save(); const my = ++tok; setTimeout(() => { if (my !== tok) return; busy = false; enter(true); }, 720);
}

// --- wejście nad miasto
let sel = 0, shown = 0, undo = [], tok = 0, starsShown = 0, intro = false; // intro: lecimy nad miasto, kafli jeszcze nie ma na ręce
function enter(fresh) {
  const c = CITY[s.city], my = ++tok; intro = true; busy = false; A.sfx.whoosh(); world.setCity(s.map, c.mark, c.fx); world.setHand([]); world.setView('play', 2600);
  $('#city').textContent = c.name; $('#rule').textContent = c.rule; $('#rtext').textContent = c.text; $('#cfrom').textContent = s.from; $('#cto').textContent = c.id;
  shown = s.score; starsShown = R.stars(s); sel = 0; show('play'); hud(true); labels([]); meterOff(); coach(null);
  setTimeout(() => { if (cur !== 'play' || my !== tok) return; intro = false; world.setHand(s.hand, sel); labels(s.hand); A.sfx.chime(); if (!meta.coached && fresh) coach('start'); else if (fresh) coach(null); if (R.legOver(s)) land(); }, 1500);
}
function hud(first) {
  roll($('#score'), shown); $('#goal').textContent = `z ${s.target}`; $('#miles').innerHTML = `<b>${s.miles}</b> ${form(s.miles, 'mila', 'mile', 'mil')}`;
  const t = s.target, x = shown <= t ? shown / t * 62 : shown <= t * 1.6 ? 62 + (shown - t) / (t * 0.6) * 19 : Math.min(100, 81 + (shown - t * 1.6) / (t * 0.9) * 19);
  $('.route .pl').style.left = x + '%'; $('.route .done').style.width = x + '%';
  const st = R.STAR.filter(q => shown >= Math.round(t * q)).length;
  ui.querySelectorAll('.route .st').forEach((e, i) => e.classList.toggle('on', i < st));
  if (!first && st > starsShown) { A.sfx.star(st); if (st === 1 && !meta.coached) coach('goal'); } starsShown = st;
  const low = s.fuel <= 3; $('#fuel').classList.toggle('low', low); roll($('#fueln'), s.fuel); $('#fuell').textContent = `${form(s.fuel, 'kafel', 'kafle', 'kafli')} do położenia`;
  $('#bswap').disabled = s.swaps <= 0 || s.fuel <= 0; $('#bswap span').innerHTML = `Wymień <b>${s.swaps}</b>`; $('#bundo').disabled = !undo.length;
  landBtn(); $('#bsound').innerHTML = meta.sound ? ICON.sound : ICON.mute;
  fridge();
}
function fridge() {
  const key = s.magnets.map(m => m.id + (m.n || 0)).join(), f = $('#fridge'); if (f.dataset.k === key) return; f.dataset.k = key;
  f.innerHTML = s.magnets.map(m => `<button class="m" data-tip="${m.id}" data-m="${m.id}" aria-label="${MAGNET[m.id].name}: ${MAGNET[m.id].text}">${magnetSVG(m.id)}${m.n ? `<span class="n">+${m.n}</span>` : ''}</button>`).join('');
}
const labels = list => { $('#labs').innerHTML = list.map((t, i) => `<div class="lab">${KIND[t.k].name}${t.b ? `<i>+${t.b}</i>` : ''}</div>`).join(''); };
const onFrame = () => {
  if (cur !== 'play') return; const L = $('#labs').children; let top = 0, left = innerWidth;
  for (let i = 0; i < L.length && i < s.hand.length; i++) { const p = world.handScreen(i); L[i].style.left = p.x + 'px'; L[i].style.top = p.y + p.r * 0.93 + 'px'; L[i].classList.toggle('on', i === sel); top = Math.max(top, innerHeight - p.y + p.r * 1.12); left = Math.min(left, p.x - p.r); }
  if (top) { ui.style.setProperty('--handtop', top + 'px'); ui.style.setProperty('--handr', innerWidth - left + 'px'); } if (pv) placeMeter(pv.k);
};

// --- podpowiedzi przy pierwszym locie
let coachOn = null; const touchy = matchMedia('(pointer:coarse)').matches;
const COACH = {
  start: touchy ? 'Dotknij pola, żeby zobaczyć wynik, i jeszcze raz, żeby położyć kafel. Zacznij <b>obok zabytku</b>.' : 'Wybierz kafel i połóż go na planszy. Zacznij <b>obok zabytku</b>, bo świeci w każdym kolorze.',
  group: 'Rozbłyska cała <b>połączona grupa</b> jednego koloru. Im większa, tym więcej światła.',
  park: '<b>Park</b> sam nie świeci, ale mnoży wynik każdej grupy, której dotyka.',
  goal: 'Cel osiągnięty. Możesz <b>lądować</b> albo lecieć dalej po gwiazdki. Każda daje mile na zakupy.',
};
function coach(k) { coachOn = k; const c = $('#coach'); if (k) c.firstElementChild.innerHTML = COACH[k]; c.classList.toggle('on', !!k); c.classList.toggle('up', k === 'goal'); if (cur === 'play' && s) landBtn(); }
const landBtn = () => $('#landbtn').classList.toggle('on', starsShown > 0 && s.fuel > 0 && (!coachOn || coachOn === 'goal'));

// --- podgląd ruchu
let pv = null;
const li = f => Math.round(f.light), meter = $('#meter');
function placeMeter(k, lift = 0.95) { const p = world.project(k, lift), w = meter.offsetWidth / 2 || 60; meter.style.transform = `translate(${Math.max(70, Math.min(innerWidth - 70, p.x))}px,${Math.max(110, p.y)}px)`; }
function meterOff() { meter.classList.remove('on', 'live'); }
function preview(k) {
  if (intro) return;
  if (pv && pv.k === k && pv.i === sel) return; const tile = s.hand[sel]; if (!tile || !R.canPlace(s, k)) return clearPv();
  const r = R.place(s, sel, k, false), group = [...new Set([...r.flashes.flatMap(f => [...f.cells.map(c => c.k), ...f.parks]), ...r.touched.flatMap(g => g.cells)])];
  pv = { k, i: sel }; world.setHover(k, tile.k, group); world.setGhost(k, tile); meter.classList.remove('live');
  const one = f => `<span class="li">${li(f)}</span>${f.mult !== 1 ? `<span class="x">×</span><span class="mu">${f.mult}</span>` : ''}${f.times !== 1 ? `<span class="x">×</span><span class="ti">${f.times}</span>` : ''}`;
  let h; if (tile.k === 'park') { const n = r.touched.length, pm = (R.fxOf(s).parkMult ?? 1) + (s.magnets.some(m => m.id === 'bonsai') ? 1 : 0); h = n && pm ? `<small>${n === 1 ? 'Ta grupa' : `${n} ${form(n, 'grupa', 'grupy', 'grup')}`}: mnożnik +${pm}</small>` : `<small>${pm ? 'Zasadź na zapas' : 'Tu parki nie mnożą'}</small>`; }
  else if (r.flashes.length === 1) { const f = r.flashes[0]; h = one(f) + (f.mult !== 1 || f.times !== 1 ? `<span class="x">=</span><span class="to">${f.total}</span>` : ''); } else h = `<span class="to">${r.gain}</span>`;
  meter.firstElementChild.innerHTML = h; meter.classList.add('on'); placeMeter(k); A.sfx.hover();
}
function clearPv() { if (!pv) return; pv = null; world.setHover(null); world.setGhost(null); if (!meter.classList.contains('live')) meterOff(); }
function choosePiece(i) { if (i < 0 || i >= s.hand.length) return; if (i !== sel) A.sfx.pick(); sel = i; world.select(i); const k = pv?.k; if (k) { pv = null; preview(k); } }

// --- położenie kafla i rozbłysk
function put(k) {
  if (busy || intro || cur !== 'play' || !s.hand[sel] || !R.canPlace(s, k)) return;
  tok++; shown = s.score; world.dimAll(1); clearPv(); meterOff(); undo.push(JSON.stringify(s)); if (undo.length > 40) undo.shift();
  const i = sel, tile = s.hand[i], c = s.map[k], r = R.place(s, i, k), my = tok; save();
  const flight = world.fly(i, k, tile, c.q, c.r); sel = Math.min(sel, s.hand.length - 1); world.setHand(s.hand, sel); labels(s.hand); hud();
  if (coachOn === 'start') coach(null);
  flight.then(() => { A.sfx.drop(); return flash(r, my); }).then(() => {
    if (my !== tok) return; world.dimAll(1); shown = s.score; r.first = coachOn === 'goal'; hud();
    if (!meta.coached) { if (s.turn === 1) coach('group'); else if (s.turn === 2) coach('park'); else if (coachOn && s.turn > 3 && !(coachOn === 'goal' && r.first)) coach(null); }
    if (R.legOver(s)) { busy = true; setTimeout(() => my === tok && land(), 650); }
  });
}
function pop(id, txt, color) { const m = $(`#fridge [data-m="${id}"]`); if (!m) return; m.classList.remove('hit'); void m.offsetWidth; m.classList.add('hit'); const p = el(`<span class="pop" style="color:${color}">${txt}</span>`); m.append(p); setTimeout(() => p.remove(), 850); }
async function flash(r, my) {
  if (my !== tok) return;
  const go = async ms => { await world.wait(ms); return my === tok; };
  if (r.tile.k === 'park') { A.sfx.park(1); world.pulse(r.k, 0.8); let i = 0; for (const g of r.touched) { for (const c of g.cells) world.pulse(c, 0.55, 700); A.sfx.park(++i + 1); if (!await go(130)) return; } }
  for (const f of r.flashes) {
    const keep = [...f.cells.map(c => c.k), ...f.parks]; world.dimAll(0.42, keep);
    let light = 0, mult = 1, times = 1; const inn = meter.firstElementChild;
    const draw = b => { inn.innerHTML = `<span class="li ${b === 'l' ? 'bump' : ''}">${light}</span>${mult !== 1 ? `<span class="x">×</span><span class="mu ${b === 'm' ? 'bump' : ''}">${mult}</span>` : ''}${times !== 1 ? `<span class="x">×</span><span class="ti ${b === 't' ? 'bump' : ''}">${times}</span>` : ''}`; };
    draw(); meter.classList.add('on', 'live'); placeMeter(r.k);
    const step = Math.max(38, Math.min(105, 640 / f.cells.length)); let i = 0;
    for (const c of f.cells) { light += c.v; world.pulse(c.k, 1.05); A.sfx.ping(f.color, i++); draw('l'); if (!await go(step)) return; }
    const extra = f.steps.filter(x => x.t === 'mult').reduce((a, x) => a + x.v, 0), baseM = f.mult - extra, each = R.fxOf(s).parkMult ?? 1; i = 0;
    for (const p of f.parks) { world.pulse(p, 1.1); if (each) { mult += each; A.sfx.park(i++); draw('m'); if (!await go(85)) return; } }
    if (mult !== baseM) { mult = baseM; draw('m'); A.sfx.park(i); if (!await go(90)) return; }
    i = 0; for (const x of f.steps) {
      if (x.t === 'light') light += x.v; else if (x.t === 'mult') mult += x.v; else times *= x.v;
      if (x.id !== 'city') pop(x.id, (x.t === 'times' ? '×' : '+') + x.v, x.t === 'light' ? 'var(--amber)' : x.t === 'mult' ? 'var(--park)' : 'var(--rose)');
      A.sfx.magnet(i++); draw(x.t[0]); if (!await go(140)) return;
    }
    const big = f.total >= s.target * 0.3; A.sfx.total(big); f.cells.forEach(c => world.pulse(c.k, big ? 1.5 : 0.9, big ? 1100 : 700));
    const at = world.project(r.k, 1.0), g = el(`<div class="gain">${f.total}</div>`), sc = $('#score').getBoundingClientRect(); meterOff(); $('#play').append(g);
    g.style.left = at.x + 'px'; g.style.top = Math.max(120, at.y) + 'px';
    const an = g.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: `translate(-50%,-60%) scale(${big ? 1.35 : 1})`, opacity: 1, offset: 0.25 }, { transform: `translate(-50%,-60%) scale(${big ? 1.3 : 1})`, opacity: 1, offset: 0.55, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: `translate(calc(-50% + ${sc.x + sc.width / 2 - at.x}px),calc(-50% + ${sc.y + 30 - Math.max(120, at.y)}px)) scale(.45)`, opacity: 0.2 }], { duration: big ? 900 : 680, easing: 'cubic-bezier(.2,.8,.2,1)' });
    an.onfinish = () => g.remove(); setTimeout(() => g.remove(), 1200);
    if (!await go(big ? 760 : 560)) return; shown += f.total; hud(); if (!await go(140)) return;
  }
  for (const id of r.grown) { pop(id, 'rośnie', 'var(--amber)'); A.sfx.magnet(4); }
}
function takeBack() {
  if (busy || intro || !undo.length || cur !== 'play') return; tok++; const before = JSON.parse(undo.pop());
  for (const k of Object.keys(s.map)) if (s.map[k].tile && !before.map[k].tile) world.removeTile(k);
  s = before; shown = s.score; starsShown = R.stars(s); clearPv(); meterOff(); world.dimAll(1); sel = Math.min(Math.max(0, sel), s.hand.length - 1); world.setHand(s.hand, sel); labels(s.hand); hud(); save(); A.sfx.pick();
}
function swap() { if (busy || intro || cur !== 'play') return; undo.push(JSON.stringify(s)); if (!R.swapHand(s)) { undo.pop(); return A.sfx.no(); } clearPv(); world.setHand([]); world.setHand(s.hand, sel); labels(s.hand); hud(); save(); A.sfx.pick(); }

// --- lądowanie
const today = () => new Date().toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' });
function land() {
  if (cur !== 'play' || intro || s?.phase !== 'play') return; busy = true; const my = ++tok; clearPv(); meterOff(); world.dimAll(1); shown = s.score; hud(true); undo = [];
  if (!meta.coached && s.turn > 3) { meta.coached = true; saveMeta(); } coach(null);
  const res = R.land(s); Object.keys(s.map).forEach((k, i) => setTimeout(() => world.pulse(k, res.ok ? 1.1 : 0.2, 900), i * 28));
  world.setHand([]); labels([]); $('#landbtn').classList.remove('on');
  if (!res.ok) { A.sfx.fail(); finish(); s.phase = 'over'; const done = s; setTimeout(() => { if (my !== tok) return; busy = false; end(false, done); }, 1100); s = null; save(); return; }
  save(); A.sfx.chime(); const id = s.city, old = meta.stamps[id];
  meta.stamps[id] = { stars: Math.max(res.stars, old?.stars || 0), score: Math.max(s.score, old?.score || 0), date: old?.date || today() }; saveMeta(); world.setView('look', 1500);
  setTimeout(() => { if (my !== tok) return; busy = false; landed(res, id); }, 1200);
}
function finish() { const legs = s.leg, total = s.total + (s.phase === 'over' ? s.score : 0); if (legs > meta.best.legs || (legs === meta.best.legs && total > meta.best.total)) meta.best = { legs, total }; saveMeta(); }
function landed(res, id) {
  const c = CITY[id];
  $('#landed').innerHTML = `<div class="page landed"><div class="stampbox"><div class="thump">${stampSVG(id, res.stars, { date: today() })}</div></div><div><h2 class="disp">${c.name} świeci</h2><p class="sum">${num(s.score)} światła przy celu ${num(s.target)}. Najlepszy rozbłysk: ${num(s.best)}.</p><ul class="earn">${res.parts.map((p, i) => `<li style="animation-delay:${0.7 + i * 0.16}s"><span>${p.t}</span><b>+${p.v}</b></li>`).join('')}<li class="t" style="animation-delay:${0.8 + res.parts.length * 0.16}s"><span>Masz teraz</span><b>${mil(s.miles)}</b></li></ul><button class="go" data-do="shop">Do duty free</button></div></div>`;
  show('landed'); setTimeout(A.sfx.stamp, 620); res.parts.forEach((p, i) => setTimeout(() => A.sfx.coin(i), 760 + i * 160));
}

// --- duty free
let ownSel = -1;
function shop(keep) {
  if (!keep && s.phase !== 'shop') R.openShop(s); save(); ownSel = -1; world.setView('sky', 1800); drawShop(true); show('shop');
  for (const it of s.shop.items) if (it.t === 'magnet' && !meta.seen.includes(it.id)) meta.seen.push(it.id); saveMeta();
}
function drawShop(first) {
  const full = s.magnets.length >= SLOTS;
  $('#shop').innerHTML = `<div class="head"><h2 class="disp">Duty free</h2><p>Magnesy działają przez całą wyprawę. Reszta ulepsza Twoje kafle.</p></div>
  <div class="shelf">${s.shop.items.map((it, i) => { const m = it.t === 'magnet' ? MAGNET[it.id] : null, u = UPGRADES[it.id], ok = R.canBuy(s, i), why = m && full ? 'Lodówka pełna' : mil(it.cost); return `<div class="item${it.sold ? ' sold' : ''}" style="${first ? `animation-delay:${i * 0.07}s` : 'animation:none'}"><div class="stand">${m ? magnetSVG(it.id) : upgradeSVG(it.id, it.c)}</div><h3>${m ? m.name : u.name(it.c)}</h3><p>${m ? m.text : u.text(it.c)}</p><button class="price" data-buy="${i}" ${ok ? '' : 'disabled'} aria-label="Kup: ${m ? m.name : u.name(it.c)}, ${mil(it.cost)}">${why}</button></div>`; }).join('')}</div>
  <div class="own"><div class="mine"><span class="lbl">Twoja lodówka</span>${Array.from({ length: SLOTS }, (_, i) => s.magnets[i] ? `<button class="slot f${ownSel === i ? ' sel' : ''}" data-own="${i}" data-tip="${s.magnets[i].id}" aria-label="${MAGNET[s.magnets[i].id].name}">${magnetSVG(s.magnets[i].id)}</button>` : '<span class="slot"></span>').join('')}${ownSel >= 0 && s.magnets[ownSel] ? `<button class="txt" data-do="sell">Sprzedaj za ${za(R.sellPrice(s.magnets[ownSel].id))}</button>` : ''}</div>
  <div class="right"><span class="wallet">${mil(s.miles)}</span><button class="txt" data-do="reroll" ${s.miles < s.shop.reroll ? 'disabled' : ''}>Inny towar za ${za(s.shop.reroll)}</button><button class="go" data-do="gate">Do bramki</button></div></div>`;
}
function gate() { if (s.phase !== 'shop') return; R.leaveShop(s); save(); A.sfx.chime(); if (s.phase === 'win') { s.phase = 'win'; finish(); end(true); } else route(); }

// --- koniec
function end(win, run = s) {
  const legs = run.log.length, best = Math.max(0, ...run.log.map(l => l.score), run.score || 0); if (win) { world.aurora(1); A.sfx.star(3); }
  world.setView('sky', 1800);
  $('#end').innerHTML = `<div><h2 class="disp">${win ? 'Osiem miast w\u00a0jedną noc' : 'Lotnisko zapasowe'}</h2><p class="big">${win ? 'Cała trasa za Tobą, a pod skrzydłami świeci wszystko, co zapaliłeś.' : `${CITY[run.city].name}: ${num(run.score)} z ${num(run.target)} światła. Tym razem było za ciemno, żeby lądować.`}</p></div><div class="stats"><div><b>${legs}</b><span>${form(legs, 'miasto', 'miasta', 'miast')}</span></div><div><b>${num(run.total + (win ? 0 : run.score))}</b><span>światła razem</span></div><div><b>${num(best)}</b><span>najjaśniejsze miasto</span></div></div><div class="legs">${run.log.map(l => stampSVG(l.city, l.stars, { date: '' })).join('')}</div><div class="menu-list"><button class="go" data-do="${win ? 'onward' : 'again'}">${win ? 'Lecę dalej' : 'Jeszcze raz'}</button><button class="txt" data-do="home">Do kabiny</button></div>`;
  show('end');
}

// --- nakładki
function menu() {
  $('#menu').innerHTML = `<h2 class="disp" style="font-size:52px">Przerwa</h2><div class="menu-list"><button class="go" data-do="back">Gram dalej</button><button class="txt" data-do="sound">Dźwięk <em>${meta.sound ? 'włączony' : 'wyłączony'}</em></button><button class="txt" data-do="saver">Oszczędzanie baterii <em>${meta.saver ? 'włączone' : 'wyłączone'}</em></button>${document.fullscreenEnabled ? `<button class="txt" data-do="full">Pełny ekran <em>${document.fullscreenElement ? 'włączony' : 'wyłączony'}</em></button>` : ''}<button class="txt" data-do="how">Jak grać</button><button class="txt" data-do="home">Do kabiny, gra się zapisze</button></div>`; over('menu', true);
}
function how() {
  $('#how').innerHTML = `<h2 class="disp" style="font-size:52px">Jak grać</h2><div class="how"><div>${hexSVG('dom')}<h3>Łącz kolory</h3><p>Kładziesz kafel, a cała połączona grupa w jego kolorze rozbłyska i daje światło.</p></div><div>${hexSVG('park')}<h3>Sadź parki</h3><p>Park nie świeci sam. Podnosi mnożnik każdej grupy, której dotyka.</p></div><div>${hexSVG('dworzec')}<h3>Trzymaj się zabytku</h3><p>Zabytek świeci w każdym kolorze naraz, więc dobrze budować wokół niego.</p></div><div>${magnetSVG('model')}<h3>Zbieraj magnesy</h3><p>Za mile z lotów kupujesz magnesy, które zmieniają zasady. Osiem miast i noc jest Twoja.</p></div></div><p style="color:var(--dim);text-align:center">${touchy ? 'Dotknij pola, żeby zobaczyć wynik, i dotknij go jeszcze raz, żeby położyć kafel. Możesz też przeciągnąć kafel z ręki.' : 'Klawiatura: 1, 2, 3 wybiera kafel, strzałki i Enter kładą, W wymienia, Ctrl+Z cofa, L ląduje.'}</p><button class="go" data-do="closehow">Jasne</button>`; over('how', true);
}
function passport() {
  const got = CITIES.filter(c => meta.stamps[c.id]).length;
  $('#passport').innerHTML = `<div class="page pasz"><div><h2 class="disp">Pieczątki</h2><p class="note">${got} z ${CITIES.length} miast</p><div class="stamps">${CITIES.map((c, i) => { const m = meta.stamps[c.id]; return `<div style="--r:${m ? [-7, 4, -3, 8, -5][i % 5] : 0}deg">${stampSVG(c.id, m?.stars || 0, { date: m?.date || '', empty: !m })}</div>`; }).join('')}</div></div><div><h2 class="disp">Magnesy</h2><p class="note">${meta.seen.length} z ${MAGNETS.length} widzianych w duty free</p><div class="mags">${MAGNETS.map(m => meta.seen.includes(m.id) ? `<button data-tip="${m.id}" aria-label="${m.name}: ${m.text}">${magnetSVG(m.id)}</button>` : `<span class="no">${magnetSVG(m.id)}</span>`).join('')}</div></div><button class="round" data-do="closepass" aria-label="Zamknij">${ICON.close}</button></div>`; over('passport', true);
}

// --- dymek z opisem magnesu
const tip = $('#tip'); let tipFor = null;
function showTip(b) { const m = MAGNET[b.dataset.tip]; tipFor = b; tip.innerHTML = `<b>${m.name}</b><p>${m.text}</p>`; const r = b.getBoundingClientRect(), t = tip.getBoundingClientRect(); let x = r.left - t.width - 14, y = r.top + r.height / 2 - t.height / 2; if (x < 10) { x = Math.max(10, Math.min(innerWidth - t.width - 10, r.left + r.width / 2 - t.width / 2)); y = r.top > t.height + 24 ? r.top - t.height - 12 : r.bottom + 12; } tip.style.left = x + 'px'; tip.style.top = Math.max(10, Math.min(innerHeight - t.height - 10, y)) + 'px'; tip.classList.add('on'); }
function hideTip() { tipFor = null; tip.classList.remove('on'); }
ui.addEventListener('pointerover', e => { const b = e.target.closest('[data-tip]'); if (b && e.pointerType === 'mouse') showTip(b); });
ui.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && e.target.closest('[data-tip]')) hideTip(); });
ui.addEventListener('focusin', e => { const b = e.target.closest('[data-tip]'); if (b && b.matches(':focus-visible')) showTip(b); });

// --- przyciski
const setSound = () => { meta.sound = !meta.sound; saveMeta(); A.unlock(); A.setSound(meta.sound); if (s && cur === 'play') hud(true); };
const ACT = {
  resume, new: b => { if (s && armed !== true) { armed = true; b.textContent = 'Na pewno? Obecna wyprawa przepadnie'; return; } start((Math.random() * 2 ** 32) >>> 0); },
  daily: b => { const d = new Date().toLocaleDateString('sv'); if (s && s.daily === d) return resume(); if (s && armed !== 'd') { armed = 'd'; b.textContent = 'Lot dnia zastąpi obecną wyprawę. Lecieć?'; return; } start(R.dailySeed(d), d); },
  passport, how, closehow: () => over('how', false), closepass: () => over('passport', false), back: () => over('menu', false),
  sound: () => { setSound(); menu(); }, saver: () => { meta.saver = !meta.saver; saveMeta(); world.saver(meta.saver); menu(); }, full: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => setTimeout(menu, 80)).catch(() => {}); },
  home: () => { over('menu', false); over('how', false); tok++; busy = intro = false; clearPv(); meterOff(); title(); }, shop: () => shop(), gate,
  reroll: () => { if (R.reroll(s)) { A.sfx.tear(); shop(true); } }, sell: () => { R.sell(s, ownSel); ownSel = -1; save(); A.sfx.coin(2); drawShop(); hideTip(); },
  again: () => { s = R.newRun((Math.random() * 2 ** 32) >>> 0); save(); route(); }, onward: () => { world.aurora(0); R.makeOffers(s); save(); route(); },
};
ui.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { hideTip(); return; } A.unlock();
  if (b.dataset.do) return ACT[b.dataset.do](b);
  if (b.dataset.fly) return choose(+b.dataset.fly);
  if (b.dataset.buy) { const i = +b.dataset.buy, it = s.shop.items[i]; if (R.buy(s, i)) { A.sfx.coin(3); A.sfx.magnet(2); save(); drawShop(); } else A.sfx.no(); return void it; }
  if (b.dataset.own) { ownSel = ownSel === +b.dataset.own ? -1 : +b.dataset.own; A.sfx.pick(); drawShop(); const n = $(`[data-own="${ownSel}"]`); n ? showTip(n) : hideTip(); return; }
  if (b.dataset.tip) return tipFor === b && e.pointerType !== 'mouse' ? hideTip() : showTip(b);
  if (b.id === 'bmenu') menu(); if (b.id === 'bsound') setSound(); if (b.id === 'bswap') swap(); if (b.id === 'bundo') takeBack(); if (b.id === 'bland' && !busy) land();
});

// --- mysz i palec na planszy
const cv = document.getElementById('scene'); let drag = null;
const cellAt = (x, y) => { const k = world.pick(x, y); return k && s.map[k] && R.canPlace(s, k) ? k : null; };
cv.addEventListener('pointerdown', e => {
  if (cur !== 'play' || busy) return; A.unlock(); hideTip(); const h = world.handAt(e.clientX, e.clientY);
  if (h >= 0) { choosePiece(h); drag = { x: e.clientX, y: e.clientY, moved: false }; cv.setPointerCapture(e.pointerId); return; }
  const k = cellAt(e.clientX, e.clientY); if (e.pointerType === 'mouse') { if (k && e.button === 0) put(k); return; }
  if (!k) return clearPv(); if (pv && pv.k === k) put(k); else preview(k);
});
cv.addEventListener('pointermove', e => {
  if (cur !== 'play' || busy) return; const mouse = e.pointerType === 'mouse';
  if (drag) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 12) drag.moved = true; if (drag.moved) { const k = cellAt(e.clientX, e.clientY - (mouse ? 0 : 58)); k ? preview(k) : clearPv(); } return; }
  if (!mouse) return; const h = world.handAt(e.clientX, e.clientY); if (h >= 0) { cv.style.cursor = 'pointer'; return clearPv(); }
  const k = cellAt(e.clientX, e.clientY); cv.style.cursor = k ? 'pointer' : 'default'; k ? preview(k) : clearPv();
});
const up = () => { if (!drag) return; const d = drag; drag = null; if (d.moved && pv) put(pv.k); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; clearPv(); });
addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('webglcontextrestored', () => location.reload()); // telefon uśpił grafikę: stan jest zapisany, więc wracamy od razu

// --- klawiatura
function steer(dx, dy) {
  const free = Object.keys(s.map).filter(k => R.canPlace(s, k)); if (!free.length) return; if (!pv) { const mid = free.map(k => [k, world.project(k, 0)]).sort((a, b) => Math.hypot(a[1].x - innerWidth / 2, a[1].y - innerHeight * 0.45) - Math.hypot(b[1].x - innerWidth / 2, b[1].y - innerHeight * 0.45)); return preview(mid[0][0]); }
  const o = world.project(pv.k, 0); let best = null; for (const k of free) { if (k === pv.k) continue; const p = world.project(k, 0), x = p.x - o.x, y = (p.y - o.y) * 1.3, a = x * dx + y * dy, off = Math.abs(x * dy - y * dx); if (a < 12) continue; const c = a + off * 1.9; if (!best || c < best.c) best = { k, c }; } if (best) preview(best.k);
}
addEventListener('keydown', e => {
  const ov = overlay(), key = e.key.toLowerCase();
  if (e.key === 'Escape') { if (ov) over(ov, false); else if (cur === 'play' || cur === 'shop' || cur === 'route') menu(); return; }
  if (key === 'm' && !e.ctrlKey) return setSound();
  if (ov || cur !== 'play' || busy) return; const arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
  if (key === 'z') { e.preventDefault(); takeBack(); } else if (e.ctrlKey || e.metaKey) return;
  else if (/^[1-4]$/.test(key)) choosePiece(+key - 1); else if (arrows[key]) { e.preventDefault(); steer(...arrows[key]); }
  else if ((key === 'enter' || key === ' ') && pv && !document.activeElement?.matches('button:focus-visible')) { e.preventDefault(); put(pv.k); } else if (key === 'w') swap(); else if (key === 'l' && starsShown > 0) land();
});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (cur === 'title') cabin(); }, 60); });

if (location.protocol === 'https:' && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
cabin(); titleMenu(); $('#title').classList.add('on');
requestAnimationFrame(() => setTimeout(() => {
  performance.mark('w0');
  try { world = createWorld(cv, { shots: location.hash === '#shots' }); } catch (e) { console.error(e); $('#title .menu').innerHTML = '<p class="sub">Ta przeglądarka nie ma włączonej grafiki 3D (WebGL). Otwórz grę w Chrome, Edge, Firefoksie albo Safari.</p>'; return; }
  performance.mark('w1'); world.onFrame = onFrame; A.setSound(meta.sound); if (meta.saver) world.saver(true);
  title(); requestAnimationFrame(() => cv.classList.add('on'));
  if (location.hash === '#shots') debug();
  if (queued) { const q = queued; queued = null; setTimeout(q, 60); }
}, 30));
const debug = () => { window.luna = { get s() { return s; }, set s(v) { s = v; save(); }, world, R, meta, saveMeta, route, enter, shop, land, end, title, show, put, preview, passport, how, menu, choosePiece, landed, CITY, MAGNETS }; };
