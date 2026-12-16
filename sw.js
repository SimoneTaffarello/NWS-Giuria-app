// NWS Giuria: cache per uso offline (app + librerie di lettura)
const C = 'nwsg-v0.13.9';
const CORE = ['./', 'index.html', 'manifest.json', 'icon.svg',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js'];
// cache: 'reload' scavalca la cache HTTP (GitHub Pages la tiene 10 minuti): la copia offline è sempre quella appena pubblicata
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (!e.request.url.startsWith(self.location.origin) && !e.request.url.includes('cdn.jsdelivr.net')) return;   // archivio online e accesso: sempre dalla rete
  // la pagina dell'app: prima dalla rete (sempre l'ultima versione), senza rete dalla copia salvata
  if (e.request.mode === 'navigate'){
    // rete lenta (campo di gara): dopo 4 secondi si apre la copia salvata
    const saved = () => caches.match('index.html').then(r => r || caches.match('./'));
    const net = fetch(e.request, {cache: 'no-cache'}).then(res => { if (res.ok){ const cp = res.clone(); caches.open(C).then(c => c.put('index.html', cp)); } return res; });
    e.respondWith(Promise.race([net, new Promise(ok => setTimeout(ok, 4000))]).then(r => r || saved()).catch(saved));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    if (res.ok && (e.request.url.startsWith(self.location.origin) || e.request.url.includes('cdn.jsdelivr.net'))) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
    return res; }).catch(() => caches.match('index.html'))));
});
