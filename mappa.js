// MAPPA DELL'UNIVERSO (solo prova): tutti i giocatori sparsi su una grande spirale disegnata a mano su papiro.
// Al centro chi ha il punteggio piu' alto (piu' pezzi d'Arca, poi Merito), poi la spirale si allarga: meno punteggio = piu' fuori.
// Usa le stesse righe della classifica su Firebase: nessun dato nuovo da salvare. Pensata per al massimo 5.000 giocatori.
// Per ognuno: l'Arca raggiunta (piu' grande, sopra), il nome e il Merito dello Spirito. Gli Automi rivali restano dichiarati.
// File separato da index.html: si aggancia solo a window.__am e ai dati gia' salvati nel dispositivo.
(() => {
  "use strict";
  const FB = { key: "AIzaSyBJxb0dIqbhUFnwWqPDifO0cXq65O5Fnkw", project: "anima-machinae" };
  const FB_DOCS = `https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents`;
  const MAP_KEY = "anima_machinae_mappa_v2", ARK_PIECES = 80;
  const EN = document.documentElement.lang === "en";
  const T = (it, en) => EN ? en : it;
  const ORDERS = ["Novizius Carbonis", "Artefix Rotarum", "Mechanicus Ventorum", "Ingegneriotronis", "Mastescientist", "Alchimagister Aetheris", "Filosofarca Temporis", "Illuminatus Lumenarca"];
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const BOT = navigator.webdriver && !/[?&]umano/.test(location.search) && !window.__mappaDemo;

  // ---------- stile ----------
  const css = `
#mp-btn { position: absolute; left: 10px; bottom: calc(env(safe-area-inset-bottom, 0px) + 10px); z-index: 3; width: 30px; height: 30px; min-width: 0; padding: 0;
  border-radius: 50%; display: grid; place-items: center; opacity: 0.8; box-shadow: 0 1px 6px rgba(60, 30, 10, 0.25); }
#mp-btn:hover { opacity: 1; } #mp-btn svg { width: 20px; height: 20px; display: block; }
#mappa { position: fixed; inset: 0; z-index: 50; background: #e8d6b0; touch-action: none; overscroll-behavior: contain; }
#mappa canvas { position: absolute; inset: 0; width: 100%; height: 100%; cursor: grab; }
#mappa canvas:active { cursor: grabbing; }
#mappa .mp-top { position: absolute; left: 10px; right: 10px; top: calc(env(safe-area-inset-top, 0px) + 8px); display: flex; gap: 8px; align-items: flex-start; pointer-events: none; }
#mappa .mp-title, #mappa .mp-note { text-shadow: 0 0 4px #ecdcb8, 0 0 10px #ecdcb8, 0 0 16px #ecdcb8; }
#mappa .mp-title { flex: 0 1 auto; margin-right: auto; background: rgba(232, 214, 176, 0.95); border-radius: 12px; padding: 4px 12px 6px; box-shadow: 0 1px 6px rgba(60, 30, 10, 0.18); font-family: var(--display); color: var(--sanguine); line-height: 1.1; }
#mappa .mp-title b { display: block; font-size: clamp(1.3rem, 5vw, 1.9rem); letter-spacing: 0.04em; }
#mappa .mp-title small { font-style: italic; font-size: 0.95rem; opacity: 0.85; }
#mappa .mp-tools { position: absolute; right: 10px; bottom: calc(env(safe-area-inset-bottom, 0px) + 12px); display: flex; flex-direction: column; gap: 6px; }
#mappa button { pointer-events: auto; min-width: 44px; min-height: 40px; font-size: 1rem; }
#mappa .mp-note { position: absolute; left: 10px; bottom: calc(env(safe-area-inset-bottom, 0px) + 12px); right: 84px; font-family: var(--display); font-style: italic;
  font-size: 0.85rem; color: var(--sanguine); pointer-events: none; background: rgba(232, 214, 176, 0.95); border-radius: 10px; padding: 4px 10px; box-shadow: 0 1px 6px rgba(60, 30, 10, 0.18); }
`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // spirale disegnata a mano: l'icona del pulsantino
  const SPIRAL_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 12c.8-.6 1.8.2 1.5 1.1-.4 1.3-2.3 1.4-3.1.4-1.1-1.4-.2-3.5 1.4-3.9 2.2-.6 4.2 1.2 4.1 3.4-.1 2.9-3 4.6-5.6 3.9C7 16 5.6 12.4 6.9 9.4c1.6-3.6 6-4.9 9.3-3.1 3.6 2 4.6 6.7 2.6 10.1"/><circle cx="19.5" cy="5" r=".8" fill="currentColor"/><circle cx="4.5" cy="18.5" r=".7" fill="currentColor"/></svg>`;

  // ---------- pannello ----------
  const box = document.createElement("div"); box.id = "mappa"; box.hidden = true;
  box.innerHTML = `<canvas aria-label="${T("Mappa dell'universo: i giocatori su una grande spirale", "Map of the universe: the players on a great spiral")}"></canvas>
<div class="mp-top"><div class="mp-title"><b>${T("Mappa dell'Universo", "Map of the Universe")}</b><small id="mp-sub"></small></div><button id="mp-close" aria-label="${T("Chiudi", "Close")}">✕</button></div>
<div class="mp-tools"><button id="mp-me">${T("◎ Io", "◎ Me")}</button><button id="mp-center" aria-label="${T("Centro della spirale", "Spiral centre")}">✺</button><button id="mp-in" aria-label="${T("Ingrandisci", "Zoom in")}">+</button><button id="mp-out" aria-label="${T("Riduci", "Zoom out")}">−</button></div>
<div class="mp-note" id="mp-note"></div>`;
  document.body.appendChild(box);
  const cv = box.querySelector("canvas"), ctx = cv.getContext("2d");
  const $m = id => document.getElementById(id);

  // ---------- dati ----------
  const RIVALS = [["Automa Ferrovento", 0.9], ["Automa Clessidra", 0.6], ["Automa Mantice", 0.42], ["Automa Pendolo", 0.3], ["Automa Bobina", 0.21], ["Automa Bronzeo", 0.14], ["Automa Vapore", 0.09], ["Automa Ruotadentata", 0.05]];
  function rivals() { // stessi Automi rivali della classifica
    const days = Math.max(0, (Date.now() - Date.UTC(2026, 11, 1)) / 864e5);
    return RIVALS.map(([n, sp], i) => { const g = Math.min(ARK_PIECES * 100, Math.round(days * sp * 100) + 5 * (RIVALS.length - i)), lv = 1 + (Math.floor(days * 24 * sp * 7 + i * 13) % 100);
      return { id: "bot" + i, nome: n, grado: g, merito: Math.round(Math.sqrt(g + 1) * 40 + lv * 10), bot: true }; });
  }
  // Dati: la classifica ordinata per grado (pezzi d'Arca), caricata a pagine da 300 SOLO quando la vista si allarga fin li'.
  // Tetto: i primi 4.999 posti (Automi rivali compresi). La prima pagina resta salvata nel dispositivo (si vede anche senza rete).
  const PAGE = 200, CAP = 4999, MAXP = 4999; // nella mappa entrano solo i primi 4.999 posti: chi e' fuori fa punteggio per entrare
  let DATA = lsGet(MAP_KEY, { list: [], at: 0 }), live = false, failAt = 0, busy = false, done = !!DATA.done, cursor = DATA.cursor || null, total = 0, myRank = 0;
  const num = x => x && x.integerValue !== undefined ? +x.integerValue : 0;
  const post = async (what, body) => { const r = await fetch(`${FB_DOCS}:${what}?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); if (!r.ok) throw 0; return r.json(); };
  const countWhere = async where => { const j = await post("runAggregationQuery", { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: "giocatori" }], ...(where ? { where } : {}) }, aggregations: [{ alias: "n", count: {} }] } });
    return +((j[0] && j[0].result && j[0].result.aggregateFields.n.integerValue) || 0); };
  async function fetchPage(first) {
    if (busy || BOT || window.__mappaDemo || (done && !first)) return; busy = true;
    try {
      if (first) { // conteggi: quanti giocatori in tutto e quanti stanno davanti a me (1 lettura ogni 1000 contati)
        total = await countWhere(null);
        const me = myLive(); myRank = me ? await countWhere({ fieldFilter: { field: { fieldPath: "grado" }, op: "GREATER_THAN", value: { integerValue: String(me.grado) } } }) + 1 : 0;
      }
      const q = { from: [{ collectionId: "giocatori" }], select: { fields: [{ fieldPath: "nome" }, { fieldPath: "grado" }, { fieldPath: "merito" }, { fieldPath: "obiettivo" }] },
        orderBy: [{ field: { fieldPath: "grado" }, direction: "DESCENDING" }, { field: { fieldPath: "__name__" }, direction: "DESCENDING" }], limit: PAGE };
      if (!first && cursor) q.startAt = { values: [{ integerValue: String(cursor[0]) }, { referenceValue: cursor[1] }], before: false };
      const rows = (await post("runQuery", { structuredQuery: q })).filter(x => x.document).map(x => x.document);
      const got = rows.map(d => { const f = d.fields || {}; return [d.name.split("/").pop(), (f.nome && f.nome.stringValue) || "", num(f.grado), num(f.merito), num(f.obiettivo)]; });
      if (rows.length) cursor = [num(rows[rows.length - 1].fields.grado), rows[rows.length - 1].name];
      const list = (first ? [] : DATA.list).concat(got);
      done = rows.length < PAGE || list.length >= CAP;
      DATA = { list, at: first ? Date.now() : DATA.at, total, myRank, done }; lsSet(MAP_KEY, { ...DATA, cursor }); live = true;
    } catch (e) { failAt = Date.now(); busy = false; build(); return; }
    failAt = 0;
    busy = false; build(); draw();
  }
  function myLive() {
    const am = window.__am, av = lsGet("anima_machinae_avatar_v1", { name: "", pub: true });
    if (!am || !av.name || av.pub === false) return null;
    return { nome: av.name, grado: Math.min(ARK_PIECES * 100, (am.META.arkP || 0) + am.S.step), merito: Math.max(am.META.bestMerit || 0, am.meritNow ? am.meritNow() : 0), obiettivo: am.S.step, me: true };
  }

  // ---------- spirale a due bracci: il punteggio piu' alto al centro, chi ne ha meno sempre piu' fuori ----------
  const B = 58, STEP = 250, S0 = 700; // distanza fra i bracci = pi*B, passo lungo il braccio
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const thOf = i => Math.sqrt(2 * (S0 + Math.floor(i / 2) * STEP) / B);
  function spot(i) { if (i === 0) return [0, 30, 0]; i--; const th = thOf(i), r = B * th, a = th + (i % 2) * Math.PI; return [r * Math.cos(a), r * Math.sin(a), th]; }
  const idxAtR = r => Math.max(0, Math.floor(2 * ((B * (r / B) ** 2 / 2) - S0) / STEP) + 3);
  let P = [], meIdx = -1, maxTh = 3, loadedN = 0;
  const byScore = (a, b) => b.grado - a.grado || b.merito - a.merito || (a.id < b.id ? -1 : 1);
  function build() {
    const auth = lsGet("anima_machinae_auth_v1", null), uid = auth && auth.uid;
    const src = window.__mappaDemo || DATA.list, fin = window.__mappaDemo ? true : (DATA.done ?? done);
    let list = src.filter(x => x[1]).map(([id, nome, grado, merito, obiettivo]) => ({ id, nome, grado, merito, obiettivo }));
    const floor = fin || !list.length ? -1 : list[list.length - 1].grado; // sotto questo grado non so ancora chi c'e'
    const mine = myLive(); let meOut = null;
    if (mine) { const i = list.findIndex(x => x.id === uid); if (i >= 0) list[i] = { ...list[i], ...mine }; else if (mine.grado >= floor) list.push({ id: uid || "io", ...mine }); else meOut = { id: uid || "io", ...mine }; }
    const riv = []; // gli Automi rivali NON stanno nella mappa (decisione utente 2/12): solo giocatori veri
    list = list.concat(riv.filter(x => x.grado >= floor)).sort(byScore);
    loadedN = list.length;
    let outMsg = "";
    if (meOut) { // io sono piu' in basso di quanto caricato: mi metto al mio posto in classifica, il resto si carica avvicinandosi
      const at = Math.max(list.length, (DATA.myRank || myRank || list.length + 1) - 1 + riv.filter(x => x.grado > meOut.grado).length);
      if (at < MAXP) list[at] = meOut; else outMsg = T(`Sei al posto ${at + 1}: nella mappa entrano i primi ${MAXP.toLocaleString("it-IT")}. ${at + 1 - MAXP === 1 ? "Ti manca 1 posto." : `Ti mancano ${at + 1 - MAXP} posti.`} Costruisci più Arca per entrare! `, `You are rank ${at + 1}: the map shows the first ${MAXP.toLocaleString("en-GB")}. You need ${at + 1 - MAXP} more places. Build more Ark to get in! `); }
    else if (mine) { const k = list.findIndex(x => x && x.me);
      if (k >= MAXP) { const last = list[MAXP - 1], need = last.grado - mine.grado + 1;
        outMsg = T(`Sei al posto ${k + 1}: nella mappa entrano i primi ${MAXP.toLocaleString("it-IT")}. ${need === 1 ? "Ti manca 1 punto Arca" : `Ti mancano ${need} punti Arca`} per entrare! `, `You are rank ${k + 1}: the map shows the first ${MAXP.toLocaleString("en-GB")}. You need ${need} more Ark points to get in! `); } }
    list.length = Math.min(list.length, MAXP);
    meIdx = -1; P = [];
    list.forEach((x, i) => { if (!x) return; const [px, py] = spot(i), h = hash(x.id + ""); if (x.me) meIdx = P.length;
      P.push({ ...x, x: px + (h - 0.5) * 40, y: py + (hash(x.nome) - 0.5) * 30, n: i + 1 }); });
    const N = Math.max(list.length, (DATA.total || total) + riv.length); maxTh = Math.max(3, thOf(Math.min(N, MAXP) - 1));
    const people = Math.max(DATA.total || total, P.filter(x => !x.bot).length);
    $m("mp-sub").textContent = `${people} ${people === 1 ? T("anima", "soul") : T("anime", "souls")}`;
    $m("mp-note").textContent = outMsg + (!failAt || window.__mappaDemo ? "" : DATA.at ? T("Offline: mappa salvata l'ultima volta. ", "Offline: map saved last time. ") : "")
      + T("Al centro chi ha costruito più Arca, poi sempre più fuori. Solo giocatori veri.", "The most advanced Ark at the centre, then further out. Real players only.");
    $m("mp-me").hidden = meIdx < 0;
  }
  // se la vista arriva oltre i giocatori gia' caricati, chiedo la pagina successiva (una alla volta)
  function needMore(x0, x1, y0, y1) {
    if (busy || done || window.__mappaDemo || box.hidden || Date.now() - failAt < 60000) return;
    const far = Math.max(Math.hypot(x0, y0), Math.hypot(x1, y0), Math.hypot(x0, y1), Math.hypot(x1, y1));
    if (idxAtR(far + 200) > loadedN) fetchPage(false);
  }

  // ---------- vista ----------
  const cam = { x: 0, y: 0, z: 0.8 };
  let W = 0, H = 0, DPR = 1, raf = 0;
  const zMin = () => Math.min(0.6, Math.min(W, H) / (2.3 * (B * maxTh + 300)));
  const clampZ = z => Math.max(zMin(), Math.min(2.6, z));
  function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); W = box.clientWidth; H = box.clientHeight; cv.width = W * DPR; cv.height = H * DPR; draw(); }
  function draw() { if (box.hidden) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }
  const INK = "#9a3a20", INK2 = "rgba(154,58,32,", BLUE = "#1f3f6e", GREEN = "#3f7a5c";

  // linea tremolante come a mano libera
  function handLine(pts, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
  // piccola Arca a linee sottili: piu' pezzi = piu' anelli d'orbita e vele piene
  // l'Arca a linee: tante costole quanto il livello raggiunto (1 = una linea sola, 100 = Arca piena di linee)
  function arkLines(x, y, s, n, col) {
    n = Math.max(1, Math.min(100, n | 0));
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.lineWidth = Math.max(0.4, s / 150);
    let lo = 0, hi = 0;
    ctx.beginPath();
    for (let k = 0; k < n; k++) { // dal centro verso le punte, alternando: 0, +1, -1, +2, -2 ...
      const j = k === 0 ? 0 : (k % 2 ? (k + 1) / 2 : -k / 2), u = j / 50, d = s * 0.62 * Math.sqrt(Math.max(0, 1 - u * u)), xx = u * s;
      lo = Math.min(lo, xx); hi = Math.max(hi, xx);
      ctx.moveTo(xx, -s * 0.05 * (1 - u * u)); ctx.quadraticCurveTo(xx * 0.9, d * 0.8, xx * 0.82, d);
    }
    ctx.stroke();
    if (n > 1) { ctx.lineWidth = Math.max(0.8, s / 30); ctx.beginPath(); ctx.moveTo(lo - s * 0.04, 0); ctx.lineTo(hi + s * 0.04, 0); ctx.stroke(); } // ponte
    ctx.restore();
  }

  function paint() {
    const z = cam.z; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // fondo papiro con vignetta
    const gr = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75);
    gr.addColorStop(0, "#efe0bd"); gr.addColorStop(0.65, "#e5d1a6"); gr.addColorStop(1, "#cfb37c"); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const sx = wx => (wx - cam.x) * z + W / 2, sy = wy => (wy - cam.y) * z + H / 2;
    const x0 = cam.x - W / 2 / z, x1 = cam.x + W / 2 / z, y0 = cam.y - H / 2 / z, y1 = cam.y + H / 2 / z;
    // bracci della spirale (linee sottili, tremolanti)
    const dth = Math.max(0.02, Math.min(0.25, 6 / (B * z * 6)));
    for (let arm = 0; arm < 2; arm++) for (let pass = 0; pass < 2; pass++) {
      const pts = []; for (let th = 0.6; th <= maxTh + 2.5; th += dth) { const r = B * th + Math.sin(th * 7 + arm + pass * 3) * 5 * (pass ? 1 : -1), a = th + arm * Math.PI + pass * 0.012;
        const wx = r * Math.cos(a), wy = r * Math.sin(a); if (wx < x0 - 200 || wx > x1 + 200 || wy < y0 - 200 || wy > y1 + 200) { if (pts.length) { handLine(pts, pass ? 0.7 : 1.4, INK2 + (pass ? "0.25)" : "0.4)")); pts.length = 0; } continue; }
        pts.push([sx(wx), sy(wy)]); }
      if (pts.length) handLine(pts, pass ? 0.7 : 1.4, INK2 + (pass ? "0.25)" : "0.4)"));
    }
    // giocatori: solo quelli dentro lo schermo
    const det = z >= 0.42, mid = z >= 0.2;
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    needMore(x0, x1, y0, y1);
    for (const p of P) {
      if (p.x < x0 - 200 || p.x > x1 + 200 || p.y < y0 - 200 || p.y > y1 + 200) continue;
      const X = sx(p.x), Y = sy(p.y), col = p.me ? BLUE : p.bot ? GREEN : INK;
      if (!mid) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X, Y, p.me ? 5 : Math.max(0.7, Math.min(4, z * 12)) * (1 + p.grado / 4000), 0, 7); ctx.fill();
        if (p.me) { ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X, Y, 12, 0, 7); ctx.stroke(); } continue; }
      const f = z, lvl = Math.max(1, Math.min(100, p.obiettivo || 1)), prest = ORDERS[Math.min(7, Math.floor(p.grado / 1000))] + " " + lvl;
      const name = (p.me || p.bot || !window.__shownName ? p.nome : window.__shownName(p.nome)) + (p.me ? " (" + T("tu", "you") + ")" : "");
      // sopra, piu' grande delle scritte: l'Arca con tante linee quanto il livello
      arkLines(X, Y - 78 * f, 78 * f, lvl, col);
      ctx.fillStyle = col; ctx.textAlign = "center";
      // sotto le scritte nulla: un filo dello stesso colore del papiro stacca le lettere dalla spirale
      ctx.strokeStyle = "#ebdbb6"; ctx.lineJoin = "round"; ctx.lineWidth = Math.max(2, 5 * f);
      ctx.font = `600 ${22 * f}px "Cormorant Garamond", Georgia, serif`; ctx.strokeText(name, X, Y); ctx.fillText(name, X, Y);
      ctx.font = `italic ${16 * f}px "STIX Two Text", Georgia, serif`; ctx.strokeText(prest, X, Y + 21 * f); ctx.fillText(prest, X, Y + 21 * f);
    }
  }

  // ---------- comandi: trascina, rotella, pizzico ----------
  const ptrs = new Map(); let pinch = null;
  const zoomAt = (nz, mx, my) => { nz = clampZ(nz); const wx = cam.x + (mx - W / 2) / cam.z, wy = cam.y + (my - H / 2) / cam.z; cam.z = nz; cam.x = wx - (mx - W / 2) / nz; cam.y = wy - (my - H / 2) / nz; draw(); };
  cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); fly = null;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.z }; } });
  cv.addEventListener("pointermove", e => { if (!ptrs.has(e.pointerId)) return; const old = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) { cam.x -= (e.clientX - old[0]) / cam.z; cam.y -= (e.clientY - old[1]) / cam.z; draw(); }
    else if (ptrs.size === 2 && pinch) { const [a, b] = [...ptrs.values()], r = box.getBoundingClientRect(); zoomAt(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); } });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); const r = box.getBoundingClientRect(); zoomAt(cam.z * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  // volo morbido verso un punto
  let fly = null;
  function flyTo(x, y, z) { fly = { x, y, z: clampZ(z), t0: performance.now(), from: { ...cam } }; step(); }
  function step() { if (!fly) return; const k = Math.min(1, (performance.now() - fly.t0) / 700), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    cam.x = fly.from.x + (fly.x - fly.from.x) * e; cam.y = fly.from.y + (fly.y - fly.from.y) * e; cam.z = fly.from.z * Math.pow(fly.z / fly.from.z, e); paint(); if (k < 1) requestAnimationFrame(step); else fly = null; }
  const goMe = () => { const p = P[meIdx]; if (p) flyTo(p.x, p.y - 10, Math.max(0.9, cam.z)); };
  $m("mp-me").onclick = goMe;
  $m("mp-center").onclick = () => flyTo(0, 0, 0.7);
  $m("mp-in").onclick = () => zoomAt(cam.z * 1.5, W / 2, H / 2);
  $m("mp-out").onclick = () => zoomAt(cam.z / 1.5, W / 2, H / 2);
  $m("mp-close").onclick = () => { box.hidden = true; };
  window.addEventListener("keydown", e => { if (!box.hidden && e.key === "Escape") box.hidden = true; });
  window.addEventListener("resize", () => { if (!box.hidden) resize(); });

  function openMap() {
    box.hidden = false; build(); resize();
    const p = P[meIdx]; if (p) { cam.x = p.x; cam.y = p.y - 10; cam.z = 0.9; } else { cam.x = 0; cam.y = 0; cam.z = 0.7; }
    draw();
    if (Date.now() - DATA.at > 30 * 60000) { done = false; cursor = null; fetchPage(true); } // copia salvata valida 30 minuti: riaprire non costa letture
  }

  // ---------- pulsantino nel foglio (in basso a sinistra) ----------
  const btn = document.createElement("button"); btn.id = "mp-btn"; btn.innerHTML = SPIRAL_SVG;
  btn.title = T("Mappa dell'universo", "Map of the universe"); btn.setAttribute("aria-label", btn.title);
  btn.onclick = openMap;
  const stage = document.getElementById("stage"); (stage || document.body).appendChild(btn);
  window.__mappa = { open: openMap, build, P: () => P, cam };
})();
