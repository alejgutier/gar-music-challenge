import { useEffect, useState, useRef } from "react";
import {
  Clapperboard,
  Disc3,
  ExternalLink,
  Eye,
  Layers,
  Monitor,
  Music2,
  Radio,
  RotateCcw,
  Users,
  Trophy,
  X,
  FlaskConical,
  Clock3,
  SlidersHorizontal,
} from "lucide-react";
import { useHost } from "./game/host";
import {
  advance,
  commit,
  answerTime,
  current,
  fresh,
  lock,
  markInstrumentalWinner,
  pause,
  start,
  toggleBoard,
} from "./game/engine";
import type { Game } from "./game/types";
import { issues, report } from "./game/report";
import { publicState } from "./stage/public";
import { Stage, useNow } from "./stage/Stage";
import { Board } from "./stage/Board";
import { Teams } from "./studio/Teams";
import { Library } from "./studio/Library";
import { Settings } from "./studio/Settings";
import { Desk, MusicTransport, Rundown } from "./studio/RoundDesk";
import { Check } from "./studio/shared";
import { prepareLineup } from "./game/catalog";
import { rhythmPatterns } from "./game/rhythm";
import { manualTracks } from "./game/questionClips";
import * as audio from "./media/audio";
import { stopVideo, videoClip } from "./media/youtube";

import { useAsset } from "./media/useAsset";
const tabs = [
  ["Estudio", Clapperboard],
  ["Equipos", Users],
  ["Repertorio", Disc3],
  ["Marcador", Trophy],
  ["Sesión", SlidersHorizontal],
] as const;
const openingMusic = {
  title: "Ojitos hechiceros",
  link: "https://www.youtube.com/watch?v=YRsDY-OMvSw",
  volume: 0.28,
  length: 58,
};
const moments = [
  "DOOM DOOM DOOM",
  "Riesgo musical materializado",
  "Modelo de predicción musical fallido",
  "Alto riesgo de desafinación",
  "Resultado fuera del apetito de riesgo",
  "El modelo necesita reentrenamiento",
  "Se detectó drift musical",
];
const clock = (ms: number) =>
  [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
function clipKey(s: Game) {
  const phase = ["ready", "playing"].includes(s.phase)
    ? "clip"
    : ["reveal", "validate"].includes(s.phase)
      ? "reveal"
      : s.phase;
  return [s.id, s.queue[s.index], s.level, phase].join("/");
}
type AudioNotice = {
  key: string;
  mode: "failed" | "external" | "local" | "ended" | "revealing";
  message: string;
};
export default function App({ practice }: { practice: boolean }) {
  const { g, edit, ref, err, error, saved, connected } = useHost(practice),
    [tab, openTab] = useState("Estudio"),
    [moment, setMoment] = useState(moments[0]),
    [confirmYears, ack] = useState(false),
    [waitingVideo, setWaitingVideo] = useState(false),
    [audioNotice, setAudioNotice] = useState<AudioNotice | null>(null);
  const now = useNow(),
    ambient = useAsset(g?.settings.ambient ?? ""),
    ambientRef = useRef<HTMLAudioElement>(null),
    resetDialog = useRef<HTMLDialogElement>(null);
  function stopWaitingVideo() {
    stopVideo();
    setWaitingVideo(false);
  }
  function stopWaitingMusic() {
    stopWaitingVideo();
    ambientRef.current?.pause();
  }
  function playWaitingMusic() {
    const s = ref.current;
    if (s?.phase !== "welcome") return;
    ambientRef.current?.pause();
    error("");
    setWaitingVideo(true);
    try {
      videoClip(
        openingMusic.link,
        [{ start: 0, length: openingMusic.length }],
        openingMusic.volume * s.settings.volume,
        () => setWaitingVideo(false),
        (message) => {
          setWaitingVideo(false);
          error(message);
        },
        true,
      );
    } catch (cause) {
      setWaitingVideo(false);
      error(
        cause instanceof Error
          ? cause.message
          : "No se pudo iniciar la música.",
      );
    }
  }
  function restart(clearSetup: boolean) {
    const s = ref.current;
    if (!s) return;
    resetDialog.current?.close();
    audio.stop();
    stopWaitingMusic();
    ack(false);
    setMoment(moments[0]);
    setAudioNotice(null);
    openTab("Estudio");
    edit((draft) => {
      const initial = fresh();
      if (!clearSetup) {
        initial.teams = draft.teams;
        initial.people = draft.people;
        initial.songs = draft.songs;
        prepareLineup(initial.songs, draft.mode);
        initial.mode = draft.mode;
        initial.settings = draft.settings;
        initial.compact = draft.compact;
        initial.manual = draft.manual;
      }
      Object.assign(draft, initial);
    });
  }
  function enableYouTube() {
    const s = ref.current;
    if (
      !s ||
      s.phase !== "ready" ||
      s.overlay ||
      s.resumePhase ||
      !current(s)?.youtubeUrl
    )
      return;
    edit((draft) => {
      draft.settings.youtubeInStudio = true;
    });
    void play();
  }
  function project() {
    const url = new URL(location.href);
    url.searchParams.set("pantalla", "1");
    const w = window.open(url, "gar-stage-" + practice);
    if (!w) error("Habilita las ventanas emergentes para abrir la proyección.");
    else w.focus();
  }
  async function play(repeat = false, reveal = false, local = false) {
    const s = ref.current;
    if (
      !s ||
      s.overlay ||
      (s.resumePhase && !(repeat && audioNotice?.mode === "ended"))
    )
      return;
    const song = current(s);
    if (!song || (reveal && !["reveal", "validate"].includes(s.phase))) return;
    const replayPrelude =
      s.round === 3 &&
      repeat &&
      !reveal &&
      ["answer", "locked"].includes(s.phase);
    if (!reveal && !replayPrelude) {
      if (!["ready", "playing", "answer"].includes(s.phase)) return;
      if (s.round === 4 && repeat && s.phase === "answer") return;
      if (s.round === 3 && (repeat || s.phase === "answer")) return;
    }
    const lyricReveal = s.round === 3 && reveal;
    const useLocal = local || !s.settings.youtubeInStudio;
    const manual = !reveal && manualTracks(s);
    if (song.youtubeUrl && useLocal && !song.asset) return;
    openTab("Estudio");
    setAudioNotice(null);
    if (!song.asset && !song.youtubeUrl) {
      if (!s.manual) return error("Falta el archivo de audio.");
      if (!reveal) {
        edit((d) => {
          d.phase = "playing";
          d.deadline = null;
          d.resumePhase = null;
        });
      }
      return;
    }
    audio.unlock();
    if (!reveal)
      edit((d) => {
        d.phase = "playing";
        d.resumePhase = null;
        d.deadline = null;
        if (replayPrelude) d.remaining = 0;
      });
    const key = clipKey(ref.current!);
    const sameClip = () => ref.current && clipKey(ref.current) === key;
    const revealing: AudioNotice = {
      key,
      mode: "revealing",
      message: "La canción continúa desde el corte.",
    };
    if (lyricReveal) setAudioNotice(revealing);
    const useBackupNotice = () =>
      setAudioNotice(
        lyricReveal
          ? revealing
          : {
              key,
              mode: "local",
              message: "Reproduciendo el archivo de respaldo.",
            },
      );
    if (local) useBackupNotice();
    const failed = (msg: string) => {
      if (!sameClip()) return;
      if (!reveal)
        edit((d) => {
          if (d.phase === "playing") {
            d.phase = "ready";
            d.resumePhase = null;
          }
        });
      setAudioNotice({ key, mode: "failed", message: msg });
    };
    try {
      await audio.segment(
        song,
        s.level,
        s.settings.volume,
        () => {
          if (!sameClip()) return;
          if (manual) {
            setAudioNotice({
              key,
              mode: "ended",
              message: "La pista terminó.",
            });
          } else if (reveal) setAudioNotice(null);
          else if (
            !ref.current?.resumePhase &&
            (!ref.current?.overlay || s.round === 3)
          ) {
            setAudioNotice(null);
            edit(answerTime);
          } else {
            setAudioNotice({
              key,
              mode: "ended",
              message: "La pista terminó.",
            });
          }
        },
        reveal,
        failed,
        useLocal,
        useBackupNotice,
        manual,
        s.round === 3,
      );
    } catch (e) {
      failed(e instanceof Error ? e.message : "No se pudo reproducir.");
    }
  }
  function externalAudio() {
    const s = ref.current;
    if (
      !s ||
      s.overlay ||
      s.resumePhase ||
      !["ready", "playing", "validate", "reveal"].includes(s.phase)
    )
      return;
    audio.stop();
    if (s.phase === "ready")
      edit((d) => {
        d.phase = "playing";
        d.deadline = null;
      });
    setAudioNotice({
      key: clipKey(ref.current!),
      mode: "external",
      message: ["playing", "ready"].includes(s.phase)
        ? s.round === 4
          ? "Reproduce el instrumental desde tu equipo externo. Corta el sonido en ese equipo cuando haya un acierto."
          : "Reproduce la música desde tu equipo externo. Pulsa Abrir respuestas cuando acabe la música."
        : "Reproduce la continuación desde tu equipo externo.",
    });
  }
  function freeze() {
    const s = ref.current;
    if (!s || s.overlay || s.round === 3) return;
    if (s.phase === "playing") {
      if (
        audioNotice?.key === clipKey(s) &&
        ["external", "ended"].includes(audioNotice.mode)
      )
        return;
      if (s.resumePhase)
        void audio.resume().catch(() => error("No se pudo reanudar el audio."));
      else audio.hold();
    }
    edit(pause);
  }
  function board() {
    const s = ref.current;
    if (!s || ["break", "podium"].includes(s.phase)) return;
    if (!s.resumePhase && s.round !== 3 && s.phase !== "tie") {
      if (s.overlay)
        void audio.resume().catch(() => error("No se pudo reanudar."));
      else audio.hold();
    }
    edit(toggleBoard);
  }
  function playReadyQuestion() {
    const state = ref.current;
    if (state?.phase !== "ready") return;
    const track = current(state);
    if (track?.asset || track?.youtubeUrl) void play();
    else edit(answerTime);
  }
  function next() {
    const s = ref.current;
    if (
      !s ||
      s.overlay ||
      s.phase === "tie" ||
      (s.resumePhase && s.phase !== "playing")
    )
      return;
    if (
      s.round === 3 &&
      (s.phase === "answer" ||
        (s.phase === "playing" && audioNotice?.mode !== "external"))
    )
      return;
    if (s.phase === "welcome") {
      if (confirmYears) return;
      audio.unlock();
      const dx = issues(s);
      if (dx.teams) {
        openTab("Equipos");
        error("Registra los participantes y sortea los equipos para comenzar.");
        return;
      }
      if (dx.audio.length && !s.manual)
        return error("Importa los audios o selecciona el control manual.");
      if (dx.years.length && !confirmYears) {
        ack(true);
        return;
      }
      stopWaitingMusic();
      edit(start);
      return;
    }
    if (s.round === 4 && ["playing", "answer", "locked"].includes(s.phase)) {
      nextInstrumentalClue();
      return;
    }
    if (s.round !== 3 || s.phase !== "locked") audio.stop();
    setAudioNotice(null);
    if (s.phase === "playing") {
      edit((d) => {
        d.resumePhase = null;
        answerTime(d);
      });
      return;
    }
    if (s.phase === "intro" || s.phase === "scored") {
      edit(advance);
      if (ref.current?.phase === "break") return;
    }
    const currentState = ref.current!;
    if (currentState.phase === "ready") {
      playReadyQuestion();
      return;
    }
    if (currentState.phase === "answer" || currentState.phase === "locked") {
      edit((d) => {
        if (d.phase === "answer") lock(d);
        advance(d);
      });
      const revealed = ref.current;
      if (revealed?.round === 4 && revealed.phase === "ready")
        playReadyQuestion();
      if (revealed?.phase === "validate" && revealed.round === 3) {
        const track = current(revealed);
        if (track?.youtubeUrl || track?.asset) void play(false, true);
      }
      return;
    }
    if (["reveal", "validate"].includes(currentState.phase)) {
      if (currentState.teams.every((t) => currentState.answers[t.id].reviewed))
        edit((d) => {
          d.phase = "validate";
          commit(d);
        });
      return;
    }
    edit(advance);
  }
  function awardInstrumental(question: string, team: string, level: number) {
    const previous = ref.current;
    if (!previous || previous.phase === "scored") return;
    edit((draft) => markInstrumentalWinner(draft, question, team, level));
    if (ref.current?.phase === "scored") {
      audio.stop();
      setAudioNotice(null);
    }
  }
  async function startRhythm() {
    const state = ref.current;
    if (
      !state?.rhythm ||
      state.phase !== "tie" ||
      state.rhythm.step === "listening"
    )
      return;
    const { index } = state.rhythm;
    audio.stop();
    edit((draft) => {
      draft.rhythm!.step = "listening";
    });
    const isListening = () => {
      const live = ref.current;
      return (
        live?.id === state.id &&
        live.phase === "tie" &&
        live.rhythm?.index === index &&
        live.rhythm.step === "listening"
      );
    };
    try {
      await audio.playRhythm(rhythmPatterns[index], state.settings.volume);
      if (isListening())
        edit((draft) => {
          draft.rhythm!.step = "respond";
        });
    } catch {
      if (isListening()) {
        edit((draft) => {
          draft.rhythm!.step = "ready";
        });
        error("No se pudo reproducir el ritmo. Vuelve a intentarlo.");
      }
    }
  }
  function nextInstrumentalClue() {
    const state = ref.current;
    if (
      !state ||
      state.round !== 4 ||
      state.overlay ||
      !["playing", "answer", "locked"].includes(state.phase)
    )
      return;
    audio.stop();
    setAudioNotice(null);
    edit((draft) => {
      draft.resumePhase = null;
      if (draft.phase === "playing") answerTime(draft);
      lock(draft);
      advance(draft);
    });
    playReadyQuestion();
  }
  function back() {
    if (ref.current?.overlay) {
      board();
      return;
    }
    edit((s) => {
      if (s.overlay) return;
      if (s.resumePhase) return;
      if (s.phase === "validate" || s.phase === "reveal") return;
      else if (
        s.phase === "ready" &&
        s.level === 1 &&
        s.index === 0 &&
        s.round !== 5
      )
        s.phase = "intro";
    });
  }
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (
      !g ||
      resetDialog.current?.open ||
      e.repeat ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      (e.target instanceof HTMLElement &&
        e.target.closest("input,textarea,select,[contenteditable=true]"))
    )
      return;
    const key = e.key.toLowerCase(),
      sc = g.settings.shortcuts;
    if (key === "enter" && (e.target as HTMLElement)?.closest("button,a"))
      return;
    if (confirmYears) {
      if (key === "escape") ack(false);
      return;
    }
    const actions: Record<string, () => void> = {
      toggle: board,
      play: () =>
        g.phase === "ready" && !g.resumePhase ? void play() : freeze(),
      repeat: () => void play(true),
      next,
      confirm: next,
      back,
      doom: () =>
        edit((s) => {
          if (s.phase === "break") return;
          s.special = s.special ? "" : moments[0];
        }),
      full: () => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen();
      },
      close: () => {
        if (g.special)
          edit((s) => {
            s.special = "";
          });
        else if (g.overlay) board();
        else error("");
      },
    };
    const action = Object.keys(sc).find((k) => sc[k] === key);
    if (action) {
      e.preventDefault();
      actions[action]?.();
    }
  };
  useEffect(() => {
    const listener = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
      audio.stop();
    };
  }, []);
  useEffect(() => {
    if (!g?.deadline || g.phase !== "answer") return;
    const id = setTimeout(
      () =>
        edit((s) => {
          if (s.deadline && Date.now() >= s.deadline) lock(s);
        }),
      Math.max(0, g.deadline - Date.now()) + 5,
    );
    return () => clearTimeout(id);
  }, [g?.deadline, g?.phase, edit]);
  useEffect(() => {
    if (!g?.special) return;
    const id = setTimeout(
      () =>
        edit((s) => {
          s.special = "";
        }),
      6000,
    );
    return () => clearTimeout(id);
  }, [g?.special, edit]);
  useEffect(() => {
    const s = ref.current;
    if (s && ["break", "podium", "scored"].includes(s.phase)) audio.stop();
    if (
      s?.settings.sound &&
      ["break", "podium", "reveal", "locked", "intro", "bets"].includes(s.phase)
    )
      audio.sound(s.phase === "podium");
  }, [g?.phase]);
  useEffect(() => {
    const s = ref.current;
    if (!s) return;
    const upcoming = s.songs.find((song) => song.id === s.queue[s.index + 1]);
    audio.preload(upcoming?.asset ?? "");
  }, [g?.index, g?.round]);
  useEffect(() => {
    audio.stop();
    setWaitingVideo(false);
  }, [g?.id]);
  if (!g)
    return (
      <div className="waiting">
        <Disc3 />
        <h1>GAR Music Challenge</h1>
        <p>{err || "Abriendo el estudio…"}</p>
      </div>
    );
  const v = publicState(g),
    props = { g, edit, error },
    elapsed = g.started ? Math.max(0, (g.ended || now) - g.started) : 0;
  const controls = (
    <Desk
      key={g.id}
      {...props}
      go={next}
      waitingMusic={
        <button onClick={waitingVideo ? stopWaitingVideo : playWaitingMusic}>
          <Music2 />{" "}
          {waitingVideo
            ? "Detener música de espera"
            : "Poner «" + openingMusic.title + "»"}
        </button>
      }
      play={play}
      awardInstrumental={awardInstrumental}
      playRhythm={startRhythm}
      nextInstrumentalClue={nextInstrumentalClue}
      pause={freeze}
      tab={openTab}
      connected={connected}
      backToShow={board}
      audioNotice={audioNotice?.key === clipKey(g) ? audioNotice : null}
      externalAudio={externalAudio}
      enableYouTube={enableYouTube}
    />
  );
  return (
    <div className="shell">
      <header>
        <div className="mast">
          <div className="brand">
            <span className="record-logo">
              <Disc3 />
            </span>
            <div>
              <b>GAR Music Challenge</b>
              <small>
                CHRISTMAS EDITION <span>✦</span> 2026
              </small>
            </div>
          </div>
          <div className="head-tools">
            <button
              className="reset-button"
              onClick={() => resetDialog.current?.showModal()}
            >
              <RotateCcw /> Reiniciar partida
            </button>
            <a
              className="rehearse"
              href={practice ? "?" : "?ensayo=1"}
              target="_blank"
              rel="noreferrer"
            >
              <FlaskConical />
              {practice ? "Sesión oficial" : "Ensayo"}
            </a>
            <button className="project-btn" onClick={project}>
              <Monitor /> Pantalla pública <ExternalLink size={15} />
            </button>
          </div>
        </div>
      </header>
      <nav aria-label="Panel privado">
        <div>
          {tabs.map(([name, Icon]) => (
            <button
              key={name}
              aria-current={tab === name ? "page" : undefined}
              onClick={() => {
                openTab(name);
              }}
            >
              <Icon />
              {name}
            </button>
          ))}
          {tab !== "Estudio" && tab !== "Marcador" ? (
            <button
              className="nav-marker"
              disabled={["break", "podium"].includes(g.phase)}
              onClick={board}
            >
              <Layers />
              {g.overlay ? "Ocultar marcador" : "Mostrar marcador"}
              <kbd>{g.settings.shortcuts.toggle.toUpperCase()}</kbd>
            </button>
          ) : (
            <span className="private-label">
              <Radio /> CONTROL PRIVADO
            </span>
          )}
        </div>
      </nav>
      <main className="studio-main">
        <section
          id="gar-private-video"
          className="private-video"
          aria-labelledby="video-heading"
          hidden
        >
          <h2 id="video-heading">
            {waitingVideo ? openingMusic.title : "YouTube · Solo conductor"}
          </h2>
          <div>
            {waitingVideo ? (
              <div
                className="music-controls"
                role="group"
                aria-label="Música de espera"
              >
                <button className="primary" onClick={next}>
                  Entrar al concurso
                </button>
                <button onClick={stopWaitingVideo}>Detener</button>
              </div>
            ) : g.phase === "playing" && !g.overlay ? (
              <MusicTransport g={g} go={next} play={play} pause={freeze} />
            ) : (
              <p>Comparte la pantalla pública con los equipos.</p>
            )}
          </div>
        </section>
        {err && (
          <div className="notice" role="alert">
            {err}
            <button aria-label="Cerrar aviso" onClick={() => error("")}>
              <X />
            </button>
          </div>
        )}
        {practice && (
          <div className="practice">
            <FlaskConical /> Ensayo · progreso independiente de la sesión
            oficial
          </div>
        )}
        {tab === "Estudio" ? (
          <>
            <div className="section-head">
              <div>
                <div className="kicker">
                  <i /> PRODUCCIÓN EN VIVO
                </div>
                <h1>
                  Cabina de control<span>.</span>
                </h1>
              </div>
              <div className="master">
                <Clock3 />
                <div>
                  <small>RELOJ MAESTRO</small>
                  <strong>{clock(elapsed)}</strong>
                </div>
              </div>
            </div>
            <div
              className={
                "studio-grid " +
                (g.phase === "welcome" ? "" : "live-desk") +
                (g.round === 4 &&
                ["playing", "answer", "locked"].includes(g.phase) &&
                !g.overlay
                  ? " first-hit-desk"
                  : "")
              }
            >
              <div className="monitor">
                <div className="monitor-top">
                  <span>
                    <Monitor /> Retorno de programa
                  </span>
                  <small>
                    <i /> {v.label}
                  </small>
                </div>
                <Stage v={v} preview />
                <div className="monitor-bottom">
                  <span>
                    <Radio />
                    {connected ? "Proyección conectada" : "Vista previa local"}
                  </span>
                  <button
                    disabled={["break", "podium"].includes(g.phase)}
                    onClick={board}
                  >
                    <Layers />{" "}
                    {g.overlay ? "Ocultar marcador" : "Mostrar marcador"}{" "}
                    <kbd>{g.settings.shortcuts.toggle.toUpperCase()}</kbd>
                  </button>
                </div>
              </div>
              {g.phase === "welcome" ? <Rundown g={g} /> : controls}
            </div>
            {g.phase === "welcome" && controls}

            {ambient && g.phase === "welcome" && (
              <label>
                Ambientación
                <audio
                  ref={ambientRef}
                  controls
                  src={ambient}
                  onPlay={stopWaitingVideo}
                />
              </label>
            )}
            {g.started > 0 && (
              <details>
                <summary>Escaleta del concurso</summary>
                <Rundown g={g} />
              </details>
            )}
            {g.started > 0 && (
              <details>
                <summary>Reloj y ritmo del programa</summary>
                <p>
                  Restan {clock(Math.max(0, 3600000 - elapsed))} ·{" "}
                  {
                    g.songs.filter(
                      (s) =>
                        s.active &&
                        !g.played.includes(s.id) &&
                        !g.skipped.includes(s.id),
                    ).length
                  }{" "}
                  canciones pendientes.
                </p>
                <p>
                  Ronda actual:{" "}
                  {clock(
                    g.elapsedRounds[g.round] ??
                      (g.roundStart ? now - g.roundStart : 0),
                  )}{" "}
                  · Objetivo acumulado {[0, 16, 29, 39, 50, 55][g.round]} min ·
                  Diferencia{" "}
                  {Math.round(
                    elapsed / 60000 - [0, 16, 29, 39, 50, 55][g.round],
                  )}{" "}
                  min.
                </p>
                <p>
                  Final estimado:{" "}
                  {new Date(
                    (g.started || now) + issues(g).estimate * 60000,
                  ).toLocaleTimeString()}
                  . Ajusta las reservas en Repertorio.
                </p>
              </details>
            )}
            <details>
              <summary>Momentos especiales</summary>
              <div className="toolbar">
                <select
                  aria-label="Momento especial"
                  value={moment}
                  onChange={(e) => setMoment(e.target.value)}
                >
                  {moments.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <button
                  disabled={g.phase === "break"}
                  onClick={() =>
                    edit((s) => {
                      s.special = s.special ? "" : moment;
                    })
                  }
                >
                  {g.special ? "Cerrar momento" : "Lanzar al aire"}
                </button>
              </div>
            </details>
          </>
        ) : tab === "Equipos" ? (
          <Teams {...props} />
        ) : tab === "Repertorio" ? (
          <Library {...props} />
        ) : tab === "Sesión" ? (
          <Settings
            key={g.id}
            {...props}
            reset={() => resetDialog.current?.showModal()}
          />
        ) : (
          <div className="pane">
            <div className="toolbar">
              <button
                className="primary"
                disabled={["break", "podium"].includes(g.phase)}
                onClick={board}
              >
                <Eye />
                {g.overlay
                  ? "Ocultar clasificación"
                  : "Proyectar clasificación"}{" "}
                <kbd>{g.settings.shortcuts.toggle.toUpperCase()}</kbd>
              </button>
              <Check
                label="Marcador compacto durante preguntas"
                value={g.compact}
                onChange={(v) =>
                  edit((s) => {
                    s.compact = v;
                  })
                }
              />
            </div>
            {g.settings.update === "round" && (
              <p>
                La proyección acumula los resultados hasta el cierre de ronda.{" "}
                <button
                  onClick={() =>
                    edit((s) => {
                      s.settings.update = "question";
                    })
                  }
                >
                  Mostrar puntos en vivo
                </button>
              </p>
            )}
            <div className="stage">
              <Board
                v={{ ...v, board: g.phase === "podium" ? "final" : "full" }}
              />
            </div>
            {g.phase === "podium" && (
              <p>
                Ronda con más aciertos: {report(g).bestRound} · Canción más
                reconocida: {report(g).mostRecognized?.title}
              </p>
            )}
          </div>
        )}
      </main>
      <footer>
        <span>
          <Disc3 /> Viernes de GAR
        </span>
        <span>
          {saved} · {practice ? "Ensayo" : "Sesión oficial"}
        </span>
      </footer>
      <dialog
        className="reset-dialog"
        ref={resetDialog}
        aria-labelledby="reset-heading"
      >
        <h2 id="reset-heading">
          Reiniciar {practice ? "el ensayo" : "la partida oficial"}
        </h2>
        <p>
          Se borrarán el progreso, las respuestas y los puntos de esta sesión.
        </p>
        <div className="reset-options">
          <div>
            <button onClick={() => restart(false)}>
              Reiniciar con la misma preparación
            </button>
            <p>
              Conserva los equipos, el repertorio, los audios y los ajustes.
            </p>
          </div>
          <div>
            <button className="danger" onClick={() => restart(true)}>
              Restablecer todo
            </button>
            <p>
              Quita los equipos y la preparación personalizada. Recupera las 32
              canciones originales y los ajustes iniciales.
            </p>
          </div>
        </div>
        <button autoFocus onClick={() => resetDialog.current?.close()}>
          Cancelar
        </button>
      </dialog>
      {confirmYears && (
        <div className="backdrop">
          <section role="dialog" aria-modal="true" aria-labelledby="year-title">
            <h2 id="year-title">Año pendiente de verificar</h2>
            <p>
              {issues(g)
                .years.map((s) => s.title + " (" + s.year + ")")
                .join(", ")}
              . Si excluyes el año de estas canciones, el título y el intérprete
              valen un punto cada uno. Los años verificados conservan su valor.
            </p>
            <div className="toolbar">
              <button
                onClick={() => {
                  ack(false);
                  openTab("Repertorio");
                }}
              >
                Revisar repertorio
              </button>
              <button
                className="primary"
                onClick={() => {
                  ack(false);
                  stopWaitingMusic();
                  edit((d) => {
                    for (const song of issues(d).years) song.yearScored = false;
                    start(d);
                  });
                }}
              >
                Jugar sin puntuar el año dudoso
              </button>
              <button
                onClick={() => {
                  ack(false);
                  stopWaitingMusic();
                  edit(start);
                }}
              >
                Aceptar el año provisional y comenzar
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
