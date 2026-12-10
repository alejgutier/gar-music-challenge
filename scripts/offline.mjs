import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
async function files(at) {
  const items = await readdir(at, { withFileTypes: true });
  return (
    await Promise.all(
      items.map((f) =>
        f.isDirectory() ? files(at + "/" + f.name) : at + "/" + f.name,
      ),
    )
  ).flat();
}
const paths = (await files("dist")).filter((f) => !f.endsWith("/sw.js"));
const hash = createHash("sha256");
for (const file of paths) hash.update(await readFile(file));
const cache = "gar-static-" + hash.digest("hex").slice(0, 16);
await writeFile(
  "dist/sw.js",
  `
const cache = ${JSON.stringify(cache)};
const assets = ${JSON.stringify(paths.map((path) => path.slice(4)))};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(cache).then((storage) => storage.addAll(assets)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith("gar-static-") && key !== cache)
        .map((key) => caches.delete(key)),
    )).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  event.respondWith(caches.open(cache).then(async (storage) => {
    if (request.mode === "navigate") {
      try {
        return await fetch(request, { cache: "no-store" });
      } catch {
        const path = url.pathname === "/" ? "/index.html" : url.pathname;
        return (await storage.match(path)) ?? Response.error();
      }
    }
    return (await storage.match(request)) ?? fetch(request);
  }));
});
`,
);
