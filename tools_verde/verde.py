import sys
p=sys.argv[1]
s=open(p,encoding='utf8').read()
def rep(old,new,count=1):
    global s
    n=s.count(old)
    assert n==count, (old[:60],n)
    s=s.replace(old,new)

# 1) spesa reale per macchina
rep('''if (!free) S.pools.parti -= cost;
  const m = new Machine(type, x, y, S.face); S.machines.set(m.uid, m); Snd.place(); return m;''',
'''if (!free) S.pools.parti -= cost;
  const m = new Machine(type, x, y, S.face); m.spent = free ? 0 : cost; S.machines.set(m.uid, m); Snd.place(); return m;''')
rep('''S.pools.parti -= m.upCost(); m.level++; Snd.era();''',
'''const uc = m.upCost(); S.pools.parti -= uc; m.spent = spentOf(m) + uc; m.level++; Snd.era();''')
# 2) Smonta restituisce 3/4 dello speso
rep('''S.pools.parti += Math.floor(baseCost(m.type) * tierCost() / 2); S.machines.delete(m.uid);''',
'''const back = refundOf(m); S.pools.parti += back; S.machines.delete(m.uid);''')
rep('''$("b-fix").hidden = !uiOn("tau");''',
'''$("b-del").textContent = (LANG === "en" ? "Dismantle" : "Smonta") + " (+" + refundOf(m) + " π)";
  $("b-fix").hidden = !uiOn("tau");''')
rep('''${extractLine(m)}<br>''','''${extractLine(m)}${markLine(m)}<br>''')

# 3) funzioni (prima della gestione Smonta)
FUN = r'''// ---- Smonta: restituisce 3/4 di quanto speso davvero per la macchina (costruzione + ogni n + 1) ----
// m.spent si salva con la partita; per le macchine costruite prima si stima (prima copia + n + 1 fatti)
function spentOf(m) {
  if (typeof m.spent === "number") return m.spent;
  let t = Math.ceil(baseCost(m.type) * tierCost());
  for (let l = 1; l < (m.level || 1); l++) t += Math.ceil(baseCost(m.type) * 1.5 * Math.pow(2, l) * tierCost());
  return t;
}
const refundOf = m => Math.floor(spentOf(m) * 0.75);
// ---- VERDE: macchine che non servono piu' a nessun obiettivo da qui alla fine del foglio ----
// verde  = il suo prodotto non serve piu' a nessun obiettivo e non porta a Energia, Cibo o Munizioni: si puo' smontare
// giallo = non serve piu' agli obiettivi, ma il prodotto puo' ancora dare Parti π, Energia o Spirito (scegli tu)
// niente = serve ancora (anche piu' avanti), oppure da' Energia/Cibo/Munizioni, oppure e' un magazzino
const NEED = (() => {
  const last = {}, mark = (id, k, seen = new Set()) => { if (!id || seen.has(id)) return; seen.add(id); last[id] = Math.max(last[id] ?? -1, k);
    const r = materials[id] && materials[id].recipe; if (r) for (const i in r.inputs) if (materials[i]) mark(i, k, seen); };
  PROG.steps.forEach((st, k) => { for (const gl of [st.goal, ...(st.goal.also || [])]) {
    if (gl.material) mark(gl.material, k); for (const f of ["on", "from_on", "recipe", "from_recipe", "to_recipe"]) if (gl[f]) mark(gl[f], k); } });
  // catene che servono sempre: Energia (generatore, combustibili), Cibo, Munizioni
  const feeds = (targets) => { const out = new Set(); const go = id => { if (out.has(id) || !materials[id]) return; out.add(id); const r = materials[id].recipe; if (r) for (const i in r.inputs) go(i); }; targets.forEach(go); return out; };
  const poolMats = k => MAT.materials.filter(m => m.pool && m.pool[k]).map(m => m.id);
  const always = feeds(["generatore", ...Object.keys(FUELS), ...poolMats("cibo"), "proiettile"]);
  const maybe = feeds([...poolMats("parti"), ...poolMats("automi"), ...poolMats("energia"), ...poolMats("munizioni")]);
  return { last, always, maybe };
})();
let markT = -1e9, markC = new Map();
function markOf(m) { // "verde", "giallo" o ""
  const now = performance.now();
  if (now - markT > 1000) { markT = now; markC = new Map(); }
  if (markC.has(m.uid)) return markC.get(m.uid);
  let r = "";
  const out = EXTRACT.includes(m.type) ? S.deposits.get(key(m.x, m.y)) : m.recipe;
  if (S.step < PROG.steps.length && out && !isStorage(m.type) && (NEED.last[out] ?? -1) < S.step && !NEED.always.has(out)) {
    const psiUse = (m.def.psi_base || 0) > 0 || m.psi > (m.def.psi_base || 0) + 1e-6; // da' Spirito: utile fino all'obiettivo Ψ 30
    r = NEED.maybe.has(out) || (psiUse && S.step < 98) ? "giallo" : "verde";
  }
  markC.set(m.uid, r); return r;
}
function markLine(m) {
  const k = markOf(m); if (!k) return "";
  return k === "verde" ? (LANG === "en" ? "<br>🟢 No longer needed for any objective: you can dismantle it." : "<br>🟢 Non serve più a nessun obiettivo: puoi smontarla.")
    : (LANG === "en" ? "<br>🟡 No longer needed for objectives, but it can still give Parts, Energy or Spirit." : "<br>🟡 Non serve più agli obiettivi, ma può ancora dare Parti, Energia o Spirito.");
}
'''
rep('''$("b-del").onclick =''', FUN + '''$("b-del").onclick =''')

# 4) disegno: alone attorno alla macchina
rep('''  g.restore(); g.globalAlpha = GA0; // le scritte restano leggibili''',
'''  { const mk = markOf(m); if (mk) { const Hm = GRID * 0.47 + 5; g.globalAlpha = 1; g.beginPath();
    if (ROUND_MOD.includes(cat)) g.arc(0, 0, Hm, 0, Math.PI * 2); else g.roundRect(-Hm, -Hm, 2 * Hm, 2 * Hm, 16);
    g.strokeStyle = mk === "verde" ? "rgba(30,140,60,0.95)" : "rgba(205,160,20,0.95)"; g.lineWidth = 6; g.setLineDash(mk === "verde" ? [] : [10, 6]); g.stroke(); g.setLineDash([]); g.globalAlpha = GA; } }
  g.restore(); g.globalAlpha = GA0; // le scritte restano leggibili''')
# 5) nastri: verdi se una delle due macchine e' verde, gialli se gialla
rep('''g.strokeStyle = f ? ink : (hi ? "#4a1808" : "#7a2a14"); g.lineWidth = hi ? 2.6 : 1.3; g.stroke();''',
'''const lk = [markOf(a), markOf(b)], lc = lk.includes("verde") ? "#1e8c3c" : lk.includes("giallo") ? "#cda014" : "";
    g.strokeStyle = lc || (f ? ink : (hi ? "#4a1808" : "#7a2a14")); g.lineWidth = lc ? (hi ? 3.2 : 2.4) : (hi ? 2.6 : 1.3); g.stroke();''')

# 6) pallino a sinistra con legenda e consiglio del giorno
PAL = r'''<script>
// pallino della legenda: si accende quando ci sono macchine verdi; toccandolo: legenda + consiglio del giorno
(() => {
  const T = (it, en) => LANG === "en" ? en : it;
  const TIPS = [
    ["I nastri verdi partono o arrivano a macchine che non servono più: per tagliarli ritrascinali fra le due macchine.", "Green belts start or end at machines that are no longer needed: to cut one, drag it again between the two machines."],
    ["Smonta restituisce 3/4 di quello che hai speso per la macchina, compresi gli n + 1.", "Dismantle gives back 3/4 of what you spent on the machine, n + 1 upgrades included."],
    ["Un magazzino pieno spreca quello che arriva: svuotalo o aggiungine un altro.", "A full storage wastes what arrives: empty it or add another one."],
    ["Una macchina ferma perché le manca materiale consuma comunque il 20% dell'energia.", "A machine stopped for lack of material still uses 20% of its energy."],
    ["Un ciclo chiuso di nastri fra due macchine fa nascere lo Spirito Ψ.", "A closed loop of belts between two machines gives birth to the Spirit Ψ."],
    ["τ × 2 fa andare una macchina il doppio più veloce, ma la consuma quattro volte di più.", "τ × 2 makes a machine run twice as fast, but it wears out four times faster."],
    ["Un Automa in una macchina dà +50% di produzione, ma mangia Cibo.", "An Automaton in a machine gives +50% production, but eats Food."],
    ["Il Gruppo d'orologeria serve di nuovo più avanti: non smontare le macchine che lo fanno.", "The Clockwork group is needed again later: do not dismantle the machines that make it."],
  ];
  const b = document.createElement("button"); b.id = "leg-dot"; b.type = "button";
  b.style.cssText = "position:fixed;left:10px;top:124px;z-index:40;width:24px;height:24px;min-width:0;padding:0;border-radius:50%;border:2px solid #1e8c3c;background:rgba(250,242,222,0.96);box-shadow:0 2px 6px rgba(40,20,10,0.3);font:700 11px/20px sans-serif;color:#fff;text-align:center;";
  const box = document.createElement("div"); box.id = "leg-box"; box.hidden = true;
  box.style.cssText = "position:fixed;left:8px;top:156px;z-index:41;width:min(300px,calc(100vw - 16px));background:rgba(250,242,222,0.99);border:2px solid #7a2a14;border-radius:14px;padding:10px 12px;color:#5a1e0e;font-size:15px;line-height:1.35;box-shadow:0 6px 20px rgba(40,20,10,0.35);";
  document.body.append(b, box);
  const tip = () => { const d = new Date(), n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); const t = TIPS[n % TIPS.length]; return T(t[0], t[1]); };
  const fill = () => { box.innerHTML = `<b>${T("Legenda", "Legend")}</b><br>`
    + `<span style="color:#1e8c3c">●</span> ${T("Verde: non serve più a nessun obiettivo. Puoi scollegarla, smontarla o riciclarla.", "Green: no longer needed for any objective. You can unlink, dismantle or recycle it.")}<br>`
    + `<span style="color:#cda014">●</span> ${T("Giallo: non serve più agli obiettivi, ma può ancora dare Parti, Energia o Spirito.", "Yellow: no longer needed for objectives, but it can still give Parts, Energy or Spirit.")}<br>`
    + `${T("Senza colore: serve ancora, anche più avanti.", "No colour: still needed, also later on.")}<br><br>`
    + `<b>💡 ${T("Consiglio del giorno", "Tip of the day")}</b><br>${tip()}`; };
  b.onclick = e => { e.stopPropagation(); box.hidden = !box.hidden; if (!box.hidden) fill(); };
  box.onclick = () => { box.hidden = true; };
  setInterval(() => { let n = 0; for (const m of S.machines.values()) if (onFace(m, S.face) && markOf(m) === "verde") n++;
    b.style.background = n ? "#1e8c3c" : "rgba(250,242,222,0.96)"; b.textContent = n ? (n > 9 ? "9+" : n) : "";
    b.title = T("Legenda dei colori e consiglio del giorno", "Colour legend and tip of the day"); }, 1000);
})();
</script>
'''
rep('window.__am = {', PAL.replace('<script>\n','').replace('</script>\n','') + 'window.__am = { markOf, spentOf, refundOf, place, link, machinesDef, ')
open(p,'w',encoding='utf8').write(s)
print("ok")
