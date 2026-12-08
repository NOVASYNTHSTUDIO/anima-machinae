// 8/12/2026: scheda Obiettivo che si accorcia (richiesta utente).
// 1) "Da fare": restano solo i sottocompiti non ancora fatti (costruire, collegare, produrre).
// 2) Linea blu sottile che lampeggia subito, poi ogni 5 secondi solo con l'Aiuto attivo, fra le macchine da collegare.
// 3) Avviso dentro la scheda: quali risorse mancano e a quali macchine.
// Solo interfaccia: le regole del gioco non cambiano.
(function () {
  const a = window.__am; if (!a) return;
  const S = a.S, $ = id => document.getElementById(id);
  const EN = a.LANG === "en", T = (it, en) => EN ? en : it;
  const nm = t => (a.defOf(t) || {}).name || t;
  const mn = k => (a.materials[k] || a.pools[k] || {}).name || k;
  const ms = () => [...S.machines.values()];
  const dep = m => S.deposits.get(a.key(m.x, m.y));
  const isExt = t => a.EXTRACT.includes(t);
  const makes = (m, k) => isExt(m.type) ? dep(m) === k : m.recipe === k;
  const into = c => S.links.filter(l => l.to === c.uid).map(l => S.machines.get(l.from)).filter(Boolean);
  const outOf = c => S.links.filter(l => l.from === c.uid).map(l => S.machines.get(l.to)).filter(Boolean);
  const gets = (c, k) => into(c).some(s => makes(s, k) || (a.isStorage(s.type) && (((s.bin || {})[k] || 0) > 0 || into(s).some(x => makes(x, k)))));
  const d2 = (p, q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
  const near = (list, p) => list.sort((u, w) => d2(u, p) - d2(w, p))[0];
  const typeFor = k => ((a.MAC && a.MAC.machines) || []).map(d => d.id).find(t => !isExt(t) && a.recipesFor(t).includes(k));
  // ferma davvero: non solo in attesa che una macchina collegata, che sta lavorando, le porti il materiale
  const feeds = (s, k, d) => (makes(s, k) && (!s.idle || (d < 4 && !stuck(s, d + 1)))) || (a.isStorage(s.type) && (((s.bin || {})[k] || 0) > 0 || into(s).some(x => makes(x, k) && !x.idle)));
  const stuck = (m, d = 0) => !!m.idle && !(m.missK && into(m).some(s => feeds(s, m.missK, d))); // anche una Cassa che ha (o riceve) il materiale conta // 8/12: anche chi aspetta un materiale che arriva da una catena che lavora non e' "fermo"
  const label = m => nm(m.type) + (m.recipe ? " (" + mn(m.recipe) + ")" : isExt(m.type) && dep(m) ? " (" + mn(dep(m)) + ")" : "");

  // ---- sottocompiti del compito attuale: [{ text, done }], linee da collegare, macchine da controllare
  function plan() {
    const st = a.PROG.steps[S.step]; if (!st) return null;
    const g = st.goal, todo = [], lines = [], watch = [];
    const add = (text, done) => todo.push({ text, done: !!done });
    const material = g.material || (g.type === "level" && g.recipe) || null;
    if (material && /^(produce|store|level)$/.test(g.type)) {
      const k = material, r = (a.materials[k] || {}).recipe;
      if (r && r.inputs) {
        const T0 = typeFor(k), cs = ms().filter(m => m.type === T0 && m.recipe === k);
        const c = near(cs.slice(), cs.find(m => m.uid === S.selected) || { x: 0, y: 0 });
        add(T(`Costruisci ${nm(T0)} impostata su ${mn(k)}`, `Build a ${nm(T0)} set to ${mn(k)}`), cs.length);
        if (c) {
          watch.push(c);
          for (const i in r.inputs) {
            if (a.pools[i]) continue; // Energia e riserve arrivano da sole
            const viaStore = String(c.idle).startsWith("manca") && c.missK === i && !into(c).some(s => makes(s, i)); // arriva solo da una Cassa quasi vuota
            const inBin = ((c.bin || {})[i] || 0) > 0, storeFed = into(c).some(st => a.isStorage(st.type) && into(st).some(q => makes(q, i))); // 8/12: ingredienti gia' dentro o in arrivo da una Cassa rifornita
            const storeHas = into(c).some(st => a.isStorage(st.type) && ((st.bin || {})[i] || 0) >= r.inputs[i]); // la Cassa ne ha abbastanza: arriva
            const ok = (gets(c, i) && !viaStore) || inBin || storeFed || storeHas, sup = near(ms().filter(m => m !== c && makes(m, i)), c);
            if (ok) { into(c).filter(s => makes(s, i)).forEach(s => watch.push(s)); continue; }
            if (sup) { add(T(`Nastro: ${label(sup)} → ${nm(c.type)} (porta ${mn(i)})`, `Belt: ${label(sup)} → ${nm(c.type)} (carries ${mn(i)})`), false); lines.push([sup, c]); }
            else add(T(`Serve ${mn(i)}: costruisci la macchina che lo fa`, `${mn(i)} is needed: build the machine that makes it`), false);
          }
          if (g.type === "store" && !outOf(c).some(o => a.isStorage(o.type))) {
            const st2 = near(ms().filter(o => a.isStorage(o.type) && o.face === c.face), c);
            add(T(`Nastro: ${nm(c.type)} → una Cassa`, `Belt: ${nm(c.type)} → a storage`), false); if (st2) lines.push([c, st2]);
          }
        }
      } else if (g.type === "store") { // materiale grezzo da un giacimento
        const ex = ms().filter(m => isExt(m.type) && dep(m) === k);
        add(T(`Costruisci un estrattore su ${mn(k)}`, `Build an extractor on ${mn(k)}`), ex.length);
        const e = ex[0]; if (e) { watch.push(e);
          if (!outOf(e).some(o => a.isStorage(o.type))) { const st2 = near(ms().filter(o => a.isStorage(o.type) && o.face === e.face), e); add(T(`Nastro: ${label(e)} → una Cassa`, `Belt: ${label(e)} → a storage`), false); if (st2) lines.push([e, st2]); } }
      }
    }
    if (g.type === "build") {
      const ok = ms().filter(m => m.type === g.machine && (!g.on || dep(m) === g.on));
      const [v, n] = a.goalProgress0(g);
      add(T(`Costruisci ${nm(g.machine)}${g.on ? " su " + mn(g.on) : ""}${n > 1 ? ` (${Math.min(ok.length, n)}/${n})` : ""}`, `Build ${nm(g.machine)}${g.on ? " on " + mn(g.on) : ""}${n > 1 ? ` (${Math.min(ok.length, n)}/${n})` : ""}`), ok.length >= n);
      if (isExt(g.machine) && S.unlocked.machines.has("cassa")) for (const e of ok) { watch.push(e);
        if (!a.linkedOut(e)) { const to = near(ms().filter(o => o !== e && o.face === e.face && (a.isStorage(o.type) || (o.recipe && ((a.materials[o.recipe] || {}).recipe || {}).inputs && g.on in a.materials[o.recipe].recipe.inputs))), e);
          add(T(`Nastro: ${label(e)} → una Cassa o la macchina che usa ${mn(g.on || dep(e))}`, `Belt: ${label(e)} → a storage or the machine that uses ${mn(g.on || dep(e))}`), v >= n); if (to) lines.push([e, to]); } }
    }
    for (const x of g.also || []) {
      const [v, n] = a.goalProgress0(x); if (v >= n) continue;
      if (x.type === "link") {
        const fit = (m, t, on, rec) => m.type === t && (!on || dep(m) === on) && (!rec || m.recipe === rec);
        const A = ms().filter(m => fit(m, x.from, x.from_on, x.from_recipe)), B = ms().filter(m => fit(m, x.to, null, x.to_recipe));
        const nmA = nm(x.from) + (x.from_on ? " (" + mn(x.from_on) + ")" : x.from_recipe ? " (" + mn(x.from_recipe) + ")" : "");
        const nmB = nm(x.to) + (x.to_recipe ? " (" + mn(x.to_recipe) + ")" : "");
        if (todo.some(t => !t.done && t.text.includes(nmA) && t.text.includes(nm(x.to)))) continue;
        add(T(`Nastro: ${nmA} → ${nmB}`, `Belt: ${nmA} → ${nmB}`), false);
        if (A.length && B.length) { const b = B[0], f = near(A.slice(), b); lines.push([f, b]); }
      } else if (x.type === "build") add(T(`Costruisci ${nm(x.machine)}${x.on ? " su " + mn(x.on) : ""}`, `Build ${nm(x.machine)}${x.on ? " on " + mn(x.on) : ""}`), false);
    }
    const own = /^(produce|store|level|build)$/.test(g.type); // per gli altri compiti (Spirito, Energia...) il testo intero resta visibile
    if (!todo.length && !/^(produce|store)$/.test(g.type)) return null; // compiti di altro tipo (Spirito, Energia, velocità...): resta il testo intero
    if (/^(produce|store)$/.test(g.type)) { const [v, n] = a.goalProgress(g); add(T(`${g.type === "store" ? "Raccogli" : "Produci"} ${n} ${mn(material)}: ora ${Math.floor(v)}`, `${g.type === "store" ? "Collect" : "Produce"} ${n} ${mn(material)}: now ${Math.floor(v)}`), v >= n); }
    if (g.type === "level") { const [v, n] = a.goalProgress(g); add(T(`Porta ${nm(g.machine)} a livello ${n}: ora ${v}`, `Bring ${nm(g.machine)} to level ${n}: now ${v}`), v >= n); }
    // risorse che mancano alle macchine del compito (e a chi le rifornisce)
    const warn = [], seen = new Set();
    for (const m of watch) { if (seen.has(m.uid)) continue; seen.add(m.uid);
      if (m.idle && /^manca|E = 0|nessun/.test(m.idle) && stuck(m)) warn.push(nm(m.type) + ": " + m.idle); }
    return { own, todo: todo.filter(t => !t.done), warn, lines: lines.filter(([p, q]) => p && q && p !== q) };
  }

  // ---- scheda Obiettivo
  const gText = $("g-text"), goal = $("goal"); if (!gText || !goal) return;
  const box = document.createElement("div"); box.id = "g-todo"; box.className = "g-text g-todo"; gText.after(box);
  const css = document.createElement("style");
  css.textContent = `#goal.has-todo:not(.keep-text) #g-text{display:none!important}
#goal-strip.open #goal.has-todo #g-text{display:block!important;opacity:.75;font-size:.85em;margin-top:4px}
#g-todo{display:none}#goal.has-todo #g-todo{display:block}
body.ui2.dock-mini #goal-strip:not(.open) #goal.has-todo #g-todo{display:none!important}
#g-todo .td{display:block}#g-todo .td::before{content:"☐ ";color:#1e5bd8}
#g-todo .wn{display:block;color:#a3261a;font-weight:600}
#g-todo .sl{display:block;color:#1d6b2a;font-weight:600}
#g-todo .dt{display:block;font-size:.86em;opacity:.85}
#g-lines{position:absolute;inset:0;pointer-events:none;z-index:1}`;
  document.head.appendChild(css);
  const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  let P = null, sig = "", cycle0 = performance.now(), helpT = 0;
  function refresh() {
    try { P = plan(); } catch (e) { P = null; }
    if (!P || (!P.todo.length && !P.warn.length)) { ETA = null; goal.classList.remove("has-todo"); box.innerHTML = ""; sig = ""; return; }
    const items = P.todo.map(t => `<span class="td">${esc(t.text)}</span>`), w = P.warn.map(x => `<span class="wn">⚠ ${esc(x)}</span>`);
    const last = P.todo.length && /^(Produci|Raccogli|Produce|Collect|Porta|Bring)/.test(P.todo[P.todo.length - 1].text) ? items.pop() : null;
    const sl = slowNote(P), html = items.join("") + w.join("") + (sl ? `<span class="${sl.c}">${esc(sl.t)}</span>` + (sl.d ? `<span class="dt">${esc(sl.d)}</span>` : "") : "") + (last || "");
    const s2 = P.todo.map(t => t.text).join("|"); if (s2 !== sig) { sig = s2; cycle0 = performance.now(); } // cambia qualcosa: la linea blu lampeggia subito
    if (box.innerHTML !== html) box.innerHTML = html;
    goal.classList.add("has-todo"); goal.classList.toggle("keep-text", !P.own);
  }
  // ---- 8/12: tutto collegato e funziona, ma va piano -> avviso calmo + quale macchina potenziare.
  //      Se invece da 60 s non arriva niente, lampeggia l'Aiuto.
  let hist = [], histStep = -1, stopT = 0, pick = {}, first = null, upDone = new Set();
  const lowest = list => list.filter(m => m.level < 10).sort((u, w) => u.level - w.level)[0];
  let ETA = null;
  function partOf(m) { // quanto e' avanti il prossimo pezzo dentro la macchina (0..1)
    const r = m.recipe && a.materials[m.recipe] && a.materials[m.recipe].recipe; if (!r || isExt(m.type)) return { m, f: 0, out: 1, r: null, txt: "" };
    const ks = Object.keys(r.inputs || {}); let sum = 0; const bits = [];
    for (const k of ks) { const need = r.inputs[k], have = a.pools[k] ? (S.pools[k] || 0) : ((m.bin || {})[k] || 0); sum += Math.min(1, have / need); if (!a.pools[k]) bits.push(`${mn(k)} ${Math.min(need, Math.floor(have))}/${need}`); }
    const inF = ks.length ? sum / ks.length : 1, pf = Math.min(1, (m.progress || 0) / (r.time || 1)), ok = inF >= 1 - 1e-9;
    const f = ok ? 0.5 + 0.5 * pf : 0.5 * inF;
    return { m, f, out: r.output || 1, r, txt: bits.join(" · ") + (ok ? T(` · lavorazione ${Math.round(pf * 100)}%`, ` · working ${Math.round(pf * 100)}%`) : T(" · raccoglie gli ingredienti", " · gathering ingredients")) };
  }
  // 8/12 (utente): cerchietto con il conto alla rovescia sotto la «A»; un tocco apre la spiegazione, un altro la chiude
  const tm = document.createElement("button"); tm.id = "g-timer"; tm.type = "button"; tm.hidden = true; document.body.appendChild(tm);
  const tp = document.createElement("div"); tp.id = "g-timer-pop"; tp.hidden = true; document.body.appendChild(tp);
  tp.textContent = T("Il tempo di completamento è variabile e approssimativo: serve solo per un'idea generale di quanto manca. Può cambiare quando cambiano le condizioni (vento, energia, usura, macchine potenziate): non fidarti troppo.",
    "The completion time is variable and approximate: it only gives a general idea of how long is left. It can change when conditions change (wind, energy, wear, upgraded machines): don't rely on it too much.");
  tm.onclick = e => { e.stopPropagation(); tp.hidden = !tp.hidden; placeTimer(); };
  const tcss = document.createElement("style");
  tcss.textContent = `#g-timer{position:fixed;z-index:30;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 .72rem/1 var(--display,serif);background:rgba(250,242,222,.95);color:#5a1e0e;border:2px solid var(--sanguine,#8b2b14);font-variant-numeric:tabular-nums}
#g-timer[hidden],#g-timer-pop[hidden]{display:none!important}
#g-timer-pop{position:fixed;z-index:31;max-width:min(78vw,320px);background:rgba(250,242,222,.98);border:2px solid var(--sanguine,#8b2b14);border-radius:12px;padding:8px 11px;font-size:.9rem;color:#5a1e0e;box-shadow:0 4px 16px rgba(60,30,10,.3)}`;
  document.head.appendChild(tcss);
  function placeTimer() { const A = $("b-autofix"); if (!A || tm.hidden) { tp.hidden = true; return; } const r = A.getBoundingClientRect(); if (!r.width) { tm.hidden = true; return; }
    let L = r.left, Tp = r.bottom + 8; // 8/12: se sotto la "A" tocca i pulsanti in basso del foglio (telefono), va a destra della "A"
    for (const b of document.querySelectorAll(".mp-btn")) { const q = b.getBoundingClientRect(); if (q.width && q.top < Tp + r.height && q.bottom > Tp && q.left < L + r.width && q.right > L) { L = r.right + 8; Tp = r.top; break; } }
    Object.assign(tm.style, { left: L + "px", top: Tp + "px", width: r.width + "px", height: r.height + "px" });
    if (!tp.hidden) Object.assign(tp.style, { left: L + r.width + 8 + "px", top: Tp + "px" }); }
  function fmtS(x) { x = Math.max(0, Math.round(x)); return x < 1000 ? x + "s" : x < 6000 ? Math.round(x / 60) + "m" : Math.round(x / 3600) + "h"; }
  setInterval(() => { const intro = $("intro"); const show = !(intro && !intro.hidden && !intro.classList.contains("out") && getComputedStyle(intro).display !== "none"); // 8/12: il tondino resta SEMPRE (prima spariva quando non c'era stima): "—" = nessuna stima
    tm.hidden = !show; if (show) { const left = !ETA || ETA.s === null ? null : ETA.s - (performance.now() - ETA.at) / 1000; tm.textContent = left === null ? "—" : fmtS(left);
      tm.title = T("Tempo stimato per finire l'obiettivo (approssimativo)", "Estimated time to finish the objective (approximate)"); } placeTimer(); }, 1000);
  // 8/12 (utente): riga di STATO sempre visibile: funziona (con % e tempo se affidabile) / va piano / ferma / guasta
  function slowNote(P) {
    const st = a.PROG.steps[S.step], g = st && st.goal; if (!g || !/^(produce|store)$/.test(g.type)) { hist = []; ETA = null; return null; }
    const [v0n, n] = a.goalProgress(g), now = S.simT || 0; if (v0n >= n) { ETA = null; return null; }
    const mk = ms().filter(m => makes(m, g.material)); if (!mk.length) { ETA = null; return null; } // manca ancora la macchina: lo dice la lista "da fare"
    // 8/12: anche il pezzo in lavorazione conta (ingredienti raccolti + lavoro fatto), cosi' si vede crescere anche un compito da 1 pezzo
    const part = mk.map(partOf).sort((u, w) => w.f - u.f)[0]; let v = Math.min(n, v0n + (part ? part.f * part.out : 0));
    if (histStep !== S.step) { hist = []; histStep = S.step; stopT = 0; first = null; }
    if (hist.length && v < hist[hist.length - 1][1]) v = hist[hist.length - 1][1]; // il lotto appena uscito e' in viaggio sul nastro: la percentuale non torna indietro
    hist.push([now, v]); while (hist.length > 2 && now - hist[0][0] > 120) hist.shift(); if (!first) first = [now, v];
    // 8/12: ritmo medio da quando e' iniziato il compito (max 10 min): con le catene lunghe il ritmo degli ultimi 2 minuti puo' essere 0 anche se tutto lavora
    if (now - first[0] > 600) { const k = hist.findIndex(h => now - h[0] <= 600); if (k > 0) first = hist[k]; }
    const avg = now - first[0] >= 60 && v > first[1] ? (v - first[1]) / (now - first[0]) : 0;
    const det = part && part.r && n - v0n <= 5 ? " " + T(`Dentro ${label(part.m)}: `, `Inside ${label(part.m)}: `) + part.txt : "";
    const br = mk.find(m => m.broken); if (br) ETA = { s: null, at: performance.now() }; if (br) return { c: "wn", t: T(`⚠ Guasta: «Ripara» ${label(br)}, ora lavora al 30%.`, `⚠ Broken: «Repair» ${label(br)}, it now runs at 30%.`) };
    const sk = mk.find(stuck); if (sk) { ETA = { s: null, at: performance.now() }; const help = document.getElementById("tab-help"), t0 = hist[0][0];
      if (now - t0 >= 60 && hist[0][1] >= v && help && !(window.__guida.helpOn && window.__guida.helpOn())) help.classList.add("c-pulse");
      return { c: "wn", t: T(`⛔ Ferma: ${label(sk)} aspetta ${sk.missK ? mn(sk.missK) : sk.idle}.`, `⛔ Stopped: ${label(sk)} is waiting for ${sk.missK ? mn(sk.missK) : sk.idle}.`) }; }
    if (P.todo.length !== 1) { ETA = null; return null; } // ci sono ancora nastri o macchine da sistemare: lo dice la lista
    const pct = Math.floor(100 * v / n), [t0, v0] = hist[0], dt = now - t0, rate = dt > 0 ? (v - v0) / dt : 0;
    const wo = mk.filter(m => m.wear >= 0.5).sort((u, w) => w.wear - u.wear)[0], woT = wo ? T(` ${label(wo)} è consumata (${Math.round(wo.wear * 100)}%): riparala per farla andare più veloce.`, ` ${label(wo)} is worn (${Math.round(wo.wear * 100)}%): repair it to make it faster.`) : "";
    const rr = avg > 0 ? avg : (dt >= 60 ? rate : 0); // ritmo usato per il tempo: media del compito, altrimenti gli ultimi minuti
    ETA = rr > 0 ? { s: (n - v) / rr / ((a.fastK && a.fastK()) || 1), at: performance.now() } : { s: null, at: performance.now() };
    if (dt < 30 || rate <= 0) return { c: "sl", d: det, t: T(`⏳ Le macchine lavorano (${pct}% fatto): il prossimo lotto sta arrivando.`, `⏳ The machines are working (${pct}% done): the next batch is on its way.`) + woT };
    const eta = (n - v) / (rr > 0 ? rr : rate), sure = rr > 0, min = Math.max(1, Math.round(eta / 60));
    if (eta <= 600) return { c: "sl", d: det, t: T(`✓ Tutto funziona: ${pct}% fatto`, `✓ Everything works: ${pct}% done`) + (sure ? T(`, arriva tra circa ${min} min.`, `, about ${min} min to go.`) : ".") + woT };
    // 8/12: «+1 unità» solo se serve davvero (lotto doppio ma giro piu' lento del 25%): mai per l'ultimo pezzo, mai due volte la stessa macchina nello stesso compito
    if (pick.step !== S.step) { pick = { step: S.step }; upDone = new Set(); }
    { const pm = S.machines.get(pick.uid); if (pm && pm.level > pick.lvl) upDone.add(pm.uid); }
    const okUp = m => m && m.level < 10 && !upDone.has(m.uid);
    const lack = mk.find(m => m.idle && /^manca/.test(m.idle) && m.missK);
    let b = null;
    if (lack) b = lowest(into(lack).filter(m => makes(m, lack.missK) && !m.idle && okUp(m)));
    else { const c = lowest(mk.filter(okUp)); const r = c && (a.materials[c.recipe] || {}).recipe; if (c && n - v0n > (r ? r.output || 1 : 1) * c.batch()) b = c; }
    const kept = S.machines.get(pick.uid); // resta sulla stessa macchina finché non le dai +1 unità
    if (kept && okUp(kept) && kept.level === pick.lvl) b = kept; else if (b) pick = { uid: b.uid, lvl: b.level, step: S.step };
    return { c: "sl", d: det, t: T(`🐢 Tutto funziona ma va piano (${pct}% fatto${sure && eta <= 10800 ? ", circa " + min + " min" : ""}).`, `🐢 Everything works but it is slow (${pct}% done${sure && eta <= 10800 ? ", about " + min + " min" : ""}).`) +
      (b ? T(` Per arrivare prima, forse conviene «+1 unità» su ${label(b)}.`, ` To get there sooner, maybe give «+1 unit» to ${label(b)}.`) : "") + woT };
  }
  setInterval(refresh, 500); refresh();

  // ---- linea blu fra le macchine da collegare: lampeggia subito e poi ogni 4 s (1,6 s visibile)
  const stage = $("stage"), cv = $("c"); if (!stage || !cv) return;
  const lc = document.createElement("canvas"); lc.id = "g-lines"; cv.after(lc);
  const g2 = lc.getContext("2d");
  function draw(now) {
    requestAnimationFrame(draw);
    const W = cv.clientWidth, H = cv.clientHeight, dpr = devicePixelRatio || 1;
    if (lc.width !== Math.round(W * dpr) || lc.height !== Math.round(H * dpr)) { lc.width = Math.round(W * dpr); lc.height = Math.round(H * dpr); lc.style.width = W + "px"; lc.style.height = H + "px"; }
    lc.style.left = cv.offsetLeft + "px"; lc.style.top = cv.offsetTop + "px";
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, lc.width, lc.height);
    if (!P || !P.lines.length || document.body.classList.contains("card-on")) return;
    // 8/12 (utente): lampeggia SUBITO una volta quando compare un sottocompito nuovo; poi ogni 5 s solo con l'Aiuto attivo (che si paga: 8 π, 1 π Premium)
    const help = !!(window.__guida && window.__guida.helpOn && window.__guida.helpOn());
    if (help && !helpT) helpT = now; if (!help) helpT = 0;
    let t = now - cycle0; if (t > 1600) { if (!help) return; t = (now - helpT) % 5000; if (t > 1600) return; }
    const al = t < 200 ? t / 200 : t > 1300 ? (1600 - t) / 300 : 1;
    const cam = a.cam, G = a.GRID, sc = p => ({ x: (p.x * G - cam.x) * cam.z + W / 2, y: (p.y * G - cam.y) * cam.z + H / 2 });
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.globalAlpha = 0.85 * al; g2.strokeStyle = "#1e5bd8"; g2.fillStyle = "#1e5bd8"; g2.lineCap = "round";
    for (const [p, q] of P.lines) {
      const onF = m => m.face === S.face || m.type === "specchio"; if (!onF(p) || !onF(q)) continue;
      const A = sc(p), B = sc(q);
      g2.lineWidth = 1.5; g2.setLineDash([6, 5]); g2.lineDashOffset = -now / 60; // 8/12: sottile, non a pennarello
      g2.beginPath(); g2.moveTo(A.x, A.y); g2.lineTo(B.x, B.y); g2.stroke(); g2.setLineDash([]);
      const ang = Math.atan2(B.y - A.y, B.x - A.x), r = 0.45 * G * cam.z, E = { x: B.x - Math.cos(ang) * r, y: B.y - Math.sin(ang) * r };
      g2.beginPath(); g2.moveTo(E.x, E.y); g2.lineTo(E.x - 8 * Math.cos(ang - 0.45), E.y - 8 * Math.sin(ang - 0.45)); g2.lineTo(E.x - 8 * Math.cos(ang + 0.45), E.y - 8 * Math.sin(ang + 0.45)); g2.closePath(); g2.fill();
      for (const Q of [A, B]) { g2.lineWidth = 1.2; g2.beginPath(); g2.arc(Q.x, Q.y, r, 0, 6.283); g2.stroke(); }
    }
    g2.globalAlpha = 1;
  }
  requestAnimationFrame(draw);
  window.__obiettivo = { plan: () => plan() }; // per le prove
})();
