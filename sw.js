/* ELANCIA_M 서비스 워커 — 오프라인 우선 캐시 (el-v14: 수집품도감 2,081건 · 사진 562장 · 펫 51 · 탈것 36 · 내정보 엑셀 체크리스트 · 석판 축복 시뮬레이터 시뮬레이터 탭 통합) */
const CACHE = 'el-v14';
const ASSETS = [
  './', './index.html', './css/style.css',
  './js/data.js', './js/mapdata.js', './js/sim.js', './js/sim-enh.js', './js/collxlsx.js', './js/notices.js', './js/app.js',
  './manifest.webmanifest', './icons/icon.svg',
  './images/hero-forest.jpg', './images/map-world.jpg', './images/map-lorancia.jpg', './images/map-epiloria.jpg', './images/map-sernica.jpg'
];

self.addEventListener('install', (e) => {
  // 같은 캐시 이름을 유지하는 재배포도 설치 때 최신 파일로 덮어쓰도록 HTTP 캐시를 건너뛰고 받는다
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => fetch(new Request(u, { cache: 'reload' }))
        .then((r) => { if (r && r.ok) return c.put(u, r); })
        .catch(() => {}))))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // data/*.json 과 images/items/*.png 아이콘은 처음 볼 때만 내려받아 그때 캐시에 담는다 (설치 부담 없음)
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
