const CACHE_PREFIX = "mycalc-pwa-";
const PAGE_CACHE = `${CACHE_PREFIX}pages-v1`;
const ASSET_CACHE = `${CACHE_PREFIX}assets-v1`;

const APP_ROUTES = [
  "/",
  "/tentang",
  "/kalkulator/bmi",
  "/kalkulator/diskon",
  "/kalkulator/ipk",
  "/kalkulator/konversi",
  "/kalkulator/matematika",
  "/kalkulator/tdee",
];

const LOCAL_ASSETS = [
  "/manifest.webmanifest",
  "/favicon.ico",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
  "/apple-touch-icon.png",
  "/android-chrome-192x192.png",
  "/android-chrome-512x512.png",
  "/Logo.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      await Promise.all([
        warmAppRoutes(),
        cacheAssets(
          LOCAL_ASSETS.map((path) => new URL(path, self.location.origin).href),
        ),
      ]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter(
            (cacheName) =>
              cacheName.startsWith(CACHE_PREFIX) &&
              cacheName !== PAGE_CACHE &&
              cacheName !== ASSET_CACHE,
          )
          .map((cacheName) => caches.delete(cacheName)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (isCacheableAsset(url)) {
    event.respondWith(cacheFirstAsset(request));
    return;
  }

  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith(networkFirstRequest(request));
  }
});

async function warmAppRoutes() {
  await Promise.all(
    APP_ROUTES.map(async (route) => {
      try {
        const response = await fetch(route, {
          cache: "reload",
          credentials: "same-origin",
          headers: { Accept: "text/html" },
        });
        if (
          !response.ok ||
          !response.headers.get("content-type")?.includes("text/html")
        ) {
          return;
        }

        const pageCache = await caches.open(PAGE_CACHE);
        await pageCache.put(
          new URL(route, self.location.origin),
          response.clone(),
        );
        const html = await response.text();
        await cacheAssets(extractAssetUrls(html));
      } catch {
        // One unavailable route should not prevent the other pages being cached.
      }
    }),
  );
}

function extractAssetUrls(html) {
  const urls = new Set();
  const attributePattern = /(?:src|href)=["']([^"']+)["']/gi;
  let match;

  while ((match = attributePattern.exec(html))) {
    const value = match[1].replaceAll("&amp;", "&");
    try {
      const url = new URL(value, self.location.origin);
      if (url.origin === self.location.origin && isCacheableAsset(url)) {
        urls.add(url.href);
      }
    } catch {
      // Ignore malformed or non-URL attributes.
    }
  }

  return [...urls];
}

async function cacheAssets(assetUrls) {
  const assetCache = await caches.open(ASSET_CACHE);
  const pending = new Set(
    assetUrls.filter((assetUrl) => {
      try {
        return (
          new URL(assetUrl, self.location.origin).origin ===
          self.location.origin
        );
      } catch {
        return false;
      }
    }),
  );
  const visited = new Set();

  while (pending.size > 0) {
    const assetUrl = pending.values().next().value;
    pending.delete(assetUrl);
    if (visited.has(assetUrl)) continue;
    visited.add(assetUrl);

    try {
      if (await assetCache.match(assetUrl)) continue;

      const response = await fetch(assetUrl, { credentials: "same-origin" });
      if (!response.ok) continue;

      await assetCache.put(assetUrl, response.clone());
      if (new URL(assetUrl).pathname.endsWith(".css")) {
        const css = await response.text();
        for (const reference of extractCssAssetUrls(css, assetUrl)) {
          if (!visited.has(reference)) pending.add(reference);
        }
      }
    } catch {
      // Missing optional assets should not block installation or page caching.
    }
  }
}

function extractCssAssetUrls(css, stylesheetUrl) {
  const urls = [];
  const urlPattern = /url\(["']?([^"')]+)["']?\)/gi;
  let match;

  while ((match = urlPattern.exec(css))) {
    const value = match[1].trim();
    if (!value || value.startsWith("data:") || value.startsWith("#")) continue;
    try {
      const url = new URL(value, stylesheetUrl);
      if (url.origin === self.location.origin) urls.push(url.href);
    } catch {
      // Ignore malformed CSS URLs.
    }
  }

  return urls;
}

async function networkFirstNavigation(request) {
  const pageCache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await pageCache.put(request, response.clone());
      const html = await response.clone().text();
      await cacheAssets(extractAssetUrls(html));
    }
    return response;
  } catch {
    const cachedPage = await pageCache.match(request, { ignoreSearch: true });
    if (cachedPage) return cachedPage;

    const cachedHome = await pageCache.match(
      new URL("/", self.location.origin),
    );
    if (cachedHome) return cachedHome;

    return new Response(
      "MyCalc belum memiliki halaman offline tersimpan. Hubungkan internet lalu buka kembali aplikasi.",
      {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      },
    );
  }
}

async function cacheFirstAsset(request) {
  const assetCache = await caches.open(ASSET_CACHE);
  const cachedAsset = await assetCache.match(request);
  if (cachedAsset) return cachedAsset;

  const response = await fetch(request);
  if (response.ok) await assetCache.put(request, response.clone());
  return response;
}

async function networkFirstRequest(request) {
  const assetCache = await caches.open(ASSET_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await assetCache.put(request, response.clone());
    return response;
  } catch {
    const cachedResponse = await assetCache.match(request);
    if (cachedResponse) return cachedResponse;
    return Response.error();
  }
}

function isCacheableAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    /\.(?:css|js|mjs|woff2?|ttf|otf|eot|png|jpe?g|svg|webp|avif|ico|webmanifest)$/i.test(
      url.pathname,
    )
  );
}
