// Orynva service worker v36: lets the app open without internet.
// App files are saved on the phone and refreshed whenever you are online.
// Live data (Supabase) is never cached here; the app keeps its own saved copy.
const V = 'orynva-v36';
const SHELL = ['index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const EXTRA = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=IBM+Plex+Sans:wght@400;500;600&display=swap'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(V).then(async (c) => {
      await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
      await Promise.all(EXTRA.map(u => c.add(new Request(u, { mode: 'no-cors' })).catch(() => {})));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

function fetchWithTimeout(req, ms){
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(req).then(r => { clearTimeout(t); resolve(r); }, e => { clearTimeout(t); reject(e); });
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.hostname.endsWith('supabase.co')) return;            // live data: never cached

  if(req.mode === 'navigate'){                                  // the app page: newest when online, saved copy when not
    event.respondWith(
      fetchWithTimeout(req, 4000).then(res => {
        if(res && res.ok){ const copy = res.clone(); caches.open(V).then(c => c.put('index.html', copy)); }
        return res;
      }).catch(() => caches.match('index.html'))
    );
    return;
  }

  event.respondWith(                                            // everything else: saved copy first, refreshed in the background
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if(res && (res.ok || res.type === 'opaque')){ const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
