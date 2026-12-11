import { describe, it, expect } from "vitest";
import {
  catalog,
  prepareExistingSongs,
  prepareRepertoireReplacements,
  previousPreparedSong,
} from "./catalog";
import { recordings } from "./recordings";
import { clipRange, videoRanges } from "./questionClips";
import { instrumentalClues } from "./featuredStarts";
import { metadata, importMeta, catalogCsv } from "../studio/catalogIO";
import { issues } from "./report";
import { fresh } from "./engine";

describe("grabaciones preparadas", () => {
  it("prepara también las reservas y todas las mecánicas de audio", () => {
    const game = fresh();
    expect(game.songs.filter((s) => s.active)).toHaveLength(24);
    expect(game.songs.find((s) => s.id === "30")).toMatchObject({
      title: "Ojitos hechiceros",
      active: true,
      extra: false,
    });
    expect(new Set(game.songs.map((s) => s.youtubeUrl)).size).toBe(36);
    expect(game.songs.find((s) => s.id === "07")).toBeUndefined();
    expect(game.songs.find((s) => s.id === "32")).toMatchObject({
      round: 2,
      year: 1972,
      verified: true,
      active: true,
    });
    expect(game.songs.find((s) => s.id === "33")).toMatchObject({
      title: "Otro año",
      round: 1,
      extra: true,
      active: false,
    });
    expect(
      game.songs.filter((s) => s.round === 3 && s.active).map((s) => s.id),
    ).toEqual(["01", "02", "12", "13", "38", "39"]);
    expect(game.songs.filter((s) => s.round === 3)).toHaveLength(10);
    const earlier = previousPreparedSong("01")!;
    expect(videoRanges({ ...earlier }, 1, false)).toHaveLength(2);
    const lyric = game.songs.find((s) => s.id === "01")!;
    expect(clipRange({ ...lyric, reveal: 2 }, 1, true).start).toBe(lyric.cut);
    for (const s of game.songs) {
      expect(s.youtubeUrl).toMatch(
        /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/,
      );
      s.active = true;
      if (s.round !== 4) expect(s.length).toBeGreaterThanOrEqual(12);
      if (s.round === 3) {
        expect(s.lyricAnswer?.trim()).toBeTruthy();
        expect(s.reveal).toBe(s.cut);
        expect(s.cut).toBeGreaterThan(s.start);
        expect(s.start + s.length).toBeCloseTo(s.cut!);
      }
      if (s.round === 4) {
        expect(new Set(s.levelStarts).size).toBe(3);
        expect(s.levelStarts).toEqual(instrumentalClues[s.id]?.starts);
        expect(s.levelLengths).toEqual(instrumentalClues[s.id]?.lengths);
        expect(s.levelLengths![0]).toBeLessThan(s.levelLengths![1]);
        expect(s.levelLengths![1]).toBeLessThan(s.levelLengths![2]);
        const passages = [1, 2, 3]
          .map((level) => clipRange(s, level, false))
          .sort((a, b) => a.start - b.start);
        for (let i = 1; i < passages.length; i++)
          expect(
            passages[i].start -
              (passages[i - 1].start + passages[i - 1].length),
          ).toBeGreaterThanOrEqual(10);
        expect(s.length).toBe(s.levelLengths?.[2]);
      }
    }
    expect(issues(game).audio).toEqual([]);
    expect(game.songs.find((s) => s.id === "08")).toMatchObject({
      year: 2008,
      verified: true,
      yearScored: true,
    });
    expect(issues(game).years).toEqual([]);
  });

  it("completa las respuestas de sesiones antiguas y conserva las ediciones", () => {
    const song = catalog().find((track) => track.id === "02")!;
    const older = { ...song };
    delete older.lyricAnswer;
    const recut = { ...older, cut: 46 };
    const alternate = {
      ...older,
      youtubeUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    };
    const custom = { ...older, lyricAnswer: "Otra frase" };
    const cleared = { ...older, lyricAnswer: "" };
    const songs = [older, recut, alternate, custom, cleared];
    expect(prepareExistingSongs(songs)).toBe(true);
    expect(older.lyricAnswer).toBe(song.lyricAnswer);
    expect(recut.lyricAnswer).toBeUndefined();
    expect(alternate.lyricAnswer).toBeUndefined();
    expect(custom.lyricAnswer).toBe("Otra frase");
    expect(cleared.lyricAnswer).toBe("");
    expect(prepareExistingSongs(songs)).toBe(false);

    for (const [raw, csv] of [
      [JSON.stringify(metadata([custom])), false],
      [catalogCsv([custom]), true],
    ] as const) {
      const copy = { ...song };
      importMeta([copy], raw, csv);
      expect(copy.lyricAnswer).toBe(custom.lyricAnswer);
    }
  });

  it("sincroniza cortes guardados de YouTube y respeta los editados", () => {
    const save = fresh();
    const original = save.songs.find((track) => track.id === "01")!;
    const older = {
      ...original,
      cut: 53.85,
      reveal: 53.85,
      length: 19.35,
      revealLength: 5.5,
    };
    const withAsset = { ...older, asset: "respaldo-marcado-a-mano" };
    const customAnswer = { ...older, lyricAnswer: "Otra frase" };
    const customCut = { ...older, cut: 54, reveal: 54, length: 19.5 };
    const shortPrelude = {
      ...save.songs.find((track) => track.id === "12")!,
      start: 56,
      cut: 56.35,
      reveal: 56.35,
      length: 0.35,
    };
    const adonay = save.songs.find((track) => track.id === "21")!;
    const previousAdonay = {
      ...adonay,
      lyricAnswer: "¿Por qué te casaste, Adonay?",
    };
    const tracks = [
      older,
      withAsset,
      customAnswer,
      customCut,
      shortPrelude,
      previousAdonay,
    ];

    expect(prepareExistingSongs(tracks)).toBe(true);
    expect(older).toMatchObject({
      cut: 55,
      reveal: 55,
      length: 20.5,
      revealLength: 4.55,
    });
    expect(withAsset.cut).toBe(53.85);
    expect(customAnswer.cut).toBe(53.85);
    expect(customCut.cut).toBe(54);
    expect(shortPrelude.cut).toBe(56.35);
    expect(previousAdonay.lyricAnswer).toBe(adonay.lyricAnswer);
    expect(prepareExistingSongs(tracks)).toBe(false);
  });

  it("confirma 2008 en sesiones antiguas y respeta los años y puntos editados", () => {
    const save = fresh();
    const original = save.songs.find((s) => s.id === "08")!;
    delete original.yearCatalogApplied;
    original.verified = false;
    original.start = 16.25;
    const excluded = { ...original, yearScored: false };
    const otherYear = { ...original, year: 2009 };
    const otherSource = {
      ...original,
      youtubeUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    };
    expect(issues(save).years).toEqual([original]);
    const songs = [original, excluded, otherYear, otherSource];
    expect(prepareExistingSongs(songs)).toBe(true);
    expect(issues(save).years).toEqual([]);
    expect(original.start).toBe(16.25);
    expect(excluded).toMatchObject({ verified: true, yearScored: false });
    expect(otherYear).toMatchObject({ year: 2009, verified: false });
    expect(otherSource.verified).toBe(false);
    original.verified = false;
    expect(prepareExistingSongs(songs)).toBe(false);
    expect(issues(save).years).toEqual([original]);
  });

  it("completa una partida antigua una vez y respeta fuentes y cortes personalizados", () => {
    const songs = catalog().slice(0, 5);
    songs.forEach((s) =>
      Object.assign(s, {
        recordingCatalogApplied: undefined,
        youtubeUrl: "",
        start: 0,
        length: 5,
        version: "",
        source: "",
      }),
    );
    songs[1].asset = "mi-archivo";
    songs[2].youtubeUrl = "https://www.youtube.com/watch?v=M7lc1UVf-VE";
    songs[3].start = 19;
    songs[4].title = "Otra canción";
    expect(prepareExistingSongs(songs)).toBe(true);
    expect(songs[0].youtubeUrl).toBe(catalog()[0].youtubeUrl);
    expect(songs[1].youtubeUrl).toBe("");
    expect(songs[2].youtubeUrl).toContain("M7lc1UVf-VE");
    expect(songs[3].start).toBe(19);
    expect(songs[4].youtubeUrl).toBe("");
    songs[0].youtubeUrl = "";
    expect(prepareExistingSongs(songs)).toBe(false);
    expect(songs[0].youtubeUrl).toBe("");
  });
  it("actualiza los cortes originales de una sesión guardada y conserva los personalizados", () => {
    const [classic, customized, lyric, instrumental] = [
      "03",
      "04",
      "12",
      "16",
    ].map((id) => catalog().find((song) => song.id === id)!);
    Object.assign(classic, { start: recordings["03"].start, length: 5 });
    Object.assign(customized, { start: 11, length: 5 });
    Object.assign(lyric, {
      start: 47.8,
      length: 8.55,
      cut: 56.35,
      reveal: 56.35,
      lyricAnswer: "Rema, rema, que va llegando ya",
    });
    Object.assign(instrumental, {
      start: 6,
      length: 8,
      levelStarts: [6, 6, 6],
    });
    delete instrumental.levelLengths;
    const songs = [classic, customized, lyric, instrumental];
    expect(prepareExistingSongs(songs)).toBe(true);
    expect([classic.start, classic.length]).toEqual([45.4, 14]);
    expect([customized.start, customized.length]).toEqual([11, 5]);
    expect([lyric.start, lyric.cut, lyric.reveal]).toEqual([39.8, 52, 52]);
    expect(instrumental.levelStarts).toEqual(instrumentalClues["16"]!.starts);
    expect(instrumental.levelLengths).toEqual(instrumentalClues["16"]!.lengths);
    expect(prepareExistingSongs(songs)).toBe(false);
    for (const [raw, csv] of [
      [JSON.stringify(metadata(songs)), false],
      [catalogCsv(songs), true],
    ] as const) {
      const copy = structuredClone(songs);
      delete copy[3].levelLengths;
      importMeta(copy, raw, csv);
      expect(copy[3].levelLengths).toEqual(instrumental.levelLengths);
    }
  });
  it("actualiza los cortes largos ya guardados y respeta los editados", () => {
    const [standard, edited, lyric, instrumental] = [
      "03",
      "04",
      "12",
      "29",
    ].map((id) => catalog().find((song) => song.id === id)!);
    standard.start = 47;
    edited.start = 92;
    Object.assign(lyric, {
      start: 40.8,
      cut: 56.35,
      reveal: 56.35,
      length: 15.55,
      lyricAnswer: "Rema, rema, que va llegando ya",
    });
    delete lyric.revealLength;
    Object.assign(instrumental, {
      start: 111,
      length: 12,
      levelStarts: [111, 111, 111],
      levelLengths: [6, 9, 12],
    });
    const songs = [standard, edited, lyric, instrumental];
    expect(prepareExistingSongs(songs)).toBe(true);
    expect([standard.start, edited.start]).toEqual([45.4, 92]);
    expect([lyric.cut, lyric.reveal, lyric.revealLength]).toEqual([
      52, 52, 6.95,
    ]);
    expect(instrumental.levelStarts).toEqual(instrumentalClues["29"]!.starts);
    expect(instrumental.levelLengths).toEqual(instrumentalClues["29"]!.lengths);
    expect(prepareExistingSongs(songs)).toBe(false);
    for (const [raw, csv] of [
      [JSON.stringify(metadata(songs)), false],
      [catalogCsv(songs), true],
    ] as const) {
      const copy = structuredClone(songs);
      delete copy[2].revealLength;
      importMeta(copy, raw, csv);
      expect(copy[2].revealLength).toBe(6.95);
    }
  });
  it("adelanta el corte que revelaba el coro de Las cuatro fiestas", () => {
    const original = catalog().find((song) => song.id === "12")!;
    const previous = {
      ...original,
      start: 40.8,
      cut: 55.65,
      reveal: 55.65,
      length: 14.85,
      revealLength: 3.3,
      lyricAnswer: "Rema, rema, que va llegando ya",
    };
    const custom = {
      ...previous,
      lyricAnswer: "Una frase elegida por el conductor",
    };
    expect(prepareExistingSongs([previous, custom])).toBe(true);
    expect(previous).toMatchObject({
      cut: 52,
      reveal: 52,
      length: 12.2,
      revealLength: 6.95,
      lyricAnswer: original.lyricAnswer,
    });
    const prelude = clipRange(previous, 1, false);
    expect(prelude.start + prelude.length).toBe(52);
    expect(clipRange(previous, 1, true)).toEqual({ start: 52, length: 6.95 });
    expect(custom.cut).toBe(55.65);
    expect(prepareExistingSongs([previous, custom])).toBe(false);
  });
  it("actualiza el corte original de Aires de Navidad en partidas guardadas", () => {
    const current = catalog().find((song) => song.id === "39")!;
    const saved = {
      ...current,
      cut: 47.35,
      reveal: 47.35,
      length: 18.85,
      revealLength: 7,
    };
    const custom = { ...saved, cut: 48, reveal: 48, length: 19.5 };
    const local = { ...saved, asset: "respaldo" };
    expect(prepareExistingSongs([saved, custom, local])).toBe(true);
    expect(videoRanges(saved, 1, false)).toEqual([{ start: 28.5, length: 21 }]);
    expect(videoRanges(saved, 1, true)).toEqual([{ start: 49.5, length: 4.85 }]);
    expect(saved).toEqual(current);
    expect(custom.cut).toBe(48);
    expect(local.cut).toBe(47.35);
    expect(prepareExistingSongs([saved, custom, local])).toBe(false);
  });
  it("actualiza las pistas guardadas del catálogo y conserva las editadas", () => {
    const standard = {
      ...catalog().find((song) => song.id === "17")!,
      start: 0.6,
      length: 12,
      levelStarts: [0.6, 0.6, 0.6],
      levelLengths: [6, 9, 12] as const,
    };
    const previous = {
      ...standard,
      start: 3.75,
      length: 8.35,
      levelStarts: [3.75, 24.05, 0.65],
      levelLengths: [4.8, 6.75, 8.35] as const,
    };
    const edited = { ...standard, levelStarts: [0.6, 25, 0.6] };
    const backup = { ...standard, asset: "grabacion-local" };
    const recent = {
      ...standard,
      start: 6.15,
      length: 5.2,
      levelStarts: [6.15, 24.05, 0.65],
      levelLengths: [2.65, 4.65, 5.2] as const,
    };
    const songs = [standard, previous, recent, edited, backup];
    expect(prepareExistingSongs(songs)).toBe(true);
    expect(standard.levelStarts).toEqual(instrumentalClues["17"]!.starts);
    expect(previous.levelStarts).toEqual(standard.levelStarts);
    expect(recent.levelStarts).toEqual(standard.levelStarts);
    expect(edited.levelStarts).toEqual([0.6, 25, 0.6]);
    expect(backup.levelStarts).toEqual([0.6, 0.6, 0.6]);
    expect(prepareExistingSongs(songs)).toBe(false);
  });
  it("incorpora Darío Gómez y La piragua en las plazas anteriores", () => {
    const game = fresh();
    const dario = game.songs.find((song) => song.id === "25")!;
    const piragua = game.songs.find((song) => song.id === "26")!;
    expect(dario).toMatchObject({
      title: "Esta Navidad no es mía",
      artist: "Darío Gómez",
      round: 1,
      active: false,
      extra: true,
      youtubeUrl: "https://www.youtube.com/watch?v=8bcNCsoZV7g",
    });
    expect(piragua).toMatchObject({
      title: "La piragua",
      artist: "Gabriel Romero y Los Black Stars",
      round: 4,
      active: false,
      extra: true,
      youtubeUrl: "https://www.youtube.com/watch?v=jQ9Y1uqTrhw",
    });
    expect(videoRanges(dario, 1, false)).toEqual([{ start: 13.1, length: 42 }]);
    expect(
      game.songs
        .filter((song) => song.artist === "Los 50 de Joselito")
        .map((song) => song.id),
    ).toEqual(["08", "09"]);
  });

  it("reemplaza las fichas guardadas pendientes y conserva el historial y el audio personalizado", () => {
    const game = fresh();
    const original = game.songs.find((song) => song.id === "25")!;
    const originalPiragua = game.songs.find((song) => song.id === "26")!;
    const legacy = {
      ...original,
      title: "El pájaro amarillo",
      artist: "Los 50 de Joselito",
      youtubeUrl: "https://www.youtube.com/watch?v=d2XLJL6UHrg",
      active: true,
    };
    const legacyPiragua = {
      ...originalPiragua,
      title: "Melancolía",
      artist: "Willy García",
      youtubeUrl: "https://www.youtube.com/watch?v=a9k_KHVJCog",
    };
    const played = { ...legacy };
    const local = { ...legacyPiragua, asset: "audio-local" };
    expect(prepareRepertoireReplacements([legacy, legacyPiragua], game)).toBe(
      true,
    );
    expect(legacy).toMatchObject({
      title: original.title,
      active: true,
      start: original.start,
    });
    expect(legacyPiragua).toMatchObject({
      title: originalPiragua.title,
      levelStarts: originalPiragua.levelStarts,
    });
    game.played = ["25"];
    expect(prepareRepertoireReplacements([played, local], game)).toBe(false);
    expect(played.title).toBe("El pájaro amarillo");
    expect(local.title).toBe("Melancolía");
  });

  it("renueva las tres plazas de Esto me suena y respeta el historial de una partida", () => {
    const game = fresh();
    const previous = [
      ["19", "Bella es la Navidad", "Richie Ray y Bobby Cruz", "enHDkfONQl8"],
      ["22", "Grito vagabundo", "Guillermo Buitrago", "Qp8JGclUt9I"],
      ["30", "Parranda de Navidad", "Tania", "g3Fea3-rEFc"],
    ];
    const songs = previous.map(([id, title, artist, video]) => ({
      ...game.songs.find((song) => song.id === id)!,
      title,
      artist,
      extra: id !== "19",
      active: id === "19",
      youtubeUrl: "https://www.youtube.com/watch?v=" + video,
    }));
    const archived = structuredClone(songs[2]);
    game.played = ["30"];
    expect(prepareRepertoireReplacements(songs, game)).toBe(true);
    expect(songs.map(({ title, active }) => [title, active])).toEqual([
      ["Cali Pachanguero", true],
      ["La pollera colorá", false],
      ["Parranda de Navidad", false],
    ]);
    expect(songs[2]).toEqual(archived);
    expect(prepareRepertoireReplacements(songs)).toBe(true);
    expect(songs[2]).toMatchObject({
      title: "Ojitos hechiceros",
      extra: true,
      round: 4,
      active: false,
      levelStarts: instrumentalClues["30"]!.starts,
    });
  });

  it("amplía cada pista de catálogo y conserva las ventanas de letra y de los niveles", () => {
    const songs = catalog();
    for (const song of songs) {
      const levels = song.round === 4 ? [1, 2, 3] : [1];
      for (const level of levels) {
        const short = clipRange(song, level, false);
        const plan = videoRanges(song, level, false);
        const total = plan.reduce((sum, part) => sum + part.length, 0);
        expect(plan[0].start).toBe(short.start);
        if (song.round === 3) expect(plan).toEqual([short]);
        else {
          expect(total).toBeGreaterThanOrEqual(short.length * 3 - 2);
          expect(total).toBeLessThanOrEqual(short.length * 3 + 0.001);
        }
        if (song.round === 4) {
          expect(plan).toEqual([short, short, short]);
        } else {
          expect(plan.every((part) => part.start + part.length <= 59.401)).toBe(
            true,
          );
        }
      }
      expect(videoRanges(song, 1, true)).toEqual([clipRange(song, 1, true)]);
    }
    const game = fresh();
    game.mode = "Completa";
    game.songs.forEach((song) => {
      song.active = true;
    });
    const originalEstimate = issues(game).estimate;
    game.settings.youtubeInStudio = true;
    expect(issues(game).estimate).toBe(originalEstimate + 10);
    const edited = {
      ...songs.find((song) => song.id === "03")!,
      start: 16,
      length: 13,
    };
    expect(videoRanges(edited, 1, false)).toEqual([{ start: 16, length: 13 }]);
  });
});
