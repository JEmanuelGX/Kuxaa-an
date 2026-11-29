const CACHE_ESTATICO = 'kuxaan-static-v10';
const CACHE_DINAMICO = 'kuxaan-runtime-v10';

const RECURSOS_LOCALES = [
    './',
    './index.html',
    './productor.html',
    './admin.html',
    './trazabilidad.html',
    './css/styles.css',
    './css/productor.css',
    './css/admin.css',
    './css/trazabilidad.css',
    './js/data.js',
    './js/app.js',
    './js/productor.js',
    './js/admin.js',
    './js/trazabilidad.js',
    './js/mapa-ruta.js',
    './js/finanzas-admin.js',
    './js/roles-demo.js',
    './img/favicon.svg',
    './img/logo-kuxaan.jpg',
    './img/hero-campo.jpg',
    './img/miel-melipona.jpg',
    './img/miel-multiflora.jpg',
    './img/calabaza-local.jpg',
    './img/canasta-hortalizas.jpg',
    './js/auth-demo.js'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_ESTATICO).then(async cache => {
            // Promise.allSettled evita que una imagen opcional faltante aborte todo el modo offline
            await Promise.allSettled(
                RECURSOS_LOCALES.map(url =>
                    cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
                )
            );
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(claves =>
            Promise.all(
                claves
                    .filter(nombre => nombre !== CACHE_ESTATICO && nombre !== CACHE_DINAMICO)
                    .map(nombre => caches.delete(nombre))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    // El enrutamiento OSRM ya tiene caché propio en localStorage con timeout
    if (url.hostname.includes('router.project-osrm.org')) return;

    // 1. Navegación entre páginas HTML (incluye ?lote=LOTE-01 con ignoreSearch)
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then(respuesta => {
                    const copia = respuesta.clone();
                    caches.open(CACHE_DINAMICO).then(cache => cache.put(request, copia));
                    return respuesta;
                })
                .catch(async () => {
                    const enCache = await caches.match(request, { ignoreSearch: true });
                    return enCache || caches.match('./index.html');
                })
        );
        return;
    }

    // 2. Archivos locales del proyecto: Network-First para recibir cambios al estar en línea
    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(request)
                .then(respuesta => {
                    if (respuesta && respuesta.status === 200) {
                        const copia = respuesta.clone();
                        caches.open(CACHE_ESTATICO).then(cache => cache.put(request, copia));
                    }
                    return respuesta;
                })
                .catch(() => caches.match(request, { ignoreSearch: true }))
        );
        return;
    }

    // 3. Librerías CDN, fuentes y teselas de mapa: Cache-First con actualización en segundo plano
    event.respondWith(
        caches.match(request).then(enCache => {
            const peticionRed = fetch(request)
                .then(respuesta => {
                    if (respuesta && (respuesta.status === 200 || respuesta.type === 'opaque')) {
                        const copia = respuesta.clone();
                        caches.open(CACHE_DINAMICO).then(cache => cache.put(request, copia));
                    }
                    return respuesta;
                })
                .catch(() => enCache);

            return enCache || peticionRed;
        })
    );
});