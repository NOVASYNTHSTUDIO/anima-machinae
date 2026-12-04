const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const dir of ['', 'prova-lacerazioni/']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/' + dir); await p.waitForTimeout(2500);
    for (const t of ['Inizia la missione', 'Continua la missione']) { const x = p.getByText(t, { exact: true }); if (await x.count()) await x.first().click().catch(()=>{}); }
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const { S, place } = window.__am; S.step = 40; ['tears','parti','balance'].forEach(k => S.unlocked.ui.add(k)); S.unlocked.machines.add('annichilatore');
      S.balance = 1000; S.tears = []; for (let i = 0; i < 6; i++) S.tears.push({ x: 0, y: 0, t: 0, seed: i }); S.pools.parti = 0;
      const m = place('annichilatore', 2, 2, true); m.face = 0; window.__m = m;
      setInterval(() => { S.balance += 0.2; }, 100); }); // produzione del Recto simulata: +2 B al secondo
    const log = [];
    for (let s = 0; s < 6; s++) { await p.waitForTimeout(10000); log.push(await p.evaluate(() => { const S = window.__am.S; return `B=${Math.round(S.balance)} lacerazioni=${S.tears.length} π=${S.pools.parti.toFixed(2)} hint="${document.getElementById('hint').textContent.slice(0,60)}"`; })); }
    console.log(dir || 'SITO ATTUALE', '\n ' + log.join('\n '), errs);
    await p.close();
  }
  await b.close();
})();
