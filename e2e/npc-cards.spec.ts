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
