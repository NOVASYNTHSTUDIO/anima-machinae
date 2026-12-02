// PULSANTE PER USCIRE (solo prova): piccola X rossa sul foglio, chiede conferma, salva la partita e chiude il gioco.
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
  document.getElementById("ex-yes").onclick = () => {
    try { window.__am && window.__am.saveGame && window.__am.saveGame(false); } catch (e) {}
    try { window.__am && window.__am.Music && window.__am.Music.fade && window.__am.Music.fade(0.3); } catch (e) {}
    dlg.hidden = true;
    window.close(); // app installata (Windows, Android): chiude la finestra
    setTimeout(() => { // se la finestra e' ancora aperta (browser normale): pagina di saluto
      if (window.closed) return;
      const bye = document.createElement("div"); bye.id = "ex-bye";
      bye.innerHTML = `<div>${T("Partita salvata.", "Game saved.")}<br><small>${T("Ora puoi chiudere questa finestra.", "You can now close this window.")}</small><br><br><button id="ex-back">${T("Torna a giocare", "Back to the game")}</button></div>`;
      document.body.appendChild(bye); document.getElementById("ex-back").onclick = () => bye.remove();
      if (/Android/.test(navigator.userAgent) && matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) history.go(-history.length); // app Android: indietro fino all'uscita
    }, 400);
  };
})();
