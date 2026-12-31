import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const openPage = async (page: Page, world: string | null = "eldoria") => {
  await page.goto("/");
  if (world)
    await page.getByLabel("Monde", { exact: true }).selectOption(world);
  return page.getByRole("tabpanel", { name: "Scénario" });
};
const toc = (page: Page) => page.getByRole("navigation", { name: "Sommaire" });
const refs = (page: Page) => page.getByRole("region", { name: "Références" });
const refresh = (page: Page) =>
  page.getByRole("button", { name: "Actualiser", exact: true }).click();

test("renders the Scenario of the selected World", async ({ page }) => {
  const panel = await openPage(page);
  await expect(
    panel.getByRole("heading", { level: 1, name: "Siege of Eldoria" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("heading", { level: 2, name: "The market" }),
  ).toBeVisible();
  await expect(panel.getByText("bold claim")).toBeVisible();
});

test("shows the pick-a-World and no-scenario empty states, and switches World", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-scen-e2e-", async (dir) => {
    await writeFile(
      join(dir, "worlds/frostholm/scenario.md"),
      "# Frostholm\n\n## Ice\n\nCold.\n",
    );
    const panel = await openPage(page, null);
    await expect(
      panel.getByText("Choisissez un monde pour afficher son scénario."),
    ).toBeVisible();
    await expect(toc(page).getByRole("button")).toHaveCount(0);

    await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
    await expect(
      panel.getByRole("heading", { name: "Siege of Eldoria" }),
    ).toBeVisible();
    await page.getByLabel("Monde", { exact: true }).selectOption("frostholm");
    await expect(
      panel.getByRole("heading", { level: 1, name: "Frostholm" }),
    ).toBeVisible();
    await expect(panel).not.toContainText("Siege of Eldoria");
    await expect(toc(page).getByRole("button", { name: "Ice" })).toBeVisible();

    await rm(join(dir, "worlds/frostholm/scenario.md"));
    await refresh(page);
    await expect(
      panel.getByText("Aucun scenario.md dans ce monde."),
    ).toBeVisible();
  });
});

test("Actualiser refetches the Scenario", async ({ page }) => {
  await withTempServer(page, "dm-display-scen-e2e-", async (dir) => {
    const panel = await openPage(page);
    const file = join(dir, "worlds/eldoria/scenario.md");
    const raw = await readFile(file, "utf8");
    await writeFile(file, raw.replace("The market", "The bazaar"));
    const refetch = page.waitForRequest("**/api/worlds/eldoria/scenario");
    await refresh(page);
    await refetch;
    await expect(
      panel.getByRole("heading", { level: 2, name: "The bazaar" }),
    ).toBeVisible();
  });
});

test("the table of contents lists h2 and h3, scrolls and follows the section", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 500 });
  const panel = await openPage(page);
  // The headings, under the button that opens the editor.
  const entries = toc(page)
    .getByRole("button")
    .filter({ hasNotText: "Modifier le scénario" });
  await expect(entries).toHaveText([
    "The eastern gate",
    "The breach",
    "The market",
    "The merchants",
    "The thieves",
    "Epilogue",
  ]);
  await toc(page).getByRole("button", { name: "The thieves" }).click();
  await expect(
    toc(page).getByRole("button", { name: "The thieves" }),
  ).toHaveAttribute("aria-current", "location");
  await expect(
    panel.getByRole("heading", { name: "The thieves" }),
  ).toBeInViewport();
  await toc(page).getByRole("button", { name: "The eastern gate" }).click();
  await expect(
    toc(page).getByRole("button", { name: "The eastern gate" }),
  ).toHaveAttribute("aria-current", "location");
});

test("the References column lists the cited PNJ and Illustrations in order of mention", async ({
  page,
}) => {
  const panel = await openPage(page);
  const column = refs(page);
  await expect(column.getByRole("heading", { name: "PNJ" })).toBeVisible();
  await expect(column.locator("[data-npc-entry]")).toHaveCount(1);
  await expect(column.locator("[data-illustration-entry]")).toHaveText([
    /Carte du royaume/,
    /Garde de la ville/,
  ]);
  // A tag only for another World: the Common map has none.
  await expect(
    column.locator("[data-illustration-entry]").first(),
  ).not.toContainText("Commun");
  await expect(
    panel.getByRole("button", { name: "the captain" }).first(),
  ).toBeVisible();
});

test("the Scenario and its References scroll apart", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 400 });
  const panel = await openPage(page);
  const title = panel.getByRole("heading", { name: "Siege of Eldoria" });
  const entry = refs(page).locator("[data-illustration-entry]").last();
  await expect(title).toBeInViewport();
  await entry.scrollIntoViewIfNeeded();
  await expect(entry).toBeInViewport();
  await expect(title).toBeInViewport();
  await panel.getByRole("button", { name: "the captain" }).last().click();
  await expect(refs(page).locator("[data-npc-entry]")).toBeInViewport();
  await expect(
    panel.getByRole("button", { name: "the captain" }).last(),
  ).toBeInViewport();
});

test("a body reference expands its NPC entry, which adds to Combat", async ({
  page,
}) => {
  const panel = await openPage(page);
  const entry = refs(page).locator("[data-npc-entry]");
  const toggle = entry.getByRole("button", { expanded: false });
  await expect(toggle).toBeVisible();
  await panel.getByRole("button", { name: "the captain" }).first().click();
  await expect(entry.getByRole("button", { expanded: true })).toBeVisible();
  await expect(entry).toContainText("Shortsword");
  await entry.getByRole("spinbutton").fill("2");
  await entry.getByRole("button", { name: "Au combat" }).click();
  await page.getByRole("tab", { name: "Combat" }).click();
  await expect(
    page.getByRole("tabpanel", { name: "Combat" }).getByRole("article"),
  ).toHaveCount(2);
});

test("the mention button scrolls the body to the first mention", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 500 });
  const panel = await openPage(page);
  await toc(page).getByRole("button", { name: "Epilogue" }).click();
  await refs(page)
    .locator("[data-illustration-entry]")
    .first()
    .getByRole("button", { name: /Aller à la mention/ })
    .click();
  await expect(
    panel.locator("[data-illustration-mention]").first(),
  ).toBeInViewport();
});

test("an Illustration reference opens the zoom from the column", async ({
  page,
}) => {
  await openPage(page);
  await refs(page)
    .getByRole("button", { name: "Agrandir Carte du royaume" })
    .click();
  const zoom = page.getByRole("dialog", { name: "Vue agrandie" });
  await expect(zoom).toHaveText("Carte du royaume");
  await page.keyboard.press("Escape");
  await expect(zoom).toBeHidden();
});

test("the References toggle hides the column and is remembered", async ({
  page,
}) => {
  await openPage(page);
  const toggle = page.getByRole("button", { name: "Références", exact: true });
  await expect(refs(page)).toBeVisible();
  await toggle.click();
  await expect(refs(page)).toBeHidden();
  await page.reload();
  await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
  await expect(refs(page)).toBeHidden();
  await toggle.click();
  await expect(refs(page)).toBeVisible();
});

test("below 1200px the column starts hidden and opens as a drawer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await openPage(page);
  await expect(refs(page)).toBeHidden();
  await page.getByRole("button", { name: "Références", exact: true }).click();
  await expect(refs(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(refs(page)).toBeHidden();
});

test("unresolved references render as plain text and show in the warnings drawer", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-scen-e2e-", async (dir) => {
    await writeFile(
      join(dir, "worlds/eldoria/scenario.md"),
      [
        "# Unresolved",
        "",
        "Meet [[npcs:ghost|a ghost]] and [[npcs:frost-mage]].",
        "See [[illustrations:market-square|the square]], [[illustrations:lost-handout]] and [[illustrations:nowhere|a void]].",
        "",
      ].join("\n"),
    );
    const panel = await openPage(page);
    await expect(panel).toContainText("Meet a ghost and frost-mage.");
    await expect(panel).toContainText("the square");
    await expect(panel).toContainText("a void");
    await expect(panel.getByRole("button", { name: "a ghost" })).toHaveCount(0);
    await expect(panel.locator("[data-illustration-mention]")).toHaveCount(0);
    await expect(refs(page)).toHaveCount(0);

    await page.getByRole("button", { name: /^Avertissements/ }).click();
    const warnings = page.getByRole("dialog", { name: "Avertissements" });
    const file = warnings.getByRole("region", {
      name: "worlds/eldoria/scenario.md",
    });
    await expect(file.getByRole("listitem")).toHaveCount(5);
    await expect(file).toContainText("PNJ inconnu dans le monde : npcs:ghost");
    await expect(file).toContainText(
      "PNJ inconnu dans le monde : npcs:frost-mage",
    );
    await expect(file).toContainText("illustrations:lost-handout");
  });
});

for (const theme of ["dark", "light"] as const) {
  test(`the Scenario Page matches the canvas in ${theme} at 1440x900`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const panel = await openPage(page);
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
    }, theme);
    await expect(
      refs(page).locator("[data-illustration-entry] img").first(),
    ).toBeVisible();
    await expect(
      panel.getByRole("heading", { name: "Siege of Eldoria" }),
    ).toBeVisible();
    await expect(page).toHaveScreenshot(`scenario-page-${theme}.png`, {
      maxDiffPixels: 400,
    });
    await panel.getByRole("button", { name: "the captain" }).first().click();
    const entry = refs(page).locator("[data-npc-entry]");
    await expect(entry.getByRole("button", { expanded: true })).toBeVisible();
    // The 2 s highlight would tint the card mid-capture.
    await expect(entry).not.toHaveClass(/bg-accent-100/, { timeout: 5000 });
    await expect(page).toHaveScreenshot(
      `scenario-references-open-${theme}.png`,
      {
        maxDiffPixels: 400,
      },
    );
  });
}
