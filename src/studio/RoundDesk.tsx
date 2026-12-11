import { useState, type ReactNode } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Disc3,
  Flag,
  ListMusic,
  Trophy,
  SkipForward,
  AudioLines,
} from "lucide-react";
import { type Game, rounds } from "../game/types";
import { roundBriefs } from "../game/roundBriefs";
import {
  current,
  answerTime,
  beginSingingTie,
  leaders,
  nextSingingWord,
  nextScoringRound,
  phases,
  resolveSinging,
  openSinging,
  showSingingWord,
  skip,
  moreLevels,
  undoQuestion,
} from "../game/engine";
import {
  bonusPoints,
  bonusTurns,
  singingPrompt,
  singingSeconds,
  singingWords,
} from "../game/singing";
import { instrumentalHint } from "../game/instrumental";
import { issues } from "../game/report";
import { Check, type StudioProps } from "./shared";
import { manualTracks } from "../game/questionClips";
import { clipRange, stop } from "../media/audio";
import { QuickScore, QuestionRecap } from "./QuickScore";
function clueLabel(g: Game) {
  if (g.phase !== "locked")
    return moreLevels(g)
      ? `Saltar espera · Pista ${g.level + 1}`
      : "Saltar espera y revelar sin acierto";
  return moreLevels(g)
    ? "Escuchar pista " +
        (g.level + 1) +
        " · " +
        (3 - g.level) +
        (g.level === 2 ? " punto" : " puntos")
    : "Revelar sin acierto";
}
export function nextLabel(g: Game) {
  return {
    welcome: "Comenzar concurso",
    draw: "Abrir primera ronda",
    intro: "Comenzar pregunta",
    bets: "Mostrar clasificación",
    ready:
      current(g)?.asset || current(g)?.youtubeUrl
        ? "Reproducir fragmento"
        : "Iniciar tiempo de respuesta",
    playing: g.round === 4 ? clueLabel(g) : "Abrir respuestas",
    answer: g.round === 4 ? clueLabel(g) : "Cerrar y revelar",
    locked: g.round === 4 ? clueLabel(g) : "Revelar y puntuar",
    reveal: "Puntuar equipos",
    validate: "Guardar resultados existentes",
    scored:
      g.index === g.queue.length - 1
        ? "Mostrar clasificación"
        : "Siguiente canción",
    break: nextScoringRound(g)
      ? "Continuar a la siguiente ronda"
      : g.round === 5 && g.singing?.kind === "bonus"
        ? leaders(g).length > 1
          ? "Jugar desempate"
          : "Presentar podio"
        : "Abrir Palabra cantada",
    podium: "Premiación",
    tie: "Resolver desempate",
  }[g.phase];
}
type DeskProps = StudioProps & {
  go: () => void;
  waitingMusic: ReactNode;
  play: (repeat?: boolean, reveal?: boolean, local?: boolean) => void;
  audioNotice: {
    mode: "failed" | "local" | "external" | "ended" | "revealing";
    message: string;
  } | null;
  awardInstrumental: (question: string, team: string, level: number) => void;
  nextInstrumentalClue: () => void;
  externalAudio: () => void;
  enableYouTube: () => void;
  pause: () => void;
  tab: (t: string) => void;
  backToShow: () => void;
  connected: boolean;
};
export function MusicTransport({
  g,
  go,
  play,
  pause,
  source,
}: Pick<DeskProps, "g" | "go" | "play" | "pause"> & {
  source?: NonNullable<DeskProps["audioNotice"]>["mode"];
}) {
  if (g.round === 3 && source !== "external")
    return (
      <div className="music-controls">
        <p className="track-instruction">
          El preludio se corta automáticamente y abre el reloj.
        </p>
      </div>
    );
  const resumable = source !== "external" && source !== "ended";
  return (
    <div className="music-controls" role="group" aria-label="Control de pista">
      {resumable && (
        <button onClick={pause}>
          {g.resumePhase ? <Play /> : <Pause />}
          {g.resumePhase ? "Reanudar pista" : "Pausar pista"}
        </button>
      )}
      {source !== "external" && (
        <button
          onClick={() => play(true)}
          disabled={!!g.resumePhase && resumable}
        >
          <RotateCcw /> Repetir pista
        </button>
      )}
      {g.round !== 4 && (
        <button className="primary" onClick={go}>
          <SkipForward /> Abrir respuestas
        </button>
      )}
    </div>
  );
}
export function Desk(p: DeskProps) {
  const { g, edit, error, go, play, pause, tab } = p,
    song = current(g),
    dx = issues(g);
  const [sub, setSub] = useState("");
  const [guideOpen, setGuideOpen] = useState(true);
  const guide = (content: ReactNode) => (
    <details
      className="answer-guide"
      open={guideOpen}
      onToggle={(event) => setGuideOpen(event.currentTarget.open)}
    >
      <summary>Guía privada del conductor</summary>
      {content}
    </details>
  );
  if (g.overlay)
    return (
      <section className="desk pane">
        <div className="kicker">
          <Trophy /> MARCADOR AL AIRE
        </div>
        <h2>Clasificación en pantalla</h2>
        <p>
          {g.round === 3
            ? "El preludio y el reloj siguen su curso."
            : "La pregunta se conserva mientras los equipos consultan sus puntos."}
        </p>
        <button className="primary" onClick={p.backToShow}>
          Volver al concurso
        </button>
      </section>
    );
  if (g.phase === "welcome")
    return (
      <div className="desk pane">
        <div className="kicker">
          <AudioLines /> ANTES DE SALIR AL AIRE
        </div>
        <h2>Preparar el concurso</h2>
        <div className="diagnostics">
          <button onClick={() => tab("Equipos")}>
            <b>{g.teams.length}</b>
            <span>Equipos</span>
            <small>{g.people.length} participantes</small>
          </button>
          <button onClick={() => tab("Repertorio")}>
            <b>{g.songs.filter((s) => s.active).length}</b>
            <span>Canciones activas</span>
            <small>
              {
                g.songs.filter((s) => s.active && (s.asset || s.youtubeUrl))
                  .length
              }{" "}
              fuentes de música
            </small>
          </button>
          <button onClick={() => tab("Sesión")}>
            <b>
              {dx.estimate}
              <em> min</em>
            </b>
            <span>Duración estimada</span>
            <small>{g.mode} · 5 rondas</small>
          </button>
        </div>
        <details open={undefined}>
          <summary>Diagnóstico previo</summary>
          <p>
            {
              g.songs.filter((s) => s.active && s.round === 3 && s.cut === null)
                .length
            }{" "}
            cortes de letra pendientes.
          </p>
          <p>
            {dx.teams
              ? "Bloqueante · Registra participantes y sortea los equipos."
              : "Correcto · Equipos conformados."}
          </p>
          <p>
            {dx.emptyRepertoire
              ? "Bloqueante · Activa canciones en Repertorio."
              : "Correcto · Repertorio seleccionado."}
          </p>
          {dx.lyrics.length > 0 && (
            <p>
              {dx.lyrics.length} respuestas de letra por completar en
              Repertorio.
            </p>
          )}
          <p>
            {dx.audio.length +
              " fragmentos pendientes de audio o configuración."}
          </p>
          <p>
            {dx.years.length +
              " años pendientes de verificación. Al comenzar puedes excluirlos de la puntuación."}
          </p>
          <p>
            {p.connected
              ? "Pantalla pública conectada."
              : "Pantalla pública pendiente de abrir."}
          </p>
        </details>
        {dx.audio.length > 0 && (
          <Check
            label="Usar audio manual para los fragmentos pendientes"
            value={g.manual}
            onChange={(v) =>
              edit((s) => {
                s.manual = v;
              })
            }
          />
        )}
        <div className="toolbar">
          <button className="primary" onClick={go}>
            <Play /> Comenzar concurso
          </button>
          {p.waitingMusic}
          <button onClick={() => tab("Equipos")}>Preparar equipos</button>
        </div>
      </div>
    );
  if (g.phase === "tie" && g.singing) {
    const { kind, step, deadline, index, completed } = g.singing;
    const bonus = kind === "bonus";
    const turn = (completed?.length ?? 0) + 1;
    const teams = g.teams.filter((team) => g.tieIds.includes(team.id));
    return (
      <section className="desk pane">
        <div className="kicker">
          <Trophy />
          {bonus ? `RONDA 5 · VUELTA ${turn} DE ${bonusTurns}` : "DESEMPATE"}
        </div>
        <h2>{bonus ? rounds[5] : "Desempate de Palabra cantada"}</h2>
        <p>{singingPrompt}</p>
        <p className="tie-eligible">
          {bonus
            ? `+${bonusPoints} puntos para el primer equipo que cante dos fragmentos válidos.`
            : "Compiten " +
              new Intl.ListFormat("es").format(teams.map((team) => team.name)) +
              "."}
        </p>
        {guide(
          <div className="private-track">
            <div>
              <small>PALABRA DEL RETO</small>
              <b>{singingWords[index]}</b>
              <p>
                Da el turno al primer equipo que levante la mano. Valen
                villancicos y canciones de Navidad o fin de año. Comprueba que
                sean dos canciones distintas y que se oiga la palabra en ambos
                fragmentos.
              </p>
            </div>
          </div>,
        )}
        {step === "ready" && (
          <div className="toolbar">
            <button className="primary" onClick={() => edit(showSingingWord)}>
              <Play /> Mostrar palabra · {singingSeconds} s
            </button>
            <button onClick={() => edit(nextSingingWord)}>
              Cambiar palabra
            </button>
          </div>
        )}
        {step === "thinking" && (
          <div className="toolbar">
            <strong>
              {Math.max(0, Math.ceil(((deadline ?? 0) - Date.now()) / 1000))} s
            </strong>
            <button onClick={() => edit(openSinging)}>Dar paso al canto</button>
          </div>
        )}
        {step === "sing" && (
          <>
            <section className="quickscore" aria-label="Ganador del reto">
              <h3>¿Quién cantó dos canciones válidas?</h3>
              <div className="team-actions">
                {teams.map((team) => (
                  <button
                    className="team-action"
                    key={team.id}
                    onClick={() =>
                      edit((draft) => resolveSinging(draft, team.id))
                    }
                  >
                    <i style={{ background: team.color }} />
                    <span>{team.name}</span>
                    <strong>{bonus ? `Ganó +${bonusPoints}` : "Ganó"}</strong>
                  </button>
                ))}
              </div>
            </section>
            <div className="toolbar tie-actions">
              {!bonus && (
                <button onClick={() => edit(nextSingingWord)}>
                  Otra palabra
                </button>
              )}
              <button onClick={() => edit((draft) => resolveSinging(draft))}>
                {bonus
                  ? turn < bonusTurns
                    ? "Sin ganador · siguiente vuelta"
                    : "Sin ganador · cerrar ronda"
                  : "Compartir primer lugar"}
              </button>
            </div>
          </>
        )}
      </section>
    );
  }
  const revealAudio = ["reveal", "validate"].includes(g.phase);
  const track = song;
  const failed = p.audioNotice?.mode === "failed";
  const external = p.audioNotice?.mode === "external";
  const revealing = p.audioNotice?.mode === "revealing";
  const manual = manualTracks(g);
  const canRepeatPrelude =
    g.round === 3 &&
    ["answer", "locked"].includes(g.phase) &&
    (song?.asset || (g.settings.youtubeInStudio && song?.youtubeUrl));
  const cue = track ? clipRange(track, g.level, revealAudio) : undefined;
  const needsSource =
    g.phase === "ready" &&
    !!song?.youtubeUrl &&
    !song.asset &&
    !g.settings.youtubeInStudio;
  return (
    <div className="desk pane">
      <div className="kicker">
        <Flag /> CONTROL DE RONDA {g.round}
      </div>
      <h2>
        {["reveal", "validate"].includes(g.phase)
          ? "Registrar resultados"
          : g.round === 4 && g.phase === "locked"
            ? "Pista terminada"
            : phases[g.phase]}
      </h2>
      {needsSource && !failed && (
        <div className="audio-notice">
          <p>
            Abre el reproductor privado de YouTube para escuchar la canción.
          </p>
          <div className="toolbar">
            <button
              className="primary"
              onClick={p.enableYouTube}
              disabled={!!g.resumePhase}
            >
              <Play /> Activar YouTube en la cabina privada
            </button>
            <button onClick={p.externalAudio} disabled={!!g.resumePhase}>
              Usar audio externo
            </button>
          </div>
        </div>
      )}
      {song &&
        [
          "intro",
          "ready",
          "playing",
          "answer",
          "locked",
          "reveal",
          "validate",
          "scored",
        ].includes(g.phase) &&
        guide(
          <div className="private-track">
            <Disc3 />
            <div>
              <small>
                PREGUNTA {g.index + 1} DE {g.queue.length}
              </small>
              <b>{song.title}</b>
              <span>{song.artist}</span>
              {g.round === 2 && (
                <p className="private-lyric-answer">
                  <strong>Año exacto</strong>{" "}
                  {song.year ?? "Sin año registrado"}
                  {!song.yearScored && " · No puntúa"}
                </p>
              )}
              {g.round === 3 && (
                <div className="private-lyric-answer">
                  <small>Frase que deben completar</small>
                  <p>
                    {song.lyricAnswer?.trim()
                      ? "«" + song.lyricAnswer.trim() + "»"
                      : "Frase pendiente en Repertorio."}
                  </p>
                </div>
              )}
              {song.reference && <p>{song.reference}</p>}
            </div>
          </div>,
        )}
      {g.round === 2 &&
        song?.yearScored &&
        (!song.verified || !song.year) &&
        [
          "intro",
          "ready",
          "playing",
          "answer",
          "locked",
          "validate",
          "reveal",
        ].includes(g.phase) &&
        !g.events.some(
          (e) => e.question === song.id && e.kind === "answer",
        ) && (
          <button
            onClick={() =>
              edit((d) => {
                const active = current(d);
                if (
                  active?.id === song.id &&
                  !d.events.some(
                    (e) => e.question === active.id && e.kind === "answer",
                  )
                )
                  active.yearScored = false;
              })
            }
          >
            Excluir el año de esta pregunta
          </button>
        )}
      {p.audioNotice && (
        <div className="audio-notice" role={failed ? "alert" : "status"}>
          <b>
            {failed
              ? "El audio se interrumpió"
              : external
                ? "Audio externo"
                : p.audioNotice.mode === "ended"
                  ? "Fin de la pista"
                  : revealing
                    ? "Escuchen la continuación"
                    : "Respaldo local"}
          </b>
          {p.audioNotice.mode !== "ended" && <p>{p.audioNotice.message}</p>}
          {external && cue && (
            <small>
              Corte · {cue.start.toLocaleString("es-CO")} a{" "}
              {(cue.start + cue.length).toLocaleString("es-CO")} s
            </small>
          )}
          {failed && !revealAudio && (
            <small>El tiempo de respuesta sigue detenido.</small>
          )}
          {failed && (
            <div className="toolbar">
              <button
                className="primary"
                onClick={() => play(false, revealAudio)}
              >
                <RotateCcw />
                Reintentar
              </button>
              {track?.asset && track.youtubeUrl && (
                <button onClick={() => play(false, revealAudio, true)}>
                  <Play />
                  Usar respaldo local
                </button>
              )}
              <button onClick={() => p.externalAudio()}>
                Usar audio externo
              </button>
            </div>
          )}
        </div>
      )}
      {g.round !== 3 &&
        ["intro", "ready", "scored"].includes(g.phase) &&
        (song?.asset || song?.youtubeUrl || g.phase === "intro") && (
          <label className="track-mode">
            <span>Duración de la pista</span>
            <select
              value={manual ? "manual" : "auto"}
              onChange={(event) => {
                const mode = event.target
                  .value as Game["settings"]["fragmentMode"];
                edit((draft) => {
                  draft.settings.fragmentMode = mode;
                });
              }}
            >
              <option value="manual">Manual</option>
              <option value="auto">Corte automático</option>
            </select>
          </label>
        )}
      {g.round === 4 &&
        song &&
        ["intro", "ready", "playing", "answer", "locked"].includes(g.phase) && (
          <section className="quickscore" aria-label="Primer acierto">
            <div className="verdict-heading">
              <h3>Pista {g.level} de 3</h3>
              <span>
                {4 - g.level} {g.level === 3 ? "punto" : "puntos"} para el
                primero
              </span>
            </div>
            <p>Marca al primer equipo que diga el título correcto.</p>
            {instrumentalHint(song, g.level) && (
              <p className="instrumental-hint">
                {instrumentalHint(song, g.level)}
              </p>
            )}
            {g.phase !== "intro" && (
              <div className="toolbar">
                <button onClick={p.nextInstrumentalClue}>
                  <SkipForward /> {clueLabel(g)}
                </button>
              </div>
            )}
            {["playing", "answer", "locked"].includes(g.phase) && (
              <div className="team-actions">
                {g.teams.map((team) => (
                  <button
                    className="team-action"
                    key={team.id}
                    onClick={() =>
                      p.awardInstrumental(song.id, team.id, g.level)
                    }
                  >
                    <i style={{ background: team.color }} />
                    <span>{team.name}</span>
                    <strong>Acertó +{4 - g.level}</strong>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      {g.phase === "playing" && (
        <div className="desk-transport">
          {!external && g.round !== 3 && g.round !== 4 && (
            <p className="track-instruction">
              {manual
                ? "Abre las respuestas cuando quieras pasar al reloj."
                : "El reloj comienza al terminar el corte."}
            </p>
          )}
          <MusicTransport
            g={g}
            go={go}
            play={play}
            pause={pause}
            source={p.audioNotice?.mode}
          />
        </div>
      )}
      {g.phase === "break" && (
        <p>La clasificación sigue en pantalla hasta que decidas continuar.</p>
      )}
      {["break", "scored"].includes(g.phase) &&
        song &&
        g.played.at(-1) === song.id &&
        g.events.at(-1)?.question === song.id && (
          <button
            onClick={() => {
              if (
                confirm(
                  "¿Deshacer los puntos de esta pregunta y volver a validarla?",
                )
              )
                edit(undoQuestion);
            }}
          >
            Revisar última puntuación
          </button>
        )}
      {["scored", "break"].includes(g.phase) &&
        song &&
        g.events.some((e) => e.kind === "answer" && e.question === song.id) && (
          <QuestionRecap g={g} song={song} />
        )}
      {["reveal", "validate"].includes(g.phase) && song && (
        <QuickScore key={song.id} g={g} edit={edit} song={song} />
      )}
      {g.phase === "scored" && (
        <p role="status">
          Puntos registrados.{" "}
          {g.settings.update === "round"
            ? "La proyección se actualizará al cerrar la ronda."
            : "Los equipos ya pueden ver su saldo."}
        </p>
      )}
      {g.phase === "podium" && leaders(g).length > 1 && (
        <button onClick={() => edit(beginSingingTie)}>Jugar desempate</button>
      )}
      {g.phase === "ready" &&
        song &&
        !song.asset &&
        !song.youtubeUrl &&
        !g.manual && (
          <Check
            label="Usar control manual para esta grabación"
            value={false}
            onChange={(b) =>
              edit((s) => {
                s.manual = b;
              })
            }
          />
        )}
      <div className="toolbar">
        {!failed &&
          !needsSource &&
          !(g.round === 3 && g.phase === "answer") &&
          !(g.round === 4 && ["answer", "locked"].includes(g.phase)) &&
          (!["podium", "tie", "validate", "reveal", "playing"].includes(
            g.phase,
          ) ||
            (["validate", "reveal"].includes(g.phase) &&
              g.teams.every((t) => g.answers[t.id].reviewed))) && (
            <button
              className="primary"
              disabled={g.overlay || !!g.resumePhase}
              onClick={go}
            >
              <SkipForward />
              {nextLabel(g)}
            </button>
          )}
        {canRepeatPrelude && (
          <button onClick={() => play(true)}>
            <RotateCcw /> Repetir preludio
          </button>
        )}
        {!external &&
          g.round !== 3 &&
          g.phase !== "playing" &&
          (g.phase === "answer" || g.resumePhase) && (
            <>
              <button disabled={g.overlay} onClick={() => pause()}>
                {g.resumePhase || g.phase === "ready" ? <Play /> : <Pause />}
                {g.resumePhase
                  ? "Reanudar"
                  : g.phase === "ready"
                    ? "Reproducir"
                    : "Pausar"}
              </button>
              {g.round !== 4 && (
                <button disabled={g.overlay} onClick={() => play(true)}>
                  <RotateCcw />
                  Repetir
                </button>
              )}
            </>
          )}
        {!failed &&
          !revealing &&
          ["reveal", "validate"].includes(g.phase) &&
          (track?.asset ||
            (g.settings.youtubeInStudio && track?.youtubeUrl)) && (
            <button onClick={() => play(false, true)}>
              <Play />
              {g.round === 3 ? "Escuchar continuación" : "Escuchar revelación"}
            </button>
          )}
      </div>
      {["ready", "locked", "reveal", "validate", "playing", "answer"].includes(
        g.phase,
      ) && (
        <details>
          <summary>Opciones de pregunta</summary>
          {g.phase === "ready" && (
            <button onClick={() => edit(answerTime)}>
              Iniciar tiempo con audio externo
            </button>
          )}
          <div className="toolbar">
            {g.phase === "playing" &&
              g.round !== 3 &&
              !p.audioNotice &&
              !g.resumePhase && (
                <>
                  {track?.asset && track.youtubeUrl && (
                    <button onClick={() => play(false, false, true)}>
                      Usar respaldo local
                    </button>
                  )}
                  <button onClick={p.externalAudio}>Usar audio externo</button>
                </>
              )}
            <button
              onClick={() => {
                if (confirm("¿Omitir esta pregunta para todos los equipos?")) {
                  stop();
                  edit(skip);
                }
              }}
            >
              Omitir pregunta
            </button>
            {g.phase === "ready" && (
              <>
                <select
                  aria-label="Canción sustituta"
                  value={sub}
                  onChange={(e) => setSub(e.target.value)}
                >
                  <option value="">Sustituir por…</option>
                  {g.songs
                    .filter(
                      (s) =>
                        s.round === g.round &&
                        !g.queue.includes(s.id) &&
                        !g.played.includes(s.id) &&
                        !g.skipped.includes(s.id),
                    )
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                </select>
                <button
                  onClick={() => {
                    if (!sub) return error("Selecciona la sustitución.");
                    edit((s) => {
                      const old = s.queue[s.index];
                      s.songs.find((v) => v.id === old)!.active = false;
                      s.songs.find((v) => v.id === sub)!.active = true;
                      s.queue[s.index] = sub;
                    });
                    setSub("");
                  }}
                >
                  Sustituir
                </button>
              </>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
export function Rundown({ g }: { g: Game }) {
  return (
    <aside className="rundown" aria-label="Guion de rondas">
      <div className="rundown-top">
        <ListMusic />
        <strong>Escaleta del concurso</strong>
      </div>
      {([1, 2, 3, 4, 5] as const).map((round) => (
        <div
          key={round}
          className={
            "round-item " +
            (g.started && g.round === round ? "current" : "")
          }
        >
          <div className="round-no">
            {round === 5 ? <Trophy size={18} /> : String(round).padStart(2, "0")}
          </div>
          <div>
            <small>RONDA {round}</small>
            <b>{rounds[round]}</b>
          </div>
          {round !== 5 && (
            <span>
              {g.songs.filter((s) => s.active && s.round === round).length}{" "}
              ♫
            </span>
          )}
          <p className="round-instruction">{roundBriefs[round].instruction}</p>
          <p className="round-results">
            <strong>Registro</strong> {roundBriefs[round].results}
          </p>
        </div>
      ))}
      <div className="rundown-end">
        <Disc3 size={16} /> {g.mode} <span>Christmas Edition</span>
      </div>
    </aside>
  );
}
