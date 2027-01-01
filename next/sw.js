/* K-OS opens with no internet, and always prefers the newest version when there is some */
const HOME = new URL('./', location).pathname, P = 'kos2-personal-' + HOME + '-', V = P + '20270102-070554'; // one saved copy per address
const OLD = x => '../' && /^kos2-personal-\d{8}-\d{6}$/.test(x), mine = c => [HOME, HOME + 'index.html'].includes(new URL(c.url).pathname);
addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.add(new Request('./', { cache: 'reload' })))); skipWaiting(); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => (x.startsWith(P) && x !== V) || OLD(x)).map(x => caches.delete(x)))).then(() => clients.claim())));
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
/* reminders. With K-OS in front of you it says it inside the page, otherwise as a notification. A tap opens the right place */
addEventListener('push', e => { let m = {}; try { m = e.data.json(); } catch (x) {} const t = String(m.t || 'K-OS').slice(0, 90); e.waitUntil((async () => {
  const W = await clients.matchAll({ type: 'window', includeUncontrolled: true }), v = W.find(c => mine(c) && c.visibilityState === 'visible' && c.focused); if (v && m.k !== 'try') return v.postMessage({ rem: m });
  await registration.showNotification(t, { body: String(m.b || ''), tag: String(m.k || 'kos'), icon: '../icon-192.png', badge: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAACn0lEQVR42u2dYY3DMAyFB6EQBqEQCqEQAqEQyqAQAmEQCqEQCmEQcps06X7stGm7+j07eZH8/87fXeznuPaplHKS8UxOEAABkAmAAMgEQABkAiAAn1q62XywDUa/7Gjws/5lPRLAWo4/s4Hzzze7Fvuzof8DogBYAc6/A+4E4NmmgjkDIwZ4B9CDnD+xgrB3ABvA+RdmFuQZwAIKup0APNsACrp9IesAjwDuf5E7AEDyIMQ8ArgAnL94UcLeAIwexVYrADqA2r0+VLUAkNTu4XWqWgAg1K5FiaQKAD3g6rkUp+VoDwCs1e7+X7FVM4A5gtiqFQBC7abi/EWMBQChdnMJ8CTJAmBdaNtKkDdhBoARcO+fBYCndkeU8yMCsC60zUjnRwNgrXZXtPMjAbBuKzEVWzUAsFa7PcP5UQBYq93Ecn4EANZtJZnpfO8AOuOrZ2Pd+1EAWKpdqNiKCMC60DZ6cL5XAItxyrl4cb5XANWJLQH4vfc7AeCd3pvzWwIweXR+KwCyV+e3AGDzeO+3AuDq9d4XAAGAnV1XkI84IADKhCTEkgDwzyAAyoxClKP3VsSZ1wcZ67fgVQBeA0A0Yi0C8BrA6ZE+Vp0ZeQdg3RlBfyeI0Jhl/REetUMiSmtiqrVsHak72joeZAF4DQARD/R9wBsnID7KTgLwflZpNeWKqF9JZgCETgC4Iwo2AeBPw80CwJ+QNQkAfzzlKADceGCWGdUCABEPTMoVNc2MQ8SDVQD48SALAL9RIAkAd6LK/QwCwB/efRYA3kC/QzKj2hc4IOKBFjg4iAeLAHDjwdeZUStrrBDx4KtyRSsAUIsdPn7IaQkAarXJR5lRSwCQe8UyCkCkZZ4ul3pqpaz2CQuATAAEQCYAAiATAAGQge0HNTUxUJfH5UAAAAAASUVORK5CYII=', vibrate: [60], timestamp: m.at || Date.now(), data: { u: m.u || '#' } }); })()); });
addEventListener('notificationclick', e => { e.notification.close(); const u = String((e.notification.data || {}).u || '#'); e.waitUntil((async () => {
  const W = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(mine); if (W[0]) { await W[0].focus().catch(() => {}); return W[0].postMessage({ go: u }); } return clients.openWindow('./' + (/^#[a-z]/.test(u) ? u : '')); })()); });
