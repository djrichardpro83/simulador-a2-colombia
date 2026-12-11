const CACHE_NAME = "simulador-a2-colombia-v6-blindado";
const ASSETS = [
  "./",
  "./index.html",
  "./icon.svg",
  "./css/styles.css",
  "./js/signals.js",
  "./js/app.js",
  "./data/legal_questions.json",
  "./data/legal_questions.js",
  "./data/professor_questions.json",
  "./data/professor_questions.js",
  "./data/questions.json",
  "./data/questions.js",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && event.request.method === "GET") {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
