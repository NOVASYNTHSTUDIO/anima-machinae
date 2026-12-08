// Tocco sul numero del conto alla rovescia accanto alle stelle (es. "★★★ 87 s", sul numero o sulla "s"):
// compare una spiegazione che resta aperta finche' il giocatore tocca di nuovo (in qualunque punto).
// Il tocco che chiude la spiegazione viene consumato: non arriva al gioco e non posa macchine.
// Toccare il resto della riga dell'obiettivo non apre nulla.
// Solo interfaccia: regole, tempi, stelle e salvataggi non cambiano.
(() => {
  const step = document.getElementById("g-step"); if (!step) return;
  const EN = (document.documentElement.lang || "") !== "it";
  const TXT = EN
    ? "⏱ Time left to keep your stars.<br>At zero you lose one star and the count starts again: ★★★ → ★★ → ★.<br>The objective is never lost.<br>More stars = more Merit = more Seeds at Rebirth."
    : "⏱ Tempo per tenere le stelle.<br>A zero perdi una stella e il conto riparte: ★★★ → ★★ → ★.<br>L'obiettivo non si perde mai.<br>Più stelle = più Merito = più Semi alla Rinascita.";
  const st = document.createElement("style");
  st.textContent = "#stelle-info{position:fixed;z-index:9000;max-width:min(92vw,420px);padding:12px 14px;background:#fbf3df;color:#3a1d10;border:2px solid #8b2a12;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.35);font:600 1.12rem/1.4 Georgia,serif;pointer-events:none;opacity:0;transition:opacity .2s}#stelle-info.on{opacity:1}";
  document.head.appendChild(st);
  const box = document.createElement("div"); box.id = "stelle-info"; box.setAttribute("role", "status"); box.innerHTML = TXT; box.hidden = true;
  document.body.appendChild(box);

  // rettangolo del solo conto alla rovescia ("87 s") dentro la riga
  const countRect = () => {
    const t = step.firstChild; if (!t || t.nodeType !== 3) return null;
    const m = /\d+\s*s\s*$/.exec(t.data); if (!m) return null;
    const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, t.data.replace(/\s+$/, "").length);
    return r.getBoundingClientRect();
  };
  const onCount = e => { const r = countRect(); if (!r || !r.width) return false; const pad = 6; // un po' di margine per il dito
    return e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad; };

  // gesto di chiusura: tutto (pointer, mouse, touch, click) viene fermato finche' il dito/mouse non e' rilasciato
  let eating = false, eatUntil = 0;
  const eat = e => { e.stopPropagation(); e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
  const hide = () => { box.classList.remove("on"); box.hidden = true; };
  const swallow = e => {
    const open = !box.hidden;
    if (e.type === "pointerdown" || e.type === "touchstart" || e.type === "mousedown") {
      if (open) { hide(); eating = true; eatUntil = Infinity; eat(e); return; }
    }
    if (!eating) return;
    eat(e);
    if (e.type === "pointerup" || e.type === "pointercancel" || e.type === "touchend" || e.type === "touchcancel") eatUntil = Math.min(eatUntil, Date.now() + 600);
    if (e.type === "click" || Date.now() > eatUntil) eating = false;
  };
  ["pointerdown", "pointerup", "pointercancel", "mousedown", "mouseup", "touchstart", "touchend", "touchcancel", "click", "contextmenu"]
    .forEach(t => window.addEventListener(t, swallow, { capture: true, passive: false }));
  // se nessun click arriva (es. tocco annullato), smette comunque di fermare i tocchi dopo poco
  setInterval(() => { if (eating && Date.now() > eatUntil) eating = false; }, 300);

  step.addEventListener("mousemove", e => { step.style.cursor = onCount(e) ? "pointer" : ""; });
  step.addEventListener("click", e => {
    if (!onCount(e)) return; // solo il numero o la "s" aprono la spiegazione
    e.stopPropagation(); // non apre/chiude la striscia dell'obiettivo
    box.hidden = false;
    const r = countRect() || step.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left - 20)) + "px";
    // sopra il numero se c'e' spazio (la striscia sta in basso), altrimenti sotto
    box.style.top = (r.top - h - 8 >= 8 ? r.top - h - 8 : r.bottom + 8) + "px";
    box.classList.add("on");
  });
})();
