// 15/12 (utente): nel riquadro inglese "3D Games" ora e' un pulsante ATTIVO che apre KAORI 3D (nuova scheda); sotto, link alla serie su YouTube @kaori.cartaluce.
// 12/12 (utente): MONSTERS KAORI — Demo Beta (pagina kaori/, 10 livelli anime + 10 video).
// - Tondino "K" a SINISTRA, SOTTO tutti gli altri della colonna (A, M, timer): stessa misura e aspetto, non sposta nulla.
// - Tocco = popup "Monsters Kaori — Demo Beta" con pulsante per entrare nei 10 livelli; ritocco o "Chiudi" = chiude.
// - Gioco a parte, offline: NON tocca Merito, classifica, premi, Firebase o salvataggi di Anima Machinae
//   (Kaori salva per conto suo con la chiave vibraniam_anime_monsters_v1).
(() => {
  const a = window.__am || {};
  const EN = a.LANG === "en", T = (it, en) => EN ? en : it, $ = id => document.getElementById(id);
  const b = document.createElement("button"); b.id = "b-kaori"; b.type = "button"; b.textContent = "K";
  b.setAttribute("aria-label", "Monsters Kaori"); b.title = T("Monsters Kaori — Demo Beta", "Monsters Kaori — Beta Demo");
  b.style.cssText = "position:fixed;z-index:30;min-width:0;padding:0;border-radius:50%;font-weight:700;display:flex;align-items:center;justify-content:center;line-height:1;font-family:Georgia,serif;left:6px;top:250px";
  document.body.appendChild(b);
  const pop = document.createElement("div"); pop.id = "kaori-pop"; pop.hidden = true;
  pop.innerHTML = `<div class="kp-card"><div class="kp-t">Monsters Kaori — ${T("Demo Beta", "Beta Demo")}</div>
<p>${T("La storia di Kaori: 10 livelli in stile anime contro i mostri a inchiostro, con 10 video. È un gioco a parte: non cambia la tua partita, il Merito o la classifica.",
    "Kaori's story: 10 anime-style levels against the ink monsters, with 10 videos. It is a separate game: it does not change your match, your Merit or the leaderboard.")}</p>
<p class="kp-s">${T("Versione di prova: testi e video in italiano.", "Beta version: texts and videos in Italian.")}</p>
<div class="kp-en" lang="en"><a id="kp-3d" href="https://kaori3d-demo-2a0035f7.vibraniam.workers.dev/" target="_blank" rel="noopener">▸ ACTIVE: 3D Games — KAORI 3D</a><b>Animated series: THE PAPER CITY</b><br>Kaori has her own animated series. Search 'The Paper City' on Instagram or YouTube.<a id="kp-yt" href="https://www.youtube.com/@kaori.cartaluce" target="_blank" rel="noopener">▶ Watch on YouTube</a></div>
<button type="button" id="kp-go">▸ ${T("Gioca i 10 livelli", "Play the 10 levels")}</button>
<button type="button" id="kp-x" class="kp-sec">${T("Chiudi", "Close")}</button></div>`;
  document.body.appendChild(pop);
  const css = document.createElement("style");
  css.textContent = `#kaori-pop{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(40,20,8,.45);padding:16px}
#kaori-pop[hidden]{display:none!important}
#kaori-pop .kp-card{max-width:min(92vw,380px);background:#f3e6c4;color:#4a1d0c;border:2px solid #8b2b14;border-radius:14px;padding:16px 18px;box-shadow:0 6px 24px rgba(40,20,8,.45);font-family:Georgia,serif;text-align:center}
#kaori-pop .kp-t{font-weight:700;font-size:1.25rem;color:#8b2b14;margin-bottom:8px}
#kaori-pop p{margin:6px 0;font-size:.98rem;line-height:1.35}#kaori-pop .kp-s{font-size:.85rem;opacity:.8}#kaori-pop .kp-en{margin:10px 0 0;padding:8px 10px;border:1px dashed #8b2b14;border-radius:10px;font-size:.92rem;line-height:1.4;color:#5a1e0e}
#kaori-pop .kp-en a{display:block;margin:6px 0;padding:9px;border-radius:10px;background:#8b2b14;color:#fff;font-weight:700;text-decoration:none}
#kaori-pop button{display:block;width:100%;margin:10px 0 0;padding:11px;font:600 1.05rem Georgia,serif;border-radius:10px;cursor:pointer;background:#8b2b14;color:#fff;border:0}
#kaori-pop button.kp-sec{background:transparent;color:#8b2b14;border:2px solid #8b2b14}`;
  document.head.appendChild(css);
  // posto: sotto il pulsante piu' basso della colonna di sinistra (A, M, timer...), 8 px di stacco
  const place = () => { const r = $("tab-rank"), rr = r && r.getBoundingClientRect(); if (!rr || !rr.height) return;
    const cs = getComputedStyle(r);
    b.style.width = b.style.height = Math.round(rr.width) + "px"; b.style.fontSize = Math.round(rr.width * 0.5) + "px";
    b.style.background = cs.backgroundColor; b.style.color = cs.color; b.style.border = cs.border; b.style.boxShadow = cs.boxShadow;
    let bottom = rr.bottom;
    for (const id of ["b-autofix", "b-monsters", "g-timer"]) { const e = $(id), q = e && e.getBoundingClientRect();
      if (q && q.height && !e.hidden && Math.abs(q.left - rr.left) < rr.width * 0.6) bottom = Math.max(bottom, q.bottom); }
    b.style.left = Math.round(rr.left) + "px"; b.style.top = Math.round(bottom + 8) + "px"; };
  place(); setTimeout(place, 300); setTimeout(place, 1500); setInterval(place, 2000); window.addEventListener("resize", place);
  const click = () => { try { a.Snd && a.Snd.click && a.Snd.click(); } catch (x) {} };
  b.onclick = e => { e.stopPropagation(); click(); pop.hidden = !pop.hidden; };
  pop.onclick = e => { e.stopPropagation(); if (e.target === pop) pop.hidden = true; };
  $("kp-3d").onclick = e => { e.stopPropagation(); click(); try { a.saveGame && a.saveGame(); } catch (x) {} };
  $("kp-yt").onclick = e => { e.stopPropagation(); click(); try { a.saveGame && a.saveGame(); } catch (x) {} };
  $("kp-x").onclick = e => { e.stopPropagation(); click(); pop.hidden = true; };
  $("kp-go").onclick = e => { e.stopPropagation(); click(); try { a.saveGame && a.saveGame(); } catch (x) {}
    setTimeout(() => { location.href = "kaori/"; }, 120); };
  // 12/12 (utente): premi di Kaori consegnati al ritorno. SOLO Semi di Spirito (2 per livello alla prima vittoria, +5 per tutti e 10).
  // Niente Merito, pezzi d'Arca, grado o classifica.
  const PRIZE_KEY = "anima_machinae_kaori_premi_v1", META_KEY = "anima_machinae_meta_v1";
  function give() { if (!a.META) return; let s; try { s = JSON.parse(localStorage.getItem(PRIZE_KEY) || "null"); } catch (e) { s = null; }
    const semi = s ? Math.max(0, Math.min(25, Math.floor(s.pendSemi || 0))) : 0; if (!semi) return;
    a.META.seeds = (a.META.seeds || 0) + semi; s.pendSemi = 0;
    try { localStorage.setItem(PRIZE_KEY, JSON.stringify(s)); localStorage.setItem(META_KEY, JSON.stringify(a.META)); } catch (e) {}
    try { a.saveGame && a.saveGame(); } catch (e) {}
    const t = document.createElement("div"); t.id = "kaori-toast";
    t.textContent = T("Da Monsters Kaori: +" + semi + " semi", "From Monsters Kaori: +" + semi + " seeds");
    t.style.cssText = "position:fixed;left:50%;top:24%;transform:translateX(-50%);z-index:40;background:#efe0bd;color:#9a3a20;border:1px solid #9a3a20;padding:10px 16px;border-radius:8px;font:600 1.1rem Georgia,serif;box-shadow:0 2px 12px rgba(60,30,10,.3)";
    document.body.appendChild(t); setTimeout(() => t.remove(), 4500); }
  setTimeout(give, 1500);
})();
