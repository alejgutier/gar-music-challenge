import { current, leaders, nextScoringRound, phases } from "../game/engine";
import { standings, lastClosedRound, totals } from "../game/ranking";
import { instrumentalHint } from "../game/instrumental";
import { singingWords } from "../game/singing";
import { type Game, rounds } from "../game/types";
export function publicState(g: Game) {
  const song = current(g),
    revealed = ["reveal", "validate", "scored"].includes(g.phase),
    endOfRounds = g.phase === "break" && !nextScoringRound(g),
    bonusClosed = endOfRounds && g.round === 5 && g.singing?.kind === "bonus",
    singing = g.phase === "tie" && g.singing,
    roundName =
      singing && singing.kind === "tiebreak"
        ? "Desempate de Palabra cantada"
        : rounds[g.round],
    bonusTotals = bonusClosed
      ? totals(g.events.filter((event) => event.kind === "bonus"))
      : {},
    revealedYear =
      revealed && g.round === 2 && song?.yearScored ? song.year : undefined,
    eraYears =
      revealedYear === undefined
        ? []
        : g.songs.flatMap((track) =>
            track.active &&
            track.round === 2 &&
            track.yearScored &&
            track.year !== undefined
              ? [track.year]
              : [],
          );
  const board =
    g.phase === "podium"
      ? "final"
      : g.overlay || g.phase === "break"
        ? "full"
        : "stage";
  return {
    session: g.id,
    phase: g.phase,
    label:
      g.round === 4 && g.phase === "locked"
        ? "Pista terminada"
        : singing
          ? roundName
          : phases[g.phase],
    round: g.round,
    roundName,
    number: g.index + 1,
    count: g.queue.length,
    board,
    compact: g.compact,
    scoredTeams: g.teams.filter((t) => g.answers[t.id]?.reviewed).length,
    deferred: g.settings.update === "round",
    motion: g.settings.motion,
    poster: g.settings.poster,
    meme: g.special === "DOOM DOOM DOOM" ? g.settings.meme : "",
    special: g.special,
    rows: standings(g),
    lastRound: lastClosedRound(g),
    yearExcluded: g.round === 2 && song?.yearScored === false,
    level: g.level,
    deadline: g.deadline,
    remaining: g.remaining,
    paused: !!g.resumePhase,
    preFinal: endOfRounds && !bonusClosed,
    bonusClosed,
    bonusResults: g.teams
      .filter((team) => bonusTotals[team.id] > 0)
      .map((team) => ({ name: team.name, points: bonusTotals[team.id] })),
    tiePending: bonusClosed && leaders(g).length > 1,
    instrumentalHint:
      song &&
      g.round === 4 &&
      ["ready", "playing", "answer", "locked"].includes(g.phase)
        ? instrumentalHint(song, g.level)
        : "",
    singing: singing
      ? {
          kind: singing.kind,
          step: singing.step,
          deadline: singing.deadline,
          turn:
            singing.kind === "bonus"
              ? (singing.completed?.length ?? 0) + 1
              : undefined,
          word:
            singing.step === "ready" ? undefined : singingWords[singing.index],
        }
      : null,
    // Keep the projection field compatible with screens open during an update.
    locked:
      g.round === 4
        ? g.teams.filter((t) => g.answers[t.id]?.correct).map((t) => t.name)
        : [],
    revealed:
      revealed && song
        ? {
            title: song.title,
            artist: song.artist,
            lyricAnswer:
              g.round === 3 && song.round === 3
                ? song.lyricAnswer?.trim()
                : undefined,
            year: revealedYear,
            yearRange:
              revealedYear === undefined
                ? undefined
                : {
                    oldest: Math.min(revealedYear, ...eraYears),
                    newest: Math.max(revealedYear, ...eraYears),
                  },
          }
        : null,
    bets: [],
    tieTeams: g.teams.filter((t) => g.tieIds.includes(t.id)).map((t) => t.name),
  };
}
export type PublicView = ReturnType<typeof publicState>;
export const channelName = (practice: boolean) =>
  "gar-stage-v1-" + (practice ? "ensayo" : "oficial");
