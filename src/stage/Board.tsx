import { type CSSProperties, useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import {
  Disc3,
  Trophy,
  ArrowUp,
  ArrowDown,
  Minus,
  AudioLines,
} from "lucide-react";
import { bonusPoints, bonusTurns } from "../game/singing";
import type { PublicView } from "./public";
function Count({
  value,
  enabled,
  from = value,
}: {
  value: number;
  enabled: boolean;
  from?: number;
}) {
  const [shown, set] = useState(enabled ? from : value);
  useEffect(() => {
    if (!enabled) {
      set(value);
      return;
    }
    const c = animate(shown, value, {
      duration: 0.85,
      ease: "easeOut",
      onUpdate: (n) => set(Math.round(n)),
      onComplete: () => set(value),
    });
    return () => c.stop();
  }, [value, enabled]);
  return <>{shown}</>;
}
export function Board({
  v,
  compact = false,
}: {
  v: PublicView;
  compact?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const enabled = v.motion && !prefersReducedMotion,
    final = v.board === "final";
  const rows = v.rows;
  const started = rows.some((t) => t.hasResult);
  const [revealing, setRevealing] = useState(enabled && v.phase === "break");
  useEffect(() => {
    if (!revealing) return;
    const timer = setTimeout(() => setRevealing(false), 160);
    return () => clearTimeout(timer);
  }, [revealing]);
  const displayed = revealing
    ? [...rows].sort(
        (a, b) => a.priorRank - b.priorRank || a.entryOrder - b.entryOrder,
      )
    : rows;
  if (compact)
    return (
      <aside className="compact" aria-label="Marcador compacto">
        <AudioLines size={16} aria-hidden="true" />
        <div className="compact-teams">
          {rows.map((t) => (
            <motion.div
              className="compact-team"
              layout={enabled ? "position" : false}
              key={t.id}
              title={t.name}
            >
              <div className="compact-line">
                <i style={{ background: t.color }} />
                {started && <span className="compact-rank">{t.rank}.</span>}
                <span className="compact-name">{t.name}</span>
                <b>
                  <Count value={t.total} enabled={enabled} /> pts
                </b>
              </div>
              {!started ? (
                <small>
                  {v.deferred ? "Puntos al cierre de ronda" : "Por puntuar"}
                </small>
              ) : (
                <small aria-label="Variación, última ronda y distancia">
                  {t.tied && "Empate · "}
                  {v.deferred &&
                    t.questionPoints === undefined &&
                    "Puntos al cierre · "}
                  {t.questionPoints !== undefined &&
                    "Pregunta: " +
                      (t.questionPoints > 0 ? "+" : "") +
                      t.questionPoints +
                      " · "}
                  {t.move > 0
                    ? "↑" + t.move
                    : t.move < 0
                      ? "↓" + Math.abs(t.move)
                      : "—"}{" "}
                  {v.lastRound > 0 &&
                    " · R" +
                      v.lastRound +
                      " " +
                      (t.delta > 0 ? "+" : "") +
                      t.delta}{" "}
                  · {t.rank === 1 ? "Líder" : t.gap + " al líder"}
                </small>
              )}
            </motion.div>
          ))}
        </div>
      </aside>
    );
  return (
    <div
      className={"board " + (final ? "award" : "")}
      style={{ "--team-count": Math.max(rows.length, 1) } as CSSProperties}
    >
      <div className="board-art" aria-hidden="true">
        <i>♫</i>
      </div>
      {final && enabled && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 26 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                background: ["#f5c344", "#bf3639", "#f4e6c7"][i % 3],
                animationDelay: (i % 8) * 0.09 + "s",
              }}
            />
          ))}
        </div>
      )}
      <div className="kicker">
        {final ? <Trophy /> : <AudioLines />}
        {final
          ? "PREMIACIÓN · GAR 2026"
          : "MARCADOR EN VIVO · RONDA " + v.round}
      </div>
      <h1>{final ? "The Golden Note" : "Clasificación general"}</h1>
      {v.deferred && !["break", "podium", "tie"].includes(v.phase) && (
        <p className="strategy">Puntos publicados hasta la ronda anterior.</p>
      )}
      {v.preFinal && (
        <p className="strategy">
          Queda Palabra cantada. Son {bonusTurns} vueltas de {bonusPoints} puntos
          cada una.
        </p>
      )}
      {v.bonusClosed && (
        <p className="strategy">
          {v.bonusResults?.length
            ? "Ronda 5 · " +
              v.bonusResults
                .map(
                  ({ name, points }) =>
                    `${name} +${points} ${points === 1 ? "punto" : "puntos"}`,
                )
                .join(" · ") +
              "."
            : "Ronda 5 sin puntos."}
          {v.tiePending && " Hay empate en el primer lugar."}
        </p>
      )}
      {final && (
        <div className="podium">
          {[1, 2, 3].map((rank) => {
            const group = rows.filter((t) => t.rank === rank);
            return (
              !!group.length && (
                <div key={rank} className={"step step" + rank}>
                  <Trophy />
                  <strong>{rank}º lugar</strong>
                  {group.map((t) => (
                    <div key={t.id}>
                      <Disc3 style={{ color: t.color }} />
                      <b>{t.name}</b>
                      <small>{t.members.join(" · ")}</small>
                      <span>
                        {t.total} puntos · {t.hits} aciertos
                        {t.tieWins ? " · Desempates: " + t.tieWins : ""}
                        {t.tied ? " · Empate" : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )
            );
          })}
        </div>
      )}
      <div className="score-scroll">
        <table>
          <caption className="sr-only">Resultados por equipo</caption>
          <thead>
            <tr>
              <th>Pos.</th>
              <th>Equipo</th>
              <th>Total</th>
              <th>{v.lastRound ? "Ronda " + v.lastRound : "Ronda previa"}</th>
              <th>Cambio</th>
              <th>Al líder</th>
            </tr>
          </thead>
          <tbody>
            {displayed.map((t) => (
              <motion.tr
                key={t.id}
                layout={!final && enabled ? "position" : false}
                transition={{ layout: { duration: 0.7, ease: "easeInOut" } }}
              >
                <td>{t.rank.toString().padStart(2, "0")}</td>
                <th scope="row">
                  <span className="team-id">
                    <Disc3 style={{ color: t.color }} />
                    {t.name}
                    {t.tied && <small>Empate</small>}
                  </span>
                </th>
                <td className="score">
                  <Count
                    value={revealing ? t.priorTotal : t.total}
                    enabled={enabled}
                  />
                </td>
                <td>
                  {t.delta > 0 ? "+" : ""}
                  {t.delta}
                </td>
                <td
                  aria-label={
                    t.move > 0
                      ? "Sube " + t.move
                      : t.move < 0
                        ? "Baja " + Math.abs(t.move)
                        : "Sin cambio"
                  }
                >
                  {t.move > 0 ? (
                    <ArrowUp />
                  ) : t.move < 0 ? (
                    <ArrowDown />
                  ) : (
                    <Minus />
                  )}
                  {Math.abs(t.move) || ""}
                </td>
                <td>{t.rank === 1 ? "Líder" : t.gap + " pts"}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p>El marcador se abrirá con los equipos del sorteo.</p>}
      {final && (
        <div className="closing">
          <em>Diferentes generaciones. Una misma frecuencia.</em>
          <span>El único riesgo es no saberse la letra.</span>
        </div>
      )}
    </div>
  );
}
