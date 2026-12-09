// GUIDA E INTERFACCIA NUOVA (anteprima 3/12/2026).
// 1) Pannelli: un solo gruppo di comandi alla volta, scelto da una fila di icone; obiettivo e riserve principali sempre in vista.
// 2) Guida: per i primi obiettivi (e poi a richiesta col tasto Aiuto) un fumetto dice cosa fare ADESSO
//    e una freccia lampeggiante indica dove: il punto del foglio, la macchina, il pulsante o l'icona del gruppo da aprire.
//    I consigli sono calcolati dallo stato vero della partita (macchine, nastri, ricette), non da un copione fisso.
// 3) Festa a ogni obiettivo compiuto; primo giro dell'interfaccia per chi arriva la prima volta.
// Solo lettura dello stato: la guida non costruisce e non collega nulla al posto del giocatore. Non tocca i salvataggi.
(() => {
  "use strict";
  const a = window.__am; if (!a || !a.S) return;
  const S = a.S, EN = document.documentElement.lang === "en", T = (it, en) => EN ? en : it;
  const BOT = !!navigator.webdriver;
  const $ = id => document.getElementById(id);
  const GKEY = "anima_machinae_guida_v1", AUTO_STEPS = 15;
  let G = { tab: "build", off: false, tour: false };
  try { G = { ...G, ...JSON.parse(localStorage.getItem(GKEY) || "{}") }; } catch (e) {}
  const saveG = () => { try { localStorage.setItem(GKEY, JSON.stringify(G)); } catch (e) {} };
  const fmt = v => Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + "M" : Math.abs(v) >= 1e4 ? Math.round(v / 1e3) + "k" : Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + "k" : String(Math.floor(v));
  window.__guida = { log: [], errors: 0 }; // per il robot di prova
  // aiuti piu' calmi (prova 3/12): un consiglio non sparisce a meta'; pausa fra un consiglio e l'altro; dal livello 30 l'Aiuto costa 8 π (1 π col Premium, 4/12)
  const HOLD = 25000, GAP = 4000, PAY_FROM = 29;
  let shown = null, held = null, shownAt = 0, userAct = 0, gapUntil = 0, helpPaid = false;
  const idOf = v => v ? (v.text || "") + "|" + (v.el || "") : "";
  addEventListener("pointerdown", () => { userAct = performance.now(); }, true); addEventListener("keydown", () => { userAct = performance.now(); }, true);
  // 8/12: un consiglio conta come eseguito solo se il giocatore agisce proprio su cio' che indica
  // (il pulsante che lampeggia, un tocco sul foglio per una casella, il trascinamento del nastro indicato).
  // Spostare il foglio per guardare o toccare altrove non conta piu'.
  // Il consiglio su una macchina resta su quella macchina finche' serve: niente piu' scadenza di 25 s.
  let hitAt = 0, lockUid = -1, lockStep = -1, cvDown = null;
  const premium = () => { const p = a.META && a.META.premium; return !!p && Object.values(p).some(Boolean); };
  const HELP_COST = 8, HELP_COST_PREMIUM = 1;
  // 5/12: dopo la prima Rinascita l'Aiuto si paga sempre e i consigli automatici non tornano (prima ripartivano gratis a ogni Rinascita)
  const reborn = () => !!(a.META && a.META.rebirths > 0);
  const autoOn = () => !G.off && !reborn() && S.step < AUTO_STEPS;
  const helpCost = () => BOT || (S.step < PAY_FROM && !reborn()) ? 0 : premium() ? HELP_COST_PREMIUM : HELP_COST;
  let boardKey = "", collapsedFor = "", helpOn = false, helpStep = -1, coachShown = false, lastAdv = "", pulsed = null, panKey = "", panT = 0, cur = null;

  // ---------------- PANNELLI A ICONE ----------------
  document.body.classList.add("ui2"); if (BOT) document.body.classList.add("c-bot");
  const dock = $("dock"), cards = $("cards");
  const goalCard = document.querySelector('.card[data-k="goal"]');
  goalCard.id = "goal-strip"; dock.insertBefore(goalCard, cards);
  document.querySelectorAll(".card.compact").forEach(c => c.classList.remove("compact"));
  const more = document.createElement("button"); more.className = "g-more"; goalCard.appendChild(more);
  const gText = $("g-text");
  const toggleGoal = () => { goalCard.classList.toggle("open"); if (goalCard.classList.contains("open") && !G.mini && G.tab) setTab(null); };
  gText.addEventListener("click", toggleGoal); more.onclick = toggleGoal;
  // avvisi dell'obiettivo (energia, cosa manca...): una sola riga fissa; se il testo non entra scorre di lato a ciclo, come i titoli del TG
  const gProg = $("g-prog"), ticker = document.createElement("div"); ticker.id = "g-ticker"; ticker.innerHTML = "<span></span>"; gProg.after(ticker);
  const tSpan = ticker.firstChild; let tickUntil = 0;
  function renderTicker() {
    const t = gProg.textContent.replace(/\s+/g, " ").trim(); if (tSpan.dataset.t === t) return;
    if (ticker.classList.contains("run") && Date.now() < tickUntil) return; // un avviso lungo scorre almeno 3 volte prima di cambiare
    tSpan.dataset.t = t; tSpan.textContent = t; ticker.classList.remove("run"); tSpan.style.removeProperty("--d"); tSpan.style.removeProperty("--w");
    const over = tSpan.scrollWidth - ticker.clientWidth;
    if (over > 4) { tSpan.textContent = t + "     ·     " + t; const w = tSpan.scrollWidth / 2; tSpan.style.setProperty("--w", -w + "px"); tSpan.style.setProperty("--d", Math.max(8, w / 45) + "s"); ticker.classList.add("run"); tickUntil = Date.now() + 3 * Math.max(8, w / 45) * 1000; }
  }
  const mini = document.createElement("div"); mini.id = "mini"; $("dock-head").appendChild(mini);
  // pulsantino: riduce i pannelli a una striscia bassa (obiettivo + icone) per vedere tutta la mappa, e li riapre
  const shrink = document.createElement("button"); shrink.id = "b-shrink"; shrink.type = "button"; $("dock-head").appendChild(shrink);
  function setMiniDock(on) { G.mini = !!on; saveG(); document.body.classList.toggle("dock-mini", G.mini); if (typeof setSheet === "function") setSheet(false); goalCard.classList.remove("open");
    shrink.textContent = G.mini ? T("▴ Apri", "▴ Open") : T("▾ Riduci", "▾ Shrink");
    shrink.title = G.mini ? T("Riapri i pannelli a metà schermo", "Open the panels to half screen") : T("Riduci i pannelli: la mappa prende quasi tutto lo schermo", "Shrink the panels: the map takes almost the whole screen"); }
  shrink.onclick = () => setMiniDock(!G.mini);
  // da ridotto: un tocco su un'icona apre quella scheda sopra la striscia (max metà schermo), un altro tocco la richiude
  let sheet = false;
  function setSheet(on) { sheet = !!on && G.mini; document.body.classList.toggle("sheet-on", sheet); if (sheet) { sizeSheet(); cards.scrollTop = 0; } if (typeof sheetState === "function") sheetState(); }
  function sizeSheet() { if (!sheet) { cards.style.removeProperty("bottom"); cards.style.removeProperty("max-height"); return; }
    const top = dock.getBoundingClientRect().top; cards.style.bottom = Math.max(0, innerHeight - top) + "px"; cards.style.maxHeight = Math.max(120, top - (G.tab === "build" ? 8 : innerHeight * 0.5)) + "px"; }
  addEventListener("resize", sizeSheet);
  // scelta una macchina da costruire, la scheda si richiude da sola: il foglio torna libero per posarla
  // 8/12: scelto un pulsante dentro una scheda (es. una macchina in Costruisci, Ripara nella scheda Macchina),
  // la scheda si chiude da sola: niente piu' risalire a cercare l'icona per richiuderla.
  cards.addEventListener("click", e => {
    const b = e.target.closest('button, [id^="pal-"]'), card = b && b.closest("#cards > .card");
    if (!b || !card || b.closest(".card > header") || b.disabled) return;
    const k = card.id === "panel" ? "panel" : card.dataset.k;
    if (!["build", "cmd", "pools", "rank", "arca", "panel"].includes(k)) return;
    closeCard(k);
  }, true); // in cattura: vale anche per i pulsanti che fermano il click (es. Suono)
  // 8/12: anche la scheda Macchina si chiude dopo ogni comando (Ripara, n + 1, ricetta...), cosi' si vede subito il risultato
  let panelShut = false;
  function closeCard(k) { setTimeout(() => {
    if (k === "panel") { if (S.selected >= 0) { panelShut = true; a.showPanel(null); } return; } // si lascia la macchina: un nuovo tocco su di lei riapre la scheda
    if (G.mini) setSheet(false); else if (G.tab === k) setTab(null); }, 0); }
  $("p-recipe").addEventListener("change", () => closeCard("panel"));
  window.__guidaPanel = { // per il tocco sulla macchina gia' scelta (index.html)
    isOpen: () => G.tab === "panel" && (!G.mini || sheet),
    close: () => closeCard("panel"),
    open: () => { if (G.tab !== "panel") { if (G.tab) prevTab = G.tab; G.tab = "panel"; renderTabs(); } if (G.mini) setSheet(true); } };
  // da ridotto: un tocco sul titolo dell'obiettivo mostra il testo intero (la striscia cresce solo verso l'alto, le icone restano ferme)
  goalCard.addEventListener("click", e => { if (e.target.closest("button,a,#g-text")) return; if (!G.mini && G.tab && !goalCard.classList.contains("open")) setTab(null); toggleGoal(); });
  // 8/12: tocco sulla scheda Obiettivo = la visuale va sulla macchina che serve (se e' gia' sul foglio),
  // altrimenti sul giacimento dove posarla. Se non c'e' nulla da mostrare, la visuale resta ferma. Solo vista.
  function goalSpot() {
    const st = a.PROG.steps[S.step]; if (!st) return null;
    const here = m => a.machineAt(m.x, m.y) === m; // sulla faccia che si sta guardando
    const ms = [...S.machines.values()].filter(here), c = a.cam;
    const near = list => list.sort((p, q) => (p.idle ? 0 : 1) - (q.idle ? 0 : 1) || Math.hypot(p.x * a.GRID - c.x, p.y * a.GRID - c.y) - Math.hypot(q.x * a.GRID - c.x, q.y * a.GRID - c.y))[0] || null;
    const onDep = (m, mat) => S.deposits.get(a.key(m.x, m.y)) === mat;
    const makes = mat => ms.filter(m => m.recipe === mat || (a.EXTRACT.includes(m.type) && onDep(m, mat)));
    const pick = g => {
      switch (g.type) {
        case "build": case "run": case "level": return near(ms.filter(m => m.type === g.machine && (!g.on || onDep(m, g.on)) && (!g.recipe || m.recipe === g.recipe)));
        case "link": return near(ms.filter(m => m.type === g.from && (!g.from_on || onDep(m, g.from_on)))) || near(ms.filter(m => m.type === g.to));
        case "produce": return near(makes(g.material));
        case "store": return near(ms.filter(m => a.isStorage(m.type) && (m.bin[g.material] || 0) > 0)) || near(makes(g.material)) || near(ms.filter(m => a.isStorage(m.type)));
      } return null; };
    // prima le parti del compito che mancano ancora ("also"), poi il compito principale
    const parts = (st.goal.also || []).filter(g => { const [v, n] = a.goalProgress0(g); return v < n; }).concat([st.goal]);
    for (const g of parts) { const m = pick(g); if (m) return m; }
    // nessuna macchina: il giacimento dove posarla, se il compito ne chiede uno
    const g = st.goal, mat = g.on || (g.type === "produce" || g.type === "store" ? g.material : null);
    if (!mat || !a.materials[mat] || !a.matOn(mat) || (a.materials[mat].face === "verso") !== (S.face === 1)) return null;
    let best = null, bd = Infinity;
    for (const [k, d] of S.deposits) { if (d !== mat) continue; const [x, y] = k.split(",").map(Number); if (!a.inSheet(x, y) || a.machineAt(x, y)) continue;
      const dd = Math.hypot(x * a.GRID - c.x, y * a.GRID - c.y); if (dd < bd) { bd = dd; best = { x, y }; } }
    return best;
  }
  goalCard.addEventListener("click", e => { if (e.target.closest("button,a")) return;
    const h = coachShown && cur ? (cur.mu !== undefined ? S.machines.get(cur.mu) : cur.cell || cur.ring || (cur.drag && cur.drag.a)) : null; // con l'Aiuto aperto: la sua macchina
    const p = h || goalSpot(); if (p) { panKey = ""; panTo(p.x, p.y); } });

  const ICO = {
    build: '<path d="M14 4l6 6-3 3-6-6zM12.5 8.5L4 17l3 3 8.5-8.5"/>',
    panel: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/><circle cx="12" cy="12" r="6.5"/>',
    pools: '<path d="M12 4v15M7 20h10M4 8h16M6.5 8l-3 6h6zM17.5 8l-3 6h6z"/>',
    cmd: '<path d="M5 6h14M5 12h14M5 18h14"/><circle cx="3" cy="6" r=".6"/><circle cx="3" cy="12" r=".6"/><circle cx="3" cy="18" r=".6"/>',
    rank: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M8.5 20h7M8 6H5a3 3 0 0 0 3.5 4M16 6h3a3 3 0 0 1-3.5 4"/>',
    arca: '<path d="M3 15h18l-3 4.5H6zM12 3v12M12 4l6 9.5h-6M12 6l-4 7.5h4"/>',
    help: '<path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.8 10.6c.8.7 1.3 1.6 1.3 2.6h5c0-1 .5-1.9 1.3-2.6A6 6 0 0 0 12 3z"/>'
  };
  const TABS = [["build", "Costruisci", "Build"], ["panel", "Macchina", "Machine"], ["pools", "Riserve", "Reserves"], ["cmd", "Comandi", "Commands"], ["rank", "Classifica", "Ranking"], ["arca", "Arca", "Ark"], ["help", "Aiuto", "Help"]];
  const tabsEl = document.createElement("nav"); tabsEl.id = "tabs"; tabsEl.setAttribute("aria-label", T("Gruppi di comandi", "Command groups")); dock.insertBefore(tabsEl, cards);
  const tabBtn = {};
  for (const [k, it, en] of TABS) {
    const b = document.createElement("button"); b.id = "tab-" + k; b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[k] + "</svg><span>" + T(it, en) + "</span>";
    b.onclick = () => { if (k === "panel" && !(S.selected >= 0 && S.machines.has(S.selected))) { const m = S.machines.get(newM) || [...S.machines.values()].pop(); if (m) a.showPanel(m); return; }
      if (k === "help") { let c = helpCost(); const again = coachShown && c > 0; // 8/12: con l'Aiuto aperto, un nuovo tocco (pagato) passa al prossimo consiglio
        let easy = false; if (c > 0 && (!coachShown || again)) { try { const r0 = advise(); easy = !!r0 && !!r0.calm; } catch (e) {} } // "Va tutto bene" (niente di obbligatorio da fare): Premium gratis, normali 1 π
        if (easy) c = premium() ? 0 : 1;
        if (easy && c === 0) showToast("<b>💡 " + T("Aiuto gratis", "Free help") + "</b><span>" + T("Questo consiglio è gratis per i Premium.", "This tip is free for Premium players.") + "</span>");
        if (!coachShown || again) { if (c > 0) { if (S.pools.parti < c) { showToast("<b>💡 " + T("Aiuto: servono ", "Help: you need ") + c + " π</b><span>" + T("Ne hai ", "You have ") + Math.floor(S.pools.parti) + ". " + T("Con il Premium un aiuto costa 1 π.", "With Premium, help costs 1 π.") + "</span>"); return; } S.pools.parti -= c; showToast("<b>💡 " + T("Aiuto: −", "Help: −") + c + " π</b>" + (easy ? "<span>" + T("Va tutto bene: questo consiglio costa solo 1 π. Con il Premium è gratis.", "All is well: this tip costs only 1 π. With Premium it is free.") + "</span>" : "")); } helpPaid = true; } // ogni tocco su Aiuto (gratis o pagato) = un solo consiglio
        if (again) { shown = null; held = null; lockUid = -1; boardKey = ""; panKey = ""; helpOn = true; helpStep = S.step; stuckNudge(false); lastAdv = ""; return; }
        helpOn = !coachShown; if (helpOn) helpStep = S.step; else if (autoOn()) { G.off = true; saveG(); } stuckNudge(false); lastAdv = ""; return; }
      if (G.mini) { if (sheet && G.tab === k) setSheet(false); else { setTab(k); setSheet(true); } renderTabs(); return; }
      setTab(G.tab === k ? null : k); };
    if (k === "help" || k === "rank") { b.classList.add("help-top"); if (k === "rank") b.classList.add("rank-top"); document.body.appendChild(b); } else tabsEl.appendChild(b); tabBtn[k] = b;
  }
  // un tocco sul titolo della scheda aperta la richiude
  cards.addEventListener("click", e => { const h = e.target.closest(".card > header"); if (!h || e.target.closest("button,a,input,select")) return;
    if (G.mini) setSheet(false); else setTab(null); });
  const cardOf = k => k === "panel" ? $("panel") : cards.querySelector('.card[data-k="' + k + '"]');
  let prevTab = "build";
  function setTab(k) { if (k && !G.mini) goalCard.classList.remove("open");
    if (k !== "panel" && G.tab !== "panel") prevTab = G.tab || prevTab;
    G.tab = k; if (k !== "panel") saveG(); renderTabs();
  }
  function renderTabs() {
    const sel = S.selected >= 0 && S.machines.has(S.selected);
    tabBtn.panel.hidden = !S.machines.size;
    if (G.tab === "panel" && !sel) G.tab = prevTab || "build";
    for (const [k] of TABS) if (tabBtn[k]) tabBtn[k].classList.toggle("on", k === "help" ? coachShown : G.tab === k && (!G.mini || sheet));
    cards.querySelectorAll(":scope > .card").forEach(c => c.classList.toggle("tab-on", c === cardOf(G.tab)));
    document.body.classList.toggle("card-on", !!G.tab && !G.mini);
    sheetState();
  }
  // 8/12: Macchina o Costruisci aperte -> Obiettivo ridotto a una riga; Costruisci grande per trovare subito l'icona.
  //       Un piccolo suono di carta quando una scheda si apre o si chiude.
  let lastOpen = "";
  function sheetState() {
    const open = G.tab && (!G.mini || sheet) ? G.tab : "";
    document.body.classList.toggle("goal-min", (open === "panel" || open === "build") && !goalCard.classList.contains("open"));
    document.body.classList.toggle("build-big", open === "build");
    document.body.classList.toggle("sheet-on", !!open);
    if (open !== lastOpen) { const was = lastOpen; lastOpen = open; if ((open === "panel" || open === "build") && goalCard.classList.contains("open")) goalCard.classList.remove("open"); // 8/12: si richiude solo quando APRI Macchina/Costruisci, poi un tocco sull'Obiettivo lo riapre if (G.mini && sheet) sizeSheet();
      if (!BOT && a.Snd && a.Snd.sheet) try { a.Snd.sheet(!!open && (!was || open !== was)); } catch (e) {} }
  }
  let lastSel = S.selected;
  let newM = -1, maxUid = Math.max(-1, ...[...S.machines.keys()]);
  function watchNew() { tabBtn.panel.hidden = !S.machines.size;
    for (const m of S.machines.values()) if (m.uid > maxUid) { maxUid = m.uid; if (a.recipesOn(m.type).length >= 2) newM = m.uid; }
    if (newM >= 0 && (S.selected === newM || !S.machines.has(newM))) newM = -2;
    tabBtn.panel.classList.toggle("c-blink", newM >= 0 && !(G.tab === "panel" && S.selected >= 0));
  }
  function watchSel() {
    if (S.selected === lastSel) return; lastSel = S.selected;
    if (S.selected >= 0) { if (G.tab !== "panel") prevTab = G.tab || prevTab; G.tab = "panel"; cards.scrollTop = 0; if (G.mini) setSheet(true); }
    else if (G.tab === "panel") { G.tab = null; if (G.mini) setSheet(false); } // chiusa dopo un comando: non si apre un'altra scheda
    panelShut = false;
    renderTabs();
  }
  if (G.tab === "panel") G.tab = "build";
  setMiniDock(G.mini); renderTabs();

  function renderMini() {
    const p = S.pools, out = [];
    if (a.uiOn("parti")) out.push(`<span title="${T("Parti: servono per costruire", "Parts: used to build")}"><i>π</i>${fmt(p.parti)}</span>`);
    if (a.uiOn("energia")) out.push(`<span class="${p.energia < 5 && a.energyBalance() < 0 && S.machines.size ? "low" : ""}" title="${T("Energia", "Energy")}"><i>E</i>${fmt(p.energia)}</span>`);
    if (a.uiOn("cibo")) out.push(`<span title="${T("Cibo", "Food")}"><i>κ</i>${fmt(p.cibo)}</span>`);
    if (a.uiOn("psi") || S.psi > 0) out.push(`<span title="${T("Spirito", "Spirit")}"><i>Ψ</i>${S.psi.toFixed(1)}</span>`);
    const h = out.join(""); if (mini.innerHTML !== h) mini.innerHTML = h;
    const over = gText.scrollHeight > gText.clientHeight + 2;
    more.hidden = !over && !goalCard.classList.contains("open");
    more.textContent = goalCard.classList.contains("open") ? T("▴ meno", "▴ less") : T("▾ leggi tutto", "▾ read all");
  }

  // ---------------- CONSIGLIERE: cosa fare adesso ----------------
  const ms = () => [...S.machines.values()];
  const dep = (x, y) => S.deposits.get(a.key(x, y));
  const nm = t => (a.defOf(t) || {}).name || t;
  const mn = id => (a.materials[id] || {}).name || id;
  const matFace = id => (a.materials[id] || {}).face === "verso" ? 1 : 0;
  const near = (list, p) => list.slice().sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y))[0];
  const busy = (x, y, f) => ms().some(m => m.x === x && m.y === y && (m.face === f || m.type === "specchio"));
  const isExt = t => a.EXTRACT.includes(t);
  const makes = (m, mat) => isExt(m.type) ? dep(m.x, m.y) === mat : m.recipe === mat;
  const suppliers = mat => ms().filter(m => makes(m, mat));
  const linksTo = m => S.links.filter(l => l.to === m.uid).map(l => S.machines.get(l.from)).filter(Boolean);
  function hasInput(c, mat) {
    return linksTo(c).some(s => makes(s, mat) || (a.isStorage(s.type) && ((s.bin[mat] || 0) > 0 || linksTo(s).some(x => makes(x, mat)))));
  }
  const ALLTYPES = (a.MAC.machines || []).map(d => d.id);
  function typeFor(mat) {
    const md = a.materials[mat]; if (!md) return null;
    if (md.source && md.source.deposit) return md.source.machine;
    if (!md.recipe) return null;
    return ALLTYPES.find(t => a.recipesFor(t).includes(mat)) || null;
  }
  const memo = {};
  function freeCell(kind, f, want, anchor) { // kind: giacimento (want = materiale) o cella vuota vicino ad anchor
    const R = a.sheetR(), mk = kind + "|" + (want || "") + "|" + f, old = memo[mk];
    if (old && !busy(old.x, old.y, f) && a.inSheet(old.x, old.y) && (kind === "dep" ? dep(old.x, old.y) === want : !dep(old.x, old.y))) return old;
    const c0 = anchor || { x: 0, y: 0 }; let best = null;
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) {
      if (busy(x, y, f)) continue; const d = dep(x, y);
      if (kind === "dep" ? d !== want : !!d) continue;
      let score = Math.hypot(x - c0.x, y - c0.y);
      if (kind !== "dep") { if (ms().some(m => m.face === f && Math.abs(m.x - x) <= 1 && Math.abs(m.y - y) <= 1)) score += 2.5; if (x === 0 && y === 0 && S.machines.size) score += 1; }
      if (!best || score < best.s) best = { x, y, s: score };
    }
    if (best) memo[mk] = { x: best.x, y: best.y };
    return best ? { x: best.x, y: best.y } : null;
  }
  const flipFor = (f, why) => f !== S.face ? { prep: 1, still: () => S.face !== f, el: "#b-flip", text: f ? T("Gira il foglio: " + why + " è sul Verso.", "Turn the sheet: " + why + " is on the Verso.") : T("Gira il foglio: " + why + " è sul Recto.", "Turn the sheet: " + why + " is on the Recto.") } : null;

  function place(t, on, anchor, faceHint) {
    if (!S.unlocked.machines.has(t)) return null;
    const both = (a.defOf(t) || {}).category === "verso"; // lo Specchio sta su entrambe le facce
    const f = on ? matFace(on) : both ? S.face : faceHint !== undefined ? faceHint : anchor && anchor.face !== undefined ? anchor.face : 0;
    const cost = a.costOf(t);
    if (S.pools.parti < cost) return { wait: 1, el: "#mini", text: T(`Per «${nm(t)}» servono ${cost} π (Parti). Ne hai ${Math.floor(S.pools.parti)}.`, `«${nm(t)}» needs ${cost} π (Parts). You have ${Math.floor(S.pools.parti)}.`), sub: T("Aspetta un poco: le Parti arrivano da sole.", "Wait a little: Parts arrive by themselves.") };
    if (on && f !== S.face) return flipFor(f, T("il giacimento di " + mn(on), "the " + mn(on) + " deposit"));
    if (f !== S.face) return { still: () => S.face !== f, el: "#b-flip", text: f ? T(`Gira il foglio: «${nm(t)}» va sul Verso.`, `Turn the sheet: «${nm(t)}» goes on the Verso.`) : T(`Gira il foglio: «${nm(t)}» va sul Recto, il lato chiaro.`, `Turn the sheet: «${nm(t)}» goes on the Recto, the light side.`) };
    if (S.selectedType !== t) return { prep: 1, still: () => S.selectedType !== t, el: "#pal-" + t, text: T(`Scegli «${nm(t)}» fra le macchine.`, `Pick «${nm(t)}» from the machines.`) };
    const c = on ? freeCell("dep", f, on, anchor || { x: 0, y: 0 }) : freeCell("free", f, null, anchor);
    if (!c) return { el: "#b-fit", text: on ? T(`Cerca un giacimento libero di ${mn(on)}: trascina il foglio o premi «Campo intero».`, `Look for a free ${mn(on)} deposit: drag the sheet or press «Whole field».`) : T("Il foglio è pieno: fai posto smontando una macchina che non serve.", "The sheet is full: make room by dismantling a machine you don't need.") };
    return { cell: c, text: on ? T(`Tocca il giacimento di ${mn(on)} indicato dalla freccia: ci posi «${nm(t)}».`, `Tap the ${mn(on)} deposit under the arrow: «${nm(t)}» goes there.`) : T(`Tocca il punto vuoto indicato dalla freccia: ci posi «${nm(t)}».`, `Tap the empty spot under the arrow: «${nm(t)}» goes there.`) };
  }
  function openM(m, then) { // prima si apre la macchina, poi il pulsante
    const fl = flipFor(m.face, nm(m.type)); if (fl && m.type !== "specchio") return fl;
    if (then.mu === undefined) then.mu = m.uid;
    if (S.selected !== m.uid) return { prep: 1, mu: m.uid, still: then.still, cell: { x: m.x, y: m.y }, text: T(`Tocca «${nm(m.type)}» per aprire la sua scheda.`, `Tap «${nm(m.type)}» to open its card.`) };
    return then;
  }
  const setRecipe = (m, r) => openM(m, { still: () => S.machines.has(m.uid) && m.recipe !== r, el: "#p-recipe", text: T(`Nella scheda scegli la ricetta «${mn(r)}».`, `In the card choose the recipe «${mn(r)}».`) });
  function drag(s, c, mat) {
    if (s.face !== c.face && s.type !== "specchio" && c.type !== "specchio") return null;
    const f = s.type === "specchio" ? c.face : s.face, fl = flipFor(f, nm(c.type)); if (fl) return fl;
    return { drag: { a: { x: s.x, y: s.y }, b: { x: c.x, y: c.y } }, text: T(`Trascina il dito da «${nm(s.type)}» a «${nm(c.type)}»: nasce un nastro.`, `Drag your finger from «${nm(s.type)}» to «${nm(c.type)}»: a belt is born.`), sub: mat ? T("Porta " + mn(mat) + ".", "It carries " + mn(mat) + ".") : "" };
  }
  // 8/12: macchina guasta o molto usurata -> prima si ripara, «+1 unità» solo se e' sana
  const worn = m => a.uiOn("tau") && m.wear >= 0.5;
  const alive = m => S.machines.has(m.uid);
  const lockFirst = list => { const i = list.findIndex(m => m.uid === lockUid); if (i > 0) list.unshift(list.splice(i, 1)[0]); return list; }; // la macchina gia' indicata resta la prima scelta
  const upStill = m => { const L = m.level; return () => alive(m) && m.level === L; };
  const fixAdv = m => S.pools.parti >= m.fixCost()
    ? openM(m, { still: () => alive(m) && worn(m), el: "#b-fix", text: m.wear >= 1 ? T(`«${nm(m.type)}» è guasta e lavora al 30%: premi «Ripara».`, `«${nm(m.type)}» is broken and runs at 30%: press «Repair».`) : T(`«${nm(m.type)}» è consumata e lavora piano: premi «Ripara».`, `«${nm(m.type)}» is worn and runs slowly: press «Repair».`) })
    : { wait: 1, mu: m.uid, still: () => alive(m) && worn(m), ring: ringOf(m), text: T(`«${nm(m.type)}» va riparata. Quando avrai ${m.fixCost()} π, toccala e premi «Ripara».`, `«${nm(m.type)}» needs repair. When you have ${m.fixCost()} π, tap it and press «Repair».`) };
  function energy() {
    const wm = lockFirst(ms().filter(m => m.type === "mulino_vento" && worn(m)).sort((u, v) => v.wear - u.wear))[0]; if (wm) return fixAdv(wm);
    const mills = lockFirst(ms().filter(m => m.type === "mulino_vento" && m.level < 10).sort((u, v) => u.level - v.level)), low = mills[0];
    if (low && a.uiOn("upgrade") && S.pools.parti >= low.upCost() && (S.pools.parti < a.costOf("mulino_vento") || low.upCost() < a.costOf("mulino_vento") * 1.6))
      return openM(low, { still: upStill(low), el: "#b-up", text: T("Premi «+1 unità»: il Mulino produce più Energia.", "Press «+1 unit»: the Windmill makes more Energy.") });
    const r = place("mulino_vento", null, low); if (r) { r.sub = T("Le macchine sono senza Energia: serve un altro Mulino.", "Machines are out of Energy: build another Windmill."); return r; }
    return null;
  }
  const starved = m => m.idle === "E = 0" || (S.powerK ?? 1) < 0.35;
  // n+1 appena fatto: il consiglio sparisce e si lascia lavorare la macchina 45 s prima di chiedere ancora (coerenza 3/12)
  const upSeen = new Map(), upDone = new Map();
  const upWait = m => { const L = upSeen.get(m.uid); if (L !== undefined && m.level > L) { upDone.set(m.uid, ((S.simT || 0) * 1000)); upSeen.delete(m.uid); } const t = upDone.get(m.uid); return t !== undefined && ((S.simT || 0) * 1000) - t < 45000; };
  function solveMake(mat, d) {
    if (d > 6) return null; const md = a.materials[mat]; if (!md) return null;
    const sup = suppliers(mat);
    if (md.source && md.source.deposit) {
      if (!sup.length) return place(md.source.machine, mat);
      return sup.some(starved) ? energy() : null;
    }
    if (!md.recipe) return null;
    const t = typeFor(mat); if (!t || !S.unlocked.machines.has(t) || !a.recipesOn(t).includes(mat)) return null;
    const ins = Object.keys(md.recipe.inputs || {});
    let c = sup.slice().sort((u, v) => ins.filter(i => hasInput(v, i)).length - ins.filter(i => hasInput(u, i)).length)[0];
    if (!c) {
      const free = ms().filter(m => m.type === t && m.face === matFace(mat) && !S.links.some(l => l.from === m.uid || l.to === m.uid));
      if (free.length) return setRecipe(free[0], mat);
      const anchor = near(ms().filter(m => ins.some(i => makes(m, i))), { x: 0, y: 0 });
      return place(t, null, anchor, anchor ? anchor.face : matFace(mat));
    }
    for (const i of ins) {
      if (hasInput(c, i)) { // collegato: ma chi lo porta lavora davvero? se gli manca qualcosa, si risale la catena
        if (String(c.idle).startsWith("manca")) { const fe = linksTo(c).filter(x => makes(x, i)); if (fe.length && fe.every(x => String(x.idle).startsWith("manca") || x.idle === "nessun giacimento")) { const r = solveMake(i, d + 1); if (r) return r; } }
        if (c.missK === i && String(c.idle).startsWith("manca") && !linksTo(c).some(x => makes(x, i))) { // 8/12: arriva solo da una Cassa (quasi vuota): si collega direttamente chi lo produce
          const pr = near(suppliers(i).filter(x => x.face === c.face || x.type === "specchio" || c.type === "specchio"), c);
          if (pr) { const r = drag(pr, c, i); if (r) { r.text = T(`«${nm(c.type)}» riceve ${mn(i)} solo da una Cassa, che ne ha poco. Trascina un nastro da «${nm(pr.type)}» a «${nm(c.type)}».`, `«${nm(c.type)}» gets ${mn(i)} only from a storage that has little. Drag a belt from «${nm(pr.type)}» to «${nm(c.type)}».`); return r; } } }
        if (c.missK === i && String(c.idle).startsWith("manca")) { // la Cassa si prende meta' del materiale: si taglia quel nastro
          for (const f of linksTo(c).filter(x => makes(x, i))) {
            const st = S.links.map(l => l.from === f.uid && S.machines.get(l.to)).find(x => x && a.isStorage(x.type) && (x.bin[i] || 0) >= 5);
            if (st) { const r = drag(f, st); if (r) { r.text = T(`La Cassa si prende ${mn(i)} che serve qui. Taglia il nastro: trascina di nuovo il dito da «${nm(f.type)}» a «${nm(st.type)}».`, `The storage takes the ${mn(i)} needed here. Cut the belt: drag again from «${nm(f.type)}» to «${nm(st.type)}».`); r.sub = ""; return r; } }
          } }
        if (c.missK === i && String(c.idle).startsWith("manca") && a.uiOn("upgrade")) { // arriva, ma troppo poco: si potenzia chi lo porta (il piu' basso)
          const wf = lockFirst(linksTo(c).filter(x => makes(x, i) && worn(x)).sort((u, w) => w.wear - u.wear))[0]; if (wf) return fixAdv(wf);
          // 8/12 (utente): se chi porta il materiale sta lavorando, non e' un problema: "Va tutto bene", potenziare e' solo un suggerimento.
          // Prima qui l'Aiuto chiedeva «+1 unità» all'infinito (ogni lotto in attesa sembrava "manca").
          const fw = linksTo(c).filter(x => makes(x, i) && !x.idle && x.level < 10).sort((u, w) => u.level - w.level)[0];
          if (fw || linksTo(c).some(x => makes(x, i) && !x.idle)) return calmMsg(a.PROG.steps[S.step] && a.PROG.steps[S.step].goal, ringOf(fw || c), fw);
        }
        continue; }
      const s = near(suppliers(i).filter(x => x.face === c.face || x.type === "specchio"), c) || near(ms().filter(x => a.isStorage(x.type) && x.face === c.face && (x.bin[i] || 0) > 0), c);
      if (s) { const r = drag(s, c, i); if (r) return r; }
      const r = solveMake(i, d + 1); if (r) return r;
    }
    if (starved(c)) return energy();
    return null;
  }
  // Spirito: un ciclo nuovo con un Riciclatore (riporta indietro lo scarto come materia che la macchina usa)
  const REC = { scoria: "ferrite", cenere: "carbone", fanghi: "argilla", vapore: "acqua_salmastra", anidride: "gas_palude", rottame: "ferrite" };
  function loopAdvice() {
    if (!S.unlocked.machines.has("riciclatore")) return null;
    const recs = ms().filter(m => m.type === "riciclatore");
    const has = (x, y) => S.links.some(l => l.from === x.uid && l.to === y.uid);
    for (const m of ms()) {
      if (m.type === "riciclatore" || a.isStorage(m.type) || !m.recipe || m.face !== 0) continue;
      const rc = (a.materials[m.recipe] || {}).recipe; if (!rc) continue;
      const by = Object.keys(rc.byproducts || {}).filter(k => REC[k] && rc.inputs[REC[k]] !== undefined); if (!by.length) continue;
      if (recs.some(r => has(m, r) && has(r, m))) continue; // gia' in un ciclo col riciclatore
      const r = recs.find(r => has(m, r) || has(r, m)) || recs.find(r => !S.links.some(l => l.from === r.uid || l.to === r.uid));
      if (!r) { const p = place("riciclatore", null, m); if (p) p.sub = T("Un nuovo giro chiuso fa salire lo Spirito Ψ.", "A new closed loop raises the Spirit Ψ."); return p; }
      const d = !has(m, r) ? drag(m, r, by[0]) : drag(r, m, REC[by[0]]); if (d) d.sub = T("Così si chiude un giro: lo Spirito Ψ sale.", "This closes a loop: the Spirit Ψ rises."); return d;
    }
    return null;
  }
  // 8/12 (utente): quando non c'e' niente di obbligatorio da fare -> "Va tutto bene", con chi potenziare o riparare se vuoi
  // 8/12 (utente): il consiglio di velocita' deve essere VERO.
  // «+1 unità» = lotto doppio ma ogni giro dura il 25% in piu': aiuta solo se servono piu' pezzi di quelli che fa in un giro.
  // Se la macchina del compito aspetta un ingrediente, si potenzia chi lo porta. Una macchina gia' potenziata in questo compito non si ripropone.
  const sugDone = new Map(); let sugStep = -1;
  function speedTip(gl, sug) {
    if (sugStep !== S.step) { sugDone.clear(); sugStep = S.step; }
    const mat = gl && (gl.material || (gl.type === "level" && gl.recipe)); if (!mat) return {};
    const [v, n] = a.goalProgress(gl), left = Math.max(0, n - v);
    const makes1 = (m, k) => !a.isStorage(m.type) && (isExt(m.type) ? dep(m.x, m.y) === k : m.recipe === k);
    const fresh = m => { const L = sugDone.get(m.uid); return L === undefined || m.level <= L; }; // potenziata dopo il consiglio: non si ripropone
    const mk = ms().filter(m => makes1(m, mat));
    const outOf = m => { const r = (a.materials[m.recipe] || {}).recipe; return (r ? r.output || 1 : 1) * m.batch(); };
    let up = null;
    const wait = mk.find(m => String(m.idle).startsWith("manca") && m.missK);
    if (wait) up = linksTo(wait).filter(x => makes1(x, wait.missK) && !x.idle && x.level < 10 && fresh(x)).sort((u, w) => u.level - w.level)[0] || null;
    else up = mk.filter(m => !m.idle && m.level < 10 && fresh(m) && left > outOf(m)).sort((u, w) => u.level - w.level)[0] || null;
    if (sug && fresh(sug) && sug.level < 10) up = sug;
    if (up) sugDone.set(up.uid, up.level);
    const chain = new Set(mk); for (const m of mk) for (const x of linksTo(m)) chain.add(x);
    const wr = [...chain].filter(m => !a.isStorage(m.type) && a.uiOn("tau") && m.wear >= 0.5).sort((u, w) => w.wear - u.wear)[0] || null; // sotto il 50% rallenta poco: non si consiglia
    return { up, wr };
  }
  const calmMsg = (gl, ring, sug) => { const [v, n] = gl ? a.goalProgress(gl) : [null, null];
    const { up, wr } = speedTip(gl, sug);
    let t = T("Va tutto bene: lascia lavorare le macchine.", "All is well: let the machines work.");
    if (up || wr) t += T(" Se vuoi andare più veloce: ", " If you want to go faster: ") + [up ? T(`«+1 unità» su «${nm(up.type)}»`, `«+1 unit» on «${nm(up.type)}»`) : "", wr ? T(`«Ripara» «${nm(wr.type)}» (usura ${Math.round(wr.wear * 100)}%)`, `«Repair» «${nm(wr.type)}» (wear ${Math.round(wr.wear * 100)}%)`) : ""].filter(Boolean).join(T(" oppure ", " or ")) + ".";
    else t += T(" Non serve fare niente: il pezzo arriva da solo.", " Nothing to do: the piece is on its way.");
    const tg = up || wr; const r = tg ? ringOf(tg) : ring;
    return { wait: 1, calm: 1, ring: r || undefined, el: r ? undefined : "#g-text", text: t, sub: (typeof v === "number" ? (Number.isInteger(n) ? Math.floor(v) + " / " + n : v.toFixed(1) + " / " + n) : "") }; };
  const waitMsg = (gl, ring) => { if ((S.powerK ?? 1) < 0.85) { const e = energy(); if (e) return e; } return calmMsg(gl, ring); };
  const ringOf = m => m ? { x: m.x, y: m.y, f: m.face } : null;
  function solve(gl, d) {
    if (!gl || d > 3) return null;
    for (const x of gl.also || []) { const [v, n] = a.goalProgress0(x); if (v < n) { const r = solve(x, d + 1); if (r) return r; } }
    const [v0, n0] = a.goalProgress0(gl);
    switch (gl.type) {
      case "build": {
        if (v0 >= n0) return null;
        const have = ms().filter(m => m.type === gl.machine && (!gl.on || dep(m.x, m.y) === gl.on));
        if (have.length >= gl.count) { // c'e' ma non conta: estrazione senza nastro, o ferma
          for (const m of have) {
            if (isExt(m.type) && !a.linkedOut(m)) { const st = near(ms().filter(o => o !== m && o.face === m.face && (a.isStorage(o.type) || Object.keys((a.materials[o.recipe] || {}).recipe?.inputs || {}).includes(dep(m.x, m.y)))), m);
              if (st) return drag(m, st, dep(m.x, m.y)); const r = place("cassa", null, m); if (r) return r; }
            if (starved(m)) return energy();
          }
          return null;
        }
        return place(gl.machine, gl.on);
      }
      case "link": {
        if (v0 >= n0) return null;
        const A = ms().filter(m => m.type === gl.from && (!gl.from_on || dep(m.x, m.y) === gl.from_on)), B = ms().filter(m => m.type === gl.to);
        if (!A.length) return gl.from_recipe ? solveMake(gl.from_recipe, d) || place(gl.from, null) : place(gl.from, gl.from_on);
        if (!B.length) return place(gl.to, null, A[0]);
        let a1 = gl.from_recipe ? A.find(m => m.recipe === gl.from_recipe) : A[0], b1 = gl.to_recipe ? B.find(m => m.recipe === gl.to_recipe) : near(B, A[0]);
        if (!a1) { const f = A.find(m => !S.links.some(l => l.from === m.uid)); return f ? setRecipe(f, gl.from_recipe) : solveMake(gl.from_recipe, d) || place(gl.from, null); }
        if (!b1) { const f = B.find(m => !S.links.some(l => l.to === m.uid || l.from === m.uid)); return f ? setRecipe(f, gl.to_recipe) : place(gl.to, null, a1); }
        return drag(a1, b1);
      }
      case "store": {
        if (v0 >= n0) return null;
        const r = solveMake(gl.material, d); if (r) return r;
        const p = near(suppliers(gl.material), { x: 0, y: 0 }); if (!p) return null;
        const outs = S.links.filter(l => l.from === p.uid).map(l => S.machines.get(l.to)).filter(Boolean);
        const st = outs.find(m => a.isStorage(m.type));
        if (!st) { const s2 = near(ms().filter(m => a.isStorage(m.type) && m.face === p.face), p); if (s2) return drag(p, s2, gl.material); return place("cassa", null, p) || place("silo", null, p); }
        return waitMsg(gl, ringOf(st));
      }
      case "produce": { if (v0 >= n0) return null; const r = solveMake(gl.material, d); return r || waitMsg(gl, ringOf(suppliers(gl.material)[0])); }
      case "pool": {
        if (v0 >= n0) return null;
        const mat = (a.materials && Object.values(a.materials).find(m => m.pool && m.pool[gl.pool] && a.matOn(m.id) && m.recipe));
        const r = mat ? solveMake(mat.id, d) : null; return r || waitMsg(gl, mat ? ringOf(suppliers(mat.id)[0]) : null);
      }
      case "net_energy": return v0 >= n0 ? null : energy();
      case "tau": {
        if (v0 >= n0) return null;
        const cand = ms().filter(m => !a.isStorage(m.type) && m.face === S.face), m = cand.find(x => x.uid === S.selected) || cand.find(x => x.type === "tornio") || cand[0];
        if (!m) return null; return openM(m, { el: "#b-tfast", text: T("Premi «Velocità × 2»: la macchina va al doppio della velocità.", "Press «Speed × 2»: the machine runs twice as fast.") });
      }
      case "level": {
        if (v0 >= n0) return null;
        const m = lockFirst(ms().filter(x => x.type === gl.machine && (!gl.on || dep(x.x, x.y) === gl.on) && (!gl.recipe || x.recipe === gl.recipe)).sort((u, w) => w.level - u.level))[0];
        if (!m) return gl.recipe ? solveMake(gl.recipe, d) : place(gl.machine, gl.on);
        if (S.pools.parti < m.upCost()) return { wait: 1, mu: m.uid, still: upStill(m), ring: ringOf(m), text: T(`Per «+1 unità» servono ${m.upCost()} π. Aspetta che arrivino le Parti.`, `«+1 unit» needs ${m.upCost()} π. Wait for the Parts.`) };
        return openM(m, { still: upStill(m), el: "#b-up", text: T("Premi «+1 unità» per far crescere la macchina.", "Press «+1 unit» to grow the machine.") });
      }
      case "run": {
        if (v0 >= n0) return null;
        const have = ms().filter(m => m.type === gl.machine);
        if (have.length < (gl.count || 1)) return place(gl.machine, null);
        const m = have.find(x => x.idle); if (!m) return null;
        if (starved(m)) return energy();
        return { ring: ringOf(m), text: T(`«${nm(m.type)}» è ferma: ${m.idle}.`, `«${nm(m.type)}» is stopped: ${m.idle}.`), sub: T("Tocca la macchina: la scheda dice cosa manca.", "Tap the machine: its card says what is missing.") };
      }
      case "automi": {
        if (v0 >= n0) return null;
        if (S.pools.automi < 1) return null;
        const m = ms().find(x => x.uid === S.selected && !a.isStorage(x.type)) || ms().find(x => !a.isStorage(x.type) && (x.automi || 0) < 3 && x.face === S.face);
        return m ? openM(m, { el: "#b-auto", text: T("Premi «Metti un automa».", "Press «Put an automaton».") }) : null;
      }
      case "flip": return v0 >= n0 ? null : { el: "#b-flip", text: T("Premi «Gira il foglio».", "Press «Turn the sheet».") };
      case "borrow": return v0 >= n0 ? null : { el: "#b-borrow", text: T("Premi «Prendi 30 s dal futuro».", "Press «Take 30 s from the future».") };
      case "psi": { if (v0 >= n0) return null; const r = loopAdvice(); if (r) return r; } return { text: T("I cicli sono chiusi: aspetta che lo Spirito Ψ salga.", "The loops are closed: wait for the Spirit Ψ to rise."), sub: T("Ψ = ", "Ψ = ") + S.psi.toFixed(2) + " / " + n0 };
    }
    return null;
  }
  window.__guida.advise = () => advise(); // per le prove
  window.__guida.helpOn = () => coachShown; // 8/12: le linee blu dell'Obiettivo tornano a lampeggiare solo con l'Aiuto attivo
  function advise() {
    const st = a.PROG.steps[S.step];
    if (!st) return { el: "#b-reborn", text: T("Foglio compiuto! Premi «✦ Rinascita» per ricominciare più forte.", "Sheet complete! Press «✦ Rebirth» to start again stronger.") };
    let r = null;
    try { r = solve(st.goal, 0); } catch (e) { window.__guida.errors++; window.__guida.lastError = String(e && e.message || e); r = null; }
    return r || calmMsg(st.goal, null);
  }

  // ---------------- DISEGNO DELLA GUIDA ----------------
  const stage = $("stage"), cv = $("c");
  // 8/12: quando il giocatore agisce davvero su cio' che il consiglio indica
  addEventListener("pointerdown", e => {
    const adv = cur; cvDown = null; if (!adv) return;
    if (adv.el) { const t = e.target; if ((t.closest && t.closest(adv.el)) || (pulsed && pulsed.contains(t))) hitAt = performance.now(); return; }
    if (e.target === cv) cvDown = { x: e.clientX, y: e.clientY };
  }, true);
  addEventListener("pointerup", e => {
    const adv = cur, d = cvDown; cvDown = null; if (!adv || !d) return;
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10;
    if (adv.drag) { const p = scr(adv.drag.a.x, adv.drag.a.y); if (moved && Math.hypot(d.x - p.x, d.y - p.y) < a.GRID * p.z) hitAt = performance.now(); }
    else if (!moved && (adv.cell || adv.ring)) { const c = adv.cell || adv.ring, p = scr(c.x, c.y); if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < a.GRID * p.z * 0.75) hitAt = performance.now(); } // 8/12: conta solo il tocco SULLA casella indicata, non ovunque sul foglio
  }, true);
  const coach = document.createElement("div"); coach.id = "coach"; coach.hidden = true; coach.setAttribute("role", "status");
  coach.innerHTML = '<div class="c-ico">☞</div><div class="c-txt"></div><div class="c-btns"><button type="button" class="c-x">' + T("✕ Nascondi", "✕ Hide") + "</button></div>";
  stage.appendChild(coach);
  coach.querySelector(".c-x").onclick = () => { if (helpOn) helpOn = false; else { G.off = true; saveG(); } lastAdv = ""; };
  const arrow = document.createElement("div"); arrow.id = "c-arrow"; arrow.hidden = true;
  arrow.innerHTML = '<svg viewBox="0 0 54 54"><path d="M27 50 L9 28 H20 V4 H34 V28 H45 Z" fill="#9a3a20" stroke="#f3e6c8" stroke-width="3" stroke-linejoin="round"/></svg>';
  document.body.appendChild(arrow);
  const ring = document.createElement("div"); ring.id = "c-ring"; ring.hidden = true; document.body.appendChild(ring);
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.id = "c-drag"; svg.setAttribute("hidden", "");
  svg.innerHTML = '<line stroke="#9a3a20" stroke-width="5" stroke-dasharray="10 9" stroke-linecap="round" opacity="0.85"/><circle r="11" fill="#9a3a20" stroke="#f3e6c8" stroke-width="3"/>';
  document.body.appendChild(svg);
  const toast = document.createElement("div"); toast.id = "c-toast"; toast.hidden = true; document.body.appendChild(toast);

  const scr = (x, y) => { const R = cv.getBoundingClientRect(), z = a.cam.z; return { x: (x * a.GRID - a.cam.x) * z + R.left + R.width / 2, y: (y * a.GRID - a.cam.y) * z + R.top + R.height / 2, R, z }; };
  function visibleEl(sel) { const e = sel && document.querySelector(sel); return e && e.offsetParent !== null && !e.hidden ? e : null; }
  function dialogOpen() {
    const intro = $("intro"); if (intro && !intro.hidden && !intro.classList.contains("out")) return true;
    for (const id of ["avatar", "reborn", "shop", "arkview", "clock", "evdlg"]) { const e = $(id); if (e && !e.hidden) return true; }
    return !tourEl.hidden;
  }
  function panTo(x, y, span) { // porta la cella (o le due celle del nastro) in vista con un breve volo, una sola volta per consiglio
    const k = x + "," + y + "," + JSON.stringify(span || 0); if (panKey === k && performance.now() - panT < 1500) return; panKey = k; panT = performance.now();
    a.stopCam(); const c = a.cam, R = cv.getBoundingClientRect(), top = coachShown ? coach.offsetHeight + 16 : 10;
    const h = Math.max(80, R.height - top - 20), w = Math.max(80, R.width - 40);
    let zt = Math.max(c.z, 0.5); if (span) zt = Math.max(0.15, Math.min(1.1, w / ((span.w + 1.6) * a.GRID), h / ((span.h + 1.6) * a.GRID)));
    const gx = x * a.GRID, gy = y * a.GRID - (top - 10) / 2 / zt; let i = 0;
    const t0 = performance.now();
    const step = () => { if (userAct > t0) return; i++; c.x += (gx - c.x) * 0.2; c.y += (gy - c.y) * 0.2; c.z += (zt - c.z) * 0.2; if (i < 30) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function setPulse(e) { if (pulsed === e) return; if (pulsed) pulsed.classList.remove("c-pulse"); pulsed = e; if (e) e.classList.add("c-pulse"); }
  function pointAtRect(r) {
    arrow.hidden = false; const up = r.top < 70;
    arrow.classList.toggle("up", up);
    arrow.style.left = (r.left + r.width / 2) + "px"; arrow.style.top = (up ? r.bottom + 4 : r.top - 2) + "px";
  }
  function hideMarks() { arrow.hidden = true; ring.hidden = true; svg.setAttribute("hidden", ""); setPulse(null); }
  function hideCoach() { if (coachShown) { coach.hidden = true; document.body.classList.remove("coach-on"); hideMarks(); coachShown = false; renderTabs(); } }
  function render() {
    const want = !dialogOpen() && (helpOn || autoOn());
    if (helpOn && helpStep !== S.step) { helpOn = false; helpPaid = false; }
    if (want && performance.now() < gapUntil) { window.__guida.act = { kind: "off" }; hideCoach(); return; }
    if (want) { // un consiglio mostrato resta finche' il giocatore non lo esegue (o al massimo HOLD); poi una breve pausa prima del prossimo
      if (shown && shown.st0 !== S.step) shown = null; // compito nuovo: si riparte
      let nx = advise(); const now = performance.now(), nid = idOf(nx);
      if (shown && nid !== idOf(shown)) {
        const acted = shown.prep && shown.mu !== undefined ? S.selected === shown.mu : hitAt > shownAt + 600, same = (shown.mu !== undefined && nx.mu === shown.mu) || (!!shown.calm && !!nx && !!nx.calm); // "Va tutto bene" si aggiorna (es. dopo +1 unità non la ripropone)
        const keep = shown.still ? shown.still() !== false : true; // la macchina indicata ha ancora bisogno di quell'azione?
        // 8/12 (regola dell'utente): l'Aiuto NON si sposta mai da solo su un'altra macchina o area.
        // Cambia solo se il giocatore fa l'azione indicata, o se ripreme Aiuto (a pagamento).
        if (same) {} // stessa macchina, passo successivo (es. scheda aperta -> pulsante): si va avanti
        else if (shown.prep && (acted || !keep)) {} // 9/12: passo di preparazione fatto (macchina scelta fra le icone, foglio girato): si passa subito al passo dopo. Prima l'Aiuto restava su «Scegli X fra le macchine» anche dopo averla scelta
        else if (acted && !shown.prep && !shown.wait) { shown = null; if (helpOn && helpPaid) { helpOn = false; helpPaid = false; } else gapUntil = now + (BOT ? 0 : GAP); if (!BOT) { hideCoach(); return; } }
        else if (keep || BOT) { if (!BOT || now - shownAt < HOLD) nx = shown; } // resta fermo, senza scadenza
        else { shown = null; if (helpOn && helpPaid) { helpOn = false; helpPaid = false; } else gapUntil = now + GAP; hideCoach(); return; } // non serve piu' (es. riparata dallo Spirito): l'Aiuto si chiude, non salta altrove
      }
      if (!shown || idOf(nx) !== idOf(shown)) shownAt = now;
      if (nx && nx.st0 === undefined) nx.st0 = S.step;
      shown = nx; held = nx; if (nx && nx.mu !== undefined) { lockUid = nx.mu; lockStep = S.step; } else if (lockStep !== S.step) lockUid = -1;
    } else shown = null;
    if (!want) { window.__guida.act = { kind: "off" }; if (coachShown) { coach.hidden = true; document.body.classList.remove("coach-on"); hideMarks(); coachShown = false; renderTabs(); } return; }
    const adv = cur = held;
    const key = JSON.stringify(adv);
    if (key !== lastAdv) { lastAdv = key; coach.querySelector(".c-txt").innerHTML = esc(adv.text) + (adv.sub ? "<small>" + esc(adv.sub) + "</small>" : ""); window.__guida.log.push([S.step, adv.text]); if (window.__guida.log.length > 400) window.__guida.log.shift(); }
    if (!coachShown) { coach.hidden = false; document.body.classList.add("coach-on"); coachShown = true; renderTabs(); }
    place2(adv);
  }
  const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  function place2(adv) {
    ring.hidden = true; svg.setAttribute("hidden", "");
    if (adv.el) {
      let e = visibleEl(adv.el);
      if (!e) { const raw = document.querySelector(adv.el), card = raw && raw.closest("#cards > .card");
        if (card) { const k = card.id === "panel" ? "panel" : card.dataset.k; e = tabBtn[k] && !tabBtn[k].hidden ? tabBtn[k] : null;
          if (e && cur) { const s = coach.querySelector(".c-txt small"), add = T("Apri l'icona che lampeggia: «", "Open the blinking icon: «") + e.textContent + "»."; if (!s) coach.querySelector(".c-txt").insertAdjacentHTML("beforeend", "<small>" + esc(add) + "</small>"); else if (!s.textContent.includes(add)) s.textContent = add + " " + s.textContent; } } }
      if (e) { setPulse(e); window.__guida.act = { kind: "el" }; const r = e.getBoundingClientRect();
        if (cards.contains(e) && (r.bottom > cards.getBoundingClientRect().bottom || r.top < cards.getBoundingClientRect().top)) e.scrollIntoView({ block: "nearest" });
        pointAtRect(e.getBoundingClientRect()); }
      else { setPulse(null); arrow.hidden = true; window.__guida.act = { kind: "none" }; }
      return;
    }
    setPulse(null);
    { const bk = JSON.stringify([adv.cell, adv.ring, adv.drag && [adv.drag.a, adv.drag.b]]); if (bk !== boardKey) { boardKey = bk; // 8/12: l'Aiuto porta sulla plancia: tutte le schede si chiudono, visuale ampia
      if (G.mini) { if (sheet) setSheet(false); } else if (G.tab === "panel") a.showPanel(null); else if (G.tab) setTab(null); } }
    const cell = adv.cell || (adv.ring && (adv.ring.f === undefined || adv.ring.f === S.face) ? adv.ring : null) || (adv.drag && adv.drag.a);
    if (!cell) { arrow.hidden = true; window.__guida.act = { kind: "none" }; return; }
    let p = scr(cell.x, cell.y); const R = p.R;
    const inView = (q) => q.x > R.left + 20 && q.x < R.right - 20 && q.y > R.top + (coachShown ? coach.offsetHeight + 14 : 20) && q.y < R.bottom - 20;
    if (!inView(p) || (adv.drag && !inView(scr(adv.drag.b.x, adv.drag.b.y)))) { if (adv.drag) panTo((adv.drag.a.x + adv.drag.b.x) / 2, (adv.drag.a.y + adv.drag.b.y) / 2, { w: Math.abs(adv.drag.a.x - adv.drag.b.x), h: Math.abs(adv.drag.a.y - adv.drag.b.y) }); else panTo(cell.x, cell.y); p = scr(cell.x, cell.y); }
    const half = a.GRID * p.z * 0.55;
    ring.hidden = false; ring.style.left = (p.x - half) + "px"; ring.style.top = (p.y - half) + "px"; ring.style.width = ring.style.height = 2 * half + "px";
    if (adv.drag) {
      const q = scr(adv.drag.b.x, adv.drag.b.y), ln = svg.querySelector("line"), dot = svg.querySelector("circle");
      ln.setAttribute("x1", p.x); ln.setAttribute("y1", p.y); ln.setAttribute("x2", q.x); ln.setAttribute("y2", q.y);
      const t = (performance.now() % 1600) / 1600; dot.setAttribute("cx", p.x + (q.x - p.x) * t); dot.setAttribute("cy", p.y + (q.y - p.y) * t);
      svg.removeAttribute("hidden");
    }
    window.__guida.act = adv.drag ? { kind: "drag", x1: p.x, y1: p.y, x2: scr(adv.drag.b.x, adv.drag.b.y).x, y2: scr(adv.drag.b.x, adv.drag.b.y).y } : adv.cell ? { kind: "cell", x: p.x, y: p.y } : { kind: "wait" };
    if (adv.cell || adv.drag) { arrow.hidden = false; arrow.classList.remove("up"); arrow.style.left = p.x + "px"; arrow.style.top = (p.y - half * 0.6) + "px"; }
    else arrow.hidden = true;
  }

  // ---------------- FESTA PER L'OBIETTIVO COMPIUTO ----------------
  let lastStep = S.step, toastT = 0;
  function showToast(h) { toast.innerHTML = h;
  { const sg = document.getElementById("stage"), q = sg && sg.getBoundingClientRect(); // 8/12: il popup "Aiuto: −π" va in BASSO sul foglio, cosi' non copre la scheda del consiglio (che sta in alto)
    if (q && q.height > 200) { toast.style.top = Math.round(q.bottom - 60) + "px"; toast.style.transform = "translate(-50%, -100%)"; } else { toast.style.top = ""; toast.style.transform = ""; } }
    toast.hidden = true; void toast.offsetWidth; toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => toast.hidden = true, 3300); }
  function celebrate(i) {
    const st = a.PROG.steps[i]; if (!st) return;
    const stars = (S.stars || [])[i] || 1, u = st.unlock || {};
    const news = (u.machines || []).map(nm), reward = "";
    toast.innerHTML = "<b>✓ " + esc(st.title) + "</b><span>" + "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars)) + "</span>" +
      (news.length ? "<span>" + T("Nuova macchina: ", "New machine: ") + esc(news.join(", ")) + "</span>" +
        "<span class=\"c-newm\">" + (u.machines || []).map(id => { const src = a.machineImg ? a.machineImg(id) : ""; return src ? '<img src="' + src + '" alt="" style="width:110px;height:110px;display:inline-block;margin:4px auto 0">' : ""; }).join("") + "</span>" : "") +
      (S.step === 10 ? "<span>" + T("✦ Ora puoi fare la Rinascita (in Comandi).", "✦ Rebirth is now open (in Commands).") + "</span>" : "");
    toast.hidden = true; void toast.offsetWidth; toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => toast.hidden = true, news.length ? 5000 : 3300); // 8/12: col disegno della macchina nuova resta un po' di piu'
  }

  // ---------------- SPINTA GENTILE SE IL GIOCATORE E' FERMO ----------------
  let stepSince = performance.now();
  function stuckNudge(on) { tabBtn.help.classList.toggle("c-pulse", !!on); }

  // ---------------- PRIMO GIRO DELL'INTERFACCIA ----------------
  const tourEl = document.createElement("div"); tourEl.id = "c-tour"; tourEl.hidden = true;
  tourEl.innerHTML = '<div class="hole"></div><div class="box"><p></p><div class="row2"><small></small><span><button type="button" class="t-skip">' + T("Salta", "Skip") + '</button> <button type="button" class="t-next on">' + T("Avanti ▶", "Next ▶") + "</button></span></div></div>";
  document.body.appendChild(tourEl);
  const TOUR = [
    ["#goal-strip", "Qui c'è sempre il tuo obiettivo: dice cosa fare adesso.", "Your objective is always here: it says what to do now."],
    ["#tabs", "Queste icone aprono i gruppi di comandi: Costruisci, Riserve, Comandi, Classifica, Arca. Tocca un'icona per aprirla, toccala di nuovo per chiuderla.", "These icons open the command groups: Build, Reserves, Commands, Ranking, Ark. Tap an icon to open it, tap again to close it."],
    ["#tab-help", "«Aiuto» ti mostra sempre cosa fare, con una freccia che lampeggia.", "«Help» always shows you what to do, with a blinking arrow."],
    ["#stage", "Questo è il foglio di papiro: qui costruisci le macchine. Segui la freccia!", "This is the papyrus sheet: you build machines here. Follow the arrow!"]
  ];
  let tourI = -1;
  function tourShow() {
    const [sel, it, en] = TOUR[tourI], e = document.querySelector(sel); if (!e) { tourNext(); return; }
    const r = e.getBoundingClientRect(), hole = tourEl.querySelector(".hole"), box = tourEl.querySelector(".box");
    Object.assign(hole.style, { left: r.left - 4 + "px", top: r.top - 4 + "px", width: r.width + 8 + "px", height: r.height + 8 + "px" });
    tourEl.querySelector("p").textContent = T(it, en); tourEl.querySelector("small").textContent = (tourI + 1) + " / " + TOUR.length;
    tourEl.querySelector(".t-next").textContent = tourI === TOUR.length - 1 ? T("Gioca ▶", "Play ▶") : T("Avanti ▶", "Next ▶");
    const below = r.top + r.height / 2 < innerHeight / 2;
    box.style.top = below ? Math.min(innerHeight - 190, r.bottom + 14) + "px" : ""; box.style.bottom = below ? "" : Math.min(innerHeight - 190, innerHeight - r.top + 14) + "px";
  }
  function tourNext() { tourI++; if (tourI >= TOUR.length) return tourEnd(); tourShow(); }
  function tourEnd() { tourEl.hidden = true; G.tour = true; saveG(); }
  tourEl.querySelector(".t-next").onclick = tourNext; tourEl.querySelector(".t-skip").onclick = tourEnd;
  function maybeTour() {
    if (G.tour || (BOT && !location.search.includes("giro")) || !tourEl.hidden || S.step > 0 || S.machines.size) { if (!G.tour && (S.step > 0 || S.machines.size)) { G.tour = true; saveG(); } return; }
    const intro = $("intro"); if ((intro && !intro.hidden) || ($("avatar") && !$("avatar").hidden)) return;
    tourEl.hidden = false; tourI = -1; tourNext();
  }

  // ---------------- CICLO ----------------
  let lastAnim = 0;
  function loop() {
    try {
      watchSel(); watchNew(); renderMini(); renderTicker(); sizeSheet();
      { const c = helpCost(), sp = tabBtn.help.querySelector("span"), t = T("Aiuto", "Help") + (c && !coachShown ? " " + c + "π" : ""); if (sp && sp.textContent !== t) sp.textContent = t; }
      if (S.step !== lastStep) { if (S.step === lastStep + 1) celebrate(lastStep); lastStep = S.step; stepSince = performance.now(); lastAdv = ""; stuckNudge(false); }
      maybeTour();
      render();
      if (!coachShown && !autoOn() && performance.now() - stepSince > 150000 && !BOT) stuckNudge(true);
    } catch (e) { window.__guida.errors++; window.__guida.lastError = String(e && e.message || e); }
  }
  setInterval(loop, 350);
  // il pallino del nastro scorre fluido
  (function anim(now) { if (coachShown && cur && cur.drag && now - lastAnim > 33) { lastAnim = now; try { place2(cur); } catch (e) {} } requestAnimationFrame(anim); })(0);
  window.addEventListener("resize", () => { if (!tourEl.hidden && tourI >= 0) tourShow(); });
  loop();
})();
