import { useState } from "react";
import { score, recordResult } from "../game/engine";
import { standings, totals } from "../game/ranking";
import { emptyAnswer, type Song, type Game, type Answer } from "../game/types";
import type { StudioProps } from "./shared";
import { Check } from "./shared";

function YearResult({
  answer,
  song,
  store,
  onRecord,
}: {
  answer: Answer;
  song: Song;
  store: (patch: Partial<Answer>) => void;
  onRecord: (a: Partial<Answer>) => void;
}) {
  return (
    <details>
      <summary>Acierto parcial</summary>
      <Check
        label="Título correcto"
        value={answer.title}
        onChange={(title) => store({ title })}
      />
      <Check
        label="Intérprete correcto"
        value={answer.artist}
        onChange={(artist) => store({ artist })}
      />
      <button onClick={() => onRecord(answer)}>
        Registrar {score(song, answer)} pts
      </button>
    </details>
  );
}
function questionResults(g: Game, song: Song) {
  const balances = totals(g.events);
  const published = standings(g);
  const entries = g.events.filter(
    (e) => e.kind === "answer" && e.question === song.id,
  );
  return g.teams.map((team) => ({
    team,
    points: entries.find((e) => e.team === team.id)?.points,
    total: balances[team.id] ?? 0,
    projected:
      g.settings.update === "round" && !["break", "podium"].includes(g.phase)
        ? (published.find((t) => t.id === team.id)?.total ?? 0)
        : undefined,
  }));
}
function PointDetails({
  result,
  compact = false,
}: {
  result: ReturnType<typeof questionResults>[number];
  compact?: boolean;
}) {
  const { points, total, projected } = result;
  return (
    <dl className="point-details">
      <div>
        <dt>{compact ? "Pregunta" : "Esta pregunta"}</dt>
        <dd>
          {points === undefined
            ? "Pendiente"
            : (points > 0 ? "+" : "") + points + " pts"}
        </dd>
      </div>
      <div>
        <dt>{compact ? "Total" : "Total acumulado"}</dt>
        <dd>{total} pts</dd>
      </div>
      {projected !== undefined && (
        <div>
          <dt>En pantalla</dt>
          <dd>{projected} pts</dd>
        </div>
      )}
    </dl>
  );
}
export function QuestionRecap({ g, song }: { g: Game; song: Song }) {
  return (
    <section aria-label="Puntos de la última pregunta" className="score-recap">
      <h3>Puntos de la última pregunta</h3>
      {questionResults(g, song).map((row) => (
        <div className="recap-row" key={row.team.id}>
          <strong>
            <i style={{ background: row.team.color }} />
            {row.team.name}
          </strong>
          <PointDetails result={row} />
        </div>
      ))}
    </section>
  );
}
export function QuickScore({
  g,
  edit,
  song,
}: {
  g: Game;
  edit: StudioProps["edit"];
  song: Song;
}) {
  const results = questionResults(g, song);
  const pending = g.teams.filter((t) => !g.answers[t.id].reviewed);
  const [bulk, setBulk] = useState(false);
  const miss = { ...emptyAnswer() };
  return (
    <section className="quickscore" aria-label="Puntuación por equipo">
      <div className="verdict-heading">
        <h3>¿Quién acertó?</h3>
        <span>{pending.length} por registrar</span>
      </div>
      {g.settings.update === "round" && (
        <p>Los puntos se proyectan al cerrar la ronda.</p>
      )}
      {results.map((row) => {
        const t = row.team;
        const a = g.answers[t.id];
        const store = (patch: Partial<Answer>) =>
          edit((draft) =>
            Object.assign(draft.answers[t.id], patch, { reviewed: false }),
          );
        const yearPoints =
          g.round === 2 ? score(song, { ...emptyAnswer(), year: a.year }) : 0;
        const titleAndArtist = {
          title: true,
          artist: true,
          year: song.yearScored ? a.year : "",
        };
        const choose = (result: Partial<Answer>) =>
          edit((s) => recordResult(s, song.id, t.id, result));
        const button = (
          label: string,
          points: string,
          result: Partial<Answer>,
          kind: "title" | "artist" | "correct" | "miss",
        ) => {
          const pressed =
            a.reviewed &&
            (kind === "miss"
              ? !a.title && !a.artist && !a.correct && !a.year
              : Object.entries(result).every(
                  ([key, value]) => a[key as keyof Answer] === value,
                ));
          return (
            <button
              key={label}
              type="button"
              className={"verdict-choice " + kind}
              aria-label={label + (kind === "miss" ? " · " : " ") + points}
              aria-pressed={pressed}
              onClick={() => choose(result)}
            >
              <span>{label}</span>
              <b>{points}</b>
            </button>
          );
        };
        return (
          <section
            key={t.id}
            className="verdict"
            role="group"
            aria-labelledby={"team-verdict-" + t.id}
          >
            <div className="verdict-summary">
              <strong className="verdict-team" id={"team-verdict-" + t.id}>
                <i style={{ background: t.color }} />
                {t.name}
              </strong>
              <PointDetails result={row} compact />
            </div>
            {!a.reviewed && row.points !== undefined && (
              <small>Cambio pendiente de registrar</small>
            )}
            {g.round === 2 && song.yearScored && (
              <div className="year-entry">
                <label>
                  Año respondido
                  <input
                    value={a.year}
                    inputMode="numeric"
                    aria-describedby={"year-feedback-" + t.id}
                    onChange={(e) => store({ year: e.target.value })}
                  />
                </label>
                <small id={"year-feedback-" + t.id} aria-live="polite">
                  {!a.year.trim()
                    ? "Solo puntúa el año exacto."
                    : !/^\d{4}$/.test(a.year.trim())
                      ? "Escribe el año con cuatro cifras."
                      : yearPoints
                        ? "Año exacto · +1 punto"
                        : "Año incorrecto · 0 puntos"}
                </small>
              </div>
            )}
            <div
              className={
                "verdict-options" +
                (g.round === 1 || g.round === 4 ? " four" : "")
              }
            >
              {g.round === 1 ? (
                <>
                  {button(
                    "Título",
                    "+2",
                    { title: true, artist: false },
                    "title",
                  )}
                  {button(
                    "Intérprete",
                    "+1",
                    { title: false, artist: true },
                    "artist",
                  )}
                  {button(
                    "Ambos",
                    "+3",
                    { title: true, artist: true },
                    "correct",
                  )}
                </>
              ) : g.round === 2 ? (
                button(
                  song.yearScored && !yearPoints
                    ? "Título e intérprete"
                    : "Todo correcto",
                  "+" + score(song, { ...a, ...titleAndArtist }),
                  titleAndArtist,
                  "correct",
                )
              ) : g.round === 4 ? (
                [1, 2, 3].map((level) =>
                  button(
                    "Pista " + level,
                    "+" + (4 - level),
                    { correct: true, level },
                    "correct",
                  ),
                )
              ) : (
                button(
                  "Acertó",
                  "+" + score(song, { ...a, correct: true }, g.bets[t.id] ?? 0),
                  { correct: true },
                  "correct",
                )
              )}
              {g.round === 5
                ? button("Falló", "−" + (g.bets[t.id] ?? 0), miss, "miss")
                : button("Sin acierto", "0", miss, "miss")}
            </div>
            {g.round === 2 && (
              <YearResult
                answer={a}
                song={song}
                store={store}
                onRecord={choose}
              />
            )}
          </section>
        );
      })}
      {pending.length > 1 && (
        <button
          onClick={() => {
            if (!bulk) {
              setBulk(true);
              return;
            }
            edit((s) => {
              for (const t of pending) recordResult(s, song.id, t.id, miss);
            });
            setBulk(false);
          }}
        >
          {bulk
            ? "Confirmar para " + pending.length + " equipos"
            : g.round === 5
              ? "Registrar fallos restantes"
              : "Resto sin acierto"}
        </button>
      )}
    </section>
  );
}
