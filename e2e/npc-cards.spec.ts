import { expect, test } from "@playwright/test";

test("filters NPC cards by world and expands full stat block", async ({
  page,
}) => {
  await page.goto("/");

  const worldFilter = page.getByLabel("World filter");
  const panel = page.getByRole("tabpanel", { name: "NPCs" });
  const guardCard = panel.locator("article", { hasText: "City Guard" });
  const mageCard = panel.locator("article", { hasText: "Frost Mage" });

  await expect(panel).toContainText("2 NPCs");
  await expect(guardCard).toBeVisible();
  await expect(mageCard).toBeVisible();
  await expect(guardCard).toContainText("eldoria");
  await expect(mageCard).toContainText("frostholm");

  await worldFilter.selectOption("eldoria");
  await expect(guardCard).toBeVisible();
  await expect(mageCard).toBeHidden();
  await expect(guardCard).not.toContainText("eldoria");

  await worldFilter.selectOption("frostholm");
  await expect(mageCard).toBeVisible();
  await expect(mageCard).toContainText("Strain 16");
  await expect(guardCard).toBeHidden();

  await worldFilter.selectOption("eldoria");
  const toggle = guardCard.getByRole("button", {
    name: "City Guard",
    exact: true,
  });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  await expect(guardCard.getByRole("definition").first()).toHaveText("3");
  await expect(guardCard.getByLabel("Characteristics")).toContainText("Brawn");
  await expect(guardCard.getByRole("region", { name: "Skills" })).toContainText(
    "Melee (Light) 2",
  );
  await expect(
    guardCard.getByRole("region", { name: "Abilities" }),
  ).toContainText("Shield Wall");
  await expect(
    guardCard.getByRole("region", { name: "Weapons" }),
  ).toContainText("Shortsword");
  await expect(
    guardCard.getByRole("region", { name: "DM Notes" }),
  ).toContainText("Watches the eastern gate.");
});

test("searches NPCs by name and abilities and restores on clear", async ({
  page,
}) => {
  await page.goto("/");

  const panel = page.getByRole("tabpanel", { name: "NPCs" });
  const search = page.getByLabel("Search NPCs");
  const guardCard = panel.locator("article", { hasText: "City Guard" });
  const mageCard = panel.locator("article", { hasText: "Frost Mage" });

  await search.fill("City Guard");
  await expect(panel).toContainText("1 of 2 NPCs");
  await expect(guardCard).toBeVisible();
  await expect(mageCard).toBeHidden();

  await search.fill("Frostbite Aura");
  await expect(panel).toContainText("1 of 2 NPCs");
  await expect(mageCard).toBeVisible();
  await expect(guardCard).toBeHidden();

  await search.fill("Dragon");
  await expect(panel).toContainText("0 of 2 NPCs");
  await expect(panel).toContainText('No NPCs match "Dragon".');

  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toHaveValue("");
  await expect(panel).toContainText("2 NPCs");
  await expect(guardCard).toBeVisible();
  await expect(mageCard).toBeVisible();
});

test("opens player-safe portrait modal and closes via Escape and backdrop", async ({
  page,
}) => {
  await page.goto("/");

  const zoomBtn = page.getByRole("button", {
    name: "Zoom portrait of City Guard",
  });
  await zoomBtn.click();

  const dialog = page.getByRole("dialog", { name: "Portrait preview" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("backdrop-filter", /blur\(/);
  await expect(dialog.locator("*")).toHaveCount(1);
  await expect(dialog).toHaveText("");
  await expect(dialog).not.toContainText("City Guard");
  await expect(dialog).not.toContainText("Soak");
  await expect(dialog).not.toContainText("Watches the eastern gate.");

  const img = dialog.getByRole("img", { name: "NPC portrait" });
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute(
    "src",
    "/api/worlds/eldoria/assets/city-guard.png",
  );
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);

  await img.click();
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(zoomBtn).toBeFocused();

  await zoomBtn.click();
  await expect(dialog).toBeVisible();
  await dialog.click({ position: { x: 8, y: 8 } });
  await expect(dialog).toBeHidden();
});
