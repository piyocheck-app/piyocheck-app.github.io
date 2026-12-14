// 電波がなくても開けるように、画面の部品を端末に残しておく。
// FILES と VERSION は、ビルドのときに vite.config.ts が埋める
const VERSION = 'b1ab99453ed8'
const FILES = ["assets/icon-maskable.png","assets/icon.png","assets/index-DHeCq99x.css","assets/index-DSLFn3gr.js","assets/logo.png","assets/mascot-happy.png","assets/mascot-think.png","assets/mascot.png","./","manifest.webmanifest"]
const APP = `piyocheck-${VERSION}`
const FONTS = 'piyocheck-fonts'
// 読み込み方によって付く情報（Origin など）が違っても、同じファイルとして取り出す
const SAME_FILE = { ignoreVary: true }
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(APP)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('piyocheck-') && k !== APP && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

/** 画面は新しいものを優先し、つながらないときと遅いときは残してあるものを出す */
async function page(request) {
  const saved = await caches.match('./', SAME_FILE)
  if (!saved) return fetch(request)
  const slow = new Promise((resolve) => setTimeout(() => resolve(saved.clone()), 3000))
  const fresh = fetch(request).then((res) => (res.ok ? res : saved.clone())).catch(() => saved.clone())
  return Promise.race([fresh, slow])
}

async function font(request) {
  const cache = await caches.open(FONTS)
  const saved = await cache.match(request, SAME_FILE)
  if (saved) return saved
  const res = await fetch(request)
  if (res.ok || res.type === 'opaque') await cache.put(request, res.clone())
  return res
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate') e.respondWith(page(request))
  else if (FONT_HOSTS.includes(url.hostname)) e.respondWith(font(request))
  else if (url.origin === location.origin) e.respondWith(caches.match(request, SAME_FILE).then((saved) => saved ?? fetch(request)))
})
