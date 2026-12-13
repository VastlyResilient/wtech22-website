/* wtech22 Heating and Cooling, "How your system works" (TEST DEMO, 2026-12-12). Ported from the Climate Home Solutions units page
   (climate-home-solutions/mockups/season/units/units.js, rounds 6-8): a wtech22 job photo dissolves into the film's first frame in place,
   a scroll-scrubbed "open" film, an "orbit" film you turn by dragging, then part labels with hairline leaders.
   Header, menu, dock and chat come from the site's own js/site.js and js/assist.js; this file runs only the unit chapters.
   Media come from ./img/films.json (<unit>-open / <unit>-orbit); see NOTES.md for the contract.
   Scroll is the playhead for every film; nothing is gated behind Reduce Motion. Only transform / opacity / clip-path move. */
(() => {
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const sm = t => t * t * (3 - 2 * t);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const root = document.documentElement;
const phoneMQ = matchMedia('(max-width: 860px)');
const E_SCRUB = 'cubic-bezier(.65,0,.35,1)';
const IMG = './img/';            /* this page's own media folder (films.json, frames, parts files) */
const MANIFEST = 'films.json';
const W8 = new Map(); /* last written value per element+property: skip unchanged writes */
const set = (el, prop, v) => { let k = W8.get(el); if (!k) W8.set(el, k = {}); if (k[prop] === v) return; k[prop] = v; el.style[prop] = v; };
const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };

/* (the header, its menu and the phone dock are the site's own: js/site.js) */

/* ---------- season: heating season (Oct-Apr) leads with furnace and boiler, cooling season with heat pump and mini split; ?season= overrides ---------- */
const qs = new URLSearchParams(location.search), mo = new Date().getMonth();
const season = qs.get('season') === 'cool' || qs.get('season') === 'heat' ? qs.get('season') : (mo >= 9 || mo <= 3 ? 'heat' : 'cool');
root.dataset.season = season;
if (season === 'cool') {
  const order = ['heatpump', 'minisplit', 'furnace', 'boiler'], box = $('#units'), idx = $('#uidx'), sub = $('#subnav');
  order.forEach((k, i) => { box.appendChild($('#' + k)); const li = $(`li[data-u="${k}"]`, idx); li.style.setProperty('--i', i); idx.appendChild(li); sub.appendChild($(`a[data-u="${k}"]`, sub)); });
}
$$('.unit').forEach((u, i) => { const n = String(i + 1).padStart(2, '0'); $('.u-num', u).textContent = n; $(`#uidx li[data-u="${u.id}"] em`).textContent = n; });

/* =====================================================================================================
   PART NOTES. The film's own part list comes from ./img/<unit>-parts.json (names + centres, named by films.json "parts");
   each name is matched here to one plain line on what the part does. These general teaching lines are the Climate Home
   Solutions page's sourced lines (climate-home-solutions/research/hvac-knowledge.md, IDs noted per line); nothing company-specific.
   ===================================================================================================== */
const NOTES = {
  furnace: {
    list: ['plenum', 'flue', 'inducer', 'exchanger', 'valve', 'burners', 'board', 'blower', 'filter', 'cabinet'],
    rules: [
      ['light', /status light|status lamp|\bled\b|indicator/i, 'Status light', 'Blinks a code when something is wrong. Write it down.'],   /* U17 */
      ['coil', /a\/c coil|coil box|cased coil|evaporator|\bcoil\b/i, 'A/C coil', 'The indoor half of your A/C: it cools the air in summer.'],   /* DOE central AC */
      ['sensor', /flame sensor/i, 'Flame sensor', 'Checks the flame is lit, or the gas shuts off.'],   /* U6c */
      ['switch', /pressure switch/i, 'Pressure switch', 'Checks the vent is pulling before any gas flows.'],   /* U6a */
      ['plenum', /plenum/i, 'Supply plenum', 'The box where warm air leaves the furnace for your ducts.'],
      ['inducer', /inducer|draft|vent(er)? (fan|motor)/i, 'Draft inducer', 'A small fan that pulls the exhaust out through the vent.'],   /* U6a, S10 */
      ['flue', /flue|exhaust|vent|pipe/i, 'Vent pipe', 'Carries the exhaust safely outside.'],
      ['valve', /gas valve|valve/i, 'Gas valve', "Lets gas through only when it's safe to light."],   /* U6b */
      ['exchanger', /exchanger/i, 'Heat exchanger', 'Heats your air without letting the exhaust mix in.'],   /* U10 */
      ['burners', /burner|ignit/i, 'Burners', 'A hot igniter lights the gas here, like a match.'],   /* U6b */
      ['board', /control|board|circuit/i, 'Control board', 'The brain: it runs each start-up step in order.'],   /* U6a-d */
      ['blower', /blower|circulat|fan|motor/i, 'Blower', 'A big fan that pushes warm air to every room.'],   /* U6d */
      ['filter', /filter/i, 'Air filter', 'Catches dust before the air reaches the blower.'],
      ['drain', /condensate|drain|trap/i, 'Condensate drain', 'Carries away the water a high-efficiency furnace makes.'],
      ['cabinet', /cabinet|panel|door|casing|cover|case|housing/i, 'Cabinet and doors', 'The outer case around the burners and the blower.'],
    ] },
  boiler: {
    list: ['frame', 'expansion', 'flue', 'burner', 'exchanger', 'plate', 'valves', 'pump', 'board', 'pipework', 'casing'],
    rules: [
      ['frame', /back frame|chassis|wall frame|mounting/i, 'Back frame', 'Hangs on the wall and holds every part in place.'],
      ['plate', /plate|hot water exchanger|dhw/i, 'Hot water heat exchanger', 'Heats your tap water when a hot tap is open.'],   /* B4, B6 */
      ['valves', /gas valve and divert|divert/i, 'Gas and diverter valves', 'Send gas to the burner, and heat to your taps or radiators.'],
      ['pipework', /pipework|isolation/i, 'Pipework', 'Gas and cold water in; heat and hot water out.'],   /* B3 */
      ['casing', /front casing|casing|cover|front|cabinet|case|housing/i, 'Front casing', 'The outer cover, with the screen and buttons you use.'],
      ['relief', /relief/i, 'Relief valve', 'Lets water out if the pressure climbs too high.'],   /* B10 */
      ['gauge', /gauge/i, 'Pressure gauge', 'Shows the water pressure. Glance at it once a month.'],   /* B9 */
      ['flue', /flue|exhaust|vent/i, 'Flue', 'Carries the exhaust safely outside.'],
      ['fan', /^fan$|combustion fan|fan assembly/i, 'Fan', 'Feeds air to the flame and pushes the exhaust out.'],   /* S41 */
      ['burner', /burner|fan|blower|combustion/i, 'Burner', 'Burns gas mixed with air to heat the water.'],
      ['exchanger', /exchanger/i, 'Heat exchanger', "Passes the flame's heat into the water."],
      ['pump', /pump|circulat/i, 'Pump', 'Moves hot water to your radiators and back.'],   /* B5 */
      ['expansion', /expansion|vessel|tank/i, 'Expansion tank', 'Gives the water room to grow as it heats up.'],   /* B10 */
      ['board', /control|display|board|electronic|pcb/i, 'Control board', 'Runs the heating or the hot water, one at a time.'],   /* B14 */
    ] },
  heatpump: {
    list: ['guard', 'blade', 'motor', 'top', 'cabinet', 'coil', 'compressor', 'reversing', 'service', 'base'],
    rules: [
      ['guard', /guard|grille|grill/i, 'Fan guard', 'Keeps hands and sticks out of the fan.'],
      ['blade', /blade/i, 'Fan blade', 'Pulls outside air through the coil.'],
      ['motor', /fan motor|motor/i, 'Fan motor', 'Spins the fan. It stops during a defrost.'],   /* F2 */
      ['spanel', /service panel|access panel|control panel/i, 'Service panel', 'Comes off so a technician can reach the wiring.'],
      ['service', /service valve/i, 'Service valves', 'Where the copper pipes to your house connect.'],   /* H27 lines */
      ['reversing', /reversing/i, 'Reversing valve', 'Flips the unit between heating and cooling.'],   /* H11 */
      ['compressor', /compressor/i, 'Compressor', 'The heart: it pumps the refrigerant that carries the heat.'],   /* H9 */
      ['coil', /coil|fins|exchanger/i, 'Outdoor coil', 'Pulls heat from outside air in winter. Frost forms here.'],   /* H8, F1 */
      ['top', /top panel|top cover|lid/i, 'Top panel', 'Closes the top of the unit around the fan.'],
      ['base', /base|\bpan\b|pad/i, 'Base pan and pad', 'Holds the unit level and off the ground.'],
      ['fan', /fan/i, 'Fan', 'Pulls outside air through the coil.'],   /* S53 */
      ['board', /control|board|defrost/i, 'Control board', 'Starts a defrost when frost builds up.'],   /* S5 */
      ['lines', /line|pipe|copper|refrigerant/i, 'Refrigerant lines', 'Carry the refrigerant to and from the house.'],
      ['cabinet', /cabinet|panel|louv|casing|case|housing/i, 'Cabinet', 'Protects the coil and lets the air through.'],
    ] },
  minisplit: {
    list: ['chassis', 'louvre', 'blower', 'motor', 'coil', 'board', 'filters', 'panel'],
    rules: [
      ['chassis', /chassis|back frame|drain pan/i, 'Back and drain pan', 'Holds the parts; its pan catches water for the drain.'],   /* M6 */
      ['filters', /filter/i, 'Air filters', 'Catch dust. Rinse them every 2 weeks.'],   /* M7 */
      ['coil', /coil|exchanger|evaporator/i, 'Indoor coil', 'Heats or cools the air passing through it.'],   /* M4 */
      ['motor', /fan motor|motor/i, 'Fan motor', 'Spins the blower wheel.'],
      ['blower', /blower|wheel|fan/i, 'Blower wheel', 'Spins to pull room air in and push it out.'],   /* M4 */
      ['louvre', /louv|vane|flap|deflector/i, 'Louvre', 'Swings to point the air where you want it.'],   /* M4 */
      ['board', /control|board|display|pcb|electronic/i, 'Control board', 'The brain: it runs the unit and lights the status lamp.'],
      ['drain', /drain|\bpan\b|condensate|hose/i, 'Drain hose', 'Carries the water from the coil outside.'],   /* M6 */
      ['outdoor', /outdoor|compressor|condens/i, 'Outdoor unit', 'Moves the heat in or out, and defrosts in winter.'],
      ['lines', /line|pipe|copper|refrigerant/i, 'Refrigerant lines', 'Carry the refrigerant between the wall unit and outdoors.'],   /* M5 */
      ['panel', /panel|front|cover|casing|case|housing/i, 'Front panel', 'Lifts up so you can reach the filters.'],
    ] },
};
const noteFor = (unit, name) => { const r = NOTES[unit].rules.find(r => r[1].test(name)); return r ? r[3] : ''; };
function fillList(u, parts) {
  const items = parts || NOTES[u.key].list.map(k => { const r = NOTES[u.key].rules.find(r => r[0] === k); return { name: r[2], line: r[3] }; });
  u.plist.innerHTML = items.map(p => `<li><span><b>${esc(p.name)}</b>${p.line ? `<span>${esc(p.line)}</span>` : ''}</span></li>`).join('');
}


/* =====================================================================================================
   UNITS: one pinned stage per system, two films read from ./img/films.json at runtime.
   1. OPEN  (<unit>-open): scrubbed by scroll. The camera eases round while the cabinet opens and the inside starts working.
   2. ORBIT (<unit>-orbit, starts on the open film's last frame): continues the scroll, and can be turned either way by
      dragging sideways on the stage (touch-action: pan-y, so a vertical swipe always scrolls), with eased momentum and no snapping,
      or with the arrow keys when the stage has focus.
   A provisional open entry (n: 1) shows keys.start (keys.mStart on portrait screens) dissolving into keys.end (keys.mEnd), so the page
   always works; the orbit needs a real open film and a real orbit film (n > 1), so until both exist there is nothing to turn and the hint says so.
   ===================================================================================================== */
/* Round 8 timeline (fractions of the stage's travel):
   0-0.03 the job photo holds · 0.03-0.085 it dissolves into frame 0 in the same window · 0.09-0.14 that window grows into the stage
   0.14-0.40 the open film · 0.40-0.44 phones: the unit eases aside to make room · 0.45-0.66 the labels come in one by one and stay
   0.70-0.765 phones: labels leave, the unit returns to full size · 0.76-0.97 the orbit film (and drag to turn) */
const PHOTO_A = 0.03, PHOTO_B = 0.085, CARD_A = 0.09, CARD_B = 0.14;
const OPEN_START = 0.14, OPEN_END = 0.40, ROOM_END = 0.44;
const LAB_START = 0.45, LAB_END = 0.66, LAB_OUT = 0.70, BACK_A = 0.725, BACK_B = 0.765;
const ORBIT_START = 0.76, ORBIT_END = 0.97;
const BAND = 0.035;               /* scrolling back up into the open film after a turn: the turned frame fades into the open film over this band */
const SENS = 0.95;                /* a drag across the whole stage turns through ~1.05 of the orbit film */
const mkFilm = () => ({ spec: null, n: 0, frames: [], loaded: 0, setId: 0, base: 'idle', hd: 'idle', kind: 'd', frame: -1 });
const U = $$('.unit').map(sec => {
  const wrap = $('.u-film', sec), stage = $('.u-stage', sec), can = $('canvas', stage);
  return Object.assign(mkFilm(), { key: sec.dataset.unit, sec, film: wrap, stage, inner: $('.u-in', stage), cam: $('.u-cam', stage), light: $('.u-light', stage),
    hint: $('.u-hint', stage), hintA: $('.u-hint .ha', stage), hintB: $('.u-hint .hb', stage), can, ctx: can.getContext('2d'), calls: $('.u-calls', stage),
    tag: $('.u-tag', stage), block: $('.u-parts', sec), plist: $('.plist', sec), name: '', gen: 0, B: null, endImg: null, endKind: 'd',
    job: $('.u-job', stage), jobF: $('.u-job__f', stage), jobImg: $('.u-job img', stage), cap: $('.u-job figcaption', stage),
    lead: $('.u-lead', sec), leadWrap: $('.u-leadwrap', sec), q: 0, side: null, card: null, cardKey: '',
    parts: null, partsState: 'idle', co: [], lastKey: '', top: 0, R: 1, H: 1, SW: 1, SH: 1, dpr: 1,
    d: 0, dT: 0, v: 0, p: 0, t: 0, turnable: false, dragging: false, loop: false });
});
U.forEach(u => fillList(u, null));

const fmt = (pat, i) => pat.replace(/%0(\d+)d/, (m, w) => String(i).padStart(+w, '0')).replace('%d', String(i));
const WEBP = new Promise(res => { const t = new Image(); t.onload = () => res(t.width > 0); t.onerror = () => res(false);
  t.src = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'; });
let useWebp = true, manifest = null, portrait = innerHeight > innerWidth, loading = false;
const probe = { rm: matchMedia('(prefers-reduced-motion: reduce)').matches, draws: 0, worst: 0, units: {} };

const loadImg = src => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => res(im)); im.onerror = () => res(null); im.src = src; });
/* coarse to fine: first and last, every 4th, every 2nd, then the rest (6 in flight). f is the unit itself (open film) or u.B (orbit film) */
async function loadSet(u, f, hd) {
  const id = hd ? f.setId : ++f.setId, sp = f.spec;
  if (!hd) { f.frames = new Array(f.n); f.loaded = 0; }
  const folder = hd ? (portrait ? sp.hd.m : sp.hd.d) : (portrait ? sp.m : sp.d);
  const pat = hd ? sp.hd.pattern : (useWebp && sp.webpPattern ? sp.webpPattern : sp.pattern || 'f%03d.jpg');
  const N = f.n, done = new Set();
  /* the frame on screen first, so an HD swap never shows a lower frame */
  const first = clamp(f.frame, 0, N - 1) | 0;
  for (const st of [N, 4, 2, 1]) {
    const q = []; if (st === N) { q.push(0, N - 1); if (hd) q.unshift(first); } else for (let i = 0; i < N; i += st) q.push(i);
    const todo = q.filter(i => !done.has(i)); todo.forEach(i => done.add(i));
    for (let k = 0; k < todo.length; k += 6) {
      if (id !== f.setId) return false;
      await Promise.all(todo.slice(k, k + 6).map(i => loadImg(IMG + folder + '/' + fmt(pat, i)).then(im => { if (im && id === f.setId) { if (!f.frames[i]) f.loaded++; f.frames[i] = im; u.lastKey = ''; if (f === u && i === N - 1 && !u.endImg) layoutUnit(u); kick(); } })));
    }
  }
  return id === f.setId;
}
const near = (f, i) => { const fr = f.frames; if (fr[i]) return fr[i]; for (let d = 1; d < f.n; d++) { if (fr[i - d]) return fr[i - d]; if (fr[i + d]) return fr[i + d]; } return null; };
function releaseFilm(f) { if (!f || f.base === 'idle') return; f.setId++; f.frames = []; f.loaded = 0; f.base = 'idle'; f.hd = 'idle'; }
function release(u) { if (u.base === 'idle') return; releaseFilm(u); releaseFilm(u.B); u.endImg = null; u.lastKey = ''; }

/* part positions: fractions of the 16:9 exploded end frame. Accepts [{name,x,y}], {parts:[...]}, centre/center:[x,y], cx/cy, optional at (0-1 of the film), m:[x,y] for the phone frame */
function parseParts(j) {
  const arr = Array.isArray(j) ? j : (j && (j.parts || j.items)) || [];
  return arr.map(p => { const c = p.centre || p.center || p.c || p.pos || [p.x ?? p.cx, p.y ?? p.cy];
    const name = String(p.name || p.label || p.part || '').trim(); if (!name || !isFinite(c[0]) || !isFinite(c[1])) return null;
    return { name: name.charAt(0).toUpperCase() + name.slice(1), x: +c[0], y: +c[1], at: isFinite(p.at) ? +p.at : (isFinite(p.frame) && j.n ? p.frame / (j.n - 1) : null), m: Array.isArray(p.m) ? p.m.map(Number) : null, line: p.line || p.note || '' };
  }).filter(Boolean);
}
function wantParts(u) {
  if (u.partsState !== 'idle' || !u.spec) return;
  /* the parts of the open film's last frame: the file films.json names in "parts" (none named: no labels, only the list for screen readers) */
  const sp = u.spec, url = sp.parts ? IMG + sp.parts : null;
  if (!url) { u.partsState = 'none'; return; }
  u.partsState = 'loading';
  fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null).then(j => {
    const ps = j ? parseParts(j) : [];
    u.partsState = ps.length ? 'done' : 'none';
    if (j && j.phone) u.phone = j.phone;
    /* truth: the sourced line for that part wins; the file's own line is used only for a part with no sourced line */
    if (ps.length) { ps.forEach(p => { const n = noteFor(u.key, p.name); if (n) p.line = n; }); u.parts = ps; buildCallouts(u); fillList(u, ps); layoutUnit(u); }
    showList(u); kick();
  });
}
/* round 8: the parts list is for screen readers only (the labels on the stage carry the same words for the eye), so it never changes the layout */
function showList() {}

function buildCallouts(u) {
  u.calls.innerHTML = ''; u.co = u.parts.map((p, i) => {
    const el = document.createElement('div'); el.className = 'co';
    el.innerHTML = `<i class="co__lead"></i><i class="co__dot"></i><div class="co__lab"><b>${esc(p.name)}</b>${p.line ? `<span>${esc(p.line)}</span>` : ''}</div>`;
    u.calls.appendChild(el);
    return { p, i, el, dot: $('.co__dot', el), lead: $('.co__lead', el), lab: $('.co__lab', el), x: 0, y: 0, vis: false, ang: 0, len: 0 };
  });
}

function placeLead(u, c, ax, ay) {
  c.len = Math.hypot(ax - c.x, ay - c.y); c.ang = Math.atan2(ay - c.y, ax - c.x) * 180 / Math.PI;
  c.el.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px)`;
  c.lead.style.width = c.len.toFixed(1) + 'px';
  c.lab.style.left = (c.lx - c.x).toFixed(1) + 'px'; c.lab.style.top = (c.ly - c.y).toFixed(1) + 'px';
  c.el.classList.toggle('dk', lumAt(u, c.lx + c.w / 2, c.ly + c.h / 2) < 0.5);
  W8.delete(c.dot); W8.delete(c.lead); W8.delete(c.lab);
}
function layoutRows(u, on, W, H, top, bot, mg) {
  const ys = on.map(c => c.y).sort((a, b) => a - b), ymid = ys[Math.floor((ys.length - 1) / 2)];
  const up = on.filter(c => c.y <= ymid), dn = on.filter(c => c.y > ymid);
  const yTop = Math.min(...on.map(c => c.y)), yBot = Math.max(...on.map(c => c.y));
  for (const [row, list] of [['t', up], ['b', dn]]) {
    if (!list.length) continue;
    list.forEach(c => { c.lab.style.maxWidth = '200px'; c.w = c.lab.offsetWidth; c.h = c.lab.offsetHeight; });
    const hMax = Math.max(...list.map(c => c.h));
    /* the row sits in the clear band above (or below) the parts, halfway to the frame edge */
    const ly = row === 't' ? Math.max(top, Math.min(yTop - 70 - hMax, (top + yTop - hMax) / 2)) : Math.min(bot - hMax, Math.max(yBot + 60, (yBot + bot - hMax) / 2));
    list.sort((a, b) => a.x - b.x);
    let prev = mg - 18;
    list.forEach(c => { c.lx = Math.max(c.x - c.w / 2, prev + 18); prev = c.lx + c.w; });
    if (prev > W - mg) { let lim = W - mg; for (let k = list.length - 1; k >= 0; k--) { const c = list[k]; c.lx = Math.min(c.lx, lim - c.w); lim = c.lx - 18; } }
    list.forEach(c => {
      c.side = row; c.el.className = 'co ' + row; c.ly = row === 't' ? ly + hMax - c.h : ly;
      placeLead(u, c, c.lx + c.w / 2, row === 't' ? c.ly + c.h + 6 : c.ly - 6);
    });
  }
}
/* cover-fit of an image into the stage, in CSS pixels */
/* the phone frame's window into the 16:9 frame: parts.json "phone" {mode: window|letterbox, x0, w, bandHeight}, or the manifest's mwin [x0, w] */
/* (also films.json's own "phone": "letterbox" + "letterbox": {x0, w}: a 16:9 band scaled to the 9:16 width is 0.3164 / w of its height) */
const phoneWin = u => { const sp = u.spec || {}, lb = sp.phone === 'letterbox' && sp.letterbox;
  const ph = u.phone || (lb && isFinite(lb.x0) && isFinite(lb.w) && { mode: 'letterbox', x0: +lb.x0, w: +lb.w, bandHeight: (9 / 16) * (9 / 16) / +lb.w })
    || (sp.mwin && { mode: 'window', x0: Array.isArray(sp.mwin) ? sp.mwin[0] : sp.mwin.x, w: Array.isArray(sp.mwin) ? sp.mwin[1] : sp.mwin.w });
  return ph && isFinite(ph.x0) && isFinite(ph.w) ? ph : null; };
/* where an image sits on the stage (CSS px). Frames are cover-fitted in their own shape. A 16:9 still on a portrait screen is
   placed as the phone film frames are cut (the same window, or the letterboxed band), so the still and the film line up. */
function baseBox(u, im, kind) {
  const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, W = u.SW, H = u.SH, ph = phoneWin(u);
  if (kind === 'd' && portrait && ph) {
    const ww = ph.w * iw, wh = ph.mode === 'letterbox' && ph.bandHeight ? ih / ph.bandHeight : ih, wx = ph.x0 * iw, wy = (ih - wh) / 2;
    const s = Math.max(W / ww, H / wh); return fitted(u, kind, { s, iw, ih, ox: (W - ww * s) / 2 - wx * s, oy: (H - wh * s) / 2 - wy * s, band: wh > ih });
  }
  /* a letterboxed phone frame (the whole unit in a band, backdrop padded above and below): fit its width, so a phone narrower
     than 9:16 never crops the unit's sides; any gap above and below is the frame's own backdrop colour (edgeFill) */
  if (kind === 'm' && ph && ph.mode === 'letterbox') { const s = W / iw; return fitted(u, kind, { s, iw, ih, ox: 0, oy: (H - ih * s) / 2, band: ih * s < H - 0.5 }); }
  const s = Math.max(W / iw, H / ih); return fitted(u, kind, { s, iw, ih, ox: (W - iw * s) / 2, oy: (H - ih * s) / 2 });
}
/* round 8, portrait screens: while the labels read (q = 1) the m frame is drawn smaller and to one side (u.side, its drawn rect in CSS px),
   so the labels can stack in a column beside the unit; q eases 0 -> 1 -> 0 with the scroll, so the unit glides there and back */
function coverBox(u, im, kind = 'd', q = u.q || 0) {
  const b = baseBox(u, im, kind), S = u.side;
  if (!S || S.kind !== kind || q <= 0) return b;
  const s1 = S.w / b.iw, L = (a, c) => a + (c - a) * q;
  return { s: L(b.s, s1), iw: b.iw, ih: b.ih, ox: L(b.ox, S.x), oy: L(b.oy, S.y), band: true };
}
/* frame sizes by kind: only the shape matters for placement, so layout never waits for an image */
const dimsOf = kind => kind === 'm' ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
/* where the unit stands (left, right, top, bottom as fractions of the frame) in each open film's first and last frame:
   films.json "box": {d: {f0, end}, m: {f0, end}}, measured once on the HD frames by an edge scan (qa/bbox.py, the same scan as
   boxOf below), so the photo window and the label layout are known before any frame loads. A new film: run qa/bbox.py again.
   No box: the photo window uses a centred default and the labels fall back to scanning the loaded end frame. */
const frac0 = (u, kind, which) => { const b = u.spec && u.spec.box; return (b && b[kind] && Array.isArray(b[kind][which]) && b[kind][which].length === 4 && b[kind][which]) || null; };
/* the film is drawn a touch smaller, anchored at the bottom centre, when its top part would sit under the header and sub-nav */
function fitted(u, kind, b) {
  const k = u.fit && u.fit[kind]; if (!k || k >= 1) return b;
  const W = u.SW, H = u.SH; return { s: b.s * k, iw: b.iw, ih: b.ih, ox: W / 2 + (b.ox - W / 2) * k, oy: H + (b.oy - H) * k, k, band: b.band };
}
/* a part's position as fractions of the image of that kind (the m frames are the phone window) */
function fracFor(u, p, kind) {
  if (kind !== 'm') return [p.x, p.y];
  if (p.m) return p.m;
  const ph = phoneWin(u); if (!ph) return null;
  return [(p.x - ph.x0) / ph.w, ph.mode === 'letterbox' && ph.bandHeight ? 0.5 + (p.y - 0.5) * ph.bandHeight : p.y];
}
function computeFit(u) {
  u.fit = {}; if (!u.parts) return;
  const safe = phoneMQ.matches ? 150 : 168;
  const kinds = [[u.kind, dimsOf(u.kind)], [u.endKind || 'd', u.endImg]];
  for (const [kind, im] of kinds) {
    if (!im || u.fit[kind] !== undefined) continue;
    u.fit[kind] = 1; const b = coverBox(u, im, kind, 0);
    let ymin = Infinity; u.parts.forEach(p => { const f = fracFor(u, p, kind); if (f && f[0] > 0 && f[0] < 1) ymin = Math.min(ymin, b.oy + f[1] * b.ih * b.s); });
    u.fit[kind] = ymin < safe ? Math.max(0.8, (u.SH - safe) / Math.max(1, u.SH - ymin)) : 1;
  }
}
/* where a part (fractions of the 16:9 end frame) lands on screen, for the image actually drawn; null if it can't be known */
function partXY(u, p) {
  const kind = u.endImg ? u.endKind : u.kind, im = u.endImg || dimsOf(kind), b = coverBox(u, im, kind);
  const f = fracFor(u, p, kind); if (!f) return null; const [fx, fy] = f;
  return { x: b.ox + fx * b.iw * b.s, y: b.oy + fy * b.ih * b.s };
}
/* callouts: a plain point on the part, a hairline leader to the label, the name and one plain sentence. Placed once per layout, never per scroll.
   Round 8: every screen shows the sentence beside the part (no numbered points, no list to match); portrait screens use the side column below. */
function layoutUnit(u) {
  const q0 = u.q; u.q = 0;
  computeFit(u); u.lastKey = '';
  if (u.tag) { const r = u.tag.getBoundingClientRect(), sr = u.stage.getBoundingClientRect(); u.tag.classList.toggle('dk', lumAt(u, r.left - sr.left + 30, r.top - sr.top + r.height / 2) < 0.5); }
  /* the hint reads on the first frame (where it shows): light or dark lettering from the frame under it */
  if (u.hint) { const r = u.hint.getBoundingClientRect(), sr = u.stage.getBoundingClientRect(); u.hint.classList.toggle('dk', lumAt(u, u.SW / 2, r.top - sr.top + r.height / 2, true) < 0.5); }
  u.side = null;
  placeCard(u);
  if (!u.co.length) { u.q = q0; return; }
  u.co.forEach(c => { c.dot.textContent = ''; c.lab.style.width = ''; c.el.classList.remove('sm', 'il'); });
  if (u.kind === 'm' && sideLayout(u, 'm')) { orderCalls(u); u.q = q0; return; }
  u.rows = false; layoutAround(u);
  /* no clean column beside the unit on a wide but short screen: the unit steps aside for the labels, as on phones (rows above and below stay the last resort) */
  if (u.rows) { u.co.forEach(c => { c.lab.style.maxWidth = ''; }); if (!sideLayout(u, u.kind)) layoutAround(u); }
  orderCalls(u); u.q = q0;
}
/* the order the labels come in: top to bottom as they sit on the screen, so the stack builds downwards */
function orderCalls(u) {
  const on = u.co.filter(c => c.ok).sort((a, b) => (a.ly - b.ly) || (a.lx - b.lx));
  u.co.forEach(c => { c.ord = 0; }); on.forEach((c, i) => { c.ord = i; }); u.nOn = on.length;
}
/* the visible bottom of the stage (a phone's toolbars cover the bottom of the 100lvh stage) and the bottom of the sticky sub-nav */
const svhEl = document.createElement('div'); svhEl.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
document.body.appendChild(svhEl);
/* phones: the site's own call / book dock (.dock, js/site.js) sits over the bottom of the stage, so labels stop above it */
const dockEl = $('.dock');
const dockH = () => { if (!dockEl || !phoneMQ.matches) return 0; const cs = getComputedStyle(dockEl); return cs.display === 'none' ? 0 : dockEl.offsetHeight + (parseFloat(cs.bottom) || 0) + 8; };
const visH = u => Math.min(u.SH, svhEl.offsetHeight || u.SH) - dockH();
const subBottom = () => { const cs = getComputedStyle(sub); return (parseFloat(cs.top) || 0) + sub.offsetHeight; };

/* THE JOB PHOTO sits exactly where the unit stands in the film's first frame (a rounded window round it), and the chapter's
   headline sits beside it on wide screens. On narrow and portrait screens the headline stays above the stage (in the page). */
const leadFlow = () => phoneMQ.matches || portrait || innerWidth < 1000;
const camBase = u => phoneMQ.matches ? { s: 1.045, ty: 0.015 * u.SH } : { s: 1.09, ty: 0.025 * u.SH };
let building = false;
function placeCard(u) {
  if (!u.job) return;
  const W = u.SW, H = u.SH, kind = u.kind, cb = camBase(u), ox = W * 0.5, oy = H * 0.62, inStage = u.lead.parentNode === u.inner;
  const toS = (x, y) => [ox + (x - ox) * cb.s, oy + (y - oy) * cb.s + cb.ty];
  const b = coverBox(u, dimsOf(kind), kind, 0), f = frac0(u, kind, 'f0') || [0.36, 0.64, 0.22, 0.86];
  const p0 = toS(b.ox + f[0] * b.iw * b.s, b.oy + f[2] * b.ih * b.s), p1 = toS(b.ox + f[1] * b.iw * b.s, b.oy + f[3] * b.ih * b.s);
  const ucx = (p0[0] + p1[0]) / 2, ucy = (p0[1] + p1[1]) / 2, ubw = p1[0] - p0[0];
  let x, y, w, h, dx = 0;
  if (!inStage) {
    const top = subBottom() + 14, bot = visH(u) - 96, mg = 16;
    w = Math.min(W * 0.8, W - 2 * mg, 520); h = Math.min(w * 1.25, bot - top);
    x = clamp(ucx - w / 2, mg, W - mg - w); y = clamp(ucy - h / 2, top, Math.max(top, bot - h));
  } else {
    const top = Math.max(118, subBottom() + 16), bot = H - 112, mg = Math.max(Math.round(W * 0.045) + 10, Math.round(W * 0.06));
    h = Math.min(H * 0.68, bot - top); w = Math.min(W * 0.46, Math.max(h * 0.8, ubw * 1.1));
    x = clamp(ucx - w / 2, mg, W - mg - w); y = clamp(ucy - h / 2, top, bot - h);
    /* the headline goes on the side with more room; if that is still tight, the camera starts a little to the other side
       (it glides back to centre as the unit opens, part of the same dolly) */
    const need = Math.min(560, Math.max(380, W * 0.3)) + 56, roomL = x - mg, roomR = W - mg - (x + w), left = roomL >= roomR;
    let room = left ? roomL : roomR;
    if (room < need) { dx = (left ? 1 : -1) * Math.max(0, Math.min(need - room, left ? roomR : roomL)); x += dx; room += Math.abs(dx); }
    const lw = Math.max(260, Math.min(560, room - 56));
    u.lead.style.width = lw + 'px';
    const lh = u.lead.offsetHeight, lx = left ? Math.max(mg, x - 56 - lw) : x + w + 56, ly = clamp(y + h / 2 - lh / 2, 130, Math.max(130, H - 100 - lh));
    u.lead.style.left = lx.toFixed(1) + 'px'; u.lead.style.top = ly.toFixed(1) + 'px';
  }
  u.camDX = dx;
  /* back from the screen into the camera's own (untransformed) space, where the photo and the canvas live */
  const L = { x: ox + (x - ox - dx) / cb.s, y: oy + (y - oy - cb.ty) / cb.s, w: w / cb.s, h: h / cb.s };
  u.card = L;
  u.job.style.left = L.x.toFixed(1) + 'px'; u.job.style.top = L.y.toFixed(1) + 'px'; u.job.style.width = L.w.toFixed(1) + 'px'; u.job.style.height = L.h.toFixed(1) + 'px';
  const key = [L.x, L.y, L.w, L.h, dx].map(v => Math.round(v)).join(',');
  if (u.cardKey && key !== u.cardKey && !building) needBuild = true;
  u.cardKey = key;
}

/* the order of one column of labels: every order is tried (up to 7 labels, Heap's algorithm) and the one whose straight leaders
   cross least, then stay most level, wins. Each label sits as close to level with its part as the ones above it allow, and the
   column is pushed up from the bottom if it runs over. ideal(c) = the label top that would put it level with its part. */
function orderColumn(list, ax, top, bot, gap, ideal, ay) {
  const stack = ord => {
    let prev = top - gap; const ly = ord.map(c => { const v = Math.max(ideal(c), prev + gap); prev = v + c.h; return v; });
    if (prev > bot) { let lim = bot; for (let k = ord.length - 1; k >= 0; k--) { ly[k] = Math.min(ly[k], lim - ord[k].h); lim = ly[k] - gap; } }
    if (ly.length && ly[0] < top) { const d = top - ly[0]; for (let k = 0; k < ly.length; k++) ly[k] += d; }
    return ly;
  };
  const cross = (p1, p2, p3, p4) => { const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    return d(p1, p2, p3) * d(p1, p2, p4) < 0 && d(p3, p4, p1) * d(p3, p4, p2) < 0; };
  const cost = (ord, ly) => { let k = 0, len = 0; const seg = ord.map((c, i) => [[c.x, c.y], [ax, ly[i] + ay]]);
    for (let i = 0; i < seg.length; i++) { len += Math.abs(seg[i][1][1] - seg[i][0][1]); for (let j = i + 1; j < seg.length; j++) if (cross(seg[i][0], seg[i][1], seg[j][0], seg[j][1])) k++; }
    return k * 1e5 + len; };
  let bestOrd = list.slice().sort((a, b) => a.y - b.y), bestLy = stack(bestOrd), bestC = cost(bestOrd, bestLy);
  if (list.length <= 7) {
    const A = bestOrd.slice(), n = A.length, cc = new Array(n).fill(0);
    let i = 0; while (i < n) { if (cc[i] < i) { const j = i % 2 ? cc[i] : 0; [A[j], A[i]] = [A[i], A[j]]; const ly = stack(A), co = cost(A, ly); if (co < bestC - 1e-6) { bestC = co; bestOrd = A.slice(); bestLy = ly; } cc[i]++; i = 0; } else { cc[i] = 0; i++; } }
  }
  return { ord: bestOrd, ly: bestLy };
}

/* PORTRAIT SCREENS: the unit steps to one side and the labels stack in one column beside it, each with a straight hairline to its part.
   The column width is chosen to make the unit as big as possible while every label still fits on screen (between the sub-nav and the
   visible bottom); the label order is chosen so no two leaders cross. */
function sideLayout(u, kind) {
  const W = u.SW, wide = kind !== 'm', top = Math.max(wide ? 150 : 0, subBottom() + 16), bot = visH(u) - (wide ? 96 : 44), gap = 10, D = dimsOf(kind), sm0 = wide ? Math.round(W * 0.045) + 10 : 14, lg = wide ? 40 : 18;
  const bb = frac0(u, kind, 'end') || (near(u, u.n - 1) && boxOf(near(u, u.n - 1))); if (!bb) return false;
  const full = coverBox(u, D, kind, 0);
  const bw = (bb[1] - bb[0]) * D.width, bh = (bb[3] - bb[2]) * D.height;
  /* the column goes on the side where most of the parts are */
  const fx = u.co.map(c => fracFor(u, c.p, kind)).filter(Boolean);
  if (!fx.length) return false;
  const meanX = fx.reduce((a, f) => a + f[0], 0) / fx.length, right = meanX >= (bb[0] + bb[1]) / 2 - 0.12 * (bb[1] - bb[0]);
  u.co.forEach(c => { c.el.style.display = ''; c.el.classList.add('il'); });
  let best = null;
  for (const small of [false, true]) {
    u.co.forEach(c => c.el.classList.toggle('sm', small));
    const c0 = wide ? 230 : Math.max(126, Math.round(W * 0.33)), c1 = wide ? 340 : Math.round(W * 0.6);
    for (let cw = c0; cw <= c1; cw += 6) {
      const hs = u.co.map(c => { c.lab.style.maxWidth = 'none'; c.lab.style.width = cw + 'px'; return c.lab.offsetHeight; });
      const tot = hs.reduce((a, h) => a + h + gap, -gap), boxW = W - (wide ? sm0 : 10) - sm0 - cw - lg;
      const s = Math.min(boxW / bw, (bot - top) / bh, full.s * 1.15);
      const cand = { cw, s, hs, small, over: Math.max(0, tot - (bot - top)) };
      if (!best || (cand.over < best.over - 0.5) || (cand.over <= best.over + 0.5 && cand.s > best.s + 1e-4)) best = cand;
    }
    if (best && best.over === 0) break;
  }
  const { cw, s, hs } = best;
  u.co.forEach((c, i) => { c.el.classList.toggle('sm', best.small); c.lab.style.width = cw + 'px'; c.w = cw; c.h = hs[i]; });
  const colX = right ? W - sm0 - cw : sm0, box = right ? [wide ? sm0 : 10, W - sm0 - cw - lg] : [sm0 + cw + lg, W - (wide ? sm0 : 10)];
  const uw = bw * s, uh = bh * s, ux = (box[0] + box[1] - uw) / 2, uy = (top + bot - uh) / 2;
  u.side = { kind, x: ux - bb[0] * D.width * s, y: uy - bb[2] * D.height * s, w: D.width * s };
  u.q = 1;
  const on = [];
  u.co.forEach(c => { const xy = partXY(u, c.p); c.ok = !!xy; c.el.style.display = c.ok ? '' : 'none'; if (c.ok) { c.x = xy.x; c.y = xy.y; on.push(c); } });
  if (!on.length) return true;
  const ax = right ? colX - 8 : colX + cw + 8;
  const { ord: bestOrd, ly: bestLy } = orderColumn(on, ax, top, bot, gap, c => c.y - 9, 9);
  bestOrd.forEach((c, i) => {
    c.side = right ? 'r' : 'l'; c.el.className = 'co il ' + c.side + (best.small ? ' sm' : '');
    c.lx = colX; c.ly = bestLy[i];
    placeLead(u, c, ax, c.ly + 9);
  });
  return true;
}

/* LANDSCAPE SCREENS (desktop): label columns beside the unit, or rows above and below it when no column fits (round 7 layout) */
function layoutAround(u) {
  const W = u.SW, H = u.SH, ph = phoneMQ.matches, top = ph ? 146 : 160, bot = H - (ph ? 40 : 130), off = ph ? 26 : 56, mg = Math.round(W * 0.045) + 10, gap = ph ? 6 : 12;
  const on = [];
  u.co.forEach(c => {
    const xy = partXY(u, c.p);
    c.ok = !!xy && xy.x > 12 && xy.x < W - 12 && xy.y > top - 20 && xy.y < H - 30;
    c.el.style.display = c.ok ? '' : 'none'; if (!c.ok) return;
    c.x = xy.x; c.y = xy.y; on.push(c);
  });
  if (!on.length) return;
  /* round 8: on a short screen a wider label (fewer lines) is tried before the labels go to rows above and below the unit */
  const widths = ph ? [180] : [220, 280, 330];
  const measure = mw => on.forEach(c => { c.lab.style.maxWidth = mw + 'px'; c.w = c.lab.offsetWidth; c.h = c.lab.offsetHeight; });
  for (const mw of widths) { measure(mw); if (layoutCols(u, on, false)) return; }
  /* nothing fits cleanly: the round 7 behaviour at the first width (columns pushed up from the bottom, or rows) */
  measure(widths[0]); layoutCols(u, on, true);
}
function layoutCols(u, on, last) {
  const W = u.SW, H = u.SH, ph = phoneMQ.matches, top = ph ? 146 : 160, bot = H - (ph ? 40 : 96), off = ph ? 26 : 56, mg = Math.round(W * 0.045) + 10, gap = ph ? 6 : 12;
  /* half the parts (left to right) label on the left, half on the right */
  const byX = on.slice().sort((a, b) => a.x - b.x), half = Math.ceil(byX.length / 2);
  let L = byX.slice(0, half), R = byX.slice(half);
  const offC = ph ? off : Math.max(off, W * 0.075);
  /* desktop: the columns sit outside the whole unit as the end frame shows it (open doors and panels included), not just outside the points */
  const bx = ph ? null : boxPx(u);
  const edgeOf = (side, list) => side === 'l' ? Math.min(Math.min(...list.map(c => c.x)) - offC, bx ? bx[0] - 30 : Infinity) : Math.max(Math.max(...list.map(c => c.x)) + offC, bx ? bx[1] + 30 : -Infinity);
  const fits = (side, list) => { if (!list.length) return true; const wMax = Math.max(...list.map(c => c.w)), e = edgeOf(side, list); return side === 'l' ? e - wMax >= mg : e + wMax <= W - mg; };
  const stacks = list => list.reduce((a, c) => a + c.h + gap, -gap) <= bot - top;
  if (!ph && !(fits('l', L) && fits('r', R))) {
    /* no room on one side (a unit standing off-centre): every label goes to the side with room, if the column fits */
    if (fits('r', on) && stacks(on)) { L = []; R = on.slice(); }
    else if (fits('l', on) && stacks(on)) { L = on.slice(); R = []; }
    /* a unit spread wide across the frame (no room for side columns): labels sit in a row above and a row below it, on clear backdrop */
    else if (!last) return false;
    else { u.rows = true; layoutRows(u, on, W, H, top, bot, mg); return true; }
  }
  if (!last && !(stacks(L) && stacks(R))) return false;
  for (const [side, list] of [['l', L], ['r', R]]) {
    if (!list.length) continue;
    const wMax = Math.max(...list.map(c => c.w));
    /* a column just outside the unit on this side, if it fits on screen */
    const edge = edgeOf(side, list);
    const column = side === 'l' ? edge - wMax >= mg : edge + wMax <= W - mg;
    if (column) {
      /* round 8: the order whose leaders don't cross */
      const r = orderColumn(list, side === 'l' ? edge + 8 : edge - 8, top, bot, gap, c => c.y - 10 - c.h * 0.25, ph ? 8 : 9);
      r.ord.forEach((c, i) => { c.ly = r.ly[i]; });
    } else {
      list.sort((a, b) => a.y - b.y);
      let prev = top - gap;
      list.forEach(c => { c.ly = Math.max(c.y - 10 - c.h * 0.25, prev + gap); prev = c.ly + c.h; });
      if (prev > bot) { let lim = bot; for (let k = list.length - 1; k >= 0; k--) { const c = list[k]; c.ly = Math.min(c.ly, lim - c.h); lim = c.ly - gap; } }
    }
    list.forEach(c => {
      c.side = side; c.el.className = 'co ' + side;
      c.lx = column ? (side === 'l' ? edge - c.w : edge) : (side === 'l' ? Math.max(mg, c.x - off - c.w) : Math.min(W - mg - c.w, c.x + off));
      /* light or dark lettering, from the brightness of the frame under the label */
      c.el.classList.toggle('dk', lumAt(u, c.lx + c.w / 2, c.ly + c.h / 2) < 0.5);
      const ax = side === 'l' ? c.lx + c.w + 8 : c.lx - 8, ay = c.ly + (ph ? 8 : 9);
      c.len = Math.hypot(ax - c.x, ay - c.y); c.ang = Math.atan2(ay - c.y, ax - c.x) * 180 / Math.PI;
      c.el.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px)`;
      c.lead.style.width = c.len.toFixed(1) + 'px';
      c.lab.style.left = (c.lx - c.x).toFixed(1) + 'px'; c.lab.style.top = (c.ly - c.y).toFixed(1) + 'px';
      W8.delete(c.dot); W8.delete(c.lead); W8.delete(c.lab);
    });
  }
  return true;
}

/* where the unit stands in the end frame (left and right edge, CSS px on the stage): the outermost columns and rows with real edges
   in a 240 px copy, made once per image. The studio backdrop is smooth, so only the unit has edges. */
const BOX = new WeakMap();
function boxOf(im) {
  let b = BOX.get(im); if (b !== undefined) return b; b = null;
  try {
    const w = 240, h = Math.max(8, Math.round(w * im.naturalHeight / im.naturalWidth)), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3;
    const cc = new Uint16Array(w), rc = new Uint16Array(h);
    for (let y = 3; y < h - 3; y++) for (let xx = 3; xx < w - 3; xx++) { const k = y * w + xx; if (Math.abs(g[k + 1] - g[k - 1]) + Math.abs(g[k + w] - g[k - w]) > 16) { cc[xx]++; rc[y]++; } }
    let l = -1, r = -1, t = -1, bt = -1;
    for (let i = 0; i < w; i++) if (cc[i] >= Math.max(3, 0.03 * h)) { if (l < 0) l = i; r = i + 1; }
    for (let i = 0; i < h; i++) if (rc[i] >= Math.max(3, 0.03 * w)) { if (t < 0) t = i; bt = i + 1; }
    if (l >= 0 && t >= 0 && r - l < w * 0.95) b = [l / w, r / w, t / h, bt / h];
  } catch (e) {}
  BOX.set(im, b); return b;
}
function boxPx(u) {
  const kind = u.endImg ? u.endKind : u.kind, im = u.endImg || near(u, u.n - 1);
  const f = (!u.endImg && frac0(u, kind, 'end')) || (im && boxOf(im)); if (!f) return null;
  const b = coverBox(u, im || dimsOf(kind), kind); return [b.ox + f[0] * b.iw * b.s, b.ox + f[1] * b.iw * b.s];
}
/* brightness of the end frame at a screen point (a tiny copy, made once per image) */
const LUM = new WeakMap();
function lumData(im) {
  let L = LUM.get(im);
  if (!L) { try { const c = document.createElement('canvas'); c.width = 96; c.height = Math.max(8, Math.round(96 * (im.naturalHeight / im.naturalWidth))); const x2 = c.getContext('2d', { willReadFrequently: true }); x2.drawImage(im, 0, 0, c.width, c.height); L = { w: c.width, h: c.height, d: x2.getImageData(0, 0, c.width, c.height).data }; } catch (e) { L = { w: 0 }; } LUM.set(im, L); }
  return L;
}
function lumAt(u, x, y, first) {
  const im = first ? (u.frames[0] || near(u, 0)) : (u.endImg || near(u, u.n - 1)); if (!im) return 1;
  const L = lumData(im);
  if (!L.w) return 1;
  const b = coverBox(u, im, u.endImg && !first ? u.endKind : u.kind), fx = (x - b.ox) / (b.iw * b.s), fy = (y - b.oy) / (b.ih * b.s);
  const cx = clamp(Math.round(fx * L.w), 0, L.w - 1), cy = clamp(Math.round(fy * L.h), 0, L.h - 1); let sum = 0, n = 0;
  for (let yy = Math.max(0, cy - 2); yy <= Math.min(L.h - 1, cy + 2); yy++) for (let xx = Math.max(0, cx - 4); xx <= Math.min(L.w - 1, cx + 4); xx++) { const k = (yy * L.w + xx) * 4; sum += (0.2126 * L.d[k] + 0.7152 * L.d[k + 1] + 0.0722 * L.d[k + 2]) / 255; n++; }
  return n ? sum / n : 1;
}
function sizeUnit(u) {
  u.SW = u.stage.clientWidth; u.SH = u.stage.clientHeight;
  /* the films are 1920 at most (HD layer), so a bigger backing store only costs fill */
  u.dpr = Math.min(devicePixelRatio || 1, 3, 1920 / Math.max(u.SW, u.SH, 1));
  const cw = Math.round(u.SW * u.dpr), chh = Math.round(u.SH * u.dpr);
  if (cw !== u.can.width || chh !== u.can.height) { u.can.width = cw; u.can.height = chh; }
  u.ctx.imageSmoothingEnabled = true; u.ctx.imageSmoothingQuality = 'high'; u.lastKey = '';
  layoutUnit(u);
}
/* the gap round a film drawn smaller (fit, letterbox, or set aside for the labels): the frame's own edge pixels, stretched outwards
   (clamp to edge), so the studio backdrop carries on with no seam. Canvas px. */
function extendEdges(u, im, x, y, w, h) {
  const c = u.ctx, CW = u.can.width, CH = u.can.height, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, e = 1;
  const r = x + w, b = y + h;
  if (x > 0) c.drawImage(im, e, 0, 1, ih, 0, y, x + 1, h);
  if (r < CW) c.drawImage(im, iw - 1 - e, 0, 1, ih, r - 1, y, CW - r + 1, h);
  if (y > 0) { c.drawImage(im, 0, e, iw, 1, x, 0, w, y + 1); if (x > 0) c.drawImage(im, e, e, 1, 1, 0, 0, x + 1, y + 1); if (r < CW) c.drawImage(im, iw - 1 - e, e, 1, 1, r - 1, 0, CW - r + 1, y + 1); }
  if (b < CH) { c.drawImage(im, 0, ih - 1 - e, iw, 1, x, b - 1, w, CH - b + 1); if (x > 0) c.drawImage(im, e, ih - 1 - e, 1, 1, 0, b - 1, x + 1, CH - b + 1); if (r < CW) c.drawImage(im, iw - 1 - e, ih - 1 - e, 1, 1, r - 1, b - 1, CW - r + 1, CH - b + 1); }
}
function cover(u, im, alpha = 1, k = 1, kind = u.kind) {
  if (!im || alpha <= 0.001) return;
  const b = coverBox(u, im, kind), d = u.can.width / Math.max(1, u.SW), cx = u.SW / 2, cy = u.SH / 2;
  const x = cx + (b.ox - cx) * k, y = cy + (b.oy - cy) * k, w = b.iw * b.s * k, h = b.ih * b.s * k;
  if ((b.k || b.band) && alpha >= 1) extendEdges(u, im, x * d, y * d, w * d, h * d);
  u.ctx.globalAlpha = Math.min(1, alpha); u.ctx.drawImage(im, x * d, y * d, w * d, h * d); u.ctx.globalAlpha = 1;
}

/* ---------- depth: a soft contact shadow on the floor under a standing unit (furnace, heat pump), drawn into the same canvas
   as the film so it can never drift from it. One pre-rendered sprite; where it sits comes from the film's films.json "floor"
   {n, d: [[frame, centre x, floor y, width], ...], m: [...]} (fractions of that frame), measured on its own frames
   (see the Climate Home qa/measure-floor.py); a film with no floor rows, or rows for a different n, has no added shadow. */
const SHADE = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(74,52,30,0.62)'); g.addColorStop(0.42, 'rgba(74,52,30,0.30)'); g.addColorStop(1, 'rgba(74,52,30,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return c; })();
function floorAt(f, fi) {
  const T = f.spec && f.spec.floor; if (!T || (T.n | 0) !== f.n) return null; const rows = T[f.kind]; if (!Array.isArray(rows) || !rows.length) return null;
  if (fi <= rows[0][0]) return rows[0]; if (fi >= rows[rows.length - 1][0]) return rows[rows.length - 1];
  for (let k = 1; k < rows.length; k++) if (fi <= rows[k][0]) { const a = rows[k - 1], b = rows[k], q = (fi - a[0]) / (b[0] - a[0]); return [fi, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q, a[3] + (b[3] - a[3]) * q]; }
  return null;
}
function drawFloor(u, f, fi) {
  const r = floorAt(f, fi), im = r && near(f, Math.round(fi)); if (!im) return;
  const b = coverBox(u, im, f.kind), d = u.can.width / Math.max(1, u.SW);
  const w = r[3] * b.iw * b.s * 1.12, h = Math.max(8, w * 0.15), cx = b.ox + r[1] * b.iw * b.s, cy = b.oy + r[2] * b.ih * b.s;
  const c = u.ctx; c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.5;
  c.drawImage(SHADE, (cx - w / 2) * d, (cy - h * 0.5) * d, w * d, h * d);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

/* one frame of a film (fractional: neighbouring frames are blended, so the scrub and the turn glide between frames) */
function frameKey(f, fi, a) { const i0 = Math.floor(fi), fr = Math.round((fi - i0) * 16) / 16, A = near(f, i0); return A ? f.name + i0 + '/' + fr + A.src + (f.frames[i0] && f.frames[i0 + 1] ? 1 : 0) + '@' + a : null; }
function drawFilm(u, f, fi, a) {
  const i0 = Math.floor(fi), fr = Math.round((fi - i0) * 16) / 16;
  const A = near(f, i0), B = f.frames[i0] && f.frames[i0 + 1] ? f.frames[i0 + 1] : null;
  cover(u, A, a, 1, f.kind); if (B && fr > 0) cover(u, B, a * fr, 1, f.kind);
  f.frame = Math.round(fi);
}
/* the stage at travel t (0-1): the open film, then the orbit film at the turn position u.p */
/* portrait screens: how far the unit has stepped aside for the labels (0 full size, 1 beside the column) */
/* Dec 12 fix (Bobby: "shaking up and down fast" on a phone): the step aside used to follow the scroll directly over ~130 px, so a
   small finger movement near either end threw the whole unit between its two places. Now the scroll only decides WHICH place
   (with a dead band, so hovering at the edge cannot flip it back and forth), and the unit glides there in its own time. */
const SIDE_ON = (OPEN_END + ROOM_END) / 2, SIDE_OFF = (BACK_A + BACK_B) / 2, SIDE_HYS = 0.008;
function sideTarget(u, t) {
  const on = !!u.sideOn;
  u.sideOn = on ? (t >= SIDE_ON - SIDE_HYS && t < SIDE_OFF + SIDE_HYS) : (t >= SIDE_ON + SIDE_HYS && t < SIDE_OFF - SIDE_HYS);
  return u.sideOn ? 1 : 0;
}
function glideSide(u) {
  if (u.qLoop) return; u.qLoop = true; let last = performance.now();
  const step = now => {
    const dt = Math.min(48, Math.max(1, now - last)); last = now;
    u.qs += (u.qT - u.qs) * (1 - Math.exp(-dt / 150));
    if (Math.abs(u.qT - u.qs) < 0.003) u.qs = u.qT;
    paintUnit(u, u.t); paintCalls(u, u.t);
    if (u.qs !== u.qT) requestAnimationFrame(step); else u.qLoop = false;
  };
  requestAnimationFrame(step);
}
const sideQ = u => sm(clamp(u.qs || 0));
const openP = t => clamp((t - OPEN_START) / (OPEN_END - OPEN_START));
function paintUnit(u, t) {
  let key;
  u.q = u.side ? Math.round(sideQ(u) * 240) / 240 : 0;
  const qk = 'q' + u.q;
  if (u.n > 1) {
    const O = u.B && u.B.loaded ? u.B : null, jobs = [];
    if (O && t >= OPEN_END) jobs.push([O, u.p * (O.n - 1), 1]);
    else {
      jobs.push([u, openP(t) * (u.n - 1), 1]);
      /* scrolled back up after a turn: the turned frame fades into the open film (no jump) */
      if (O && Math.abs(u.d) > 0.0005 && t > OPEN_END - BAND) jobs.push([O, clamp(u.d) * (O.n - 1), Math.round(clamp((t - (OPEN_END - BAND)) / BAND) * 32) / 32]);
    }
    const keys = jobs.map(([f, fi, a]) => frameKey(f, fi, a));
    if (!keys[0]) { if (O && jobs[0][0] === O) { jobs[0] = [u, u.n - 1, 1]; keys[0] = frameKey(u, u.n - 1, 1); } if (!keys[0]) return; }
    key = keys.join('|') + u.can.width + qk;
    if (key === u.lastKey) return;
    u.ctx.clearRect(0, 0, u.can.width, u.can.height);
    jobs.forEach(([f, fi, a], k) => { if (keys[k]) drawFilm(u, f, fi, a); });
    drawFloor(u, jobs[0][0], jobs[0][1]);
  } else {
    const pf = openP(t), A = u.frames[0]; if (!A) return;
    if (u.endImg) {
      const a = Math.round(sm(clamp((pf - 0.12) / 0.8)) * 48) / 48; key = 'P' + a + u.can.width + qk;
      if (key === u.lastKey) return;
      u.ctx.clearRect(0, 0, u.can.width, u.can.height); cover(u, A, 1); cover(u, u.endImg, a, 1, u.endKind);
    } else {
      /* a single provisional frame: a slow, steady push so the stage never sits frozen */
      const k = 1 + 0.06 * sm(pf), kq = Math.round(k * 2000) / 2000; key = 'S' + kq + u.can.width + qk;
      if (key === u.lastKey) return;
      u.ctx.clearRect(0, 0, u.can.width, u.can.height); cover(u, A, 1, kq);
    }
    u.frame = 0;
  }
  u.lastKey = key; probe.draws++;
}
/* round 8: once the unit is open, the labels come in one by one as you scroll (top to bottom) and stay, all on screen together.
   They fade as the unit turns away from that frame (scroll or drag); turned back to it, they return, because they belong to that frame.
   Portrait screens: they leave just before the unit glides back to full size for the turn. */
function paintCalls(u, t) {
  const N = u.nOn || 0; if (!N) return;
  let fade = u.B && u.B.n > 1 && t >= OPEN_END - BAND ? clamp(u.p / 0.1) : 0;
  /* the labels point at the unit's place beside the column, so they show only once it has arrived there */
  if (u.side) fade = Math.max(fade, sm(clamp((t - LAB_OUT) / (BACK_A - LAB_OUT))), 1 - clamp((u.q - 0.9) / 0.1));
  const span = (LAB_END - LAB_START) / N;
  u.co.forEach(c => {
    if (!c.ok) return;
    const a = LAB_START + c.ord * span;
    const k = clamp((t - a) / (span * 0.9)), dd = easeOut(clamp(k / 0.5)), l = easeOut(clamp((k - 0.2) / 0.6)), o = clamp((k - 0.45) / 0.55);
    set(c.el, 'opacity', (1 - fade).toFixed(3));
    set(c.dot, 'transform', `scale(${dd.toFixed(3)})`);
    set(c.lead, 'transform', `rotate(${c.ang.toFixed(2)}deg) scaleX(${l.toFixed(3)})`);
    set(c.lab, 'opacity', o.toFixed(3)); set(c.lab, 'transform', o < 1 ? `translateY(${((1 - o) * 8).toFixed(2)}px)` : 'none');
  });
}
/* the quiet hint: "Swipe up to open · drag to turn" as the stage arrives, "Drag to turn" once it is open; gone for good after the first turn */
function paintHint(u, t) {
  if (!u.hint) return;
  const a = 1 - sm(clamp((t - OPEN_START - 0.06) / 0.06));
  const b = u.B && u.B.n > 1 ? sm(clamp((t - ORBIT_START - 0.01) / 0.04)) * (1 - sm(clamp((t - 0.93) / 0.04))) : 0;
  set(u.hintA, 'opacity', a.toFixed(3)); set(u.hintB, 'opacity', b.toFixed(3));
}

/* only the films in view plus the next unit's; the open film, then the orbit, then their HD layers; far films are released */
function pump() {
  if (loading || !manifest) return;
  const y = scrollY, V = innerHeight;
  U.forEach(u => { if (u.spec && (y + 5 * V < u.top || y > u.top + u.film.offsetHeight + 5 * V)) release(u); });
  const cand = U.filter(u => u.spec && y + 2.4 * V > u.top && y < u.top + u.film.offsetHeight + V).sort((a, b) => Math.abs(a.top - y) - Math.abs(b.top - y));
  const slow = navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || ''));
  const hdOK = (u, f) => {
    if (!(f.base === 'done' && f.spec.hd && f.hd === 'idle' && f.n > 1 && !slow && useWebp && !/[?&]hd=0/.test(location.search))) return false;
    const im = f.frames[0], fw = im ? im.naturalWidth : 1280, fh = im ? im.naturalHeight : 720;
    if (Math.max(u.can.width, u.can.height) > Math.max(fw, fh) * 1.1) return true; f.hd = 'skip'; return false; };
  let job = null;
  for (const u of cand) {
    const fs = [u, u.B].filter(f => f && f.spec);
    for (const f of fs) if (!job && f.base === 'idle') job = [u, f, 'base'];
    for (const f of fs) if (!job && hdOK(u, f)) job = [u, f, 'hd'];
    if (job) break;
  }
  if (!job) return;
  const [u, f, what] = job; loading = true; f[what] = 'loading';
  const done = ok => { f[what] = ok ? 'done' : 'idle'; loading = false; u.lastKey = ''; kick(); pump(); };
  if (what === 'hd') { loadSet(u, f, true).then(done); return; }
  if (f !== u) { loadSet(u, f, false).then(done); return; }
  wantParts(u);
  const sp = u.spec, endP = sp.keys && sp.keys.end && u.n === 1 ? sp.keys.end : null;
  if (endP && sp.keys.start) {
    /* provisional: two stills. Portrait screens take the phone pair (keys.mStart / keys.mEnd) when films.json has them */
    const mk2 = portrait && sp.keys.mStart && sp.keys.mEnd, k = mk2 ? 'm' : 'd', id = ++u.setId;
    u.kind = k;
    Promise.all([loadImg(IMG + (mk2 ? sp.keys.mStart : sp.keys.start)), loadImg(IMG + (mk2 ? sp.keys.mEnd : endP))]).then(([a, e]) => {
      if (id !== u.setId) return done(false);
      u.frames = [a]; u.loaded = a ? 1 : 0; u.endImg = e; u.endKind = k; u.lastKey = ''; layoutUnit(u); done(!!a); });
    return;
  }
  const ends = endP ? loadImg(IMG + endP).then(im => { u.endImg = im; u.endKind = 'd'; u.lastKey = ''; layoutUnit(u); }) : Promise.resolve();
  Promise.all([loadSet(u, u, false), ends]).then(([ok]) => done(ok));
}
const realFilm = s => !!s && (s.n | 0) > 1;
async function startFilms() {
  const get = n => fetch(IMG + n, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  manifest = await get(MANIFEST); if (!manifest) return;
  useWebp = await WEBP;
  U.forEach(u => {
    const o = manifest[u.key + '-open'], b = manifest[u.key + '-orbit'];
    if (!o) return;
    const sp = o; u.gen = 7; u.name = u.key + '-open';
    if (realFilm(o) && realFilm(b)) u.B = Object.assign(mkFilm(), { spec: b, n: b.n | 0, name: u.key + '-orbit', kind: portrait ? 'm' : 'd' });
    u.spec = sp; u.n = Math.max(1, sp.n | 0); u.kind = portrait ? 'm' : 'd';
    u.inner.classList.toggle('no-turn', !u.B);
  });
  /* the part files are tiny: read them all now, so the list-or-callouts choice (a layout change) happens at load, never mid-scroll */
  U.forEach(wantParts);
  pump();
}

/* =====================================================================================================
   SCRUBBED SEQUENCES: Web Animations on one document scroll timeline (compositor-driven where ScrollTimeline
   exists; else seeked from the same rAF). Geometry is measured once (load, fonts, resize).
   ===================================================================================================== */
const HAS_ST = typeof ScrollTimeline === 'function';
let tl = null, anims = [], M = 1, needBuild = false;
function play(el, kf) {
  const an = HAS_ST ? el.animate(kf, { timeline: tl, fill: 'both' }) : el.animate(kf, { duration: 1000, fill: 'both' });
  if (!HAS_ST) { an.pause(); an.currentTime = clamp(scrollY / M) * 1000; }
  anims.push(an); return an;
}
function mk(el, from, to, s, e, easing = E_SCRUB) {
  let a = clamp(s / M), b = clamp(e / M);
  if (b - a < 0.0002) { if (b >= 0.9998) a = b - 0.0002; else b = a + 0.0002; }
  return play(el, [{ ...from, offset: 0 }, { ...from, offset: a, easing }, { ...to, offset: b }, { ...to, offset: 1 }]);
}
/* several stops on one property set: [[scroll px, props], ...] */
function mkSeq(el, steps, easing = E_SCRUB) {
  const kf = [{ ...steps[0][1], offset: 0 }]; let prev = 0;
  steps.forEach(([pos, props]) => { const o = Math.max(prev, clamp(pos / M)); prev = o; kf.push({ ...props, offset: o, easing }); });
  kf.push({ ...steps[steps.length - 1][1], offset: 1 });
  return play(el, kf);
}
function splitLines(el) {
  const txt = el._src || (el._src = el.textContent.trim().replace(/\s+/g, ' '));
  el.innerHTML = txt.split(' ').map(w => `<span class="wd">${esc(w)}</span>`).join(' ');
  const lines = []; let cur = [], top = null;
  for (const w of el.children) { const t = w.offsetTop; if (top !== null && Math.abs(t - top) > 3) { lines.push(cur); cur = []; } top = t; cur.push(w.textContent); }
  lines.push(cur);
  el.innerHTML = lines.map(l => `<span class="hw-ml"><span class="hw-mi">${l.map(esc).join(' ')}</span></span>`).join('');
}

const sub = $('#subnav'), subInd = $('#subInd'), subLinks = $$('a', sub);
const G = {};
function build() {
  anims.forEach(a => a.cancel()); anims = [];
  needBuild = false; building = true;
  /* the chapter's headline: beside the job photo in the stage on wide screens, above the stage on narrow and portrait ones */
  const flow = leadFlow();
  U.forEach(u => {
    if (!u.lead) return;
    if (flow && u.lead.parentNode !== u.leadWrap) { u.leadWrap.appendChild(u.lead); u.lead.style.cssText = ''; }
    else if (!flow && u.lead.parentNode !== u.inner) u.inner.insertBefore(u.lead, u.tag);
    u.leadWrap.classList.toggle('is-empty', !flow);
  });
  /* size every stage first: the photo window and the headline's place come from it */
  U.forEach(u => sizeUnit(u));
  const V = innerHeight, sc = document.scrollingElement || root;
  M = Math.max(1, sc.scrollHeight - sc.clientHeight);
  if (HAS_ST) tl = new ScrollTimeline({ source: sc, axis: 'block' });
  G.V = V;
  /* 1. (the page backdrop is the site's own fixed .atmo; nothing to scrub) */

  /* 2. headlines rise line by line from their masks; small text follows; hairlines draw */
  /* each line rises as it comes up into the screen, and is fully up by the time a third of it is in view (nothing waits half-hidden on screen) */
  const inStage = el => !!el.closest('.u-stage');
  $$('[data-lines]').forEach(h => { splitLines(h); if (inStage(h)) return;
    $$('.hw-ml', h).forEach(ml => { const lt = docTop(ml), lh = ml.offsetHeight; mk(ml.firstElementChild, { transform: 'translateY(112%)' }, { transform: 'translateY(0%)' }, lt - V - lh * 0.6, lt - V + lh * 0.35); }); });
  $$('[data-rise]').forEach(el => { if (inStage(el)) return; const top = docTop(el); mk(el, { opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'translateY(0px)' }, top - V * 1.0, top - V * 0.8); });
  $$('[data-draw]').forEach(el => { const top = docTop(el); mk(el, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }, top - V * 0.92, top - V * 0.55); });
  /* 3. the job photo irises open from the centre while it settles from 1.08 to 1 */
  $$('[data-iris]').forEach(el => { const top = docTop(el);
    mk(el, { clipPath: 'inset(42% 42% 42% 42% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 24px)' }, top - V * 0.95, top - V * 0.3);
    mk($('img', el), { transform: 'scale(1.08)' }, { transform: 'scale(1)' }, top - V * 0.95, top + el.offsetHeight * 0.3, 'linear'); });

  /* 4. each stage: grows from a rounded window to the full screen as it arrives; steps back (rounded) as it leaves.
     Depth on top of the film's own camera move: the whole picture eases in from a little closer while the unit opens (a dolly),
     holds still while the callouts read, then pushes in slowly as it turns; a warm light drifts across it. 2D transforms and opacity only. */
  U.forEach(u => {
    u.top = docTop(u.film); u.H = u.film.offsetHeight; u.R = Math.max(1, u.H - u.stage.offsetHeight);
    const T = u.top, R = u.R;
    mk(u.stage, { clipPath: 'inset(9% 5% 9% 5% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, T - V * 0.9, T - V * 0.02);
    mk(u.inner, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: 'inset(5% 4% 5% 4% round 28px)' }, T + R - V * 0.5, T + R + V * 0.15);
    /* the camera: a little closer (and, on wide screens, a little to one side to leave the headline room) while the job photo shows;
       it eases back as the unit opens. Phones: a smaller dolly, because the 9:16 window already sits close to the unit. */
    const base = (phoneMQ.matches ? 'translate(0px, 1.5%) scale(1.045)' : `translate(${(u.camDX || 0).toFixed(1)}px, 2.5%) scale(1.09)`);
    mkSeq(u.cam, [
      [T - V * 0.9, { transform: base }],
      [T + R * OPEN_START, { transform: base }],
      [T + R * OPEN_END * 0.96, { transform: 'translate(0px, 0%) scale(1)' }],
      [T + R * ORBIT_START, { transform: 'translate(0px, 0%) scale(1)' }],
      [T + R * ORBIT_END, { transform: 'translate(0px, -1%) scale(1.04)' }],
      [T + R + V * 0.15, { transform: 'translate(0px, -1.5%) scale(1.055)' }]]);
    mkSeq(u.light, [
      [T + R * OPEN_START, { transform: 'translateX(-12%)', opacity: 0 }],
      [T + R * OPEN_END, { transform: 'translateX(0%)', opacity: 1 }],
      [T + R * ORBIT_END, { transform: 'translateX(11%)', opacity: 0.55 }]]);
    /* the job photo: irises open from the centre as the stage arrives (settling from 1.08 to 1), holds, then dissolves into the
       film's first frame in the same window; the window (the canvas's clip) then grows into the whole stage */
    if (u.job && u.card) {
      const c = u.card, W = u.SW, H = u.SH;
      mk(u.jobF, { clipPath: 'inset(42% 42% 42% 42% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 24px)' }, T - V * 0.95, T - V * 0.25);
      mk(u.jobImg, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }, T - V * 0.95, T + R * PHOTO_B, 'linear');
      mk(u.jobF, { opacity: 1 }, { opacity: 0 }, T + R * PHOTO_A, T + R * PHOTO_B, 'linear');
      mk(u.cap, { opacity: 1 }, { opacity: 0 }, T + R * PHOTO_A, T + R * (PHOTO_A + 0.04));
      const ins = `inset(${c.y.toFixed(1)}px ${(W - c.x - c.w).toFixed(1)}px ${(H - c.y - c.h).toFixed(1)}px ${c.x.toFixed(1)}px round 24px)`;
      mk(u.can, { clipPath: ins }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, T + R * CARD_A, T + R * CARD_B);
    }
    /* "Model": an honest tag once the film shows (never the job photo) */
    if (u.tag) mk(u.tag, { opacity: 0 }, { opacity: 1 }, T + R * PHOTO_B, T + R * (CARD_B - 0.01));
    /* the headline beside the photo (wide screens): rises as the stage arrives, leaves before the window opens into the film */
    if (u.lead && u.lead.parentNode === u.inner) {
      $$('.hw-ml', u.lead).forEach((ml, i) => mk(ml.firstElementChild, { transform: 'translateY(112%)' }, { transform: 'translateY(0%)' }, T - V * 0.7 + i * V * 0.035, T - V * 0.3 + i * V * 0.035));
      $$('[data-rise]', u.lead).forEach((el, i) => mk(el, { opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'translateY(0px)' }, T - V * 0.75 + i * V * 0.12, T - V * 0.4 + i * V * 0.12));
      mk(u.lead, { opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-24px)' }, T + R * (PHOTO_B - 0.03), T + R * (CARD_A - 0.004));
    }
  });
  building = false;
  G.units = U.map(u => [docTop(u.sec), docTop(u.sec) + u.sec.offsetHeight]);
  G.subTop = docTop($('.subhold')) - 60;
  window.__unitsG = G;
}

/* ---------- sub-nav: the dark marker moves to the system you're reading ---------- */
let subOn = -2;
function setSub(i) {
  if (i === subOn) return; subOn = i;
  subLinks.forEach((a, k) => { a.classList.toggle('on', k === i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  if (i < 0) { subInd.style.clipPath = `inset(0 100% 0 0 round 999px)`; return; }
  const a = subLinks[i], W = subInd.offsetWidth, l = a.offsetLeft - subInd.offsetLeft, r = W - (l + a.offsetWidth);
  subInd.style.clipPath = `inset(0 ${Math.max(0, r).toFixed(1)}px 0 ${Math.max(0, l).toFixed(1)}px round 999px)`;
}

/* =====================================================================================================
   TURNING: sideways drag (touch, pen or mouse) or the arrow keys move the orbit film either way. The finger moves a target;
   the picture follows it with a short ease, and on release the target keeps the hand's speed and slows to a stop (momentum).
   Nothing snaps. The turn adds to the scroll's own place in the orbit, so scroll and drag always agree and there is no dead zone.
   ===================================================================================================== */
const orbitS = t => clamp((t - ORBIT_START) / (ORBIT_END - ORBIT_START));
/* keep scroll + turn inside the orbit film; true if the target hit an end */
function clampD(u, s) { const lo = -s, hi = 1 - s; let hit = false; if (u.dT < lo) { u.dT = lo; hit = true; } else if (u.dT > hi) { u.dT = hi; hit = true; } u.d = clamp(u.d, lo, hi); return hit; }
const turnDir = u => (u.B && u.B.spec && u.B.spec.turn === -1) ? -1 : 1;
function setTurn(u, on) { if (u.turnable === on) return; u.turnable = on; u.inner.classList.toggle('can-turn', on); }
const markUsed = () => { if (root.classList.contains('turned')) return; root.classList.add('turned'); try { localStorage.setItem('wt-units-turned', '1'); } catch (e) {} };
try { if (localStorage.getItem('wt-units-turned') === '1') root.classList.add('turned'); } catch (e) {}
function run(u) {
  if (u.loop) return; u.loop = true; let last = performance.now();
  const step = now => {
    const dt = Math.min(48, Math.max(1, now - last)); last = now;
    if (!u.dragging && u.v) { u.dT += u.v * dt; u.v *= Math.exp(-dt / 260); if (Math.abs(u.v) < 2e-6) u.v = 0; }
    if (clampD(u, orbitS(u.t)) && !u.dragging) u.v = 0;
    u.d += (u.dT - u.d) * (1 - Math.exp(-dt / 75));
    if (!u.dragging && !u.v && Math.abs(u.dT - u.d) < 2e-4) { u.d = u.dT; u.loop = false; }
    update(); if (u.loop) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
U.forEach(u => {
  const el = u.inner; let P = null;
  el.addEventListener('pointerdown', e => {
    if (!u.turnable || (e.pointerType === 'mouse' && e.button !== 0)) return;
    P = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, on: false, vs: [] };
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  el.addEventListener('pointermove', e => {
    if (!P || e.pointerId !== P.id) return;
    if (!P.on) {
      const dx = e.clientX - P.x, dy = e.clientY - P.y;
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { P = null; return; }
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy) * 1.1) return;
      P.on = true; P.lx = e.clientX; u.dragging = true; u.v = 0; markUsed(); el.classList.add('is-turning');
      try { el.setPointerCapture(e.pointerId); } catch (er) {}
    }
    const dd = -(e.clientX - P.lx) / (u.SW * SENS) * turnDir(u); P.lx = e.clientX;
    u.dT += dd; clampD(u, orbitS(u.t)); P.vs.push([e.timeStamp, dd]); while (P.vs.length > 1 && e.timeStamp - P.vs[0][0] > 100) P.vs.shift();
    run(u);
  });
  const end = e => {
    if (!P || e.pointerId !== P.id) return;
    if (P.on) {
      /* the hand's speed over its last ~80 ms; a hand that stopped before letting go leaves no momentum */
      const now = e.timeStamp, rec = P.vs.filter(v => now - v[0] <= 80), span = rec.length ? Math.max(16, now - rec[0][0]) : 1;
      u.v = rec.length ? clamp(rec.reduce((s, v) => s + v[1], 0) / span, -0.0028, 0.0028) : 0;
      u.dragging = false; el.classList.remove('is-turning'); run(u);
    }
    P = null;
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  /* a touch is first captured by the canvas under the finger; moving the capture to the stage fires (and bubbles) the canvas's lostpointercapture, which is not an end */
  el.addEventListener('lostpointercapture', e => { if (e.target === el) end(e); });
  /* keyboard: with the stage focused, the left and right arrows turn it (up and down still scroll the page) */
  u.stage.addEventListener('keydown', e => {
    if (!u.turnable || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); markUsed(); u.v = clamp(u.v + (e.key === 'ArrowRight' ? 1 : -1) * 0.0004, -0.002, 0.002); run(u);
  });
});

/* ---------- one update per scroll frame: films, callouts, hint, sub-nav ---------- */
let lastY = -1, queued = false;
function update(force) {
  queued = false;
  const t0 = performance.now(), y = scrollY, V = G.V || innerHeight;
  if (!HAS_ST && (y !== lastY || force)) { const ct = clamp(y / M) * 1000; for (const a of anims) a.currentTime = ct; }
  for (const u of U) {
    const on = y + V > u.top - V * 0.1 && y < u.top + u.H;
    set(u.stage, 'visibility', on ? 'visible' : 'hidden');
    if (!on) { setTurn(u, false); continue; }
    const t = clamp((y - u.top) / u.R); u.t = t;
    const qT = u.side ? sideTarget(u, t) : 0;
    if (u.qs === undefined || force) { u.qs = u.qT = qT; } else if (qT !== u.qT) { u.qT = qT; glideSide(u); }
    /* back in the open film: the turn is spent (the band above has already faded it out) */
    if (t < OPEN_END - BAND && (u.d || u.dT || u.v) && !u.dragging) { u.d = u.dT = u.v = 0; }
    const s = orbitS(t); clampD(u, s); u.p = clamp(s + u.d);
    setTurn(u, !!(u.B && u.B.n > 1) && t >= OPEN_END - 0.01);
    paintUnit(u, t); paintCalls(u, t); paintHint(u, t);
    probe.units[u.key] = { t: +t.toFixed(3), p: +u.p.toFixed(3), frame: u.frame, orbit: u.B ? u.B.frame : -1, loaded: u.loaded + '/' + u.n + (u.hd === 'done' ? ' hd' : '') + (u.B ? ' + ' + u.B.loaded + '/' + u.B.n + (u.B.hd === 'done' ? ' hd' : '') : ''), parts: u.parts ? u.parts.length : 0, gen: u.gen, q: u.q };
  }
  /* sub-nav: the unit whose block holds the reading line */
  { const line = y + V * 0.42; let k = -1; G.units && G.units.forEach(([a, b], i) => { if (line >= a && line < b) k = i; }); if (k < 0 && G.units && line >= G.units[G.units.length - 1][1]) k = G.units.length - 1; setSub(k); }
  lastY = y;
  const dt = performance.now() - t0; if (dt > probe.worst) probe.worst = dt;
}
const kick = () => { if (!queued) { queued = true; requestAnimationFrame(() => { if (needBuild) full(); else update(); }); } };
addEventListener('scroll', kick, { passive: true });
let pumpT = 0; addEventListener('scroll', () => { if (!pumpT) pumpT = setTimeout(() => { pumpT = 0; pump(); }, 150); }, { passive: true });

let lastW = innerWidth, lastH = innerHeight;
function full() { build(); W8.clear(); U.forEach(u => { u.lastKey = ''; }); subOn = -2; update(true); }
let rz = 0;
addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => {
  const np = innerHeight > innerWidth;
  if (np !== portrait) { portrait = np; U.forEach(u => { release(u); if (u.spec) u.kind = portrait ? 'm' : 'd'; if (u.B) u.B.kind = u.kind; }); loading = false; }
  /* a phone's toolbar sliding in or out changes the height a little: keep the sequences, just refit the canvases */
  if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 160 && matchMedia('(pointer: coarse)').matches) { U.forEach(sizeUnit); kick(); return; }
  lastW = innerWidth; lastH = innerHeight; full(); pump(); }); });
phoneMQ.addEventListener('change', () => { needBuild = true; kick(); });
full();
document.fonts && document.fonts.ready.then(() => { full(); });
/* the web font can land after the load event and re-wrap the text: whenever the page's height changes, measure again (next frame) */
let lastSH = 0;
new ResizeObserver(() => { const h = document.documentElement.scrollHeight; if (h !== lastSH) { lastSH = h; needBuild = true; kick(); } }).observe(document.body);
addEventListener('load', () => {
  full(); startFilms();
  /* photos load and decode early, so nothing decodes on arrival */
  setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 1)))(() => $$('img[loading=lazy]').forEach(im => { im.loading = 'eager'; if (im.decode) im.decode().catch(() => {}); })), 900);
});

/* in-page links: the header and sub-nav are fixed, so land just below them */
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href'); const t = id === '#top' ? null : $(id); if (id !== '#top' && !t) return;
  e.preventDefault(); scrollTo({ top: id === '#top' ? 0 : Math.max(0, docTop(t) - (t.classList.contains('unit') ? 40 : 70)), behavior: 'smooth' }); });

/* ?probe shows a readout for checking a real phone; never shown to ordinary visitors */
if (/[?&]probe\b/.test(location.search)) {
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;font:600 12px/1.35 ui-monospace,Menlo,monospace;color:#0f0;background:rgba(0,0,0,.78);padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(box); let lastD = 0, fc = 0, ft = performance.now(), jank = 0, prev = performance.now();
  const loop = t => { fc++; if (t - prev > 34) jank++; prev = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  setInterval(() => { const now = performance.now(), fps = Math.round(fc * 1000 / (now - ft)); fc = 0; ft = now; const d = probe.draws - lastD; lastD = probe.draws;
    box.textContent = `films RUNNING  reduce-motion ${probe.rm ? 'on' : 'off'}  timeline ${HAS_ST ? 'scroll' : 'js'}\n` + Object.entries(probe.units).map(([k, v]) => `${k} r${v.gen} t ${v.t} turn ${v.p} frame ${v.frame}/${v.orbit} loaded ${v.loaded} parts ${v.parts}`).join('\n') + `\nscreen ${fps} fps  draws ${d}/s  slow ${jank}  worst ${probe.worst.toFixed(1)}ms`; }, 1000);
}
window.__units = { probe, U, G, season, OPEN_START, OPEN_END, LAB_START, LAB_END, ORBIT_START, ORBIT_END, run, update };
})();
