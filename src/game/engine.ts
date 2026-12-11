import { catalog, retiredRecordingIds } from "./catalog";
import {
  type Game,
  type Answer,
  type Song,
  type Round,
  type Team,
  type Phase,
  colors,
  teamNames,
  emptyAnswer,
} from "./types";
import { places, totals, tieResults } from "./ranking";
import { bonusPoints, bonusTurns, singingSeconds, singingWords } from "./singing";
export const uid = () => crypto.randomUUID();
export function shuffle<T>(values: T[], random = Math.random) {
  const a = [...values];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function draw(people: string[], n: number): Team[] {
  if (!Number.isInteger(n) || n < 1 || n > people.length)
    throw Error("Revisa la cantidad de equipos.");
  const teams = Array.from({ length: n }, (_, i): Team => ({
    id: uid(),
    name: teamNames[i] ?? "Equipo " + (i + 1),
    color: colors[i % colors.length],
    members: [],
    captain: "",
  }));
  shuffle(people).forEach((p, i) => teams[i % n].members.push(p));
  for (const t of teams) t.captain = t.members[0];
  return teams;
}
export function fresh(): Game {
  return {
    schema: 1,
    id: uid(),
    phase: "welcome",
    resumePhase: null,
    mode: "Clásica",
    teams: [],
    people: [],
    songs: catalog(),
    round: 1,
    queue: [],
    index: 0,
    answers: {},
    bets: {},
    betsLocked: false,
    events: [],
    played: [],
    skipped: [],
    overlay: false,
    compact: true,
    rankingAt: 0,
    previous: {},
    previousScores: {},
    level: 1,
    deadline: null,
    remaining: 0,
    settings: {
      motion: true,
      sound: false,
      volume: 0.85,
      update: "question",
      poster: "",
      meme: "",
      ambient: "",
      shortcuts: {
        toggle: "m",
        play: " ",
        repeat: "r",
        next: "arrowright",
        back: "arrowleft",
        confirm: "enter",
        doom: "d",
        full: "f",
        close: "escape",
      },
    },
    special: "",
    started: 0,
    roundStart: 0,
    elapsedRounds: {},
    ended: 0,
    logs: [],
    manual: false,
    tieIds: [],
    tieSong: "",
    tieUsed: [],
  };
}
export const current = (g: Game) =>
  g.songs.find((s) => s.id === g.queue[g.index]);
export function log(g: Game, text: string) {
  g.logs.push({ at: Date.now(), text });
}
export function score(s: Song, a: Answer, bet = 0) {
  switch (s.round) {
    case 1:
      return Number(a.title) * 2 + Number(a.artist);
    case 2:
      return (
        Number(a.title) +
        Number(a.artist) +
        Number(
          s.yearScored &&
            s.year !== undefined &&
            a.year.trim() === String(s.year),
        )
      );
    case 3:
      return a.correct ? 3 : 0;
    case 4:
      return a.correct && a.level >= 1 && a.level <= 3 ? 4 - a.level : 0;
    case 5:
      return a.correct ? bet : -bet;
  }
}
function resetQuestion(g: Game) {
  g.phase = "ready";
  g.level = 1;
  g.answers = Object.fromEntries(g.teams.map((t) => [t.id, emptyAnswer()]));
  g.deadline = null;
  g.remaining = 0;
  g.resumePhase = null;
  g.overlay = false;
}
function enter(g: Game, r: Round) {
  g.round = r;
  g.roundStart = Date.now();
  let songs = g.songs.filter(
    (s) =>
      s.round === r &&
      s.active &&
      !g.played.includes(s.id) &&
      !g.skipped.includes(s.id),
  );
  if (r === 2) songs = songs.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  g.queue = songs.map((s) => s.id);
  g.index = 0;
  resetQuestion(g);
  g.phase = "intro";
  log(g, "Inicio de ronda " + r);
}
export function start(g: Game) {
  if (
    g.phase !== "welcome" ||
    !g.teams.length ||
    !g.songs.some((s) => s.active && s.round < 5)
  )
    throw Error("Necesitas equipos y al menos una canción activa.");
  g.started = Date.now();
  g.phase = "draw";
  log(g, "Sorteo de equipos");
}
function closeRound(g: Game) {
  g.elapsedRounds[g.round] = Date.now() - g.roundStart;
  g.phase = "break";
  g.special = "";
  g.overlay = false;
  g.deadline = null;
  g.rankingAt = Date.now();
  log(g, "Clasificación al cierre de la ronda " + g.round);
}
export function removeRetiredRecordings(g: Game) {
  if (!g.songs.some(({ id }) => retiredRecordingIds.has(id))) return false;
  g.songs = g.songs.filter(({ id }) => !retiredRecordingIds.has(id));

  const queue = g.queue.filter((id) => !retiredRecordingIds.has(id));
  if (queue.length === g.queue.length) return true;

  const removedCurrent = retiredRecordingIds.has(g.queue[g.index]);
  const nextIndex = g.queue
    .slice(0, g.index)
    .filter((id) => !retiredRecordingIds.has(id)).length;
  g.queue = queue;
  g.index = Math.min(nextIndex, Math.max(0, queue.length - 1));

  if (
    removedCurrent &&
    [
      "intro",
      "ready",
      "playing",
      "answer",
      "locked",
      "reveal",
      "validate",
      "scored",
    ].includes(g.phase)
  ) {
    const intro = g.phase === "intro";
    resetQuestion(g);
    if (nextIndex === queue.length) closeRound(g);
    else if (intro) g.phase = "intro";
  }
  return true;
}
export function snapshotRanks(g: Game) {
  g.previousScores = totals(g.events);
  g.previous = Object.fromEntries(
    places(g.teams, totals(g.events), tieResults(g.events)).map((t) => [
      t.id,
      t.rank,
    ]),
  );
}
export function seconds(g: Game) {
  return g.round === 4
    ? [5, 5, 10][g.level - 1]
    : g.round === 2
      ? 20
      : g.mode === "Completa"
        ? 12
        : 15;
}
export function answerTime(g: Game) {
  if (
    !["playing", "ready"].includes(g.phase) ||
    (g.overlay && g.round !== 3) ||
    g.resumePhase
  )
    return;
  g.phase = "answer";
  g.remaining = seconds(g) * 1000;
  g.deadline = Date.now() + g.remaining;
}
export function lock(g: Game) {
  if (g.phase !== "answer") return;
  g.phase = "locked";
  g.deadline = null;
  g.remaining = 0;
}
export function pause(g: Game) {
  if (g.round === 3) return;
  if (g.resumePhase) {
    if (g.overlay) return;
    g.phase = g.resumePhase;
    g.resumePhase = null;
    if (g.phase === "answer") g.deadline = Date.now() + g.remaining;
    return;
  }
  if (!["answer", "playing", "ready"].includes(g.phase)) return;
  g.resumePhase = g.phase;
  if (g.deadline) g.remaining = Math.max(0, g.deadline - Date.now());
  g.deadline = null;
}
export function toggleBoard(g: Game) {
  if (["break", "podium"].includes(g.phase)) return;
  g.overlay = !g.overlay;
  if (g.phase === "answer" && !g.resumePhase && g.round !== 3) {
    if (g.overlay && g.deadline) {
      g.remaining = Math.max(0, g.deadline - Date.now());
      g.deadline = null;
    } else if (!g.overlay) g.deadline = Date.now() + g.remaining;
  }
}
/** Replacing a team's verdict changes the same ledger entry, including after recovery. */
function writeResult(g: Game, s: Song, team: string) {
  const a = g.answers[team];
  const existing = g.events.find(
    (e) => e.kind === "answer" && e.question === s.id && e.team === team,
  );
  if (
    !existing &&
    g.settings.update === "question" &&
    !g.events.some((e) => e.kind === "answer" && e.question === s.id)
  )
    snapshotRanks(g);
  const points = score(s, a, g.bets[team] ?? 0);
  const verdict = { points, hit: s.round === 5 ? a.correct : points > 0 };
  if (existing) Object.assign(existing, verdict);
  else
    g.events.push({
      id: uid(),
      question: s.id,
      team,
      round: g.round,
      kind: "answer",
      reason: s.title,
      at: Date.now(),
      ...verdict,
    });
}
export function recordResult(
  g: Game,
  question: string,
  team: string,
  answer: Partial<Answer>,
) {
  const song = current(g);
  if (
    !song ||
    song.id !== question ||
    !["validate", "reveal"].includes(g.phase) ||
    g.overlay ||
    g.played.includes(question) ||
    !g.answers[team]
  )
    return;
  g.phase = "validate";
  const previousLevel = g.answers[team].level;
  const level =
    g.round === 4 &&
    answer.level !== undefined &&
    [0, 1, 2, 3].includes(answer.level)
      ? answer.level
      : previousLevel;
  Object.assign(g.answers[team], answer, { level, reviewed: true });
  writeResult(g, song, team);
  if (g.teams.every((t) => g.answers[t.id]?.reviewed)) commit(g);
}
function finishInstrumental(g: Game, winner?: string) {
  for (const team of g.teams) {
    const hit = team.id === winner;
    g.answers[team.id] = {
      ...emptyAnswer(),
      reviewed: true,
      correct: hit,
      level: hit ? g.level : 0,
    };
  }
  g.deadline = null;
  g.remaining = 0;
  g.resumePhase = null;
  g.phase = "validate";
  commit(g);
}

export function markInstrumentalWinner(
  g: Game,
  question: string,
  team: string,
  level: number,
) {
  if (
    g.round !== 4 ||
    current(g)?.id !== question ||
    !["playing", "answer", "locked"].includes(g.phase) ||
    g.overlay ||
    g.level !== level ||
    !g.teams.some((entry) => entry.id === team)
  )
    return;
  finishInstrumental(g, team);
}

export function moreLevels(g: Game) {
  return g.round === 4 && g.level < 3;
}

export function commit(g: Game) {
  if (g.phase !== "validate") return;
  const s = current(g)!;
  if (g.teams.some((t) => !g.answers[t.id]?.reviewed))
    throw Error("Valida todos los equipos antes de aplicar los puntos.");
  if (g.played.includes(s.id)) throw Error("Esta canción ya fue puntuada.");
  for (const t of g.teams) writeResult(g, s, t.id);
  g.played.push(s.id);
  log(g, "Resultados aplicados · " + s.title);
  g.phase = "scored";
  if (g.round !== 4 && g.index === g.queue.length - 1) closeRound(g);
}
export function undoQuestion(g: Game) {
  const id = current(g)?.id;
  if (
    !["break", "scored"].includes(g.phase) ||
    !id ||
    g.played.at(-1) !== id ||
    g.events.at(-1)?.question !== id
  )
    return;
  g.events = g.events.filter((e) => e.kind !== "answer" || e.question !== id);
  g.played.pop();
  if (g.round === 4) {
    for (const team of g.teams) g.answers[team.id] = emptyAnswer();
  }
  g.phase = g.round === 4 ? "locked" : "validate";
  delete g.elapsedRounds[g.round];
  log(g, "Puntuación retirada para revisión");
}
export function skip(g: Game) {
  if (
    !current(g) ||
    !["ready", "playing", "answer", "locked", "reveal", "validate"].includes(
      g.phase,
    )
  )
    return;
  if (
    g.events.some((e) => e.kind === "answer" && e.question === current(g)?.id)
  )
    throw Error("Termina de puntuar los equipos pendientes.");
  g.skipped.push(g.queue[g.index]);
  g.deadline = null;
  g.resumePhase = null;
  g.overlay = false;
  log(g, "Pregunta omitida");
  if (g.index + 1 === g.queue.length) closeRound(g);
  else {
    g.index++;
    resetQuestion(g);
  }
}
export function advance(g: Game) {
  if (g.overlay || g.resumePhase) return;
  switch (g.phase) {
    case "draw":
      enter(
        g,
        Math.min(
          ...g.songs.filter((s) => s.active && s.round < 5).map((s) => s.round),
        ) as Round,
      );
      break;
    case "intro":
      resetQuestion(g);
      break;
    case "ready":
    case "playing":
      answerTime(g);
      break;
    case "answer":
      lock(g);
      break;
    case "locked":
      if (moreLevels(g)) {
        g.level++;
        g.phase = "ready";
      } else if (g.round === 4) finishInstrumental(g);
      else g.phase = "validate";
      break;
    case "reveal":
      g.phase = "validate";
      break;
    case "validate":
      commit(g);
      break;
    case "scored":
      if (g.index === g.queue.length - 1) closeRound(g);
      else {
        g.index++;
        resetQuestion(g);
      }
      break;
    case "break": {
      const next = nextScoringRound(g);
      if (next) {
        snapshotRanks(g);
        enter(g, next);
      } else if (g.round === 5 && g.singing?.kind === "bonus") {
        if (leaders(g).length > 1) beginSingingTie(g);
        else showPodium(g);
      } else enterSinging(g, "bonus");
      break;
    }
  }
}
export function adjust(g: Game, team: string, points: number, reason: string) {
  if (
    !g.teams.some((t) => t.id === team) ||
    !Number.isSafeInteger(points) ||
    points === 0 ||
    !reason.trim() ||
    (totals(g.events)[team] ?? 0) + points < 0
  )
    throw Error("Comprueba los puntos y escribe una justificación.");
  if (g.phase === "tie")
    throw Error("Cierra Palabra cantada antes de ajustar puntos.");
  snapshotRanks(g);
  g.events.push({
    id: uid(),
    question: "",
    team,
    points,
    round: g.round,
    kind: "adjust",
    reason: reason.trim(),
    at: Date.now(),
    hit: false,
  });
  log(g, "Ajuste · " + reason);
}
export function nextScoringRound(g: Game): Round | undefined {
  return ([1, 2, 3, 4] as const).find(
    (round) =>
      round > g.round &&
      g.songs.some((song) => song.active && song.round === round),
  );
}

export function leaders(g: Game) {
  return places(g.teams, totals(g.events), tieResults(g.events)).filter(
    (team) => team.rank === 1,
  );
}

function showPodium(g: Game) {
  g.phase = "podium";
  g.ended = Date.now();
  g.special = "";
  g.overlay = false;
}

function nextUnusedSingingIndex(index: number, completed: readonly number[]) {
  do {
    index = (index + 1) % singingWords.length;
  } while (completed.includes(index));
  return index;
}

function enterSinging(g: Game, kind: NonNullable<Game["singing"]>["kind"]) {
  const teams = kind === "bonus" ? g.teams : leaders(g);
  const completed = kind === "bonus" ? [] : (g.singing?.completed ?? []);
  const index =
    kind === "bonus"
      ? 0
      : nextUnusedSingingIndex(g.singing?.index ?? -1, completed);
  g.round = 5;
  g.roundStart = Date.now();
  g.tieIds = teams.map((team) => team.id);
  g.tieSong = "";
  g.singing = { index, step: "ready", deadline: null, kind, completed };
  g.phase = "tie";
  g.deadline = null;
  g.ended = 0;
  g.overlay = false;
  g.special = "";
  log(
    g,
    kind === "bonus"
      ? "Inicio de Palabra cantada"
      : "Inicio del desempate de Palabra cantada",
  );
}

export function beginSingingTie(g: Game) {
  if (
    leaders(g).length < 2 ||
    !(
      g.phase === "podium" ||
      (g.phase === "break" && g.singing?.kind === "bonus")
    )
  )
    return;
  enterSinging(g, "tiebreak");
}

export function showSingingWord(g: Game) {
  if (g.phase !== "tie" || g.overlay || g.singing?.step !== "ready") return;
  g.singing.step = "thinking";
  g.singing.deadline = Date.now() + singingSeconds * 1000;
}

export function openSinging(g: Game) {
  if (g.phase !== "tie" || g.singing?.step !== "thinking") return;
  g.singing.step = "sing";
  g.singing.deadline = null;
}

export function nextSingingWord(g: Game) {
  if (
    g.phase !== "tie" ||
    g.overlay ||
    !g.singing ||
    (g.singing.step !== "ready" &&
      !(g.singing.kind === "tiebreak" && g.singing.step === "sing"))
  )
    return;
  g.singing.index = nextUnusedSingingIndex(
    g.singing.index,
    g.singing.completed ?? [],
  );
  g.singing.step = "ready";
}

export function resolveSinging(g: Game, winner?: string) {
  if (
    g.phase !== "tie" ||
    g.overlay ||
    g.singing?.step !== "sing" ||
    (winner && !g.tieIds.includes(winner))
  )
    return;
  const bonus = g.singing.kind === "bonus";
  const completed = g.singing.completed ?? [];
  const reason = bonus
    ? "Palabra cantada · vuelta " + (completed.length + 1)
    : "Desempate de Palabra cantada";
  if (winner) {
    snapshotRanks(g);
    g.events.push({
      id: uid(),
      question: "palabra-" + singingWords[g.singing.index].toLowerCase(),
      team: winner,
      round: 5,
      kind: bonus ? "bonus" : "tie",
      points: bonus ? bonusPoints : 0,
      reason,
      at: Date.now(),
      hit: true,
    });
  }
  log(
    g,
    reason +
      " · " +
      (winner
        ? g.teams.find((team) => team.id === winner)?.name
        : "Sin ganador"),
  );
  if (bonus) {
    g.singing.completed = [...completed, g.singing.index];
    if (g.singing.completed.length === bonusTurns) closeRound(g);
    else {
      g.singing.step = "ready";
      nextSingingWord(g);
    }
  } else showPodium(g);
}

export function restoreSingingFinal(g: Game) {
  let changed = false;
  if (g.rhythm && g.round === 5) {
    if (!g.singing) {
      const kind = g.rhythm.kind === "tiebreak" ? "tiebreak" : "bonus";
      g.singing = {
        kind,
        index: kind === "bonus" ? 0 : 1,
        step: "ready",
        deadline: null,
      };
    }
    delete g.rhythm;
    changed = true;
  }
  if (g.phase === "tie") {
    if (g.singing?.kind !== "bonus" && g.singing?.kind !== "tiebreak") {
      enterSinging(g, "bonus");
      return true;
    }
    const stored = g.singing.completed;
    const limit = g.singing.kind === "bonus" ? bonusTurns - 1 : bonusTurns;
    const completed = Array.isArray(stored)
      ? [
          ...new Set(
            stored.filter(
              (index) => Number.isInteger(index) && singingWords[index],
            ),
          ),
        ].slice(0, limit)
      : [];
    if (
      stored !== undefined &&
      (!Array.isArray(stored) || stored.length !== completed.length)
    ) {
      g.singing.completed = completed;
      changed = true;
    }
    if (
      !Number.isInteger(g.singing.index) ||
      !singingWords[g.singing.index] ||
      completed.includes(g.singing.index)
    ) {
      g.singing.index = nextUnusedSingingIndex(-1, completed);
      g.singing.step = "ready";
      g.singing.deadline = null;
      return true;
    }
    if (g.singing.step === "thinking") {
      if (
        !Number.isFinite(g.singing.deadline) ||
        g.singing.deadline! <= Date.now()
      ) {
        openSinging(g);
        return true;
      }
    } else if (g.singing.step !== "ready" && g.singing.step !== "sing") {
      g.singing.step = "ready";
      g.singing.deadline = null;
      return true;
    }
    return changed;
  }
  if (g.round !== 5 || ["break", "podium"].includes(g.phase)) return changed;
  g.phase = "break";
  g.deadline = null;
  g.remaining = 0;
  g.resumePhase = null;
  g.overlay = false;
  g.special = "";
  return true;
}

export const phases: Record<Phase, string> = {
  welcome: "En preparación",
  draw: "Sorteo de equipos",
  intro: "Presentación de ronda",
  bets: "Clasificación general",
  ready: "Preparación",
  playing: "Fragmento al aire",
  answer: "Tiempo de respuesta",
  locked: "Respuestas bloqueadas",
  reveal: "Revelación",
  validate: "Validación",
  scored: "Puntos aplicados",
  break: "Clasificación general",
  podium: "Premiación",
  tie: "Palabra cantada",
};
