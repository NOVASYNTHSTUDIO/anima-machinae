import sys
src=open('index.html',encoding='utf-8').read()
js=open('tools_eventi/eventi.js',encoding='utf-8').read()
css='''#clock { position: fixed; inset: 0; z-index: 9; display: flex; flex-direction: column; background: radial-gradient(ellipse at 50% 40%, #efe0bd 0%, #e3cfa4 55%, #c8ab72 100%); color: var(--sanguine); padding: max(8px, env(safe-area-inset-top)) 12px max(10px, env(safe-area-inset-bottom)); gap: 6px; }
#clock[hidden] { display: none; }
#clock h2 { margin: 0; font-family: var(--display); font-size: 1.7rem; }
#clock .ck-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
#ck-info { font-size: 0.92rem; line-height: 1.35; } #ck-info small { font-style: italic; opacity: 0.85; }
#ck-c { flex: 1; min-height: 0; width: 100%; touch-action: manipulation; }
#ck-hud { display: flex; align-items: center; gap: 10px; font-family: var(--display); font-size: 1.2rem; font-weight: 600; }
#ck-hud[hidden], #ck-menu[hidden] { display: none; }
#ck-hud .meter { flex: 1; height: 8px; border: 1px solid var(--sanguine); border-radius: 6px; overflow: hidden; } #ck-bar { display: block; height: 100%; background: var(--sanguine-soft); }
#ck-menu { display: flex; flex-direction: column; gap: 8px; max-width: 560px; margin: 0 auto; } #ck-msg { margin: 0; font-size: 0.95rem; line-height: 1.4; } #ck-msg small { font-style: italic; opacity: 0.85; }
#ck-go { font-size: 1.2rem; font-weight: 600; align-self: center; padding: 10px 24px; }
'''
html='''<div id="clock" hidden role="dialog" aria-labelledby="ck-h">
  <div class="ck-top"><h2 id="ck-h">⚙ L'Orologio Rotto</h2><button id="ck-x" class="pill">✕</button></div>
  <div id="ck-info"></div>
  <div id="ck-hud"><span id="ck-lvl"></span><span class="meter"><b id="ck-bar"></b></span><span id="ck-time"></span></div>
  <canvas id="ck-c"></canvas>
  <div id="ck-menu"><p id="ck-msg"></p><button id="ck-go" class="pill"></button></div>
</div>
'''
def rep(s,a,b):
    assert s.count(a)==1,a; return s.replace(a,b)
src=rep(src,'</style>',css+'</style>')
src=rep(src,'<div id="reborn" hidden',html+'<div id="reborn" hidden')
src=rep(src,'// ---------------- AVVIO: un foglio quasi vuoto','{\n'+js+'\n}\n// ---------------- AVVIO: un foglio quasi vuoto')
src=rep(src,'ventoMult = () => Math.pow(1.25, META.gifts.vento);','ventoMult = () => Math.pow(1.25, META.gifts.vento) * (1 + ((META.ev && META.ev.bonus && META.ev.bonus.energia) || 0));')
# prova privata: niente scritture nella classifica pubblica
src=rep(src,'  if (BOT || !AV.name || !navigator.onLine) return;','  if (BOT || !AV.name || !navigator.onLine || true) return; // PROVA EVENTI: non scrive nella classifica vera')
src=rep(src,'<title>VIBRANIAM ANIMA MACHINAE</title>','<title>Anima Machinae Prova Eventi</title>')
src=rep(src,'S.psiTarget = total * (inCyc.length ? 0.9 + 0.25 * work / inCyc.length : 1);','S.psiTarget = total * (inCyc.length ? 0.9 + 0.25 * work / inCyc.length : 1) * (1 + ((META.ev && META.ev.bonus && META.ev.bonus.spirito) || 0));')
src=rep(src,'Math.floor(Math.sqrt(meritNow()) / 5) * (S.step','Math.floor(Math.sqrt(meritNow()) / 5 * (1 + ((META.ev && META.ev.bonus && META.ev.bonus.semi) || 0))) * (S.step')
import os; os.makedirs('prova_eventi',exist_ok=True)
open('prova_eventi/index.html','w',encoding='utf-8').write(src)
