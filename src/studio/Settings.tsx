import { useState } from "react";
import { Settings2, Archive, Clock3 } from "lucide-react";
import { type Mode } from "../game/types";
import { adjust, log } from "../game/engine";
import { maxima } from "../game/ranking";
import { issues, report } from "../game/report";
import { download, saveAsset, getAsset } from "../game/storage";
import { csv } from "./catalogIO";
import { Check, type StudioProps } from "./shared";
import { validateBackup } from "../game/validate";
export function Settings({
  g,
  edit,
  error,
  reset,
}: StudioProps & { reset: () => void }) {
  const [team, setTeam] = useState(g.teams[0]?.id ?? ""),
    [points, setPoints] = useState(0),
    [reason, setReason] = useState("");
  const dx = issues(g);
  return (
    <div className="pane">
      <div className="kicker">
        <Settings2 /> PRODUCCIÓN
      </div>
      <h2>Configuración de sesión</h2>
      <div className="columns">
        <div>
          <h3>Formato del concurso</h3>
          <label>
            Modalidad
            <select
              disabled={!!g.started}
              value={g.mode}
              onChange={(e) =>
                edit((s) => {
                  s.mode = e.target.value as Mode;
                  for (const song of s.songs)
                    song.active = s.mode === "Completa" || !song.extra;
                })
              }
            >
              {["Clásica", "Extendida", "Completa"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <p>
            {g.songs.filter((s) => s.active).length} canciones activas · Máximo
            de {maxima(g).reduce((a, b) => a + b, 0)} puntos.
          </p>
          <p>
            <Clock3 size={16} /> {dx.estimate} minutos estimados
            {dx.estimate > 60 ? " · Supera la duración objetivo" : ""}
          </p>
          <label>
            Actualizar puntuaciones
            <select
              value={g.settings.update}
              onChange={(e) =>
                edit((s) => {
                  s.settings.update = e.target.value as "round" | "question";
                })
              }
            >
              <option value="question">En vivo al registrar cada equipo</option>
              <option value="round">Al cerrar cada ronda</option>
            </select>
          </label>
          <Check
            label="Animaciones"
            value={g.settings.motion}
            onChange={(v) =>
              edit((s) => {
                s.settings.motion = v;
              })
            }
          />
          <Check
            label="Permitir video de YouTube en la cabina"
            value={g.settings.youtubeInStudio === true}
            disabled={["playing", "reveal", "validate", "tie"].includes(
              g.phase,
            )}
            onChange={(value) =>
              edit((s) => {
                s.settings.youtubeInStudio = value;
              })
            }
          />
          <p>
            Actívalo si el conductor tiene una pantalla privada. Con la opción
            desactivada, las preguntas usan un archivo local o audio externo.
          </p>
          <Check
            label="Efectos sonoros"
            value={g.settings.sound}
            onChange={(v) =>
              edit((s) => {
                s.settings.sound = v;
              })
            }
          />
          <label>
            Volumen general
            <input
              type="range"
              min="0"
              max="1"
              step=".01"
              value={g.settings.volume}
              onChange={(e) =>
                edit((s) => {
                  s.settings.volume = Number(e.target.value);
                })
              }
            />
          </label>
          {(
            [
              ["poster", "Afiche oficial", "image/*"],
              ["meme", "Meme o video de Doom", "image/*,video/*"],
              ["ambient", "Pista de ambientación", "audio/*"],
            ] as const
          ).map(([k, l, accept]) => (
            <label key={k}>
              {l}
              {g.settings[k] ? " · Cargado" : ""}
              <input
                type="file"
                accept={accept}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    try {
                      const id = await saveAsset(f);
                      edit((s) => {
                        s.settings[k] = id;
                      });
                    } catch {
                      error("No se pudo guardar el recurso.");
                    }
                  }
                }}
              />
            </label>
          ))}
          <details>
            <summary>Configurar atajos</summary>
            {Object.entries(g.settings.shortcuts).map(([k, v], i) => (
              <label key={k}>
                {
                  [
                    "Marcador",
                    "Reproducir o pausar",
                    "Repetir",
                    "Avanzar",
                    "Retroceder",
                    "Confirmar",
                    "Momento Doom",
                    "Pantalla completa",
                    "Cerrar",
                  ][i]
                }
                <input
                  readOnly
                  value={v === " " ? "Espacio" : v}
                  onKeyDown={(e) => {
                    if (e.key === "Tab") return;
                    e.preventDefault();
                    e.stopPropagation();
                    const key = e.key.toLowerCase();
                    if (
                      Object.entries(g.settings.shortcuts).some(
                        ([a, b]) => a !== k && b === key,
                      )
                    )
                      return error("Atajo ocupado.");
                    edit((s) => {
                      s.settings.shortcuts[k] = key;
                    });
                  }}
                />
              </label>
            ))}
          </details>
        </div>
        <div>
          <h3>
            <Archive /> Sesión y resultados
          </h3>
          <p>
            La copia JSON incluye participantes, configuración y resultados. Los
            archivos multimedia se conservan en este navegador.
          </p>
          <div className="toolbar">
            <button
              onClick={() =>
                download("gar-sesion.json", JSON.stringify(g, null, 2))
              }
            >
              Guardar copia
            </button>
            <label className="file-button">
              Restaurar copia
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const data = validateBackup(JSON.parse(await f.text()));
                    for (const s of data.songs) {
                      if (s.asset && !(await getAsset(s.asset))) {
                        s.asset = "";
                        s.filename = "";
                        s.duration = 0;
                      }
                    }
                    if (
                      confirm("¿Reemplazar la sesión actual por esta copia?")
                    ) {
                      if (data.phase === "playing") {
                        data.phase = "ready";
                        data.resumePhase = null;
                      }
                      edit((s) => Object.assign(s, data));
                    }
                  } catch {
                    error("La copia no es compatible o está incompleta.");
                  }
                }}
              />
            </label>
            <button
              onClick={() =>
                download(
                  "gar-resultados.json",
                  JSON.stringify(report(g), null, 2),
                )
              }
            >
              Resultados JSON
            </button>
            <button
              onClick={() => {
                const r = report(g);
                download(
                  "gar-resultados.csv",
                  csv([
                    [
                      "Puesto",
                      "Equipo",
                      "Total",
                      "Aciertos",
                      "Porcentaje de aciertos",
                      "Apuesta",
                      ...r.byRound.map((r) => r.name),
                    ],
                    ...r.ranking.map((t) => [
                      t.rank,
                      t.name,
                      t.total,
                      t.hits,
                      t.accuracy === null
                        ? ""
                        : Math.round(100 * t.accuracy) + "%",
                      g.bets[t.id] ?? "",
                      ...r.byRound.map(
                        (r) => r.teams.find((x) => x.id === t.id)?.points,
                      ),
                    ]),
                  ]),
                  "text/csv",
                );
              }}
            >
              Resultados CSV
            </button>
          </div>
          <button className="danger" onClick={reset}>
            Reiniciar partida
          </button>
          {g.teams.length > 0 && (
            <fieldset>
              <legend>Corrección de puntuación</legend>
              <label>
                Equipo
                <select value={team} onChange={(e) => setTeam(e.target.value)}>
                  {g.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Puntos a sumar o restar
                <input
                  type="number"
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                />
              </label>
              <label>
                Justificación
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <div className="toolbar">
                <button
                  onClick={() => edit((s) => adjust(s, team, points, reason))}
                >
                  Aplicar ajuste
                </button>
                <button
                  disabled={
                    g.events.at(-1)?.kind !== "adjust" || g.phase === "tie"
                  }
                  onClick={() =>
                    edit((s) => {
                      if (
                        s.phase !== "tie" &&
                        s.events.at(-1)?.kind === "adjust"
                      ) {
                        s.events.pop();
                        log(s, "Último ajuste deshecho");
                      }
                    })
                  }
                >
                  Deshacer ajuste
                </button>
              </div>
            </fieldset>
          )}
          <details>
            <summary>Historial y evolución del marcador</summary>
            {g.events
              .slice()
              .reverse()
              .map((e) => (
                <p key={e.id}>
                  {g.teams.find((t) => t.id === e.team)?.name} · {e.points} pts
                  · {e.reason}
                </p>
              ))}
            {g.logs
              .slice()
              .reverse()
              .map((l, i) => (
                <small key={i}>
                  {new Date(l.at).toLocaleTimeString()} · {l.text}
                </small>
              ))}
          </details>
        </div>
      </div>
    </div>
  );
}
