import { describe, it, expect, vi } from "vitest";
import {
  fresh,
  score,
  draw,
  start,
  advance,
  markInstrumentalWinner,
  nextSingingWord,
  showSingingWord,
  openSinging,
  toggleBoard,
  commit,
  undoQuestion,
  resolveSinging,
} from "./engine";
import { maxima, places, standings, totals } from "./ranking";
import { emptyAnswer } from "./types";
import { publicState } from "../stage/public";
import { bonusTurns, singingWords } from "./singing";
import { report } from "./report";
import { validateBackup } from "./validate";
function game() {
  const g = fresh();
  g.teams = draw(["Ana", "Beto", "Sol", "Leo", "Luz"], 2);
  return g;
}
describe("Concurso", () => {
  it("distribuye sin perder participantes, con capitanes y tamaños equilibrados", () => {
    const g = game();
    expect(g.teams.map((t) => t.members.length)).toEqual([3, 2]);
    expect(new Set(g.teams.flatMap((t) => t.members)).size).toBe(5);
    expect(g.teams.every((t) => t.members.includes(t.captain))).toBe(true);
  });
  it("calcula los máximos a partir de las grabaciones y criterios activos", () => {
    const g = game();
    expect(maxima(g)).toEqual([0, 21, 18, 18, 15, 25]);
    g.songs.forEach((s) => (s.active = true));
    expect(maxima(g)).toEqual([0, 36, 18, 30, 24, 25]);
    g.songs[7].yearScored = false;
    expect(maxima(g)[2]).toBe(17);
  });
  it("carga las grabaciones vigentes en una copia anterior", () => {
    const g = game();
    Object.assign(g, {
      round: 2,
      phase: "validate",
      queue: ["06", "08", "09", "10", "11", "32"],
      index: 2,
      played: ["06", "08"],
      answers: Object.fromEntries(g.teams.map(({ id }) => [id, emptyAnswer()])),
    });
    g.songs = g.songs.filter(({ id }) => Number(id) < 34);
    const updated = validateBackup(structuredClone(g));
    const additions = updated.songs.filter(({ id }) => Number(id) >= 34);
    expect(
      additions.map(({ id, round, active }) => [id, round, active]),
    ).toEqual([
      ["34", 1, true],
      ["35", 1, true],
      ["38", 3, true],
      ["39", 3, true],
    ]);
    expect(updated.queue).toEqual(g.queue);
    expect(updated.index).toBe(2);
    expect(validateBackup(updated).songs).toHaveLength(36);
    expect(validateBackup(updated).queue).toEqual(updated.queue);
  });
  it.each([
    { index: 1, phase: "validate", next: "validate" },
    { index: 2, phase: "answer", next: "ready" },
    { index: 2, phase: "answer", next: "break", omitLast: true },
  ])("retira las grabaciones de una copia y deja la ronda en $next", ({
    index,
    phase,
    next,
    omitLast,
  }) => {
    const g = game();
    const template = g.songs.find(({ id }) => id === "10")!;
    g.songs.push(
      { ...template, id: "36", title: "El preso", year: 1975 },
      { ...template, id: "37", title: "La tierra del olvido", year: 1995 },
    );
    const queue = ["37", "10", "36", ...(omitLast ? [] : ["32"])];
    const [first] = g.teams;
    Object.assign(g, {
      round: 2,
      roundStart: Date.now(),
      phase,
      queue,
      index,
      deadline: Date.now() + 10_000,
      played: ["37"],
      answers: Object.fromEntries(
        g.teams.map(({ id }) => [id, { ...emptyAnswer(), title: true }]),
      ),
      events: [
        {
          id: "previous",
          question: "37",
          round: 2,
          team: first.id,
          kind: "answer",
          points: 3,
          reason: "La tierra del olvido",
          at: Date.now(),
          hit: true,
        },
      ],
    });
    const restored = validateBackup(structuredClone(g));
    expect(restored.songs).toHaveLength(36);
    expect(restored.songs.some(({ id }) => id === "36" || id === "37")).toBe(
      false,
    );
    expect(restored.queue).toEqual(omitLast ? ["10"] : ["10", "32"]);
    expect(restored.queue[restored.index]).toBe(next === "ready" ? "32" : "10");
    expect(restored.phase).toBe(next);
    expect(restored.answers[first.id].title).toBe(next === "validate");
    expect(restored.deadline).toBe(next === "validate" ? g.deadline : null);
    expect(restored.events).toEqual(g.events);
    expect(report(restored).recognition[0]?.title).toBe("La tierra del olvido");
    expect(validateBackup(restored)).toEqual(restored);
  });
  it("activa Ojitos en una sesión anterior y añade el corte al final de una ronda abierta", () => {
    const g = game();
    Object.assign(g, { round: 4, phase: "intro", queue: ["16"] });
    const song = g.songs.find((s) => s.id === "30")!;
    Object.assign(song, { extra: true, active: false });
    const restored = validateBackup(structuredClone(g));
    const promoted = restored.songs.find((s) => s.id === "30")!;
    expect(promoted).toMatchObject({ extra: false, active: true });
    expect(restored.queue).toEqual(["16", "30"]);
    expect(restored.index).toBe(0);
    expect(validateBackup(restored).queue).toEqual(["16", "30"]);
    promoted.active = false;
    expect(
      validateBackup(restored).songs.find((s) => s.id === "30")?.active,
    ).toBe(false);
    g.phase = "break";
    expect(validateBackup(g).queue).toEqual(["16"]);
  });
  it.each([
    ["1991", 0],
    ["1992", 0],
    ["1993", 1],
    ["1994", 0],
    ["1995", 0],
    ["1993.0", 0],
    [" 1993 ", 1],
    ["", 0],
  ])("exige el año exacto con respuesta %s", (year, n) => {
    const g = game();
    expect(
      score(
        g.songs.find((song) => song.id === "10")!,
        { ...emptyAnswer(), year },
      ),
    ).toBe(n);
  });
  it("puntúa según la pista del acierto", () => {
    const g = game();
    for (const level of [0, 1, 2, 3])
      expect(
        score(
          g.songs.find((song) => song.id === "16")!,
          { ...emptyAnswer(), correct: true, level },
        ),
      ).toBe(level ? 4 - level : 0);
  });
  it("un solo acierto puntúa y cierra la pista al aire", () => {
    const g = game();
    const [first, second] = g.teams;
    Object.assign(g, {
      round: 4,
      phase: "playing",
      level: 2,
      queue: ["16"],
      deadline: Date.now() + 5000,
      answers: { [first.id]: emptyAnswer(), [second.id]: emptyAnswer() },
    });
    markInstrumentalWinner(g, "16", first.id, 1);
    expect(g.phase).toBe("playing");
    expect(publicState(g).revealed).toBeNull();
    markInstrumentalWinner(g, "16", first.id, 2);
    markInstrumentalWinner(g, "16", second.id, 2);
    expect(g.phase).toBe("scored");
    expect(g.deadline).toBeNull();
    expect(publicState(g).revealed?.title).toBe("Daniela");
    expect(publicState(g).locked).toEqual([first.name]);
    expect(totals(g.events)).toEqual({ [first.id]: 2, [second.id]: 0 });
    undoQuestion(g);
    expect(publicState(g).locked).toEqual([]);
    markInstrumentalWinner(g, "16", second.id, 2);
    expect(totals(g.events)).toEqual({ [first.id]: 0, [second.id]: 2 });
    advance(g);
    expect(g.phase).toBe("break");
  });

  it("revela y registra cero puntos cuando se agotan las pistas", () => {
    const g = game();
    Object.assign(g, { round: 4, phase: "locked", level: 3, queue: ["16"] });
    advance(g);
    expect(g.phase).toBe("scored");
    expect(publicState(g).revealed?.title).toBe("Daniela");
    expect(g.events.map((event) => event.points)).toEqual([0, 0]);
  });

  it("mantiene puestos compartidos, distancia y variación de ronda", () => {
    const g = game();
    const [a, b] = g.teams;
    g.phase = "break";
    g.events = g.teams.map((t) => ({
      id: t.id,
      team: t.id,
      at: 0,
      round: 1,
      kind: "answer",
      points: 5,
      question: "01",
      reason: "",
      hit: true,
    }));
    expect(standings(g).map((t) => [t.rank, t.tied, t.delta, t.gap])).toEqual([
      [1, true, 5, 0],
      [1, true, 5, 0],
    ]);
    g.previous = { [a.id]: 1, [b.id]: 1 };
    g.events[1].points = 8;
    expect(standings(g)[1]).toMatchObject({ rank: 2, gap: 3, move: -1 });
    expect(
      places([...g.teams, { ...a, id: "c" }], {
        [a.id]: 4,
        [b.id]: 4,
        c: 2,
      }).map((t) => t.rank),
    ).toEqual([1, 1, 3]);
  });
  it("exige validación, resiste doble aplicación y conserva la clasificación antes del podio", () => {
    const g = game();
    g.songs.forEach((s) => (s.active = s.id === "03"));
    start(g);
    advance(g);
    advance(g);
    g.phase = "validate";
    expect(() => commit(g)).toThrow();
    for (const t of g.teams) g.answers[t.id].reviewed = true;
    g.answers[g.teams[0].id].title = true;
    commit(g);
    commit(g);
    expect(g.events.length).toBe(2);
    expect(g.phase).toBe("break");
    toggleBoard(g);
    expect(publicState(g)).toMatchObject({ board: "full", preFinal: true });
    undoQuestion(g);
    expect(g.events).toHaveLength(0);
    commit(g);
    const restored = validateBackup(JSON.parse(JSON.stringify(g)));
    expect(restored.phase).toBe("break");
    advance(restored);
    expect(restored.phase).toBe("tie");
    expect(restored.singing?.kind).toBe("bonus");
    expect(publicState(restored).lastRound).toBe(1);
    expect(g.events).toEqual(restored.events);
    showSingingWord(restored);
    openSinging(restored);
    const first = restored.teams[0].id;
    resolveSinging(restored, first);
    resolveSinging(restored, first);
    expect(restored.phase).toBe("tie");
    expect(totals(restored.events)[first]).toBe(7);
    for (let turn = 2; turn <= bonusTurns; turn++) {
      expect(publicState(restored).singing).toMatchObject({
        turn,
        step: "ready",
      });
      showSingingWord(restored);
      openSinging(restored);
      resolveSinging(restored, turn === 5 ? first : undefined);
    }
    expect(restored.phase).toBe("break");
    expect(totals(restored.events)[first]).toBe(12);
    expect(publicState(restored)).toMatchObject({
      bonusClosed: true,
      bonusResults: [{ name: restored.teams[0].name, points: 10 }],
      tiePending: false,
      lastRound: 5,
    });
    advance(restored);
    expect(restored.phase).toBe("podium");
  });
  it("pausa y restaura el tiempo exacto con M", () => {
    vi.useFakeTimers();
    try {
      const g = game();
      g.phase = "answer";
      g.deadline = Date.now() + 5000;
      toggleBoard(g);
      vi.advanceTimersByTime(30000);
      expect(g.deadline).toBeNull();
      expect(g.remaining).toBe(5000);
      advance(g);
      expect(g.phase).toBe("answer");
      toggleBoard(g);
      expect(g.deadline).toBe(Date.now() + 5000);
    } finally {
      vi.useRealTimers();
    }
  });
  it("abre el bonus a todos y desempata solo entre líderes si siguen empatados", () => {
    const g = game();
    g.teams.push({ ...g.teams[0], id: "third", name: "Tercero" });
    g.phase = "break";
    g.round = 4;
    g.queue = ["16"];
    g.elapsedRounds[4] = 123;
    for (const team of g.teams.slice(0, 2))
      g.events.push({
        team: team.id,
        points: 7,
        round: 4,
        kind: "adjust",
        id: team.id,
        question: "",
        reason: "Anterior",
        at: 0,
        hit: false,
      });
    expect(publicState(g)).toMatchObject({ preFinal: true, tiePending: false });
    advance(g);
    expect(g.phase).toBe("tie");
    expect(g.tieIds).toEqual(g.teams.map((team) => team.id));
    expect(publicState(g).singing?.word).toBeUndefined();
    showSingingWord(g);
    expect(publicState(g).singing?.word).toBe("Navidad");
    resolveSinging(g, "third");
    expect(g.phase).toBe("tie");
    openSinging(g);
    resolveSinging(g, "third");
    for (let turn = 2; turn <= bonusTurns; turn++) {
      showSingingWord(g);
      openSinging(g);
      resolveSinging(g);
    }
    const scores = totals(g.events);
    expect(scores.third).toBe(5);
    expect(publicState(g)).toMatchObject({
      bonusClosed: true,
      tiePending: true,
      lastRound: 5,
    });
    advance(g);
    expect(g.singing).toEqual({
      index: 5,
      step: "ready",
      deadline: null,
      kind: "tiebreak",
      completed: [0, 1, 2, 3, 4],
    });
    expect(g.tieIds).toEqual(g.teams.slice(0, 2).map((team) => team.id));
    nextSingingWord(g);
    expect(g.singing?.index).toBe(6);
    showSingingWord(g);
    const restored = validateBackup(structuredClone(g));
    expect(restored.singing?.step).toBe("thinking");
    resolveSinging(restored, restored.teams[0].id);
    expect(restored.phase).toBe("tie");
    restored.singing!.deadline = Date.now() - 1;
    expect(validateBackup(restored).singing?.step).toBe("sing");
    resolveSinging(restored, "third");
    expect(restored.phase).toBe("tie");
    resolveSinging(restored, restored.teams[1].id);
    expect(restored.phase).toBe("podium");
    expect(totals(restored.events)).toEqual(scores);
    expect(standings(restored)[0]).toMatchObject({
      id: restored.teams[1].id,
      rank: 1,
      total: 7,
      delta: 0,
    });
  });
  it("recupera un desempate de palmas guardado como Palabra cantada", () => {
    const g = game();
    g.phase = "tie";
    g.round = 5;
    g.tieIds = g.teams.map((team) => team.id);
    g.rhythm = { kind: "tiebreak", index: 3, step: "listening" };
    const restored = validateBackup(structuredClone(g));
    expect(restored.singing).toEqual({
      kind: "tiebreak",
      index: 1,
      step: "ready",
      deadline: null,
    });
    expect(restored.tieIds).toEqual(g.tieIds);
    expect(restored.rhythm).toBeUndefined();
  });

  it("deja cambiar una palabra antes de mostrarla y evita repetir vueltas jugadas tras restaurar", () => {
    const g = game();
    Object.assign(g, { phase: "break", round: 4, queue: ["16"] });
    advance(g);
    const drawn: string[] = [];
    for (let i = 0; i < 32; i++) {
      drawn.push(singingWords[g.singing!.index]);
      nextSingingWord(g);
    }
    expect(drawn).toEqual(singingWords);
    showSingingWord(g);
    expect(publicState(g).singing?.word).toBe("Navidad");
    openSinging(g);
    nextSingingWord(g);
    expect(publicState(g).singing?.word).toBe("Navidad");
    resolveSinging(g);
    const restored = validateBackup(structuredClone(g));
    for (let i = 0; i < 30; i++) nextSingingWord(restored);
    expect(restored.singing?.index).toBe(31);
    nextSingingWord(restored);
    showSingingWord(restored);
    expect(publicState(restored).singing).toMatchObject({
      turn: 2,
      word: "Amor",
    });
  });

  it("publica solo la pista instrumental que ya está en juego", () => {
    const g = game();
    Object.assign(g, { round: 4, phase: "playing", queue: ["16"], level: 1 });
    expect(publicState(g).instrumentalHint).toBe("");
    g.level = 2;
    expect(publicState(g).instrumentalHint).toBe(
      "El título es un nombre de mujer.",
    );
    g.level = 3;
    expect(publicState(g).instrumentalHint).toContain("Rodolfo Aicardi");
    expect(publicState(g).instrumentalHint).not.toContain("Daniela");
  });
  it("conserva la clasificación al recuperar una sesión detenida en las apuestas antiguas", () => {
    const g = game();
    g.phase = "bets";
    g.round = 5;
    g.queue = ["20"];
    g.songs.find((song) => song.id === "20")!.round = 5;
    g.bets[g.teams[0].id] = 2;
    const restored = validateBackup(structuredClone(g));
    expect(restored.phase).toBe("break");
    expect(restored.songs.find((song) => song.id === "20")).toMatchObject({
      round: 1,
      active: false,
    });
    advance(restored);
    expect(restored.phase).toBe("tie");
  });
  it("oculta el puntaje de la ronda hasta su cierre cuando así se configura", () => {
    const g = game();
    g.settings.update = "round";
    g.events.push({
      id: "e",
      question: "01",
      team: g.teams[0].id,
      at: 0,
      round: 1,
      kind: "answer",
      points: 3,
      reason: "",
      hit: true,
    });
    g.phase = "scored";
    expect(publicState(g).rows[0].total).toBe(0);
    g.phase = "break";
    expect(publicState(g).rows[0].total).toBe(3);
  });

  it("reconstruye el orden visible anterior y conserva un movimiento entre puestos empatados", () => {
    const g = game();
    const [a, b] = g.teams;
    g.songs.forEach((s) => (s.active = ["03", "04"].includes(s.id)));
    start(g);
    advance(g);
    advance(g);
    for (const team of g.teams)
      g.answers[team.id] = {
        ...emptyAnswer(),
        reviewed: true,
        artist: team.id === a.id,
      };
    g.phase = "validate";
    commit(g);
    advance(g);
    for (const team of g.teams)
      g.answers[team.id] = {
        ...emptyAnswer(),
        reviewed: true,
        title: team.id === b.id,
      };
    g.phase = "validate";
    commit(g);
    const rows = standings(g);
    expect(
      rows.map((t) => [
        t.id,
        t.priorRank,
        t.rank,
        t.move,
        t.priorTotal,
        t.total,
        t.delta,
        t.gap,
      ]),
    ).toEqual([
      [b.id, 2, 1, 1, 0, 2, 2, 0],
      [a.id, 1, 2, -1, 1, 1, 1, 1],
    ]);
  });
});
