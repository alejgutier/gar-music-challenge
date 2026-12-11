import type { Game } from "./types";
import {
  fresh,
  phases,
  removeRetiredRecordings,
  restoreSingingFinal,
} from "./engine";
import {
  prepareExistingSongs,
  prepareScoringRepertoire,
  prepareRepertoireReplacements,
} from "./catalog";
import { importMeta, metadata } from "../studio/catalogIO";
export function validateBackup(raw: unknown): Game {
  const g = raw as Game;
  if (
    !g ||
    g.schema !== 1 ||
    !Object.hasOwn(phases, g.phase) ||
    ![1, 2, 3, 4, 5].includes(g.round) ||
    !Array.isArray(g.songs) ||
    g.songs.length < 32 ||
    !Array.isArray(g.events) ||
    !Array.isArray(g.teams) ||
    !Array.isArray(g.queue)
  )
    throw Error("Sesión inválida");
  const base = fresh();
  for (const k of Object.keys(base) as (keyof Game)[]) {
    if (!(k in g)) throw Error("Copia incompleta");
  }
  if (
    !Array.isArray(g.people) ||
    g.people.some((p) => typeof p !== "string") ||
    !Array.isArray(g.played) ||
    !Array.isArray(g.skipped) ||
    !Array.isArray(g.tieIds) ||
    !Array.isArray(g.tieUsed) ||
    !Array.isArray(g.logs) ||
    !g.answers ||
    !g.bets ||
    !g.previous ||
    !g.previousScores ||
    !g.elapsedRounds ||
    !Number.isInteger(g.index) ||
    g.index < 0 ||
    ![1, 2, 3].includes(g.level) ||
    new Set(g.teams.map((t) => t.id)).size !== g.teams.length ||
    new Set(g.songs.map((s) => s.id)).size !== g.songs.length ||
    !g.settings?.shortcuts ||
    !["question", "round"].includes(g.settings.update) ||
    g.teams.some(
      (t) =>
        typeof t.id !== "string" ||
        typeof t.name !== "string" ||
        !Array.isArray(t.members),
    ) ||
    g.events.some(
      (e) =>
        !Number.isSafeInteger(e.points) ||
        !g.teams.some((t) => t.id === e.team),
    ) ||
    g.queue.some((id) => !g.songs.some((s) => s.id === id))
  )
    throw Error("Datos inválidos");
  importMeta(g.songs, JSON.stringify(metadata(g.songs)), false);
  if (
    !["welcome", "draw", "podium", "tie"].includes(g.phase) &&
    !(g.phase === "break" && g.queue.length === 0 && g.index === 0) &&
    !g.songs.some((s) => s.id === g.queue[g.index])
  )
    throw Error("Pregunta inválida");
  if (
    [
      "ready",
      "playing",
      "answer",
      "locked",
      "reveal",
      "validate",
      "scored",
    ].includes(g.phase) &&
    g.teams.some((t) => !g.answers[t.id])
  )
    throw Error("Respuestas incompletas");
  prepareRepertoireReplacements(g.songs, g);
  prepareExistingSongs(g.songs);
  prepareScoringRepertoire(g.songs, g.mode, g);
  removeRetiredRecordings(g);
  if (!base.songs.every((song) => g.songs.some(({ id }) => id === song.id)))
    throw Error("Copia incompleta");
  restoreSingingFinal(g);
  return g;
}
