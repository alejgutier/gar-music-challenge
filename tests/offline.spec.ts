import { test, expect } from "@playwright/test";
import { offlineServer } from "./offlineServer";

test("la cabina abre la versión del servidor y conserva el respaldo sin conexión", async ({
  page,
}) => {
  const server = await offlineServer();
  try {
    await page.goto(server.url);
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === "activated",
    );
    const title = await page.title();
    server.updateIndex((html) =>
      html.replace("</title>", " · Versión nueva</title>"),
    );

    await page.reload();
    await expect(page).toHaveTitle(title + " · Versión nueva");

    await server.stop();
    await page.reload();
    await expect(page).toHaveTitle(title);
    await expect(
      page.getByRole("heading", { name: "Cabina de control." }),
    ).toBeVisible();
  } finally {
    await server.stop();
  }
});
