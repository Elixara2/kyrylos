/* K-OS opens with no internet, and always prefers the newest version when there is some */
const P = 'kos2-personal-', V = P + '20270101-112925', HOME = new URL('./', location).pathname;
addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.add(new Request('./', { cache: 'reload' })))); skipWaiting(); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(P) && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
const saved = () => caches.open(V).then(c => c.match('./'));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.mode !== 'navigate' || u.origin !== location.origin || (u.pathname !== HOME && u.pathname !== HOME + 'index.html')) return;
  const net = fetch(e.request);
  e.waitUntil(net.then(r => { if (r.ok) { const c = r.clone(); return caches.open(V).then(x => x.put('./', c)); } }).catch(() => {}));
  const live = net.then(r => r.ok ? r : saved().then(s => s || r), () => saved().then(s => s || Response.error()));
  // very slow internet: show the saved copy after 3.5 s. Not while fetching an update (?v=), that one waits for the new version
  const slow = new Promise(ok => setTimeout(ok, 3500)).then(saved).then(s => s || live);
  e.respondWith(/[?&]v=/.test(u.search) ? live : Promise.race([live, slow]));
});
