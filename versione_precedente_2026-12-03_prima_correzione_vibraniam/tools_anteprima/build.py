# ANTEPRIMA del gioco completo (2/12/2026): parte dalla prova (avatar, classifica, mappa, X per uscire, Torre)
# e aggiunge gli eventi settimanali (minigiochi), la Torre al posto di "Sfide · SOON" e le note legali.
# Scrive SOLO in anteprima/ : il gioco principale e la prova non vengono toccati.
# Uso (dalla cartella del repo): python3 tools_anteprima/build.py
import os, re, shutil, subprocess

def rep(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)

src = open('prova/index.html', encoding='utf-8').read()
os.makedirs('anteprima', exist_ok=True)

# ---- note legali (dalla prova legale, ramo claude/project-thread-jcx2yg) ----
src = rep(src, '@keyframes inFade { to { opacity: 1; } }', '@keyframes inFade { to { opacity: 1; } }\n#in-legal { margin: 0; font-size: 0.9rem; opacity: 0.85; } #in-legal a { color: #8a2d16; }')
src = rep(src, '        <button id="b-avatar">👤 Nome avatar</button>\n', '        <button id="b-avatar">👤 Nome avatar</button>\n        <button id="b-legal">📜 Termini e privacy</button>\n')
src = rep(src, '<button id="in-go" class="pill">▶ Tocca per iniziare</button></div></div>', '<button id="in-go" class="pill">▶ Tocca per iniziare</button><p id="in-legal"></p></div></div>')
src = rep(src, ' ["🌐 English", "🌐 Italiano"],', ' ["🌐 English", "🌐 Italiano"], ["📜 Termini e privacy", "📜 Terms & privacy"], ["🗼 Torre di Vibranium", "🗼 Vibranium Tower"],')
src = rep(src, '$("b-avatar").onclick = () => askAvatar(() => renderRank());\n', '''$("b-avatar").onclick = () => askAvatar(() => renderRank());
// note legali: Termini, Privacy, Premium, Regole classifica (pagine in legal/, si aprono a parte senza chiudere il gioco)
const LEGAL = f => "legal/" + f + (LANG === "it" ? "#it" : "");
$("in-legal").innerHTML = LANG === "it"
  ? `Continuando accetti le <a href="${LEGAL("terms.html")}" target="_blank" rel="noopener">Condizioni d'uso</a> e l'<a href="${LEGAL("privacy.html")}" target="_blank" rel="noopener">Informativa privacy</a>.`
  : `By continuing you accept the <a href="${LEGAL("terms.html")}" target="_blank" rel="noopener">Terms of Use</a> and the <a href="${LEGAL("privacy.html")}" target="_blank" rel="noopener">Privacy Policy</a>.`;
$("b-legal").onclick = () => window.open(LEGAL("index.html"), "_blank", "noopener");
''')

# ---- Torre al posto di "Sfide · SOON" ----
TORRE = '$("b-sfide").textContent = "🗼 Torre di Vibranium"; $("b-sfide").classList.add("live");'
src = rep(src, '<button id="b-sfide">⚔ Sfide · SOON</button>', '<button id="b-sfide">🗼 Torre di Vibranium</button>')
src = rep(src, '  $("b-sfide").textContent = sf ? "⚔ Sfide · SFIDA ATTIVA" : "⚔ Sfide · SOON"; $("b-sfide").classList.toggle("live", !!sf);\n', '  ' + TORRE + '\n')
src = rep(src, '$("b-sfide").onclick = () => showEvents("sfida");', '$("b-sfide").onclick = () => { try { Snd.click(); } catch (e) {} location.href = "torre/" + (window.__torre && window.__torre.attackReady() ? "?difesa" : ""); };')

# ---- eventi settimanali (dal ramo claude/project-thread-z9kjqa, tools_eventi) ----
build = subprocess.run(['git', 'show', 'origin/claude/project-thread-z9kjqa:tools_eventi/build.py'], capture_output=True, text=True, check=True).stdout
css = re.search(r"css='''(.*?)'''", build, re.S).group(1)
html = re.search(r"html='''(.*?)'''", build, re.S).group(1)
js = open('tools_anteprima/eventi.js', encoding='utf-8').read()
# anteprima = come sara' per i giocatori: un evento a settimana. Con ?tutti si possono provare tutti e 6.
# countdown: quanto manca alla fine dell'evento della settimana (sul pulsante e nella finestra degli eventi)
js = rep(js, 'const evEnds = () => EV_EPOCH + (evWeek() + 1) * EV_WEEK;', '''const evEnds = () => EV_EPOCH + (evWeek() + 1) * EV_WEEK;
const evLeft = (sec) => { let t = Math.max(0, Math.floor((evEnds() - Date.now()) / 1000)); const d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  const g = LANG === "en" ? "d" : "g"; return (d ? d + g + " " : "") + (d || h ? h + "h " : "") + m + "m" + (sec ? " " + String(s).padStart(2, "0") + "s" : ""); };
setInterval(() => { const c = document.getElementById("ev-cd"); if (c && !$("evdlg").hidden) c.textContent = evLeft(true); }, 1000);
setInterval(() => { try { renderEvents(); } catch (e) {} }, 30000);''')
js = rep(js, '  $("ev-h").textContent = EVT("🎉 Eventi della settimana", "🎉 Weekly events");', '''  $("ev-h").textContent = EVT("🎉 Eventi della settimana", "🎉 Weekly events");
  const nxt = EV_LIST[(wk + 1) % EV_LIST.length][L];''')
js = rep(js, '+ `<p><small>${EVT("Bonus degli eventi"', '+ `<p><b>⏳ ${evCurrent()[L]}: ${EVT("finisce tra", "ends in")} <span id="ev-cd">${evLeft(true)}</span></b><br><small>${EVT("Poi arriva", "Next up")}: ${nxt}</small></p>`\n    + `<p><small>${EVT("Bonus degli eventi"')
js = rep(js, '" · " + cur[EL() ? "en" : "it"];', '" · " + cur[EL() ? "en" : "it"] + " · ⏳ " + evLeft();')
js = rep(js, 'const EV_PROVA = true;', 'const EV_PROVA = /[?&]tutti/.test(location.search);')
js = rep(js, 'EVT("prova privata: tutti giocabili", "private test: all playable")', 'EVT("anteprima: tutti giocabili", "preview: all playable")')
js = rep(js, '  const sf = evNow("sfida").length; $("b-sfide").textContent = sf ? "⚔ Sfide · SFIDA ATTIVA" : "⚔ Sfide · SOON"; $("b-sfide").classList.toggle("live", !!sf); };', '  ' + TORRE + ' };')
src = rep(src, '</style>', css + '</style>')
src = rep(src, '<script src="torre/core.js" defer></script>', '<script src="torre/core.js" defer></script>\n<script src="assistenza.js" defer></script>')
src = rep(src, '<div id="reborn" hidden', html + '<div id="reborn" hidden')
src = rep(src, '// ---------------- AVVIO: un foglio quasi vuoto', '{\n' + js + '\n}\n// ---------------- AVVIO: un foglio quasi vuoto')
src = rep(src, 'ventoMult = () => Math.pow(1.25, META.gifts.vento);', 'ventoMult = () => Math.pow(1.25, META.gifts.vento) * (1 + ((META.ev && META.ev.bonus && META.ev.bonus.energia) || 0));')
src = rep(src, 'S.psiTarget = total * (inCyc.length ? 0.9 + 0.25 * work / inCyc.length : 1);', 'S.psiTarget = total * (inCyc.length ? 0.9 + 0.25 * work / inCyc.length : 1) * (1 + ((META.ev && META.ev.bonus && META.ev.bonus.spirito) || 0));')
src = rep(src, 'Math.floor(Math.sqrt(meritNow()) / 5) * (S.step', 'Math.floor(Math.sqrt(meritNow()) / 5 * (1 + ((META.ev && META.ev.bonus && META.ev.bonus.semi) || 0))) * (S.step')

# ---- CONTROLLO DEI PUNTEGGI (2/12, via dell'utente): le nuove regole del server rifiutano salti troppo grandi.
# Se il server rifiuta, il gioco manda il massimo permesso e il resto arriva poco a poco (i giocatori veri non perdono niente).
OLD_PUSH = """  const F = {}; for (const [k, x] of Object.entries(v)) F[k] = typeof x === "number" ? { integerValue: String(Math.round(x)) } : { stringValue: x };
  try {
    const r = await fetch(`${FB_DOCS}:commit?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a.token },
      body: JSON.stringify({ writes: [{ update: { name: `projects/${FB.project}/databases/(default)/documents/giocatori/${a.uid}`, fields: F }, updateTransforms: [{ fieldPath: "agg", setToServerValue: "REQUEST_TIME" }] }] }) });
    if (r.ok) { lastSent = sig; lastPush = Date.now(); }
  } catch (e) {}"""
NEW_PUSH = """  const send = vv => { const F = {}; for (const [k, x] of Object.entries(vv)) F[k] = typeof x === "number" ? { integerValue: String(Math.floor(x)) } : { stringValue: x };
    return fetch(`${FB_DOCS}:commit?key=${FB.key}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a.token },
      body: JSON.stringify({ writes: [{ update: { name: `projects/${FB.project}/databases/(default)/documents/giocatori/${a.uid}`, fields: F }, updateTransforms: [{ fieldPath: "agg", setToServerValue: "REQUEST_TIME" }] }] }) }); };
  try {
    const r = await send(v);
    if (r.ok) { lastSent = sig; lastPush = Date.now(); }
    else if (r.status === 403) { // salto troppo grande per il server: mando il massimo permesso (con margine), il resto al prossimo invio
      let o = null; try { const g = await fetch(doc + `?key=${FB.key}`, { headers: { Authorization: "Bearer " + a.token } }); if (g.ok) o = (await g.json()).fields; } catch (e) {}
      const n = k => o && o[k] ? +o[k].integerValue : 0, dt = o && o.agg ? Math.max(0, (Date.now() - Date.parse(o.agg.timestampValue)) / 1000 - 60) : 0;
      const lim = o ? { merito: n("merito") + SCORE_RATE.merito * dt + SCORE_JUMP.merito * 0.9, grado: n("grado") + SCORE_RATE.grado * dt + SCORE_JUMP.grado - 2, rinascite: n("rinascite") + SCORE_RATE.rinascite * dt + SCORE_JUMP.rinascite - 1 }
        : { merito: SCORE_NEW.merito, grado: SCORE_NEW.grado, rinascite: SCORE_NEW.rinascite };
      const c = { ...v }; for (const k in lim) c[k] = Math.min(v[k], Math.max(0, Math.floor(lim[k])));
      const r2 = await send(c); if (r2.ok) lastPush = Date.now(); // lastSent resta vecchio: fra 5 minuti si riprova col valore vero
    }
  } catch (e) {}"""
src = rep(src, OLD_PUSH, NEW_PUSH)
# stessi numeri delle regole del server (regole_firestore_anteprima.rules): salto massimo, velocita' al secondo, valori di partenza
src = rep(src, 'const myMerit = () =>', 'const SCORE_JUMP = { merito: 5000, grado: 20, rinascite: 5 }, SCORE_RATE = { merito: 40, grado: 0.5, rinascite: 0.1 }, SCORE_NEW = { merito: 5000, grado: 30, rinascite: 5 };\nconst myMerit = () =>')

# ---- STELLE PIU' DIFFICILI (2/12, via dell'utente): tempi per 3 stelle piu' stretti e, a ogni rinascita, -10% (fino a 10 rinascite).
# Le stelle gia' prese restano: i salvataggi vecchi sono compatibili.
src = rep(src, 'const parTime = k => (15 + 3 * k) * SLOW;', 'const parTime = k => (12 + 2.5 * k) * SLOW * Math.pow(0.9, Math.min(10, META.rebirths || 0));')
# rete instabile (PR #6 del gioco principale, mancava nella prova): non creare un nuovo giocatore anonimo
src = rep(src, '      if (r.ok) { const j = await r.json(); a = { uid: j.user_id, token: j.id_token, refresh: j.refresh_token, exp: Date.now() + (+j.expires_in) * 1000 }; lsSet(AUTH_KEY, a); return a; }\n', "      if (r.ok) { const j = await r.json(); a = { uid: j.user_id, token: j.id_token, refresh: j.refresh_token, exp: Date.now() + (+j.expires_in) * 1000 }; lsSet(AUTH_KEY, a); return a; }\n      if (r.status !== 400) return null; // rete instabile: riprova piu' tardi con lo stesso giocatore, senza crearne uno nuovo\n")
open('anteprima/index.html', 'w', encoding='utf-8').write(src)

# ---- file accanto: dalla prova, piu' le pagine legali ----
for f in ['manifest.webmanifest', 'privacy.html', 'mappa.js', 'uscita.js']:
    shutil.copy('prova/' + f, 'anteprima/' + f)
shutil.copytree('prova/icons', 'anteprima/icons', dirs_exist_ok=True)
if not os.path.exists('anteprima/torre'):  # la Torre dell'anteprima puo' essere piu' nuova di quella della prova (2/12: Torre a livelli)
    shutil.copytree('prova/torre', 'anteprima/torre')
os.makedirs('anteprima/legal', exist_ok=True)
for f in ['community.html', 'index.html', 'premium.html', 'privacy.html', 'terms.html']:
    out = subprocess.run(['git', 'show', 'origin/claude/project-thread-jcx2yg:prova/legal/' + f], capture_output=True, check=True).stdout
    open('anteprima/legal/' + f, 'wb').write(out)
sw = open('prova/sw.js', encoding='utf-8').read()
sw = re.sub(r'const VERSION = "[^"]+";', 'const VERSION = "am-anteprima-4";', sw)
open('anteprima/sw.js', 'w', encoding='utf-8').write(sw)
print('anteprima/ pronta')
