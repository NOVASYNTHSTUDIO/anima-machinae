// COPIA per l'anteprima interfaccia (3/12/2026): apre le icone dei gruppi prima di premere i pulsanti; a fine partita controlla la guida.
// Partita di prova automatica: gioca il prototipo dall'inizio alla fine con mouse vero
// (clic sul foglio, trascinamenti per collegare, pulsanti), e fa scorrere il tempo.
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8765/anima-machinae/anteprima-interfaccia/?lang=it'; // anteprima interfaccia (3/12)
const SHOTS = process.argv[2] || '';
process.on('unhandledRejection', async e => { console.log('ERRORE copione:', String(e.message || e).split('\n')[0]); if (global.__done) await global.__done(); process.exit(0); });
(async () => {
  // PROFILE=cartella: il browser ricorda META (semi, doni, grado, anzianita') fra una partita e l'altra; REBORN=1: a fine foglio compra i doni e rinasce
  const PROFILE = process.env.PROFILE, REBORN = process.env.REBORN;
  const b = PROFILE ? await chromium.launchPersistentContext(PROFILE, { viewport: { width: 2880, height: 900 } }) : await chromium.launch();
  const p = PROFILE ? (b.pages()[0] || await b.newPage()) : await b.newPage({ viewport: { width: 2880, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  // interfaccia nuova: i pulsanti stanno dentro gruppi a icone; come un giocatore, prima si apre l'icona del gruppo
  const openTab = sel => p.evaluate(sel => { const e = document.querySelector(sel); if (!e || e.offsetParent) return; const c = e.closest('#cards > .card'); if (!c) return; const k = c.id === 'panel' ? 'panel' : c.dataset.k; const t = document.getElementById('tab-' + k); if (t && !t.hidden) t.click(); }, sel).catch(() => {});
  const _click = p.click.bind(p); p.click = async (sel, o) => { if (typeof sel === 'string' && sel.startsWith('#')) await openTab(sel); return _click(sel, o); };
  await p.goto(URL); await p.waitForTimeout(800);
  if (process.env.META_SET) { await p.evaluate(m => localStorage.setItem('anima_machinae_meta_v1', m), process.env.META_SET); await p.reload(); await p.waitForTimeout(800); } // parte da un META dato (es. foglio V)
  const log = (...a) => console.log(...a);
  let simTime = 0;
  const st = () => p.evaluate(() => { const S = window.__am.S; return { step: S.step, title: (window.__am.PROG.steps[S.step] || {}).title, pools: Object.fromEntries(Object.entries(S.pools).map(([k, v]) => [k, Math.round(v)])), psi: +S.psi.toFixed(2), net: +window.__am.energyBalance().toFixed(1), n: S.machines.size }; });
  const scr = async (x, y) => p.evaluate(([x, y]) => { const A = window.__am, c = A.cam; const R = document.getElementById('c').getBoundingClientRect(); return { x: (x * A.GRID - c.x) * c.z + R.left + R.width / 2, y: (y * A.GRID - c.y) * c.z + R.top + R.height / 2 }; }, [x, y]);
  const look = async (x, y, z = 1) => p.evaluate(([x, y, z]) => { window.__am.stopCam(); const c = window.__am.cam; c.x = x * window.__am.GRID; c.y = y * window.__am.GRID; c.z = z; }, [x, y, z]);
  const pick = async id => { for (let i = 0; i < 4; i++) { try { await openTab('#pal-' + id); await p.locator('#pal-' + id).scrollIntoViewIfNeeded({ timeout: 3000 }); await p.click('#pal-' + id, { timeout: 3000 }); return; } catch (e) { if (i === 3) log('  !! scelta fallita', id, e.message.split('\n').slice(0, 6).join(' / ')); await p.waitForTimeout(200); } } };  // la tavolozza si ricostruisce quando si scopre qualcosa
  let autoLook = false;
  const build = async (id, x, y) => { for (let w = 0; w < 800 && await p.evaluate(id => window.__am.S.pools.parti < window.__am.costOf(id), id); w++) await run(5); await p.evaluate(([x, y]) => { const S = window.__am.S; for (const m of [...S.machines.values()]) if (m.botTwin && m.x === x && m.y === y) { S.machines.delete(m.uid); S.links = S.links.filter(l => l.from !== m.uid && l.to !== m.uid); for (const o of S.machines.values()) if (o.twin === m.uid) o.twin = 0; } }, [x, y]); for (let w = 0; w < 80 && await p.evaluate(id => window.__am.S.pools.parti < window.__am.costOf(id), id); w++) await run(5); if (autoLook) await look(x, y, 0.85); await pick(id); const s = await scr(x, y); await p.mouse.click(s.x, s.y); await p.waitForTimeout(120);
    const ok = await p.evaluate(([x, y, id]) => [...window.__am.S.machines.values()].some(m => m.x === x && m.y === y && m.type === id), [x, y, id]);
    if (!ok) { log('  !! costruzione fallita', id, x, y, await p.textContent('#hint')); log('     diag', JSON.stringify(await p.evaluate(([sx, sy, x, y]) => { const e = document.elementFromPoint(sx, sy); const m = [...window.__am.S.machines.values()].find(m => m.x === x && m.y === y); return { el: e && (e.id || e.tagName + '.' + e.className), sel: (document.querySelector('#palette .on, #palette button.on') || {}).id, at: m && [m.type, m.face], face: window.__am.S.face }; }, [s.x, s.y, x, y]))); } if (await p.isVisible('#b-close')) await p.evaluate(() => document.getElementById('b-close').click()); };
  const connect = async (a, c) => { if (autoLook) await look((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.min(0.7, 1000 / ((Math.abs(a[0] - c[0]) + 1) * 128), 560 / ((Math.abs(a[1] - c[1]) + 1) * 128))); const s1 = await scr(...a), s2 = await scr(...c); await p.mouse.move(s1.x, s1.y); await p.mouse.down();
    for (let i = 1; i <= 8; i++) await p.mouse.move(s1.x + (s2.x - s1.x) * i / 8, s1.y + (s2.y - s1.y) * i / 8); await p.mouse.up(); await p.waitForTimeout(80); };
  const open = async (x, y) => { const s = await scr(x, y); await p.mouse.click(s.x, s.y); await p.waitForTimeout(150); };
  const recipe = async (x, y, r) => { if (autoLook) await look(x, y, 0.85); await open(x, y); await p.selectOption('#p-recipe', r); await p.evaluate(() => document.getElementById('b-close').click()); };
  const run = async (sec) => { await p.evaluate(s => { for (let i = 0; i < s * 10; i++) window.__am.tick(0.1); }, sec); simTime += sec; };
  // come un giocatore che legge l'avviso d'energia: mulini o n+1 finche' il bilancio torna positivo
  const spots = [[-4, -3], [-6, -1], [-6, 1], [-6, 3], [-4, 3], [-6, -3], [-8, -1], [-8, 1], [-8, 3], [-8, -3], [-10, -3], [-10, -1], [-10, 1], [-10, 3], [-12, -3], [-12, -1], [-12, 1], [-12, 3], [-6, -5], [-8, -5], [-10, -5], [-12, -5]]; let mills = 0;
  // strategia d'energia di un giocatore prudente: interviene solo se le macchine rallentano davvero e la riserva e' bassa;
  // sceglie fra un mulino nuovo e il potenziamento del mulino piu' basso quello che da' piu' J/s per Parte,
  // e non spende mai piu' di meta' delle Parti (il resto serve all'obiettivo)
  const ensureEnergy = async () => { for (let k = 0; k < 3; k++) {
      const plan = await p.evaluate(() => { const A = window.__am, S = A.S; if (S.step < 6) return null;
        const K = S.powerK ?? 1, cap = A.energyCap(); const G = (A.PROG.steps[S.step] || {}).goal || {}; const needE = G.type === 'net_energy' && A.goalProgress && (() => { const r = A.goalProgress(G); return r[0] < r[1]; })(); if (!needE && (K >= 0.95 || S.pools.energia > 0.25 * cap)) return null;
        const mills = [...S.machines.values()].filter(m => m.type === 'mulino_vento' && m.face === 0), n = mills.length, share = k => k <= 1 ? 1 : (1 - Math.pow(0.9, k)) / (0.1 * k);
        const unit = 6 * 0.8, budget = S.pools.parti * 0.5, opts = [];
        const newCost = A.costOf('mulino_vento'), newGain = unit * ((n + 1) * share(n + 1) - n * share(n));
        if (newCost <= budget) { // cella libera dentro il foglio, senza giacimenti, vicina al parco mulini
          const R = A.sheetR(); let best = null;
          for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const kk = x + ',' + y; if (["-1,-5", "-1,10", "-1,11", "-1,3", "-1,8", "-2,-1", "-2,-3", "-2,1", "-2,10", "-2,12", "-2,6", "-3,-5", "-3,1", "-3,13", "-3,3", "-3,8", "-4,-1", "-4,1", "-4,6", "-5,10", "-5,8", "-6,12", "0,-2", "0,0", "0,10", "0,13", "0,2", "0,4", "0,6", "1,-4", "1,-6", "1,11", "1,3", "1,7", "1,9", "10,-4", "10,0", "10,16", "10,3", "11,-7", "11,12", "11,4", "12,-2", "12,14", "12,17", "12,3", "12,7", "13,-4", "13,5", "13,8", "14,-2", "15,2", "15,5", "15,8", "17,3", "2,-2", "2,0", "2,14", "2,4", "3,-2", "3,-4", "3,-7", "3,12", "3,2", "3,3", "3,7", "4,-2", "4,0", "4,13", "4,15", "4,2", "4,8", "5,-1", "5,-4", "5,10", "5,9", "6,-3", "6,-9", "6,1", "6,11", "6,3", "6,7", "7,-3", "7,-5", "7,1", "7,16", "7,8", "8,-1", "8,-9", "8,1", "8,10", "8,13", "8,6", "9,-2", "9,-6", "9,14", "9,3"].includes(kk) || S.deposits.has(kk) || [...S.machines.values()].some(m => m.x === x && m.y === y)) continue;
            const d = Math.hypot(x + 5, y); if (!best || d < best.d) best = { x, y, d }; }
          if (best) opts.push({ kind: 'new', x: best.x, y: best.y, eff: newGain / newCost }); }
        const low = mills.filter(m => m.level < 10).sort((a, b) => a.level - b.level)[0];
        if (low && low.upCost() <= budget) opts.push({ kind: 'up', x: low.x, y: low.y, eff: unit * share(n) * (Math.pow(1.6, low.level) - Math.pow(1.6, low.level - 1)) / low.upCost() });
        opts.sort((a, b) => b.eff - a.eff); return opts[0] || null; });
      if (!plan) return;
      const saved = await p.evaluate(() => [window.__am.cam.x, window.__am.cam.y, window.__am.cam.z]);
      if (plan.kind === 'new') { await look(plan.x, plan.y, 0.8); await build('mulino_vento', plan.x, plan.y); log('  + mulino nuovo', plan.x + ',' + plan.y, 'K =', await p.evaluate(() => (window.__am.S.powerK ?? 1).toFixed(2))); }
      else { await up(plan.x, plan.y); log('  + mulino potenziato', plan.x + ',' + plan.y); }
      await p.evaluate(c => { const a = window.__am.cam; [a.x, a.y, a.z] = c; }, saved); await run(5); } };
  // regole nuove: le estrazioni contano solo col nastro, e le parti "also" del compito vanno fatte (come farebbe un giocatore leggendo "manca ancora")
  const fixLinks = () => p.evaluate(() => { const A = window.__am, S = A.S, ms = [...S.machines.values()];
    for (const m of ms) if (['trivella', 'pompa_vite', 'falce_botanica'].includes(m.type) && !S.links.some(l => l.from === m.uid)) {
      const st = ms.filter(o => o.def.capacity && o.face === m.face).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; if (st) A.link(m.uid, st.uid); }
    for (const cal of ms.filter(m => m.type === 'caldaia' && !S.links.some(l => l.to === m.uid))) { // come un giocatore: il carbone alla caldaia quando il vento non basta
      const tv = ms.filter(m => m.type === 'trivella' && S.deposits.get(m.x + ',' + m.y) === 'carbone').sort((a, b) => Math.hypot(a.x - cal.x, a.y - cal.y) - Math.hypot(b.x - cal.x, b.y - cal.y))[0]; if (tv) A.link(tv.uid, cal.uid); }
    const g = (A.PROG.steps[S.step] || {}).goal || {};
    // magazzino pieno: un giocatore butta le scorie (tiene solo cio' che serve all'obiettivo e alle macchine che ne prendono)
    for (const c of ms.filter(m => m.def.capacity && m.stored() >= A.capOf(m) - 1)) { const keep = new Set([g.material]);
      for (const k in c.bin) if (k !== g.material) c.bin[k] = 0; } // come il pulsante Svuota, ma tiene il materiale dell'obiettivo
    for (const m of ms) if (m.wear > 0.9 && S.pools.parti >= m.fixCost() + 10) { S.pools.parti -= m.fixCost(); m.wear = 0; } // ripara come un giocatore attento
    for (const a of g.also || []) if (a.type === 'link') { const fr = ms.find(m => m.type === a.from && (!a.from_on || S.deposits.get(m.x + ',' + m.y) === a.from_on)), to = ms.find(m => m.type === a.to); if (fr && to && !S.links.some(l => l.from === fr.uid && l.to === to.uid)) A.link(fr.uid, to.uid); } });
  // COLLO DI BOTTIGLIA: se piu' macchine aspettano lo stesso materiale e chi lo produce lavora gia' a pieno ritmo,
  // un buon giocatore ne costruisce un'altra uguale accanto, con la stessa ricetta e gli stessi nastri (fino a 4 copie).
  const dupBottleneck = () => p.evaluate(() => { const A = window.__am, S = A.S, ms = [...S.machines.values()], need = {};
    for (const m of ms) { if (!m.recipe || !String(m.idle).startsWith('manca')) continue; const r = A.materials[m.recipe].recipe;
      for (const k in r.inputs) if (!A.pools[k] && (m.bin[k] || 0) < r.inputs[k] * m.batch()) need[k] = (need[k] || 0) + 1; }
    const ks = Object.keys(need).sort((a, b) => need[b] - need[a]);
    for (const k of ks) { const prod = ms.filter(m => m.recipe === k && m.face === 0 && !m.def.capacity);
      if (!prod.length || prod.length >= 4 || prod.some(m => String(m.idle).startsWith('manca') || m.idle === 'E = 0')) continue; // se il produttore stesso aspetta, il problema e' piu' a monte
      const src = prod[0]; if (S.pools.parti < A.costOf(src.type) * 3) return null;
      let spot = null; for (let r = 1; r < 5 && !spot; r++) for (let dx = -r; dx <= r && !spot; dx++) for (let dy = -r; dy <= r && !spot; dy++) { const x = src.x + dx, y = src.y + dy;
        if (A.inSheet(x, y) && !S.deposits.has(x + ',' + y) && !ms.some(m => m.x === x && m.y === y)) spot = [x, y]; }
      if (!spot) continue; const n = A.place(src.type, spot[0], spot[1]); if (!n) continue; n.recipe = k;
      for (const l of [...S.links]) { if (l.to === src.uid) A.link(l.from, n.uid); if (l.from === src.uid) A.link(n.uid, l.to); }
      return src.type + ' (' + k + ') in ' + spot.join(','); } return null; });
  // PROVA 4/12 (pi doppi): dal livello 30 al 40 il robot fa ERRORI apposta: a ogni livello butta il costo di una macchina sbagliata + 2 aiuti (16 pi) e taglia un nastro a caso
  const STOP = +(process.env.STOP || 999), ERR_DA = +(process.env.ERR_DA || 30);
  const errore = async n => { const r = await p.evaluate(() => { const A = window.__am, S = A.S; const ids = [...S.machines.values()].map(m => m.type); const wrong = Math.max(...ids.map(id => A.costOf(id))); const spreco = Math.min(S.pools.parti, wrong + 16); S.pools.parti -= spreco; let cut = ''; if (S.links.length) { const i = Math.floor(Math.random() * S.links.length); cut = JSON.stringify(S.links[i]); S.links.splice(i, 1); } return { spreco: Math.round(spreco), restano: Math.round(S.pools.parti), cut }; }); log('  ERRORE simulato prima del passo', n, JSON.stringify(r)); };
  const waitStep0 = async (n, max) => { if (n > STOP) { await done(); process.exit(0); } if (process.env.ERRORI && n > ERR_DA && n <= STOP) await errore(n); return __W1(n, max); };
  const __W1 = async (n, max = 240) => { max *= Number(process.env.WAITX || 1); let t = 0; while ((await st()).step < n && t < max) { await fixLinks(); if (t >= 20 && t % 20 === 0) { const d = await dupBottleneck(); if (d) log('  + raddoppio il collo di bottiglia:', d); } await ensureEnergy(); if (((n > 18 && n <= 24) || n > 57) && t >= 20) await boost(); await run(5); t += 5; } const s = await st(); log(`[${s.step >= n ? 'OK' : 'BLOCCATO'}] passo ${n} dopo ${t}s simulati · tempo totale ${simTime}s`, JSON.stringify(s)); if (s.step < n) { log(await p.evaluate(() => [...window.__am.S.machines.values()].map(m => m.type + '@' + m.x + ',' + m.y + ' [' + m.idle + '] in=' + JSON.stringify(Object.fromEntries(Object.entries(m.bin).filter(([,v]) => v > 0.01).map(([k,v]) => [k, +v.toFixed(1)])))+ ' out=' + JSON.stringify(Object.fromEntries(Object.entries(m.bout).filter(([,v]) => v > 0.01).map(([k,v]) => [k, +v.toFixed(1)])))).join('\n'))); log('   obiettivo:', await p.textContent('#g-prog'), '| suggerimento:', await p.textContent('#hint')); } return s.step >= n; };
  // come un giocatore: se una macchina aspetta un materiale, potenzia (n + 1) chi glielo manda
  const up = async (x, y, k = 1) => { const saved = await p.evaluate(() => [window.__am.cam.x, window.__am.cam.y, window.__am.cam.z]); await look(x, y, 0.9); await open(x, y); for (let i = 0; i < k; i++) { for (let w = 0; w < 150 && await p.isDisabled('#b-up'); w++) { if (await p.textContent('#b-up') === 'n massimo') break; await run(5); } if (!await p.isDisabled('#b-up')) await p.evaluate(() => document.getElementById('b-up').click()); else log('  !! n+1 non raggiungibile'); } await p.evaluate(() => document.getElementById('b-close').click()); await p.evaluate(c => { const a = window.__am.cam; [a.x, a.y, a.z] = c; }, saved); };
  const boost = async () => { const s = await p.evaluate(() => { const S = window.__am.S;
      for (const m of S.machines.values()) { if (!String(m.idle || '').startsWith('manca')) continue;
        for (const l of S.links) { if (l.to !== m.uid) continue; const a = S.machines.get(l.from);
          if (a && !a.def.capacity && a.level < (S.step >= 57 ? 6 : 4) && S.pools.parti - a.upCost() >= (S.step >= 57 ? 150 : 20) * Math.pow(1.6, Math.min(12, window.__am.META.rebirths))) return [a.x, a.y, a.type, a.level + 1, m.type, m.idle]; } } return null; });
    if (s) { await up(s[0], s[1]); log('  + potenzio', s[2], s[0] + ',' + s[1], 'a n=' + s[3], '(' + s[4] + ' ' + s[5] + ')'); } };
  const shot = async name => { if (SHOTS) await p.screenshot({ path: SHOTS + '/' + name + '.png' }); };

  log('inizio', JSON.stringify(await st()));
  await shot('p00_inizio');
  // 1 vento
  await build('mulino_vento', -4, -1); if (!await waitStep0(1, 10)) return done();
  await shot('p01_mulino');
  // 2 scavo
  await build('trivella', -2, -1); if (!await waitStep0(2, 10)) return done();
  // 3 nastro
  await build('cassa', 2, 0); await connect([-2, -1], [2, 0]); if (!await waitStep0(3, 10)) return done();
  // 4 accumulo
  if (!await waitStep0(4)) return done();
  await shot('p04_cassa');
  // 5 carbone
  await build('trivella', -2, 1); if (!await waitStep0(5, 10)) return done();
  // 6 fuoco
  await build('forno', 0, 0); await connect([-2, -1], [0, 0]); await connect([-2, 1], [0, 0]); await connect([0, 0], [2, 0]);
  if (!await waitStep0(6)) return done();
  await shot('p06_forno');
  // 7 piu' vento: un altro mulino, poi n+1 se serve
  await build('mulino_vento', -4, 1); await run(1); mills = 0;
  let s = await st(); if (s.net <= 0.5) { await open(-4, -1); await p.click('#b-up'); await p.evaluate(() => document.getElementById('b-close').click()); }
  if (!await waitStep0(7, 20)) return done();
  // 8 spirito
  await build('riciclatore', 0, -2); await connect([0, 0], [0, -2]); await connect([0, -2], [0, 0]);
  if (!await waitStep0(8, 30)) return done();
  await shot('p08_spirito');
  // 9 metallo
  await build('tornio', 4, 0); await connect([2, 0], [4, 0]); if (!await waitStep0(9)) return done();
  // 10 tempo
  await open(4, 0); await p.click('#b-tfast'); await p.evaluate(() => document.getElementById('b-close').click()); if (!await waitStep0(10, 10)) return done();
  // 11 acqua (il giocatore scorre il foglio verso il basso)
  await look(0, 1.6, 0.9);
  s = await st(); log('  energia prima dell\'acqua', s.net);
  await build('pompa_vite', -3, 3); await build('alambicco', -1, 3); await connect([-3, 3], [-1, 3]);
  if (!await waitStep0(11)) return done();
  // 12 vita
  await build('falce_botanica', 0, 4); await build('serra', 1, 3); await connect([0, 4], [1, 3]); await connect([-1, 3], [1, 3]);
  if (!await waitStep0(12)) return done();
  await shot('p12_serra');
  // 13 cibo
  await build('trivella', 2, 4); await build('alambicco', 3, 3); await recipe(3, 3, 'sale');
  await connect([2, 4], [3, 3]); await connect([-1, 3], [3, 3]);
  await build('cucina', 3, 2); await connect([1, 3], [3, 2]); await connect([3, 3], [3, 2]);
  s = await st(); log('  energia dopo la cucina', s.net, 'parti', s.pools.parti);
  if (s.net < 0) { for (const [x, y] of [[-4, 3], [-5, 0], [-5, 2]]) { s = await st(); if (s.net >= 0 || s.pools.parti < 6) break; await build('mulino_vento', x, y); } }
  if (!await waitStep0(13, 400)) return done();
  // 14 verso
  await look(0, 0.5, 0.85); await shot('p13_fabbrica');
  await p.click('#b-flip'); await p.waitForTimeout(300); await shot('p14_verso'); if (!await waitStep0(14, 10)) return done();
  await p.click('#b-flip');
  // 15 leghe
  await build('forno', 0, 2); await recipe(0, 2, 'coke'); await connect([-2, 1], [0, 2]);
  await build('crogiolo', 2, -2); await connect([2, 0], [2, -2]); await connect([0, 2], [2, -2]);
  s = await st(); log('  energia dopo il crogiolo', s.net, 'parti', s.pools.parti);
  if (s.net < 0) { for (const [x, y] of [[-6, -3], [-6, 4], [-4, 4], [-5, -4]]) { s = await st(); if (s.net >= 0 || s.pools.parti < 6) break; await build('mulino_vento', x, y); } }
  if (!await waitStep0(15, 400)) return done();
  // 16 futuro
  await p.click('#b-borrow'); if (!await waitStep0(16, 10)) return done();
  await shot('p16_libero');
  // 17 libero: chiudere altri cicli per far crescere lo Spirito
  await build('caldaia', -2, -3); await connect([0, -2], [-2, -3]); await connect([-2, -3], [0, 0]);
  await build('silo', 4, -2); await connect([2, -2], [4, -2]); await connect([4, -2], [2, -2]);
  await connect([4, 0], [2, 0]);
  if (!await waitStep0(17, 300)) return done();
  await look(-0.5, 0.6, 0.72); await shot('p17_fine');

  // --- Capitolo II: l'Orologeria ---
  autoLook = true;
  await build('trivella', 6, -3); await build('trivella', 6, 1); await build('trivella', 6, 3);
  await build('forno', 7, -3); await recipe(7, -3, 'rame'); await build('forno', 7, 1); await recipe(7, 1, 'stagno');
  await build('crogiolo', 8, -1); await recipe(8, -1, 'bronzo');
  await connect([6, -3], [7, -3]); await connect([6, 1], [7, 1]); await connect([6, 3], [7, 1]);
  await connect([7, -3], [8, -1]); await connect([7, 1], [8, -1]);
  if (!await waitStep0(18, 400)) return done();
  await look(6.5, -0.5, 0.75); await shot('p18_bronzo');
  // il collo di bottiglia: la cassa e' piena, il ferro va diretto; si potenzia chi rallenta la catena
  await look(1, -1, 0.85);
  await open(4, 0); await p.click('#b-tslow'); await p.evaluate(() => document.getElementById('b-close').click());
  await connect([0, 0], [2, -2]); await connect([0, 0], [4, 0]);
  await up(0, 0, 2); await up(-2, -1, 2); await up(2, -2); await up(6, -3, 2); await up(7, -3);
  if (!await waitStep0(19, 30)) return done();
  await look(5, -2, 0.8);
  await build('tornio', 5, -1); await recipe(5, -1, 'ingranaggio'); await build('tornio', 3, -4); await recipe(3, -4, 'molla');
  await connect([4, -2], [5, -1]); await connect([4, -2], [3, -4]);
  if (!await waitStep0(20, 400)) return done();
  await build('assemblatore', 5, -4); await recipe(5, -4, 'scappamento'); await connect([5, -1], [5, -4]); await connect([3, -4], [5, -4]);
  if (!await waitStep0(21, 400)) return done();
  await look(5, -2, 0.75); await shot('p21_scappamento');
  await build('tornio', 8, 1); await recipe(8, 1, 'cuscinetto'); await connect([4, -2], [8, 1]); await connect([8, -1], [8, 1]);
  if (!await waitStep0(22, 400)) return done();
  await build('assemblatore', 7, -5); await recipe(7, -5, 'orologeria'); await connect([5, -4], [7, -5]); await connect([5, -1], [7, -5]); await connect([8, 1], [7, -5]);
  if (!await waitStep0(23, 600)) return done();
  await look(5.5, -2, 0.7); await shot('p23_orologio');
  await connect([7, -5], [4, -2]); await connect([8, 1], [4, -2]); await connect([5, -4], [4, -2]);
  if (!await waitStep0(24, 400)) return done();
  await look(1.5, -0.5, 0.6); await shot('p24_fine');

  // --- Capitolo III: il vapore e l'elettricita' ---
  await build('pompa_vite', -2, 6); if (!await waitStep0(25, 10)) return done();
  await build('alambicco', 0, 6); await recipe(0, 6, 'metano'); await connect([-2, 6], [0, 6]); if (!await waitStep0(26, 200)) return done();
  await build('caldaia', 1, 7); await connect([0, 6], [1, 7]); if (!await waitStep0(27, 100)) return done();
  await look(0, 6, 0.8); await shot('p27_caldaia');
  await up(-2, 6, 2); await up(0, 6); await up(1, 7);
  if (!await waitStep0(28, 300)) return done();
  await build('tornio', 9, -2); await recipe(9, -2, 'filo_rame'); await connect([7, -3], [9, -2]); if (!await waitStep0(29, 300)) return done();
  await build('avvolgitrice', 10, 0); await recipe(10, 0, 'bobina'); await connect([9, -2], [10, 0]); await connect([0, 0], [10, 0]);
  if (!await waitStep0(30, 400)) return done();
  await look(8.5, -1.5, 0.8); await shot('p30_bobina');
  await look(2, 0.5, 0.5); await shot('p30_fine');

  // --- Capitolo IV: l'elettricita' --- (i nastri si tagliano trascinandoli di nuovo)
  const nLinks = () => p.evaluate(() => window.__am.S.links.length);
  const before = await nLinks();
  for (const z of [[5, -1], [3, -4], [8, 1]]) await connect([4, -2], z);
  log('  nastri tagliati:', before - await nLinks());
  await build('avvolgitrice', 10, -4); await recipe(10, -4, 'magnete'); await connect([4, -2], [10, -4]); if (!await waitStep0(31, 300)) return done();
  await build('tornio', 9, -6); await recipe(9, -6, 'asse'); await connect([4, -2], [9, -6]); if (!await waitStep0(32, 300)) return done();
  await build('assemblatore', 12, -2); await recipe(12, -2, 'motore_elettrico');
  await connect([10, 0], [12, -2]); await connect([10, -4], [12, -2]); await connect([9, -6], [12, -2]);
  if (!await waitStep0(33, 600)) return done();
  await look(10, -3, 0.8); await shot('p33_motore');
  await connect([12, -2], [4, -2]); await connect([10, -4], [4, -2]); await connect([9, -6], [4, -2]);
  if (!await waitStep0(34, 300)) return done();
  await look(3, -1, 0.45); await shot('p34_fine');

  // --- Capitolo V: il generatore ---
  await build('trivella', -1, -5); await connect([-1, -5], [0, 0]); if (!await waitStep0(35, 10)) return done();
  await connect([4, -2], [10, -4]);  // taglia il nastro dei magneti
  await build('assemblatore', 11, -7); await recipe(11, -7, 'pistone'); await connect([4, -2], [11, -7]); await connect([9, -6], [11, -7]);
  if (!await waitStep0(36, 300)) return done();
  await build('tornio', 4, 2); await recipe(4, 2, 'tubo'); await connect([2, 0], [4, 2]); if (!await waitStep0(37, 300)) return done();
  await build('assemblatore', 13, -4); await recipe(13, -4, 'generatore');
  await connect([4, -2], [13, -4]); await connect([11, -7], [13, -4]); await connect([4, 2], [13, -4]);
  if (!await waitStep0(38, 600)) return done();
  await look(11, -4.5, 0.8); await shot('p38_generatore');
  await look(3.5, -1, 0.42); await shot('p38_fine');

  // --- Capitolo VI: il Verso e le lacerazioni ---
  await p.click('#b-flip'); await p.waitForTimeout(200);
  await build('trivella', 3, -2); if (!await waitStep0(39, 10)) return done();
  await build('cassa', 3, -4); await connect([3, -2], [3, -4]);
  await look(2, -2, 0.8); await shot('p39_verso');
  await p.click('#b-flip'); await p.waitForTimeout(200);
  if (!await waitStep0(40, 120)) return done();
  await look(0, -2, 0.7); await shot('p40_lacerazioni');
  await build('annichilatore', -3, -5);
  for (let i = 0; i < 40 && (await st()).step < 41; i++) {
    await run(5);
    const b = await p.evaluate(() => [window.__am.S.balance, window.__am.S.tears.length, [...window.__am.S.machines.values()].find(m => m.type === 'annichilatore').level]);
    if (Math.abs(b[0]) > 400 && b[2] < 3) await up(-3, -5);
    log('  B =', b[0].toFixed(0), 'ferite', b[1], 'n =', b[2]);
  }
  if (!await waitStep0(41, 10)) return done();
  if (!await waitStep0(42, 200)) return done();
  await look(-1, -3, 0.7); await shot('p42_ricucito');

  // --- Capitolo VII: il Tempo condensato ---
  await build('trivella', -4, 6); if (!await waitStep0(43, 10)) return done();
  await build('mola', -3, 8); await recipe(-3, 8, 'cronite_polvere'); await connect([-4, 6], [-3, 8]); if (!await waitStep0(44, 200)) return done();
  await build('cronoforgia', -1, 8); await recipe(-1, 8, 'cronone'); await connect([-3, 8], [-1, 8]); await connect([4, -2], [-1, 8]);
  if (!await waitStep0(45, 300)) return done();
  await look(-2, 7, 0.85); await shot('p45_cronone');
  await look(4, 2, 0.9); await open(4, 2); for (let i = 0; i < 3; i++) await p.click('#b-tfast');
  await shot('p46_tau8'); await p.evaluate(() => document.getElementById('b-close').click());
  if (!await waitStep0(46, 30)) return done();
  await look(1, 0.5, 0.4); await shot('p46_fine');

  // --- Capitolo VIII: la Misura ---
  await build('trivella', 9, 3); if (!await waitStep0(47, 10)) return done();
  await build('avvolgitrice', 10, 3); await recipe(10, 3, 'risonatore'); await connect([9, 3], [10, 3]); await connect([10, 0], [10, 3]);
  if (!await waitStep0(48, 300)) return done();
  await build('cavita', 11, 4); await recipe(11, 4, 'fotone_intrappolato'); await connect([10, 3], [11, 4]);
  if (!await waitStep0(49, 300)) return done();
  await look(10, 3, 0.9); await shot('p49_cavita');
  await look(-6, -1, 1); await run(0.5);  // la vista lontano: la cavita' torna in sovrapposizione
  log('  cavita osservata?', await p.evaluate(() => [...window.__am.S.machines.values()].find(m => m.type === 'cavita').observed));
  if (!await waitStep0(50, 300)) return done();
  await look(5, 0, 0.42); await shot('p50_fine');

  // --- Capitolo IX: la difesa ---
  await build('trivella', 3, 7); if (!await waitStep0(51, 10)) return done();
  await build('forno', 4, 8); await recipe(4, 8, 'piombo'); await connect([3, 7], [4, 8]); if (!await waitStep0(52, 200)) return done();
  await build('trivella', 6, 7); await build('trivella', 5, 9); await build('forno', 7, 8); await recipe(7, 8, 'zinco');
  await connect([6, 7], [7, 8]); await connect([5, 9], [7, 8]); if (!await waitStep0(53, 200)) return done();
  await build('crogiolo', 8, 6); await recipe(8, 6, 'ottone'); await connect([7, -3], [8, 6]); await connect([7, 8], [8, 6]); if (!await waitStep0(54, 300)) return done();
  await build('mola', 5, 10); await recipe(5, 10, 'polvere_pirica');
  await connect([4, 8], [5, 10]); await connect([7, 8], [5, 10]); await connect([5, 9], [5, 10]); await connect([3, 3], [5, 10]);
  if (!await waitStep0(55, 300)) return done();
  await build('armeria', 6, 11); await recipe(6, 11, 'proiettile');
  await connect([4, 8], [6, 11]); await connect([8, 6], [6, 11]); await connect([5, 10], [6, 11]);
  if (!await waitStep0(56, 300)) return done();
  await build('torretta', 8, 10);
  await waitStep0(57, 60);
  await look(5.5, 8.5, 0.75); await shot('p57_difesa');

  // --- Capitolo X: l'Automa ---
  await build('trivella', 0, 10); if (!await waitStep0(58, 10)) return done();
  await build('forno', 1, 11); await recipe(1, 11, 'vetro'); await connect([0, 10], [1, 11]); await connect([5, 9], [1, 11]); if (!await waitStep0(59, 300)) return done();
  await build('crogiolo', 3, 12); await recipe(3, 12, 'saldatura'); await connect([7, 1], [3, 12]); await connect([4, 8], [3, 12]); if (!await waitStep0(60, 300)) return done();
  await build('banco_lito', 4, 13); await recipe(4, 13, 'circuito');
  await connect([1, 11], [4, 13]); await connect([9, -2], [4, 13]); await connect([3, 12], [4, 13]);
  if (!await waitStep0(61, 400)) return done();
  await build('trivella', -2, 10); await build('trivella', -2, 12); if (!await waitStep0(62, 10)) return done();
  await build('forno', -1, 11); await recipe(-1, 11, 'calce'); await connect([-2, 10], [-1, 11]);
  await build('mola', 0, 13); await recipe(0, 13, 'cemento'); await connect([-1, 11], [0, 13]); await connect([-2, 12], [0, 13]);
  if (!await waitStep0(63, 300)) return done();
  await build('assemblatore', 2, 14); await recipe(2, 14, 'telaio_struttura'); await connect([0, 13], [2, 14]); await connect([2, -2], [2, 14]);
  if (!await waitStep0(64, 400)) return done();
  // le vecchie catene dell'Orologeria e del Motore: si tagliano i rami inutili e si riallacciano all'Acciaio
  for (const z of [[11, -7], [13, -4], [-1, 8], [5, -1], [3, -4], [8, 1], [10, -4]]) await connect([4, -2], z);
  await build('assemblatore', 4, 15); await recipe(4, 15, 'automa');
  for (const z of [[2, 14], [4, 13], [12, -2], [7, -5]]) await connect(z, [4, 15]);
  if (!await waitStep0(65, 900)) return done();
  await look(2, -2, 0.9); await open(2, -2); await p.click('#b-auto'); await shot('p66_automa'); await p.evaluate(() => document.getElementById('b-close').click());
  if (!await waitStep0(66, 30)) return done();
  await look(1.5, 12.5, 0.75); await shot('p66_officina');
  // i comandi di zoom: tutto il campo, poi una sola macchina
  await p.click('#b-fit'); await p.waitForTimeout(1500); await shot('p66_campo');
  log('  zoom campo intero z =', await p.evaluate(() => window.__am.cam.z.toFixed(3)));
  await look(4, 15, 0.8); await open(4, 15); await p.click('#b-focus'); await p.waitForTimeout(1500); await shot('p66_avvicina');
  log('  zoom macchina z =', await p.evaluate(() => window.__am.cam.z.toFixed(3))); await p.evaluate(() => document.getElementById('b-close').click());

  // --- Capitolo XI: il silicio e l'occhio ---
  await build('forno', 12, 3); await recipe(12, 3, 'silicio'); await connect([9, 3], [12, 3]); await connect([0, 2], [12, 3]); if (!await waitStep0(67, 300)) return done();
  await build('banco_lito', 13, 5); await recipe(13, 5, 'transistor'); await connect([12, 3], [13, 5]); await connect([7, -3], [13, 5]); if (!await waitStep0(68, 400)) return done();
  await build('banco_lito', 15, 5); await recipe(15, 5, 'processore'); await connect([13, 5], [15, 5]); await connect([4, 13], [15, 5]); if (!await waitStep0(69, 600)) return done();
  await build('mola', 12, 7); await recipe(12, 7, 'lente'); await connect([1, 11], [12, 7]); if (!await waitStep0(70, 300)) return done();
  await build('banco_lito', 13, 8); await recipe(13, 8, 'cella_solare'); await connect([12, 3], [13, 8]); await connect([1, 11], [13, 8]); if (!await waitStep0(71, 300)) return done();
  await build('banco_lito', 15, 8); await recipe(15, 8, 'sensore'); await connect([12, 7], [15, 8]); await connect([13, 5], [15, 8]); await connect([13, 8], [15, 8]);
  if (!await waitStep0(72, 400)) return done();
  await look(13.5, 6, 0.8); await shot('p72_sensore');
  for (let i = 0; i < 120 && (await st()).step < 73; i++) {
    if ((await st()).pools.automi >= 1) { await look(0, 0, 0.9); await open(0, 0); await p.click('#b-auto'); await p.evaluate(() => document.getElementById('b-close').click()); }
    await ensureEnergy(); await boost(); await run(5);
  }
  if (!await waitStep0(73, 5)) return done();
  await p.click('#b-fit'); await p.waitForTimeout(1500); await shot('p73_campo');

  // --- Capitolo XII: leghe leggere e componenti ---
  await build('trivella', 8, 13); if (!await waitStep0(74, 10)) return done();
  await build('forno', 9, 14); await recipe(9, 14, 'alluminio'); await connect([8, 13], [9, 14]); if (!await waitStep0(75, 300)) return done();
  await build('forno', -3, 13); await recipe(-3, 13, 'ceramica'); await connect([-2, 12], [-3, 13]); if (!await waitStep0(76, 300)) return done();
  await build('avvolgitrice', 7, 16); await recipe(7, 16, 'condensatore'); await connect([9, 14], [7, 16]); await connect([-3, 13], [7, 16]); if (!await waitStep0(77, 300)) return done();
  await build('forno', 11, 12); await recipe(11, 12, 'grafite'); await connect([0, 2], [11, 12]); if (!await waitStep0(78, 300)) return done();
  await build('avvolgitrice', 12, 14); await recipe(12, 14, 'resistore'); await connect([11, 12], [12, 14]); await connect([-3, 13], [12, 14]); if (!await waitStep0(79, 300)) return done();
  await build('crogiolo', 10, 16); await recipe(10, 16, 'duralluminio'); await connect([9, 14], [10, 16]); await connect([7, -3], [10, 16]); if (!await waitStep0(80, 400)) return done();
  await build('assemblatore', 12, 17); await recipe(12, 17, 'modulo_strutturale'); await connect([2, 14], [12, 17]); await connect([10, 16], [12, 17]); await connect([8, 1], [12, 17]);
  if (!await waitStep0(81, 600)) return done();
  await look(9.5, 14.5, 0.7); await shot('p81_leghe');

  // --- Capitolo XIII: l'antimateria (lo Specchio sta su entrambe le facce) ---
  const flip = async () => { await p.click('#b-flip'); await p.waitForTimeout(200); };
  await build('specchio', 1, -4); await recipe(1, -4, 'antiferro'); if (!await waitStep0(82, 10)) return done();
  await connect([0, 0], [1, -4]); await flip(); await connect([3, -2], [1, -4]); await look(2, -3, 0.9); await shot('p83_specchio_verso'); await flip();
  if (!await waitStep0(83, 300)) return done();
  await build('alambicco', -3, 1); await recipe(-3, 1, 'idrogeno'); await connect([-1, 3], [-3, 1]); if (!await waitStep0(84, 300)) return done();
  await build('specchio', 1, -6); await recipe(1, -6, 'positronio'); await connect([-3, 1], [1, -6]); await flip(); await connect([3, -2], [1, -6]); await flip();
  if (!await waitStep0(85, 300)) return done();
  await build('assemblatore', 14, -2); await recipe(14, -2, 'trappola_penning');
  for (const z of [[10, -4], [4, 2], [15, 5], [4, -2]]) await connect(z, [14, -2]);
  await connect([4, 0], [4, 2]);  // lamiera diretta al tornio dei tubi
  if (!await waitStep0(86, 600)) return done();
  await build('specchio', 3, -7); await recipe(3, -7, 'antimateria_contenuta'); await connect([1, -6], [3, -7]); await connect([14, -2], [3, -7]);
  if (!await waitStep0(87, 600)) return done();
  for (let i = 0; i < 60 && (await st()).step < 88; i++) {
    const B = await p.evaluate(() => Math.abs(window.__am.S.balance));
    const spots = [[-1, -7], [1, -8], [3, -9], [5, -10]];
    const free = await p.evaluate(sp => sp.filter(([x, y]) => ![...window.__am.S.machines.values()].some(m => m.x === x && m.y === y)), spots);
    if (B > 400 && free.length) await build('annichilatore', free[0][0], free[0][1]);
    await run(5);
  }
  if (!await waitStep0(88, 5)) return done();
  await look(2, -4, 0.75); await shot('p88_antimateria');

  // --- Capitolo XIV: la mente della rete ---
  await build('forno', -5, 8); await recipe(-5, 8, 'vetro_cronico'); await connect([1, 11], [-5, 8]); await connect([-3, 8], [-5, 8]); if (!await waitStep0(89, 300)) return done();
  for (const [a, z] of [[[15, 5], [14, -2]], [[9, 3], [10, 3]], [[13, 5], [15, 8]], [[4, 13], [4, 15]]]) await connect(a, z);  // taglia i nastri che non servono piu'
  await build('cavita', 15, 2); await recipe(15, 2, 'qubit'); await connect([15, 5], [15, 2]); await connect([-5, 8], [15, 2]); if (!await waitStep0(90, 600)) return done();
  await build('cavita', 17, 3); await recipe(17, 3, 'coppia_intrecciata'); await connect([15, 2], [17, 3]); if (!await waitStep0(91, 600)) return done();
  await connect([4, -2], [-1, 8]);  // l'orologeria torna alla cronoforgia dei croni
  await build('cronoforgia', -1, 10); await recipe(-1, 10, 'cristallo_temporale'); await connect([-1, 8], [-1, 10]); await connect([9, 3], [-1, 10]); if (!await waitStep0(92, 600)) return done();
  await build('cronoforgia', 1, 9); await recipe(1, 9, 'ancora_causale'); await connect([-1, 10], [1, 9]); await connect([17, 3], [1, 9]); if (!await waitStep0(93, 600)) return done();
  await connect([17, 3], [1, 9]); await connect([-1, 10], [1, 9]);  // l'ancora e' fatta: si tagliano i suoi nastri
  await build('falce_botanica', -5, 10); if (!await waitStep0(94, 10)) return done();
  await build('telaio_mecc', -6, 12); await recipe(-6, 12, 'papiro'); await connect([-5, 10], [-6, 12]); await connect([-1, 3], [-6, 12]); if (!await waitStep0(95, 300)) return done();
  await build('telaio_pneuma', 6, -9); await recipe(6, -9, 'engramma'); if (!await waitStep0(96, 10)) return done();
  await connect([15, 5], [6, -9]); await connect([-6, 12], [6, -9]); await connect([15, 2], [6, -9]); if (!await waitStep0(97, 900)) return done();
  await look(6, -8, 0.85); await shot('p97_engramma');
  if (!await waitStep0(98, 300)) return done();
  await build('telaio_pneuma', 8, -9); await recipe(8, -9, 'sinapsi_quarzo'); await connect([9, 3], [8, -9]); await connect([17, 3], [8, -9]); await connect([-1, 10], [8, -9]);
  if (!await waitStep0(99, 900)) return done();
  await waitStep0(100, 900);
  await shot('p100_fine');
  await p.click('#b-fit'); await p.waitForTimeout(1500); await shot('p100_campo');
  done();
  global.__done = () => done();
  async function done() {
    if (REBORN) log('RINASCITA', JSON.stringify(await p.evaluate(() => { const A = window.__am, M = A.META, S = A.S; const r = { step: S.step, merito: A.meritNow(), semi: A.seedGain() };
      A.rebirth(); const cost = id => ({ mano: 10, vento: 8, memoria: 6 })[id] * Math.pow(2.5, M.gifts[id]);
      for (;;) { const id = ['mano', 'vento', 'memoria'].sort((a, b) => cost(a) - cost(b))[0]; if (M.seeds < cost(id)) break; M.seeds -= cost(id); M.gifts[id]++; }
      localStorage.setItem('anima_machinae_meta_v1', JSON.stringify(M)); return { ...r, rinascite: M.rebirths, grado: M.grade, doni: M.gifts, semiRestanti: M.seeds, ore: (M.playTime / 3600).toFixed(2), anzianita: M.senior }; })));
    try { log('guida:', JSON.stringify(await p.evaluate(() => ({ errori: window.__guida.errors, ultimo: window.__guida.lastError || '', consigli: window.__guida.log.length })))); } catch (e) {}
    log('errori JS:', errs.length ? errs : 'nessuno'); log('tempo simulato totale', simTime, 's'); await b.close(); }
})();
