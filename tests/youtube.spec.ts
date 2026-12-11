import { offlineServer } from "./offlineServer";
import { test, expect } from "@playwright/test";
import { fresh, draw } from "../src/game/engine";
import { emptyAnswer } from "../src/game/types";
test("enlace privado, corte por tiempo, M y saldo recuperado", async ({
  page,
  context,
}) => {
  const server =
    await offlineServer(`if(location.pathname==="/reproductor.html"){
 window.YT={Player:class {
 constructor(el,opt){this.opt=opt;el.textContent="Solo conductor: video de prueba";setTimeout(()=>opt.events.onReady({target:this}),10);}
 setVolume(){}
 loadVideoById(v){
   window.loaded=v;
   this.position=v.startSeconds;
   this.firstRead=true;
   window.held=false;
   if(window.stallAt&&v.startSeconds>=window.stallAt-.5) window.resumedAt=v.startSeconds;
 }
 pauseVideo(){window.held=true;}
 playVideo(){window.held=false;}
 getCurrentTime(){
   if(this.firstRead) this.firstRead=false;
   else if(!window.held && this.getPlayerState()===1) this.position+=.25;
   return this.position;
 }
 getPlayerState(){return window.stallAt && this.position>=window.stallAt && !window.resumedAt ? 3 : window.held ? 2 : 1;}
 destroy(){}
 }};}`);
  try {
    const g = fresh();
    g.phase = "ready";
    g.settings.fragmentMode = "auto";
    g.started = Date.now();
    g.roundStart = g.started;
    g.teams = draw(["Sol", "Luna"], 2);
    g.people = ["Sol", "Luna"];
    g.queue = ["03", "04"];
    g.answers = Object.fromEntries(g.teams.map((t) => [t.id, emptyAnswer()]));
    await page.goto(server.url);
    await expect(
      page.getByRole("heading", { name: "Cabina de control." }),
    ).toBeVisible();
    await page.evaluate(async (state) => {
      const db = await new Promise<IDBDatabase>((r) => {
        const op = indexedDB.open("gar-christmas-2026", 1);
        op.onsuccess = () => r(op.result);
      });
      await new Promise<void>((r) => {
        const t = db.transaction("sessions", "readwrite");
        t.objectStore("sessions").put(state, "oficial");
        t.oncomplete = () => r();
      });
      db.close();
    }, g);
    await page.reload();
    const nav = page.getByRole("navigation");
    await nav.getByRole("button", { name: "Repertorio", exact: true }).click();
    await page
      .locator(".tracklist button")
      .filter({ hasText: "El hijo ausente" })
      .click();
    await page
      .getByLabel("Enlace de YouTube")
      .fill("https://youtu.be/M7lc1UVf-VE?t=14");
    await page
      .getByRole("button", { name: "Usar enlace", exact: true })
      .click();
    await nav.getByRole("button", { name: "Estudio", exact: true }).click();
    const projector = await context.newPage();
    await projector.goto(server.url + "/?pantalla=1");
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Usar audio externo" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Activar YouTube en la cabina privada" })
      .click();
    const player = page.locator(
      'iframe[title="Reproductor privado de YouTube"]',
    );
    await expect(player).toBeVisible();
    const yt = (await (await player.elementHandle())!.contentFrame())!;
    await expect(yt.getByText("Solo conductor: video de prueba")).toBeVisible();
    expect(context.pages()).toHaveLength(2);
    await expect
      .poll(() => yt.evaluate(() => Reflect.get(window, "loaded")))
      .toEqual({
        videoId: "M7lc1UVf-VE",
        startSeconds: 14,
        endSeconds: 28,
      });
    await expect(projector.locator("body")).not.toContainText(
      "El hijo ausente",
    );
    await expect(projector.locator("iframe")).toHaveCount(0);
    await page.locator("body").press("m");
    await expect(
      projector.getByRole("heading", { name: "Clasificación general" }),
    ).toBeVisible();
    await expect
      .poll(() => yt.evaluate(() => Reflect.get(window, "held")))
      .toBe(true);
    await page.locator("body").press("m");
    await yt.evaluate(() => Reflect.set(window, "stallAt", 17));
    await expect(yt.getByText("Recuperando el fragmento…")).toBeVisible();
    await expect
      .poll(() => yt.evaluate(() => Reflect.get(window, "resumedAt")))
      .toBeGreaterThanOrEqual(16.5);
    await expect(projector.locator(".timer")).toHaveCount(0);
    await expect(projector.locator(".timer")).toBeVisible({ timeout: 9000 });
    await expect(player).toBeHidden();
    await page.getByRole("button", { name: "Cerrar y revelar" }).click();
    await page
      .getByRole("group", { name: g.teams[0].name, exact: true })
      .getByRole("button", { name: "Ambos +3" })
      .click();
    await expect(
      projector.locator(".compact").getByTitle(g.teams[0].name).locator("b"),
    ).toHaveText("3 pts");
    await expect(
      page.getByText("Guardado local", { exact: false }),
    ).toBeVisible();
    await page.reload();
    await page
      .getByRole("group", { name: g.teams[0].name, exact: true })
      .getByRole("button", { name: "Título +2" })
      .click();
    await page
      .getByRole("group", { name: g.teams[1].name, exact: true })
      .getByRole("button", { name: "Sin acierto · 0" })
      .click();
    await expect(
      projector.locator(".compact").getByTitle(g.teams[0].name).locator("b"),
    ).toHaveText("2 pts");
    await page.locator("body").press("m");
    await expect(
      projector
        .getByRole("row")
        .filter({ hasText: g.teams[0].name })
        .locator(".score"),
    ).toHaveText("2");
  } finally {
    await server.stop();
  }
});

test("mantiene silencio hasta el corte y conserva el video al cambiar de pista", async ({
  page,
}) => {
  const server = await offlineServer(`window.calls=[];
 window.YT={Player:class {
   constructor(el,opt){setTimeout(()=>opt.events.onReady({target:this}),5);}
   setVolume(volume){window.calls.push({volume,position:this.position});}
   loadVideoById(v){window.calls.push({load:v});this.id=v.videoId;this.cue(v.startSeconds);}
   seekTo(start){window.calls.push({seek:start});this.cue(start);}
   cue(start){this.position=start-.3;this.running=true;}
   pauseVideo(){this.running=false;}
   playVideo(){this.running=true;}
   getVideoData(){return {video_id:this.id};}
   getCurrentTime(){if(this.running)this.position+=.1;return this.position;}
   getPlayerState(){return this.running?1:2;}
   destroy(){}
 }};`);
  try {
    await page.goto(server.url);
    await page.evaluate(async () => {
      const frame = document.createElement("iframe");
      frame.src = "/reproductor.html";
      await new Promise<void>((resolve) => {
        frame.addEventListener("load", () => resolve(), { once: true });
        document.body.append(frame);
      });
    });
    const frame = (await (await page
      .locator("iframe")
      .elementHandle())!.contentFrame())!;
    for (const start of [156.7, 79.3]) {
      await page.evaluate((start) => {
        document.querySelector("iframe")!.contentWindow!.postMessage(
          {
            type: "gar-clip",
            command: "load",
            token: String(start),
            id: "jQ9Y1uqTrhw",
            start,
            length: 4,
            volume: 0.8,
          },
          location.origin,
        );
      }, start);
      await expect
        .poll(() =>
          frame.evaluate((target) => {
            const { volume, position } =
              Reflect.get(window, "calls").at(-1) ?? {};
            return (
              volume === 80 && position >= target && position < target + 0.25
            );
          }, start),
        )
        .toBe(true);
    }
    expect(await frame.evaluate(() => Reflect.get(window, "calls"))).toEqual([
      { volume: 0 },
      {
        load: {
          videoId: "jQ9Y1uqTrhw",
          startSeconds: 156.7,
          endSeconds: 160.7,
        },
      },
      { volume: 80, position: expect.any(Number) },
      { volume: 0, position: expect.any(Number) },
      { seek: 79.3 },
      { volume: 80, position: expect.any(Number) },
    ]);
  } finally {
    await server.stop();
  }
});

test("No olvides la letra recupera una reanudación detenida desde el corte", async ({
  page,
}) => {
  const server = await offlineServer(`window.loads = [];
 window.YT={Player:class {
   constructor(el,opt){setTimeout(()=>opt.events.onReady({target:this}),5);}
   setVolume(){}
   loadVideoById(options){window.loads.push(options);this.position=options.startSeconds;this.running=true;}
   pauseVideo(){this.running=false;}
   playVideo(){}
   getCurrentTime(){if(this.running)this.position+=0.025;return this.position;}
   getPlayerState(){return this.running?1:2;}
   destroy(){}
 }};`);
  try {
    const cut = 11;
    await page.goto(server.url);
    await page.evaluate(async () => {
      Reflect.set(window, "responses", []);
      window.addEventListener("message", ({ data }) => {
        if (data?.type === "gar-player")
          Reflect.get(window, "responses").push(data);
      });
      const frame = document.createElement("iframe");
      frame.src = "/reproductor.html";
      await new Promise<void>((resolve) => {
        frame.addEventListener("load", () => resolve(), { once: true });
        document.body.append(frame);
      });
    });
    const send = (token: string, start: number, resumeToken?: string) =>
      page.evaluate(
        ({ token, start, resumeToken }) =>
          document.querySelector("iframe")!.contentWindow!.postMessage(
            {
              type: "gar-clip",
              command: "load",
              token,
              id: "N-7wMQwpjWE",
              start,
              length: 1,
              volume: 0.8,
              lyric: resumeToken ? "reveal" : "prelude",
              resumeToken,
            },
            location.origin,
          ),
        { token, start, resumeToken },
      );
    const messages = () =>
      page.evaluate(() => Reflect.get(window, "responses"));
    await send("preludio", cut - 1);
    await expect
      .poll(messages)
      .toContainEqual(
        expect.objectContaining({ token: "preludio", status: "parked" }),
      );

    const player = await (await page
      .locator("iframe")
      .elementHandle())!.contentFrame();
    expect(
      await player!.evaluate(() => Reflect.get(window, "loads")),
    ).toHaveLength(1);
    await send("respuesta", cut, "preludio");
    await expect
      .poll(() => player!.evaluate(() => Reflect.get(window, "loads").length), {
        timeout: 2900,
      })
      .toBe(2);
    const [prelude, recovery] = await player!.evaluate(() =>
      Reflect.get(window, "loads"),
    );
    expect(recovery.videoId).toBe(prelude.videoId);
    expect(recovery.startSeconds).toBeCloseTo(cut, 1);
    await expect
      .poll(messages)
      .toContainEqual(
        expect.objectContaining({ token: "respuesta", status: "ended" }),
      );
  } finally {
    await server.stop();
  }
});

test("la música de espera sigue al desplazar la cabina y se detiene al iniciar", async ({
  page,
  context,
}) => {
  const server = await offlineServer(`window.loads = [];
 window.YT={Player:class {
   constructor(el,opt){setTimeout(()=>opt.events.onReady({target:this}),5);}
   setVolume(volume){window.waitingVolume=volume;}
   loadVideoById(options){window.loads.push(options);this.position=options.startSeconds;window.waitingPaused=false;}
   pauseVideo(){window.waitingPaused=true;}
   playVideo(){window.waitingPaused=false;}
   getCurrentTime(){if(!window.waitingPaused)this.position+=1;return this.position;}
   getPlayerState(){return window.waitingPaused?2:1;}
   destroy(){}
 }};`);
  try {
    await page.goto(server.url);
    const tab = (name: string) =>
      page
        .getByRole("navigation")
        .getByRole("button", { name, exact: true })
        .click();
    await tab("Equipos");
    await page.getByLabel("Participantes, uno por línea").fill("Sol\nLuna");
    await page.getByLabel("Número de equipos").fill("2");
    await page.getByRole("button", { name: "Sortear equipos" }).click();
    await tab("Estudio");
    const screen = await context.newPage();
    await screen.goto(server.url + "/?pantalla=1");
    await page.bringToFront();

    const play = page.getByRole("button", {
      name: "Poner «Ojitos hechiceros»",
    });
    const panel = page.locator("#gar-private-video");
    await play.click();
    await expect(panel).toBeVisible();
    const player = (await (await panel
      .locator("iframe")
      .elementHandle())!.contentFrame())!;
    const loads = () => player.evaluate(() => Reflect.get(window, "loads"));
    const paused = () =>
      player.evaluate(() => Reflect.get(window, "waitingPaused"));
    await expect.poll(paused).toBe(false);
    await page.evaluate(() => window.scrollTo(0, 0));
    const initialPanel = (await panel.boundingBox())!;
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(120);
    const scrolledPanel = (await panel.boundingBox())!;
    expect(scrolledPanel).toEqual(initialPanel);
    expect(scrolledPanel.x).toBeGreaterThan(page.viewportSize()!.width / 2);

    await expect
      .poll(async () => (await loads()).length, { timeout: 6500 })
      .toBeGreaterThanOrEqual(2);
    expect((await loads()).slice(0, 2)).toEqual(
      Array(2).fill({
        videoId: "YRsDY-OMvSw",
        startSeconds: 0,
        endSeconds: 58,
      }),
    );
    expect(
      await player.evaluate(() => Reflect.get(window, "waitingVolume")),
    ).toBe(24);
    await expect(screen.locator("iframe, video, audio")).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 820 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const narrowPanel = (await panel.boundingBox())!;
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(120);
    expect(await panel.boundingBox()).toEqual(narrowPanel);
    expect(narrowPanel.x + narrowPanel.width).toBeLessThanOrEqual(390);
    expect(narrowPanel.y + narrowPanel.height).toBeLessThanOrEqual(820);
    await expect.poll(paused).toBe(false);

    await panel.getByRole("button", { name: "Detener", exact: true }).click();
    await expect.poll(paused).toBe(true);
    await expect(panel).toBeHidden();
    await play.click();
    await expect.poll(paused).toBe(false);
    await panel.getByRole("button", { name: "Entrar al concurso" }).click();
    await expect.poll(paused).toBe(true);
    await expect(panel).toBeHidden();
    await expect(
      screen.getByRole("heading", { name: "¡Así suenan los equipos!" }),
    ).toBeVisible();
    await expect(play).toHaveCount(0);
    expect(context.pages()).toHaveLength(2);
  } finally {
    await server.stop();
  }
});
