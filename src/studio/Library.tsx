import { useState, useEffect, useRef } from "react";
import { VideoSource } from "./VideoSource";
import { Disc3, Search, Upload, Play, Square } from "lucide-react";
import { inspectAudio, peaks, segment, stop } from "../media/audio";
import { saveAsset, getAsset, download } from "../game/storage";
import { catalogCsv, metadata, importMeta } from "./catalogIO";
import { prepareScoringRepertoire } from "../game/catalog";
import { type Song, type Round, rounds } from "../game/types";
import { Check, type StudioProps } from "./shared";
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
export function Library({ g, edit, error }: StudioProps) {
  const [id, pick] = useState(g.songs[0].id),
    [query, search] = useState(""),
    [filter, setFilter] = useState(""),
    [pending, files] = useState<File[]>([]),
    [wave, setWave] = useState<number[]>([]);
  const s = g.songs.find((x) => x.id === id) ?? g.songs[0];
  const ownsPreview = useRef(false);
  const audioBusy = ["playing", "answer", "reveal", "validate", "tie"].includes(
    g.phase,
  );
  const stopPreview = () => {
    if (ownsPreview.current) {
      stop();
      ownsPreview.current = false;
    }
  };
  const frozen =
    g.played.includes(id) ||
    g.skipped.includes(id) ||
    (!!g.started &&
      (s.round < g.round || g.queue.slice(0, g.index + 1).includes(id)));
  const update = (part: Partial<Song>) =>
    edit((x) => {
      const song = x.songs.find((v) => v.id === id)!;
      if (
        part.round === 2 &&
        song.round !== 2 &&
        (!song.verified || !song.year)
      )
        throw Error("Verifica el año antes de asignar esta ronda.");
      Object.assign(song, part);
    });
  useEffect(() => {
    let live = true;
    setWave([]);
    if (s.asset)
      void getAsset(s.asset)
        .then(async (b) => b && peaks(b))
        .then((w) => {
          if (live && w) setWave(w);
        })
        .catch(() => {});
    return () => {
      live = false;
      stopPreview();
    };
  }, [s.asset, id]);
  async function attach(file: File, track: string, backup = false) {
    try {
      const duration = await inspectAudio(file);
      const asset = await saveAsset(file);
      edit((x) => {
        Object.assign(
          x.songs.find((v) => v.id === track)!,
          {
            asset,
            filename: file.name,
            duration,
            ...(backup ? {} : { youtubeUrl: "" }),
          },
        );
      });
      files((p) => p.filter((f) => f !== file));
    } catch {
      error("Archivo incompatible: " + file.name);
    }
  }
  const all = g.songs.filter(
    (v) =>
      (!filter || v.round === Number(filter)) &&
      norm(v.title + v.artist).includes(norm(query)),
  );
  return (
    <div className="pane">
      <div className="kicker">
        <Disc3 /> FONOTECA
      </div>
      <h2>Repertorio musical</h2>
      <div className="toolbar">
        <label className="file-button">
          <Upload /> Importar audios
          <input
            type="file"
            multiple
            accept="audio/*,.m4a,.ogg"
            onChange={async (e) => {
              const list = Array.from(e.target.files ?? []);
              for (const f of list) {
                const matches = g.songs.filter(
                  (x) => norm(f.name).includes(norm(x.title)) && !x.asset,
                );
                if (matches.length === 1) await attach(f, matches[0].id);
                else files((p) => [...p, f]);
              }
            }}
          />
        </label>
        <button
          onClick={() =>
            download(
              "catalogo.json",
              JSON.stringify(metadata(g.songs), null, 2),
            )
          }
        >
          Exportar JSON
        </button>
        <button
          onClick={() =>
            download("catalogo.csv", catalogCsv(g.songs), "text/csv")
          }
        >
          Exportar CSV
        </button>
        <label className="file-button">
          Importar metadatos
          <input
            type="file"
            disabled={!!g.started}
            accept=".json,.csv"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                const raw = await f.text();
                edit((x) => {
                  importMeta(x.songs, raw, f.name.endsWith(".csv"));
                  prepareScoringRepertoire(x.songs, x.mode);
                });
              }
            }}
          />
        </label>
      </div>
      {pending.map((f, i) => (
        <label key={i}>
          {f.name}
          <select
            defaultValue=""
            onChange={(e) => void attach(f, e.target.value)}
          >
            <option value="" disabled>
              Asociar a una canción
            </option>
            {g.songs.map((v) => (
              <option key={v.id} value={v.id}>
                {v.title} · {v.artist}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className="columns library">
        <div>
          <label>
            <Search size={17} /> Buscar
            <input
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Título o intérprete"
            />
          </label>
          <label>
            Ronda
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Todas</option>
              {Object.entries(rounds)
                .filter(([n]) => n !== "5")
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </select>
          </label>
          <div className="tracklist">
            {all.map((v) => (
              <button
                className={id === v.id ? "selected" : ""}
                key={v.id}
                onClick={() => pick(v.id)}
              >
                <span>{v.id}</span>
                <div>
                  <b>{v.title}</b>
                  <small>{v.artist}</small>
                </div>
                <i className={v.asset || v.youtubeUrl ? "loaded" : ""} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <h3>{s.title}</h3>
          <VideoSource
            key={s.id + String(s.youtubeUrl ?? "")}
            song={s}
            onChange={update}
            disabled={audioBusy}
          />
          <p>
            {s.youtubeUrl
              ? "Fuente activa: YouTube"
              : s.asset
                ? s.filename + " · " + s.duration.toFixed(1) + " s"
                : "Audio pendiente de importar"}
          </p>
          <label className="file-button">
            <Upload />
            {s.asset ? "Sustituir audio" : "Asociar audio"}
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => {
                if (e.target.files?.[0]) void attach(e.target.files[0], id);
              }}
            />
          </label>
          {s.youtubeUrl && (
            <>
              <label className="file-button">
                <Upload />{" "}
                {s.asset ? "Cambiar respaldo local" : "Asociar respaldo local"}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void attach(file, id, true);
                  }}
                />
              </label>
              {s.asset && <p>Respaldo local · {s.filename}</p>}
            </>
          )}
          {wave.length > 0 && (
            <div className="wave" aria-label="Forma de onda">
              {wave.map((p, i) => (
                <i key={i} style={{ height: Math.max(2, p * 100) + "%" }} />
              ))}
            </div>
          )}
          <div className="toolbar">
            <button
              disabled={(!s.asset && !s.youtubeUrl) || audioBusy}
              onClick={() => {
                ownsPreview.current = true;
                void segment(
                  s,
                  1,
                  g.settings.volume,
                  () => {
                    ownsPreview.current = false;
                  },
                  false,
                  error,
                ).catch((e) => error(e.message));
              }}
            >
              <Play />{" "}
              {s.youtubeUrl
                ? "Probar video en la cabina privada"
                : "Probar fragmento"}
            </button>
            <button onClick={stopPreview}>
              <Square /> Detener
            </button>
          </div>
          <fieldset disabled={frozen}>
            <legend>Ficha de la grabación</legend>
            <div className="formgrid">
              {(
                [
                  ["title", "Título"],
                  ["artist", "Intérprete"],
                  ["aliases", "Alias del título"],
                  ["artistAliases", "Alias del intérprete"],
                  ["version", "Álbum o versión"],
                  ["genre", "Género"],
                  ["difficulty", "Dificultad"],
                  ["source", "Fuente de verificación"],
                  ["reference", "Respuesta de referencia"],
                  ["notes", "Notas privadas"],
                ] as const
              ).map(([k, l]) => (
                <label key={k}>
                  {l}
                  <input
                    value={s[k]}
                    onChange={(e) => update({ [k]: e.target.value })}
                  />
                </label>
              ))}
              {s.round === 3 && (
                <label>
                  Respuesta correcta para la pantalla pública
                  <input
                    value={s.lyricAnswer ?? ""}
                    onChange={(event) =>
                      update({ lyricAnswer: event.target.value })
                    }
                  />
                </label>
              )}
              <label>
                Asignación
                <select
                  disabled={!!g.started}
                  value={s.round}
                  onChange={(e) =>
                    update({ round: Number(e.target.value) as Round })
                  }
                >
                  {Object.entries(rounds)
                    .filter(([n]) => n !== "5")
                    .map(([k, v]) => (
                      <option value={k} key={k}>
                        {v}
                      </option>
                    ))}
                </select>
              </label>
              {(
                [
                  ["year", "Año"],
                  ["start", "Inicio (s)"],
                  ["length", "Duración del corte (s)"],
                  ["cut", "Corte de letra (s)"],
                  ["reveal", "Inicio de revelación (s)"],
                  ["volume", "Volumen (0–1)"],
                ] as const
              )
                .filter(
                  ([key]) =>
                    s.round !== 3 || (key !== "length" && key !== "reveal"),
                )
                .map(([k, l]) => (
                  <label key={k}>
                    {l}
                    <input
                      type="number"
                      min="0"
                      step={k === "year" ? 1 : 0.01}
                      max={k === "volume" ? 1 : undefined}
                      value={s[k] ?? ""}
                      onChange={(e) => {
                        const n = e.target.valueAsNumber;
                        update({
                          [k]: Number.isFinite(n)
                            ? Math.max(0, k === "volume" ? Math.min(1, n) : n)
                            : k === "year"
                              ? undefined
                              : null,
                        });
                      }}
                    />
                  </label>
                ))}
              {s.round === 4 &&
                s.levelStarts.map((v, i) => (
                  <label key={i}>
                    Inicio nivel {i + 1} (s)
                    <input
                      type="number"
                      min="0"
                      step=".1"
                      value={v ?? ""}
                      onChange={(e) =>
                        update({
                          levelStarts: s.levelStarts.map((a, j) =>
                            i === j
                              ? e.target.value
                                ? Math.max(0, Number(e.target.value))
                                : null
                              : a,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
            </div>
            <Check
              label="Año confirmado"
              value={s.verified}
              onChange={(verified) => update({ verified })}
            />
            <Check
              label="Puntuar año"
              value={s.yearScored}
              onChange={(yearScored) => update({ yearScored })}
            />
            <Check
              label="Fundidos breves"
              value={s.fade}
              onChange={(fade) => update({ fade })}
            />
            <Check
              label="Activa en esta partida"
              value={s.active}
              onChange={(active) =>
                edit((x) => {
                  x.songs.find((v) => v.id === id)!.active = active;
                  if (g.started && s.round === g.round) {
                    const tail = x.queue
                      .slice(x.index + 1)
                      .filter((k) => k !== id);
                    if (active) tail.push(id);
                    if (x.round === 2)
                      tail.sort(
                        (a, b) =>
                          (x.songs.find((v) => v.id === b)?.year ?? 0) -
                          (x.songs.find((v) => v.id === a)?.year ?? 0),
                      );
                    x.queue = [...x.queue.slice(0, x.index + 1), ...tail];
                  }
                })
              }
            />
            <label>
              Copiar fragmentos desde
              <select
                value=""
                onChange={(e) => {
                  const from = g.songs.find((v) => v.id === e.target.value)!;
                  update({
                    start: from.start,
                    length: from.length,
                    cut: from.cut,
                    reveal: from.reveal,
                    revealLength: from.revealLength,
                    levelStarts: from.levelStarts,
                    levelLengths: from.levelLengths,
                  });
                }}
              >
                <option value="">Seleccionar grabación</option>
                {g.songs
                  .filter((v) => v.id !== id)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Orden en catálogo
              <input
                type="number"
                disabled={!!g.started}
                min="1"
                max={g.songs.length}
                value={g.songs.indexOf(s) + 1}
                onChange={(e) => {
                  const at = Number(e.target.value) - 1;
                  if (at >= 0 && at < g.songs.length)
                    edit((x) => {
                      const [item] = x.songs.splice(
                        x.songs.findIndex((v) => v.id === id),
                        1,
                      );
                      x.songs.splice(at, 0, item);
                    });
                }}
              />
            </label>
            <label>
              Carátula opcional
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  if (e.target.files?.[0])
                    update({ cover: await saveAsset(e.target.files[0]) });
                }}
              />
            </label>
          </fieldset>
        </div>
      </div>
    </div>
  );
}
