// Offline support. The page is network-first, so a deploy shows up on the next online load;
// hashed build assets and fonts are cache-first. The collection itself lives in localStorage.
const APP = 'mythos-app-v1';
const FONTS = 'mythos-fonts-v1';
const SHELL = new URL('./', self.location).href;
const ASSETS = new URL('assets/', SHELL).href;

// Store the assets before the page that needs them, then drop those of older builds.
async function cacheShell(response) {
  const html = await response.clone().text();
  const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(match => new URL(match[1], SHELL).href)
    .filter(url => url.startsWith(ASSETS));
  const cache = await caches.open(APP);
  await Promise.all(urls.map(async url => (await cache.match(url)) || cache.add(url)));
  await cache.put(SHELL, response);
  for (const { url } of await cache.keys()) {
    if (url.startsWith(ASSETS) && !urls.includes(url)) await cache.delete(url);
  }
}

async function page(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok && !response.redirected) event.waitUntil(cacheShell(response.clone()).catch(() => {}));
    return response;
  } catch (error) {
    const cached = await caches.match(SHELL);
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request, name) {
  const cache = await caches.open(name);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // The Google Fonts stylesheet is a no-cors request, so its response is opaque.
  if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(SHELL, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Shell request failed: ${response.status}`);
    await cacheShell(response);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('mythos-') && name !== APP && name !== FONTS) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    if (url.origin + url.pathname === SHELL) event.respondWith(page(event));
  } else if (request.url.startsWith(ASSETS)) {
    event.respondWith(cacheFirst(request, APP));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(request, FONTS));
  }
});
