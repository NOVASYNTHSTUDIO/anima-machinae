# PUBBLICA l'interfaccia nuova + guida sul sito principale (3/12/2026, col "pubblica" esplicito dell'utente).
# Prima salva index.html, sw.js e uscita.js attuali in una cartella NUOVA; non cancella nulla.
# Salvataggi invariati (stesse chiavi e formato). Uso: python3 tools_interfaccia/pubblica.py
import os, re, shutil
BK = 'versione_precedente_2026-12-03_prima_interfaccia'
def rep(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)
assert not os.path.exists(BK), 'copia gia presente: non sovrascrivo'
os.makedirs(BK)
for f in ['index.html', 'sw.js', 'uscita.js']:
    shutil.copy(f, os.path.join(BK, f))
src = open('index.html', encoding='utf-8').read()
src = rep(src, '</style>\n', '</style>\n<link rel="stylesheet" href="interfaccia.css">\n')
src = rep(src, 'goalProgress, PROG, GRID };', 'goalProgress, PROG, GRID, defOf, recipesOn, recipesFor, matOn, uiOn, isStorage, machineAt, EXTRACT, goalProgress0, linkedOut, key, partiRate, LANG, MAC }; // + aiuti per la guida (interfaccia 3/12)')
src = rep(src, '<script src="salvataggio.js" defer></script>', '<script src="salvataggio.js" defer></script>\n<script src="guida.js" defer></script>')
open('index.html', 'w', encoding='utf-8').write(src)
for f in ['interfaccia.css', 'guida.js']:
    shutil.copy(os.path.join('tools_interfaccia', f), f)
shutil.copy(os.path.join('anteprima-interfaccia', 'uscita.js'), 'uscita.js')
sw = open('sw.js', encoding='utf-8').read()
m = re.search(r'const VERSION = "am-(\d+)";', sw); sw = sw.replace(m.group(0), 'const VERSION = "am-%d";' % (int(m.group(1)) + 1))
open('sw.js', 'w', encoding='utf-8').write(sw)
print('pubblicato; copia in', BK)
