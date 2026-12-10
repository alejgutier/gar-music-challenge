import { test, expect } from "@playwright/test";
import { fresh, draw } from "../src/game/engine";
import { emptyAnswer } from "../src/game/types";
import { offlineServer } from "./offlineServer";

test("pista manual, pausa y reloj a demanda con los tres equipos alineados", async ({
  page,
  context,
}) => {
  const server = await offlineServer(`window.YT = { Player: class {
    constructor(el,opt){this.opt=opt;setTimeout(()=>opt.events.onReady({target:this}),10)}
    setVolume(){}
    loadVideoById(v){window.loaded=v;this.position=v.startSeconds;this.held=false;this.first=true;}
    pauseVideo(){this.held=true;window.pausedAt=this.position;}
    playVideo(){this.held=false;window.continuedAt=this.position;}
    getPlayerState(){return this.held ? 2 : this.position >= 95 ? 0 : 1;}
    getCurrentTime(){if(!this.first&&!this.held&&this.getPlayerState()===1)this.position+=1;this.first=false;window.position=this.position;return this.position;}
    destroy(){}
  }};`);
  try {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(server.url);
    await expect(
      page.getByRole("heading", { name: "Cabina de control." }),
    ).toBeVisible();
    const g = fresh();
    g.phase = "ready";
    g.started = Date.now();
    g.roundStart = g.started;
    g.teams = draw(["Sol", "Luna", "Estrella"], 3);
    g.people = ["Sol", "Luna", "Estrella"];
    g.queue = ["03", "04"];
    g.songs.find((song) => song.id === "03")!.youtubeUrl =
      "https://www.youtube.com/watch?v=M7lc1UVf-VE";
    g.answers = Object.fromEntries(g.teams.map((t) => [t.id, emptyAnswer()]));
    g.settings.youtubeInStudio = true;
    await page.evaluate(async (state) => {
      const db = await new Promise<IDBDatabase>((resolve) => {
        const request = indexedDB.open("gar-christmas-2026", 1);
        request.onsuccess = () => resolve(request.result);
      });
      await new Promise<void>((resolve) => {
        const tx = db.transaction("sessions", "readwrite");
        tx.objectStore("sessions").put(state, "oficial");
        tx.oncomplete = () => resolve();
      });
      db.close();
    }, g);
    await page.reload();
    const publicScreen = await context.newPage();
    await publicScreen.goto(server.url + "/?pantalla=1");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const timer = publicScreen.locator(".timer");
    await expect(page.getByLabel("Duración de la pista")).toHaveValue("manual");
    await button("Reproducir fragmento").click();
    const player = page.frameLocator("#gar-private-video iframe");
    await expect(button("Pausar pista")).toBeVisible();
    await expect
      .poll(() =>
        player.locator("body").evaluate(() => Reflect.get(window, "position")),
      )
      .toBeGreaterThan(62);
    await expect(timer).toHaveCount(0);
    await button("Pausar pista").click();
    await expect
      .poll(() =>
        player.locator("body").evaluate(() => Reflect.get(window, "pausedAt")),
      )
      .toBeGreaterThan(62);
    const pausedAt = await player
      .locator("body")
      .evaluate(() => Reflect.get(window, "pausedAt"));
    expect(pausedAt).toBeGreaterThan(62);
    await button("Reanudar pista").click();
    await expect
      .poll(() =>
        player
          .locator("body")
          .evaluate(() => Reflect.get(window, "continuedAt")),
      )
      .toBe(pausedAt);
    await expect(
      page.getByText("Fin de la pista", { exact: true }),
    ).toBeVisible();
    await expect(timer).toHaveCount(0);
    await button("Repetir pista").click();
    await expect(button("Pausar pista")).toBeVisible();
    await button("Pausar pista").click();
    await button("Abrir respuestas").click();
    await expect(timer).toBeVisible();
    await button("Cerrar y revelar").click();
    const teams = page
      .getByRole("region", { name: "Puntuación por equipo" })
      .getByRole("group");
    await expect(teams).toHaveCount(3);
    for (const team of await teams.all()) {
      const choices = team.getByRole("button");
      await expect(choices).toHaveCount(4);
      const boxes = await Promise.all(
        (await choices.all()).map((choice) => choice.boundingBox()),
      );
      expect(new Set(boxes.map((box) => box?.y)).size).toBe(1);
    }
    const cards = page.locator(".compact-team");
    const cardBoxes = await Promise.all(
      (await cards.all()).map((card) => card.boundingBox()),
    );
    expect(cardBoxes).toHaveLength(3);
    expect(new Set(cardBoxes.map((box) => box?.y)).size).toBe(1);
    await page
      .locator(".live-desk")
      .screenshot({ path: test.info().outputPath("resultados.png") });
    const first = teams.first();
    await first.getByRole("button", { name: "Ambos +3", exact: true }).click();
    await expect(
      first.getByRole("button", { name: "Ambos +3", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      publicScreen.locator(".compact").getByTitle("Los Cañonazos").locator("b"),
    ).toHaveText("3 pts");
    await expect(publicScreen.locator("iframe")).toHaveCount(0);
  } finally {
    await server.stop();
  }
});
