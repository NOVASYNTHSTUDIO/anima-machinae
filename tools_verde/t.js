const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/prova-verde/'); await p.waitForTimeout(2500);
  for (const t of ['Inizia la missione', 'Continua la missione']) { const x = p.getByText(t, { exact: true }); if (await x.count()) { await x.first().click().catch(()=>{}); } }
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const { S, place, link, markOf, spentOf, refundOf, machinesDef } = window.__am; const GRID = 0;
    S.step = 80; for (const d of Object.keys(machinesDef)) S.unlocked.machines.add(d); S.pools.parti = 5000;
    const out = {};
    const mk = (t, x, y, rec) => { const m = place(t, x, y); if (m && rec) m.recipe = rec; return m; };
    const a = mk("banco_lito", 0, 1, "sensore"), f = mk("forno", 1, 1, "ferro"), v = mk("avvolgitrice", 2, 1, "condensatore"), z = mk("assemblatore", 0, 2, "modulo_strutturale"), o = mk("assemblatore", 1, 2, "orologeria");
    link(f.uid, v.uid); link(f.uid, a.uid); link(f.uid, o.uid);

    out.marks = [a, f, v, z, o].map(m => m.type + ":" + m.recipe + "=" + markOf(m));
    out.spentBefore = spentOf(f); const f0 = f; const f2 = mk("forno", 3, 1, "ferro"); { const f = f2; S.selected = f.uid; const p0 = S.pools.parti; document.getElementById("b-up").onclick(); out.upPaid = p0 - S.pools.parti; out.spentAfter = f.spent;
    const p1 = S.pools.parti; const exp = refundOf(f); document.getElementById("b-del").onclick(); out.refund = S.pools.parti - p1; out.exp = exp; }
    const old = mk("tornio", 3, 3, "ingranaggio"); delete old.spent; old.level = 3; out.oldEstimate = spentOf(old);
    return out;
  });
  console.log(JSON.stringify(r), errs);
  await p.evaluate(() => window.__am.stopCam && 0);
  await p.waitForTimeout(1500); await p.click('#leg-dot'); await p.waitForTimeout(400);
  await p.screenshot({ path: '/tmp/pc.png' }); await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/tel.png' });
  await b.close();
})();
