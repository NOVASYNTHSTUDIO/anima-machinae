// Prova della GUIDA: un "giocatore" che fa SOLO quello che dice la guida (tocca la freccia, preme il pulsante che lampeggia,
// trascina dove indica il nastro), finche' arriva all'obiettivo MAX. Se la guida porta fuori strada, si ferma e lo scrive.
// Uso: node tools_interfaccia/segui_guida.js URL [MAX=15] [cartella_screenshot] [larghezza] [altezza]
const { chromium } = require('playwright');
(async () => {
  const [URL, MAX = '15', SHOTS = '', W = '390', H = '844'] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +W, height: +H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1500);
  if (process.env.MINI) await p.click('#b-shrink'); // pannelli ridotti
  const run = s => p.evaluate(s => { for (let i = 0; i < s * 10; i++) window.__am.tick(0.1); }, s);
  let lastStep = -1, same = 0, lastTxt = '', actions = 0, sim = 0;
  for (let it = 0; it < 3000; it++) {
    const st = await p.evaluate(() => ({ step: window.__am.S.step, act: window.__guida.act, txt: (document.querySelector('#coach .c-txt') || {}).textContent, err: window.__guida.errors }));
    if (st.step >= +MAX) { console.log('ARRIVATO a', st.step, 'azioni', actions, 'tempo simulato', sim); break; }
    if (st.step !== lastStep) { console.log(`--- obiettivo ${st.step + 1}`); lastStep = st.step; same = 0; if (SHOTS) await p.screenshot({ path: `${SHOTS}/g${String(st.step + 1).padStart(2, '0')}.png` }); }
    if (st.txt !== lastTxt) { console.log('   guida:', st.txt, '|', st.act && st.act.kind); lastTxt = st.txt; same = 0; } else same++;
    if (same > +(process.env.PAZIENZA || 150)) { console.log('BLOCCATO: la guida ripete', st.txt); console.log(await p.evaluate(() => [...window.__am.S.machines.values()].map(m => m.type + '@' + m.x + ',' + m.y + ' f=' + m.face + ' t=' + m.tau + ' n=' + m.level + ' pr=' + (+m.progress).toFixed(2) + ' r=' + m.recipe + ' [' + m.idle + '] in=' + JSON.stringify(m.bin)).join('\n') + '\nnastri ' + JSON.stringify(window.__am.S.links.map(l => [l.from, l.to])) + '\nS.face=' + window.__am.S.face + ' debt=' + window.__am.S.debt + ' counts acc=' + window.__am.S.counts.acciaio + ' base=' + window.__am.S.stepBase.acciaio + '\nobiettivo ' + document.getElementById('g-prog').textContent)); if (SHOTS) await p.screenshot({ path: `${SHOTS}/bloccato.png` }); break; }
    const a = st.act || {};
    if (a.kind === 'off') { await p.click('#tab-help', { force: true }).catch(() => {}); }
    else if (a.kind === 'el') { const ok = await p.evaluate(() => { const e = [...document.querySelectorAll('.c-pulse')].find(x => x.id !== 'tab-help'); if (!e) return false; if (e.tagName === 'SELECT') return 'select'; return e.id || e.className || 'x'; });
      if (ok === 'select') { // sceglie la ricetta scritta nel fumetto
        const r = await p.evaluate(() => { const t = document.querySelector('#coach .c-txt').textContent, sel = document.getElementById('p-recipe'); const o = [...sel.options].find(o => t.includes('«' + o.textContent.split('   ')[0].trim() + '»')); return o ? o.value : null; });
        if (r) { await p.selectOption('#p-recipe', r); actions++; } }
      else if (ok) { await p.click('.c-pulse:not(#tab-help)', { timeout: 3000, force: true }).catch(e => console.log('   !! clic fallito', ok, String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 200))); actions++; } }
    else if (a.kind === 'cell') { await p.waitForTimeout(700); const q = await p.evaluate(() => window.__guida.act); if (q.kind === 'cell') { await p.mouse.click(q.x, q.y); actions++; } }
    else if (a.kind === 'drag') { await p.waitForTimeout(700); const q = await p.evaluate(() => window.__guida.act); if (q.kind === 'drag') { await p.mouse.move(q.x1, q.y1); await p.mouse.down(); for (let i = 1; i <= 10; i++) await p.mouse.move(q.x1 + (q.x2 - q.x1) * i / 10, q.y1 + (q.y2 - q.y1) * i / 10); await p.mouse.up(); actions++; } }
    const dt = ['wait', 'none', 'off'].includes(a.kind) ? 10 : 2; await run(dt); sim += dt; await p.waitForTimeout(120);
  }
  const g = await p.evaluate(() => ({ e: window.__guida.errors, le: window.__guida.lastError }));
  console.log('errori guida:', g.e, g.le || '', '| errori JS:', errs.length ? errs.slice(0, 5).join(' / ') : 'nessuno');
  await b.close();
})();
