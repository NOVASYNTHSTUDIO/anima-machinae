// Tocco sul numero accanto alle stelle (es. "★★★ 87 s"): compare una spiegazione che resta aperta
// finche' il giocatore tocca di nuovo (sul numero, sul riquadro o altrove).
// Solo interfaccia: regole, tempi, stelle e salvataggi non cambiano.
(() => {
  const step = document.getElementById("g-step"); if (!step) return;
  const EN = (document.documentElement.lang || "") !== "it";
  const TXT = EN
    ? "⏱ Time left to keep your stars.<br>At zero you lose one star and the count starts again: ★★★ → ★★ → ★.<br>The objective is never lost.<br>More stars = more Merit = more Seeds at Rebirth."
    : "⏱ Tempo per tenere le stelle.<br>A zero perdi una stella e il conto riparte: ★★★ → ★★ → ★.<br>L'obiettivo non si perde mai.<br>Più stelle = più Merito = più Semi alla Rinascita.";
  const st = document.createElement("style");
  st.textContent = "#g-step{cursor:pointer}#stelle-info{position:fixed;z-index:9000;max-width:min(92vw,420px);padding:12px 14px;background:#fbf3df;color:#3a1d10;border:2px solid #8b2a12;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.35);font:600 1.12rem/1.4 Georgia,serif;pointer-events:none;opacity:0;transition:opacity .2s}#stelle-info.on{opacity:1}";
  document.head.appendChild(st);
  const box = document.createElement("div"); box.id = "stelle-info"; box.setAttribute("role", "status"); box.innerHTML = TXT; box.hidden = true;
  document.body.appendChild(box);
  let closedAt = 0;
  const hide = () => { closedAt = Date.now(); box.classList.remove("on"); box.hidden = true; document.removeEventListener("pointerdown", hide, true); };
  step.addEventListener("click", e => {
    e.stopPropagation(); // non apre/chiude la striscia dell'obiettivo
    if (!box.hidden) { hide(); return; }
    if (Date.now() - closedAt < 500) return; // il tocco che l'ha appena chiuso non lo riapre
    box.hidden = false;
    const r = step.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + "px";
    // sopra il numero se c'e' spazio (la striscia sta in basso), altrimenti sotto
    box.style.top = (r.top - h - 8 >= 8 ? r.top - h - 8 : r.bottom + 8) + "px";
    box.classList.add("on");
    setTimeout(() => document.addEventListener("pointerdown", hide, true), 0);
  });
})();
