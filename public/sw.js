// CONQUER FIT — service worker: instalação, notificações e página offline simples.
// Dados do sistema NUNCA ficam em cache (sempre busca o mais recente).
const VERSION = 'cf-v2'
const OFFLINE = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Sem conexão</title><body style="margin:0;background:#080808;color:#fff;font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px"><div><h1 style="color:#C6A45C;font-size:22px">Sem conexão</h1><p style="color:#B8B8B8">Conecte-se à internet para continuar seu treino.</p><button onclick="location.reload()" style="margin-top:12px;padding:12px 24px;border:0;border-radius:999px;background:#C6A45C;font-weight:700">Tentar de novo</button></div>`
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method === 'GET' && r.mode === 'navigate') {
    e.respondWith(fetch(r).catch(() => new Response(OFFLINE, { headers: { 'content-type': 'text/html; charset=utf-8' } })))
  }
})
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { title: 'CONQUER FIT', body: e.data ? e.data.text() : '' } }
  e.waitUntil(self.registration.showNotification(d.title || 'CONQUER FIT', {
    body: d.body || '', icon: '/icons/icon-192.png', badge: '/icons/favicon-64.png', data: { url: d.url || '/avisos' }, tag: d.tag || undefined,
  }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/'
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) { c.navigate(url); return c.focus() }
    return self.clients.openWindow(url)
  }))
})
