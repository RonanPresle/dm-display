import { expect, test } from "@playwright/test";

test("clicking a generated name copies it and shows Copié for a moment", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Noms" }).click();
  const drawer = page.getByRole("dialog", { name: "Générateur de noms" });
  await drawer.getByRole("button", { name: "Générer" }).click();
  const row = drawer.getByRole("listitem").first();
  const shown = await row.locator("span").first().innerText();
  await row.getByRole("button").click();
  await expect(row).toContainText("Copié");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);
  await expect(row).not.toContainText("Copié");
});
