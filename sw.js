// Trzyma pliki apki w telefonie, żeby otwierała się bez internetu.
// VERSION i FILES uzupełnia tools/wersja.py. Uruchom go po każdej zmianie plików.
const VERSION = 'e875f9d20e86';
const FILES = [
  './',
  'manifest.webmanifest',
  'vendor/firebase.js',
  'css/style.css',
  'css/talerze.css',
  'js/app.js',
  'js/chart.js',
  'js/cloud.js',
  'js/exercises.js',
  'js/firebase-config.js',
  'js/muscles.js',
  'js/progress.js',
  'js/pwa.js',
  'js/rest.js',
  'js/store.js',
  'js/talerze.js',
  'js/util.js',
  'js/views.js',
  'icons/180.png',
  'icons/192.png',
  'icons/512.png',
  'fonts/archivo-latin-ext.woff2',
  'fonts/archivo-latin.woff2',
  'fonts/archivo-tekst-latin-ext.woff2',
  'fonts/archivo-tekst-latin.woff2'
];
const PREFIX = 'plan-treningowy-', CACHE = PREFIX + VERSION;

// Nowa wersja pobiera się w całości, więc nigdy nie miesza się ze starą.
self.addEventListener('install', ev => ev.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', ev => ev.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', ev => { if (ev.data === 'aktualizuj') self.skipWaiting(); });
self.addEventListener('fetch', ev => {
  const { request: r } = ev;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // Firebase idzie zawsze przez sieć
  ev.respondWith(caches.open(CACHE).then(c => c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true })).then(hit => hit || fetch(r)));
});
