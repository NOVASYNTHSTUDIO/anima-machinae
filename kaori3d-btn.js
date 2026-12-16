// 14/12 (utente): KAORI 3D, il gioco 3D della serie di Kaori.
// - Tondino "3D" a SINISTRA, SOTTO tutti gli altri della colonna (A, M, timer, K): stessa misura e aspetto, non sposta nulla.
// - Tocco = popup di conferma "Vuoi andare a vedere il gioco 3D...?"; "Vai" apre il gioco 3D, "Chiudi" o ritocco = chiude.
// - Con Anima Machinae Premium il gioco 3D e' completo: prima di partire si chiede un pass al servizio della classifica
//   (kaori-classifica) e lo si passa al gioco 3D, che lo controlla e lo tiene sul dispositivo. Senza Premium: livelli 1 e 2.
// - 15/12: prima di aprire il 3D Anima Machinae va in pausa completa (pausa-3d.js): musica spenta, gioco fermo; al ritorno riparte dal salvataggio.
// - NON tocca Merito, classifica, premi o salvataggi di Anima Machinae.
(() => {
  const a = window.__am || {};
  const GIOCO_3D = "https://kaori3d-demo-2a0035f7.vibraniam.workers.dev/";
  const PASS_URL = "https://kaori-classifica.vibraniam.workers.dev/sblocco";
  const EN = a.LANG === "en", T = (it, en) => EN ? en : it, $ = id => document.getElementById(id);
  const isPrem = () => !!a.META && !!a.META.premium && Object.values(a.META.premium).some(Boolean);
  const b = document.createElement("button"); b.id = "b-kaori3d"; b.type = "button"; b.textContent = "3D";
  b.setAttribute("aria-label", "KAORI 3D"); b.title = T("KAORI 3D — il gioco 3D della serie", "KAORI 3D — the 3D game of the series");
  b.style.cssText = "position:fixed;z-index:30;min-width:0;padding:0;border-radius:50%;font-weight:700;display:flex;align-items:center;justify-content:center;line-height:1;font-family:Georgia,serif;left:6px;top:294px";
  document.body.appendChild(b);
  const pop = document.createElement("div"); pop.id = "k3d-pop"; pop.hidden = true;
  pop.innerHTML = `<div class="k3-card"><div class="k3-t">KAORI 3D</div>
<p>${T("Vuoi andare a vedere il gioco 3D legato alla serie di Kaori?", "Do you want to see the 3D game of Kaori's series?")}</p>
<p class="k3-s" id="k3-info"></p>
<button type="button" id="k3-go">▸ ${T("Vai al gioco 3D", "Go to the 3D game")}</button>
<button type="button" id="k3-x" class="k3-sec">${T("Chiudi", "Close")}</button></div>`;
  document.body.appendChild(pop);
  const css = document.createElement("style");
  css.textContent = `#k3d-pop{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(40,20,8,.45);padding:16px}
#k3d-pop[hidden]{display:none!important}
#k3d-pop .k3-card{max-width:min(92vw,380px);background:#f3e6c4;color:#4a1d0c;border:2px solid #8b2b14;border-radius:14px;padding:16px 18px;box-shadow:0 6px 24px rgba(40,20,8,.45);font-family:Georgia,serif;text-align:center}
#k3d-pop .k3-t{font-weight:700;font-size:1.25rem;color:#8b2b14;margin-bottom:8px}
#k3d-pop p{margin:6px 0;font-size:.98rem;line-height:1.35}#k3d-pop .k3-s{font-size:.88rem;opacity:.85}
#k3d-pop button{display:block;width:100%;margin:10px 0 0;padding:11px;font:600 1.05rem Georgia,serif;border-radius:10px;cursor:pointer;background:#8b2b14;color:#fff;border:0}
#k3d-pop button.k3-sec{background:transparent;color:#8b2b14;border:2px solid #8b2b14}`;
  document.head.appendChild(css);
  // posto: sotto il pulsante piu' basso della colonna di sinistra (A, M, timer, K), 8 px di stacco
  const place = () => { const r = $("tab-rank"), rr = r && r.getBoundingClientRect(); if (!rr || !rr.height) return;
    const cs = getComputedStyle(r);
    b.style.width = b.style.height = Math.round(rr.width) + "px"; b.style.fontSize = Math.round(rr.width * 0.42) + "px";
    b.style.background = cs.backgroundColor; b.style.color = cs.color; b.style.border = cs.border; b.style.boxShadow = cs.boxShadow;
    let bottom = rr.bottom;
    for (const id of ["b-autofix", "b-monsters", "g-timer", "b-kaori"]) { const e = $(id), q = e && e.getBoundingClientRect();
      if (q && q.height && !e.hidden && Math.abs(q.left - rr.left) < rr.width * 0.6) bottom = Math.max(bottom, q.bottom); }
    b.style.left = Math.round(rr.left) + "px"; b.style.top = Math.round(bottom + 8) + "px"; };
  place(); setTimeout(place, 300); setTimeout(place, 1500); setInterval(place, 2000); window.addEventListener("resize", place);
  const click = () => { try { a.Snd && a.Snd.click && a.Snd.click(); } catch (x) {} };
  b.onclick = e => { e.stopPropagation(); click();
    $("k3-info").textContent = isPrem()
      ? T("Hai Anima Machinae Premium: il gioco 3D è tutto aperto, tutti i livelli.", "You have Anima Machinae Premium: the whole 3D game is open, all levels.")
      : T("Livelli 1 e 2 gratis. Con Anima Machinae Premium si aprono tutti i livelli.", "Levels 1 and 2 are free. Anima Machinae Premium opens all levels.");
    pop.hidden = !pop.hidden; };
  pop.onclick = e => { e.stopPropagation(); if (e.target === pop) pop.hidden = true; };
  $("k3-x").onclick = e => { e.stopPropagation(); click(); pop.hidden = true; };
  $("k3-go").onclick = async e => { e.stopPropagation(); click(); try { a.saveGame && a.saveGame(); } catch (x) {}
    let url = GIOCO_3D;
    if (isPrem()) {
      $("k3-go").disabled = true;
      try { const r = await fetch(PASS_URL, { method: "POST" }); const d = await r.json();
        if (d && d.pass) url += "?pass=" + encodeURIComponent(d.pass); } catch (x) {}
    }
    try { window.__amPausa && window.__amPausa(); } catch (x) {} // 15/12: Anima Machinae si ferma (musica, suoni, gioco)
    location.href = url; };
})();
