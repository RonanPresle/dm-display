import { expect, test, type Page } from "@playwright/test";

const combatTab = (page: Page) => page.getByRole("tab", { name: /^Combat/ });
const combatPanel = (page: Page) =>
  page.getByRole("tabpanel", { name: "Combat" });
const combatantCard = (page: Page, title: string) =>
  combatPanel(page)
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });

async function addViaPicker(page: Page, optionLabel: string, qty = 1) {
  const form = combatPanel(page).getByRole("form", { name: "Add combatants" });
  await form.getByLabel("Select NPC").selectOption({ label: optionLabel });
  await form.getByLabel("Quantity").fill(String(qty));
  await form.getByRole("button", { name: "Add", exact: true }).click();
}

test("adds combatants from Combat picker and NPC cards", async ({ page }) => {
  await page.goto("/");
  await combatTab(page).click();
  const panel = combatPanel(page);

  await addViaPicker(page, "City Guard (eldoria)", 3);
  await expect(combatTab(page)).toHaveText(/^Combat\s*3$/);
  await expect(panel).toContainText("3 combatants");
  for (const title of ["City Guard #1", "City Guard #2", "City Guard #3"]) {
    await expect(combatantCard(page, title)).toBeVisible();
  }

  await page.getByRole("tab", { name: "NPCs" }).click();
  const mage = page
    .getByRole("tabpanel", { name: "NPCs" })
    .locator("article", { hasText: "Frost Mage" });
  await mage.getByRole("button", { name: "Add to combat" }).click();
  await expect(mage).toContainText("Added 1");
  await expect(combatTab(page)).toHaveText(/^Combat\s*4$/);

  await combatTab(page).click();
  await expect(panel).toContainText("4 combatants");
  await expect(
    panel
      .getByRole("list", { name: "Active combatants" })
      .getByRole("listitem"),
  ).toHaveCount(4);
  await expect(combatantCard(page, "Frost Mage #1")).toBeVisible();
});
