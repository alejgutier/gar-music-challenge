import { test, expect } from "@playwright/test";
import { draw, fresh } from "../src/game/engine";
import { emptyAnswer } from "../src/game/types";
import { offlineServer } from "./offlineServer";
import { wavFixture } from "./wavFixture";

test("saltar el reloj de la letra revela y puntúa sin volver a reproducir el audio", async ({
  page,
  context,
}) => {
  const server = await offlineServer();
  try {
    await page.clock.install();
    await page.addInitScript(() => {
      const media = HTMLMediaElement.prototype;
      const originalPlay = media.play;
      const originalPause = media.pause;
      const time = Object.getOwnPropertyDescriptor(media, "currentTime")!;
      Reflect.set(window, "seeks", []);
      Object.defineProperty(media, "currentTime", {
        ...time,
        set(value: number) {
          Reflect.get(window, "seeks").push(value);
          time.set!.call(this, value);
        },
      });
      Reflect.set(window, "starts", []);
      Reflect.set(window, "stops", []);
      media.play = function () {
        Reflect.get(window, "starts").push({
          src: this.src,
          position: this.currentTime,
          volume: this.volume,
        });
        return originalPlay.call(this);
      };
      media.pause = function () {
        if (this.src && !this.paused)
          Reflect.get(window, "stops").push(this.currentTime);
        return originalPause.call(this);
      };
    });
    await page.goto(server.url + "/?ensayo=1");
    await expect(
      page.getByRole("heading", { name: "Cabina de control." }),
    ).toBeVisible();
    const g = fresh();
    const song = g.songs.find((track) => track.id === "01")!;
    Object.assign(song, {
      asset: "letra-prueba",
      start: 0.25,
      cut: 1.2,
      length: 0.95,
      duration: 3,
      revealLength: 0.7,
    });
    Object.assign(g, {
      round: 3,
      phase: "ready",
      queue: [song.id],
      started: Date.now(),
    });
    g.people = ["Sol", "Luna"];
    g.teams = draw(g.people, 2);
    g.answers = Object.fromEntries(
      g.teams.map((team) => [team.id, emptyAnswer()]),
    );
    await page.evaluate(
      async ({ state, bytes }) => {
        const db = await new Promise<IDBDatabase>((resolve) => {
          const request = indexedDB.open("gar-christmas-2026", 1);
          request.onsuccess = () => resolve(request.result);
        });
        await new Promise<void>((resolve) => {
          const tx = db.transaction(["sessions", "assets"], "readwrite");
          tx.objectStore("sessions").put(state, "ensayo");
          tx.objectStore("assets").put(
            { bytes: Uint8Array.from(bytes).buffer, type: "audio/wav" },
            "letra-prueba",
          );
          tx.oncomplete = () => resolve();
        });
        db.close();
      },
      { state: g, bytes: Array.from(wavFixture(3).buffer) },
    );
    await page.reload();
    const screen = await context.newPage();
    await screen.goto(server.url + "/?ensayo=1&pantalla=1");
    const answer = screen.getByRole("region", { name: "Respuesta correcta" });
    const phrase = "«" + song.lyricAnswer + "»";
    const expectHidden = async () => {
      await expect(answer).toHaveCount(0);
      await expect(screen.getByText(phrase, { exact: true })).toHaveCount(0);
    };
    await expect(
      screen.getByRole("heading", { name: "Pregunta 01" }),
    ).toBeVisible();
    await expectHidden();
    const skipWait = page.getByRole("button", {
      name: "Saltar espera y puntuar",
      exact: true,
    });
    await expect(skipWait).toHaveCount(0);
    await page
      .getByRole("button", { name: "Reproducir fragmento", exact: true })
      .click();
    await expect(screen.getByText(/fragmento al aire/i)).toBeVisible();
    await expectHidden();
    const timer = page.locator(".preview .timer");
    await expect(timer).toBeVisible();
    await expect(
      screen.getByText(/entreguen una hoja por equipo/i),
    ).toBeVisible();
    await expectHidden();
    await page.clock.fastForward(7000);
    await page.getByRole("button", { name: "Repetir preludio" }).click();
    await expect(screen.getByText(/fragmento al aire/i)).toBeVisible();
    await expectHidden();
    await expect(timer).toHaveText(/^(14|15) s$/);
    await page.clock.fastForward(16000);
    await expect(screen.getByText(/respuestas cerradas/i)).toBeVisible();
    await expect(skipWait).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Revelar y puntuar", exact: true }),
    ).toBeVisible();
    await expectHidden();

    await page.locator("body").press("r");
    await expect(screen.getByText(/fragmento al aire/i)).toBeVisible();
    await expectHidden();
    await expect(timer).toHaveText(/^(14|15) s$/);
    const stops = await page.evaluate(() => Reflect.get(window, "stops"));
    expect(stops).toHaveLength(3);
    for (const stop of stops) {
      expect(stop).toBeGreaterThanOrEqual(1.19);
      expect(stop).toBeLessThan(1.3);
    }
    await expectHidden();
    await expect(timer).toBeVisible();
    await skipWait.click();
    await expect(timer).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Acertó +3", exact: true }).first(),
    ).toBeVisible();
    await expect(answer.getByText(phrase, { exact: true })).toBeVisible();
    await expect(
      page.locator(".private-track").getByText(phrase, { exact: true }),
    ).toBeVisible();
    const readStarts = () => page.evaluate(() => Reflect.get(window, "starts"));
    expect(await readStarts()).toHaveLength(3);
    await page.getByRole("button", { name: "Escuchar continuación" }).click();
    await expect(
      page.getByText("La canción continúa desde el corte."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Acertó +3", exact: true }).first(),
    ).toBeVisible();
    await expect.poll(readStarts).toHaveLength(4);
    const starts = await readStarts();
    expect(starts[3].src).toBe(starts[2].src);
    expect(Math.abs(starts[3].position - stops[2])).toBeLessThan(0.1);
    expect(await page.evaluate(() => Reflect.get(window, "seeks"))).toEqual([
      0.25, 0.25, 0.25,
    ]);
    expect(starts[3].volume).toBe(0);
  } finally {
    await server.stop();
  }
});
