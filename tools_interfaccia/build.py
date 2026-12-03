# ANTEPRIMA "interfaccia nuova + guida" (3/12/2026), SOLO in anteprima-interfaccia/.
# Parte dal gioco principale (cartella radice del sito) e aggiunge:
#  - interfaccia.css + guida.js (icone dei gruppi di comandi, obiettivo sempre in vista, guida con freccia)
#  - pochi agganci in index.html (aiuti esportati in window.__am, noindex)
# Non tocca il sito principale ne' le altre cartelle. Il salvataggio resta lo stesso (stesse chiavi e formato).
# Uso (dalla cartella del repo): python3 tools_interfaccia/build.py
import os, shutil

OUT = 'anteprima-interfaccia'
def rep(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)

os.makedirs(OUT, exist_ok=True)
for f in ['manifest.webmanifest', 'privacy.html', 'mappa.js', 'uscita.js', 'assistenza.js', 'rientro.js', 'salvataggio.js']:
    shutil.copy(f, os.path.join(OUT, f))
for d in ['icons', 'legal', 'torre']:
    shutil.copytree(d, os.path.join(OUT, d), dirs_exist_ok=True)
# uscita sul telefono: un sito non puo' chiudere l'app; niente "indietro" (mandava il gioco di lato), solo il messaggio
u = open(os.path.join(OUT, 'uscita.js'), encoding='utf-8').read()
u = rep(u, '      if (/Android/.test(navigator.userAgent) && matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) history.go(-history.length); // app Android: indietro fino all\'uscita\n', '')
u = rep(u, 'T("Ora puoi chiudere questa finestra.", "You can now close this window.")', '(/Android|iPhone|iPad|iPod/.test(navigator.userAgent) ? T("Puoi chiudere l\'app.", "You can now close the app.") : T("Ora puoi chiudere questa finestra.", "You can now close this window."))')
open(os.path.join(OUT, 'uscita.js'), 'w', encoding='utf-8').write(u)
for f in ['interfaccia.css', 'guida.js']:
    shutil.copy(os.path.join('tools_interfaccia', f), os.path.join(OUT, f))

src = open('index.html', encoding='utf-8').read()
src = rep(src, '<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">')
src = rep(src, '</style>\n', '</style>\n<link rel="stylesheet" href="interfaccia.css">\n')
# aiuti in piu' per la guida (solo lettura dello stato del gioco)
src = rep(src, 'goalProgress, PROG, GRID };', 'goalProgress, PROG, GRID, defOf, recipesOn, recipesFor, matOn, uiOn, isStorage, machineAt, EXTRACT, goalProgress0, linkedOut, key, partiRate, LANG, MAC }; // + aiuti per la guida (anteprima interfaccia)')
src = rep(src, '<script src="salvataggio.js" defer></script>', '<script src="salvataggio.js" defer></script>\n<script src="guida.js" defer></script>')
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(src)

# cache propria: cancella solo le SUE copie vecchie, mai quelle del gioco principale
sw = open('sw.js', encoding='utf-8').read()
import re
sw = re.sub(r'const VERSION = "[^"]+";', 'const VERSION = "am-interfaccia-1";', sw)
sw = rep(sw, 'ks.filter(k => k !== VERSION)', 'ks.filter(k => k !== VERSION && k.startsWith("am-interfaccia"))')
open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8').write(sw)
print('ok ->', OUT)
