import { expect, test, type Locator } from "@playwright/test";

const box = async (l: Locator) => {
  const b = await l.boundingBox();
  if (!b) throw new Error("not laid out");
  return b;
};

test("switches the GM screen to English with L and keeps it after a reload", async ({
  page,
}) => {
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "fr");
  await expect(
    page.getByRole("heading", { name: "Écran du MJ" }),
  ).toBeVisible();
  const header = page.getByRole("banner");
  const controls = [
    header.getByRole("group", { name: /Langue|Language/ }),
    header.getByRole("combobox"),
    header.getByRole("button", { name: /Règles|Rules/ }),
    header.getByRole("button", { name: /Traductions|Translations/ }),
    header.getByRole("button", { name: /Actualiser|Refresh/ }),
    header.getByRole("tab", { name: /PNJ|NPCs/ }),
    page.getByRole("button", {
      name: /^(Ouvrir la liste des pistes|Open track list)$/,
    }),
    page.getByRole("button", { name: /^(Lecture|Play)$/ }),
    page.getByRole("button", { name: /^(Recommencer|Restart)$/ }),
  ];
  // Measured once loading and web fonts settle, so only the switch can move.
  await expect(controls[4]).toBeEnabled();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const before = await Promise.all(controls.map(box));

  await page.keyboard.press("l");

  await expect(html).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "GM Screen" })).toBeVisible();
  for (const tab of await page.getByRole("tab").all())
    await expect(tab).toHaveAccessibleName(
      /^(Scenario|Combat|NPCs|Talents|Illustrations)$/,
    );
  await expect(header.getByRole("combobox", { name: "World" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Rules" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Refresh" })).toBeVisible();
  await expect(
    header.getByRole("button", { name: "EN", pressed: true }),
  ).toBeVisible();
  expect(await Promise.all(controls.map(box))).toEqual(before);

  const bar = page.getByRole("region", { name: "Music player" });
  await bar.getByRole("button", { name: "Open track list" }).click();
  await expect(bar.getByPlaceholder("Search a track…")).toBeVisible();
  await bar.getByRole("button", { name: "Close track list" }).click();

  await page.getByRole("tab", { name: /^Combat/ }).click();
  const combat = page.getByRole("tabpanel", { name: "Combat" });
  const picker = combat.getByRole("form", { name: "Add adversaries" });
  await picker.getByLabel("NPC to add").selectOption("City Guard (eldoria)");
  await picker.getByRole("button", { name: "Add", exact: true }).click();
  await expect(combat).toContainText("1 combatant");
  await expect(
    combat.getByRole("button", { name: "Increase Wounds" }),
  ).toBeVisible();
  await expect(
    combat.getByRole("button", { name: "Clear combat" }),
  ).toBeVisible();

  await page.getByRole("tab", { name: "NPCs" }).click();
  const npcs = page.getByRole("tabpanel", { name: "NPCs" });
  await expect(npcs).toContainText("2 NPCs");
  await expect(
    npcs.getByRole("searchbox", { name: "Search NPCs" }),
  ).toBeVisible();
  await expect(
    npcs.getByRole("button", { name: "To combat" }).first(),
  ).toBeVisible();

  await npcs.getByRole("button", { name: "City Guard", exact: true }).click();
  await expect(npcs.getByLabel("Characteristics")).toContainText("Brawn");

  await page.getByRole("tab", { name: "Talents" }).click();
  const talents = page.getByRole("tabpanel", { name: "Talents" });
  await expect(talents).toContainText("4 talents");
  await expect(talents.getByRole("combobox", { name: "Tier" })).toBeVisible();
  await expect(
    talents.locator("article", { hasText: "Iron Stance" }),
  ).toContainText("Passive");

  for (const [name, text] of [
    ["Scenario", "Pick a world to show its scenario."],
    ["Illustrations", "4 illustrations"],
  ]) {
    await page.getByRole("tab", { name }).click();
    await expect(page.getByRole("tabpanel", { name })).toContainText(text);
  }

  await header.getByRole("button", { name: "Rules" }).click();
  const rules = page.getByRole("dialog", { name: "Rules" });
  await expect(
    rules.getByRole("searchbox", { name: "Search rules" }),
  ).toBeVisible();
  await expect(rules.getByRole("radio", { name: "Conditions" })).toBeChecked();
  const ruleCard = (name: string) =>
    rules.locator("article", {
      has: page.getByRole("heading", { name, exact: true }),
    });
  await expect(ruleCard("Staggered")).toContainText("Cannot perform actions");
  await expect(ruleCard("Staggered")).not.toContainText("FR only");
  await rules.getByText("Qualities", { exact: true }).click();
  await expect(ruleCard("Pierce")).toContainText("FR only");
  await expect(ruleCard("Pierce").getByRole("heading")).toHaveAttribute(
    "lang",
    "fr",
  );
  await page.keyboard.press("Escape");
  await expect(rules).toBeHidden();

  await page.reload();
  await expect(page.getByRole("heading", { name: "GM Screen" })).toBeVisible();
  await expect(html).toHaveAttribute("lang", "en");
});
