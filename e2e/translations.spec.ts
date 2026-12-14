import { expect, test } from "@playwright/test";

test("lists the missing Translations of talents, Skills and NPCs, survives a Language change and closes with Escape", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Traductions" }).click();
  const drawer = page.getByRole("dialog", { name: "Traductions" });
  const item = drawer.getByRole("region", { name: "Égide de garde" });
  await expect(item).toContainText("common/talents/custom/homebrew.json");
  await expect(item).toContainText("shield-ward.description");
  const skill = drawer.getByRole("region", { name: "Discrétion" });
  await expect(skill).toContainText("Compétences");
  await expect(skill).toContainText("common/skills.json");
  await expect(skill).toContainText("stealth.name");
  const npc = drawer.getByRole("region", { name: "Frost Mage" });
  await expect(npc).toContainText("PNJ");
  await expect(npc).toContainText("worlds/frostholm/npcs/frost-mage.json");
  await expect(npc).toContainText("abilities.0.name");
  const header = await page.getByRole("banner").boundingBox();
  const box = await drawer.boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(header!.y + header!.height);

  await page.keyboard.press("l");
  await expect(
    page.getByRole("dialog", { name: "Translations" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Translations", expanded: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Translations" })).toBeHidden();
});
