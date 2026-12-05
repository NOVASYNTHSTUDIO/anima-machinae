// SALVATAGGIO E RECUPERO (pubblicato sul sito il 3/12/2026 col via dell'utente)
// 1) Codice di recupero: tutta la partita in un codice (o file .txt) da copiare su un altro dispositivo.
// 2) Accesso con Google: l'identita' anonima della classifica viene COLLEGATA all'account Google (stesso giocatore,
//    stessa riga in classifica) e la partita si salva online in Firestore, raccolta "salvataggi/{uid}".
// Regole: mai perdere dati. Prima di sostituire una partita, quella vecchia resta come copia di riserva
// (in questo dispositivo: anima_machinae_riserva_v1; online: campo "precedente"). Se locale e online sono diversi
// si chiede al giocatore quale tenere. Una sola scheda: scrive solo la scheda che gioca. Il bot di prova non fa nulla.
(() => {
  "use strict";
  const BOT = !!navigator.webdriver && !location.search.includes("umano");
  const EN = document.documentElement.lang === "en", T = (it, en) => EN ? en : it;
  // App iPhone/iPad (Apple): niente "Accedi con Google" (Apple chiederebbe Accedi con Apple e cancellazione account). Resta il codice di recupero.
  const APPLE_APP = !!(window.__animaAppleIAP || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.appleIAP));
  const FB = { key: "AIzaSyBJxb0dIqbhUFnwWqPDifO0cXq65O5Fnkw", project: "anima-machinae" };
  const DOCS = `https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents`;
  const AUTH_KEY = "anima_machinae_auth_v1", CLOUD_KEY = "anima_machinae_cloud_v1", BACKUP_KEY = "anima_machinae_riserva_v1",
    DEV_KEY = "anima_machinae_disp_v1", TAB_KEY = "anima_machinae_scheda_attiva";
  // cosa viaggia nel salvataggio (niente lingua, niente cache della classifica, niente credenziali)
  const KEYS = { partita: "anima_machinae_partita_v1", meta: "anima_machinae_meta_v1", avatar: "anima_machinae_avatar_v1",
    ui: "anima_machinae_ui_v1", torre: "anima_machinae_torre_v1" };
  const am = () => window.__am;
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const DEV = (() => { let d = lsGet(DEV_KEY, ""); if (!d) { d = Math.random().toString(36).slice(2, 10); lsSet(DEV_KEY, d); } return d; })();
  let CL = lsGet(CLOUD_KEY, { on: false }); const saveCL = () => lsSet(CLOUD_KEY, CL);

  // ---------- pacchetto della partita ----------
  function bundle() {
    const a = am(); try { if (a) a.saveGame(false); } catch (e) {}
    const keys = {}; for (const [n, k] of Object.entries(KEYS)) { try { const v = localStorage.getItem(k); if (v != null) keys[n] = v; } catch (e) {} }
    return { v: 1, at: Date.now(), keys };
  }
  const hasProgress = b => { const s = summary(b); return !!s && (s.step > 0 || s.reb > 0 || s.merit > 0); };
  function summary(b) {
    if (!b || !b.keys) return null; let p = null, m = null, av = null;
    try { p = JSON.parse(b.keys.partita || "null"); m = JSON.parse(b.keys.meta || "null"); av = JSON.parse(b.keys.avatar || "null"); } catch (e) {}
    return { step: p && p.S ? Math.min(100, p.S.step || 0) : 0, reb: m ? m.rebirths || 0 : 0, merit: m ? Math.floor(m.bestMerit || 0) : 0,
      name: av && av.name || "", at: (p && p.at) || b.at || 0 };
  }
  const when = t => t ? new Date(t).toLocaleString(EN ? "en-GB" : "it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
  const sumHtml = s => s ? `${s.name ? "<b>" + esc(s.name) + "</b><br>" : ""}${T("Obiettivo", "Goal")} ${s.step} · ${T("Rinascite", "Rebirths")} ${s.reb}<br>${T("Merito", "Merit")} ${s.merit.toLocaleString()}<br><small>${T("salvata il", "saved on")} ${when(s.at)}</small>` : T("vuota", "empty");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // compressione (se il browser la conosce) + base64 sicuro per URL
  const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function pack(obj) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === "function") {
      try { const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); return "VIBRANIAM-1:" + b64(z); } catch (e) {}
    }
    return "VIBRANIAM-0:" + b64(raw);
  }
  async function unpack(text) {
    const m = /VIBRANIAM-([01]):([A-Za-z0-9_-]+)/.exec(String(text || "").replace(/\s+/g, "")); if (!m) throw new Error("code");
    let u = unb64(m[2]);
    if (m[1] === "1") u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    const o = JSON.parse(new TextDecoder().decode(u)); if (!o || o.v !== 1 || !o.keys || !o.keys.meta) throw new Error("code"); return o;
  }

  // ---------- sostituisce la partita di questo dispositivo (la vecchia resta come riserva) ----------
  function applyBundle(b, keepBackup = true) {
    if (keepBackup) { const cur = bundle(); if (hasProgress(cur)) lsSet(BACKUP_KEY, cur); }
    try { localStorage.setItem(TAB_KEY, "ripristino-" + Date.now()); } catch (e) {} // questa scheda smette di salvare
    for (const [n, k] of Object.entries(KEYS)) { try { if (b.keys[n] != null) localStorage.setItem(k, b.keys[n]); else localStorage.removeItem(k); } catch (e) {} }
    setTimeout(() => location.reload(), 150);
  }

  // ---------- Firebase: identita' e archivio ----------
  async function fbAuth() {
    let a = lsGet(AUTH_KEY, null);
    if (a && a.exp > Date.now() + 60000) return a;
    try {
      if (a && a.refresh) {
        const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(a.refresh) });
        if (r.ok) { const j = await r.json(); a = { ...a, uid: j.user_id, token: j.id_token, refresh: j.refresh_token, exp: Date.now() + (+j.expires_in) * 1000 }; lsSet(AUTH_KEY, a); return a; }
        if (r.status !== 400) return null;
      }
      const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) });
      if (!r.ok) return null; const j = await r.json();
      a = { uid: j.localId, token: j.idToken, refresh: j.refreshToken, exp: Date.now() + (+j.expiresIn) * 1000 }; lsSet(AUTH_KEY, a); return a;
    } catch (e) { return null; }
  }
  async function cloudGet(a) {
    const r = await fetch(`${DOCS}/salvataggi/${a.uid}?key=${FB.key}`, { headers: { Authorization: "Bearer " + a.token } });
    if (r.status === 404) return { none: true };
    if (!r.ok) throw new Error("get " + r.status);
    const j = await r.json(), f = j.fields || {};
    let b = null; try { b = await unpack(f.dati && f.dati.stringValue); } catch (e) {}
    return { b, ut: j.updateTime, dev: f.disp ? f.disp.stringValue : "", prev: f.dati ? f.dati.stringValue : "" };
  }
  // scrive online; ut = ultima versione che conosciamo (se nel frattempo un altro dispositivo ha scritto, fallisce)
  async function cloudPut(a, b, ut, prevCode, keepalive) {
    const code = await pack(b); if (code.length > 450000) return { big: true };
    const s = summary(b) || {}, F = { dati: { stringValue: code }, disp: { stringValue: DEV }, at: { integerValue: String(b.at) },
      obiettivo: { integerValue: String(s.step || 0) }, rinascite: { integerValue: String(s.reb || 0) }, merito: { integerValue: String(s.merit || 0) } };
    if (prevCode && prevCode.length <= 450000) F.precedente = { stringValue: prevCode };
    const w = { update: { name: `projects/${FB.project}/databases/(default)/documents/salvataggi/${a.uid}`, fields: F },
      updateTransforms: [{ fieldPath: "agg", setToServerValue: "REQUEST_TIME" }] };
    if (!prevCode) w.currentDocument = ut ? { updateTime: ut } : { exists: false };
    w.updateMask = { fieldPaths: Object.keys(F) }; // il campo "precedente" (copia di riserva online) non si cancella mai
    const r = await fetch(`${DOCS}:commit?key=${FB.key}`, { method: "POST", keepalive: !!keepalive && code.length < 60000,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + a.token }, body: JSON.stringify({ writes: [w] }) });
    if (r.ok) { const j = await r.json(); return { ok: true, ut: j.writeResults && j.writeResults[0] && j.writeResults[0].updateTime || j.commitTime, code }; }
    if (r.status === 409 || r.status === 400 || r.status === 412) return { conflict: true };
    return { err: r.status };
  }

  // ---------- Accesso con Google (Google Identity Services + collegamento Firebase via REST) ----------
  let gisP = null, CLIENT = "";
  function loadGis() {
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
    return gisP ||= new Promise((ok, ko) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = ok; s.onerror = () => { gisP = null; ko(new Error("gis")); }; document.head.appendChild(s); });
  }
  async function clientId() {
    if (CLIENT) return CLIENT;
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerId: "google.com", continueUri: "http://localhost" }) });
    if (!r.ok) throw new Error("noprov"); const j = await r.json();
    return CLIENT = new URL(j.authUri).searchParams.get("client_id") || "";
  }
  async function idp(cred, linkToken) {
    const body = { postBody: "id_token=" + encodeURIComponent(cred) + "&providerId=google.com", requestUri: "http://localhost", returnSecureToken: true, returnIdpCredential: true };
    if (linkToken) body.idToken = linkToken;
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    const msg = (j.error && j.error.message) || j.errorMessage || "";
    if (!r.ok || msg) return { err: msg || "ERR" };
    return { a: { uid: j.localId, token: j.idToken, refresh: j.refreshToken, exp: Date.now() + (+j.expiresIn) * 1000, google: true }, email: j.email || "" };
  }
  async function onGoogle(cred) {
    status(T("Collegamento in corso…", "Connecting…"));
    const old = await fbAuth();
    let res = old ? await idp(cred, old.token) : { err: "noauth" }, switched = false;
    if (res.err) { // questo account Google e' gia' di un altro giocatore (altro dispositivo): entro come lui
      res = await idp(cred, null); switched = !res.err && old && res.a.uid !== old.uid;
    }
    if (res.err) { status(T("Accesso non riuscito. Riprova più tardi o usa il codice di recupero.", "Sign-in failed. Try later or use the recovery code.") + " (" + esc(res.err).slice(0, 60) + ")"); return; }
    let cloud; try { cloud = await cloudGet(res.a); } catch (e) { status(T("Accesso fatto, ma non riesco a leggere il salvataggio online. Riprova.", "Signed in, but I can't read the online save. Try again.")); return; }
    if (switched && old) { try { await fetch(`${DOCS}/giocatori/${old.uid}?key=${FB.key}`, { method: "DELETE", headers: { Authorization: "Bearer " + old.token } }); } catch (e) {} }
    lsSet(AUTH_KEY, res.a); CL = { on: true, email: res.email, ut: cloud.none ? "" : cloud.ut, last: "" }; saveCL();
    await reconcile(res.a, cloud, true);
  }

  // locale contro online: se diversi chiede quale tenere; l'altro resta come copia di riserva
  async function reconcile(a, cloud, fromLogin) {
    const local = bundle();
    if (cloud.none || !cloud.b) { const r = await cloudPut(a, local, CL.ut || "", null); if (r.ok) { CL.ut = r.ut; CL.last = r.code; CL.at = Date.now(); saveCL(); } render(); return; }
    CL.ut = cloud.ut; saveCL();
    const ls = summary(local), cs = summary(cloud.b);
    const same = ls && cs && ls.step === cs.step && ls.reb === cs.reb && ls.merit === cs.merit;
    if (!hasProgress(local)) { if (hasProgress(cloud.b)) { applyBundle(cloud.b, false); return; } render(); return; }
    if (same) { const r = await cloudPut(a, local, CL.ut, null); if (r.ok) { CL.ut = r.ut; CL.last = r.code; CL.at = Date.now(); saveCL(); } render(); return; }
    if (!fromLogin && cloud.dev === DEV) { const r = await cloudPut(a, local, CL.ut, null); if (r.ok) { CL.ut = r.ut; CL.last = r.code; CL.at = Date.now(); saveCL(); } render(); return; }
    choose(ls, cs, async keepLocal => {
      if (keepLocal) { const r = await cloudPut(a, local, CL.ut, cloud.prev); if (r.ok) { CL.ut = r.ut; CL.last = r.code; CL.at = Date.now(); saveCL(); flashMsg(T("Tenuta la partita di questo dispositivo. Quella online resta come copia di riserva.", "Kept this device's game. The online one is kept as a backup.")); } render(); }
      else { CL.ut = cloud.ut; saveCL(); applyBundle(cloud.b, true); }
    });
  }

  // salvataggio online automatico (ogni 3 minuti se e' cambiato, e quando l'app va in secondo piano)
  let busy = false;
  async function autoSync(keepalive) {
    if (BOT || !CL.on || busy || !navigator.onLine) return;
    try { const a0 = am(); if (!a0 || a0.saveGame(false) === false) return; } catch (e) { return; } // solo la scheda che gioca
    busy = true;
    try {
      const a = await fbAuth(); if (!a) return;
      const b = bundle(), code = await pack({ ...b, at: 0 });
      if (code === CL.lastSig) return;
      const r = await cloudPut(a, b, CL.ut, null, keepalive);
      if (r.ok) { CL.ut = r.ut; CL.lastSig = code; CL.at = Date.now(); saveCL(); render(); }
      else if (r.conflict && !keepalive) { const c = await cloudGet(a); await reconcile(a, c, false); }
    } catch (e) {} finally { busy = false; }
  }

  // ---------- finestra ----------
  const st = document.createElement("style");
  st.textContent = `
#sv-dlg, #sv-ask { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; background: rgba(60,30,10,.35); }
#sv-dlg .pp, #sv-ask .pp { width: min(440px, calc(100vw - 32px)); max-height: calc(100vh - 40px); overflow: auto; box-sizing: border-box; padding: 18px 18px 14px;
  font-family: var(--display); color: var(--sanguine); background: radial-gradient(ellipse at 50% 40%, #f6ead0 0%, #ecd9b0 70%, #dcc293 100%);
  border: 1px solid #b58a5a; border-radius: 6px; box-shadow: 0 10px 30px rgba(60,30,10,.4); font-size: 1.08rem; line-height: 1.4; }
#sv-dlg h2, #sv-ask h2 { margin: 0 0 8px; font-size: 1.5rem; } #sv-dlg h3 { margin: 14px 0 6px; font-size: 1.15rem; border-top: 1px dashed rgba(138,75,34,.4); padding-top: 10px; }
#sv-dlg p, #sv-ask p { margin: 0 0 8px; } #sv-dlg .row { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0; }
#sv-dlg button, #sv-ask button { min-height: 44px; font-size: 1.05rem; padding: 6px 14px; cursor: pointer; }
#sv-dlg textarea { width: 100%; box-sizing: border-box; min-height: 70px; font: 12px/1.3 monospace; }
#sv-dlg .st { font-size: .98rem; font-style: italic; min-height: 1.4em; } #sv-gbtn { min-height: 44px; }
#sv-ask .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 10px 0; }
#sv-ask .two button { display: block; text-align: left; font-size: 1rem; line-height: 1.35; padding: 10px; background: #f8efd9; color: var(--sanguine); border: 2px solid var(--sanguine); border-radius: 8px; }
#sv-ask .two button b.t { display: block; font-size: 1.1rem; margin-bottom: 4px; }
#sv-toast { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 41; background: #4a2a12; color: #f6ead0; padding: 10px 16px; border-radius: 8px; font: 1rem Georgia, serif; max-width: calc(100vw - 40px); }`;
  document.head.appendChild(st);
  function flashMsg(t) { const o = document.getElementById("sv-toast"); if (o) o.remove(); const d = document.createElement("div"); d.id = "sv-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 5000); }
  const status = t => { const e = document.getElementById("sv-st"); if (e) e.innerHTML = t; };

  function choose(ls, cs, then) {
    const old = document.getElementById("sv-ask"); if (old) old.remove();
    const d = document.createElement("div"); d.id = "sv-ask"; d.setAttribute("role", "dialog");
    d.innerHTML = `<div class="pp"><h2>${T("Quale partita tieni?", "Which game do you keep?")}</h2>
      <p>${T("Questa partita e quella salvata online sono diverse.", "This game and the online save are different.")}</p>
      <div class="two"><button id="sv-a-loc"><b class="t">📱 ${T("Questo dispositivo", "This device")}</b>${sumHtml(ls)}</button>
      <button id="sv-a-cl"><b class="t">☁ ${T("Online", "Online")}</b>${sumHtml(cs)}</button></div>
      <p><small>${T("L'altra non si perde: resta come copia di riserva.", "The other one is not lost: it is kept as a backup.")}</small></p></div>`;
    document.body.appendChild(d);
    d.querySelector("#sv-a-loc").onclick = () => { d.remove(); then(true); };
    d.querySelector("#sv-a-cl").onclick = () => { d.remove(); then(false); };
  }

  function render() {
    const d = document.getElementById("sv-dlg"); if (!d) return;
    const g = d.querySelector("#sv-g");
    if (APPLE_APP && !CL.on) g.innerHTML = "";
    else if (CL.on) g.innerHTML = `<p>✅ ${T("Collegato con Google", "Connected with Google")}${CL.email ? ": <b>" + esc(CL.email) + "</b>" : ""}</p>
      <p><small>${T("La partita si salva online da sola. Ultimo salvataggio online:", "Your game saves online by itself. Last online save:")} ${when(CL.at)}</small></p>
      <div class="row"><button id="sv-now">☁ ${T("Salva online ora", "Save online now")}</button></div>`;
    else g.innerHTML = `<p>${T("Accedi con Google: ritrovi la partita su qualunque dispositivo.", "Sign in with Google: get your game back on any device.")}</p><div id="sv-gbtn"></div>`;
    const now = d.querySelector("#sv-now"); if (now) now.onclick = async () => { CL.lastSig = ""; status(T("Salvo…", "Saving…")); await autoSync(false); status(CL.at && Date.now() - CL.at < 10000 ? T("Salvata online.", "Saved online.") : T("Non riesco a salvare online adesso.", "Can't save online right now.")); };
    if (!CL.on && !APPLE_APP) {
      const box = d.querySelector("#sv-gbtn");
      Promise.all([loadGis(), clientId()]).then(([, cid]) => {
        if (!cid) throw new Error("noprov");
        google.accounts.id.initialize({ client_id: cid, callback: r => onGoogle(r.credential), use_fedcm_for_button: true, use_fedcm_for_prompt: true, itp_support: true });
        google.accounts.id.renderButton(box, { theme: "outline", size: "large", text: "signin_with", shape: "pill", locale: EN ? "en" : "it" });
      }).catch(() => { box.innerHTML = `<p><small>${T("Accesso con Google non disponibile qui. Usa il codice di recupero qui sotto.", "Google sign-in is not available here. Use the recovery code below.")}</small></p>`; });
    }
    const bk = lsGet(BACKUP_KEY, null), rb = d.querySelector("#sv-bk");
    rb.hidden = !bk; if (bk) rb.innerHTML = `<h3>${T("Copia di riserva", "Backup copy")}</h3><p><small>${sumHtml(summary(bk))}</small></p><div class="row"><button id="sv-bk-go">↩ ${T("Torna a questa copia", "Go back to this copy")}</button></div>`;
    const bg = d.querySelector("#sv-bk-go"); if (bg) bg.onclick = () => { if (confirmBox(T("Torno alla copia di riserva? La partita di adesso diventa la nuova riserva.", "Go back to the backup? The current game becomes the new backup."))) applyBundle(bk, true); };
  }
  const confirmBox = t => { const d = document.getElementById("sv-st"); if (d && d.dataset.ask === t) { delete d.dataset.ask; return true; } if (d) { d.dataset.ask = t; d.innerHTML = "⚠ " + t + " " + T("Tocca di nuovo per confermare.", "Tap again to confirm."); } return false; };

  function open() {
    if (document.getElementById("sv-dlg")) return;
    const d = document.createElement("div"); d.id = "sv-dlg"; d.setAttribute("role", "dialog");
    d.innerHTML = `<div class="pp"><h2>☁ ${T("Salvataggio e recupero", "Save and recovery")}</h2>
      <div id="sv-g"></div>
      <h3>🔑 ${T("Codice di recupero", "Recovery code")}</h3>
      <p><small>${T("Copia il codice (o scarica il file) e conservalo. Su un altro dispositivo: “Inserisci codice”.", "Copy the code (or download the file) and keep it. On another device: “Enter code”.")}</small></p>
      <div class="row"><button id="sv-copy">📋 ${T("Copia codice", "Copy code")}</button><button id="sv-file">💾 ${T("Scarica file", "Download file")}</button><button id="sv-in">📥 ${T("Inserisci codice", "Enter code")}</button></div>
      <div id="sv-inbox" hidden><textarea id="sv-code" placeholder="VIBRANIAM-1:…" spellcheck="false"></textarea>
        <div class="row"><button id="sv-pick">📂 ${T("Scegli file", "Choose file")}</button><button id="sv-go">✔ ${T("Ripristina", "Restore")}</button></div>
        <input type="file" id="sv-f" accept=".txt,text/plain" hidden></div>
      <div id="sv-bk" hidden></div>
      <p class="st" id="sv-st"></p>
      <div class="row"><button id="sv-x">${T("Chiudi", "Close")}</button></div></div>`;
    document.body.appendChild(d);
    const $ = id => d.querySelector("#" + id);
    $("sv-x").onclick = () => d.remove(); d.onclick = e => { if (e.target === d) d.remove(); };
    $("sv-copy").onclick = async () => { const c = await pack(bundle());
      try { await navigator.clipboard.writeText(c); status(T("Codice copiato. Incollalo in un posto sicuro (note, email a te stesso).", "Code copied. Paste it somewhere safe (notes, an email to yourself).")); }
      catch (e) { $("sv-inbox").hidden = false; $("sv-code").value = c; $("sv-code").select(); status(T("Copia il codice qui sopra.", "Copy the code above.")); } };
    $("sv-file").onclick = async () => { const c = await pack(bundle()), dt = new Date().toISOString().slice(0, 10);
      const txt = T("VIBRANIAM ANIMA MACHINAE - codice di recupero della partita del ", "VIBRANIAM ANIMA MACHINAE - game recovery code of ") + dt + "\n" +
        T("Nel gioco: Comandi > Salvataggio e recupero > Inserisci codice > Scegli file.", "In the game: Commands > Save and recovery > Enter code > Choose file.") + "\n\n" + c + "\n";
      const u = URL.createObjectURL(new Blob([txt], { type: "text/plain" })), l = document.createElement("a"); l.href = u; l.download = "vibraniam_salvataggio_" + dt + ".txt";
      document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); status(T("File scaricato.", "File downloaded.")); };
    $("sv-in").onclick = () => { $("sv-inbox").hidden = false; $("sv-code").value = ""; $("sv-code").focus(); };
    $("sv-pick").onclick = () => $("sv-f").click();
    $("sv-f").onchange = async () => { const f = $("sv-f").files[0]; if (f) $("sv-code").value = await f.text(); };
    $("sv-go").onclick = async () => {
      let b; try { b = await unpack($("sv-code").value); } catch (e) { status(T("Codice non valido. Controlla di averlo copiato tutto.", "Invalid code. Check you copied all of it.")); return; }
      const s = summary(b);
      if (confirmBox(T("Carico questa partita? ", "Load this game? ") + `(${T("Obiettivo", "Goal")} ${s.step}, ${T("Rinascite", "Rebirths")} ${s.reb}). ` + T("Quella di adesso resta come copia di riserva.", "The current one is kept as a backup."))) { CL.lastSig = ""; saveCL(); applyBundle(b, true); }
    };
    render();
  }

  // pulsante nei Comandi
  function addButton() {
    const ref = document.getElementById("b-save"); if (!ref || document.getElementById("b-cloud")) return;
    const b = document.createElement("button"); b.id = "b-cloud"; b.textContent = "☁ " + T("Salvataggio e recupero", "Save and recovery"); b.onclick = open;
    ref.after(b);
  }
  addButton();
  if (BOT) { window.__salva = { pack, unpack, bundle, summary }; return; }

  // all'avvio: se collegato, controlla se un altro dispositivo ha salvato qualcosa di nuovo
  function waitIntro() {
    const i = document.getElementById("intro");
    if (!i || i.hidden) { setTimeout(startCheck, 2500); return; }
    setTimeout(waitIntro, 600);
  }
  async function startCheck() {
    if (CL.on && navigator.onLine) { try { const a = await fbAuth(); if (a) { const c = await cloudGet(a); if (c.none || c.ut !== CL.ut) await reconcile(a, c, false); } } catch (e) {} }
    setInterval(() => autoSync(false), 180000);
  }
  waitIntro();
  document.addEventListener("visibilitychange", () => { if (document.hidden) autoSync(true); });
  window.__salva = { open, pack, unpack, bundle, summary };
})();
