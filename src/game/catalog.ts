import { type Game, type Song, type Round, type Mode } from "./types";
import { recordings } from "./recordings";
import { extendedLevelLengths } from "./instrumental";
import {
  featuredStarts,
  reviewedCues,
  instrumentalClues,
} from "./featuredStarts";
const tracks: [string, string, Round, number?, string?][] = [
  ["Cariñito", "Rodolfo Aicardi y Los Hispanos", 1],
  ["Los sabanales", "Los Corraleros de Majagual", 1],
  ["El hijo ausente", "Pastor López", 1],
  ["Tormentos", "Rodolfo Aicardi", 1],
  ["Cantares de Navidad", "Billo’s Caracas Boys", 1],
  ["Modita antigua", "Ryan Castro", 2, 2026],
  ["La típica", "Alcolirykoz", 2, 2018],
  ["A punta e’ copa", "Los 50 de Joselito", 2, 2008],
  ["Arbolito de Navidad", "Los 50 de Joselito", 2, 1999],
  ["Navidad", "Guayacán Orquesta", 2, 1993],
  ["Loquito por ti", "Armando Hernández y El Combo Caribe", 2, 1986],
  ["Las cuatro fiestas", "Diomedes Díaz", 3],
  ["El año viejo", "Tony Camargo", 3],
  ["Feliz Nochebuena", "Rodolfo Aicardi y Los Hispanos", 3],
  ["Mensaje de Navidad", "Diomedes Díaz", 3],
  ["Daniela", "Rodolfo Aicardi y Los Hispanos", 4],
  ["Tabaco y ron", "Rodolfo Aicardi y Los Hispanos", 4],
  ["La víspera de Año Nuevo", "Guillermo Buitrago", 4],
  ["Cali Pachanguero", "Grupo Niche", 4],
  ["Faltan cinco pa’ las doce", "Néstor Zavarce", 1],
  ["Adonay", "Rodolfo Aicardi", 1],
  ["La pollera colorá", "Pedro Salcedo y su Orquesta con Wilson Choperena", 4],
  ["25 de diciembre", "Diomedes Díaz", 3],
  ["Traicionera", "Pastor López", 1],
  ["Esta Navidad no es mía", "Darío Gómez", 1],
  ["La piragua", "Gabriel Romero y Los Black Stars", 4],
  ["Vientos de Navidad", "Los Diablitos", 3],
  ["Pascua de Navidad", "Nelson y sus Estrellas", 3],
  ["Año Nuevo", "Billo’s Caracas Boys", 4],
  ["Ojitos hechiceros", "Rodolfo Aicardi y La Típica RA7", 4],
  ["Navidad", "Binomio de Oro", 3],
  ["El aguardientosky", "Los Hispanos y Los Graduados", 1],
  ["Otro año", "Los Caporales del Magdalena", 1],
];
export const retiredRecordingIds: ReadonlySet<string> = new Set(["36", "37"]);
const addedTracks: [string, (typeof tracks)[number]][] = [
  ["34", ["La burrita", "Los Corraleros de Majagual", 1]],
  ["35", ["Las caleñas son como las flores", "The Latin Brothers", 1]],
  ["38", ["El Niño Dios", "Joe Arroyo y La Verdad", 3]],
  ["39", ["Aires de Navidad", "Willie Colón y Héctor Lavoe", 3]],
];
function baseCatalog(): Song[] {
  const entries: typeof addedTracks = tracks.map((track, i) => [
    String(i + 1).padStart(2, "0"),
    track,
  ]);
  entries.push(...addedTracks);
  return entries.map(([id, [title, artist, round, year]], i) => ({
    id,
    title,
    artist,
    round,
    year,
    extra: i >= 19 && i < tracks.length,
    active: i < 19 || i >= tracks.length,
    verified: year !== undefined,
    yearScored: true,
    aliases: "",
    artistAliases: "",
    source: "",
    version: "",
    genre: "Decembrina",
    difficulty:
      i === 18 ? "Difícil" : [4, 14, 17].includes(i) ? "Media" : "Fácil",
    start: 0,
    length: { 1: 5, 2: 9, 3: 10, 4: 8, 5: 2 }[round],
    cut: null,
    reveal: null,
    levelStarts: [null, null, null],
    reference: "",
    notes: "",
    asset: "",
    filename: "",
    duration: 0,
    volume: 1,
    fade: false,
    cover: "",
  }));
}

const featuredLengths = { 1: 14, 2: 15, 4: extendedLevelLengths[2], 5: 14 };
const sameLevelStarts = (song: Song, start: number | null) =>
  song.levelStarts.length === 3 &&
  song.levelStarts.every((value) => value === start);
const gap = (from: number, to: number) => Number((to - from).toFixed(2));

// Each answer belongs to a specific publication and cut.
type LyricCue = {
  video: string;
  cut: number;
  text: string;
  previousCuts?: readonly number[];
  start?: { previous: number; current: number };
  previousText?: string;
  revealLength?: {
    previous?: readonly (number | undefined)[];
    current: number;
  };
};
const lyricsById: Record<string, LyricCue | undefined> = {
  "01": {
    video: "8XKWCugA5LQ",
    cut: 55,
    previousCuts: [53.85],
    revealLength: { previous: [5.5], current: 4.55 },
    text: "Ay, cariño",
  },
  "02": {
    video: "LVSZzqZLERo",
    cut: 47.05,
    text: "De aquellos sabanales donde te conocí",
  },
  "12": {
    video: "rLW8rJUFUno",
    cut: 52,
    previousCuts: [55.65, 56.35],
    start: { previous: 40.8, current: 39.8 },
    previousText: "Rema, rema, que va llegando ya",
    revealLength: { previous: [3.3, undefined], current: 6.95 },
    text: "Rema, rema, que va llegando Juan",
  },
  "13": {
    video: "N-7wMQwpjWE",
    cut: 40.85,
    previousCuts: [41.25],
    text: "Y una buena suegra",
  },
  "14": { video: "A9B1tEw8pdY", cut: 26.7, text: "Olé, lo, lo, lei" },
  "15": {
    video: "ALKabDn8meM",
    cut: 37.85,
    text: "Pero hay otros que no quieren acordar",
  },
  "21": {
    video: "xI8s5eihefA",
    cut: 28.5,
    previousText: "¿Por qué te casaste, Adonay?",
    text: "Adonay, ¿por qué te casaste, Adonay?",
  },
  "23": {
    video: "cgVZWNsyiAs",
    cut: 35.45,
    previousCuts: [32.65],
    text: "Quisiera verla de cerca",
  },
  "27": {
    video: "Xutm-of1kjk",
    cut: 14.65,
    text: "Recuerdo los consejos de mis viejos",
  },
  "28": { video: "BzkDz8oIj6o", cut: 40.8, text: "Que esta noche vendrá" },
  "31": {
    video: "KDIsc1d_ytQ",
    cut: 31.5,
    previousCuts: [30.82],
    revealLength: { current: 3.75 },
    text: "Con tus brisas decembrinas",
  },
  "38": {
    video: "zcPTjryvxJM",
    cut: 34.05,
    text: "Qué nos vas a regalar",
  },
  "39": {
    video: "V153dci3AQQ",
    cut: 49.5,
    previousCuts: [47.35],
    revealLength: { previous: [7, undefined], current: 4.85 },
    text: "El jíbarito cantando aires de felicidad",
  },
};

function prepareLyricCues(songs: Song[]) {
  let changed = false;
  for (const song of songs) {
    const cue = lyricsById[song.id];
    if (
      song.round !== 3 ||
      !cue ||
      song.youtubeUrl !== "https://www.youtube.com/watch?v=" + cue.video ||
      (song.lyricAnswer !== undefined &&
        song.lyricAnswer !== (cue.previousText ?? cue.text))
    )
      continue;

    const previousCut = song.cut;
    if (previousCut !== null && cue.previousCuts?.includes(previousCut)) {
      if (
        song.asset ||
        song.start >= cue.cut ||
        song.reveal !== previousCut ||
        song.length !== gap(song.start, previousCut)
      )
        continue;
      if (song.start === cue.start?.previous) song.start = cue.start.current;
      song.cut = song.reveal = cue.cut;
      song.length = gap(song.start, cue.cut);
      if (
        cue.revealLength &&
        (cue.revealLength.previous ?? [undefined]).includes(song.revealLength)
      )
        song.revealLength = cue.revealLength.current;
      changed = true;
    }
    if (song.cut === cue.cut && song.lyricAnswer !== cue.text) {
      song.lyricAnswer = cue.text;
      changed = true;
    }
  }
  return changed;
}

function prepareInstrumentalClues(songs: Song[]) {
  let changed = false;
  for (const song of songs) {
    const cue = instrumentalClues[song.id];
    if (song.round !== 4 || song.asset || cue?.title !== song.title) continue;

    const recording = recordings[song.id];
    const previousCue = reviewedCues[song.id];
    const previousStart =
      previousCue?.start ?? featuredStarts[song.id] ?? recording.start;
    const previousLengths = previousCue?.levelLengths ?? extendedLevelLengths;
    const standardCut =
      song.start === previousStart &&
      song.length === previousLengths[2] &&
      sameLevelStarts(song, previousStart) &&
      song.levelLengths?.length === previousLengths.length &&
      previousLengths.every((length, i) => song.levelLengths?.[i] === length);
    const historicalCut = cue.previous.some(
      ({ starts, lengths }) =>
        song.start === starts[0] &&
        song.length === lengths[2] &&
        song.levelStarts.length === starts.length &&
        starts.every((start, i) => song.levelStarts[i] === start) &&
        song.levelLengths?.length === lengths.length &&
        lengths.every((length, i) => song.levelLengths?.[i] === length),
    );
    if (
      song.youtubeUrl !==
        "https://www.youtube.com/watch?v=" + recording.video ||
      !(standardCut || historicalCut)
    )
      continue;

    song.start = cue.starts[0];
    song.length = cue.lengths[2];
    song.levelStarts = [...cue.starts];
    song.levelLengths = [...cue.lengths];
    changed = true;
  }
  return changed;
}

/** Apply catalog confirmations, recordings, and original cuts to saved sessions. */
export function prepareExistingSongs(songs: Song[]) {
  const originals = new Map(baseCatalog().map((s) => [s.id, s]));
  let changed = false;
  for (const song of songs) {
    const original = originals.get(song.id);
    const recording = recordings[song.id];
    if (!original || !recording) continue;

    const url = "https://www.youtube.com/watch?v=" + recording.video;
    const cleanCue =
      song.round === original.round &&
      song.start === original.start &&
      song.length === original.length &&
      song.cut == null &&
      song.reveal == null &&
      sameLevelStarts(song, null);
    const stockIdentity =
      song.title === original.title &&
      song.artist === (recording.artist ?? original.artist);
    if (
      song.id === "08" &&
      !song.yearCatalogApplied &&
      stockIdentity &&
      song.round === original.round &&
      song.year === original.year &&
      (song.youtubeUrl === url ||
        (!song.recordingCatalogApplied &&
          !song.asset &&
          !song.youtubeUrl &&
          !song.version))
    ) {
      song.verified = true;
      song.yearCatalogApplied = true;
      changed = true;
    }

    const oldCut = original.round === 3 ? (recording.cut ?? null) : null;
    const stockCue =
      song.round === original.round &&
      song.start === recording.start &&
      song.length ===
        (oldCut !== null ? gap(recording.start, oldCut) : original.length) &&
      song.cut === oldCut &&
      song.reveal === oldCut &&
      song.levelLengths === undefined &&
      sameLevelStarts(song, original.round === 4 ? recording.start : null);

    const priorStart = featuredStarts[song.id] ?? recording.start;
    const revision = reviewedCues[song.id];
    const priorFeaturedCue =
      !!revision &&
      song.round === original.round &&
      song.start === priorStart &&
      song.length ===
        (original.round === 3
          ? gap(priorStart, oldCut!)
          : featuredLengths[original.round]) &&
      song.cut === oldCut &&
      song.reveal === oldCut &&
      song.revealLength === undefined &&
      sameLevelStarts(song, original.round === 4 ? priorStart : null) &&
      (original.round === 4
        ? song.levelLengths?.length === 3 &&
          extendedLevelLengths.every(
            (duration, i) => song.levelLengths?.[i] === duration,
          )
        : song.levelLengths === undefined);

    if (!song.recordingCatalogApplied) {
      song.recordingCatalogApplied = true;
      changed = true;
      if (
        song.asset ||
        song.youtubeUrl ||
        song.version ||
        song.title !== original.title ||
        song.artist !== original.artist
      )
        continue;
      song.youtubeUrl = url;
      song.source ||= recording.source ?? url;
      song.version = recording.version;
      if (recording.artist) song.artist = recording.artist;
      if (!cleanCue) continue;
    } else if (
      song.asset ||
      song.youtubeUrl !== url ||
      !stockIdentity ||
      (!stockCue && !priorFeaturedCue)
    ) {
      continue;
    }

    changed = true;
    song.start = revision?.start ?? priorStart;
    if (song.round === 3 && oldCut !== null) {
      song.cut = oldCut;
      song.reveal = oldCut;
      if (revision?.revealLength !== undefined)
        song.revealLength = revision.revealLength;
      song.length = gap(song.start, oldCut);
    } else if (song.round !== 3) {
      song.length = featuredLengths[song.round];
      if (song.round === 4) {
        song.levelStarts = [song.start, song.start, song.start];
        song.levelLengths = revision?.levelLengths ?? extendedLevelLengths;
        song.length = song.levelLengths[2];
      }
    }
  }
  const lyricsPrepared = prepareLyricCues(songs);
  return prepareInstrumentalClues(songs) || lyricsPrepared || changed;
}

const stockSongs = baseCatalog();
prepareExistingSongs(stockSongs);
const preparedSongs = new Map(stockSongs.map((song) => [song.id, song]));

export function previousPreparedSong(id: string): Readonly<Song> | undefined {
  return preparedSongs.get(id);
}

const lyricLineup = [
  {
    lyric: "01",
    identification: "14",
    start: 34.5,
    cut: 53.85,
    revealLength: 5.5,
  },
  {
    lyric: "02",
    identification: "15",
    start: 30,
    cut: 47.05,
    revealLength: 10.75,
    video: "LVSZzqZLERo",
  },
  {
    lyric: "21",
    identification: "28",
    start: 14.5,
    cut: 28.5,
    revealLength: 11,
  },
];

function isPrepared(song: Song | undefined): song is Song {
  const stock = song && preparedSongs.get(song.id);
  return !!(
    song &&
    stock &&
    !song.asset &&
    song.youtubeUrl === stock.youtubeUrl &&
    song.title === stock.title &&
    song.artist === stock.artist &&
    song.round === stock.round &&
    song.start === stock.start &&
    song.length === stock.length &&
    song.cut === stock.cut &&
    song.reveal === stock.reveal &&
    song.revealLength === stock.revealLength
  );
}

function prepareLyricLineup(songs: Song[]) {
  let changed = false;
  for (const {
    lyric,
    identification,
    start,
    cut,
    revealLength,
    video,
  } of lyricLineup) {
    const incoming = songs.find((song) => song.id === lyric);
    const outgoing = songs.find((song) => song.id === identification);
    if (
      !isPrepared(incoming) ||
      !isPrepared(outgoing) ||
      incoming.active !== outgoing.active
    )
      continue;
    Object.assign(incoming, {
      round: 3,
      start,
      cut,
      length: gap(start, cut),
      reveal: cut,
      revealLength,
    });
    if (video) {
      const url = "https://www.youtube.com/watch?v=" + video;
      incoming.youtubeUrl = url;
      incoming.source = url;
      incoming.version =
        "Video con letra de Discos Fuentes · Calixto Ochoa con Los Corraleros de Majagual";
    }
    Object.assign(outgoing, {
      round: 1,
      length: featuredLengths[1],
      cut: null,
      reveal: null,
    });
    delete outgoing.revealLength;
    changed = true;
  }
  return changed;
}

export function prepareScoringRepertoire(
  songs: Song[],
  mode: Mode,
  session?: Pick<
    Game,
    "round" | "phase" | "queue" | "index" | "played" | "skipped"
  >,
) {
  const oldFinals = songs.filter((song) => song.round === 5);
  for (const song of oldFinals) {
    song.round = 1;
    song.extra = true;
    song.active = song.id === "20" && mode === "Completa" && song.active;
  }

  const existing = new Set(songs.map(({ id }) => id));
  const additions = stockSongs
    .slice(tracks.length)
    .filter(({ id }) => !existing.has(id))
    .map((song) => structuredClone(song));
  songs.push(...additions);

  const ojitos = songs.find(
    (song) =>
      song.id === "30" &&
      song.title === "Ojitos hechiceros" &&
      song.round === 4 &&
      song.extra,
  );
  if (ojitos) {
    ojitos.extra = false;
    ojitos.active = true;
    additions.push(ojitos);
  }

  if (
    session &&
    session.round < 5 &&
    session.queue.length > 0 &&
    !["break", "podium"].includes(session.phase)
  ) {
    const used = new Set([
      ...session.queue,
      ...session.played,
      ...session.skipped,
    ]);
    const incoming = additions.filter(
      ({ round, id }) => round === session.round && !used.has(id),
    );
    if (incoming.length) {
      if (session.round === 2) {
        const from = session.phase === "intro" ? 0 : session.index + 1;
        const pending = [
          ...session.queue.slice(from),
          ...incoming.map(({ id }) => id),
        ];
        const years = new Map(songs.map(({ id, year }) => [id, year ?? 0]));
        pending.sort((a, b) => years.get(b)! - years.get(a)!);
        session.queue.splice(from, session.queue.length - from, ...pending);
      } else session.queue.push(...incoming.map(({ id }) => id));
    }
  }
  return oldFinals.length > 0 || additions.length > 0;
}

const replacedRecordings = [
  {
    id: "19",
    title: "Bella es la Navidad",
    artist: "Richie Ray y Bobby Cruz",
    video: "enHDkfONQl8",
    round: 4,
  },
  {
    id: "22",
    title: "Grito vagabundo",
    artist: "Guillermo Buitrago",
    video: "Qp8JGclUt9I",
    round: 4,
  },
  {
    id: "25",
    title: "El pájaro amarillo",
    artist: "Los 50 de Joselito",
    video: "d2XLJL6UHrg",
    round: 1,
  },
  {
    id: "26",
    title: "Melancolía",
    artist: "Willy García",
    video: "a9k_KHVJCog",
    round: 4,
  },
  {
    id: "30",
    title: "Parranda de Navidad",
    artist: "Tania",
    video: "g3Fea3-rEFc",
    round: 4,
  },
] as const;

export function prepareRepertoireReplacements(
  songs: Song[],
  session?: Pick<
    Game,
    "played" | "skipped" | "events" | "phase" | "queue" | "index"
  >,
) {
  const used = new Set(
    session
      ? [
          ...session.played,
          ...session.skipped,
          ...session.events.map((event) => event.question),
        ]
      : [],
  );
  if (
    session &&
    ["playing", "answer", "locked", "reveal", "validate", "scored"].includes(
      session.phase,
    )
  )
    used.add(session.queue[session.index]);

  let changed = false;
  for (const previous of replacedRecordings) {
    const song = songs.find((track) => track.id === previous.id);
    if (
      !song ||
      used.has(previous.id) ||
      song.asset ||
      song.title !== previous.title ||
      song.artist !== previous.artist ||
      song.round !== previous.round
    )
      continue;
    const oldUrl = "https://www.youtube.com/watch?v=" + previous.video;
    if (
      song.youtubeUrl !== oldUrl &&
      (song.youtubeUrl || song.source || song.version)
    )
      continue;

    const { active, extra, volume, fade, difficulty } = song;
    Object.assign(song, structuredClone(preparedSongs.get(previous.id)!), {
      active,
      extra,
      volume,
      fade,
      difficulty,
    });
    changed = true;
  }
  return changed;
}

export function prepareLineup(songs: Song[], mode: Mode = "Clásica") {
  const replaced = prepareRepertoireReplacements(songs);
  const migrated = prepareScoringRepertoire(songs, mode);
  const rearranged = prepareLyricLineup(songs);
  const changed = prepareLyricCues(songs) || rearranged || migrated || replaced;
  const retired = songs.findIndex(
    (song) =>
      song.id === "07" &&
      song.title === "La típica" &&
      song.artist === "Alcolirykoz",
  );
  const aguardientosky = songs.find((song) => song.id === "32");
  const reserve = preparedSongs.get("33");
  if (
    retired < 0 ||
    !aguardientosky ||
    !reserve ||
    aguardientosky.title !== "El aguardientosky"
  )
    return changed;

  const active = songs[retired].active || aguardientosky.active;
  songs.splice(retired, 1);
  Object.assign(aguardientosky, { round: 2, extra: false, active });
  if (aguardientosky.youtubeUrl === preparedSongs.get("32")?.youtubeUrl) {
    Object.assign(aguardientosky, { year: 1972, verified: true });
  }
  if (!songs.some((song) => song.id === "33"))
    songs.push({ ...structuredClone(reserve), active: mode === "Completa" });
  return true;
}

export function catalog(): Song[] {
  const songs = structuredClone(stockSongs);
  prepareLineup(songs);
  return songs;
}
