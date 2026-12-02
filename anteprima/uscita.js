// PULSANTE PER USCIRE: piccola X rossa sul foglio, chiede conferma, salva la partita e chiude il gioco.
// App Windows (PWA) e app Android: la finestra si chiude. Se il sistema non lo permette, resta una pagina "partita salvata".
(() => {
  "use strict";
  const EN = document.documentElement.lang === "en", T = (it, en) => EN ? en : it;
  const st = document.createElement("style");
  st.textContent = `
#ex-btn { position: absolute; right: 10px; bottom: calc(env(safe-area-inset-bottom, 0px) + 10px); z-index: 3; width: 30px; height: 30px; min-width: 0; padding: 0;
  border-radius: 50%; display: grid; place-items: center; font-size: 17px; line-height: 1; color: #b3261e !important; border-color: #b3261e !important; opacity: 0.85; }
#ex-dlg { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; background: rgba(60, 30, 10, 0.35); }
#ex-dlg[hidden] { display: none; }
#ex-dlg .bx { background: #f3e6c8; border: 2px solid var(--sanguine); border-radius: 16px; padding: 18px 20px; max-width: 320px; margin: 16px; text-align: center; font-family: var(--display); color: var(--sanguine); }
#ex-dlg h2 { margin: 0 0 6px; font-size: 1.5rem; } #ex-dlg p { margin: 0 0 14px; font-size: 1.05rem; }
#ex-dlg .row { display: flex; gap: 10px; justify-content: center; } #ex-dlg button { min-width: 96px; min-height: 44px; font-size: 1.1rem; }
#ex-dlg #ex-yes { background: #b3261e; color: #fff; border-color: #b3261e; }
#ex-bye { position: fixed; inset: 0; z-index: 41; display: grid; place-items: center; background: #e8d6b0; font-family: var(--display); color: var(--sanguine); text-align: center; font-size: 1.4rem; padding: 20px; }`;
  document.head.appendChild(st);
  const btn = document.createElement("button"); btn.id = "ex-btn"; btn.textContent = "✕";
  btn.title = T("Esci dal gioco", "Exit the game"); btn.setAttribute("aria-label", btn.title);
  const dlg = document.createElement("div"); dlg.id = "ex-dlg"; dlg.hidden = true;
  dlg.innerHTML = `<div class="bx" role="dialog" aria-modal="true"><h2>${T("Uscire dal gioco?", "Exit the game?")}</h2><p>${T("La partita viene salvata.", "Your game will be saved.")}</p>
<div class="row"><button id="ex-yes">${T("Sì, esci", "Yes, exit")}</button><button id="ex-no">${T("No", "No")}</button></div></div>`;
  document.body.appendChild(dlg);
  (document.getElementById("stage") || document.body).appendChild(btn);
  btn.onclick = () => { dlg.hidden = false; document.getElementById("ex-no").focus(); };
  document.getElementById("ex-no").onclick = () => { dlg.hidden = true; };
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.hidden = true; });
  // POPUP "Lascia una recensione o un like?": cuore di ingranaggi con cerchi che si espandono.
  // Si chiude da solo dopo 7 secondi, oppure subito con la sua X; poi l'uscita prosegue normale.
  const MS_URL = "https://apps.microsoft.com/detail/9P8318G8ZPF9", IG_URL = "https://www.instagram.com/vibraniamgames/";
  const st2 = document.createElement("style");
  st2.textContent = `
#lk-dlg { position: fixed; inset: 0; z-index: 42; display: grid; place-items: center; background: rgba(60, 30, 10, 0.4); }
#lk-dlg .bx { position: relative; background: #f3e6c8; border: 2px solid var(--sanguine); border-radius: 18px; padding: 16px 18px 14px; width: min(340px, calc(100vw - 32px)); box-sizing: border-box; text-align: center; font-family: var(--display); color: var(--sanguine); box-shadow: 0 8px 30px rgba(60,30,10,.35); }
#lk-dlg h2 { margin: 2px 28px 4px; font-size: 1.45rem; line-height: 1.15; }
#lk-dlg canvas { display: block; width: 220px; height: 200px; margin: 0 auto; cursor: pointer; }
#lk-dlg .row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-top: 6px; }
#lk-dlg .row a { flex: 1 1 120px; display: inline-block; min-height: 44px; line-height: 44px; border: 2px solid var(--sanguine); border-radius: 12px; color: var(--sanguine); text-decoration: none; font-size: 1.1rem; font-weight: 600; background: #fbf3df; }
#lk-dlg .row a.ig { background: var(--sanguine); color: #fff; }
#lk-x { position: absolute; top: 6px; right: 6px; width: 34px; height: 34px; min-width: 0; padding: 0; border-radius: 50%; font-size: 18px; line-height: 1; color: #b3261e !important; border-color: #b3261e !important; }
#lk-bar { height: 4px; margin: 10px 4px 0; border-radius: 2px; background: var(--sanguine-soft); transform-origin: left; }`;
  document.head.appendChild(st2);

  const LK_PEND = "am_like_pending", LK_LAST = "am_like_last"; let viaGame = false;
  const showLike = (done) => {
    const d = document.createElement("div"); d.id = "lk-dlg";
    d.innerHTML = `<div class="bx" role="dialog" aria-modal="true"><button id="lk-x" aria-label="${T("Chiudi", "Close")}">✕</button>
<h2>${T("Lascia una recensione o un like?", "Leave a review or a like?")}</h2>
<canvas id="lk-cv" width="440" height="400" aria-label="Instagram"></canvas>
<div class="row"><a id="lk-ms" href="${MS_URL}" target="_blank" rel="noopener">★ ${T("Recensione", "Review")}</a><a id="lk-ig" class="ig" href="${IG_URL}" target="_blank" rel="noopener">♥ Instagram</a></div>
<div id="lk-bar"></div></div>`;
    document.body.appendChild(d);
    let over = false, raf = 0, timer = 0;
    const end = (delay) => { if (over) return; over = true; clearTimeout(timer); setTimeout(() => { cancelAnimationFrame(raf); d.remove(); done(); }, delay || 0); };
    const open = (url) => { try { window.open(url, "_blank", "noopener"); } catch (e) {} end(1200); };
    document.getElementById("lk-x").onclick = () => end(0);
    document.getElementById("lk-ms").onclick = e => { e.preventDefault(); open(MS_URL); };
    document.getElementById("lk-ig").onclick = e => { e.preventDefault(); open(IG_URL); };
    const cv = document.getElementById("lk-cv"); cv.onclick = () => open(IG_URL);
    timer = setTimeout(() => end(0), 7000);
    // Disegno a penna: cuore, ingranaggi lungo il contorno, meccanismo al centro, cerchi concentrici che si espandono.
    const g = cv.getContext("2d"), W = 440, H = 400, cx = 220, cy = 205, t0 = performance.now(), bar = document.getElementById("lk-bar");
    const heart = (u, s) => [cx + s * 16 * Math.pow(Math.sin(u), 3), cy - s * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u))];
    const gear = (x, y, r, n, a, w) => {
      g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = w; g.beginPath();
      for (let i = 0; i < n * 2; i++) { const a0 = i * Math.PI / n, rr = i % 2 ? r : r * 1.22; g.lineTo(Math.cos(a0 - .18) * rr, Math.sin(a0 - .18) * rr); g.lineTo(Math.cos(a0 + .18) * rr, Math.sin(a0 + .18) * rr); }
      g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 0, r * .35, 0, 7); g.stroke();
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(Math.cos(i * 2.094) * r * .35, Math.sin(i * 2.094) * r * .35); g.lineTo(Math.cos(i * 2.094) * r * .85, Math.sin(i * 2.094) * r * .85); g.stroke(); }
      g.restore();
    };
    const GEARS = []; for (let i = 0; i < 14; i++) GEARS.push({ u: (i + .5) / 14 * Math.PI * 2, r: 11 + (i % 3) * 3, n: 8 + (i % 3) * 2, dir: i % 2 ? 1 : -1 });
    const draw = (now) => {
      const t = (now - t0) / 1000; g.clearRect(0, 0, W, H);
      const beat = 1 + .05 * Math.max(0, Math.sin(t * 5.2)) ** 6;
      g.strokeStyle = "#9a3a20"; g.lineCap = "round"; g.lineJoin = "round";
      for (let k = 0; k < 4; k++) { const p = (t * .45 + k / 4) % 1; g.globalAlpha = (1 - p) * .55; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy - 22, 30 + p * 190, 0, 7); g.stroke(); }
      g.globalAlpha = 1;
      for (const s of [10.5, 9.6]) { g.lineWidth = s > 10 ? 3 : 1; g.beginPath(); for (let i = 0; i <= 120; i++) { const [x, y] = heart(i / 120 * Math.PI * 2, s * beat); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
      for (const q of GEARS) { const [x, y] = heart(q.u, beat * 10.5); gear(x, y, q.r, q.n, q.dir * t * 22 / q.n, 1.4); }
      gear(cx, cy - 22, 34 * beat, 16, t * .9, 2.2); gear(cx - 46, cy + 18, 18, 10, -t * 1.5, 1.6); gear(cx + 46, cy + 18, 18, 10, -t * 1.5, 1.6); gear(cx, cy + 62, 14, 8, t * 1.9, 1.4);
      for (let k = 1; k <= 3; k++) { g.lineWidth = .8; g.beginPath(); g.arc(cx, cy - 22, 34 * beat + k * 9, 0, 7); g.stroke(); }
      bar.style.transform = `scaleX(${Math.max(0, 1 - t / 7)})`;
      if (!over) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  };

  document.getElementById("ex-yes").onclick = () => {
    dlg.hidden = true;
    try { window.__am && window.__am.saveGame && window.__am.saveGame(false); } catch (e) {} // salva subito, prima del popup
    viaGame = true;
    try { localStorage.setItem(LK_LAST, String(Date.now())); localStorage.removeItem(LK_PEND); } catch (e) {}
    showLike(doExit);
  };
  // Uscita vera (dopo il popup): salva, chiude la finestra o mostra il saluto.
  const doExit = () => {
    try { window.__am && window.__am.saveGame && window.__am.saveGame(false); } catch (e) {}
    try { window.__am && window.__am.Music && window.__am.Music.fade && window.__am.Music.fade(0.3); } catch (e) {}
    window.close(); // app installata (Windows, Android): chiude la finestra
    setTimeout(() => { // se la finestra e' ancora aperta (browser normale): pagina di saluto
      if (window.closed) return;
      const bye = document.createElement("div"); bye.id = "ex-bye";
      bye.innerHTML = `<div>${T("Partita salvata.", "Game saved.")}<br><small>${T("Ora puoi chiudere questa finestra.", "You can now close this window.")}</small><br><br><button id="ex-back">${T("Torna a giocare", "Back to the game")}</button></div>`;
      document.body.appendChild(bye); document.getElementById("ex-back").onclick = () => bye.remove();
      if (/Android/.test(navigator.userAgent) && matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) history.go(-history.length); // app Android: indietro fino all'uscita
    }, 400);
  };

  // Chi chiude con la X della finestra (Windows) o col tasto indietro (Android): il cuore non puo' apparire
  // in uscita, quindi appare alla prossima apertura, al massimo una volta ogni 3 giorni.
  window.addEventListener("pagehide", () => { if (!viaGame) try { localStorage.setItem(LK_PEND, "1"); } catch (e) {} });
  try {
    const pend = localStorage.getItem(LK_PEND) === "1", last = +localStorage.getItem(LK_LAST) || 0;
    localStorage.removeItem(LK_PEND);
    if (pend && Date.now() - last > 3 * 864e5) setTimeout(() => {
      if (document.getElementById("lk-dlg")) return;
      try { localStorage.setItem(LK_LAST, String(Date.now())); } catch (e) {}
      showLike(() => {});
    }, 5000);
  } catch (e) {}
})();
