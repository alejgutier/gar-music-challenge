import type { Song } from "./types";

export const extendedLevelLengths = [6, 9, 12] as const;
const originalLevelLengths = [2, 4, 8] as const;

export function levelLengths(song: Song) {
  return song.levelLengths ?? originalLevelLengths;
}
