import { useState } from "react";
import { parseVideoLink } from "../media/youtubeLink";
import { videoRanges } from "../game/questionClips";
import { levelLengths } from "../game/instrumental";
import type { Song } from "../game/types";
export function VideoSource({
  song,
  onChange,
  disabled,
}: {
  song: Song;
  onChange: (p: Partial<Song>) => void;
  disabled: boolean;
}) {
  const [url, set] = useState(song.youtubeUrl ?? ""),
    [error, report] = useState("");
  const seconds = (n: number) =>
    n.toLocaleString("es-CO", { maximumFractionDigits: 2 }) + " s";
  const parts = videoRanges(song, 1, false);
  const cue =
    song.round === 4
      ? levelLengths(song)
          .map(
            (length, i) =>
              seconds(length) +
              " desde " +
              seconds(song.levelStarts[i] ?? song.start),
          )
          .join(" · ")
      : [
          ...new Set(
            parts.map(
              ({ start, length }) =>
                "De " + seconds(start) + " a " + seconds(start + length),
            ),
          ),
        ].join(" · ");
  const extended =
    song.youtubeUrl && (parts.length > 1 || parts[0].length > song.length);
  const total = (level: number) =>
    videoRanges(song, level, false).reduce((sum, part) => sum + part.length, 0);
  return (
    <fieldset disabled={disabled}>
      <legend>Fuente de reproducción</legend>
      {(song.youtubeUrl || song.asset) && (
        <p>
          <strong>
            {song.round === 4 ? "Niveles instrumentales" : "Fragmento"}
          </strong>
          {" · "}
          {cue}
          {song.round === 3 &&
            song.cut !== null &&
            " · Continuación desde " +
              seconds(song.reveal ?? song.cut) +
              " durante " +
              seconds(song.revealLength ?? 15)}
        </p>
      )}
      {extended && (
        <p>
          <strong>Duración en la pregunta.</strong>{" "}
          {song.round === 4
            ? [1, 2, 3].map((level) => seconds(total(level))).join(" · ")
            : seconds(total(1))}
          {song.round === 3 || song.round === 4
            ? " · Tres pasadas del pasaje."
            : parts.length > 1
              ? " · Dos pasajes de la grabación."
              : ""}
        </p>
      )}
      <label>
        Enlace de YouTube
        <input
          type="url"
          placeholder="https://youtu.be/…"
          value={url}
          onChange={(e) => {
            set(e.target.value);
            report("");
          }}
        />
      </label>
      <div className="toolbar">
        <button
          disabled={!url.trim()}
          onClick={() => {
            try {
              const v = parseVideoLink(url);
              onChange({
                youtubeUrl: v.url,
                ...(v.seconds !== undefined ? { start: v.seconds } : {}),
              });
              report("");
            } catch (e) {
              report((e as Error).message);
            }
          }}
        >
          Usar enlace
        </button>
        {song.youtubeUrl && (
          <button onClick={() => onChange({ youtubeUrl: "" })}>
            Quitar enlace
          </button>
        )}
      </div>
      <p>
        {song.youtubeUrl ? "YouTube seleccionado. " : ""}El video se reproduce
        en la cabina al habilitar la opción de video privado. Comparte solo la
        pantalla pública.
      </p>
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}
