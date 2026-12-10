import type { PlaybackRange } from "../game/questionClips";
import { parseVideoLink } from "./youtubeLink";

let active: { cancel(): void; hold(): void; resume(): void } | undefined;
let frame: HTMLIFrameElement | undefined;
let parked:
  | {
      frame: HTMLIFrameElement;
      origin: string;
      token: string;
      id: string;
      position: number;
    }
  | undefined;

export function canContinueVideo(link: string, position: number) {
  return (
    !!parked &&
    parked.id === parseVideoLink(link).id &&
    Math.abs(parked.position - position) < 0.35
  );
}

export function stopVideo() {
  active?.cancel();
  if (!parked) return;
  const { frame, origin, token } = parked;
  parked = undefined;
  frame.contentWindow?.postMessage(
    { type: "gar-clip", token, command: "stop" },
    origin,
  );
}
export const holdVideo = () => active?.hold();
export const resumeVideo = () => active?.resume();

export function videoClip(
  link: string,
  ranges: PlaybackRange[],
  volume: number,
  done: () => void,
  fail: (message: string, remaining: PlaybackRange[]) => void,
  loop = false,
  lyric: "prelude" | "reveal" | undefined = undefined,
) {
  const { id } = parseVideoLink(link);
  if (
    !ranges.length ||
    ranges.some(
      ({ start, length }) =>
        !Number.isFinite(start) ||
        start < 0 ||
        (length !== null && (!Number.isFinite(length) || length <= 0)),
    )
  )
    throw Error("Revisa el inicio y la duración del fragmento.");
  const continuation =
    lyric === "reveal" && canContinueVideo(link, ranges[0].start)
      ? parked
      : undefined;
  if (continuation) parked = undefined;
  else stopVideo();
  const panel = document.getElementById("gar-private-video");
  if (!panel) throw Error("El reproductor de la cabina no está disponible.");
  const address = new URL("/reproductor.html?v=8", location.origin);
  if (address.hostname === "127.0.0.1") address.hostname = "localhost";

  const mount = () => {
    const iframe = document.createElement("iframe");
    iframe.title = "Reproductor privado de YouTube";
    iframe.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.src = address.href;
    panel.append(iframe);
    return iframe;
  };

  let playerFrame = frame?.parentElement === panel ? frame : (frame = mount());
  let part = 0;
  let token = crypto.randomUUID();
  let held = false;
  let visible = false;
  let loaded = false;
  let playingAllowed = false;
  let replaced = false;
  let deadline = 0;
  const send = (command: string) =>
    playerFrame.contentWindow?.postMessage(
      {
        type: "gar-clip",
        token,
        command,
        id,
        ...ranges[part],
        volume,
        lyric,
        resumeToken:
          continuation?.frame === playerFrame ? continuation?.token : undefined,
      },
      address.origin,
    );
  const syncVisibility = () => {
    const allowed = !held && visible && !document.hidden;
    if (allowed === playingAllowed) return;
    playingAllowed = allowed;
    if (allowed) {
      deadline = Date.now() + 6500;
      send(loaded ? "resume" : "ping");
    } else if (loaded) send("pause");
  };
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.55;
      syncVisibility();
    },
    { threshold: 0.55 },
  );
  function cancel(keepPaused = false) {
    if (loaded && !keepPaused) send("stop");
    window.clearInterval(timer);
    observer.disconnect();
    window.removeEventListener("message", receive);
    window.removeEventListener("pagehide", close);
    document.removeEventListener("visibilitychange", syncVisibility);
    panel!.hidden = true;
    active = undefined;
  }
  function close() {
    cancel();
  }
  function giveUp(message: string, position = ranges[part].start) {
    const { start, length } = ranges[part];
    const resumeAt = Math.max(start, position);
    const remaining = [
      {
        start: resumeAt,
        length: length === null ? null : start + length - resumeAt,
      },
      ...ranges.slice(part + 1),
    ].filter((range) => range.length === null || range.length > 0);
    if (loop) remaining.push(ranges[part]);
    cancel();
    fail(message, remaining);
  }
  function receive(event: MessageEvent) {
    if (
      event.source !== playerFrame.contentWindow ||
      event.origin !== address.origin ||
      event.data?.type !== "gar-player" ||
      event.data.token !== token
    )
      return;
    switch (event.data.status) {
      case "ready":
        if (!loaded && playingAllowed) {
          loaded = true;
          send("load");
        }
        break;
      case "parked":
        parked = {
          frame: playerFrame,
          origin: address.origin,
          token,
          id,
          position: event.data.position,
        };
        cancel(true);
        done();
        break;
      case "ended":
        if (loop || part + 1 < ranges.length) {
          part = (part + 1) % ranges.length;
          token = crypto.randomUUID();
          if (playingAllowed) send("load");
          else loaded = false;
        } else {
          cancel();
          done();
        }
        break;
      case "error":
        giveUp(
          String(event.data.message),
          Number.isFinite(event.data.position)
            ? event.data.position
            : undefined,
        );
        break;
    }
  }
  window.addEventListener("message", receive);
  window.addEventListener("pagehide", close);
  document.addEventListener("visibilitychange", syncVisibility);
  const timer = window.setInterval(() => {
    if (!playingAllowed || loaded) return;
    if (Date.now() <= deadline) {
      send("ping");
    } else if (!replaced) {
      replaced = true;
      visible = false;
      playingAllowed = false;
      observer.unobserve(playerFrame);
      playerFrame.remove();
      playerFrame = frame = mount();
      observer.observe(playerFrame);
    } else {
      playerFrame.remove();
      frame = undefined;
      giveUp("No se pudo conectar con el reproductor de YouTube.");
    }
  }, 180);
  active = {
    cancel: close,
    hold() {
      held = true;
      syncVisibility();
    },
    resume() {
      held = false;
      syncVisibility();
    },
  };
  panel.hidden = false;
  observer.observe(playerFrame);
}
