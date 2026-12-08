// 8/12: nome del grado sempre in alto (tocco = "Stato campagna") + grafica che cambia con l'ordine.
// Solo aspetto: non cambia nessuna regola del gioco. ?ordine=1..8 mostra la grafica di un ordine (solo anteprima).
(() => {
  const a = window.__am; if (!a || !a.META) return;
  const EN = a.LANG === "en", T = (it, en) => EN ? en : it, $ = id => document.getElementById(id);
  const ORD = ["Novizius Carbonis", "Artefix Rotarum", "Mechanicus Ventorum", "Ingegneriotronis", "Mastescientist", "Alchimagister Aetheris", "Filosofarca Temporis", "Illuminatus Lumenarca"];
  // per ogni ordine: carta (filtro sullo sfondo), inchiostro (filtro sulle macchine), cornice
  const LOOK = [
    { bg: "none", ink: "none", fr: "border:2px solid #8b2b14" },
    { bg: "sepia(.25)", ink: "hue-rotate(12deg) brightness(.92)", fr: "border:4px double #6b3a1a" },
    { bg: "hue-rotate(160deg) saturate(.35) brightness(1.03)", ink: "brightness(.85)", fr: "border:5px double #2f4b5e" },
    { bg: "sepia(.4) saturate(1.3) brightness(.98)", ink: "hue-rotate(18deg) brightness(.85)", fr: "border:6px ridge #6a4520" },
    { bg: "hue-rotate(80deg) saturate(.4) brightness(1.02)", ink: "brightness(.8)", fr: "border:6px double #2e5a3a" },
    { bg: "hue-rotate(240deg) saturate(.35) brightness(1.02)", ink: "hue-rotate(-25deg) brightness(.85)", fr: "border:7px double #5a2e6a" },
    { bg: "sepia(.5) contrast(1.08) brightness(.96)", ink: "brightness(.72)", fr: "border:7px double #3a2410;outline:2px solid #b8913a;outline-offset:-11px" },
    { bg: "sepia(.35) saturate(1.6) brightness(1.05)", ink: "hue-rotate(10deg) brightness(.75)", fr: "border:9px solid transparent;border-image:linear-gradient(135deg,#f3d272,#a8761c,#fff0b5,#a8761c) 1;box-shadow:inset 0 0 40px rgba(220,170,60,.45)" }];
  const COL = ["#8b2b14", "#6b3a1a", "#2f4b5e", "#6a4520", "#2e5a3a", "#5a2e6a", "#3a2410", "#8a6414"];
  const Q = new URLSearchParams(location.search), test = +Q.get("ordine"), testF = +Q.get("foglio");
  // 8/12: la CORNICE cresce a ogni foglio (rinascita): 1 = linea sottile ... 12 e oltre = cornice d'oro piena di fregi
  const sheetNo = () => testF >= 1 ? testF : (a.META.rebirths || 0) + 1;
  const ORN = ["", "", "", "◆", "◆", "⚙", "⚙", "❖", "❖", "✠", "✠", "✺", "✺"];
  function frameCSS(n, c) { n = Math.min(12, n); const gold = "#b8913a"; let x = "";
    x += n <= 1 ? `border:2px solid ${c};` : n <= 2 ? `border:4px double ${c};` : n <= 5 ? `border:${n + 2}px double ${c};` : n <= 8 ? `border:${n}px ridge ${c};` : n <= 11 ? `border:${n}px double ${c};` : `border:12px solid transparent;border-image:linear-gradient(135deg,#f3d272,#a8761c,#fff0b5,#a8761c) 1;`;
    if (n >= 4) x += `box-shadow:inset 0 0 ${10 + n * 4}px rgba(90,40,10,${(0.12 + n * 0.03).toFixed(2)})${n >= 11 ? ",0 0 18px rgba(230,180,70,.55)" : ""};`;
    if (n >= 7) x += `outline:${n >= 10 ? 2 : 1}px ${n >= 10 ? "solid" : "dashed"} ${n >= 10 ? gold : c};outline-offset:-${n + 8}px;`;
    return x; }
  const order = () => test >= 1 && test <= 8 ? test - 1 : Math.min(7, Math.floor((a.META.arkP || 0) / 1000));

  const st = document.createElement("style"); document.head.appendChild(st);
  const css = document.createElement("style"); document.head.appendChild(css);
  css.textContent = `#c-bar{position:fixed;top:4px;z-index:29;height:30px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 12px;border-radius:15px;background:rgba(250,242,222,.93);border:2px solid var(--cb,#8b2b14);color:#5a1e0e;font:700 1rem/1 var(--display,serif);white-space:nowrap;overflow:hidden;cursor:pointer}
#c-bar small{font-weight:400;font-size:.82rem;opacity:.85}
#c-frame{position:fixed;z-index:6;pointer-events:none;box-sizing:border-box}
#c-stars{position:fixed;z-index:7;pointer-events:none;font-size:.8rem;letter-spacing:1px}
#c-pop{position:fixed;z-index:31;max-width:min(88vw,360px);background:rgba(250,242,222,.98);border:2px solid var(--cb,#8b2b14);border-radius:12px;padding:8px 12px;color:#5a1e0e;box-shadow:0 4px 16px rgba(60,30,10,.3);font-size:.95rem}
#c-pop table{border-collapse:collapse;width:100%} #c-pop td{padding:3px 4px;border-bottom:1px solid rgba(139,43,20,.2);vertical-align:top} #c-pop td:first-child{opacity:.8;padding-right:10px;white-space:nowrap}
#c-pop b.t{display:block;text-align:center;margin-bottom:4px;font-size:1.05rem}
#c-bar[hidden],#c-pop[hidden],#c-frame[hidden],#c-stars[hidden]{display:none!important}
#hint{top:40px!important}`;
  const bar = document.createElement("div"); bar.id = "c-bar"; bar.setAttribute("role", "button"); document.body.appendChild(bar);
  const fr = document.createElement("div"); fr.id = "c-frame"; document.body.appendChild(fr); for (let j = 0; j < 4; j++) fr.appendChild(document.createElement("i"));
  const pop = document.createElement("div"); pop.id = "c-pop"; pop.hidden = true; document.body.appendChild(pop);
  bar.addEventListener("click", e => { e.stopPropagation(); pop.hidden = !pop.hidden; if (!pop.hidden) { fill(); place(); } });

  const pct = x => (Math.round(x * 100) / 100).toLocaleString(EN ? "en" : "it");
  function fill() {
    const M = a.META, S = a.S, o = order(), p = M.arkP || 0, k = Math.min(79, Math.floor(p / 100)), plus = Math.min(100, S.step || 0);
    const next = o < 7 ? ((o + 1) * 1000 - p) / 100 : 0, merit = a.meritNow ? a.meritNow() : 0;
    const row = (l, v) => `<tr><td>${l}</td><td>${v}</td></tr>`;
    pop.innerHTML = `<b class="t">${T("Stato campagna", "Campaign status")}</b><table>` +
      row(T("Ordine", "Order"), `${ORD[o]} (${o + 1} ${T("di", "of")} 8)`) +
      row(T("Compiti fatti", "Tasks done"), `${Math.min(100, S.step || 0)}/100`) +
      row(T("Foglio", "Sheet"), `${(M.rebirths || 0) + 1} · ${T("rinascite fatte", "rebirths done")}: ${M.rebirths || 0}`) +
      row(T("Arca", "Ark"), `${T("pezzo", "piece")} ${k + 1}/80 ${T("fatto al", "at")} ${p % 100}% · ${T("se rinasci ora", "rebirth now")}: +${plus}%`) +
      row(T("Arca intera", "Whole Ark"), `${pct(p / 100)}/80 ${T("pezzi", "pieces")} (${pct(p / 80)}%)`) +
      (o < 7 ? row(T("Prossimo ordine", "Next order"), `${ORD[o + 1]}: ${T("mancano", "need")} ${pct(next)} ${T("pezzi", "pieces")}`) : "") +
      row(T("Merito del foglio", "Sheet merit"), merit) +
      row(T("Produzione in più", "Extra production"), `+${Math.round((M.rbBonus || 0) * 100)}% ${T("per sempre", "forever")}`) + `</table>`;
  }
  function stageRect() { const s = $("stage") || $("c"); return s ? s.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight, right: innerWidth, bottom: innerHeight }; }
  function place() {
    const r = stageRect(), w = Math.min(r.width - 96, 520);
    Object.assign(bar.style, { left: r.left + (r.width - Math.max(0, w)) / 2 + "px", width: Math.max(0, w) + "px" });
    Object.assign(fr.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    if (!pop.hidden) { const b = bar.getBoundingClientRect(); Object.assign(pop.style, { left: Math.max(46, Math.min(innerWidth - pop.offsetWidth - 6, b.left + b.width / 2 - pop.offsetWidth / 2)) + "px", top: b.bottom + 6 + "px" }); }
  }
  let lastO = -1, lastF = -1;
  function tick() {
    const intro = $("intro"), inIntro = !!(intro && !intro.hidden && !intro.classList.contains("out") && getComputedStyle(intro).display !== "none");
    bar.hidden = fr.hidden = inIntro; if (inIntro) { pop.hidden = true; return; }
    const o = order();
    if (o !== lastO) { lastO = o; const L = LOOK[o]; document.body.style.setProperty("--cb", COL[o]);
      st.textContent = `#bg{filter:${L.bg}} #c{filter:${L.ink}}`; lastF = -1; }
    const f = sheetNo(); if (f !== lastF) { lastF = f; const n = Math.min(12, f), orn = ORN[n], big = 12 + n * 1.6, col = n >= 9 ? "#b8913a" : COL[o];
      ["border", "borderImage", "boxShadow", "outline", "outlineOffset"].forEach(k => fr.style[k] = ""); fr.style.cssText += ";" + frameCSS(f, COL[o]); fr.querySelectorAll("i").forEach((e, j) => { e.textContent = orn; e.style.cssText = `position:absolute;font-style:normal;line-height:1;font-size:${big}px;color:${col};${j < 2 ? "top" : "bottom"}:2px;${j % 2 ? "right" : "left"}:4px`; }); }
    const rk = test ? ORD[o] + " " + Math.max(1, Math.min(100, a.S.step || 0)) : (($("lvl-rank") || {}).textContent || ORD[o]), sh = ((($("sheet") || {}).textContent) || "").split("·")[0].trim();
    if (!bar.firstChild) { bar.append(document.createElement("span"), document.createElement("small")); }
    if (bar.firstChild.textContent !== rk) bar.firstChild.textContent = rk; const sm = "· " + T("Foglio", "Sheet") + " " + sheetNo(); if (bar.lastChild.textContent !== sm) bar.lastChild.textContent = sm;
    if (!pop.hidden) fill(); place();
  }
  addEventListener("resize", place); setInterval(tick, 1000); tick();
})();

// 8/12: avviso discreto "nuova versione disponibile". Non interrompe: compare un pulsantino; al tocco salva e ricarica.
(() => {
  const a = window.__am || {}, EN = a.LANG === "en";
  const ver = async () => { try { const r = await fetch("sw.js?v=" + Date.now(), { cache: "no-store" }); const m = (await r.text()).match(/VERSION\s*=\s*"([^"]+)"/); return m ? m[1] : null; } catch (e) { return null; } };
  let mine = null, pill = null;
  async function check() {
    if (!navigator.onLine) return; const v = await ver(); if (!v) return;
    if (mine === null) { mine = v; return; }
    if (v !== mine && !pill) {
      pill = document.createElement("button"); pill.type = "button"; pill.id = "c-update";
      pill.textContent = EN ? "✦ New version ready · tap to update (your game is kept)" : "✦ Nuova versione pronta · tocca per aggiornare (la partita resta)";
      pill.style.cssText = "position:fixed;left:48px;right:8px;margin:0 auto;width:max-content;top:calc(env(safe-area-inset-top,0px) + 40px);z-index:40;max-width:calc(100vw - 56px);padding:6px 14px;border-radius:999px;border:2px solid var(--sanguine,#8b2b14);background:rgba(250,242,222,.97);color:#5a1e0e;font:600 .85rem/1.2 var(--display,serif);box-shadow:0 3px 12px rgba(60,30,10,.3)";
      pill.addEventListener("click", () => { try { a.saveGame && a.saveGame(); } catch (e) {} location.reload(); });
      document.body.appendChild(pill);
    }
  }
  check(); setInterval(check, 10 * 60 * 1000); document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
})();

// 8/12 bis (regola utente): scheda Obiettivo. Aperta mostra TUTTO il testo, fino a meta' schermo.
// L'altezza si decide solo quando la tocchi (apri/chiudi, schede) o quando inizia un obiettivo nuovo; poi resta ferma:
// scritte e avvisi nuovi non la fanno crescere, scorrono dentro (solo se superano l'altezza).
(() => {
  const a = window.__am, g = document.getElementById("goal-strip"); if (!a || !g) return;
  const B = document.body; let step = a.S.step, t = 0;
  function lock() {
    const mini = B.classList.contains("dock-mini");
    if (!B.classList.contains("ui2") || B.classList.contains("goal-min") || (mini && !g.classList.contains("open"))) { g.style.height = ""; return; }
    const top = g.scrollTop; g.style.height = "auto"; g.style.overflowY = "visible";
    const half = Math.round(innerHeight * 0.5), h = g.classList.contains("open") ? half : Math.min(g.offsetHeight, half); // aperta = meta' schermo (richiesta utente)
    g.style.overflowY = ""; g.style.height = h + "px"; g.scrollTop = top;
  }
  const later = (ms) => { clearTimeout(t); t = setTimeout(lock, ms); };
  new MutationObserver(() => later(30)).observe(g, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(() => later(30)).observe(B, { attributes: true, attributeFilter: ["class"] });
  setInterval(() => { if (a.S.step !== step) { step = a.S.step; later(400); } }, 500);
  addEventListener("resize", () => later(100)); later(1200);
})();
