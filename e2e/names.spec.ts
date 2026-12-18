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

test("the drawer keeps its batch, type and gender when closed and reopened, not after a reload", async ({
  page,
}) => {
  await page.goto("/");
  const open = () =>
    page.getByRole("button", { name: /^(Noms|Names)$/ }).click();
  const drawer = page.getByRole("dialog", {
    name: /^(Générateur de noms|Name generator)$/,
  });
  await open();
  await drawer.getByRole("combobox", { name: "Type" }).selectOption("dwarf");
  await drawer.getByRole("radio", { name: "F" }).check({ force: true });
  const rows = drawer.getByRole("listitem");
  await expect(rows).toHaveCount(10);
  const before = await rows.allInnerTexts();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await page.getByRole("tab", { name: "Illustrations" }).click();
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await open();
  expect(await rows.allInnerTexts()).toEqual(before);
  await expect(drawer.getByRole("combobox", { name: "Type" })).toHaveValue(
    "dwarf",
  );
  await expect(drawer.getByRole("radio", { name: "F" })).toBeChecked();
  // The shell stores its own preferences; none of them is a name or the batch.
  const stored = await page.evaluate(() =>
    Object.entries(localStorage).flat().join("\n"),
  );
  for (const row of before) expect(stored).not.toContain(row.split("\n")[0]);
  expect(stored).not.toMatch(/name|nom/i);

  await page.reload();
  await open();
  await expect(drawer.getByRole("combobox", { name: "Type" })).toHaveValue(
    "human",
  );
  await expect(
    drawer.getByRole("radio", { name: /^(Tous|All)$/ }),
  ).toBeChecked();
  await expect(rows).toHaveCount(0);
});
