// 스본스도 서비스 워커 — 웹(https) 배포에서만 등록됩니다.
// 앱 파일(html·js·css)은 늘 새것을 먼저 받고(인터넷이 없으면 저장본), 큰 3D 데이터는 한 번 받으면 저장본을 씁니다.
// 버전이 바뀌면 3D 저장본도 새로 받습니다 (예: v1.3.0 근육·신경·혈관 교체).
const VERSION = 'v1.3.0';
const APP = `sbonsdo-app-${VERSION}`;
const DATA = `sbonsdo-data-${VERSION}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(['./', './index.html', './assets/app.js', './assets/style.css', './assets/book.js', './assets/anatomy/landmarks.js', './manifest.webmanifest'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('sbonsdo-app-') && k !== APP) || (k.startsWith('sbonsdo-data-') && k !== DATA)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const big = /\/assets\/(anatomy|figs)\//.test(url.pathname) && !url.pathname.endsWith('landmarks.js');
  if (big) {
    e.respondWith(caches.open(DATA).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }));
  } else {
    e.respondWith(fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(APP).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))));
  }
});
