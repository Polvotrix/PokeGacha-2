// Siempre intenta la versión nueva; la copia guardada solo se usa sin conexión
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
        const copia = res.clone();
        if (res.ok) caches.open('pokegacha').then(c => c.put(e.request, copia));
        return res;
    }).catch(() => caches.match(e.request)));
});
