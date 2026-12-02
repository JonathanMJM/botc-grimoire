/* ============================================================
   血染钟楼魔典 · Service Worker（版本化离线缓存）
   ------------------------------------------------------------
   【每次部署前】把下面的 VERSION 改成一个新值（如日期+序号），
   激活时会自动删除全部旧版本缓存，保证手机/平板浏览器
   在 Cloudflare 更新后不会一直被强缓存卡在旧版本。
   ============================================================ */
var VERSION = 'v1.1.0';
var CACHE = 'botc-grimoire-' + VERSION;

/* 预缓存清单：覆盖应用全部核心静态资源（含内置拼音码表、兼容原始码表与剧本数据） */
var CORE = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './icon.svg',
  './pinyin.txt',
  './src/pinyin_data.js',
  './src/pinyin.js',
  './src/data_tb.js',
  './src/data_scripts.js',
  './src/engine.js',
  './src/rules_bmr.js',
  './src/ui.js',
  './src/main.js',
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

/* 激活：清理所有旧版本缓存（只保留当前 VERSION） */
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) {
          if (k.indexOf('botc-grimoire-') === 0 && k !== CACHE) return caches.delete(k);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* 请求策略（仅处理同源 GET）：
   统一「网络优先，离线回退缓存」——在线永远拿最新版本，离线用缓存照常开局。
   localStorage 存档与拼音缓存独立于 SW，离线同样可用。 */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  /* sw.js 自身永不进缓存响应，保证版本检测始终命中网络 */
  if (url.pathname === '/sw.js' || url.pathname.endsWith('/sw.js')) return;

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      /* 离线：页面导航回退到缓存的 index.html，其余回退到匹配缓存 */
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
