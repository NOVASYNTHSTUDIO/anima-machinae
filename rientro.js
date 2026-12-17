// RIENTRO (pubblicato sul sito il 3/12/2026 col via dell'utente):
// 1) Dono del giorno: pochi Semi di Spirito a chi entra ogni giorno (2,2,3,3,4,4 poi 6 al giorno dal 7o giorno di fila).
// 2) Papiro del bentornato: mentre il giocatore era via le macchine lavorano piano:
//    1/24 del ritmo live (Premium 1/12), al massimo 12 ore. Solo Energia (fino al tetto) e Parti.
//    Spirito (Psi) e Merito NON cambiano: dipendono dai cicli e dalle stelle e contano per la classifica.
// 3) Avviso piccolo "Presto: giochi a squadre" quando si chiude un pannello (max 1 ogni 15 min, 3 al giorno).
// Protezioni: orologio spostato indietro = niente premio; una sola scheda; il bot di prova non riceve nulla.
// File separato: si aggancia solo a window.__am e salva in META.rientro.
(() => {
  "use strict";
  const BOT = !!navigator.webdriver && !location.search.includes("umano");
  const EN = document.documentElement.lang === "en", T = (it, en) => EN ? en : it;
  const FRAC = 1 / 24, FRAC_PREMIUM = 1 / 12, MAX_H = 12, MIN_AWAY = 120; // secondi minimi di assenza per il papiro
  const DAILY = [2, 2, 3, 3, 4, 4, 6]; // semi per giorno di fila; dal 7o in poi 6
  const am = () => window.__am;
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e4 ? Math.round(n / 1e3) + "k" : String(Math.round(n));
  const dayKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const hm = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? h + " h " + String(m).padStart(2, "0") + " min" : m + " min"; };
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch (e) { return d; } };

  const st = document.createElement("style");
  st.textContent = `
#rt-dlg { position: fixed; inset: 0; z-index: 39; display: grid; place-items: center; background: rgba(60, 30, 10, 0.35); }
#rt-dlg .pp { position: relative; width: min(360px, calc(100vw - 32px)); box-sizing: border-box; padding: 22px 22px 16px; text-align: center;
  font-family: var(--display); color: var(--sanguine); background: radial-gradient(ellipse at 50% 40%, #f6ead0 0%, #ecd9b0 70%, #dcc293 100%);
  border-left: 1px solid #b58a5a; border-right: 1px solid #b58a5a; box-shadow: 0 10px 30px rgba(60,30,10,.4); animation: rt-open .7s ease-out; transform-origin: top; }
#rt-dlg .pp::before, #rt-dlg .pp::after { content: ""; position: absolute; left: -10px; right: -10px; height: 16px; border-radius: 8px;
  background: linear-gradient(#c9a678, #a97c4c 50%, #c9a678); box-shadow: 0 2px 4px rgba(60,30,10,.35); }
#rt-dlg .pp::before { top: -9px; } #rt-dlg .pp::after { bottom: -9px; }
@keyframes rt-open { from { transform: scaleY(0.05); opacity: .3; } to { transform: scaleY(1); opacity: 1; } }
#rt-dlg h2 { margin: 4px 0 2px; font-size: 1.55rem; } #rt-dlg .sub { margin: 0 0 12px; font-size: 1rem; font-style: italic; opacity: .85; }
#rt-dlg ul { list-style: none; margin: 0 0 10px; padding: 0; text-align: left; font-size: 1.12rem; }
#rt-dlg li { display: flex; justify-content: space-between; gap: 10px; padding: 6px 2px; border-bottom: 1px dashed rgba(138,75,34,.35); }
#rt-dlg li b { white-space: nowrap; } #rt-dlg .note { font-size: .85rem; opacity: .75; margin: 0 0 12px; }
#rt-dlg button { min-width: 140px; min-height: 46px; font-size: 1.15rem; background: var(--sanguine); color: #fff; border-color: var(--sanguine); }
#rt-dlg .soon { margin: 12px 0 0; font-size: .9rem; opacity: .8; }
#rt-toast { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 54px); transform: translateX(-50%); z-index: 38; display: flex; align-items: center; gap: 8px;
  padding: 8px 10px 8px 14px; max-width: calc(100vw - 32px); box-sizing: border-box; background: #f3e6c8; border: 1.5px solid var(--sanguine); border-radius: 14px;
  font-family: var(--display); color: var(--sanguine); font-size: 1.05rem; box-shadow: 0 4px 16px rgba(60,30,10,.3); animation: rt-in .4s ease-out; }
#rt-toast button { width: 30px; height: 30px; min-width: 0; padding: 0; border-radius: 50%; font-size: 15px; line-height: 1; }
@keyframes rt-in { from { opacity: 0; transform: translate(-50%, 12px); } to { opacity: 1; transform: translate(-50%, 0); } }`;
  document.head.appendChild(st);

  // ---------- AVVISO "Presto: giochi a squadre" ----------
  const SOON_KEY = "anima_machinae_squadre_avviso_v1";
  function soonToast(force) {
    if (BOT || document.getElementById("rt-toast") || document.getElementById("rt-dlg")) return;
    const s = lsGet(SOON_KEY, { t: 0, d: "", n: 0 }), now = Date.now(), today = dayKey(new Date());
    if (s.d !== today) { s.d = today; s.n = 0; }
    if (!force && (now - s.t < 15 * 60000 || s.n >= 3)) return;
    s.t = now; s.n++; try { localStorage.setItem(SOON_KEY, JSON.stringify(s)); } catch (e) {}
    const d = document.createElement("div"); d.id = "rt-toast"; d.setAttribute("role", "status");
    d.innerHTML = `<span>⚙ ${T("Presto: giochi a squadre!", "Soon: team games!")}</span><button aria-label="${T("Chiudi", "Close")}">✕</button>`;
    document.body.appendChild(d);
    const end = () => d.remove(); d.querySelector("button").onclick = end; setTimeout(end, 6000);
  }
  // momenti di pausa: quando si chiude l'Arca, la Rinascita, gli Eventi, il Negozio o la Mappa
  document.addEventListener("click", e => {
    const b = e.target && e.target.closest && e.target.closest("#av-close, #rb-close, #ev-close, #shop-close, #mp-close");
    if (b) setTimeout(() => soonToast(false), 700);
  }, true);

  // ---------- RITMO LIVE delle Parti (media mobile, solo guadagni, niente salti da obiettivo) ----------
  let lastP = null, lastStep = -1, lastT = 0;
  function sample() {
    const a = am(); if (!a || !a.S || document.hidden) { lastP = null; return; }
    const S = a.S, M = a.META, now = performance.now();
    M.rientro ||= {};
    const R = M.rientro;
    if (R.sheet !== M.rebirths) { R.sheet = M.rebirths; R.rp = 0; }
    if (lastP != null && S.step === lastStep) {
      const dt = (now - lastT) / 1000, dp = S.pools.parti - lastP, base = a.partiRate ? a.partiRate() : 0;
      if (dt > 0.5 && dt < 10 && dp >= 0) { const r = Math.min(dp / dt, 50 * base + 1); R.rp = (R.rp || 0) + (r - (R.rp || 0)) * Math.min(1, dt / 300); } // media su ~5 minuti
    }
    lastP = S.pools.parti; lastStep = S.step; lastT = now;
    R.seen = Date.now();
  }

  // ---------- AL RIENTRO ----------
  let shown = false;
  function welcome(fromBackground) {
    const a = am(); if (BOT || !a || !a.META || !a.S) return;
    if (a.saveGame(false) === false) return; // non e' la scheda che gioca
    const M = a.META, S = a.S, now = Date.now();
    M.rientro ||= {};
    const R = M.rientro, lines = [], firstTime = !R.day; // 17/12 PrimeTestLab: la prima volta "Benvenuto", non "Bentornato"
    // dono del giorno
    const today = dayKey(new Date()), y = new Date(); y.setDate(y.getDate() - 1);
    let gift = 0;
    const extra = 1 + Math.floor((M.playTime || 0) / 36000); // regola interna 4/12: +1 a ogni bonus, +1 ogni 10 ore di gioco
    if (!R.day || R.day < today) {
      R.streak = R.day === dayKey(y) ? (R.streak || 0) + 1 : 1; R.day = today;
      gift = DAILY[Math.min(R.streak, DAILY.length) - 1] + extra; M.seeds = (M.seeds || 0) + gift;
      lines.push([T("Dono del giorno", "Daily gift") + " · " + T("giorno", "day") + " " + R.streak, "+" + gift + " " + T("Semi di Spirito", "Spirit Seeds")]);
    }
    // guadagni di quando era via
    const away = R.seen ? (now - R.seen) / 1000 : 0;
    let awayShown = 0;
    if (R.seen && away >= MIN_AWAY && R.sheet === M.rebirths) {
      const t = Math.min(away, MAX_H * 3600), prem = !!(M.premium && M.premium.raddoppio_permanente), f = prem ? FRAC_PREMIUM : FRAC;
      const eRate = Math.max(0, a.energyBalance ? a.energyBalance() : 0), cap = a.energyCap ? a.energyCap() : 0;
      const dE = Math.max(0, Math.min(cap - S.pools.energia, eRate * f * t));
      const half = a.partiRate ? a.partiRate() / 2 : 0, pRate = Math.max((R.rp || 0) - half, half); // prova 4/12: il raddoppio delle Parti vale solo online
      const dP = Math.floor(pRate * f * t) + extra;
      if (dE >= 1 || dP >= 1) {
        S.pools.energia += dE; S.pools.parti += dP; awayShown = t;
        if (dE >= 1) lines.push([T("Energia", "Energy") + " (E)", "+" + fmt(dE) + " J"]);
        if (dP >= 1) lines.push([T("Parti", "Parts") + " (π)", "+" + fmt(dP)]);
        R.last = { at: now, away: Math.round(away), t: Math.round(t), f, dE: Math.round(dE), dP };
      }
    }
    R.seen = now; R.sheet = M.rebirths;
    a.saveGame(false);
    if (!lines.length) return;
    shown = true;
    const name = (lsGet("anima_machinae_avatar_v1", {}) || {}).name || "";
    const prem = !!(M.premium && M.premium.raddoppio_permanente);
    const d = document.createElement("div"); d.id = "rt-dlg";
    d.innerHTML = `<div class="pp" role="dialog" aria-modal="true">
<h2>${firstTime ? T("Benvenuto", "Welcome") : T("Bentornato", "Welcome back")}${name ? ", " + name.replace(/[<>&"]/g, "") : ""}!</h2>
<p class="sub">${awayShown ? T("Sei stato via ", "You were away for ") + hm(away) + T(". Le macchine hanno lavorato piano:", ". Your machines kept working slowly:") : firstTime ? T("Ecco un dono per cominciare.", "Here is a gift to get you started.") : T("Le macchine ti aspettavano.", "Your machines were waiting for you.")}</p>
<ul>${lines.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join("")}</ul>
${awayShown ? `<p class="note">${T("Senza di te le macchine vanno a ", "Without you the machines run at ")}${prem ? "1/12 (Premium)" : "1/24"}${T(" del ritmo, al massimo ", " of the pace, for up to ")}${MAX_H} ${T("ore", "hours")}.${away > MAX_H * 3600 ? T(" Il resto del tempo è andato perso.", " The rest of the time was lost.") : ""}</p>` : ""}
${window.AM_VIDEO_PREMIO ? `<button id="rt-x2" style="margin-bottom:8px">▶ ${T("Raddoppia con un video", "Double with a video")}</button><br>` : ""}<button id="rt-ok">${T("Al lavoro!", "Back to work!")}</button>
<p class="soon">⚙ ${T("Presto: giochi a squadre", "Soon: team games")}</p></div>`;
    document.body.appendChild(d);
    try { a.Snd && a.Snd.era && a.Snd.era(); } catch (e) {}
    document.getElementById("rt-ok").onclick = () => { d.remove(); };
    document.getElementById("rt-ok").focus();
    // AGGANCIO FUTURO (non attivo): quando ci sara' la pubblicita' a richiesta, basta definire
    // window.AM_VIDEO_PREMIO = () => Promise<boolean> (true = video guardato fino in fondo) e il papiro offre il raddoppio.
    const x2 = document.getElementById("rt-x2");
    if (x2) x2.onclick = async () => { x2.disabled = true; let ok = false; try { ok = await window.AM_VIDEO_PREMIO(); } catch (e) {}
      if (!ok) { x2.disabled = false; return; }
      M.seeds += gift; S.pools.parti += (R.last && R.last.at === now ? R.last.dP : 0);
      if (R.last && R.last.at === now && a.energyCap) S.pools.energia = Math.min(a.energyCap(), S.pools.energia + R.last.dE);
      a.saveGame(false); x2.textContent = "✓ " + T("Raddoppiato!", "Doubled!"); };
  }

  // dopo l'intro (o subito se l'intro non c'e')
  function waitIntro() {
    const i = document.getElementById("intro");
    if (!i || i.hidden) { setTimeout(() => welcome(false), 900); setInterval(sample, 2000); return; }
    setTimeout(waitIntro, 500);
  }
  if (!BOT) waitIntro();
  // app mandata in secondo piano (telefono) e riaperta dopo almeno 2 minuti
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    const a = am(); if (BOT || !a) return;
    if (document.hidden) { hiddenAt = Date.now(); if (a.META) { a.META.rientro ||= {}; a.META.rientro.seen = Date.now(); a.saveGame(false); } }
    else if (hiddenAt && Date.now() - hiddenAt >= MIN_AWAY * 1000 && !document.getElementById("rt-dlg")) { hiddenAt = 0; lastP = null; welcome(true); }
  });
  window.addEventListener("pagehide", () => { const a = am(); if (!BOT && a && a.META) { a.META.rientro ||= {}; a.META.rientro.seen = Date.now(); a.saveGame(false); } });
  window.__rientro = { welcome, soonToast, sample };
})();
