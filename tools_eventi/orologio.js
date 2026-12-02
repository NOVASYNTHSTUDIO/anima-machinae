// ---------------- EVENTI SETTIMANALI (prova privata) ----------------
// Sei eventi a rotazione, uno a settimana (da lunedi' 00:00 UTC). I premi sono piccoli bonus PERMANENTI in META.ev,
// con un tetto e rendimenti decrescenti: le prime volte danno di piu', le ripetizioni meno. L'evento passa, il premio resta.
const EV_PROVA = true; // nella prova si puo' giocare l'evento pronto in qualunque settimana
const EV_EPOCH = Date.UTC(2026, 10, 23); // lunedi' 23/11/2026: la settimana del 30/11 e' la n. 1 = L'Orologio Rotto
const EV_WEEK = 7 * 86400000;
const EV_LIST = [
  { id: "mulino", it: "Il Mulino dei Semi", en: "The Seed Mill", prize: "semi", ready: false },
  { id: "orologio", it: "L'Orologio Rotto", en: "The Broken Clock", prize: "energia", ready: true },
  { id: "clessidra", it: "La Clessidra", en: "The Hourglass", prize: "spirito", ready: false },
  { id: "tubi", it: "Il Labirinto dei Tubi", en: "The Pipe Maze", prize: "semi", ready: false },
  { id: "bilancia", it: "La Bilancia dell'Alchimista", en: "The Alchemist's Scale", prize: "energia", ready: false },
  { id: "fantasma", it: "L'Ingranaggio Fantasma", en: "The Ghost Gear", prize: "spirito", ready: false },
];
const EV_CAP = { energia: 0.25, spirito: 0.25, semi: 0.25 }; // tetto di ogni bonus permanente (+25%)
META.ev ||= {}; META.ev.bonus ||= { energia: 0, spirito: 0, semi: 0 }; META.ev.runs ||= {};
const evMult = k => 1 + (META.ev.bonus[k] || 0);
const evWeek = (t = Date.now()) => Math.floor((t - EV_EPOCH) / EV_WEEK);
const evCurrent = () => EV_LIST[((evWeek() % EV_LIST.length) + EV_LIST.length) % EV_LIST.length];
const evEnds = () => EV_EPOCH + (evWeek() + 1) * EV_WEEK;
const EL = () => LANG === "en";
const EVT = (it, en) => EL() ? en : it;
const pct = x => (x * 100).toFixed(2).replace(/\.?0+$/, "") + "%";
function evRun(id) { const r = (META.ev.runs[id] ||= { best: 0, week: -1, weekBest: 0, plays: 0 }); if (r.week !== evWeek()) { r.week = evWeek(); r.weekBest = 0; } return r; }
// premio di un livello superato: record di sempre = +0,5%, record della settimana = +0,15%, entrambi x (1 - bonus/tetto)
function evReward(id, prize, lvl) {
  const r = evRun(id), B = META.ev.bonus[prize] || 0, room = Math.max(0, 1 - B / EV_CAP[prize]);
  let g = 0; if (lvl > r.best) g = 0.005 * room; else if (lvl > r.weekBest) g = 0.0015 * room;
  r.best = Math.max(r.best, lvl); r.weekBest = Math.max(r.weekBest, lvl);
  if (g > 0) META.ev.bonus[prize] = Math.min(EV_CAP[prize], B + g);
  saveMeta(); return g;
}

// ---- L'Orologio Rotto: rocchetti e alberi su una griglia; gira i pezzi per portare il moto dalla molla agli scappamenti ----
const CK = (() => {
  const N = 1, E = 2, S_ = 4, Wd = 8, DIRS = [[0, -1, N, S_], [1, 0, E, Wd], [0, 1, S_, N], [-1, 0, Wd, E]];
  const rot = m => ((m << 1) | (m >> 3)) & 15;
  let rng = Math.random; const R = n => Math.floor(rng() * n);
  function seeded(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const st = { open: false, lvl: 1, grid: null, w: 0, h: 0, src: 0, tgts: [], time: 0, left: 0, phase: "menu", t0: 0, ang: 0, gain: 0, runGain: 0, powered: null, won: 0 };
  function sizeOf(l) { const s = Math.min(7, 3 + Math.floor((l - 1) / 2)); return [s + (l % 2 === 0 && s < 7 ? 1 : 0), s]; }
  function gen(l) {
    const [w, h] = sizeOf(l); st.w = w; st.h = h;
    const cells = []; for (let i = 0; i < w * h; i++) cells.push({ m: 0, fix: false, crack: false, k: 0 });
    // albero casuale (DFS) che tocca tutte le caselle: c'e' sempre una soluzione
    const seen = new Array(w * h).fill(false), stack = [R(w * h)]; seen[stack[0]] = true;
    while (stack.length) { const c = stack[stack.length - 1], x = c % w, y = (c / w) | 0;
      const nb = DIRS.map(d => [x + d[0], y + d[1], d]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !seen[b * w + a]);
      if (!nb.length) { stack.pop(); continue; } const [a, b, d] = nb[R(nb.length)], n = b * w + a; cells[c].m |= d[2]; cells[n].m |= d[3]; seen[n] = true; stack.push(n); }
    st.src = R(h); cells[st.src * w].m |= Wd;
    const nt = l >= 9 ? 3 : l >= 5 ? 2 : 1, rows = [...Array(h).keys()].sort(() => rng() - 0.5).slice(0, Math.min(nt, h)).sort((a, b) => a - b);
    st.tgts = rows; rows.forEach(y => cells[y * w + w - 1].m |= E);
    cells.forEach(c => c.sol = c.m);
    // pezzi bloccati in bronzo (gia' giusti) e rocchetti crepati (un tocco per ripararli)
    const idx = [...cells.keys()].sort(() => rng() - 0.5);
    const nFix = l >= 6 ? Math.min(Math.floor(w * h / 6), Math.floor((l - 4) / 2)) : 0, nCrack = l >= 3 ? Math.min(Math.floor(w * h / 4), Math.floor(l / 2)) : 0;
    idx.slice(0, nFix).forEach(i => cells[i].fix = true); idx.slice(nFix, nFix + nCrack).forEach(i => cells[i].crack = true);
    cells.forEach(c => { if (c.fix) return; let k = R(4); if (c.m === 15 || c.m === 5 && k % 2 === 0 || c.m === 10 && k % 2 === 0) k = 1; for (let i = 0; i < k; i++) c.m = rot(c.m); });
    st.grid = cells; st.time = Math.round(12 + w * h * Math.max(1.8, 4 - 0.15 * l)); st.left = st.time; st.won = 0; flow();
  }
  // il moto parte dalla molla (lato sinistro) e passa solo fra denti che si toccano; un rocchetto crepato non trasmette
  function flow() { const { w, h, grid } = st, p = new Array(w * h).fill(false), q = [];
    const s0 = st.src * w; if (grid[s0].m & Wd && !grid[s0].crack) { p[s0] = true; q.push(s0); }
    while (q.length) { const c = q.shift(), x = c % w, y = (c / w) | 0;
      DIRS.forEach(d => { const a = x + d[0], b = y + d[1]; if (a < 0 || b < 0 || a >= w || b >= h) return; const n = b * w + a;
        if (!p[n] && grid[c].m & d[2] && grid[n].m & d[3] && !grid[n].crack) { p[n] = true; q.push(n); } }); }
    st.powered = p; return st.tgts.every(y => p[y * w + w - 1] && grid[y * w + w - 1].m & E);
  }
  function tap(i) { const c = st.grid[i]; if (!c || st.phase !== "play") return;
    if (c.crack) { c.crack = false; c.k = 1; Snd.place(); } else if (c.fix) { Snd.collapse(); return; } else { c.m = rot(c.m); c.k = 1; Snd.link(); }
    if (flow()) win(); }
  function win() { st.phase = "won"; st.won = performance.now(); const ev = EV_LIST[1];
    st.gain = evReward(ev.id, ev.prize, st.lvl); st.runGain += st.gain; Snd.era(); ui();
    setTimeout(() => { if (st.phase === "won" && st.open) { st.lvl++; gen(st.lvl); st.phase = "play"; ui(); } }, 2200); }
  function lose() { st.phase = "lost"; Snd.tear(); const r = evRun("orologio"); r.plays++; saveMeta(); ui(); }
  function start() { Snd.wake && Snd.wake(); rng = Math.random; st.lvl = 1; st.runGain = 0; gen(1); st.phase = "play"; ui(); }
  // ---- disegno a sanguigna ----
  const ink = a => `rgba(154,58,32,${a})`;
  function gear(c, x, y, r, teeth, ang, a, cracked) {
    c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = ink(a); c.lineWidth = Math.max(1, r / 14);
    c.beginPath(); for (let i = 0; i < teeth; i++) { const t0 = i / teeth * Math.PI * 2, dt = Math.PI * 2 / teeth;
      [[0, 0.8], [0.18, 1], [0.5, 1], [0.68, 0.8]].forEach(([f, rr], j) => { const t = t0 + f * dt, px = Math.cos(t) * r * rr, py = Math.sin(t) * r * rr; i === 0 && j === 0 ? c.moveTo(px, py) : c.lineTo(px, py); }); }
    c.closePath(); c.fillStyle = `rgba(201,150,62,${0.18 * a})`; c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, r * 0.62, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.16, 0, 7); c.stroke();
    c.lineWidth = Math.max(1, r / 22); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2; c.beginPath(); c.moveTo(Math.cos(t) * r * 0.18, Math.sin(t) * r * 0.18); c.lineTo(Math.cos(t) * r * 0.6, Math.sin(t) * r * 0.6); c.stroke(); }
    c.strokeStyle = ink(a * 0.35); c.lineWidth = 1; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * r * 0.13 - r * 0.2, r * 0.25); c.lineTo(k * r * 0.13 + r * 0.2, -r * 0.25); c.stroke(); } // tratteggio
    c.restore();
    if (cracked) { c.save(); c.strokeStyle = ink(0.95); c.lineWidth = Math.max(1.5, r / 10); c.beginPath(); c.moveTo(x - r * 0.8, y - r * 0.5);
      [[-0.35, -0.1], [-0.1, -0.35], [0.2, 0.05], [0.45, -0.15], [0.85, 0.45]].forEach(([u, v]) => c.lineTo(x + u * r, y + v * r)); c.stroke(); c.restore(); }
  }
  function shaft(c, x, y, dx, dy, len, a) { c.save(); c.strokeStyle = ink(a); c.lineWidth = Math.max(1, len / 22); const nx = -dy * len * 0.07, ny = dx * len * 0.07;
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(x + nx * s, y + ny * s); c.lineTo(x + dx * len + nx * s, y + dy * len + ny * s); c.stroke(); });
    for (let k = 0.35; k < 1; k += 0.22) { c.beginPath(); c.moveTo(x + dx * len * k - nx, y + dy * len * k - ny); c.lineTo(x + dx * len * k + nx, y + dy * len * k + ny); c.stroke(); } c.restore(); }
  function spring(c, x, y, r, ang) { c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = ink(0.95); c.lineWidth = Math.max(1.2, r / 12); c.beginPath();
    for (let t = 0; t < 6 * Math.PI * 2 / 2; t += 0.15) { const rr = r * (0.12 + t / (6 * Math.PI) * 0.85); const px = Math.cos(t) * rr, py = Math.sin(t) * rr; t ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    c.beginPath(); c.arc(0, 0, r * 1.02, 0, 7); c.stroke(); c.restore(); }
  function dial(c, x, y, r, on, t) { c.save(); c.strokeStyle = ink(on ? 0.95 : 0.5); c.lineWidth = Math.max(1.2, r / 12); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.beginPath(); c.arc(x, y, r * 0.82, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); c.lineTo(x + Math.cos(a) * r * (i % 3 ? 0.72 : 0.62), y + Math.sin(a) * r * (i % 3 ? 0.72 : 0.62)); c.stroke(); }
    const hA = on ? t * 0.5 : -1.2, mA = on ? t * 3 : 0.9; [[hA, 0.45], [mA, 0.7]].forEach(([a, l]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * r * l, y - Math.cos(a) * r * l); c.stroke(); });
    if (!on) { c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x - r * 0.6, y - r * 0.3); c.lineTo(x + r * 0.5, y + r * 0.4); c.stroke(); } c.restore(); }
  let lay = null;
  function draw(now) {
    if (!st.open) return; requestAnimationFrame(draw);
    const cv2 = $("ck-c"), c = cv2.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), bw = cv2.clientWidth, bh = cv2.clientHeight;
    if (cv2.width !== Math.round(bw * dpr) || cv2.height !== Math.round(bh * dpr)) { cv2.width = Math.round(bw * dpr); cv2.height = Math.round(bh * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, bw, bh);
    const t = now / 1000;
    if (st.phase === "play") { st.left = Math.max(0, st.left - (now - (st.t0 || now)) / 1000); if (st.left <= 0) lose(); }
    st.t0 = now; if (st.phase === "play" && Math.floor(st.left * 4) % 4 === 0) $("ck-time").textContent = Math.ceil(st.left) + " s";
    $("ck-bar").style.width = (100 * st.left / (st.time || 1)) + "%";
    if (!st.grid || st.phase === "menu") { // tavola di copertina: un rocchetto che gira
      gear(c, bw * 0.5, bh * 0.45, Math.min(bw, bh) * 0.22, 14, t * 0.4, 0.9); gear(c, bw * 0.5 + Math.min(bw, bh) * 0.36, bh * 0.45 - Math.min(bw, bh) * 0.1, Math.min(bw, bh) * 0.14, 9, -t * 0.62, 0.8);
      dial(c, bw * 0.5 - Math.min(bw, bh) * 0.34, bh * 0.45 + Math.min(bw, bh) * 0.12, Math.min(bw, bh) * 0.13, true, t); return; }
    const { w, h, grid, powered } = st, cs = Math.min((bw - 16) / (w + 2), (bh - 16) / h), ox = (bw - cs * (w + 2)) / 2 + cs, oy = (bh - cs * h) / 2;
    lay = { cs, ox, oy };
    c.strokeStyle = ink(0.18); c.lineWidth = 1; c.setLineDash([2, 4]); // la griglia, come una quadrettatura a punta d'argento
    for (let i = 0; i <= w; i++) { c.beginPath(); c.moveTo(ox + i * cs, oy); c.lineTo(ox + i * cs, oy + h * cs); c.stroke(); }
    for (let j = 0; j <= h; j++) { c.beginPath(); c.moveTo(ox, oy + j * cs); c.lineTo(ox + w * cs, oy + j * cs); c.stroke(); } c.setLineDash([]);
    const sy = oy + (st.src + 0.5) * cs; spring(c, ox - cs * 0.55, sy, cs * 0.36, t * 1.2); shaft(c, ox - cs * 0.2, sy, 1, 0, cs * 0.2, 0.95);
    grid.forEach((cell, i) => { const x = i % w, y = (i / w) | 0, cx = ox + (x + 0.5) * cs, cy = oy + (y + 0.5) * cs, on = powered[i], a = on ? 0.95 : 0.5;
      DIRS.forEach(d => { if (cell.m & d[2]) shaft(c, cx, cy, d[0], d[1], cs * 0.5, a); });
      if (cell.k > 0) cell.k = Math.max(0, cell.k - 0.12);
      const spin = on && !cell.crack ? ((x + y) % 2 ? -1 : 1) * t * 1.6 : 0;
      gear(c, cx, cy, cs * 0.36 * (1 + 0.12 * cell.k), 10, spin, a, cell.crack);
      if (cell.fix) { c.save(); c.fillStyle = "rgba(160,110,40,0.85)"; c.strokeStyle = ink(0.95); c.beginPath(); c.arc(cx, cy, cs * 0.09, 0, 7); c.fill(); c.stroke(); c.restore(); } });
    st.tgts.forEach(y => { const i = y * w + w - 1, on = powered[i] && grid[i].m & E; dial(c, ox + w * cs + cs * 0.55, oy + (y + 0.5) * cs, cs * 0.36, on, t); });
    if (st.phase === "won") { c.save(); c.globalAlpha = Math.min(1, (now - st.won) / 400); c.fillStyle = "rgba(232,214,176,0.75)"; c.fillRect(0, bh * 0.38, bw, bh * 0.24);
      c.fillStyle = ink(1); c.textAlign = "center"; c.font = `600 ${Math.round(Math.min(34, bw / 14))}px "Cormorant Garamond", Georgia, serif`;
      c.fillText(EVT("L'orologio riparte!", "The clock ticks again!"), bw / 2, bh * 0.48);
      c.font = `${Math.round(Math.min(20, bw / 22))}px "STIX Two Text", Georgia, serif`;
      c.fillText(st.gain > 0 ? EVT("Energia per sempre +", "Energy forever +") + pct(st.gain) : EVT("Livello già premiato questa settimana", "Level already rewarded this week"), bw / 2, bh * 0.56); c.restore(); }
  }
  function hit(e) { if (!lay || st.phase !== "play") return; const r = $("ck-c").getBoundingClientRect(), x = Math.floor((e.clientX - r.left - lay.ox) / lay.cs), y = Math.floor((e.clientY - r.top - lay.oy) / lay.cs);
    if (x >= 0 && y >= 0 && x < st.w && y < st.h) tap(y * st.w + x); }
  function ui() {
    const ev = EV_LIST[1], r = evRun(ev.id), B = META.ev.bonus.energia || 0, ends = new Date(evEnds());
    const fmt = ends.toLocaleDateString(EL() ? "en-GB" : "it-IT", { weekday: "long", day: "numeric", month: "long" });
    const live = evCurrent().id === ev.id;
    $("ck-lvl").textContent = st.phase === "menu" ? "" : EVT("Livello ", "Level ") + st.lvl;
    $("ck-info").innerHTML = `${EVT("Energia per sempre", "Energy forever")}: <b>+${pct(B)}</b> <small>(${EVT("massimo", "max")} +${pct(EV_CAP.energia)})</small> · ${EVT("record", "best")} ${r.best} · ${EVT("questa settimana", "this week")} ${r.weekBest}`
      + `<br><small>${live ? EVT("Evento della settimana, finisce ", "Event of the week, ends ") + fmt : EVT("Prova privata: puoi giocarlo anche fuori dalla sua settimana", "Private test: playable outside its week too")}</small>`;
    $("ck-menu").hidden = st.phase === "play" || st.phase === "won"; $("ck-hud").hidden = st.phase === "menu";
    $("ck-msg").innerHTML = st.phase === "lost" ? `<b>${EVT("Tempo scaduto al livello ", "Time ran out at level ")}${st.lvl}.</b> ${EVT("In questa partita hai guadagnato", "This run you earned")} <b>+${pct(st.runGain)}</b> ${EVT("di Energia, per sempre.", "Energy, forever.")}`
      : EVT("Una tempesta di Entropia ha spezzato l'orologio della torre. Tocca i rocchetti per girarli e porta il moto dalla <b>molla</b> (a sinistra) a ogni <b>quadrante</b> (a destra) prima che scada il tempo. Un rocchetto crepato va prima riparato con un tocco; quelli col perno di bronzo sono fissi.",
        "An Entropy storm has broken the tower clock. Tap the gears to turn them and carry the motion from the <b>spring</b> (left) to every <b>dial</b> (right) before time runs out. A cracked gear must first be repaired with one tap; gears with a bronze pin are fixed.")
      + `<br><small>${EVT("Premio: ogni livello superato per la prima volta dà +0,5% di Energia per sempre; un record della settimana +0,15%. Più ti avvicini al massimo, meno cresce.", "Prize: each level cleared for the first time gives +0.5% Energy forever; a weekly record +0.15%. The closer you are to the max, the less it grows.")}</small>`;
    $("ck-go").textContent = st.phase === "lost" ? EVT("↻ Riprova dal livello 1", "↻ Try again from level 1") : EVT("▶ Comincia", "▶ Start");
  }
  function open() { st.open = true; if (st.phase !== "play") st.phase = "menu"; $("clock").hidden = false; ui(); requestAnimationFrame(draw); }
  function close() { st.open = false; if (st.phase === "play" || st.phase === "won") { st.phase = "lost"; const r = evRun("orologio"); r.plays++; saveMeta(); } $("clock").hidden = true; renderEvents(); }
  // per i test automatici: risolve il livello girando ogni pezzo nella posizione giusta
  function solve() { st.grid.forEach(c => { c.crack = false; c.m = c.sol; }); if (flow()) win(); return st.phase; }
  return { open, close, start, hit, st, solve, gen, flow, seed: s => { rng = seeded(s); } };
})();
$("ck-c").addEventListener("pointerdown", e => CK.hit(e));
$("ck-go").onclick = () => CK.start(); $("ck-x").onclick = () => CK.close();
// il pulsante Eventi mostra l'evento della settimana; le Sfide restano SOON
function evHub() {
  const cur = evCurrent(), L = EL() ? "en" : "it", B = META.ev.bonus, list = EV_LIST.map((e, i) => {
    const wk = ((evWeek() % 6) + 6) % 6, ahead = (i - wk + 6) % 6, d = new Date(EV_EPOCH + (evWeek() + ahead) * EV_WEEK);
    const when = ahead === 0 ? EVT("questa settimana", "this week") : EVT("dal ", "from ") + d.toLocaleDateString(L === "en" ? "en-GB" : "it-IT", { day: "numeric", month: "short" });
    const pz = { semi: EVT("Semi", "Seeds"), energia: EVT("Energia", "Energy"), spirito: EVT("Spirito", "Spirit") }[e.prize];
    return `<div class="gift"><h3>${e[L]}</h3><p>${when} · ${EVT("premio", "prize")}: ${pz}${e.ready ? "" : " · " + EVT("in preparazione", "coming soon")}</p>${e.ready ? `<button data-ev="${e.id}">${EVT("Gioca", "Play")}</button>` : ""}</div>`; }).join("");
  $("ev-h").textContent = EVT("🎉 Eventi della settimana", "🎉 Weekly events");
  $("ev-body").innerHTML = `<p>${EVT("Ogni settimana un evento diverso, a rotazione. L'evento passa, i premi restano per sempre e si sommano al tuo gioco.", "A different event every week, in rotation. The event passes, the prizes stay forever and add up in your game.")}</p>`
    + `<p><small>${EVT("Bonus degli eventi", "Event bonuses")}: ${EVT("Energia", "Energy")} +${pct(B.energia)} · ${EVT("Spirito", "Spirit")} +${pct(B.spirito)} · ${EVT("Semi", "Seeds")} +${pct(B.semi)}</small></p>` + list;
  $("ev-body").querySelectorAll("button[data-ev]").forEach(b => b.onclick = () => { $("evdlg").hidden = true; CK.open(); });
  $("evdlg").hidden = false;
}
renderEvents = function () { const cur = evCurrent();
  $("b-eventi").textContent = "🎉 " + EVT("Eventi", "Events") + " · " + cur[EL() ? "en" : "it"]; $("b-eventi").classList.toggle("live", cur.ready || EV_PROVA);
  const sf = evNow("sfida").length; $("b-sfide").textContent = sf ? "⚔ Sfide · SFIDA ATTIVA" : "⚔ Sfide · SOON"; $("b-sfide").classList.toggle("live", !!sf); };
$("b-eventi").onclick = evHub;
window.__ck = CK;
renderEvents();
