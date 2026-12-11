import { useEffect, useState } from "react";
import { Disc3, Radio, Maximize, Star } from "lucide-react";
import { bonusPoints, bonusTurns, singingPrompt } from "../game/singing";
import { Board } from "./Board";
import { channelName, type PublicView } from "./public";
import { useAsset } from "../media/useAsset";
function MomentMedia({ url }: { url: string }) {
  const [video, setVideo] = useState(false);
  return video ? (
    <video src={url} autoPlay muted playsInline />
  ) : (
    <img src={url} alt="Momento Doom" onError={() => setVideo(true)} />
  );
}
export function useNow() {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  return now;
}
const instructions = [
  "",
  "Reconozcan el título y el intérprete.",
  "Identifiquen el título, el intérprete y el año exacto.",
  "Escuchen el preludio. Cuando se corte la música, completen la frase.",
  "Digan el título en voz alta. El primer equipo en acertar gana la pista.",
  singingPrompt,
];
export function Stage({
  v,
  preview = false,
}: {
  v: PublicView;
  preview?: boolean;
}) {
  const now = useNow(),
    poster = useAsset(v.poster),
    meme = useAsset(v.meme);
  const welcome = v.phase === "welcome";
  const lyricAnswer = v.revealed?.lyricAnswer;
  const instrumentalHits = v.locked;
  const showingClue = v.round === 4 && !v.revealed && v.phase !== "intro";
  return (
    <section
      className={
        "stage " + (preview ? "preview " : "") + (v.motion ? "" : "still")
      }
      aria-label="Pantalla del concurso"
    >
      {v.special ? (
        <div className="special">
          {meme && <MomentMedia url={meme} />}
          <h1>{v.special}</h1>
        </div>
      ) : v.board !== "stage" ? (
        <Board key={v.session + v.board} v={v} />
      ) : (
        <>
          <div
            className={"on-air " + (welcome ? "cover" : "")}
            style={
              welcome && poster
                ? {
                    backgroundImage: "url(" + poster + ")",
                    backgroundSize: "contain",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                  }
                : undefined
            }
          >
            {welcome && poster ? null : (
              <>
                <div className="kicker">
                  <Star size={15} />
                  {welcome
                    ? "VIERNES DE GAR PRESENTA"
                    : "RONDA " +
                      v.round +
                      " / 05 · " +
                      v.label.toLocaleUpperCase()}
                </div>
                {welcome ? (
                  <>
                    <h1>
                      GAR Music
                      <br />
                      <em>Challenge</em>
                    </h1>
                    <div className="edition">Christmas Edition 2026</div>
                    <p>Diferentes generaciones. Una misma frecuencia.</p>
                  </>
                ) : (
                  <>
                    {lyricAnswer && (
                      <section
                        className="lyric-reveal"
                        aria-label="Respuesta correcta"
                      >
                        <p>Respuesta correcta</p>
                        <strong>«{lyricAnswer}»</strong>
                      </section>
                    )}
                    <h1
                      className={lyricAnswer ? "lyric-song-title" : undefined}
                    >
                      {v.revealed?.title ??
                        (v.phase === "draw"
                          ? "¡Así suenan los equipos!"
                          : v.phase === "tie"
                            ? (v.singing?.word ?? v.roundName)
                            : v.phase === "intro"
                              ? v.roundName
                              : v.phase === "bets"
                                ? "Clasificación general"
                                : v.round === 4
                                  ? "Pista " + v.level + " de 3"
                                  : "Pregunta " +
                                    String(v.number).padStart(2, "0"))}
                    </h1>
                    <p>
                      {v.phase === "draw"
                        ? "Capitanes, reúnan a sus equipos."
                        : v.revealed
                          ? v.revealed.artist +
                            (v.revealed.year ? " · " + v.revealed.year : "")
                          : v.yearExcluded
                            ? "Título e intérprete · 1 punto por cada acierto. El año no puntúa."
                            : instructions[v.round]}
                    </p>
                    {v.phase === "answer" && (
                      <p className="stage-cue">
                        {v.round === 4
                          ? "Capitanes, digan el título en voz alta."
                          : "Capitanes, den su respuesta antes de que termine el tiempo."}
                      </p>
                    )}
                    {v.phase === "locked" && (
                      <p className="stage-cue">
                        {v.round === 4
                          ? "Esperen la siguiente pista o la revelación."
                          : "Respuestas cerradas. Esperen la señal del conductor."}
                      </p>
                    )}
                    {["validate", "reveal"].includes(v.phase) && (
                      <p className="stage-cue">
                        Resultados registrados · {v.scoredTeams} de{" "}
                        {v.rows.length} equipos
                        {v.deferred ? " · Puntos al cierre de la ronda" : ""}
                      </p>
                    )}
                    {v.phase === "draw" && (
                      <p className="rules">
                        El capitán entrega la respuesta antes del cierre.
                        Jueguen de memoria, sin búsquedas ni reconocimiento
                        musical.
                      </p>
                    )}
                    {v.phase === "draw" && (
                      <div className="draw-teams">
                        {v.rows.map((t) => (
                          <div key={t.id} style={{ borderColor: t.color }}>
                            <b>{t.name}</b>
                            <small>{t.members.join(" · ")}</small>
                          </div>
                        ))}
                      </div>
                    )}
                    {v.phase === "answer" && (
                      <strong className="timer">
                        {Math.ceil(
                          (v.deadline
                            ? Math.max(0, v.deadline - now)
                            : v.remaining) / 1000,
                        )}{" "}
                        s
                      </strong>
                    )}
                    {v.phase === "playing" && (
                      <div className="equalizer">
                        {Array.from({ length: 19 }, (_, i) => (
                          <i
                            key={i}
                            style={{ animationDelay: (i % 7) * -0.13 + "s" }}
                          />
                        ))}
                      </div>
                    )}
                    {v.round === 4 && v.phase === "intro" && (
                      <p className="stage-cue">
                        Pista 1 · 3 puntos. Pista 2 · 2 puntos. Pista 3 · 1
                        punto.
                      </p>
                    )}
                    {showingClue && (
                      <p className="stage-cue">
                        Esta pista vale {4 - v.level}{" "}
                        {v.level === 3 ? "punto" : "puntos"}.
                      </p>
                    )}
                    {showingClue && v.instrumentalHint && (
                      <p className="instrumental-hint">{v.instrumentalHint}</p>
                    )}
                    {v.revealed?.year && (
                      <div className="time-line">
                        <span>{v.revealed.yearRange?.newest}</span>
                        <strong>{v.revealed.year}</strong>
                        <span>{v.revealed.yearRange?.oldest}</span>
                      </div>
                    )}
                    {showingClue && (
                      <div
                        className="levels"
                        aria-label={"Pista " + v.level + " de 3"}
                      >
                        {[1, 2, 3].map((n) => (
                          <i className={n <= v.level ? "lit" : ""} key={n} />
                        ))}
                      </div>
                    )}
                    {v.round === 4 && v.phase === "scored" && (
                      <p className="stage-cue" role="status">
                        {instrumentalHits.length
                          ? "Primer acierto · " +
                            instrumentalHits.join(" · ") +
                            " · +" +
                            (4 - v.level) +
                            (v.level === 3 ? " punto." : " puntos.")
                          : "Sin aciertos."}
                      </p>
                    )}
                    {v.singing && (
                      <>
                        <p className="stage-cue">
                          {v.singing.kind === "bonus"
                            ? `Vuelta ${v.singing.turn ?? 1} de ${bonusTurns} · +${bonusPoints} puntos para el primer equipo que acierte.`
                            : v.tieTeams.join(" · ")}
                        </p>
                        {v.singing.step === "thinking" && (
                          <strong className="timer">
                            {Math.max(
                              0,
                              Math.ceil(
                                ((v.singing.deadline ?? 0) - now) / 1000,
                              ),
                            )}{" "}
                            s
                          </strong>
                        )}
                        {v.singing.step === "sing" && (
                          <strong className="singing-call" role="status">
                            ¡A cantar!
                          </strong>
                        )}
                      </>
                    )}
                    {v.paused && <b>En pausa</b>}
                  </>
                )}
              </>
            )}
          </div>
          {!welcome && v.compact && v.rows.length > 0 && (
            <Board key={v.session} v={v} compact />
          )}
        </>
      )}
    </section>
  );
}
export function Projection({ practice }: { practice: boolean }) {
  const [v, set] = useState<PublicView | null>(null);
  useEffect(() => {
    const ch = new BroadcastChannel(channelName(practice));
    ch.onmessage = (e) => {
      if (e.data.type === "view") set(e.data.view);
    };
    ch.postMessage({ type: "hello" });
    const id = setInterval(() => ch.postMessage({ type: "hello" }), 2000);
    return () => {
      clearInterval(id);
      ch.close();
    };
  }, [practice]);
  return (
    <main className="projection">
      {v ? (
        <Stage v={v} />
      ) : (
        <div className="waiting">
          <Disc3 />
          <h1>GAR Music Challenge</h1>
          <p>
            <Radio /> Esperando el panel del organizador…
          </p>
        </div>
      )}
      <button
        className="fullscreen"
        aria-label="Pantalla completa"
        onClick={() => void document.documentElement.requestFullscreen()}
      >
        <Maximize />
      </button>
    </main>
  );
}
