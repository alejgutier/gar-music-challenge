import { type Game, type ScoreEvent, type Team } from "./types";
import { bonusPoints, bonusTurns } from "./singing";
export function totals(events: ScoreEvent[]) {
  const scores: Record<string, number> = {};
  for (const event of events)
    scores[event.team] = (scores[event.team] ?? 0) + event.points;
  return scores;
}
export function places(
  teams: Team[],
  scores: Record<string, number>,
  tieWins: Record<string, number> = {},
) {
  const ordered = teams
    .map((t) => ({
      ...t,
      total: scores[t.id] ?? 0,
      tieWins: tieWins[t.id] ?? 0,
    }))
    .sort((a, b) => b.total - a.total || b.tieWins - a.tieWins);
  let rank = 1;
  return ordered.map((t, i) => {
    if (
      i === 0 ||
      t.total !== ordered[i - 1].total ||
      t.tieWins !== ordered[i - 1].tieWins
    )
      rank = i + 1;
    return {
      ...t,
      rank,
      tied: [ordered[i - 1], ordered[i + 1]].some(
        (other) => other?.total === t.total && other.tieWins === t.tieWins,
      ),
      gap: ordered[0].total - t.total,
    };
  });
}
export function tieResults(events: ScoreEvent[]) {
  const wins: Record<string, number> = {};
  for (const e of events)
    if (e.kind === "tie" && e.hit) wins[e.team] = (wins[e.team] ?? 0) + 1;
  return wins;
}
export function lastClosedRound(g: Game) {
  if (
    g.round === 5 &&
    g.elapsedRounds[5] === undefined &&
    ["podium", "tie"].includes(g.phase)
  )
    return Math.max(
      0,
      ...Object.keys(g.elapsedRounds)
        .map(Number)
        .filter((round) => round < 5),
    );
  if (["break", "podium", "tie"].includes(g.phase)) return g.round;
  return Math.max(
    0,
    ...Object.keys(g.elapsedRounds)
      .map(Number)
      .filter((r) => r < g.round),
  );
}
export function standings(g: Game) {
  const atBreak = ["break", "podium", "tie"].includes(g.phase);
  const events =
    g.settings.update === "round" && !atBreak
      ? g.events.filter((e) => e.round < g.round)
      : g.events;
  const lastRound = lastClosedRound(g);
  const deltas = totals(events.filter((e) => e.round === lastRound));
  return places(g.teams, totals(events), tieResults(events)).map((t) => ({
    ...t,
    hasResult: events.some((e) => e.team === t.id),
    questionPoints: events.find(
      (e) =>
        e.team === t.id &&
        e.kind === "answer" &&
        e.question === g.queue[g.index],
    )?.points,
    delta: deltas[t.id] ?? 0,
    priorTotal: g.previousScores?.[t.id] ?? 0,
    entryOrder: g.teams.findIndex((team) => team.id === t.id),
    priorRank: g.previous[t.id] ?? 1,
    move: (g.previous[t.id] ?? 1) - t.rank,
    hits: events.filter((e) => e.team === t.id && e.kind === "answer" && e.hit)
      .length,
  }));
}
export function maxima(g: Game) {
  const byRound = [0, 0, 0, 0, 0, 0];
  for (const s of g.songs.filter((s) => s.active && s.round !== 5))
    byRound[s.round] += s.round === 2 && !s.yearScored ? 2 : 3;
  byRound[5] = bonusTurns * bonusPoints;
  return byRound;
}
