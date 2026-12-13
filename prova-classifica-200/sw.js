// Anima Machinae: il gioco funziona anche senza rete.
// Strategia "prima la rete": online si scarica sempre l'ultima versione del sito
// (cosi' le app Microsoft/Android vedono subito gli aggiornamenti); offline si usa la copia salvata.
// I salvataggi (localStorage) non vengono mai toccati.
const VERSION = "am-67-prova200";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const mine = req.url.startsWith(self.location.origin);
  // Musiche dei gradi (mp3 grandi, richieste a pezzi): le gestisce il browser, niente copia nella cache dell'app.
  if (mine && (req.headers.has("range") || req.url.includes("/musica/") || req.url.includes("/kaori/video/") || /\.mp4(\?|$)/.test(req.url))) return; // 12/12: video di Kaori solo quando servono, mai nella cache
  if (!mine) {
    // Font esterni: copia salvata se c'e', altrimenti rete.
    if (req.url.includes("fonts.g")) e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; })));
    return;
  }
  e.respondWith(fetch(req, { cache: "no-cache" }).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return r;
  }).catch(() => caches.match(req).then(hit => hit || (req.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
