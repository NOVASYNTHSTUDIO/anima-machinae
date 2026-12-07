// TORRE DI VIBRANIAM (solo prova): il cuore condiviso fra il gioco e la pagina della Torre.
// Conta i minuti in cui il gioco resta aperto (di fila valgono doppio dopo la prima ora), calcola quante linee ha la Torre,
// pubblica la Torre col nome del giocatore (collezione "torri" su Firebase) e consegna al gioco i semi vinti difendendola.
// Nel gioco (prova/index.html) aggiunge solo un pulsantino a forma di torre accanto alla Mappa.
(() => {
  "use strict";
  const FB = { key: "AIzaSyBJxb0dIqbhUFnwWqPDifO0cXq65O5Fnkw", project: "anima-machinae" };
  const FB_DOCS = `https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents`;
  const K = "anima_machinae_torre_v1", META_KEY = "anima_machinae_meta_v1", AV_KEY = "anima_machinae_avatar_v1", AUTH_KEY = "anima_machinae_auth_v1";
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const BOT = navigator.webdriver && !/[?&]umano/.test(location.search) && !window.__torreDemo;
  const ATTACK_EVERY = 90; // minuti "pesati" di gioco fra un attacco di meteoriti e l'altro

  const def = { min: 0, eff: 0, sess: 0, last: 0, best: 0, extra: 0, wins: 0, lastDef: -ATTACK_EVERY, pend: 0, lost: 0, sent: "", sentAt: 0 };
  const load = () => ({ ...def, ...lsGet(K, {}) });
  const save = s => lsSet(K, s);
  const meta = () => (window.__am && window.__am.META) || lsGet(META_KEY, {}) || {};

  // linee della Torre: 2 per ogni rinascita (prestigio), 1 ogni 6 minuti "pesati" di app aperta, piu' i punti vinti in difesa,
  // meno i pezzi buttati giu' dai meteoriti
  function lines(s = load(), m = meta()) {
    if (window.__torreDemo && window.__torreDemo.mine != null) return Math.max(0, window.__torreDemo.mine - s.lost);
    return Math.max(0, 2 * (m.rebirths || 0) + Math.floor(s.eff / 6) + s.extra - s.lost);
  }
  // un minuto passato con l'app aperta e visibile: dopo 60 minuti di fila ogni minuto vale doppio
  function tickMinute() {
    if (document.visibilityState !== "visible") return;
    const s = load(), now = Date.now();
    s.sess = now - s.last < 3 * 60000 ? s.sess + 1 : 1; s.last = now;
    s.min++; s.eff += s.sess > 60 ? 2 : 1; s.best = Math.max(s.best, s.sess);
    save(s);
  }
  // livello della Torre = prestigio del gioco (1 + rinascite, massimo 20): piu' livello = Torre piu' complessa e piu' robusta
  function level(m = meta()) { if (window.__torreDemo && window.__torreDemo.level) return window.__torreDemo.level; return Math.max(1, Math.min(20, 1 + (m.rebirths || 0))); }
  const attackReady = (s = load()) => s.eff - s.lastDef >= ATTACK_EVERY;
  const attackIn = (s = load()) => Math.max(0, ATTACK_EVERY - (s.eff - s.lastDef));

  // accesso anonimo condiviso col gioco (stessa identita' della classifica)
  async function fbAuth() {
    let a = lsGet(AUTH_KEY, null);
    if (a && a.exp > Date.now() + 60000) return a;
    try {
      if (a && a.refresh) {
        const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(a.refresh) });
        if (r.ok) { const j = await r.json(); a = { uid: j.user_id, token: j.id_token, refresh: j.refresh_token, exp: Date.now() + (+j.expires_in) * 1000 }; lsSet(AUTH_KEY, a); return a; }
      }
      const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) });
      if (!r.ok) return null; const j = await r.json();
      a = { uid: j.localId, token: j.idToken, refresh: j.refreshToken, exp: Date.now() + (+j.expiresIn) * 1000 }; lsSet(AUTH_KEY, a); return a;
    } catch (e) { return null; }
  }
  // la Torre pubblica: nome, linee, ore di gioco, difese vinte (nessun altro dato)
  async function push(force) {
    const av = lsGet(AV_KEY, {}), s = load();
    if (BOT || window.__torreDemo || !av.name || av.pub === false || !navigator.onLine) return false;
    const v = { nome: av.name, linee: Math.min(5000, lines(s)), ore: Math.floor(s.min / 60), difese: s.wins };
    const sig = JSON.stringify(v); if (!force && (sig === s.sent || Date.now() - s.sentAt < 20 * 60000)) return false;
    const a = await fbAuth(); if (!a) return false;
    const F = {}; for (const [k, x] of Object.entries(v)) F[k] = typeof x === "number" ? { integerValue: String(x) } : { stringValue: x };
    try {
      const r = await fetch(`${FB_DOCS}:commit?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a.token },
        body: JSON.stringify({ writes: [{ update: { name: `projects/${FB.project}/databases/(default)/documents/torri/${a.uid}`, fields: F }, updateTransforms: [{ fieldPath: "agg", setToServerValue: "REQUEST_TIME" }] }] }) });
      if (r.ok) { const t = load(); t.sent = sig; t.sentAt = Date.now(); save(t); return true; }
    } catch (e) {}
    return false;
  }
  // le Torri degli altri: le piu' alte (una sola lettura da 40 righe)
  async function fetchTowers() {
    if (window.__torreDemo) return window.__torreDemo.list || [];
    const rd = d => { const f = d.fields || {}, o = { id: (d.name || "").split("/").pop() }; for (const [k, x] of Object.entries(f)) o[k] = x.integerValue !== undefined ? +x.integerValue : x.stringValue ?? x.timestampValue; return o; };
    try {
      const q = { structuredQuery: { from: [{ collectionId: "torri" }], orderBy: [{ field: { fieldPath: "linee" }, direction: "DESCENDING" }], limit: 40 } };
      const r = await fetch(`${FB_DOCS}:runQuery?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(q) });
      if (!r.ok) return null;
      return (await r.json()).filter(x => x.document).map(x => rd(x.document));
    } catch (e) { return null; }
  }
  // dopo una difesa riuscita: punti Torre subito, semi messi da parte e consegnati al gioco
  function reward(semi, punti) { const s = load(); if (semi > 0) s.wins++; s.extra += punti; s.pend += semi; s.lastDef = s.eff; save(s); give(); }
  function hit(k) { const s = load(), n = lines(s); s.lost += Math.min(k, n); save(s); } // pezzi della Torre caduti davvero
  function give() { // solo dentro il gioco: il gioco salva da solo META ogni 15 secondi
    if (!window.__am || !window.__am.META) return 0;
    const s = load(); if (!s.pend) return 0;
    window.__am.META.seeds = (window.__am.META.seeds || 0) + s.pend; const n = s.pend; s.pend = 0; save(s);
    try { localStorage.setItem(META_KEY, JSON.stringify(window.__am.META)); } catch (e) {}
    return n;
  }

  window.__torre = { load, save, lines, level, attackReady, attackIn, push, fetchTowers, reward, hit, tickMinute, ATTACK_EVERY, lsGet };

  // ---------- dentro il gioco: contatore, pulsantino, semi ----------
  if (!/\/torre\//.test(location.pathname)) {
    setInterval(() => { tickMinute(); push(false); refresh(); }, 60000);
    const css = `#tr-btn { position: absolute; left: 46px; bottom: calc(env(safe-area-inset-bottom, 0px) + 10px); z-index: 3; width: 30px; height: 30px; min-width: 0; padding: 0;
  border-radius: 50%; display: grid; place-items: center; opacity: 0.8; box-shadow: 0 1px 6px rgba(60, 30, 10, 0.25); }
#tr-btn:hover { opacity: 1; } #tr-btn svg { width: 20px; height: 20px; display: block; }
#tr-btn.ready { opacity: 1; animation: tr-pulse 1.2s ease-in-out infinite; }
@keyframes tr-pulse { 50% { box-shadow: 0 0 0 5px rgba(154, 58, 32, 0.35); } }`;
    const EN = document.documentElement.lang === "en";
    function refresh() { const b = document.getElementById("tr-btn"); if (!b) return; const r = attackReady();
      b.classList.toggle("ready", r); b.title = r ? (EN ? "Meteors are coming! Defend your Tower" : "Arrivano meteoriti! Difendi la tua Torre") : (EN ? "Your Tower" : "La tua Torre"); }
    function init() {
      const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
      const host = (document.getElementById("mp-btn") || {}).parentElement || document.body;
      const b = document.createElement("button"); b.id = "tr-btn";
      b.innerHTML = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M4 18h12M5 18l1-4h8l1 4M6.5 14l1-4h5l1 4M8 10l.7-3.5h2.6L12 10M10 6.5V1.5M8.3 3h3.4"/></svg>`;
      b.onclick = () => { try { window.__am && window.__am.Snd && window.__am.Snd.click && window.__am.Snd.click(); } catch (e) {} location.href = "torre/" + (attackReady() ? "?difesa" : ""); };
      host.appendChild(b); refresh();
      const n = give(); if (n) { const t = document.createElement("div");
        t.textContent = (EN ? "From your Tower: +" : "Dalla tua Torre: +") + n + (EN ? " seeds" : " semi");
        t.style.cssText = "position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:40;background:#efe0bd;color:#9a3a20;border:1px solid #9a3a20;padding:10px 16px;border-radius:8px;font:600 1.1rem Georgia,serif;box-shadow:0 2px 12px rgba(60,30,10,.3)";
        document.body.appendChild(t); setTimeout(() => t.remove(), 4000); }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(init, 300)); else setTimeout(init, 300);
  }
})();
