import { expect, test } from "@playwright/test";
import { adjust, draw, fresh } from "../src/game/engine";
import { offlineServer } from "./offlineServer";
import { wavFixture } from "./wavFixture";

test("corta el instrumental al acertar o saltar la espera y desempata sin YouTube", async ({
  page,
  context,
}) => {
  const server = await offlineServer();
  try {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, (route) =>
      route.abort(),
    );
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.src.startsWith("blob:"))
          Reflect.set(window, "instrumental", this);
        return play.call(this);
      };
    });
    const seed = fresh();
    seed.people = ["Ana", "Beto", "Camila"];
    seed.teams = draw(seed.people, 3);
    seed.settings.sound = false;
    seed.started = seed.roundStart = Date.now();
    seed.phase = "intro";
    seed.round = 4;
    seed.queue = ["16", "17"];
    adjust(seed, seed.teams[1].id, 3, "Resultado de las primeras rondas");
    for (const song of seed.songs.filter(({ id }) => seed.queue.includes(id))) {
      Object.assign(song, {
        asset: "instrumental",
        youtubeUrl: "",
        duration: 20,
        start: 0,
        levelStarts: [0, 0, 0],
      });
    }
    await page.goto(server.url + "/reproductor.html");
    await page.evaluate(
      async ({ seed, bytes }) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open("gar-christmas-2026", 1);
          req.onupgradeneeded = () => {
            req.result.createObjectStore("sessions");
            req.result.createObjectStore("assets");
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(["sessions", "assets"], "readwrite");
          tx.objectStore("sessions").put(seed, "ensayo");
          tx.objectStore("assets").put(
            new Blob([Uint8Array.from(bytes)], { type: "audio/wav" }),
            "instrumental",
          );
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      },
      { seed, bytes: Array.from(wavFixture(20).buffer) },
    );

    await page.goto(server.url + "/?ensayo=1");
    const screen = await context.newPage();
    await screen.goto(server.url + "/?ensayo=1&pantalla=1");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await button("Comenzar pregunta").click();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const player = Reflect.get(window, "instrumental") as
            HTMLAudioElement | undefined;
          return !!player && !player.paused && player.currentTime > 0;
        }),
      )
      .toBe(true);
    await expect(
      screen.getByRole("heading", { name: "Pista 1 de 3" }),
    ).toBeVisible();
    await button("Los Cañonazos Acertó +3").click();
    await expect(
      screen.getByRole("heading", { name: "Daniela" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => (Reflect.get(window, "instrumental") as HTMLAudioElement).paused,
      ),
    ).toBe(true);
    await expect(screen.locator(".timer")).toHaveCount(0);
    await expect(button("Los Parranderos Acertó +3")).toHaveCount(0);
    await button("Siguiente canción").click();
    await button("Saltar espera · Pista 2").click();
    await expect(
      screen.getByRole("heading", { name: "Pista 2 de 3" }),
    ).toBeVisible();
    await button("Saltar espera · Pista 3").click();
    await expect(
      screen.getByRole("heading", { name: "Pista 3 de 3" }),
    ).toBeVisible();
    await button("Saltar espera y revelar sin acierto").click();
    await expect(
      screen.getByRole("heading", { name: "Tabaco y ron" }),
    ).toBeVisible();
    await expect(screen.getByRole("status")).toHaveText("Sin aciertos.");
    await expect
      .poll(() => page.evaluate(() => Reflect.get(window, "instrumental")?.paused))
      .toBe(true);
    await expect(screen.locator(".timer")).toHaveCount(0);
    await button("Mostrar clasificación").click();
    await expect(screen.getByText(/Queda Palabra cantada/)).toBeVisible();
    await button("Abrir Palabra cantada").click();
    await expect(
      screen.getByRole("heading", { name: "Palabra cantada", exact: true }),
    ).toBeVisible();
    await button("Mostrar palabra · 20 s").click();
    await button("Dar paso al canto").click();
    await button("Los Cañonazos Ganó +4").click();
    for (let turn = 2; turn <= 5; turn++) {
      await button("Mostrar palabra · 20 s").click();
      await button("Dar paso al canto").click();
      await button(
        turn === 2
          ? "Los Parranderos Ganó +4"
          : turn === 5
            ? "Sin ganador · cerrar ronda"
            : "Sin ganador · siguiente vuelta",
      ).click();
    }
    await expect(
      screen.getByText(/Hay empate en el primer lugar/),
    ).toBeVisible();

    await page.clock.install();
    await button("Jugar desempate").click();
    await expect(
      screen.getByRole("heading", { name: "Desempate de Palabra cantada" }),
    ).toBeVisible();
    await expect(page.locator(".live-desk input")).toHaveCount(0);
    await button("Mostrar palabra · 20 s").click();
    await expect(
      screen.getByRole("heading", { name: "Sol", exact: true }),
    ).toBeVisible();
    await expect(button("Los Parranderos Ganó")).toHaveCount(0);
    await page.clock.fastForward(21000);
    await expect(screen.getByRole("status")).toHaveText("¡A cantar!");
    await expect(button("Los Corraleros Ganó")).toHaveCount(0);
    await button("Otra palabra").click();
    await button("Mostrar palabra · 20 s").click();
    await expect(
      screen.getByRole("heading", { name: "Vida", exact: true }),
    ).toBeVisible();
    await button("Dar paso al canto").click();
    await button("Los Parranderos Ganó").click();
    await expect(screen.locator(".step1")).toContainText("Los Parranderos");
    await expect(screen.locator(".step1")).toContainText("7 puntos");
    await expect(screen.locator(".step2")).toContainText("Los Cañonazos");
    await expect(screen.locator(".step2")).toContainText("7 puntos");
  } finally {
    await server.stop();
  }
});
