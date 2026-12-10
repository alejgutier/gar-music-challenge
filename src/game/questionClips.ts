import { catalog, previousPreparedSong } from "./catalog";
import { levelLengths } from "./instrumental";
import type { Game, Song } from "./types";

export type ClipRange = { start: number; length: number };
export type PlaybackRange = { start: number; length: number | null };

export function manualTracks(game: Game) {
  return game.round !== 3 && game.settings.fragmentMode !== "auto";
}

const catalogById = new Map(catalog().map((song) => [song.id, song]));

// These passages start earlier in the very same publication. They complete
// the long clue when the featured passage alone cannot fit in the first minute.
const secondStarts: Record<string, number> = {
  "01": 10.5,
  "02": 5,
  "03": 14.5,
  "04": 20,
  "06": 20,
  "07": 14,
  "08": 10,
  "10": 8,
  "11": 13,
  "21": 8,
  "24": 12,
  "25": 15,
};

export function clipRange(
  song: Song,
  level: number,
  reveal: boolean,
  local = false,
): ClipRange {
  const start = reveal
    ? song.round === 3
      ? (song.cut ?? song.start)
      : (song.reveal ?? song.cut ?? song.start)
    : song.round === 4
      ? (song.levelStarts[level - 1] ?? song.start)
      : song.start;
  const revealLength = song.revealLength ?? 15;
  const length = reveal
    ? !local && song.youtubeUrl
      ? revealLength
      : Math.min(revealLength, song.duration - start)
    : song.round === 4
      ? levelLengths(song)[level - 1]
      : song.round === 3 && song.cut !== null
        ? song.cut - start
        : song.length;
  return { start, length };
}

export function hasPresetCut(song: Song, level: number) {
  const current = catalogById.get(song.id);
  const stock =
    current?.round === song.round ? current : previousPreparedSong(song.id);
  const clip = clipRange(song, level, false);
  return !!(
    stock &&
    song.youtubeUrl &&
    song.youtubeUrl === stock.youtubeUrl &&
    song.round === stock.round &&
    song.start === stock.start &&
    song.length === stock.length &&
    song.cut === stock.cut &&
    (song.round !== 4 ||
      (clip.start === clipRange(stock, level, false).start &&
        clip.length === levelLengths(stock)[level - 1]))
  );
}

export function videoRanges(
  song: Song,
  level: number,
  reveal: boolean,
): ClipRange[] {
  const clip = clipRange(song, level, reveal);
  if (reveal || song.round === 3 || !hasPresetCut(song, level)) return [clip];

  if (song.round === 4) return [clip, clip, clip];

  const target = clip.length * 3;
  const firstLength = Math.min(
    target,
    Math.max(clip.length, 59.4 - clip.start),
  );
  if (target - firstLength < 4)
    return [{ start: clip.start, length: firstLength }];

  return [
    { start: clip.start, length: firstLength },
    {
      start: secondStarts[song.id] ?? clip.start,
      length: target - firstLength,
    },
  ];
}
