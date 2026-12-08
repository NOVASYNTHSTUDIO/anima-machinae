// 8/12 (utente): MONSTERS, minigioco dell'Arca contro i mostri (pagina monsters/).
// - Tondino "M" a SINISTRA, subito sotto la "A" dell'Autoripara: stessa misura e stesso aspetto, non sposta nulla.
// - Al ritorno consegna i premi vinti in MONSTERS: SOLO Semi di Spirito e minuti di Parti π (rendita del momento).
//   Niente Merito, niente pezzi d'Arca, niente grado: classifica e punteggi non cambiano.
(() => {
  const a = window.__am; if (!a || !a.META || !a.S) return;
  const KEY = "anima_machinae_monsters_v1", META_KEY = "anima_machinae_meta_v1";
  const EN = a.LANG === "en", T = (it, en) => EN ? en : it, $ = id => document.getElementById(id);
  const b = document.createElement("button"); b.id = "b-monsters"; b.type = "button"; b.textContent = "M";
  b.setAttribute("aria-label", "MONSTERS"); b.title = T("MONSTERS: l'Arca contro i mostri", "MONSTERS: the Ark against the monsters");
  b.style.cssText = "position:fixed;z-index:30;min-width:0;padding:0;border-radius:50%;font-weight:700;display:flex;align-items:center;justify-content:center;line-height:1;font-family:Georgia,serif;left:6px;top:206px";
  document.body.appendChild(b);
  const place = () => { const r = $("tab-rank"), rr = r && r.getBoundingClientRect(); if (!rr || !rr.height) return;
    const A = $("b-autofix"), ar = A && A.getBoundingClientRect(), cs = getComputedStyle(r);
    b.style.width = b.style.height = Math.round(rr.width) + "px"; b.style.fontSize = Math.round(rr.width * 0.5) + "px";
    b.style.background = cs.backgroundColor; b.style.color = cs.color; b.style.border = cs.border; b.style.boxShadow = cs.boxShadow;
    const top = ar && ar.height ? ar.bottom + 8 : rr.bottom + 74 + rr.width + 8;
    b.style.left = Math.round(rr.left) + "px"; b.style.top = Math.round(top) + "px"; };
  place(); setTimeout(place, 300); setTimeout(place, 1500); setInterval(place, 2000); window.addEventListener("resize", place);
  b.onclick = e => { e.stopPropagation(); try { a.Snd && a.Snd.click && a.Snd.click(); } catch (x) {} try { a.saveGame && a.saveGame(); } catch (x) {}
    const ark = Math.min(8000, (a.META.arkP || 0) + (a.S.step || 0));
    setTimeout(() => { location.href = "monsters/?a=" + ark; }, 120); };
  // consegna dei premi in attesa
  function give() { let s; try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { s = null; } if (!s || (!s.pendSemi && !s.pendMin)) return;
    const semi = Math.max(0, Math.floor(s.pendSemi || 0)), min = Math.max(0, Math.floor(s.pendMin || 0)), pi = Math.round(min * 60 * (a.partiRate ? a.partiRate() : 0));
    a.META.seeds = (a.META.seeds || 0) + semi; if (pi > 0) a.S.pools.parti += pi;
    s.pendSemi = 0; s.pendMin = 0; try { localStorage.setItem(KEY, JSON.stringify(s)); localStorage.setItem(META_KEY, JSON.stringify(a.META)); } catch (e) {}
    try { a.saveGame && a.saveGame(); } catch (e) {}
    const t = document.createElement("div"); t.id = "mon-toast";
    t.textContent = T("Da MONSTERS: +" + semi + " semi" + (pi ? " e +" + pi + " π" : ""), "From MONSTERS: +" + semi + " seeds" + (pi ? " and +" + pi + " π" : ""));
    t.style.cssText = "position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:40;background:#efe0bd;color:#9a3a20;border:1px solid #9a3a20;padding:10px 16px;border-radius:8px;font:600 1.1rem Georgia,serif;box-shadow:0 2px 12px rgba(60,30,10,.3)";
    document.body.appendChild(t); setTimeout(() => t.remove(), 4500); }
  setTimeout(give, 1200);
})();
