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
  `const cache=${JSON.stringify(cache)}, assets=${JSON.stringify(paths.map((p) => p.slice(4)))};self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gar-static-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(cache).then(async c=>(await c.match(e.request.mode==='navigate'&&new URL(e.request.url).pathname==='/'?'/index.html':e.request))||fetch(e.request)));});`,
);
