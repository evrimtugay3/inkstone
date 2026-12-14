// Only the offline message is cached. Lessons, credentials and notes always require the server.
const name='inkstone-offline-v1'
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.add('/offline.html')).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
  if(e.request.mode==='navigate' && e.request.method==='GET') e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')))
})
