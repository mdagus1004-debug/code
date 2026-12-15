// sw.js - Service Worker untuk Koding Kamu
// Gunanya: simpan file di HP, biar kalau offline tetap bisa dibuka
const CACHE_NAME = "koding-kamu-v1";
const FILE_YANG_DISIMPAN = [
  "./",
  "./index.html",
  "./manifest.json",
  "./app.js",
  "./error.js",
  "./proyek.js",
  "./ai.js",
  "./worker.js",
  "./icon-192.png",
  "./icon-512.png"
];

// 1. Pas pertama install, simpan semua file di atas ke HP
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(FILE_YANG_DISIMPAN);
    }).catch(() => {})
  );
  self.skipWaiting();
});

// 2. Pas ada versi baru, hapus cache lama
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((k) => {
        if (k !== CACHE_NAME) return caches.delete(k);
      }));
    })
  );
  self.clients.claim();
});

// 3. Pas user buka aplikasi, ambil dari HP dulu (cepat), kalau tidak ada baru dari internet
self.addEventListener("fetch", (e) => {
  // Jangan cache request ke backend / CDN, itu harus selalu baru
  if (e.request.url.includes("onrender.com") || e.request.url.includes("cdn.jsdelivr.net")) {
    return;
  }
  
  e.respondWith(
    caches.match(e.request).then((dariCache) => {
      return dariCache || fetch(e.request).then((dariInternet) => {
        let salinan = dariInternet.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, salinan));
        return dariInternet;
      }).catch(() => {
        if (e.request.mode === "navigate") return caches.match("./index.html");
      });
    })
  );
});
