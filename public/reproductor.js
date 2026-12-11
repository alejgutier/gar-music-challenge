// The public stage never receives this channel or any recording identifiers.
const statusLine = document.querySelector("#gar-player-status");
const enable = document.querySelector("#gar-enable");
const mount = document.querySelector("#gar-video");
const allowed = new Set([location.origin]);
if (location.hostname === "localhost") {
  const studio = new URL(location.origin);
  studio.hostname = "127.0.0.1";
  allowed.add(studio.origin);
}
const host = window.parent;
const startupTimeout = 6500;
const continuationTimeout = 1200;
const stallTimeout = 3500;
const rejectedVideos = new Set([2, 100]);
let clip, player, api, timer, verifiedVideo;
let ready = false;
let generation = 0;

function notify(status, message) {
  if (clip && host !== window)
    host.postMessage(
      {
        type: "gar-player",
        token: clip.token,
        status,
        message,
        position: clip.position,
      },
      clip.origin,
    );
}

function clear() {
  clip = null;
  clearInterval(timer);
  enable.hidden = true;
  if (ready) player.pauseVideo();
}

function finish(message) {
  if (!clip) return;
  if (!message && clip.lyric === "prelude") {
    clip.parked = true;
    clip.position = player.getCurrentTime();
    clearInterval(timer);
    setClipVolume(0);
    player.pauseVideo();
    timer = setInterval(prepareParkedClip, 180);
    notify("parked");
    statusLine.textContent = "Pista lista para la revelación.";
    return;
  }
  if (!message && clip.lyric) setClipVolume(0);
  notify(message ? "error" : "ended", message);
  clear();
  statusLine.textContent = message || "Fragmento terminado.";
}

function prepareParkedClip() {
  if (!ready || !clip?.parked || !player.cueVideoById) return;
  const state = player.getPlayerState();
  if (state !== -1 && state !== 0) return;
  const now = performance.now();
  if (clip.lastCue && now - clip.lastCue < 1600) return;
  clip.lastCue = now;
  // Some YouTube publications unload the stream after a pause. Cue it
  // again during the response window, from the point already on hold.
  player.cueVideoById({ videoId: clip.id, startSeconds: clip.position });
}

function loadApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (!api)
    api = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeout = setTimeout(unavailable, startupTimeout);
      function unavailable() {
        clearTimeout(timeout);
        api = undefined;
        script.remove();
        reject();
      }
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        resolve();
      };
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = unavailable;
      document.head.append(script);
    });
  return api;
}

function setClipVolume(scale) {
  const value = Math.round(clip.volume * 100 * scale);
  if (value === clip.volumeSent) return;
  clip.volumeSent = value;
  player.setVolume(value);
}

function startAtPosition() {
  if (!clip || !ready || clip.held) return;
  const reuse = !clip.retries && verifiedVideo === clip.id && player.seekTo;
  clip.loaded = true;
  clip.confirmed = false;
  clip.requested = clip.position;
  clip.lastProgressAt = performance.now();
  clip.volumeSent = undefined;
  setClipVolume(0);
  if (reuse) {
    player.seekTo(clip.requested, true);
    player.playVideo();
  } else {
    verifiedVideo = undefined;
    // Leave a short lead-in on retry so we can catch the exact instant
    // even when YouTube initially lands on a nearby video keyframe.
    const startSeconds = Math.max(
      0,
      clip.requested - (clip.needsLeadIn ? 0.55 : 0),
    );
    const request = { videoId: clip.id, startSeconds };
    if (!clip.lyric && clip.length !== null)
      request.endSeconds = clip.start + clip.length;
    player.loadVideoById(request);
  }
}

function play() {
  if (!clip || !ready || clip.held) return;
  if (clip.loaded) player.playVideo();
  else startAtPosition();
}

enable.onclick = () => {
  if (!clip || clip.held) return;
  enable.hidden = true;
  clip.gestureAt = 0;
  clip.lastProgressAt = performance.now();
  play();
};

function discardPlayer() {
  generation++;
  ready = false;
  verifiedVideo = undefined;
  player?.destroy();
  player = undefined;
  mount.replaceChildren();
}

function recover(message) {
  if (!clip || clip.held || clip.retryAt) return;
  if (clip.retries >= 3) {
    finish(message);
    return;
  }
  clip.retries++;
  clip.retryAt = performance.now() + 450;
  clip.gestureAt = 0;
  enable.hidden = true;
  statusLine.textContent = "Recuperando el fragmento…";
  notify("recovering");
}

function createPlayer() {
  const attempt = ++generation;
  const el = document.createElement("div");
  mount.replaceChildren(el);
  player = new YT.Player(el, {
    width: Math.min(560, Math.max(200, innerWidth - 24)),
    height: 200,
    playerVars: {
      origin: location.origin,
      widget_referrer: clip.origin,
      playsinline: 1,
    },
    events: {
      onReady({ target }) {
        if (generation !== attempt) return;
        player = target;
        ready = true;
        if (clip && !clip.retryAt) startAtPosition();
      },
      onStateChange({ data: state }) {
        if (generation !== attempt) return;
        if (
          state === 1 &&
          (!clip?.loaded || clip.held || clip.parked || clip.retryAt)
        )
          player.pauseVideo();
        if (
          state === 2 &&
          clip?.lyric &&
          !clip.parked &&
          clip.confirmed &&
          !clip.held &&
          !clip.retryAt
        )
          player.playVideo();
      },
      onError({ data: code }) {
        if (generation !== attempt || !clip?.loaded || clip.parked) return;
        const message = "YouTube no pudo reproducir la grabación.";
        if (code === 101 || code === 150)
          finish("YouTube restringió esta grabación en el reproductor.");
        else if (code === 153)
          finish("YouTube no pudo identificar la cabina desde este navegador.");
        else if (rejectedVideos.has(code)) finish(message);
        else recover(message);
      },
      onAutoplayBlocked() {
        if (
          generation !== attempt ||
          !clip?.loaded ||
          clip.parked ||
          clip.held ||
          clip.retryAt
        )
          return;
        // Keep the same iframe after a user gesture. WebKit can make its
        // autoplay decision per player, including for the next recording.
        if (!clip.gestureAt) {
          clip.gestureAt = performance.now();
          notify("gesture");
          enable.hidden = false;
          statusLine.textContent = "El navegador requiere activar el sonido.";
        }
      },
    },
  });
}

async function connect(next) {
  try {
    await loadApi();
    if (clip !== next || next.retryAt) return;
    if (!player) createPlayer();
    else if (ready) startAtPosition();
  } catch {
    if (clip === next) recover("No se pudo conectar con YouTube.");
  }
}

function check(next) {
  if (clip !== next || next.held || next.gestureAt) return;
  const now = performance.now();
  if (next.retryAt) {
    if (now < next.retryAt) return;
    next.retryAt = 0;
    next.lastProgressAt = now;
    next.loaded = false;
    if (next.retries > 1 || !ready) discardPlayer();
    void connect(next);
    return;
  }
  if (ready && next.loaded) {
    const position = player.getCurrentTime();
    const actual = player.getVideoData?.()?.video_id;
    const state = player.getPlayerState();
    const correctVideo = !actual || actual === next.id;
    if (
      !next.confirmed &&
      !next.needsLeadIn &&
      correctVideo &&
      state === 1 &&
      position > next.requested + 1.5 &&
      now - next.lastProgressAt >= 700
    ) {
      next.needsLeadIn = true;
      recover("YouTube adelantó el inicio del fragmento.");
      return;
    }
    // Ignore the previous video's clock while YouTube is still seeking.
    if (
      !next.confirmed &&
      correctVideo &&
      state === 1 &&
      position >= next.requested &&
      position <= next.requested + 1.5
    ) {
      next.confirmed = true;
      next.lastProgressAt = now;
    }
    if (next.confirmed && correctVideo && (state === 1 || state === 0)) {
      if (position > next.position + 0.04 && position <= next.position + 2) {
        next.position = position;
        next.lastProgressAt = now;
        verifiedVideo = next.id;
        if (!next.started) {
          next.started = true;
          notify("started");
        }
        enable.hidden = true;
        statusLine.textContent = "Fragmento en reproducción.";
      }
      const end = next.length === null ? Infinity : next.start + next.length;
      if (next.lyric) {
        const intoReveal =
          next.lyric === "reveal" ? (position - next.start) / 0.2 : 1;
        const beforeCut = (end - position) / 0.25;
        setClipVolume(Math.max(0, Math.min(1, intoReveal, beforeCut)));
      } else
        setClipVolume(position >= next.requested && position < end ? 1 : 0);
      if (
        next.length === null
          ? state === 0 && next.started
          : next.position >= end || (state === 0 && next.position >= end - 0.25)
      ) {
        finish();
        return;
      }
    }
  }
  // A paused embed may silently lose its buffer during the answer clock.
  const waitingToContinue = next.resuming && !next.started && !next.retries;
  const timeout = waitingToContinue
    ? continuationTimeout
    : next.confirmed
      ? stallTimeout
      : startupTimeout;
  if (now - next.lastProgressAt >= timeout)
    recover("El fragmento de YouTube dejó de avanzar.");
}

function load(data, origin) {
  const cursor = ready && clip?.parked ? player.getCurrentTime() : undefined;
  const canResume =
    data.lyric === "reveal" &&
    data.resumeToken === clip?.token &&
    data.id === clip?.id &&
    Number.isFinite(cursor) &&
    Math.abs(cursor - data.start) < 0.35;
  if (!canResume) clear();
  else clearInterval(timer);
  const next = (clip = {
    ...data,
    origin,
    loaded: canResume,
    confirmed: canResume,
    resuming: canResume,
    position: canResume ? cursor : data.start,
    lastProgressAt: performance.now(),
    retries: 0,
    retryAt: 0,
    gestureAt: 0,
  });
  statusLine.textContent = "Cargando fragmento…";
  timer = setInterval(() => check(next), data.lyric ? 35 : 75);
  if (canResume) {
    setClipVolume(0);
    play();
  } else void connect(next);
}

window.addEventListener("message", ({ source, origin, data }) => {
  if (
    host === window ||
    source !== host ||
    !allowed.has(origin) ||
    data?.type !== "gar-clip" ||
    typeof data.token !== "string"
  )
    return;
  if (data.command === "ping") {
    source.postMessage(
      { type: "gar-player", token: data.token, status: "ready" },
      origin,
    );
    return;
  }
  if (
    data.command === "load" &&
    /^[\w-]{11}$/.test(data.id) &&
    Number.isFinite(data.start) &&
    data.start >= 0 &&
    (data.length === null ||
      (Number.isFinite(data.length) && data.length > 0)) &&
    Number.isFinite(data.volume) &&
    data.volume >= 0 &&
    data.volume <= 1
  ) {
    load(data, origin);
  } else if (clip && data.token === clip.token) {
    if (data.command === "stop") clear();
    if (data.command === "pause") {
      clip.held = true;
      if (ready) player.pauseVideo();
    }
    if (data.command === "resume" && !clip.parked) {
      clip.lastProgressAt = performance.now();
      clip.held = false;
      if (!clip.retryAt) play();
    }
  }
});
window.addEventListener("pagehide", () => {
  clear();
  discardPlayer();
});
