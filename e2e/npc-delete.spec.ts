import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { withTempServer } from "./temp-server";

const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );

test("deletes an NPC in combat, which leaves the fight", async ({ page }) => {
  await withTempServer(page, "npc-delete-", async (dataDir) => {
    await page.goto("/");
    await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
    await page.getByRole("tab", { name: "PNJ" }).click();
    const panel = page.getByRole("tabpanel", { name: "PNJ" });
    const npc = panel.getByRole("button", { name: "City Guard", exact: true });
    await npc.click();
    const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
    await sheet.getByRole("button", { name: "Au combat" }).click();
    const combat = page.getByRole("tabpanel", { name: "Combat" });
    const fighters = combat
      .getByRole("list", { name: "Combattants" })
      .getByRole("article");
    await page.getByRole("tab", { name: /^Combat/ }).click();
    await expect(fighters).toHaveCount(1);

    await page.getByRole("tab", { name: "PNJ" }).click();
    await sheet.getByRole("button", { name: "Modifier" }).click();
    const form = page.getByRole("dialog", { name: "Modifier le PNJ" });
    await form.getByRole("button", { name: "Supprimer", exact: true }).click();
    const prompt = form.getByRole("alertdialog");
    await expect(prompt).toHaveAccessibleName(
      "Supprimer ce PNJ ? 1 combattant en jeu sera retiré. Le scénario y renvoie 3 fois.",
    );
    await prompt
      .getByRole("button", { name: "Supprimer définitivement" })
      .click();

    await expect(form).toBeHidden();
    await expect(page.getByRole("status").last()).toHaveText(
      "PNJ « City Guard » supprimé.",
    );
    await expect(npc).toHaveCount(0);
    await page.getByRole("tab", { name: /^Combat/ }).click();
    await expect(fighters).toHaveCount(0);
    await expect(combat).not.toContainText("City Guard");

    const eldoria = ["worlds", "eldoria"];
    const file = [...eldoria, "npcs", "city-guard.json"];
    expect(await exists(join(dataDir, ...file))).toBe(false);
    expect(await exists(join(dataDir, ".trash", ...file))).toBe(true);
    // The citations stay in the Scenario, and no longer resolve.
    const scenario = join(dataDir, ...eldoria, "scenario.md");
    expect(await readFile(scenario, "utf8")).toContain("[[npcs:city-guard]]");
  });
});
