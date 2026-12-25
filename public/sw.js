/*
 * Service worker of Your Deadlines (docs/V1_3_PLAN.md section 3, decision B2).
 *
 * THE RULE: this worker never caches academic data, API responses, or pages of the signed-in workspace.
 * The only thing it stores is the static offline page, and the only thing it does is show that page
 * when a page load fails because there is no connection. Everything else goes straight to the network.
 * Reason: the data lives in Supabase and must be fresh, and a cached page could show old data,
 * or the data of the previous account on a shared device after sign-out.
 *
 * Changing /offline.html? Raise CACHE_VERSION so installed copies pick up the new page.
 */
const CACHE_VERSION = "offline-v2";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" }))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_VERSION).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  // Only a page load (navigation) is handled. Data requests, scripts, images, and server actions are left alone.
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(async () => {
      const cached = await caches.match(OFFLINE_URL);
      return cached ?? Response.error();
    }),
  );
});
