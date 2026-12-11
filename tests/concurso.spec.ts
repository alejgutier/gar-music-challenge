import { wavFixture } from "./wavFixture";
import { test, expect } from "@playwright/test";
import { offlineServer } from "./offlineServer";
import { catalog } from "../src/game/catalog";
import { metadata } from "../src/studio/catalogIO";
test("cinco rondas, dos ventanas, marcador, recuperación y podio", async ({
  page,
  context,
}) => {
  const server = await offlineServer();
  try {
    const exceptions: string[] = [];
    page.on("pageerror", (e) => exceptions.push(e.message));
    await page.clock.install();
    await page.goto(server.url);
    const tab = (n: string) =>
      page
        .getByRole("navigation")
        .getByRole("button", { name: n, exact: true });
    await expect(
      page.getByRole("heading", { name: "Cabina de control." }),
    ).toBeVisible();
    const rundown = page.getByRole("complementary", { name: "Guion de rondas" });
    await expect(rundown.locator(".round-item")).toHaveCount(5);
    for (const round of await rundown.locator(".round-item").all()) {
      await expect(round.locator(".round-instruction")).toBeVisible();
      await expect(round.locator(".round-results")).toContainText("Registro");
    }
    await expect(rundown.getByText(/en una hoja/)).toHaveCount(3);
    await expect(rundown.getByText(/Digan el título en voz alta/)).toBeVisible();
    await expect(
      rundown.getByText(/canten un fragmento de cada una/),
    ).toBeVisible();
    await page.screenshot({ path: "test-results/cabina.png" });
    await tab("Equipos").click();
    await page
      .getByLabel("Participantes, uno por línea")
      .fill("Ana\nBeto\nCamila\nDiana");
    await page.getByLabel("Número de equipos").fill("2");
    await page.getByRole("button", { name: "Sortear equipos" }).click();
    await tab("Repertorio").click();
    const songs = catalog();
    for (const s of songs) {
      s.youtubeUrl = "";
      s.active = ["03", "08", "12", "16"].includes(s.id);
      if (s.id === "08") {
        s.year = 2009;
        s.verified = false;
      }
    }
    await page.getByLabel("Importar metadatos").setInputFiles({
      name: "ensayo.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(metadata(songs))),
    });
    await tab("Estudio").click();
    await page.getByLabel("Usar audio manual").check();
    const popup = context.waitForEvent("page");
    await page.getByRole("button", { name: "Pantalla pública" }).click();
    const screen = await popup;
    await screen.waitForLoadState();
    await expect(
      screen.getByText("Diferentes generaciones.", { exact: false }),
    ).toBeVisible();
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Comenzar concurso");
    await click("Aceptar el año provisional y comenzar");
    await click("Abrir primera ronda");
    for (let round = 1; round <= 4; round++) {
      await click("Comenzar pregunta");
      await expect(
        screen.getByRole("heading", {
          name: round === 4 ? "Pista 1 de 3" : "Pregunta 01",
        }),
      ).toBeVisible();
      const song = songs.find(
        (entry) => entry.active && entry.round === round,
      )!;
      const guide = page.locator(".answer-guide");
      await expect(guide.getByText(song.title, { exact: true })).toBeVisible();
      await expect(guide.getByText(song.artist, { exact: true })).toBeVisible();
      await expect(screen.locator(".on-air")).not.toContainText(song.title);
      if (round === 2) {
        await expect(guide).toContainText("Año exacto 2009");
        await expect(screen.locator(".on-air")).not.toContainText("2009");
        await click("Excluir el año de esta pregunta");
        await expect(guide).toContainText("No puntúa");
      }
      if (round === 3) {
        const phrase = song.lyricAnswer!.trim();
        await expect(guide).toContainText(phrase);
        await expect(screen.locator(".on-air")).not.toContainText(phrase);
      }
      await page.locator("body").press("m");
      await expect(
        screen.getByRole("heading", { name: "Clasificación general" }),
      ).toBeVisible();
      await page.locator("body").press("m");
      await expect(screen.locator(".timer")).toBeVisible();
      const first = page.getByRole("group", {
        name: "Los Cañonazos",
        exact: true,
      });
      const second = page.getByRole("group", {
        name: "Los Parranderos",
        exact: true,
      });
      const total = [0, 3, 5, 8, 10][round];
      if (round === 4) {
        await click("Escuchar pista 2 · 2 puntos");
        await expect(
          screen.getByRole("heading", { name: "Pista 2 de 3" }),
        ).toBeVisible();
        await expect(
          screen.getByText("El título es un nombre de mujer."),
        ).toBeVisible();
        await expect(screen.locator(".on-air")).not.toContainText(
          "Rodolfo Aicardi",
        );
        await click("Los Cañonazos Acertó +2");
        await expect(screen.getByRole("status")).toContainText(
          "Primer acierto · Los Cañonazos",
        );
        await expect(
          screen.getByRole("heading", { name: "Daniela" }),
        ).toBeVisible();
        await expect(
          screen.locator(".compact").getByTitle("Los Cañonazos").locator("b"),
        ).toHaveText(total + " pts");
        await click("Mostrar clasificación");
      } else {
        if (round === 3) {
          await page.clock.fastForward(16000);
          await click("Revelar y puntuar");
        } else await click("Cerrar y revelar");
        await first
          .getByRole("button", {
            name:
              round === 1
                ? "Ambos +3"
                : round === 2
                  ? "Todo correcto +2"
                  : "Acertó +3",
            exact: true,
          })
          .click();
        await expect(
          screen.locator(".compact").getByTitle("Los Cañonazos").locator("b"),
        ).toHaveText(total + " pts");
        await second
          .getByRole("button", {
            name: "Sin acierto · 0",
            exact: true,
          })
          .click();
      }
      await expect(
        screen.getByRole("heading", { name: "Clasificación general" }),
      ).toBeVisible();
      await expect(
        screen
          .locator("tbody tr")
          .filter({ hasText: "Los Cañonazos" })
          .locator(".score"),
      ).toHaveText(String(total));
      if (round === 4) {
        await expect(
          screen.getByText(/5 vueltas de 4 puntos cada una/),
        ).toBeVisible();
        await expect(
          page.getByText("Guardado local", { exact: false }),
        ).toBeVisible();
        await page.reload();
        await expect(
          page.getByRole("button", { name: "Abrir Palabra cantada" }),
        ).toBeVisible();
        await page.locator("body").press("m");
        await expect(
          screen.getByRole("heading", { name: "Clasificación general" }),
        ).toBeVisible();
      }
      if (round < 4) await click("Continuar a la siguiente ronda");
    }
    await click("Abrir Palabra cantada");
    const rule = "Preparen dos canciones distintas de Navidad o fin de año.";
    await expect(
      page.locator(".desk").getByText(rule, { exact: false }),
    ).toBeVisible();
    await expect(screen.getByText(rule, { exact: false })).toBeVisible();
    await expect(screen.getByText(/Vuelta 1 de 5 · \+4 puntos/)).toBeVisible();
    await expect(page.locator(".answer-guide")).toContainText(
      "Valen villancicos",
    );
    await expect(page.locator(".answer-guide")).toContainText("Navidad");
    await expect(
      screen.getByRole("heading", { name: "Navidad", exact: true }),
    ).toHaveCount(0);
    await click("Mostrar palabra · 20 s");
    await expect(
      screen.getByRole("heading", { name: "Navidad", exact: true }),
    ).toBeVisible();
    await click("Dar paso al canto");
    await click("Los Cañonazos Ganó +4");
    await expect(
      screen.locator(".compact").getByTitle("Los Cañonazos").locator("b"),
    ).toHaveText("14 pts");
    for (const [i, word] of ["Amor", "Noche", "Corazón", "Fiesta"].entries()) {
      const turn = i + 2;
      await expect(
        screen.getByText(`Vuelta ${turn} de 5`, { exact: false }),
      ).toBeVisible();
      await expect(
        screen.getByRole("heading", { name: word, exact: true }),
      ).toHaveCount(0);
      await click("Mostrar palabra · 20 s");
      await expect(
        screen.getByRole("heading", { name: word, exact: true }),
      ).toBeVisible();
      await click("Dar paso al canto");
      await click(
        turn === 2
          ? "Los Parranderos Ganó +4"
          : turn === 4
            ? "Los Cañonazos Ganó +4"
            : turn === 5
              ? "Sin ganador · cerrar ronda"
              : "Sin ganador · siguiente vuelta",
      );
    }
    await expect(
      screen.getByText(
        /Ronda 5 · Los Cañonazos \+8 puntos · Los Parranderos \+4 puntos/,
      ),
    ).toBeVisible();
    await click("Presentar podio");
    await expect(
      screen.getByRole("heading", { name: "The Golden Note" }),
    ).toBeVisible();
    await expect(screen.locator(".step1")).toContainText("Los Cañonazos");
    await expect(screen.locator(".step1")).toHaveCSS("opacity", "1");
    await screen.screenshot({
      path: "test-results/podio.png",
      animations: "disabled",
    });
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === "activated",
    );
    await server.stop();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Premiación", exact: true }),
    ).toBeVisible();
    expect(exceptions).toEqual([]);
  } finally {
    await server.stop();
  }
});
test("audio importado, pausa con M y reconexión del proyector", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation");
  await nav.getByRole("button", { name: "Equipos", exact: true }).click();
  await page.getByLabel("Participantes, uno por línea").fill("Luna\nSol");
  await page.getByLabel("Número de equipos").fill("2");
  await page.getByRole("button", { name: "Sortear equipos" }).click();
  await nav.getByRole("button", { name: "Repertorio", exact: true }).click();
  await page
    .locator(".tracklist button")
    .filter({ hasText: "El hijo ausente" })
    .click();
  await page
    .getByLabel("Asociar audio", { exact: true })
    .setInputFiles(wavFixture(3));
  await expect(page.getByText("senal-de-prueba.wav · 3.0 s")).toBeVisible();
  const songs = catalog();
  for (const s of songs) {
    s.active = ["03", "20"].includes(s.id);
    s.youtubeUrl = "";
    s.start = 0;
    s.length = 1.5;
  }
  await page.getByLabel("Importar metadatos").setInputFiles({
    name: "lista.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(metadata(songs))),
  });
  await nav.getByRole("button", { name: "Estudio", exact: true }).click();
  await page.getByLabel("Usar audio manual").check();
  for (const name of ["Comenzar concurso", "Abrir primera ronda"])
    await page.getByRole("button", { name, exact: true }).click();
  await page.getByLabel("Duración de la pista").selectOption("auto");
  await page
    .getByRole("button", { name: "Comenzar pregunta", exact: true })
    .click();
  await page.locator("body").press("m");
  await expect(
    page.getByRole("heading", { name: "Clasificación general" }),
  ).toBeVisible();
  const screen = await context.newPage();
  await screen.goto("/?pantalla=1");
  await expect(
    screen.getByRole("heading", { name: "Clasificación general" }),
  ).toBeVisible();
  await page.locator("body").press("m");
  await expect(screen.locator(".timer")).toBeVisible({ timeout: 6000 });
  await expect(screen.locator(".on-air")).not.toContainText("El hijo ausente");
  const guide = page.locator(".answer-guide");
  await expect(
    guide.getByText("El hijo ausente", { exact: true }),
  ).toBeVisible();
  await expect(guide.getByText("Pastor López", { exact: true })).toBeVisible();
  await guide.locator("summary").click();
  await expect(
    guide.getByText("El hijo ausente", { exact: true }),
  ).toBeHidden();
  await guide.locator("summary").click();
  await expect(
    guide.getByText("El hijo ausente", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".monitor")).not.toContainText("El hijo ausente");
  await page
    .getByRole("button", { name: "Cerrar y revelar", exact: true })
    .click();
  await expect(
    screen.getByRole("heading", { name: "El hijo ausente" }),
  ).toBeVisible();
  const rehearsal = await context.newPage();
  await rehearsal.goto("/?ensayo=1");
  await expect(
    rehearsal.getByText("Preparar el concurso", { exact: true }),
  ).toBeVisible();
  await expect(
    screen.getByRole("heading", { name: "El hijo ausente" }),
  ).toBeVisible();
});
