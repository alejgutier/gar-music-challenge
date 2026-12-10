export function parseVideoLink(input: string) {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw Error("Pega un enlace completo a un video de YouTube.");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port
  )
    throw Error("El enlace debe ser un video de YouTube.");
  const host = url.hostname.toLowerCase();
  const path = url.pathname.split("/").filter(Boolean);
  let id: string | null = null;
  if (host === "youtu.be" && path.length === 1) id = path[0];
  if (
    [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "music.youtube.com",
    ].includes(host)
  ) {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    if (path.length === 2 && ["embed", "shorts", "live"].includes(path[0]))
      id = path[1];
  }
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id))
    throw Error("Elige el enlace de un video concreto de YouTube.");
  const t =
    url.searchParams.get("t") ??
    url.searchParams.get("start") ??
    url.hash.match(/^#t=(.+)$/)?.[1];
  const parts = t?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  const seconds =
    t && parts
      ? Number(parts[1] ?? 0) * 3600 +
        Number(parts[2] ?? 0) * 60 +
        Number(parts[3] ?? 0)
      : undefined;
  return { id, url: "https://www.youtube.com/watch?v=" + id, seconds };
}
