import { test, expect, type Page } from "@playwright/test";
import { catalog } from "../src/game/catalog";
import { offlineServer } from "./offlineServer";
import { wavFixture } from "./wavFixture";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) =>
  page
    .getByRole("navigation")
    .getByRole("button", { name, exact: true })
    .click();

async function teams(page: Page) {
  await tab(page, "Equipos");
  await page.getByLabel("Participantes, uno por línea").fill("Sol\nLuna");
  await page.getByLabel("Número de equipos").fill("2");
  await button(page, "Sortear equipos").click();
}

test("modalidad Completa: 36 preguntas, año confirmado, saldo diferido y Palabra cantada", async ({
  page,
  context,
}) => {
  test.setTimeout(180000);
  const server = await offlineServer(`window.YT = { Player: class {
    constructor(el,opt){this.opt=opt;setTimeout(()=>opt.events.onReady({target:this}),5);}
    setVolume(){} pauseVideo(){} playVideo(){} destroy(){}
    loadVideoById(v){this.v=v;this.position=v.startSeconds-1.5;}
    getPlayerState(){return 1;}
    getCurrentTime(){return this.position+=1.5;}
  }};`);
  try {
    await page.clock.install();
    await page.goto(server.url + "/?ensayo=1");
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await teams(page);
    await tab(page, "Sesión");
    await expect(page.getByText(/24 canciones activas/)).toBeVisible();
    await page.getByLabel("Modalidad").selectOption("Extendida");
    await expect(page.getByText(/24 canciones activas/)).toBeVisible();
    await page.getByLabel("Modalidad").selectOption("Completa");
    await expect(page.getByText(/36 canciones activas/)).toBeVisible();
    await page.getByLabel("Permitir video de YouTube en la cabina").check();
    await page.getByLabel("Actualizar puntuaciones").selectOption("round");
    await tab(page, "Estudio");
    const opened = context.waitForEvent("page");
    await button(page, "Pantalla pública").click();
    const screen = await opened;
    screen.on("pageerror", (e) => errors.push(e.message));
    const click = (name: string) => button(page, name).click();
    await click("Comenzar concurso");
    await expect(
      page.getByRole("dialog", { name: "Año pendiente de verificar" }),
    ).toHaveCount(0);
    await click("Abrir primera ronda");
    await page.getByLabel("Duración de la pista").selectOption("auto");

    let total = 0,
      secondTotal = 0,
      questions = 0;
    for (let r = 1; r <= 4; r++) {
      const tracks = catalog().filter((s) => s.round === r);
      if (r === 2) tracks.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
      for (const [i, song] of tracks.entries()) {
        await click(i ? "Siguiente canción" : "Comenzar pregunta");
        await expect(screen.locator(".timer")).toBeVisible();
        await expect(screen.locator(".on-air h1")).not.toHaveText(song.title);
        if (song.id === "08")
          await expect(screen.locator(".on-air")).not.toContainText("2008");
        const first = page.getByRole("group", {
          name: "Los Cañonazos",
          exact: true,
        });
        const second = page.getByRole("group", {
          name: "Los Parranderos",
          exact: true,
        });
        if (r === 4) {
          if (i === 0) {
            await click("Escuchar pista 2 · 2 puntos");
            await click("Los Cañonazos Acertó +2");
            total += 2;
          } else {
            await click("Los Cañonazos Acertó +3");
            total += 3;
          }
          await expect(screen.locator(".on-air h1")).toHaveText(song.title);
          const recap = page.getByRole("region", {
            name: "Puntos de la última pregunta",
          });
          await expect(
            recap
              .locator(".recap-row")
              .filter({ hasText: "Los Parranderos" })
              .locator("dd")
              .nth(0),
          ).toHaveText("0 pts");
          await expect(
            recap
              .locator(".recap-row")
              .filter({ hasText: "Los Cañonazos" })
              .locator("dd")
              .nth(1),
          ).toHaveText(total + " pts");
          if (i === tracks.length - 1) await click("Mostrar clasificación");
          questions++;
          continue;
        }
        if (r === 3) {
          await expect(button(page, "Pausar")).toHaveCount(0);
          await expect(button(page, "Cerrar y revelar")).toHaveCount(0);
          await expect(screen.locator(".on-air")).not.toContainText(
            song.lyricAnswer!,
          );
          if (i === 0) {
            await page.locator("body").press("r");
            await expect(screen.locator(".timer")).toBeVisible();
            await click("Saltar espera y puntuar");
          } else {
            await page.clock.fastForward(16000);
            await click("Revelar y puntuar");
          }
          await expect(screen.locator(".lyric-reveal")).toContainText(
            song.lyricAnswer!,
          );
        } else await click("Cerrar y revelar");
        await expect(screen.locator(".on-air h1")).toHaveText(song.title);
        const delta = 3;
        if (r === 2) {
          const year = first.getByLabel("Año respondido");
          if (song.id === "32") {
            await expect(screen.locator(".time-line strong")).toHaveText(
              String(song.year),
            );
            await expect(screen.locator(".time-line")).toContainText("1972");
            await year.fill(String(song.year! + 1));
            await expect(first).toContainText("Año incorrecto · 0 puntos");
          }
          if (song.id === "08") {
            await expect(screen.locator(".on-air")).toContainText("2008");
            await expect(
              first.getByRole("button", {
                name: "Todo correcto +3",
                exact: true,
              }),
            ).toHaveCount(0);
            await year.fill("2007");
            await expect(first).toContainText("Año incorrecto · 0 puntos");
            await first
              .getByRole("button", {
                name: "Título e intérprete +2",
                exact: true,
              })
              .click();
            await expect(first.locator("dd").first()).toHaveText("+2 pts");
            await expect(year).toHaveValue("2007");
          }
          await year.fill(String(song.year));
          await expect(first).toContainText("Año exacto · +1 punto");
        }
        const verdict =
          r === 1
            ? "Ambos +3"
            : r === 2
              ? "Todo correcto +" + delta
              : "Acertó +" + delta;
        await first.getByRole("button", { name: verdict, exact: true }).click();
        total += delta;
        await expect(first.locator("dd").nth(0)).toHaveText(
          "+" + delta + " pts",
        );
        await expect(first.locator("dd").nth(1)).toHaveText(total + " pts");
        if (r === 1) {
          await expect(first.locator("dd").nth(2)).toHaveText("0 pts");
          await expect(
            screen.locator(".compact").getByTitle("Los Cañonazos").locator("b"),
          ).toHaveText("0 pts");
        }
        secondTotal += r === 1 ? 1 : 0;
        await second
          .getByRole("button", {
            name: r === 1 ? "Intérprete +1" : "Sin acierto · 0",
            exact: true,
          })
          .click();
        const recap = page.getByRole("region", {
          name: "Puntos de la última pregunta",
        });
        const row = recap
          .locator(".recap-row")
          .filter({ hasText: "Los Parranderos" });
        await expect(row.locator("dd").nth(0)).toHaveText(
          (r === 1 ? "+1" : "0") + " pts",
        );
        await expect(row.locator("dd").nth(1)).toHaveText(secondTotal + " pts");
        questions++;
      }
      const table = screen.getByRole("table");
      await expect(
        table
          .getByRole("row")
          .filter({ hasText: "Los Cañonazos" })
          .locator(".score"),
      ).toHaveText(String(total));
      if (r === 1) {
        await tab(page, "Sesión");
        await page.getByLabel("Animaciones").uncheck();
        await expect(
          table
            .getByRole("row")
            .filter({ hasText: "Los Cañonazos" })
            .locator(".score"),
        ).toHaveText(String(total));
        await page.getByLabel("Animaciones").check();
        await expect(
          screen.getByRole("heading", { name: "Clasificación general" }),
        ).toBeVisible();
        await page
          .getByLabel("Actualizar puntuaciones")
          .selectOption("question");
        await tab(page, "Estudio");
      }
      if (r === 4)
        await expect(screen.locator(".strategy")).toContainText(
          "Queda Palabra cantada.",
        );
      if (r < 4) await click("Continuar a la siguiente ronda");
    }
    expect([questions, total, secondTotal]).toEqual([36, 107, 12]);
    await click("Abrir Palabra cantada");
    await click("Mostrar palabra · 20 s");
    await click("Dar paso al canto");
    await click("Los Parranderos Ganó +4");
    for (let turn = 2; turn <= 5; turn++) {
      await click("Mostrar palabra · 20 s");
      await click("Dar paso al canto");
      await click(
        turn === 5
          ? "Los Parranderos Ganó +4"
          : "Sin ganador · siguiente vuelta",
      );
    }
    await click("Presentar podio");
    await expect(screen.locator(".step1")).toContainText("107 puntos");
    await expect(screen.locator(".step2")).toContainText("20 puntos");
    await expect(
      page.getByText("Guardado local", { exact: false }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator(".step1")).toContainText("107 puntos");
    const reset = async () => {
      await page
        .getByRole("banner")
        .getByRole("button", { name: "Reiniciar partida" })
        .click();
      return page.getByRole("dialog", { name: "Reiniciar el ensayo" });
    };
    await expect(await reset()).toBeVisible();
    await click("Cancelar");
    await expect(screen.locator(".step1")).toContainText("107 puntos");
    await reset();
    await click("Reiniciar con la misma preparación");
    await expect(
      page.getByRole("heading", { name: "Preparar el concurso" }),
    ).toBeVisible();
    await expect(screen.locator(".compact")).toHaveCount(0);
    await click("Comenzar concurso");
    await expect(
      screen.locator(".compact").getByTitle("Los Cañonazos").locator("b"),
    ).toHaveText("0 pts");
    await expect(
      page.getByText("Guardado local", { exact: false }),
    ).toBeVisible();
    await page.reload();
    await tab(page, "Sesión");
    await expect(page.getByLabel("Modalidad")).toHaveValue("Completa");
    await expect(
      page.getByLabel("Permitir video de YouTube en la cabina"),
    ).toBeChecked();
    await reset();
    await click("Restablecer todo");
    await expect(
      screen.locator(".compact").getByTitle("Los Cañonazos"),
    ).toHaveCount(0);
    await tab(page, "Sesión");
    await expect(page.getByLabel("Modalidad")).toHaveValue("Clásica");
    await expect(page.getByText(/24 canciones activas/)).toBeVisible();
    await expect(
      page.getByLabel("Permitir video de YouTube en la cabina"),
    ).not.toBeChecked();
    await tab(page, "Repertorio");
    await expect(page.locator(".tracklist button")).toHaveCount(36);
    await page
      .locator(".tracklist button")
      .filter({ hasText: "Ojitos hechiceros" })
      .click();
    await expect(page.getByLabel("Activa en esta partida")).toBeChecked();
    expect(errors).toEqual([]);
  } finally {
    await server.stop();
  }
});

test("YouTube detenido, recuperación automática, archivo de respaldo y control externo durante la misma ronda", async ({
  page,
  context,
}) => {
  const server = await offlineServer(`window.YT = { Player: class {
    constructor(el,opt){this.opt=opt;setTimeout(()=>opt.events.onReady({target:this}),5);}
    setVolume(){} pauseVideo(){} playVideo(){} destroy(){}
    loadVideoById(v){
      const n = Number(localStorage.getItem("attempt")||0)+1;
      localStorage.setItem("attempt",String(n)); this.n=n; this.v=v;
      this.position=v.startSeconds-1.5;
      if(v.videoId!=="X9dPCLioWMo") this.opt.events.onError({data:101});
    }
    getPlayerState(){return 1;}
    getCurrentTime(){if(this.n>1) this.position+=1.5; return Math.max(this.v.startSeconds,this.position);}
  }};`);
  try {
    await page.goto(server.url);
    await teams(page);
    await tab(page, "Repertorio");
    await page
      .locator(".tracklist button")
      .filter({ hasText: "Tormentos" })
      .click();
    await page
      .getByLabel("Asociar respaldo local")
      .setInputFiles(wavFixture(110));
    await expect(
      page.getByText("Respaldo local · senal-de-prueba.wav"),
    ).toBeVisible();
    await expect(page.getByText("Fuente activa: YouTube")).toBeVisible();
    await tab(page, "Estudio");
    const screen = await context.newPage();
    await screen.goto(server.url + "/?pantalla=1");
    const click = (name: string) => button(page, name).click();
    await click("Comenzar concurso");
    await expect(
      page.getByRole("dialog", { name: "Año pendiente de verificar" }),
    ).toHaveCount(0);
    await click("Abrir primera ronda");
    await page.getByLabel("Duración de la pista").selectOption("auto");
    await click("Comenzar pregunta");
    await click("Activar YouTube en la cabina privada");
    const playerFrame = page.locator(
      'iframe[title="Reproductor privado de YouTube"]',
    );
    await expect(playerFrame).toBeVisible();
    const player = (await (await playerFrame.elementHandle())!.contentFrame())!;
    await expect
      .poll(() => player.evaluate(() => localStorage.getItem("attempt")))
      .toBe("1");
    await page.locator("body").press("m");
    await expect(
      screen.getByRole("heading", { name: "Clasificación general" }),
    ).toBeVisible();
    // Hold longer than the watchdog to verify intentional silence is preserved.
    await new Promise((resolve) => setTimeout(resolve, 8500));
    await page.locator("body").press("m");
    await expect(screen.locator(".equalizer")).toBeVisible();
    await expect(screen.locator(".timer")).toHaveCount(0);
    await expect
      .poll(() =>
        player.evaluate(() => Number(localStorage.getItem("attempt"))),
      )
      .toBeGreaterThanOrEqual(2);
    await expect(screen.locator(".timer")).toBeVisible();
    await expect(playerFrame).toBeHidden();
    const score = async () => {
      await click("Cerrar y revelar");
      await page
        .getByRole("group", { name: "Los Cañonazos", exact: true })
        .getByRole("button", { name: "Ambos +3" })
        .click();
      await page
        .getByRole("group", { name: "Los Parranderos", exact: true })
        .getByRole("button", { name: "Sin acierto · 0" })
        .click();
    };
    await score();
    await click("Siguiente canción");
    await expect(
      page.getByText("Reproduciendo el archivo de respaldo."),
    ).toBeVisible();
    await expect(screen.locator(".timer")).toBeVisible({ timeout: 50000 });
    await score();
    await click("Siguiente canción");
    await expect(page.getByRole("alert")).toContainText("YouTube restringió");
    await click("Usar audio externo");
    await expect(screen.locator(".timer")).toHaveCount(0);
    await expect(page.getByRole("status")).toContainText("equipo externo");
    await click("Abrir respuestas");
    await expect(screen.locator(".timer")).toBeVisible();
    await score();
    await expect(
      screen.locator(".compact").getByTitle("Los Cañonazos").locator("b"),
    ).toHaveText("9 pts");
    expect(context.pages()).toHaveLength(2);
  } finally {
    await server.stop();
  }
});
