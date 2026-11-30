/* Kuruma — funciona sem internet depois da primeira visita */
const VERSAO = "kuruma-v6";
const ARQUIVOS = ["./", "./index.html", "./manifest.webmanifest", "./kuruma-nuvem.js", "./firebase-config.js",
  "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png", "./privacidade.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Arquivos do próprio site: tenta a internet primeiro (pega atualizações) e cai no que está salvo se estiver offline.
   Login e banco de dados (Google/Firebase) não passam por aqui. */
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, {cache: "no-cache"}).then(r => { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
  );
});
