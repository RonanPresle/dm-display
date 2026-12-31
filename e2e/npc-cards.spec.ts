import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const GUARD_PORTRAIT = "/api/worlds/eldoria/images/pnj/city-guard.png";
const npcPanel = async (page: Page) => {
  await page.getByRole("tab", { name: "PNJ" }).click();
  return page.getByRole("tabpanel", { name: "PNJ" });
};
const npcCard = (panel: Locator, name: string) =>
  panel.locator("article", { hasText: name });

test("filters NPC cards by world and shows the selected sheet in the panel", async ({
  page,
}) => {
  await page.goto("/");
  const worldFilter = page.getByLabel("Monde", { exact: true });
  const panel = await npcPanel(page);
  const guard = npcCard(panel, "City Guard");
  const mage = npcCard(panel, "Frost Mage");

  await expect(panel).toContainText("2 PNJ");
  await expect(guard).toContainText("eldoria");
  await expect(mage).toContainText("frostholm");

  await worldFilter.selectOption("eldoria");
  await expect(guard).toBeVisible();
  await expect(mage).toBeHidden();
  await expect(guard).not.toContainText("eldoria");

  await worldFilter.selectOption("frostholm");
  await expect(mage).toContainText("Str. 16");
  await expect(guard).toBeHidden();

  await worldFilter.selectOption("eldoria");
  const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
  await expect(sheet).toContainText(
    "Sélectionnez un PNJ pour afficher sa fiche.",
  );
  const select = guard.getByRole("button", { name: "City Guard", exact: true });
  await expect(select).toHaveAttribute("aria-pressed", "false");
  await select.click();
  await expect(select).toHaveAttribute("aria-pressed", "true");
  await expect(guard.getByLabel("Caractéristiques")).toHaveCount(0);

  await expect(sheet.getByRole("heading", { level: 3 })).toContainText(
    "City Guard",
  );
  await expect(sheet.getByRole("definition").first()).toHaveText("3");
  await expect(sheet.getByLabel("Caractéristiques")).toContainText("Vigueur");
  for (const [name, text] of [
    ["Compétences", "Corps à corps (armes légères) 2"],
    ["Capacités", "Shield Wall"],
    ["Armes", "Shortsword"],
    ["Notes du MJ", "Watches the eastern gate."],
  ]) {
    await expect(sheet.getByRole("region", { name })).toContainText(text);
  }

  // Filters never clear it; a World change does when the NPC is not in it.
  await page.getByLabel("Rechercher des PNJ").fill("zzz");
  await expect(sheet).toContainText("City Guard");
  await page.getByLabel("Rechercher des PNJ").fill("");
  await page.getByRole("tab", { name: "Combat" }).click();
  await page.getByRole("tab", { name: "PNJ" }).click();
  await expect(sheet).toContainText("City Guard");
  await worldFilter.selectOption("frostholm");
  await expect(sheet).toContainText("Sélectionnez un PNJ");
});

test("searches NPCs by name and abilities", async ({ page }) => {
  await page.goto("/");
  const panel = await npcPanel(page);
  const search = page.getByLabel("Rechercher des PNJ");
  const guard = npcCard(panel, "City Guard");
  const mage = npcCard(panel, "Frost Mage");

  await search.fill("City Guard");
  await expect(panel).toContainText("1 sur 2 PNJ");
  await expect(guard).toBeVisible();
  await expect(mage).toBeHidden();

  await search.fill("Frostbite Aura");
  await expect(panel).toContainText("1 sur 2 PNJ");
  await expect(mage).toBeVisible();
  await expect(guard).toBeHidden();

  await search.fill("Dragon");
  await expect(panel).toContainText("0 sur 2 PNJ");
  await expect(panel).toContainText("Aucun PNJ ne correspond aux filtres.");

  await panel.getByRole("button", { name: "Effacer" }).last().click();
  await expect(search).toHaveValue("");
  await expect(panel).toContainText("2 PNJ");
  await expect(guard).toBeVisible();
  await expect(mage).toBeVisible();
});

test("shows initials and no zoom button for an NPC without a portrait, on card and sheet", async ({
  page,
}) => {
  await page.goto("/");
  const panel = await npcPanel(page);
  const mage = npcCard(panel, "Frost Mage");
  await expect(
    mage.getByRole("img", { name: "Initiales de Frost Mage" }),
  ).toHaveText("FM");
  await expect(mage.locator("[data-zoom]")).toHaveCount(0);
  await mage.click();
  const header = panel.locator("header").filter({ hasText: "Frost Mage" });
  await expect(
    header.getByRole("img", { name: "Initiales de Frost Mage" }),
  ).toHaveText("FM");
  await expect(header.locator("[data-zoom]")).toHaveCount(0);
});

test("falls back to initials when a portrait file fails to load", async ({
  page,
}) => {
  await page.route("**/api/worlds/eldoria/images/**", (r) => r.abort());
  await page.goto("/");
  const panel = await npcPanel(page);
  const guard = npcCard(panel, "City Guard");
  await expect(
    guard.getByRole("img", { name: "Initiales de City Guard" }),
  ).toHaveText("CG");
  await expect(guard.locator("[data-zoom]")).toHaveCount(0);
});

test("opens player-safe portrait modal and closes it", async ({ page }) => {
  await page.goto("/");
  await npcPanel(page);
  const zoom = page.getByRole("button", {
    name: "Agrandir le portrait de City Guard",
  });
  await zoom.click();

  const dialog = page.getByRole("dialog", { name: "Aperçu du portrait" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("backdrop-filter", /blur\(/);
  await expect(dialog.locator("*")).toHaveCount(1);
  await expect(dialog).toHaveText("");
  for (const text of [
    "City Guard",
    "Encaissement",
    "Watches the eastern gate.",
  ]) {
    await expect(dialog).not.toContainText(text);
  }

  const img = dialog.getByRole("img", { name: "Portrait du PNJ" });
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute("src", GUARD_PORTRAIT);
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);

  await img.click();
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(zoom).toBeFocused();

  await zoom.click();
  await expect(dialog).toBeVisible();
  await dialog.click({ position: { x: 8, y: 8 } });
  await expect(dialog).toBeHidden();
});

test("reloads disk edits on Refresh without server restart", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-e2e-", async (tempDir) => {
    await page.goto("/");
    const panel = await npcPanel(page);
    const guard = npcCard(panel, "City Guard");
    await expect(guard).toContainText("Bl. 12");

    const guardPath = join(tempDir, "worlds/eldoria/npcs/city-guard.json");
    const data = JSON.parse(await readFile(guardPath, "utf8")) as object;
    await writeFile(
      guardPath,
      JSON.stringify({ ...data, name: "Veteran Guard", woundThreshold: 18 }),
    );

    await page.getByRole("button", { name: "Actualiser" }).click();

    const veteran = npcCard(panel, "Veteran Guard");
    await expect(veteran).toBeVisible();
    await expect(veteran).toContainText("Bl. 18");
    await expect(guard).toBeHidden();
  });
});

test("search ignores case, accents and Language, and survives Page and World changes", async ({
  page,
}) => {
  await page.goto("/");
  const panel = await npcPanel(page);
  const search = page.getByLabel("Rechercher des PNJ");
  await expect(panel.getByRole("button", { name: "Effacer" })).toHaveCount(0);

  await search.fill("RIVAL");
  await expect(panel).toContainText("sur 2 PNJ");
  await search.fill("city");
  await expect(panel).toContainText("1 sur 2 PNJ");
  await expect(panel.getByRole("button", { name: "Effacer" })).toBeVisible();

  await page.getByRole("tab", { name: "Combat" }).click();
  await page.getByRole("tab", { name: "PNJ" }).click();
  await expect(search).toHaveValue("city");

  await page.getByLabel("Monde", { exact: true }).selectOption("frostholm");
  await expect(search).toHaveValue("city");
  await expect(panel).toContainText("0 sur 1 PNJ");

  await page.reload();
  await npcPanel(page);
  await expect(page.getByLabel("Rechercher des PNJ")).toHaveValue("");
});

test("the type filter narrows the grid, shows Effacer and survives Page and World changes", async ({
  page,
}) => {
  await page.goto("/");
  const panel = await npcPanel(page);
  const nemesis = panel.getByRole("radio", { name: "Némésis", exact: true });
  await expect(panel.getByRole("radio", { name: "Tous" })).toBeChecked();

  await nemesis.check({ force: true });
  await expect(panel).toContainText("1 sur 2 PNJ");
  await expect(npcCard(panel, "Frost Mage")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Effacer" })).toBeVisible();

  await page.getByRole("tab", { name: "Combat" }).click();
  await page.getByRole("tab", { name: "PNJ" }).click();
  await expect(nemesis).toBeChecked();

  await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
  await expect(nemesis).toBeChecked();
  await expect(panel).toContainText("0 sur 1 PNJ");
  await expect(panel).toContainText("Aucun PNJ ne correspond aux filtres.");

  await panel.getByRole("button", { name: "Effacer" }).first().click();
  await expect(panel.getByRole("radio", { name: "Tous" })).toBeChecked();
  await expect(panel).toContainText("1 PNJ");

  await nemesis.check({ force: true });
  await page.reload();
  await npcPanel(page);
  await expect(page.getByRole("radio", { name: "Tous" })).toBeChecked();
});

test("/ focuses the PNJ search, then the Rules drawer search, and is typed in a field", async ({
  page,
}) => {
  await page.goto("/");
  await npcPanel(page);
  const search = page.getByLabel("Rechercher des PNJ");
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await page.keyboard.type("a/b");
  await expect(search).toHaveValue("a/b");

  await search.blur();
  await page.keyboard.press("r");
  const rulesSearch = page
    .getByRole("dialog", { name: "Règles" })
    .getByLabel("Rechercher des règles");
  await expect(rulesSearch).toBeVisible();
  await page.keyboard.press("/");
  await expect(rulesSearch).toBeFocused();
});

test("the PNJ Filter bar matches the canvas in dark at 1440x900", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const panel = await npcPanel(page);
  await page.getByLabel("Rechercher des PNJ").fill("city");
  await expect(panel.getByRole("button", { name: "Effacer" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  // Hovering is when the browser would draw its own clear x.
  await page.getByLabel("Rechercher des PNJ").hover();
  const bar = panel.getByRole("heading", { name: "PNJ" }).locator("..");
  await expect(bar).toHaveScreenshot("npc-filter-bar-dark.png");
});

test("adds N copies from the card or the sheet with one shared quantity", async ({
  page,
}) => {
  await page.goto("/");
  const panel = await npcPanel(page);
  const guard = npcCard(panel, "City Guard");
  const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
  const quantity = { name: "Quantité pour City Guard" };
  await guard.getByRole("button", { name: "City Guard", exact: true }).click();

  const cardQty = guard.getByRole("spinbutton", quantity);
  const sheetQty = sheet.getByRole("spinbutton", quantity);
  await cardQty.fill("21");
  await expect(sheetQty).toHaveValue("21");
  await expect(sheet.getByRole("button", { name: "Au combat" })).toBeDisabled();
  await sheetQty.fill("3");
  await expect(cardQty).toHaveValue("3");

  await sheet.getByRole("button", { name: "Au combat" }).click();
  await expect(sheet.getByRole("status")).toHaveText("Ajouté au combat ×3");
  await expect(guard.getByRole("status")).toHaveText("Ajouté au combat ×3");
  await expect(cardQty).toHaveValue("1");
  await expect(sheetQty).toHaveValue("1");
  await expect(guard.getByRole("status")).toBeHidden({ timeout: 3000 });

  await page.getByRole("tab", { name: "Combat" }).click();
  await expect(page.getByRole("tabpanel", { name: "Combat" })).toContainText(
    "3 en jeu",
  );
});

test("the PNJ Page cards match the canvas in dark at 1440x900", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const panel = await npcPanel(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await npcCard(panel, "City Guard")
    .getByRole("button", { name: "City Guard", exact: true })
    .click();
  await expect(panel).toHaveScreenshot("npc-page-dark.png");
});

test("opens the sheet as a drawer on a narrow viewport and keeps it in the panel on a wide one", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/");
  const panel = await npcPanel(page);
  const sheet = page.getByRole("complementary", { name: "Fiche du PNJ" });
  await expect(sheet).toBeHidden();
  const guard = npcCard(panel, "City Guard");
  await guard.getByRole("button", { name: "City Guard", exact: true }).click();
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("City Guard");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();

  // The selection survives: the wide layout shows the same sheet in the panel.
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("City Guard");
  await expect(
    guard.getByRole("button", { name: "City Guard", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

const CARDS_PER_ROW_AT_1920 = 4;

/** How many cards share the first row of the card grid. */
const cardsInFirstRow = async (grid: Locator) => {
  const tops = await grid
    .locator("> article")
    .evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().top)),
    );
  return tops.filter((top) => top === tops[0]).length;
};

test("fits 4 NPC cards per row at 1920px with the sheet panel open, and fewer when narrower", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-e2e-", async (tempDir) => {
    const dir = join(tempDir, "worlds/eldoria/npcs");
    const base = JSON.parse(
      await readFile(join(dir, "city-guard.json"), "utf8"),
    ) as object;
    for (const n of ["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot"]) {
      await writeFile(
        join(dir, `${n.toLowerCase()}.json`),
        JSON.stringify({ ...base, name: `${n} Guard`, portrait: undefined }),
      );
    }
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/");
    const panel = await npcPanel(page);
    await npcCard(panel, "Alpha Guard")
      .getByRole("button", { name: "Alpha Guard", exact: true })
      .click();
    await expect(
      page.getByRole("complementary", { name: "Fiche du PNJ" }),
    ).toBeVisible();

    const grid = panel.locator("div.grid", { has: page.locator("> article") });
    await expect(
      grid.locator("> article").nth(CARDS_PER_ROW_AT_1920),
    ).toBeVisible();
    // Exactly 4: a fifth card does not fit the row.
    expect(await cardsInFirstRow(grid)).toBe(CARDS_PER_ROW_AT_1920);

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect
      .poll(() => cardsInFirstRow(grid))
      .toBeLessThan(CARDS_PER_ROW_AT_1920);
  });
});
