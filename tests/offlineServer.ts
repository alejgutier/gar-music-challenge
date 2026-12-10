import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { join, relative, extname } from "node:path";
import type { AddressInfo } from "node:net";
/** Give the show its own origin so the test can disconnect the server before refreshing the podium. */
export async function offlineServer(playerStub?: string) {
  const files = new Map<string, Buffer>();
  const root = join(process.cwd(), "dist");
  async function visit(dir: string) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await visit(path);
      else
        files.set(
          "/" + relative(root, path).split("\\").join("/"),
          await readFile(path),
        );
    }
  }
  await visit(root);
  if (playerStub) {
    const key = "/reproductor.html";
    const html = files
      .get(key)!
      .toString()
      .replace("</head>", "<script>" + playerStub + "</script></head>");
    files.set(key, Buffer.from(html));
  }
  const types: Record<string, string> = {
    ".js": "application/javascript",
    ".css": "text/css",
    ".html": "text/html",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".jpg": "image/jpeg",
  };
  const server = createServer((req, res) => {
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    const key = path === "/" ? "/index.html" : path;
    const body = files.get(key);
    if (!body) {
      res.writeHead(404).end();
      return;
    }
    res
      .writeHead(200, {
        "Content-Type": types[extname(key)] ?? "application/octet-stream",
      })
      .end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
  return {
    url,
    updateIndex(update: (html: string) => string) {
      const path = "/index.html";
      files.set(path, Buffer.from(update(files.get(path)!.toString())));
    },
    async stop() {
      if (server.listening) {
        server.closeAllConnections();
        await new Promise<void>((r) => server.close(() => r()));
      }
    },
  };
}
