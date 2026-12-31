import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const openPage = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Illustrations" }).click();
  return page.getByRole("tabpanel", { name: "Illustrations" });
};
const titles = (panel: Awaited<ReturnType<typeof openPage>>) =>
  panel.getByRole("figure").getByRole("heading").allTextContents();
const refresh = (page: Page) =>
  page.getByRole("button", { name: "Actualiser", exact: true }).click();

test("lists every Illustration under all Worlds with its scope tag", async ({
  page,
}) => {
  const panel = await openPage(page);
  await expect(panel).toContainText("4 illustrations");
  await expect
    .poll(() => titles(panel))
    .toEqual([
      "Place du marché",
      "Garde de la ville",
      "Carte du royaume",
      "Place du marché (commune)",
    ]);
  const figures = panel.getByRole("figure");
  await expect(figures.nth(0)).toContainText("eldoria");
  await expect(figures.nth(2)).toContainText("Commun");
  await expect(panel).not.toContainText(/\.png|images\//);
});

test("scopes to a World then Common, and shows no tag", async ({ page }) => {
  const panel = await openPage(page);
  await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
  await expect
    .poll(() => titles(panel))
    .toEqual([
      "Place du marché",
      "Garde de la ville",
      "Carte du royaume",
      "Place du marché (commune)",
    ]);
  await expect(panel.getByRole("figure").nth(0)).not.toContainText("eldoria");
  await expect(panel.getByRole("figure").nth(2)).not.toContainText("Commun");
  await page.getByLabel("Monde", { exact: true }).selectOption("frostholm");
  await expect(panel).toContainText("2 illustrations");
  await expect
    .poll(() => titles(panel))
    .toEqual(["Carte du royaume", "Place du marché (commune)"]);
  await expect(panel).toContainText("2 illustrations");
});

test("filters by category and says when a category is empty", async ({
  page,
}) => {
  const panel = await openPage(page);
  const radio = (name: string) => panel.getByRole("radio", { name });
  await radio("PNJ").check({ force: true });
  await expect(panel).toContainText("1 illustration");
  await expect.poll(() => titles(panel)).toEqual(["Garde de la ville"]);
  await radio("Lieux").check({ force: true });
  await expect(panel).toContainText("2 illustrations");
  await radio("Univers").check({ force: true });
  await expect(panel).toContainText(
    "Aucune illustration dans cette catégorie.",
  );
  await panel
    .getByRole("button", { name: "Effacer", exact: true })
    .first()
    .click();
  await expect(panel).toContainText("4 illustrations");
});

test("says so when a World has no Illustration", async ({ page }) => {
  await withTempServer(page, "dm-display-illus-e2e-", async (dir) => {
    await rm(join(dir, "common/illustrations.json"));
    const panel = await openPage(page);
    await page.getByLabel("Monde", { exact: true }).selectOption("frostholm");
    await expect(panel).toContainText("Aucune illustration dans ce monde.");
    await expect(panel).toContainText("0 illustration");
  });
});

test("shows a placeholder without a second title for a broken file, in the grid and the zoom", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-illus-e2e-", async (dir) => {
    await writeFile(join(dir, "common/images/maps/overview.png"), "not a png");
    const panel = await openPage(page);
    const broken = panel.getByTestId("illustration-broken");
    await expect(broken).toHaveCount(2);
    await expect(broken.first()).toHaveText("");
    await panel
      .getByRole("figure")
      .nth(2)
      .getByRole("button", { name: "Montrer en grand" })
      .click();
    const zoom = page.getByRole("dialog", { name: "Vue agrandie" });
    await expect(zoom.getByTestId("illustration-broken")).toHaveText("");
    await expect(zoom.getByText("Carte du royaume")).toHaveCount(1);
  });
});

test("zooms an Illustration with its title only, closed by Escape or a click outside", async ({
  page,
}) => {
  const panel = await openPage(page);
  await panel
    .getByRole("figure")
    .nth(1)
    .getByRole("button", { name: "Montrer en grand" })
    .click();
  const zoom = page.getByRole("dialog", { name: "Vue agrandie" });
  await expect(
    zoom.getByRole("img", { name: "Garde de la ville" }),
  ).toBeVisible();
  await expect(zoom).toHaveText("Garde de la ville");
  await expect(zoom.getByRole("button")).toHaveCount(0);
  await expect(zoom).not.toContainText("1 / ");
  await page.keyboard.press("Escape");
  await expect(zoom).toBeHidden();

  await panel
    .getByRole("figure")
    .nth(1)
    .getByRole("button", { name: "Montrer en grand" })
    .click();
  await page.mouse.click(5, 5);
  await expect(zoom).toBeHidden();
});

test("Actualiser refetches /api/illustrations", async ({ page }) => {
  await withTempServer(page, "dm-display-illus-e2e-", async (dir) => {
    const panel = await openPage(page);
    await expect(panel).toContainText("4 illustrations");
    const file = join(dir, "common/illustrations.json");
    const raw = await readFile(file, "utf8");
    await writeFile(file, raw.replace("Carte du royaume", "Carte révisée"));
    const refetch = page.waitForRequest("**/api/illustrations");
    await refresh(page);
    await refetch;
    await expect(
      panel.getByRole("heading", { name: "Carte révisée" }),
    ).toBeVisible();
    await expect(panel).not.toContainText("Carte du royaume");
  });
});

for (const theme of ["dark", "light"] as const) {
  test(`the Illustrations Page matches the canvas in ${theme} at 1440x900`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const panel = await openPage(page);
    // The theme toggle is off (dark forced); the light palette is :root.
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
    }, theme);
    await expect(panel).toContainText("4 illustrations");
    // Under CPU load Chromium rasterizes the NavBar world select's text
    // slightly differently (~228 px, see full-fight.spec.ts).
    await expect(page).toHaveScreenshot(`illustrations-page-${theme}.png`, {
      maxDiffPixels: 400,
    });
    await panel
      .getByRole("figure")
      .nth(2)
      .getByRole("button", { name: "Montrer en grand" })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Vue agrandie" }),
    ).toBeVisible();
    await expect(page).toHaveScreenshot(`illustrations-zoom-${theme}.png`);
  });
}
