// ---------------- EVENTI SETTIMANALI (prova privata) ----------------
// Sei eventi a rotazione, uno a settimana (da lunedi' 00:00 UTC). I premi sono piccoli bonus PERMANENTI in META.ev.bonus,
// con un tetto e rendimenti decrescenti: le prime volte danno di piu', le ripetizioni meno. L'evento passa, il premio resta.
const EV_PROVA = true; // nella prova si possono giocare tutti gli eventi in qualunque settimana
const EV_EPOCH = Date.UTC(2026, 10, 23); // lunedi' 23/11/2026: la settimana del 30/11 e' la n. 1 = L'Orologio Rotto
const EV_WEEK = 7 * 86400000;
// premi dimezzati (2/12, utente): +0,1% a livello nuovo, +0,025% a record della settimana, max +4% per evento,
// tetto GLOBALE +6% per risorsa (utente, 2/12) sommando tutti gli eventi. Il bonus e' un fattore unico (1 + somma) che moltiplica gli altri.
const EV_FIRST = 0.001, EV_WEEKREC = 0.00025, EV_PER = 0.04, EV_GLOBAL = 0.06;
const EV_CAP = { energia: EV_GLOBAL, spirito: EV_GLOBAL, semi: EV_GLOBAL };
META.ev ||= {}; META.ev.bonus = { energia: 0, spirito: 0, semi: 0, ...(META.ev.bonus || {}) }; META.ev.runs ||= {};
for (const k in META.ev.bonus) META.ev.bonus[k] = Math.min(EV_GLOBAL, META.ev.bonus[k] || 0); // salvataggi con i vecchi valori: riportati sotto il tetto
const evWeek = (t = Date.now()) => Math.floor((t - EV_EPOCH) / EV_WEEK);
const evEnds = () => EV_EPOCH + (evWeek() + 1) * EV_WEEK;
const EL = () => LANG === "en";
const EVT = (it, en) => EL() ? en : it;
const pct = x => (x * 100).toFixed(3).replace(/\.?0+$/, "") + "%";
const PRIZE_NAME = k => ({ semi: EVT("Semi di Spirito", "Spirit Seeds"), energia: EVT("Energia", "Energy"), spirito: EVT("Spirito", "Spirit") })[k];
const PRIZE_FX = k => ({ semi: EVT("più Semi a ogni rinascita", "more Seeds at every rebirth"), energia: EVT("più Energia da mulini, caldaie e generatori", "more Energy from mills, boilers and generators"), spirito: EVT("più Spirito dai cicli", "more Spirit from loops") })[k];
function evRun(id) { const r = (META.ev.runs[id] ||= { best: 0, week: -1, weekBest: 0, plays: 0 }); if (r.week !== evWeek()) { r.week = evWeek(); r.weekBest = 0; } return r; }
// premio di un livello superato: record di sempre = +0,5%, record della settimana = +0,15%, ciascuno x (1 - bonus/tetto);
// se l'evento da' due premi, la quota si divide a meta'
function evReward(id, prizes, lvl) {
  const r = evRun(id), base = lvl > r.best ? EV_FIRST : lvl > r.weekBest ? EV_WEEKREC : 0, out = {};
  r.best = Math.max(r.best, lvl); r.weekBest = Math.max(r.weekBest, lvl); r.got ||= {};
  // rendimenti decrescenti: piu' l'evento ha gia' dato, meno da' (e mai oltre +4%); poi il tetto globale per risorsa
  prizes.forEach(k => { const mine = r.got[k] || 0, B = META.ev.bonus[k] || 0, per = EV_PER / prizes.length;
    let g = base / prizes.length * Math.max(0, 1 - mine / per); g = Math.min(g, per - mine, EV_GLOBAL - B);
    if (g > 1e-7) { META.ev.bonus[k] = B + g; r.got[k] = mine + g; out[k] = g; } });
  saveMeta(); return out;
}

// ---- disegno a sanguigna, condiviso da tutti gli eventi ----
const ink = a => `rgba(154,58,32,${a})`, ochre = a => `rgba(201,150,62,${a})`;
const D = {
  gear(c, x, y, r, teeth, ang, a, cracked) {
    c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = ink(a); c.lineWidth = Math.max(1, r / 14);
    c.beginPath(); for (let i = 0; i < teeth; i++) { const t0 = i / teeth * Math.PI * 2, dt = Math.PI * 2 / teeth;
      [[0, 0.8], [0.18, 1], [0.5, 1], [0.68, 0.8]].forEach(([f, rr], j) => { const t = t0 + f * dt, px = Math.cos(t) * r * rr, py = Math.sin(t) * r * rr; i === 0 && j === 0 ? c.moveTo(px, py) : c.lineTo(px, py); }); }
    c.closePath(); c.fillStyle = ochre(0.18 * a); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, r * 0.62, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.16, 0, 7); c.stroke();
    c.lineWidth = Math.max(1, r / 22); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2; c.beginPath(); c.moveTo(Math.cos(t) * r * 0.18, Math.sin(t) * r * 0.18); c.lineTo(Math.cos(t) * r * 0.6, Math.sin(t) * r * 0.6); c.stroke(); }
    D.hatch(c, 0, 0, r * 0.5, a * 0.35); c.restore();
    if (cracked) { c.save(); c.strokeStyle = ink(0.95); c.lineWidth = Math.max(1.5, r / 10); c.beginPath(); c.moveTo(x - r * 0.8, y - r * 0.5);
      [[-0.35, -0.1], [-0.1, -0.35], [0.2, 0.05], [0.45, -0.15], [0.85, 0.45]].forEach(([u, v]) => c.lineTo(x + u * r, y + v * r)); c.stroke(); c.restore(); }
  },
  hatch(c, x, y, r, a) { c.save(); c.strokeStyle = ink(a); c.lineWidth = 1; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x + k * r * 0.26 - r * 0.4, y + r * 0.5); c.lineTo(x + k * r * 0.26 + r * 0.4, y - r * 0.5); c.stroke(); } c.restore(); },
  shaft(c, x, y, dx, dy, len, a) { c.save(); c.strokeStyle = ink(a); c.lineWidth = Math.max(1, len / 22); const nx = -dy * len * 0.07, ny = dx * len * 0.07;
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(x + nx * s, y + ny * s); c.lineTo(x + dx * len + nx * s, y + dy * len + ny * s); c.stroke(); });
    for (let k = 0.35; k < 1; k += 0.22) { c.beginPath(); c.moveTo(x + dx * len * k - nx, y + dy * len * k - ny); c.lineTo(x + dx * len * k + nx, y + dy * len * k + ny); c.stroke(); } c.restore(); },
  spring(c, x, y, r, ang) { c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = ink(0.95); c.lineWidth = Math.max(1.2, r / 12); c.beginPath();
    for (let t = 0; t < 3 * Math.PI * 2; t += 0.15) { const rr = r * (0.12 + t / (6 * Math.PI) * 0.85); const px = Math.cos(t) * rr, py = Math.sin(t) * rr; t ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    c.beginPath(); c.arc(0, 0, r * 1.02, 0, 7); c.stroke(); c.restore(); },
  dial(c, x, y, r, on, t) { c.save(); c.strokeStyle = ink(on ? 0.95 : 0.5); c.lineWidth = Math.max(1.2, r / 12); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.beginPath(); c.arc(x, y, r * 0.82, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); c.lineTo(x + Math.cos(a) * r * (i % 3 ? 0.72 : 0.62), y + Math.sin(a) * r * (i % 3 ? 0.72 : 0.62)); c.stroke(); }
    const hA = on ? t * 0.5 : -1.2, mA = on ? t * 3 : 0.9; [[hA, 0.45], [mA, 0.7]].forEach(([a, l]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * r * l, y - Math.cos(a) * r * l); c.stroke(); });
    if (!on) { c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x - r * 0.6, y - r * 0.3); c.lineTo(x + r * 0.5, y + r * 0.4); c.stroke(); } c.restore(); },
  seed(c, x, y, r, ang, a = 0.95) { c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = ink(a); c.fillStyle = ochre(0.45 * a); c.lineWidth = Math.max(1, r / 5);
    c.beginPath(); c.ellipse(0, 0, r * 0.6, r, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -r * 0.8); c.quadraticCurveTo(r * 0.2, 0, 0, r * 0.8); c.stroke(); c.restore(); },
  stone(c, x, y, r, a = 0.95) { c.save(); c.strokeStyle = ink(a); c.fillStyle = "rgba(90,70,60,0.35)"; c.lineWidth = Math.max(1.2, r / 6); c.beginPath();
    [[1, 0.1], [0.6, 0.85], [-0.3, 0.95], [-0.95, 0.3], [-0.7, -0.7], [0.2, -0.95], [0.85, -0.55]].forEach(([u, v], i) => i ? c.lineTo(x + u * r, y + v * r) : c.moveTo(x + u * r, y + v * r));
    c.closePath(); c.fill(); c.stroke(); D.hatch(c, x, y, r * 0.8, 0.4); c.restore(); },
  millstone(c, x, y, r, ang, a = 0.95) { c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = ink(a); c.fillStyle = ochre(0.2); c.lineWidth = Math.max(1.2, r / 12);
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.22, 0, 7); c.stroke();
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(t) * r * 0.25, Math.sin(t) * r * 0.25); c.lineTo(Math.cos(t + 0.5) * r * 0.95, Math.sin(t + 0.5) * r * 0.95); c.stroke(); } c.restore(); },
  text(c, s, x, y, size, align = "center", a = 1) { c.save(); c.fillStyle = ink(a); c.textAlign = align; c.textBaseline = "middle"; c.font = `600 ${Math.round(size)}px "Cormorant Garamond", Georgia, serif`; c.fillText(s, x, y); c.restore(); },
  line(c, pts, a, w = 1.5) { c.save(); c.strokeStyle = ink(a); c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); },
};
let rng = Math.random; const R = n => Math.floor(rng() * n);
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ================= 1) IL MULINO DEI SEMI: sposta la tramoggia, prendi i semi, evita i sassi =================
const MULINO = (() => { const s = {};
  return { s,
    gen(l) { Object.assign(s, { need: 8 + 2 * l, got: 0, lives: 3, items: [], x: 0.5, tx: 0.5, spawn: 0, every: Math.max(0.38, 1.0 - 0.06 * l), speed: 0.22 + 0.03 * l, stoneP: Math.min(0.42, 0.12 + 0.03 * l), ang: 0, flash: 0 }); return 0; },
    step(dt) { s.x += (s.tx - s.x) * Math.min(1, dt * 12); s.ang += dt * (1 + s.got * 0.1); s.flash = Math.max(0, s.flash - dt);
      if ((s.spawn -= dt) <= 0) { s.spawn = s.every * (0.7 + rng() * 0.6); s.items.push({ x: 0.08 + rng() * 0.84, y: -0.05, stone: rng() < s.stoneP, a: rng() * 6, v: s.speed * (0.85 + rng() * 0.3) }); }
      for (const it of s.items) { it.y += it.v * dt; it.a += dt * 2;
        if (!it.done && it.y >= 0.8 && it.y <= 0.88 && Math.abs(it.x - s.x) < 0.11) { it.done = true; if (it.stone) { s.lives--; s.flash = 0.4; Snd.collapse(); } else { s.got++; Snd.link(); } } }
      s.items = s.items.filter(it => !it.done && it.y < 1.05);
      return s.lives <= 0 ? "lose" : s.got >= s.need ? "win" : null; },
    hud() { return `${EVT("Semi", "Seeds")} ${s.got}/${s.need} · ${"♥".repeat(Math.max(0, s.lives))}`; }, bar() { return s.got / s.need; },
    down(x) { s.tx = Math.max(0.08, Math.min(0.92, x)); }, move(x) { s.tx = Math.max(0.08, Math.min(0.92, x)); },
    draw(c, w, h, t) { const u = Math.min(w, h * 0.75);
      for (const it of s.items) it.stone ? D.stone(c, it.x * w, it.y * h, u * 0.035) : D.seed(c, it.x * w, it.y * h, u * 0.03, it.a);
      // la tramoggia di legno sopra una piccola catena di macine
      const hx = s.x * w, hy = h * 0.84, hw = w * 0.11;
      D.line(c, [[hx - hw, hy - h * 0.05], [hx - hw * 0.35, hy + h * 0.02], [hx + hw * 0.35, hy + h * 0.02], [hx + hw, hy - h * 0.05]], s.flash ? 0.4 : 0.95, Math.max(2, u * 0.008));
      D.line(c, [[hx - hw * 0.7, hy - h * 0.03], [hx + hw * 0.7, hy - h * 0.03]], 0.4);
      const n = 3, mr = Math.min(h * 0.035, w / (n * 5)); for (let i = 0; i < n; i++) D.millstone(c, hx + (i - 1) * mr * 2.1, hy + h * 0.02 + mr * 1.2, mr, (i % 2 ? -1 : 1) * s.ang * 3);
      D.line(c, [[0, h * 0.97], [w, h * 0.97]], 0.35); for (let i = 0; i < 9; i++) D.seed(c, w * (0.05 + i * 0.022), h * 0.95 - (i % 2) * 6, u * 0.012, 1.2, 0.7 * Math.min(1, s.got / s.need * 9 - i)); },
    solve() { s.got = s.need; },
  }; })();

// ================= 2) L'OROLOGIO ROTTO: gira rocchetti e alberi per portare il moto dalla molla ai quadranti =================
const OROLOGIO = (() => {
  const N = 1, E = 2, S_ = 4, Wd = 8, DIRS = [[0, -1, N, S_], [1, 0, E, Wd], [0, 1, S_, N], [-1, 0, Wd, E]];
  const rot = m => ((m << 1) | (m >> 3)) & 15, st = {};
  function sizeOf(l) { const q = Math.min(7, 3 + Math.floor((l - 1) / 2)); return [q + (l % 2 === 0 && q < 7 ? 1 : 0), q]; }
  function flow() { const { w, h, grid } = st, p = new Array(w * h).fill(false), q = [];
    const s0 = st.src * w; if (grid[s0].m & Wd && !grid[s0].crack) { p[s0] = true; q.push(s0); }
    while (q.length) { const c = q.shift(), x = c % w, y = (c / w) | 0;
      DIRS.forEach(d => { const a = x + d[0], b = y + d[1]; if (a < 0 || b < 0 || a >= w || b >= h) return; const n = b * w + a;
        if (!p[n] && grid[c].m & d[2] && grid[n].m & d[3] && !grid[n].crack) { p[n] = true; q.push(n); } }); }
    st.powered = p; return st.tgts.every(y => p[y * w + w - 1] && grid[y * w + w - 1].m & E); }
  return { s: st, flow,
    gen(l) { const [w, h] = sizeOf(l); st.w = w; st.h = h;
      const cells = []; for (let i = 0; i < w * h; i++) cells.push({ m: 0, fix: false, crack: false, k: 0 });
      // albero casuale (DFS) che tocca tutte le caselle: c'e' sempre una soluzione
      const seen = new Array(w * h).fill(false), stack = [R(w * h)]; seen[stack[0]] = true;
      while (stack.length) { const c = stack[stack.length - 1], x = c % w, y = (c / w) | 0;
        const nb = DIRS.map(d => [x + d[0], y + d[1], d]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !seen[b * w + a]);
        if (!nb.length) { stack.pop(); continue; } const [a, b, d] = nb[R(nb.length)], n = b * w + a; cells[c].m |= d[2]; cells[n].m |= d[3]; seen[n] = true; stack.push(n); }
      st.src = R(h); cells[st.src * w].m |= Wd;
      const nt = l >= 9 ? 3 : l >= 5 ? 2 : 1; st.tgts = shuffle([...Array(h).keys()]).slice(0, Math.min(nt, h)).sort((a, b) => a - b); st.tgts.forEach(y => cells[y * w + w - 1].m |= E);
      cells.forEach(c => c.sol = c.m);
      const idx = shuffle([...cells.keys()]), nFix = l >= 6 ? Math.min(Math.floor(w * h / 6), Math.floor((l - 4) / 2)) : 0, nCrack = l >= 3 ? Math.min(Math.floor(w * h / 4), Math.floor(l / 2)) : 0;
      idx.slice(0, nFix).forEach(i => cells[i].fix = true); idx.slice(nFix, nFix + nCrack).forEach(i => cells[i].crack = true);
      cells.forEach(c => { if (c.fix) return; let k = R(4); if (c.m === 15 || (c.m === 5 || c.m === 10) && k % 2 === 0) k = 1; for (let i = 0; i < k; i++) c.m = rot(c.m); });
      st.grid = cells; flow(); return Math.round(12 + w * h * Math.max(1.8, 4 - 0.15 * l)); },
    down(x, y, w, h) { const L = st.lay; if (!L) return; const cx = Math.floor((x * w - L.ox) / L.cs), cy = Math.floor((y * h - L.oy) / L.cs);
      if (cx < 0 || cy < 0 || cx >= st.w || cy >= st.h) return; const c = st.grid[cy * st.w + cx];
      if (c.crack) { c.crack = false; c.k = 1; Snd.place(); } else if (c.fix) { Snd.collapse(); return; } else { c.m = rot(c.m); c.k = 1; Snd.link(); }
      if (flow()) st.done = true; },
    step() { if (st.done) { st.done = false; return "win"; } return null; },
    draw(c, bw, bh, t) { const { w, h, grid, powered } = st, cs = Math.min((bw - 16) / (w + 2), (bh - 16) / h), ox = (bw - cs * (w + 2)) / 2 + cs, oy = (bh - cs * h) / 2; st.lay = { cs, ox, oy };
      c.strokeStyle = ink(0.18); c.lineWidth = 1; c.setLineDash([2, 4]);
      for (let i = 0; i <= w; i++) { c.beginPath(); c.moveTo(ox + i * cs, oy); c.lineTo(ox + i * cs, oy + h * cs); c.stroke(); }
      for (let j = 0; j <= h; j++) { c.beginPath(); c.moveTo(ox, oy + j * cs); c.lineTo(ox + w * cs, oy + j * cs); c.stroke(); } c.setLineDash([]);
      const sy = oy + (st.src + 0.5) * cs; D.spring(c, ox - cs * 0.55, sy, cs * 0.36, t * 1.2); D.shaft(c, ox - cs * 0.2, sy, 1, 0, cs * 0.2, 0.95);
      grid.forEach((cell, i) => { const x = i % w, y = (i / w) | 0, cx = ox + (x + 0.5) * cs, cy = oy + (y + 0.5) * cs, on = powered[i], a = on ? 0.95 : 0.5;
        DIRS.forEach(d => { if (cell.m & d[2]) D.shaft(c, cx, cy, d[0], d[1], cs * 0.5, a); });
        if (cell.k > 0) cell.k = Math.max(0, cell.k - 0.12);
        D.gear(c, cx, cy, cs * 0.36 * (1 + 0.12 * cell.k), 10, on && !cell.crack ? ((x + y) % 2 ? -1 : 1) * t * 1.6 : 0, a, cell.crack);
        if (cell.fix) { c.save(); c.fillStyle = "rgba(160,110,40,0.85)"; c.strokeStyle = ink(0.95); c.beginPath(); c.arc(cx, cy, cs * 0.09, 0, 7); c.fill(); c.stroke(); c.restore(); } });
      st.tgts.forEach(y => { const i = y * w + w - 1; D.dial(c, ox + w * cs + cs * 0.55, oy + (y + 0.5) * cs, cs * 0.36, powered[i] && grid[i].m & E, t); }); },
    solve() { st.grid.forEach(c => { c.crack = false; c.m = c.sol; }); if (flow()) st.done = true; },
  }; })();

// ================= 3) LA CLESSIDRA: tocca ogni macchina quando la sabbia passa nella tacca d'oro =================
const CLESSIDRA = (() => { const s = {};
  return { s,
    gen(l) { const n = Math.min(4, 1 + Math.floor((l + 1) / 3));
      s.m = [...Array(n)].map((_, i) => ({ p: rng(), v: (0.28 + 0.035 * l) * (0.8 + rng() * 0.5) * (i % 2 ? -1 : 1), zc: 0.25 + rng() * 0.5, zw: Math.max(0.07, 0.2 - 0.012 * l), fx: 0, ok: 0 }));
      Object.assign(s, { need: 4 + l, got: 0, miss: 0, maxMiss: 3 }); return 0; },
    step(dt) { s.m.forEach(m => { m.p += m.v * dt; if (m.p > 1) { m.p = 2 - m.p; m.v = -m.v; } if (m.p < 0) { m.p = -m.p; m.v = -m.v; } m.fx = Math.max(0, m.fx - dt * 2); });
      return s.miss >= s.maxMiss ? "lose" : s.got >= s.need ? "win" : null; },
    hud() { return `${EVT("Colpi", "Hits")} ${s.got}/${s.need} · ${EVT("errori", "misses")} ${s.miss}/${s.maxMiss}`; }, bar() { return s.got / s.need; },
    down(x) { const n = s.m.length, i = Math.min(n - 1, Math.floor(x * n)), m = s.m[i];
      if (Math.abs(m.p - m.zc) <= m.zw / 2) { s.got++; m.ok = 1; m.fx = 1; Snd.link(); m.zc = 0.2 + rng() * 0.6; m.v *= 1.04; } else { s.miss++; m.ok = 0; m.fx = 1; Snd.collapse(); } },
    draw(c, w, h, t) { const n = s.m.length, cw = w / n;
      s.m.forEach((m, i) => { const x = cw * (i + 0.5), top = h * 0.12, bot = h * 0.82, hw = Math.min(cw * 0.32, h * 0.16), mid = (top + bot) / 2;
        // telaio di legno della clessidra
        D.line(c, [[x - hw * 1.2, top], [x + hw * 1.2, top]], 0.95, 3); D.line(c, [[x - hw * 1.2, bot], [x + hw * 1.2, bot]], 0.95, 3);
        [-1, 1].forEach(sg => D.line(c, [[x + sg * hw * 1.1, top], [x + sg * hw * 1.1, bot]], 0.6, 2));
        D.line(c, [[x - hw, top + 4], [x - hw * 0.12, mid], [x - hw, bot - 4]], 0.9, 1.6); D.line(c, [[x + hw, top + 4], [x + hw * 0.12, mid], [x + hw, bot - 4]], 0.9, 1.6);
        // la tacca d'oro e il segno della sabbia
        const yz = top + (bot - top) * m.zc, zh = (bot - top) * m.zw; c.save(); c.fillStyle = ochre(0.45); c.fillRect(x - hw * 1.1, yz - zh / 2, hw * 2.2, zh); c.restore();
        D.hatch(c, x, yz, Math.min(hw, zh), 0.25);
        const ym = top + (bot - top) * m.p; D.line(c, [[x - hw * 1.35, ym], [x + hw * 1.35, ym]], 0.95, 3); D.seed(c, x + hw * 1.5, ym, 7, Math.PI / 2);
        c.save(); c.fillStyle = ochre(0.5); c.beginPath(); c.moveTo(x - hw * 0.6, bot - 4); c.lineTo(x + hw * 0.6, bot - 4); c.lineTo(x, bot - 4 - hw * 0.5 * (0.3 + s.got / s.need)); c.fill(); c.restore();
        if (m.fx) D.text(c, m.ok ? "✦" : "✕", x, top - h * 0.05, 28, "center", m.fx); });
      D.text(c, EVT("tocca la clessidra quando il segno è nella tacca d'oro", "tap the hourglass when the mark is in the golden band"), w / 2, h * 0.93, Math.min(18, w / 26), "center", 0.7); },
    solve() { s.got = s.need; },
  }; })();

// ================= 4) IL LABIRINTO DEI TUBI: traccia il condotto dal vapore alla caldaia passando per tutte le valvole =================
const TUBI = (() => { const s = {};
  const key = (x, y) => y * s.w + x;
  return { s,
    gen(l) { const w = Math.min(7, 4 + Math.floor(l / 3)), h = Math.min(8, 4 + Math.floor((l + 1) / 3)); Object.assign(s, { w, h });
      // un percorso casuale che non si incrocia, dalla bocca del vapore (in alto a sinistra) alla caldaia
      let path = null; for (let tries = 0; tries < 400 && !path; tries++) {
        const p = [[0, 0]], seen = new Set([0]), want = Math.floor(w * h * (0.45 + Math.min(0.25, l * 0.02)));
        while (p.length < want) { const [x, y] = p[p.length - 1]; const nb = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]).map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !seen.has(b * w + a));
          if (!nb.length) break; const n = nb[0]; p.push(n); seen.add(n[1] * w + n[0]); }
        if (p.length >= want * 0.8) path = p; }
      s.sol = path; s.end = path[path.length - 1];
      const onPath = new Set(path.map(([x, y]) => key(x, y))), mids = path.slice(2, -2);
      s.valves = new Set(shuffle(mids).slice(0, Math.min(mids.length, 2 + Math.floor(l / 2))).map(([x, y]) => key(x, y)));
      const free = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!onPath.has(key(x, y))) free.push(key(x, y));
      s.rocks = new Set(shuffle(free).slice(0, Math.floor(free.length * Math.min(0.6, 0.25 + 0.03 * l))));
      s.cur = [[0, 0]]; s.done = false; return Math.round(25 + path.length * Math.max(1.6, 3 - 0.1 * l)); },
    ok() { const [ex, ey] = s.cur[s.cur.length - 1], set = new Set(s.cur.map(([x, y]) => key(x, y)));
      return ex === s.end[0] && ey === s.end[1] && [...s.valves].every(v => set.has(v)); },
    down(x, y, W, H, quiet) { const L = s.lay; if (!L) return; const cx = Math.floor((x * W - L.ox) / L.cs), cy = Math.floor((y * H - L.oy) / L.cs);
      if (cx < 0 || cy < 0 || cx >= s.w || cy >= s.h) return; const i = s.cur.findIndex(([a, b]) => a === cx && b === cy);
      if (i >= 0) { if (i < s.cur.length - 1) { s.cur.length = i + 1; Snd.place(); } return; } // tocca un tubo gia' posato: il condotto torna indietro fin li'
      const [ex, ey] = s.cur[s.cur.length - 1]; if (Math.abs(ex - cx) + Math.abs(ey - cy) !== 1 || s.rocks.has(key(cx, cy))) { if (!quiet) Snd.collapse(); return; }
      s.cur.push([cx, cy]); Snd.link(); if (this.ok()) s.done = true; },
    move(x, y, W, H) { if (s.drag) this.down(x, y, W, H, true); },
    step() { if (s.done) { s.done = false; return "win"; } return null; },
    draw(c, bw, bh, t) { const { w, h } = s, cs = Math.min((bw - 16) / w, (bh - 16) / (h + 1.4)), ox = (bw - cs * w) / 2, oy = (bh - cs * (h + 1.4)) / 2 + cs * 0.4; s.lay = { cs, ox, oy };
      c.save(); c.strokeStyle = ink(0.16); c.setLineDash([2, 4]); for (let i = 0; i <= w; i++) { c.beginPath(); c.moveTo(ox + i * cs, oy); c.lineTo(ox + i * cs, oy + h * cs); c.stroke(); }
      for (let j = 0; j <= h; j++) { c.beginPath(); c.moveTo(ox, oy + j * cs); c.lineTo(ox + w * cs, oy + j * cs); c.stroke(); } c.restore();
      const P = (x, y) => [ox + (x + 0.5) * cs, oy + (y + 0.5) * cs];
      s.rocks.forEach(k => { const [x, y] = P(k % w, (k / w) | 0); D.stone(c, x, y, cs * 0.33, 0.7); });
      // il condotto: due linee parallele con le flange
      const pts = s.cur.map(([x, y]) => P(x, y)); c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = ink(0.95); c.lineWidth = cs * 0.34; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
      c.strokeStyle = "rgba(232,214,176,1)"; c.lineWidth = cs * 0.22; c.stroke(); c.restore();
      pts.forEach(([x, y], i) => { if (i) { c.save(); c.strokeStyle = ink(0.8); c.beginPath(); c.arc(x, y, cs * 0.19, 0, 7); c.stroke(); c.restore(); } });
      const ph = t * 2; pts.forEach(([x, y], i) => { const r = cs * 0.05 * (1 + Math.sin(ph - i * 0.8)); c.save(); c.fillStyle = "rgba(240,240,230,0.9)"; c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, 7); c.fill(); c.restore(); });
      s.valves.forEach(k => { const [x, y] = P(k % w, (k / w) | 0), on = s.cur.some(([a, b]) => key(a, b) === k); c.save(); c.strokeStyle = ink(on ? 1 : 0.75); c.lineWidth = 2;
        c.beginPath(); c.arc(x, y, cs * 0.26, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (on ? t : 0); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * cs * 0.26, y + Math.sin(a) * cs * 0.26); c.stroke(); }
        if (on) { c.fillStyle = ochre(0.5); c.beginPath(); c.arc(x, y, cs * 0.08, 0, 7); c.fill(); } c.restore(); });
      // bocca del vapore e caldaia
      const [sx, sy] = P(0, 0); D.text(c, "♨", sx, sy - cs * 0.62, cs * 0.45);
      const [kx, ky] = P(s.end[0], s.end[1]); c.save(); c.strokeStyle = ink(0.95); c.lineWidth = 2; c.fillStyle = ochre(0.35); c.beginPath(); c.ellipse(kx, ky, cs * 0.38, cs * 0.44, 0, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(kx - cs * 0.3, ky + cs * 0.1); c.lineTo(kx + cs * 0.3, ky + cs * 0.1); c.stroke(); for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(kx + i * cs * 0.12, ky + cs * 0.27, cs * 0.04, 0, 7); c.stroke(); } c.restore();
      const [ex, ey] = pts[pts.length - 1]; c.save(); c.strokeStyle = ink(0.95); c.setLineDash([3, 3]); c.beginPath(); c.arc(ex, ey, cs * 0.42 + Math.sin(t * 4) * 2, 0, 7); c.stroke(); c.restore();
      const left = [...s.valves].filter(k => !s.cur.some(([a, b]) => key(a, b) === k)).length;
      D.text(c, EVT(`valvole da aprire: ${left} · poi porta il vapore alla caldaia`, `valves left: ${left} · then reach the boiler`), bw / 2, oy + h * cs + cs * 0.55, Math.min(18, bw / 24), "center", 0.75); },
    solve() { s.cur = s.sol.map(p => [...p]); s.done = true; },
  }; })();

// ================= 5) LA BILANCIA DELL'ALCHIMISTA: metti i lingotti sul piatto finché la bilancia è in pari =================
const METALS = [["rame", "copper", "Cu"], ["stagno", "tin", "Sn"], ["ferro", "iron", "Fe"], ["piombo", "lead", "Pb"], ["argento", "silver", "Ag"], ["zolfo", "sulphur", "S"]];
const BILANCIA = (() => { const s = {};
  return { s,
    gen(l) { const k = Math.min(5, 3 + Math.floor(l / 4)), ws = new Set(); while (ws.size < k) ws.add(1 + R(Math.min(9, 4 + l)));
      s.metals = shuffle([...METALS]).slice(0, k).map((m, i) => ({ m, w: [...ws][i] }));
      // la ricetta: quanti lingotti di ciascun metallo (almeno uno dei richiesti)
      const n = Math.min(k, 2 + Math.floor(l / 3)), need = shuffle([...s.metals.keys()]).slice(0, Math.max(1, Math.floor(n / 2)));
      let target = 0; s.sol = s.metals.map(() => 0); s.metals.forEach((_, i) => { if (rng() < 0.6 || need.includes(i)) { s.sol[i] = 1 + R(Math.min(4, 1 + Math.floor(l / 3))); target += s.sol[i] * s.metals[i].w; } });
      s.need = need; s.target = target; s.pan = s.metals.map(() => 0); s.done = false; s.tilt = 0; return Math.round(30 + 6 * k + target * 0.6); },
    total() { return s.pan.reduce((a, n, i) => a + n * s.metals[i].w, 0); },
    down(x, y) { const k = s.metals.length; if (y > 0.72) { const i = Math.min(k - 1, Math.floor(x * k)); s.pan[i]++; Snd.link(); }
      else if (y > 0.2 && y < 0.62 && x < 0.5) { const i = s.pan.map((n, j) => n ? j : -1).filter(j => j >= 0).pop(); if (i != null) { s.pan[i]--; Snd.place(); } }
      if (this.total() === s.target && s.need.every(i => s.pan[i] > 0)) s.done = true; },
    step(dt) { const d = Math.max(-1, Math.min(1, (this.total() - s.target) / Math.max(4, s.target * 0.4))); s.tilt += (d - s.tilt) * Math.min(1, dt * 5);
      if (s.done) { s.done = false; return "win"; } return null; },
    draw(c, w, h, t) { const cx = w / 2, py = h * 0.18, beam = Math.min(w * 0.3, h * 0.3), a = s.tilt * 0.32;
      // il fusto, il giogo e i due piatti appesi
      D.line(c, [[cx, py], [cx, h * 0.66]], 0.95, 4); D.line(c, [[cx - beam * 0.4, h * 0.66], [cx + beam * 0.4, h * 0.66]], 0.95, 4);
      const lx = cx - Math.cos(a) * beam, ly = py + Math.sin(a) * beam, rx = cx + Math.cos(a) * beam, ry = py - Math.sin(a) * beam;
      D.line(c, [[lx, ly], [rx, ry]], 0.95, 3); c.save(); c.strokeStyle = ink(0.95); c.beginPath(); c.arc(cx, py, 7, 0, 7); c.stroke(); c.restore();
      const pan = (x, y, label, items) => { const pd = h * 0.2, pw = beam * 0.45; D.line(c, [[x, y], [x - pw, y + pd]], 0.6); D.line(c, [[x, y], [x + pw, y + pd]], 0.6);
        c.save(); c.strokeStyle = ink(0.95); c.fillStyle = ochre(0.25); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + pd, pw, pw * 0.22, 0, 0, Math.PI); c.fill(); c.stroke(); c.restore();
        D.text(c, label, x, y + pd + pw * 0.45, Math.min(22, w / 18)); items(x, y + pd); };
      pan(lx, ly, EVT("piatto: ", "pan: ") + this.total(), (x, y) => { let n = 0; s.pan.forEach((q, i) => { for (let j = 0; j < q; j++, n++) { const bx = x + ((n % 5) - 2) * 18, by = y - 8 - Math.floor(n / 5) * 10;
          c.save(); c.fillStyle = ochre(0.6); c.strokeStyle = ink(0.9); c.fillRect(bx - 8, by - 4, 16, 8); c.strokeRect(bx - 8, by - 4, 16, 8); c.restore(); } }); });
      pan(rx, ry, EVT("lega: ", "alloy: ") + s.target, (x, y) => { c.save(); c.strokeStyle = ink(0.95); c.fillStyle = ochre(0.4); c.beginPath(); c.arc(x, y - 16, 15, Math.PI, 0); c.lineTo(x + 15, y - 2); c.lineTo(x - 15, y - 2); c.closePath(); c.fill(); c.stroke(); c.restore(); D.text(c, "⚖", x, y - 22, 14); });
      // i vasi dei metalli: tocca per aggiungere un lingotto
      const k = s.metals.length, vw = w / k; s.metals.forEach((m, i) => { const x = vw * (i + 0.5), y = h * 0.86, r = Math.min(vw * 0.36, h * 0.09), req = s.need.includes(i);
        c.save(); c.strokeStyle = ink(0.95); c.fillStyle = ochre(req ? 0.4 : 0.18); c.lineWidth = req ? 2.5 : 1.5; c.beginPath(); c.moveTo(x - r * 0.6, y - r); c.lineTo(x + r * 0.6, y - r); c.quadraticCurveTo(x + r * 1.2, y, x + r * 0.7, y + r); c.lineTo(x - r * 0.7, y + r); c.quadraticCurveTo(x - r * 1.2, y, x - r * 0.6, y - r); c.fill(); c.stroke(); c.restore();
        D.text(c, m.m[2], x, y - r * 0.15, r * 0.7); D.text(c, m.w + (EL() ? " oz" : " once"), x, y + r * 0.55, r * 0.38, "center", 0.85);
        D.text(c, m.m[EL() ? 1 : 0] + (s.pan[i] ? " ×" + s.pan[i] : "") + (req ? " ★" : ""), x, y + r * 1.4, Math.min(15, vw / 6), "center", 0.9); });
      D.text(c, EVT("tocca un vaso per aggiungere · tocca il piatto per togliere · ★ obbligatorio", "tap a jar to add · tap the pan to remove · ★ required"), w / 2, h * 0.06, Math.min(16, w / 34), "center", 0.7); },
    solve() { s.pan = [...s.sol]; s.done = true; },
  }; })();

// ================= 6) L'INGRANAGGIO FANTASMA: una ruota dentata corre da sola; tocca per saltare pistoni e fosse =================
const FANTASMA = (() => { const s = {};
  return { s,
    gen(l) { Object.assign(s, { dist: 0, goal: 40 + 12 * l, v: 9 + 1.1 * l, y: 0, vy: 0, obs: [], next: 12, ang: 0, dead: false, l });
      return 0; },
    step(dt) { if (s.dead) return "lose"; s.dist += s.v * dt; s.ang += s.v * dt / 1.2; s.vy -= 55 * dt; s.y = Math.max(0, s.y + s.vy * dt); if (s.y === 0) s.vy = 0;
      while (s.next < s.dist + 30) { const pit = s.l >= 3 && rng() < 0.35; s.obs.push({ x: s.next, pit, w: pit ? 2 + rng() * (1 + s.l * 0.05) : 1, hgt: pit ? 0 : Math.min(1.9, 0.9 + rng() * (0.5 + s.l * 0.05)) }); s.next += Math.max(5, 11 - s.l * 0.4) + rng() * 8; }
      for (const o of s.obs) { const rel = o.x - s.dist; if (rel < 0.4 && rel + o.w > -0.4) { if (o.pit ? s.y < 0.05 && rel < -0.1 && rel + o.w > 0.1 : s.y < o.hgt) { s.dead = true; Snd.tear(); return "lose"; } } }
      s.obs = s.obs.filter(o => o.x + o.w > s.dist - 10); return s.dist >= s.goal ? "win" : null; },
    hud() { return `${Math.floor(s.dist)}/${s.goal} ${EVT("passi", "paces")}`; }, bar() { return s.dist / s.goal; },
    down() { if (s.y < 0.05) { s.vy = 19; Snd.place(); } },
    draw(c, w, h, t) { const u = Math.min(w / 16, h / 7), gy = h * 0.72, px = w * 0.22, X = x => px + (x - s.dist) * u;
      // il suolo tratteggiato a sanguigna, con le fosse
      let x0 = 0; const pits = s.obs.filter(o => o.pit).sort((a, b) => a.x - b.x);
      for (const p of pits) { D.line(c, [[Math.max(0, X(x0)), gy], [X(p.x), gy]], 0.9, 2.5); D.line(c, [[X(p.x), gy], [X(p.x), gy + u * 2]], 0.6); D.line(c, [[X(p.x + p.w), gy], [X(p.x + p.w), gy + u * 2]], 0.6); x0 = p.x + p.w; }
      D.line(c, [[Math.max(0, X(x0)), gy], [w, gy]], 0.9, 2.5);
      for (let k = Math.floor(s.dist / 2) * 2; k < s.dist + 20; k += 2) { const xx = X(k); if (pits.some(p => k >= p.x && k <= p.x + p.w)) continue; D.line(c, [[xx, gy + 3], [xx - u * 0.4, gy + u * 0.5]], 0.3, 1); }
      // pistoni che salgono e scendono, disegnati come stantuffi
      s.obs.filter(o => !o.pit).forEach(o => { const xx = X(o.x), hh = o.hgt * u; c.save(); c.strokeStyle = ink(0.95); c.fillStyle = ochre(0.3); c.lineWidth = 2; c.fillRect(xx, gy - hh, u, hh); c.strokeRect(xx, gy - hh, u, hh); c.restore();
        D.line(c, [[xx - u * 0.2, gy - hh], [xx + u * 1.2, gy - hh]], 0.95, 3); D.hatch(c, xx + u / 2, gy - hh / 2, u * 0.45, 0.35); });
      // l'ingranaggio fantasma: tratteggiato e un po' trasparente, con una scia
      const gy0 = gy - (s.y + 0.7) * u; for (let k = 3; k > 0; k--) D.gear(c, px - k * u * 0.5, gy0 + k * 2, u * 0.7, 9, s.ang - k * 0.3, 0.12 * (4 - k));
      D.gear(c, px, gy0, u * 0.7, 9, s.ang, 0.9);
      // traguardo
      const fx = X(s.goal); if (fx < w) { D.line(c, [[fx, gy], [fx, gy - u * 3]], 0.95, 2); D.text(c, "⚑", fx + 8, gy - u * 3, u * 0.9, "left"); }
      D.text(c, EVT("tocca per saltare", "tap to jump"), w / 2, h * 0.9, Math.min(18, w / 24), "center", 0.7); },
    solve() { s.dist = s.goal; },
  }; })();

const EV_LIST = [
  { id: "mulino", it: "Il Mulino dei Semi", en: "The Seed Mill", prizes: ["semi"], g: MULINO, timed: false,
    hint: ["Il vento porta semi e sassi. Muovi la tramoggia (tocca o trascina) per raccogliere i semi nelle macine ed evita i sassi: ogni sasso rompe una macina.", "The wind carries seeds and stones. Move the hopper (tap or drag) to catch the seeds in the millstones and avoid the stones: each stone breaks a millstone."] },
  { id: "orologio", it: "L'Orologio Rotto", en: "The Broken Clock", prizes: ["energia"], g: OROLOGIO, timed: true,
    hint: ["Una tempesta di Entropia ha spezzato l'orologio della torre. Tocca i rocchetti per girarli e porta il moto dalla molla (a sinistra) a ogni quadrante (a destra). Un rocchetto crepato va prima riparato con un tocco; quelli col perno di bronzo sono fissi.", "An Entropy storm has broken the tower clock. Tap the gears to turn them and carry the motion from the spring (left) to every dial (right). A cracked gear must first be repaired with one tap; gears with a bronze pin are fixed."] },
  { id: "clessidra", it: "La Clessidra", en: "The Hourglass", prizes: ["spirito"], g: CLESSIDRA, timed: false,
    hint: ["Le clessidre misurano il ritmo delle macchine. Tocca ogni clessidra quando il segno della sabbia passa nella tacca d'oro. Tre errori e il ritmo si perde.", "The hourglasses keep the machines' rhythm. Tap each hourglass when the sand mark passes the golden band. Three misses and the rhythm is lost."] },
  { id: "tubi", it: "Il Labirinto dei Tubi", en: "The Pipe Maze", prizes: ["semi", "spirito"], g: TUBI, timed: true,
    hint: ["Posa il condotto casella per casella (tocca o trascina) dalla bocca del vapore alla caldaia, passando per tutte le valvole ed evitando i sassi. Tocca un tubo già posato per tornare indietro.", "Lay the pipe cell by cell (tap or drag) from the steam vent to the boiler, through every valve and around the stones. Tap a pipe already laid to go back."] },
  { id: "bilancia", it: "La Bilancia dell'Alchimista", en: "The Alchemist's Scale", prizes: ["energia"], g: BILANCIA, timed: true,
    hint: ["Per la lega giusta il piatto deve pesare esattamente quanto la lega. Tocca i vasi per aggiungere lingotti, tocca il piatto per toglierne. I metalli con la stella sono obbligatori.", "For the right alloy the pan must weigh exactly as much as the alloy. Tap the jars to add ingots, tap the pan to take one off. Metals with a star are required."] },
  { id: "fantasma", it: "L'Ingranaggio Fantasma", en: "The Ghost Gear", prizes: ["spirito"], g: FANTASMA, timed: false,
    hint: ["Un ingranaggio fantasma corre da solo lungo la tavola. Tocca per farlo saltare sopra pistoni e fosse fino alla bandiera.", "A ghost gear runs along the sheet by itself. Tap to make it jump over pistons and pits up to the flag."] },
];
const evCurrent = () => EV_LIST[((evWeek() % EV_LIST.length) + EV_LIST.length) % EV_LIST.length];

// ---- la stanza dell'evento: una tavola a tutto schermo, livelli crescenti, premio a ogni livello superato ----
const EVR = (() => {
  const st = { ev: null, open: false, lvl: 1, phase: "menu", time: 0, left: 0, gain: {}, runGain: {}, won: 0, t0: 0 };
  const G = () => st.ev.g;
  function level() { const tl = G().gen(st.lvl); st.has = true; st.time = tl || 0; st.left = st.time; st.phase = "play"; ui(); }
  function start() { Snd.wake && Snd.wake(); rng = Math.random; st.lvl = 1; st.runGain = {}; level(); }
  function win() { st.phase = "won"; st.won = performance.now(); st.gain = evReward(st.ev.id, st.ev.prizes, st.lvl);
    for (const k in st.gain) st.runGain[k] = (st.runGain[k] || 0) + st.gain[k]; Snd.era(); ui();
    setTimeout(() => { if (st.phase === "won" && st.open) { st.lvl++; level(); } }, 2200); }
  function lose() { st.phase = "lost"; Snd.tear(); evRun(st.ev.id).plays++; saveMeta(); ui(); }
  const gainTxt = o => Object.keys(o).map(k => `${PRIZE_NAME(k)} +${pct(o[k])}`).join(" · ");
  function draw(now) {
    if (!st.open) return; requestAnimationFrame(draw);
    const cv2 = $("ck-c"), c = cv2.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), bw = cv2.clientWidth, bh = cv2.clientHeight;
    if (cv2.width !== Math.round(bw * dpr) || cv2.height !== Math.round(bh * dpr)) { cv2.width = Math.round(bw * dpr); cv2.height = Math.round(bh * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, bw, bh);
    const t = now / 1000, dt = Math.min(0.05, (now - (st.t0 || now)) / 1000); st.t0 = now;
    if (st.phase === "play") { const r = G().step ? G().step(dt) : null;
      if (st.ev.timed) { st.left = Math.max(0, st.left - dt); $("ck-time").textContent = Math.ceil(st.left) + " s"; $("ck-bar").style.width = (100 * st.left / (st.time || 1)) + "%"; }
      else { $("ck-time").textContent = G().hud(); $("ck-bar").style.width = Math.min(100, 100 * G().bar()) + "%"; }
      if (r === "win") win(); else if (r === "lose" || (st.ev.timed && st.left <= 0)) lose(); }
    if (!st.has) { cover(c, bw, bh, t); return; }
    G().draw(c, bw, bh, t);
    if (st.phase === "won") { c.save(); c.globalAlpha = Math.min(1, (now - st.won) / 400); c.fillStyle = "rgba(232,214,176,0.8)"; c.fillRect(0, bh * 0.38, bw, bh * 0.24); c.restore();
      D.text(c, EVT("Livello superato!", "Level cleared!"), bw / 2, bh * 0.46, Math.min(34, bw / 14));
      c.save(); c.fillStyle = ink(1); c.textAlign = "center"; c.font = `${Math.round(Math.min(19, bw / 24))}px "STIX Two Text", Georgia, serif`;
      c.fillText(Object.keys(st.gain).length ? EVT("Per sempre: ", "Forever: ") + gainTxt(st.gain) : EVT("Livello già premiato questa settimana", "Level already rewarded this week"), bw / 2, bh * 0.555); c.restore(); }
  }
  function cover(c, w, h, t) { const u = Math.min(w, h); D.gear(c, w * 0.5, h * 0.45, u * 0.2, 14, t * 0.4, 0.85); D.gear(c, w * 0.5 + u * 0.33, h * 0.45 - u * 0.1, u * 0.13, 9, -t * 0.62, 0.75);
    D.millstone(c, w * 0.5 - u * 0.3, h * 0.45 + u * 0.12, u * 0.1, t * 0.5, 0.75); }
  function pos(e) { const r = $("ck-c").getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r.width, r.height]; }
  $("ck-c").addEventListener("pointerdown", e => { if (st.phase !== "play") return; G().s.drag = true; G().down(...pos(e)); });
  $("ck-c").addEventListener("pointermove", e => { if (st.phase === "play" && G().s.drag && G().move) G().move(...pos(e)); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(n => $("ck-c").addEventListener(n, () => { if (G()) G().s.drag = false; }));
  function ui() {
    const ev = st.ev, r = evRun(ev.id), live = evCurrent().id === ev.id, ends = new Date(evEnds());
    const fmt = ends.toLocaleDateString(EL() ? "en-GB" : "it-IT", { weekday: "long", day: "numeric", month: "long" });
    $("ck-h").textContent = "⚙ " + ev[EL() ? "en" : "it"];
    $("ck-lvl").textContent = st.phase === "menu" ? "" : EVT("Livello ", "Level ") + st.lvl;
    $("ck-info").innerHTML = ev.prizes.map(k => `${PRIZE_NAME(k)} ${EVT("per sempre", "forever")}: <b>+${pct(META.ev.bonus[k])}</b>`).join(" · ") + ` <small>(${EVT("da questo evento", "from this event")} +${pct(Object.values(r.got || {}).reduce((a, b) => a + b, 0))} ${EVT("su", "of")} ${pct(EV_PER)} · ${EVT("tetto di tutti gli eventi", "cap for all events")} +${pct(EV_GLOBAL)})</small> · ${EVT("record", "best")} ${r.best} · ${EVT("questa settimana", "this week")} ${r.weekBest}`
      + `<br><small>${live ? EVT("Evento della settimana, finisce ", "Event of the week, ends ") + fmt : EVT("Prova privata: puoi giocarlo anche fuori dalla sua settimana", "Private test: playable outside its week too")}</small>`;
    $("ck-menu").hidden = st.phase === "play" || st.phase === "won"; $("ck-hud").hidden = st.phase === "menu";
    $("ck-msg").innerHTML = (st.phase === "lost" ? `<b>${EVT("Finito al livello ", "Ended at level ")}${st.lvl}.</b> ${Object.keys(st.runGain).length ? EVT("In questa partita hai guadagnato, per sempre: ", "This run you earned, forever: ") + gainTxt(st.runGain) : ""}<br>` : "")
      + ev.hint[EL() ? 1 : 0]
      + `<br><small>${EVT("Premio: ogni livello superato per la prima volta dà +0,1% di ", "Prize: each level cleared for the first time gives +0.1% ")}${ev.prizes.map(PRIZE_NAME).join(EVT(" e ", " and "))} (${ev.prizes.map(PRIZE_FX).join("; ")})${EVT(" per sempre; un record della settimana +0,025%. Ogni evento dà al massimo +4%, e tutti gli eventi insieme al massimo +6% per risorsa. Più ti avvicini al massimo, meno cresce.", " forever; a weekly record +0.025%. Each event gives at most +4%, and all events together at most +6% per resource. The closer you are to the max, the less it grows.")}</small>`;
    $("ck-go").textContent = st.phase === "lost" ? EVT("↻ Riprova dal livello 1", "↻ Try again from level 1") : EVT("▶ Comincia", "▶ Start");
  }
  function open(id) { const ev = EV_LIST.find(e => e.id === id); if (st.ev !== ev) { st.ev = ev; st.phase = "menu"; st.has = false; } st.open = true; if (st.phase !== "play") st.phase = "menu"; $("clock").hidden = false; ui(); requestAnimationFrame(draw); }
  function close() { st.open = false; if (st.phase === "play" || st.phase === "won") { st.phase = "lost"; evRun(st.ev.id).plays++; saveMeta(); } $("clock").hidden = true; renderEvents(); }
  // per i test automatici: risolve il livello in corso
  function solve() { G().solve(); }
  return { open, close, start, st, solve, level, seed: s => { rng = seeded(s); } };
})();
$("ck-go").onclick = () => EVR.start(); $("ck-x").onclick = () => EVR.close();
// il pulsante Eventi mostra l'evento della settimana e il calendario; le Sfide restano SOON
function evHub() {
  const L = EL() ? "en" : "it", B = META.ev.bonus, wk = ((evWeek() % 6) + 6) % 6, list = EV_LIST.map((e, i) => {
    const ahead = (i - wk + 6) % 6, d = new Date(EV_EPOCH + (evWeek() + ahead) * EV_WEEK), r = evRun(e.id);
    const when = ahead === 0 ? EVT("questa settimana", "this week") : EVT("dal ", "from ") + d.toLocaleDateString(L === "en" ? "en-GB" : "it-IT", { day: "numeric", month: "short" });
    return `<div class="gift"><h3>${e[L]}</h3><p>${when} · ${EVT("premio", "prize")}: ${e.prizes.map(PRIZE_NAME).join(" + ")}${r.best ? " · " + EVT("record", "best") + " " + r.best : ""}</p>${EV_PROVA || ahead === 0 ? `<button data-ev="${e.id}">${EVT("Gioca", "Play")}</button>` : ""}</div>`; }).join("");
  $("ev-h").textContent = EVT("🎉 Eventi della settimana", "🎉 Weekly events");
  $("ev-body").innerHTML = `<p>${EVT("Ogni settimana un evento diverso, a rotazione. L'evento passa, i premi restano per sempre e si sommano al tuo gioco.", "A different event every week, in rotation. The event passes, the prizes stay forever and add up in your game.")}</p>`
    + `<p><small>${EVT("Bonus degli eventi", "Event bonuses")}: ${["energia", "spirito", "semi"].map(k => PRIZE_NAME(k) + " +" + pct(B[k])).join(" · ")}${EV_PROVA ? " · " + EVT("prova privata: tutti giocabili", "private test: all playable") : ""}</small></p>` + list;
  $("ev-body").querySelectorAll("button[data-ev]").forEach(b => b.onclick = () => { $("evdlg").hidden = true; EVR.open(b.dataset.ev); });
  $("evdlg").hidden = false;
}
renderEvents = function () { const cur = evCurrent();
  $("b-eventi").textContent = "🎉 " + EVT("Eventi", "Events") + " · " + cur[EL() ? "en" : "it"]; $("b-eventi").classList.add("live");
  const sf = evNow("sfida").length; $("b-sfide").textContent = sf ? "⚔ Sfide · SFIDA ATTIVA" : "⚔ Sfide · SOON"; $("b-sfide").classList.toggle("live", !!sf); };
$("b-eventi").onclick = evHub;
if (navigator.webdriver || EV_PROVA) window.__ev = { EVR, EV_LIST, META }; // aggancio per i test: chiuso per i giocatori (aperto con ?tutti o dal robot)
renderEvents();
