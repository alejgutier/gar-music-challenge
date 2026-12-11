import { levelLengths } from "./instrumental";
import { clipRange, videoRanges } from "./questionClips";
import { maxima, standings } from "./ranking";
import { rounds, type Game, type Round } from "./types";
export function issues(g: Game) {
  const active = g.songs.filter((s) => s.active && s.round < 5);
  const audio = active.filter(
    (s) =>
      (!s.asset && !s.youtubeUrl) ||
      s.length <= 0 ||
      s.start < 0 ||
      (!s.youtubeUrl && s.start + s.length > s.duration + 0.08) ||
      (s.round === 3 &&
        (s.cut === null ||
          s.cut <= s.start ||
          (!s.youtubeUrl && s.cut > s.duration))) ||
      (!s.youtubeUrl &&
        s.round === 4 &&
        s.levelStarts.some(
          (n, i) => (n ?? s.start) + levelLengths(s)[i] > s.duration + 0.08,
        )),
  );
  const addedMusicSeconds = g.settings.youtubeInStudio
    ? active.reduce((total, song) => {
        const short = clipRange(song, 1, false).length;
        const long = videoRanges(song, 1, false).reduce(
          (length, part) => length + part.length,
          0,
        );
        return total + (Number.isFinite(long - short) ? long - short : 0);
      }, 0)
    : 0;
  return {
    audio,
    lyrics: active.filter(
      (song) => song.round === 3 && !song.lyricAnswer?.trim(),
    ),
    teams:
      !g.teams.length ||
      new Set(g.teams.map((t) => t.name.trim().toLocaleLowerCase())).size !==
        g.teams.length ||
      JSON.stringify([...g.people].sort()) !==
        JSON.stringify(g.teams.flatMap((t) => t.members).sort()) ||
      g.teams.some((t) => !t.name.trim() || !t.members.length),
    emptyRepertoire: active.length === 0,
    years: active.filter(
      (s) => s.round === 2 && s.yearScored && (!s.year || !s.verified),
    ),
    estimate: Math.round(
      15 +
        addedMusicSeconds / 60 +
        active.reduce(
          (m, s) =>
            m + (s.round === 4 ? 2.5 : g.mode === "Completa" ? 1.3 : 1.9),
          0,
        ),
    ),
  };
}
export function report(g: Game) {
  const answers = g.events.filter((e) => e.kind === "answer");
  const group = (id: string) => {
    const a = answers.filter((e) => e.question === id);
    return {
      id,
      title: g.songs.find((s) => s.id === id)?.title ?? a[0]?.reason ?? id,
      hits: a.filter((e) => e.hit).length,
      rate: a.length ? a.filter((e) => e.hit).length / a.length : 0,
    };
  };
  const songs = g.played.map(group).sort((a, b) => b.rate - a.rate);
  const byRound = Object.entries(rounds).map(([k, name]) => {
    const r = Number(k) as Round,
      a = answers.filter((e) => e.round === r);
    return {
      round: r,
      name,
      rate: a.length ? a.filter((e) => e.hit).length / a.length : null,
      teams: g.teams.map((t) => ({
        id: t.id,
        name: t.name,
        points: g.events
          .filter((e) => e.team === t.id && e.round === r)
          .reduce((n, e) => n + e.points, 0),
      })),
    };
  });
  return {
    session: g.id,
    ranking: standings(g).map((t) => {
      const answered = answers.filter((e) => e.team === t.id).length;
      return { ...t, answered, accuracy: answered ? t.hits / answered : null };
    }),
    byRound,
    bestRound:
      byRound
        .filter((r) => r.rate !== null)
        .sort((a, b) => b.rate! - a.rate!)[0]?.name ?? null,
    recognition: songs,
    mostRecognized: songs[0] ?? null,
    mostDifficult: songs.at(-1) ?? null,
    ...(Object.keys(g.bets).length ? { bets: g.bets } : {}),
    played: g.played.length,
    elapsedMs: g.started ? (g.ended || Date.now()) - g.started : 0,
    events: g.events,
    maxima: maxima(g),
  };
}
