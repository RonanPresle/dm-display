import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { withTempServer } from "./temp-server";

async function entries(dataDir: string) {
  const path = join(dataDir, "common", "talents.json");
  const catalog: { entries: { id: string }[] } = JSON.parse(
    await readFile(path, "utf8"),
  );
  return catalog.entries;
}

test("creates a talent and duplicates an Official one", async ({ page }) => {
  await withTempServer(page, "talent-create-", async (dataDir) => {
    const before = await entries(dataDir);
    await page.goto("/");
    await page.getByRole("tab", { name: "Talents" }).click();
    const panel = page.getByRole("tabpanel", { name: "Talents" });
    const form = page.getByRole("dialog", { name: "Nouveau talent maison" });
    const nameFr = form.getByRole("textbox", {
      name: "Nom en français (obligatoire)",
    });
    const save = form.getByRole("button", { name: "Enregistrer" });
    const card = (name: string) =>
      panel.locator("article", {
        has: page.getByRole("heading", { name, exact: true }),
      });

    await panel.getByRole("button", { name: "+ Nouveau talent" }).click();
    await nameFr.fill("Flair d’Élan");
    await form
      .getByRole("textbox", { name: "Description en français" })
      .fill("Voit loin.");
    await save.click();
    await expect(form).toBeHidden();
    await expect(card("Flair d’Élan")).toContainText("Maison");

    await panel
      .getByRole("button", {
        name: "Dupliquer Culture à la carte en talent maison",
      })
      .click();
    await expect(nameFr).toHaveValue("Culture à la carte (maison)");
    await save.click();
    await expect(form).toBeHidden();
    await expect(card("Culture à la carte (maison)")).toContainText("Maison");
    await expect(card("Culture à la carte")).not.toContainText("Maison");

    const after = await entries(dataDir);
    // The Official talent is not in the catalog, and nothing else moved.
    expect(after.slice(0, before.length)).toEqual(before);
    expect(after.slice(before.length)).toMatchObject([
      {
        id: "flair-d-elan",
        name: "Flair d’Élan",
        description: "Voit loin.",
      },
      {
        id: "culture-a-la-carte-maison",
        name: { fr: "Culture à la carte (maison)" },
      },
    ]);
    expect(after.at(-1)).not.toHaveProperty("source");
  });
});
