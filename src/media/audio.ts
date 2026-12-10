import {
  videoClip,
  stopVideo,
  holdVideo,
  resumeVideo,
  canContinueVideo,
} from "./youtube";
import { getAsset } from "../game/storage";
import {
  clipRange,
  hasPresetCut,
  videoRanges,
  type PlaybackRange,
} from "../game/questionClips";
export { clipRange } from "../game/questionClips";
import type { Song } from "../game/types";
let player: HTMLAudioElement | null = null,
  url = "",
  generation = 0,
  timer = 0,
  endAt = 0,
  onEnd: (() => void) | undefined;
let held = false;
let endRhythm: (() => void) | undefined;
let parkedAudio: { song: string; asset: string } | undefined;
let preloaded: { key: string; blob: Promise<Blob | undefined> } | undefined;
export function preload(key: string) {
  preloaded = key
    ? { key, blob: getAsset(key).catch(() => undefined) }
    : undefined;
}
export function stop() {
  endRhythm?.();
  stopVideo();
  held = false;
  generation++;
  window.clearInterval(timer);
  onEnd = undefined;
  parkedAudio = undefined;
  if (player) {
    player.pause();
    player.onended = null;
    player.onerror = null;
    player.removeAttribute("src");
    player.load();
    player = null;
  }
  if (url) URL.revokeObjectURL(url);
  url = "";
}
export function hold() {
  held = true;
  holdVideo();
  player?.pause();
}
export async function resume() {
  if (!held) return false;
  held = false;
  resumeVideo();
  if (player) await player.play();
  return !!player;
}
let primed: HTMLAudioElement | null = null;
export function unlock() {
  if (!primed) {
    primed = new Audio();
    primed.preload = "auto";
  }
}
export async function segment(
  s: Song,
  level: number,
  volume: number,
  done: () => void,
  reveal = false,
  failed?: (message: string) => void,
  local = false,
  fallback?: () => void,
  manual = false,
  unpausable = false,
) {
  const video = !local && s.youtubeUrl;
  const cue = clipRange(s, level, reveal, local);
  const lyric =
    unpausable && s.round === 3 ? (reveal ? "reveal" : "prelude") : undefined;
  const continuation =
    lyric === "reveal" &&
    player &&
    parkedAudio?.song === s.id &&
    parkedAudio.asset === s.asset &&
    Math.abs(player.currentTime - cue.start) < 0.35
      ? player
      : undefined;
  if (
    continuation ||
    (lyric === "reveal" && video && canContinueVideo(video, cue.start))
  ) {
    generation++;
    parkedAudio = undefined;
  } else stop();
  const token = generation;
  const loop = manual && s.round === 4;
  const range = manual && !loop ? { start: cue.start, length: null } : cue;
  if (video && !continuation) {
    const preset = manual && hasPresetCut(s, level);
    // Playing verified passages keeps catalog tracks going if YouTube cannot
    // deliver audio beyond a particular spot in a recording.
    const ranges = loop
      ? [cue]
      : !manual || preset
        ? videoRanges(s, level, reveal)
        : [range];
    videoClip(
      video,
      ranges,
      volume * s.volume,
      () => {
        if (token === generation) done();
      },
      (msg, remaining) => {
        if (token !== generation) return;
        if (!fallback || !s.asset) {
          failed?.(msg);
          return;
        }
        const localRanges =
          manual && !loop && remaining.length
            ? [{ start: remaining[0].start, length: null }]
            : remaining;
        void playLocal(localRanges, fallback).catch(() => failed?.(msg));
      },
      loop || preset,
      lyric,
    );
    return;
  }
  await playLocal(
    [continuation ? clipRange(s, level, true, true) : range],
    undefined,
    continuation,
  );

  async function playLocal(
    ranges: PlaybackRange[],
    onPlay?: () => void,
    continuation?: HTMLAudioElement,
  ) {
    if (!ranges.length) {
      done();
      return;
    }
    if (
      ranges.some(
        ({ start, length }) =>
          start >= s.duration ||
          (length !== null &&
            (length <= 0 || start + length > s.duration + 0.08)),
      )
    )
      throw Error("El fragmento excede la duración del audio.");

    let a = continuation;
    if (!a) {
      const blob = await (preloaded?.key === s.asset
        ? preloaded.blob
        : getAsset(s.asset));
      if (token !== generation) return;
      if (!blob) throw Error("Carga el audio o usa el control manual.");
      a = primed ?? new Audio();
      primed = null;
      player = a;
      url = URL.createObjectURL(blob);
      a.src = url;
    }
    const element = a;
    const targetVolume = volume * s.volume;
    element.volume = s.fade || lyric === "reveal" ? 0 : targetVolume;
    let part = 0;
    onEnd = done;
    const nextRange = () => {
      if (token !== generation) return;
      if (loop || part + 1 < ranges.length) {
        part = Math.min(part + 1, ranges.length - 1);
        setRange(part);
        if (element.paused && !held)
          void element.play().catch(() => {
            if (token === generation) failLocal();
          });
      } else {
        const callback = onEnd;
        if (lyric === "prelude") {
          window.clearInterval(timer);
          element.volume = 0;
          element.pause();
          parkedAudio = { song: s.id, asset: s.asset };
        } else stop();
        callback?.();
      }
    };
    const setRange = (part: number, seek = true) => {
      const { start, length } = ranges[part];
      if (seek) element.currentTime = start;
      endAt = length === null ? Infinity : start + length;
    };
    const failLocal = () => {
      if (token !== generation) return;
      stop();
      failed?.("El navegador no pudo reproducir este archivo.");
    };
    element.onended = () => {
      if (element.ended) nextRange();
    };
    element.onerror = failLocal;
    setRange(part, !continuation);
    try {
      if (!held) await element.play();
    } catch (e) {
      if (token !== generation) return;
      if (!held) {
        stop();
        throw e;
      }
    }
    if (token !== generation) return;
    onPlay?.();
    timer = window.setInterval(() => {
      if (element.seeking || held) return;
      if (element.currentTime >= endAt) nextRange();
      else if (lyric) {
        const intoReveal =
          lyric === "reveal"
            ? (element.currentTime - ranges[part].start) / 0.2
            : 1;
        const beforeCut = (endAt - element.currentTime) / 0.25;
        element.volume =
          targetVolume * Math.max(0, Math.min(1, intoReveal, beforeCut));
      } else if (s.fade)
        element.volume =
          Math.max(
            0,
            Math.min(
              1,
              (element.currentTime - ranges[part].start) * 5,
              (endAt - element.currentTime) * 5,
            ),
          ) * targetVolume;
    }, 22);
  }
}
export async function playRhythm(beats: readonly number[], volume: number) {
  endRhythm?.();
  const context = new AudioContext();
  await new Promise<void>((resolve, reject) => {
    let finished = false;
    let timer = 0;
    const finish = (error?: unknown) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      endRhythm = undefined;
      void context.close().catch(() => undefined);
      if (error) reject(error);
      else resolve();
    };
    const stop = () => finish();
    endRhythm = stop;

    void context
      .resume()
      .then(() => {
        if (finished) return;
        const clap = context.createBuffer(
          1,
          Math.ceil(context.sampleRate * 0.11),
          context.sampleRate,
        );
        const samples = clap.getChannelData(0);
        for (let sample = 0; sample < samples.length; sample++) {
          const time = sample / context.sampleRate;
          samples[sample] = (Math.random() * 2 - 1) * Math.exp(-time * 36);
        }
        const output = context.createGain();
        output.gain.value = Math.min(1, Math.max(0, volume)) * 0.85;
        output.connect(context.destination);
        const start = context.currentTime + 0.1;
        const halfBeat = 0.28;
        for (const beat of beats) {
          const note = context.createBufferSource();
          note.buffer = clap;
          note.connect(output);
          note.start(start + beat * halfBeat);
        }
        timer = window.setTimeout(
          stop,
          (start + 8 * halfBeat - context.currentTime) * 1000,
        );
      })
      .catch(finish);
  });
}

export function sound(win = false) {
  try {
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    for (const [i, f] of (win ? [392, 494, 587, 784] : [523, 659]).entries()) {
      const o = ctx.createOscillator(),
        v = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      v.gain.setValueAtTime(0.06, now + i * 0.11);
      v.gain.exponentialRampToValueAtTime(0.001, now + 0.21 + i * 0.11);
      o.connect(v);
      v.connect(ctx.destination);
      o.start(now + i * 0.11);
      o.stop(now + 0.23 + i * 0.11);
    }
    setTimeout(() => void ctx.close(), 900);
  } catch {
    /* Optional cue. */
  }
}
export async function inspectAudio(file: File) {
  const ctx = new AudioContext();
  try {
    const b = await ctx.decodeAudioData(await file.arrayBuffer());
    return b.duration;
  } finally {
    await ctx.close();
  }
}
export async function peaks(blob: Blob) {
  const ctx = new AudioContext();
  try {
    const b = await ctx.decodeAudioData(await blob.arrayBuffer());
    const data = b.getChannelData(0),
      bins = 180;
    return Array.from({ length: bins }, (_, i) => {
      let p = 0;
      const size = Math.max(1, Math.floor(data.length / bins));
      for (
        let j = i * size;
        j < Math.min(data.length, (i + 1) * size);
        j += Math.max(1, Math.floor(size / 200))
      )
        p = Math.max(p, Math.abs(data[j]));
      return p;
    });
  } finally {
    await ctx.close();
  }
}
