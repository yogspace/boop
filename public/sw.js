/*
 * The end of Boop's old service worker. The stamp calendar that used to live
 * here kept its pages on people's devices to open offline – those devices
 * would go on showing it. This one replaces it there: it clears what was
 * kept, signs itself off and loads the open pages anew. Nothing registers it
 * any more; keep the file for as long as old devices may come by.
 */
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) await caches.delete(key);
      await self.registration.unregister();
      for (const client of await self.clients.matchAll({ type: "window" })) {
        client.navigate(client.url).catch(() => undefined);
      }
    })()
  );
});
