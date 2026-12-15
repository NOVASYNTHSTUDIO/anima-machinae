// 15/12 (utente): premendo "Vai al gioco 3D" Anima Machinae deve FERMARSI del tutto,
// altrimenti nelle app (Android/Microsoft) resta viva sotto il gioco 3D con la musica accesa e pesa.
// window.__amPausa(): salva, spegne musica e suoni, ferma disegno, simulazione e timer.
// Al ritorno sulla pagina il gioco si ricarica dal salvataggio (nulla si perde).
// NON tocca regole, Merito, classifica o salvataggi.
(() => {
  if (window.__amPausa) return;
  let off = false, backT = 0;
  const ctxs = [], media = new Set();
  // tiene traccia di ogni AudioContext creato dal gioco
  for (const k of ["AudioContext", "webkitAudioContext"]) {
    const C = window[k]; if (!C || C.__amWrapped) continue;
    const W = function (...a) { const c = new C(...a); ctxs.push(c); return c; };
    W.prototype = C.prototype; W.__amWrapped = true; try { Object.setPrototypeOf(W, C); } catch (e) {}
    window[k] = W;
  }
  try { const r = AudioContext.prototype.resume; AudioContext.prototype.resume = function () { return off ? Promise.resolve() : r.apply(this, arguments); }; } catch (e) {}
  // tiene traccia di ogni musica (<audio>) e, in pausa, non la lascia ripartire
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { media.add(this); if (off) { try { this.pause(); } catch (e) {} return Promise.resolve(); } return play.apply(this, arguments); };
  // in pausa: niente disegno e niente timer
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(t => { if (!off) cb(t); });
  for (const k of ["setInterval", "setTimeout"]) {
    const f = window[k].bind(window);
    window[k] = (cb, ms, ...a) => f(typeof cb === "function" ? (...x) => { if (!off) cb(...x); } : cb, ms, ...a);
  }
  const zitto = () => {
    for (const c of ctxs) { try { if (c.state === "running") c.suspend(); } catch (e) {} }
    for (const m of media) { try { m.pause(); } catch (e) {} }
    document.querySelectorAll("audio,video").forEach(m => { try { m.pause(); } catch (e) {} });
  };
  const riprendi = () => { if (off && performance.now() - backT > 800) location.reload(); };
  window.__amPausa = () => {
    if (off) return;
    try { window.__am && window.__am.saveGame && window.__am.saveGame(false); } catch (e) {}
    off = true; backT = performance.now(); zitto();
    const v = document.createElement("div"); v.id = "am-pausa";
    const EN = (window.__am && window.__am.LANG) === "en";
    v.style.cssText = "position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:rgba(40,20,8,.6);color:#f3e6c4;font:600 1.2rem Georgia,serif;text-align:center;padding:20px";
    v.textContent = EN ? "Anima Machinae is paused. Tap to resume." : "Anima Machinae è in pausa. Tocca per riprendere.";
    v.onclick = riprendi; document.body.appendChild(v);
  };
  window.__amInPausa = () => off; // per prove
  // tornando sulla pagina (app riaperta, tasto indietro): riparte dal salvataggio
  document.addEventListener("visibilitychange", () => { if (off) { if (document.hidden) zitto(); else riprendi(); } });
  window.addEventListener("pageshow", e => { if (e.persisted && off) riprendi(); });
})();
