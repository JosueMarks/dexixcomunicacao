// ══════════════════════════════════════════════════════
// DEXIX — Service Worker v2.0
// ══════════════════════════════════════════════════════

const CACHE_NAME = 'dexix-cache-v2';

// Arquivos que ficam disponíveis OFFLINE
const CORE_FILES = [
  '/',
  '/index.html',
  '/manifest.json'
];

// ── INSTALAÇÃO ─────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_FILES).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

// ── ATIVAÇÃO: remove caches antigos ───────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ── FETCH: Cache primeiro, depois rede ────────────────
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        // Salva no cache apenas respostas válidas do próprio site
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Sem internet: mostra página offline para navegação
        if (event.request.destination === 'document') {
          return new Response(`
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>DEXIX — Offline</title>
              <style>
                * { margin:0; padding:0; box-sizing:border-box; }
                body {
                  font-family: sans-serif;
                  background: #020617;
                  color: #fff;
                  min-height: 100vh;
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  justify-content: center;
                  text-align: center;
                  padding: 24px;
                }
                .logo { font-size: 52px; font-weight: 900; color: #4ade80; letter-spacing: -0.04em; margin-bottom: 8px; }
                .icon { font-size: 56px; margin-bottom: 20px; }
                h2 { font-size: 18px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 10px; }
                p { color: #64748b; font-size: 14px; line-height: 1.7; max-width: 280px; }
                a {
                  margin-top: 28px;
                  display: inline-block;
                  padding: 14px 32px;
                  background: #4ade80;
                  color: #020617;
                  border-radius: 14px;
                  font-weight: 900;
                  font-size: 11px;
                  text-transform: uppercase;
                  letter-spacing: 0.2em;
                  text-decoration: none;
                }
              </style>
            </head>
            <body>
              <div class="icon">📡</div>
              <div class="logo">DEXIX</div>
              <h2>Você está offline</h2>
              <p>Verifique sua conexão com a internet e tente novamente.</p>
              <a href="/" onclick="location.reload()">Tentar novamente</a>
            </body>
            </html>
          `, { headers: { 'Content-Type': 'text/html' } });
        }
      });
    })
  );
});

// ── NOTIFICAÇÕES PUSH (pronto para uso futuro) ────────
self.addEventListener('push', (event) => {
  if (!event.data) return;
  const data = event.data.json();
  self.registration.showNotification(data.title || 'DEXIX', {
    body: data.body || 'Nova mensagem da DEXIX.',
    icon: 'https://placehold.co/192x192/020617/4ade80?text=DX',
    badge: 'https://placehold.co/72x72/020617/4ade80?text=DX',
    data: { url: data.url || '/' }
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data.url));
});
