// Tadarus Anak's service worker, for the /anak app only (registered with
// scope "/anak"). It makes the app installable and lets it work on a weak or missing
// signal (owner, 14 Dec 2026):
// - the page: from the network first (a new deploy is never held back), else the copy
//   kept from the last visit, else a calm offline page
// - the app's files (/assets/, named by their contents): kept once fetched
// - the Qur'an's text (AlQuran.cloud, Quran.com): network first, else the kept copy
// - the recitations: kept once heard, or saved ahead for the child's own surahs (the
//   page sends their files with a "save" message), so they play with no signal
const OFFLINE = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tadarus Anak</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;
background:linear-gradient(170deg,#f6f4ff,#e6e1ff);color:#24224a;text-align:center;padding:24px}
.c{max-width:340px;padding:28px;border-radius:24px;background:rgba(255,255,255,.75);box-shadow:0 24px 50px -32px rgba(16,33,65,.45)}
h1{margin:0 0 8px;font-size:1.4rem}p{margin:0 0 18px;color:#5d6b7d;line-height:1.5}
button{border:0;border-radius:14px;padding:14px 22px;background:#6c5ce7;color:#fff;font:inherit;font-weight:700}</style></head>
<body><div class="c"><h1>Kamu sedang offline</h1><p>Sambungkan internet, lalu coba lagi untuk melanjutkan belajar.</p>
<button onclick="location.reload()">Coba lagi</button></div></body></html>`;

const SHELL = "anak-shell-v1";
const ASSETS = "anak-assets-v1";
const QURAN = "anak-quran-v1";
const AUDIO = "anak-audio-v1";
const KEEP = [SHELL, ASSETS, QURAN, AUDIO];
const AUDIO_HOSTS = ["cdn.islamic.network", "everyayah.com", "download.quranicaudio.com", "audio.qurancdn.com", "verses.quran.com", "mirrors.quranicaudio.com"];
const API_HOSTS = ["api.alquran.cloud", "api.qurancdn.com"];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("anak-") && !KEEP.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  )
);

const offlinePage = () => new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } });
const isAudio = (url) => AUDIO_HOSTS.includes(url.hostname) || /\.mp3$/i.test(url.pathname);
const audioKey = (url) => url.origin + url.pathname; // one file however it is asked for

// the page: the network first, its copy kept for when there is no signal
async function page(request) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put("/anak", res.clone());
    return res;
  } catch {
    return (await cache.match("/anak")) || offlinePage();
  }
}

async function keptFirst(name, request) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function networkFirst(name, request) {
  const cache = await caches.open(name);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request);
    if (hit) return hit;
    throw err;
  }
}

// one recitation file, fetched whole (CORS when the host allows it, so it can be cut
// for the player's byte ranges; else as the browser plays it)
async function fetchAudio(key) {
  try {
    const res = await fetch(key, { mode: "cors" });
    if (res.ok) return res;
  } catch {
    // the host sends no CORS headers: below
  }
  return fetch(key, { mode: "no-cors" });
}

async function saveAudio(key) {
  const cache = await caches.open(AUDIO);
  if (await cache.match(key)) return;
  const res = await fetchAudio(key);
  if (res.ok || res.type === "opaque") await cache.put(key, res);
}

// the player asks for parts of a file (Range): cut them from the kept file
async function fromKept(hit, request) {
  const range = request.headers.get("range");
  if (!range || hit.type === "opaque") return hit;
  const blob = await hit.blob();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const size = blob.size;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2] || 0));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": hit.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

async function audio(request, url) {
  const key = audioKey(url);
  const cache = await caches.open(AUDIO);
  const hit = await cache.match(key);
  if (hit) return fromKept(hit, request);
  // not kept yet: play it from the network now and keep it (a whole file as it comes;
  // when the player asked for only a part, the whole file is fetched once, after)
  const live = await fetch(request);
  if (live.status === 200 && live.type !== "opaque") cache.put(key, live.clone()).catch(() => {});
  else if (live.status === 206 || live.type === "opaque") saveAudio(key).catch(() => {});
  return live;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") return event.respondWith(page(request));
  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith("/assets/")) return event.respondWith(keptFirst(ASSETS, request));
  if (isAudio(url)) return event.respondWith(audio(request, url));
  if (API_HOSTS.includes(url.hostname)) return event.respondWith(networkFirst(QURAN, request));
});

// the page sends the recitation files of the child's surahs to keep ahead, a few at a time
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type !== "save" || !Array.isArray(data.urls)) return;
  const keys = [...new Set(data.urls.filter(Boolean).map((u) => audioKey(new URL(u))))].slice(0, 800);
  const job = (async () => {
    for (let i = 0; i < keys.length; i += 4) {
      await Promise.all(keys.slice(i, i + 4).map((k) => saveAudio(k).catch(() => {})));
    }
  })();
  if (event.waitUntil) event.waitUntil(job);
});
