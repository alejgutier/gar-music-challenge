import type { Song } from "../game/types";
import { retiredRecordingIds } from "../game/catalog";
import { parseVideoLink } from "../media/youtubeLink";
const keys = [
  "youtubeUrl",
  "id",
  "title",
  "artist",
  "round",
  "extra",
  "active",
  "year",
  "verified",
  "yearScored",
  "aliases",
  "artistAliases",
  "source",
  "version",
  "genre",
  "difficulty",
  "start",
  "length",
  "cut",
  "reveal",
  "revealLength",
  "levelStarts",
  "levelLengths",
  "reference",
  "lyricAnswer",
  "notes",
  "volume",
  "fade",
] as const;
export function metadata(songs: Song[]) {
  return songs.map((s) =>
    Object.fromEntries(keys.map((k) => [k, s[k] ?? null])),
  );
}
export function csv(rows: unknown[][]) {
  return (
    "\ufeff" +
    rows
      .map((row) =>
        row
          .map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"')
          .join(","),
      )
      .join("\r\n")
  );
}
function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n")) {
      row.push(field);
      field = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    } else if (c !== "\r" || quoted) field += c;
  }
  if (quoted) throw Error("CSV sin cerrar.");
  row.push(field);
  rows.push(row);
  return rows;
}
export function catalogCsv(songs: Song[]) {
  return csv([
    Array.from(keys),
    ...songs.map((s) =>
      keys.map((k) =>
        k === "levelStarts" || k === "levelLengths"
          ? JSON.stringify(s[k])
          : s[k],
      ),
    ),
  ]);
}
export function importMeta(gSongs: Song[], raw: string, isCsv: boolean) {
  let rows: Record<string, unknown>[];
  if (isCsv) {
    const [headers, ...lines] = parseCsv(raw.replace(/^\ufeff/, ""));
    rows = lines
      .filter((l) => l.length > 1)
      .map((l) => Object.fromEntries(headers.map((h, i) => [h, l[i]])));
  } else rows = JSON.parse(raw);
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    new Set(rows.map((r) => r.id)).size !== rows.length
  )
    throw Error("Catálogo inválido.");
  for (const row of rows) {
    if (typeof row.id === "string" && retiredRecordingIds.has(row.id)) continue;
    const song = gSongs.find((s) => s.id === row.id);
    if (!song) throw Error("Identificador desconocido.");
    for (const k of keys) {
      if (k === "id" || !(k in row)) continue;
      const v = row[k];
      if (k === "lyricAnswer") {
        if (v == null) delete song.lyricAnswer;
        else if (typeof v === "string") song.lyricAnswer = v.trim();
        else throw Error("La respuesta de letra debe ser texto.");
        continue;
      }
      if (k === "youtubeUrl") {
        song.youtubeUrl = v ? parseVideoLink(String(v)).url : "";
        continue;
      }
      if (
        [
          "year",
          "round",
          "start",
          "length",
          "cut",
          "reveal",
          "volume",
        ].includes(k)
      ) {
        const nullable = ["year", "cut", "reveal"].includes(k);
        const n = nullable && (v === "" || v == null) ? null : Number(v);
        if (n !== null && (!Number.isFinite(n) || n < 0))
          throw Error("Número inválido.");
        Object.assign(song, { [k]: n ?? (k === "year" ? undefined : null) });
      } else if (k === "levelStarts") {
        const a = typeof v === "string" ? JSON.parse(v) : v;
        if (
          !Array.isArray(a) ||
          a.length !== 3 ||
          a.some((x) => x !== null && (!Number.isFinite(x) || x < 0))
        )
          throw Error("Niveles inválidos.");
        song.levelStarts = a;
      } else if (k === "revealLength") {
        if (v === "" || v == null) delete song.revealLength;
        else {
          const duration = Number(v);
          if (!Number.isFinite(duration) || duration <= 0)
            throw Error("Duración de continuación inválida.");
          song.revealLength = duration;
        }
      } else if (k === "levelLengths") {
        const a = typeof v === "string" && v ? JSON.parse(v) : v;
        if (a == null || a === "") delete song.levelLengths;
        else if (
          Array.isArray(a) &&
          a.length === 3 &&
          a.every((n) => Number.isFinite(n) && n > 0) &&
          a[0] < a[1] &&
          a[1] < a[2]
        )
          song.levelLengths = [a[0], a[1], a[2]];
        else throw Error("Duraciones de niveles inválidas.");
      } else if (typeof song[k] === "boolean") {
        if (![true, false, "true", "false"].includes(v as boolean))
          throw Error("Booleano inválido.");
        Object.assign(song, { [k]: v === true || v === "true" });
      } else if (typeof v === "string") Object.assign(song, { [k]: v });
      else throw Error("Texto inválido.");
    }
    if (
      !song.title.trim() ||
      !song.artist.trim() ||
      ![1, 2, 3, 4, 5].includes(song.round) ||
      song.volume > 1 ||
      song.length <= 0 ||
      (song.round === 2 && song.extra && (!song.verified || !song.year))
    )
      throw Error("Revisa título, ronda, volumen y fragmento.");
  }
}
