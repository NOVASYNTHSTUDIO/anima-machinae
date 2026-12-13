// 8/12 (utente): musiche dei gradi, simbolo del grado che ruota in 3D col Corteo solenne, crediti musicali.
// Solo audio e aspetto: nessuna regola del gioco cambia.
// - Una musica per grado (8 ordini, dai pezzi d'Arca), volume basso regolabile fino a muto, parte 10 s dopo l'intro,
//   entra e sfuma piano. Si spegne del tutto quando suona il Corteo solenne (Music di index.html, che non si tocca).
// - Popup col simbolo del grado: dopo l'intro e a ogni salita di grado, Corteo per almeno 8 s, poi dissolvenza.
// - Tondino col simbolo a sinistra della barra del grado (campagna.js).
// - Scritta dei crediti musicali nella schermata d'inizio.
// 8/12 (utente, 2a parte): tondino 🎵 in basso a sinistra sul foglio (dopo @) con finestra semplice e grande (muto + volume);
//   ogni brano parte al livello scelto (base 20%) e poi scende piano a metà (10%); fra un giro e l'altro 120 s di silenzio;
//   tocco sul tondino del grado = di nuovo il simbolo 3D del grado raggiunto; i popup del grado si chiudono con un tocco.
(() => {
  const a = window.__am; if (!a || !a.META || !window.gradoSVG) return;
  const EN = a.LANG === "en", T = (it, en) => EN ? en : it, $ = id => document.getElementById(id);
  const BOT = !!navigator.webdriver && !location.search.includes("umano");
  const ORD = ["Novizius Carbonis", "Artefix Rotarum", "Mechanicus Ventorum", "Ingegneriotronis", "Mastescientist", "Alchimagister Aetheris", "Filosofarca Temporis", "Illuminatus Lumenarca"];
  const TRACKS = [["grado1_zenit", "Zenit"], ["grado2_paese3", "Paese 3"], ["grado3_lago_incantato", "Lago incantato"], ["grado4_kalimba", "Kalimba"],
    ["grado5_sottofondo", "Sottofondo"], ["grado6_minimalist", "Minimalist"], ["grado7_arpa", "Arpa"], ["grado8_minimalista1", "Minimalista 1"]];
  const order = () => Math.max(0, Math.min(7, Math.floor((a.META.arkP || 0) / 1000)));
  const MB = window.__MUSICA_BASE || "musica/";
  const VOL_KEY = "am_musica_gradi_vol", SEEN_KEY = "am_grado_visto";
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  const css = document.createElement("style"); document.head.appendChild(css);
  css.textContent = `
#in-music{margin:.5em 0 0;font-size:.85rem;opacity:.8;font-style:italic}
#gp{position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(60,25,8,.82),rgba(20,8,2,.95));opacity:0;transition:opacity 1.2s;pointer-events:auto}
#gp.on{opacity:1}
#gp .box{position:relative;text-align:center;color:#f6e7c4;font-family:var(--display,Georgia,serif);padding:20px}
#gp .rays{position:absolute;left:50%;top:44%;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;background:repeating-conic-gradient(rgba(255,214,120,.22) 0 6deg,transparent 6deg 15deg);animation:gpr 14s linear infinite;-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);pointer-events:none}
@keyframes gpr{to{transform:rotate(360deg)}}
#gp .stage{width:min(220px,52vw);height:min(220px,52vw);margin:0 auto 18px;perspective:700px}
#gp .medal{position:relative;width:100%;height:100%;transform-style:preserve-3d;animation:gpin 1.4s cubic-bezier(.2,1.2,.4,1) both,gpspin 4.5s linear 1.4s infinite}
@keyframes gpin{from{transform:scale(.1) rotateX(10deg) rotateY(-540deg)}to{transform:scale(1) rotateX(10deg) rotateY(0)}}
@keyframes gpspin{from{transform:rotateX(10deg) rotateY(0)}to{transform:rotateX(10deg) rotateY(360deg)}}
#gp .ly{position:absolute;inset:0;border-radius:50%}
#gp .ly svg{position:absolute;inset:10%;width:80%;height:80%;overflow:visible}
#gp .face{background:radial-gradient(circle at 35% 30%,#fff3cf,#e9c77a 45%,#b8862f 80%,#7a4f14);box-shadow:inset 0 0 0 6px #c9963c,inset 0 0 0 9px #f3dc9a,inset 0 0 22px rgba(80,40,0,.6)}
#gp .back{background:#5e3a0c}
#gp h2{margin:0;font-size:1.05rem;letter-spacing:.3em;text-transform:uppercase;color:#f0c56a}
#gp h1{margin:.2em 0 .1em;font-size:2rem;color:#fff4d6;text-shadow:0 2px 8px #000}
#gp p{margin:0;font-style:italic;opacity:.9}
#gp .sp{position:absolute;width:6px;height:6px;border-radius:50%;background:#ffd98a;box-shadow:0 0 8px #ffcf6a;animation:gps 2.2s ease-out forwards}
@keyframes gps{to{transform:translate(var(--x),var(--y));opacity:0}}
#g-tond{position:fixed;top:4px;z-index:29;width:30px;height:30px;box-sizing:border-box;border-radius:50%;border:2px solid var(--cb,#8b2b14);background:rgba(250,242,222,.93);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
#g-tond svg{width:27px;height:27px}
#g-tond[hidden],#g-mus[hidden]{display:none!important}
#g-mus{position:fixed;z-index:60;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,360px);box-sizing:border-box;background:rgba(250,242,222,.99);border:3px solid var(--cb,#8b2b14);border-radius:18px;padding:16px 16px 18px;color:#5a1e0e;box-shadow:0 8px 28px rgba(60,30,10,.45);font:1.1rem/1.3 var(--display,Georgia,serif);text-align:center}
#g-mus .x{position:absolute;right:8px;top:8px;width:44px;height:44px;border-radius:50%;border:2px solid #8b2b14;background:#faf2de;color:#8b2b14;font:700 1.5rem/1 sans-serif;padding:0;cursor:pointer}
#g-mus b{display:block;font-size:1.5rem;margin:2px 50px 10px}
#g-mus .big{display:block;width:100%;min-height:76px;border-radius:16px;border:3px solid #8b2b14;font:700 1.45rem/1.1 var(--display,Georgia,serif);cursor:pointer;background:#2e7d32;color:#fff;border-color:#1f5e23}
#g-mus .big.off{background:#8b2b14;color:#fff4d6;border-color:#5a1e0e}
#g-mus .vl{font:700 2.2rem/1 var(--display,Georgia,serif);margin:16px 0 6px}
#g-mus .row{display:flex;align-items:center;gap:10px}
#g-mus .pm{flex:0 0 54px;height:54px;border-radius:50%;border:3px solid #8b2b14;background:#faf2de;color:#8b2b14;font:700 2rem/1 sans-serif;padding:0;cursor:pointer}
#g-mus input{flex:1;min-width:0;height:44px;margin:0;-webkit-appearance:none;appearance:none;background:transparent;cursor:pointer}
#g-mus input::-webkit-slider-runnable-track{height:14px;border-radius:7px;background:linear-gradient(90deg,#8b2b14 var(--p,20%),#d9c49a var(--p,20%));border:1px solid #5a1e0e}
#g-mus input::-moz-range-track{height:14px;border-radius:7px;background:#d9c49a;border:1px solid #5a1e0e}
#g-mus input::-moz-range-progress{height:14px;border-radius:7px;background:#8b2b14}
#g-mus input::-webkit-slider-thumb{-webkit-appearance:none;width:38px;height:38px;margin-top:-13px;border-radius:50%;background:#faf2de;border:4px solid #8b2b14;box-shadow:0 2px 6px rgba(0,0,0,.35)}
#g-mus input::-moz-range-thumb{width:32px;height:32px;border-radius:50%;background:#faf2de;border:4px solid #8b2b14}
#g-mus .tr{margin-top:12px;font-size:.9rem;font-style:italic;opacity:.85}
#g-mbtn{position:absolute;left:118px;bottom:calc(env(safe-area-inset-bottom,0px) + 9px);z-index:3;width:32px;height:32px;min-width:0;padding:0;border-radius:50%;display:grid;place-items:center;box-shadow:0 1px 6px rgba(60,30,10,.25);font:700 17px/1 Georgia,serif}
#g-mbtn.muto{opacity:.75;text-decoration:line-through}
#gp{cursor:pointer}`;

  // ---------- crediti musicali nella schermata d'inizio ----------
  { const lg = $("in-legal"); if (lg) { const p = document.createElement("p"); p.id = "in-music";
    p.textContent = T("Composizioni musicali di Christian Brogi - depositate SIAE - 1992/2026", "Music composed by Christian Brogi - registered with SIAE - 1992/2026");
    lg.insertAdjacentElement("afterend", p); } }

  const introOn = () => { const i = $("intro"); return !!(i && !i.hidden && !i.classList.contains("out")); };
  const corteo = () => { try { return !!(a.Music && a.Music.playing); } catch (e) { return false; } };
  const shown = id => { const e = $(id); return !!(e && !e.hidden); };

  // ---------- MUSICA DEI GRADI ----------
  let vol = Math.max(0, Math.min(1, parseFloat(lsGet(VOL_KEY, "0.2")))); if (!isFinite(vol)) vol = 0.2;
  if (lsGet(VOL_KEY, "") === "0.25") vol = 0.2; // il vecchio valore iniziale 25% diventa il nuovo 20%
  const au = new Audio(); au.loop = false; au.preload = "none"; au.volume = 0;
  let cur = -1, gain = 0, restUntil = 0, playSince = 0, wantPlay = false, lastT = performance.now();
  const IN_SEC = 6, OUT_SEC = 4; // entrata e uscita lente
  const REST_MS = 120000; // utente: almeno 120 s di silenzio prima di ripetere il brano
  // utente: parte al volume scelto (base 20%), dopo 20 s scende piano in 20 s fino a metà (10%)
  const dip = () => { const t = au.currentTime || 0; return t < 20 ? 1 : t < 40 ? 1 - 0.5 * (t - 20) / 20 : 0.5; };
  au.addEventListener("ended", () => { restUntil = performance.now() + REST_MS; gain = 0; au.volume = 0; try { au.currentTime = 0; } catch (e) {} });
  function setTrack(o) { if (o === cur) return; cur = o; au.src = MB + TRACKS[o][0] + ".mp3"; gain = 0; au.volume = 0; restUntil = 0; }
  function musicTick() {
    const now = performance.now(), dt = Math.min(0.5, (now - lastT) / 1000); lastT = now;
    const game = !introOn() && !document.hidden && !shown("tab-off");
    if (!game) playSince = 0; else if (!playSince) playSince = now;
    const quiet = corteo() || !!$("gp"); // il Corteo solenne ha sempre la precedenza
    const o = order();
    const ok = !BOT && game && !quiet && vol > 0 && playSince && now - playSince >= 10000 && now >= restUntil;
    if (o !== cur) { if (gain > 0.01 && !au.paused) { gain = Math.max(0, gain - dt / OUT_SEC); au.volume = gain * vol * dip(); return; } setTrack(o); }
    if (ok) { if (au.paused) { wantPlay = true; au.play().then(() => { wantPlay = false; }).catch(() => {}); } gain = Math.min(1, gain + dt / IN_SEC); }
    else { gain = Math.max(0, gain - dt / (quiet ? 2.5 : OUT_SEC)); if (gain <= 0 && !au.paused) au.pause(); }
    au.volume = Math.max(0, Math.min(1, gain * vol * dip()));
  }
  setInterval(musicTick, 100);
  window.__musicaGradi = { au, get gain() { return gain; }, get vol() { return vol; }, get track() { return cur; }, get rest() { return Math.max(0, restUntil - performance.now()); } }; // per prove
  // se il browser ha bloccato l'avvio, riprova al primo tocco
  window.addEventListener("pointerdown", () => { if (wantPlay && au.paused && gain > 0) au.play().catch(() => {}); }, { capture: true });

  // pulsante "Musica" nella scheda Comandi, subito dopo "Suono"
  const mb = document.createElement("button"); mb.id = "b-musica"; mb.type = "button";
  const mLabel = () => { mb.textContent = vol > 0 ? T("🎵 Musica", "🎵 Music") + " " + Math.round(vol * 100) + "%" : T("🎵 Musica: muta", "🎵 Music: muted"); mb.classList.toggle("on", vol > 0); };
  mLabel(); const sb = $("b-sound"); if (sb) sb.insertAdjacentElement("afterend", mb);
  // finestra della musica: semplice e GRANDE (utente: non legge bene senza occhiali)
  const mp = document.createElement("div"); mp.id = "g-mus"; mp.hidden = true; document.body.appendChild(mp);
  mp.innerHTML = `<button class="x" aria-label="${T("Chiudi", "Close")}">✕</button><b>🎵 ${T("Musica", "Music")}</b>
<button class="big mute"></button><div class="vl"></div>
<div class="row"><button class="pm minus" aria-label="${T("Più piano", "Softer")}">−</button><input type="range" min="0" max="100" step="5" aria-label="${T("Volume musica", "Music volume")}"><button class="pm plus" aria-label="${T("Più forte", "Louder")}">+</button></div>
<div class="tr"></div>`;
  const rng = mp.querySelector("input"), mute = mp.querySelector(".mute"), tr = mp.querySelector(".tr"), vl = mp.querySelector(".vl");
  const rb = document.createElement("button"); rb.id = "g-mbtn"; rb.type = "button"; rb.textContent = "🎵";
  rb.setAttribute("aria-label", T("Musica", "Music"));
  let before = vol || 0.2;
  const mFill = () => { const pc = Math.round(vol * 100); rng.value = pc; rng.style.setProperty("--p", pc + "%");
    mute.textContent = vol > 0 ? T("🔊 Musica accesa", "🔊 Music on") : T("🔇 Musica spenta", "🔇 Music off"); mute.classList.toggle("off", vol === 0);
    vl.textContent = T("Volume ", "Volume ") + pc + "%";
    tr.textContent = T("Brano del grado ", "Rank track ") + (order() + 1) + ": «" + TRACKS[order()][1] + "»"; mLabel();
    rb.classList.toggle("muto", vol === 0); };
  const setVol = v => { vol = Math.round(Math.max(0, Math.min(1, v)) * 20) / 20; if (vol > 0) before = vol; lsSet(VOL_KEY, String(vol)); au.volume = gain * vol * dip(); mFill(); };
  rng.addEventListener("input", () => setVol(rng.value / 100));
  mute.onclick = e => { e.stopPropagation(); setVol(vol > 0 ? 0 : before); };
  mp.querySelector(".minus").onclick = e => { e.stopPropagation(); setVol(vol - 0.05); };
  mp.querySelector(".plus").onclick = e => { e.stopPropagation(); setVol(vol + 0.05); };
  mp.querySelector(".x").onclick = e => { e.stopPropagation(); mp.hidden = true; };
  mp.addEventListener("pointerdown", e => e.stopPropagation()); mp.addEventListener("click", e => e.stopPropagation());
  const toggle = e => { e.stopPropagation(); mFill(); mp.hidden = !mp.hidden; };
  mb.addEventListener("click", toggle);
  rb.addEventListener("click", toggle);
  // tondino 🎵 in basso a sinistra sul foglio, subito dopo @ (Mappa, Torre, @, 🎵): nessun altro pulsante si sposta
  const putRb = () => { if (rb.isConnected) return; const host = (document.getElementById("mp-btn") || {}).parentElement; if (host) { host.appendChild(rb); mFill(); } else setTimeout(putRb, 500); };
  setTimeout(putRb, 600);

  // ---------- POPUP DEL GRADO (simbolo che ruota in 3D + Corteo solenne) ----------
  const SHOW_MS = 9000; // il Corteo suona sotto almeno 8 s, poi dissolvenza
  function popup(i, isNew) {
    const old = $("gp"); if (old) old.remove();
    const d = document.createElement("div"); d.id = "gp";
    const svgF = window.gradoSVG(i, { relief: 1, plate: false, w: 3.6, k: 1.2 }), svgB = window.gradoSVG(i, { ink: "#3d2004", w: 3 });
    let ly = ""; const N = 14; for (let k = N; k >= 1; k--) ly += `<div class="ly back" style="transform:translateZ(${-k * 1.4}px);filter:brightness(${0.7 + 0.3 * (N - k) / N})"></div>`;
    let rl = ""; for (let k = 0; k < 5; k++) rl += `<div class="ly" style="transform:translateZ(${k * 1.6 + 1}px)">${k < 4 ? svgB : svgF}</div>`;
    d.innerHTML = `<div class="box"><div class="rays"></div><div class="stage"><div class="medal">${ly}<div class="ly face"></div>${rl}</div></div>
<h2>${isNew ? T("Nuovo grado", "New rank") : T("Il tuo grado", "Your rank")}</h2><h1>${ORD[i]}</h1><p>${T("Grado", "Rank")} ${i + 1} ${T("di", "of")} 8</p></div>`;
    document.body.appendChild(d); requestAnimationFrame(() => d.classList.add("on"));
    const box = d.querySelector(".box");
    setTimeout(() => { for (let k = 0; k < 40; k++) { const s = document.createElement("i"); s.className = "sp"; const g = Math.random() * 6.28, r = 120 + Math.random() * 180;
      s.style.cssText = `left:50%;top:40%;--x:${Math.cos(g) * r}px;--y:${Math.sin(g) * r}px;animation-delay:${Math.random() * .4}s`; box.appendChild(s); } }, 1600);
    try { a.Music && a.Music.play(SHOW_MS / 1000); } catch (e) {} // Corteo solenne: poi sfuma da solo (Music.fade)
    let closed = false;
    const close = fast => { if (closed) return; closed = true; d.classList.remove("on"); setTimeout(() => d.remove(), fast ? 600 : 1300);
      if (fast) { try { a.Music && a.Music.fade(2); } catch (e) {} } };
    d.addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); close(true); }); // un tocco chiude
    d.addEventListener("click", e => e.stopPropagation());
    setTimeout(() => close(false), SHOW_MS);
  }
  window.gradoPopup = i => popup(i, false); // per prove

  let seen = parseInt(lsGet(SEEN_KEY, "-1"), 10); if (!isFinite(seen)) seen = -1;
  let afterIntro = false, wasIntro = true, pending = null;
  function popTick() {
    const inIntro = introOn();
    if (wasIntro && !inIntro) { wasIntro = false; afterIntro = true; } // fine dell'intro: nuova partita
    if (inIntro) wasIntro = true;
    const o = order();
    if (seen < 0) { seen = o; lsSet(SEEN_KEY, String(o)); }
    if (o > seen) { pending = { i: o, isNew: true }; seen = o; lsSet(SEEN_KEY, String(o)); afterIntro = false; }
    else if (afterIntro && !pending) { pending = { i: o, isNew: false }; afterIntro = false; }
    if (o < seen) { seen = o; lsSet(SEEN_KEY, String(o)); }
    if (!pending || BOT) { if (BOT) pending = null; return; }
    // aspetta che il giocatore sia davvero sul foglio: niente intro, nome avatar, vista dell'Arca o altre finestre grandi
    if (inIntro || shown("avatar") || shown("arkview") || shown("tab-off") || $("gp") || document.hidden) return;
    const p = pending; pending = null; setTimeout(() => popup(p.i, p.isNew), 700);
  }
  setInterval(popTick, 400);

  // ---------- TONDINO del grado a sinistra della barra in alto ----------
  const td = document.createElement("button"); td.id = "g-tond"; td.type = "button"; td.hidden = true; td.setAttribute("aria-label", T("Grado", "Rank")); document.body.appendChild(td);
  let tdO = -1;
  td.addEventListener("click", e => { e.stopPropagation(); if (!$("gp")) popup(order(), false); }); // 8/12 utente: tocco = di nuovo il simbolo 3D del grado raggiunto
  function tondTick() {
    const b = $("c-bar"); if (!b || b.hidden || introOn()) { td.hidden = true; return; }
    const r = b.getBoundingClientRect(); if (!r.width) { td.hidden = true; return; }
    td.hidden = false; const o = order();
    if (o !== tdO) { tdO = o; td.innerHTML = window.gradoSVG(o, { relief: 1, w: 5, k: .6, plate: false }); td.title = ORD[o]; }
    const L = Math.max(4, r.left - 10 - 30) + "px", Tp = r.top + "px"; if (td.style.left !== L) td.style.left = L; if (td.style.top !== Tp) td.style.top = Tp;
  }
  setInterval(tondTick, 250); window.addEventListener("resize", tondTick);
})();
