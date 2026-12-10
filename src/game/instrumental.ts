import { instrumentalClues } from "./featuredStarts";
import type { Song } from "./types";

export const extendedLevelLengths = [6, 9, 12] as const;
const originalLevelLengths = [2, 4, 8] as const;

export function levelLengths(song: Song) {
  return song.levelLengths ?? originalLevelLengths;
}

export function instrumentalHint(song: Song, level: number) {
  if (song.round !== 4 || level < 2) return "";
  const clue = instrumentalClues[song.id];
  const hint = clue?.title === song.title ? clue.hints[level - 2] : undefined;
  if (level === 2) return hint ?? "";
  return [hint, song.artist ? "Intérprete: " + song.artist + "." : ""]
    .filter(Boolean)
    .join(" ");
}
