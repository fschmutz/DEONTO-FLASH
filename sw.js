// Service worker : coque en cache, version.json toujours reseau.
const CACHE = 'deonto-flash-2026.12.26.1';

const COQUE = [
  './',
  './index.html',
  './404.html',
  './manifest.webmanifest',
  './css/app.css',
  './css/fonts.css',
  './js/app.js',
  './js/ui.js',
  './js/celebration.js',
  './js/store.js',
  './js/fsrs.js',
  './js/version.js',
  './js/recharger.js',
  './js/mode-fiches.js',
  './js/mode-oral.js',
  './js/mode-exercices.js',
  './js/qcm.js',
  './js/vue-progression.js',
  './js/data/index.js',
  './js/data/regles.js',
  './js/data/organisation.js',
  './js/data/exercice-a.js',
  './js/data/exercice-b.js',
  './js/data/structures.js',
  './js/data/honoraires.js',
  './js/data/responsabilite.js',
  './fonts/inter-latin-var.woff2',
  './fonts/spectral-latin-600.woff2',
  './fonts/spectral-latin-700.woff2',
  './fonts/dmmono-latin-500.woff2',
  './assets/favicon.png',
  './assets/apple-touch-icon.png',
  './assets/maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    // `reload` saute le cache du navigateur (Pages l'autorise 10 minutes) : sans lui, un
    // nouveau CACHE pourrait se remplir des fichiers de la version précédente et les garder.
    caches
      .open(CACHE)
      .then((c) => c.addAll(COQUE.map((chemin) => new Request(chemin, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    // Toutes les applications du site partagent une origine : keys() liste aussi leurs caches.
    caches
      .keys()
      .then((cles) => cles.filter((k) => k.startsWith('deonto-flash-') && k !== CACHE))
      .then((anciens) => Promise.all(anciens.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const requete = event.request;
  if (requete.method !== 'GET') return;
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(requete, { cache: 'no-store' }).catch(() => caches.match(requete)));
    return;
  }

  event.respondWith(
    caches.match(requete).then((trouve) => {
      if (trouve) return trouve;
      return fetch(requete, { cache: 'no-cache' })
        .then((reponse) => {
          if (reponse && reponse.ok) {
            const copie = reponse.clone();
            caches.open(CACHE).then((c) => c.put(requete, copie));
          }
          return reponse;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
