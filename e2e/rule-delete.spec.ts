import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { withTempServer } from "./temp-server";

async function ids(...path: string[]) {
  const catalog: { entries: { id: string }[] } = JSON.parse(
    await readFile(join(...path), "utf8"),
  );
  return catalog.entries.map((e) => e.id);
}

test("deletes a Custom state a Combatant has, and takes it off", async ({
  page,
}) => {
  await withTempServer(page, "rule-delete-", async (dataDir) => {
    await page.goto("/");
    await page.getByRole("tab", { name: /^Combat/ }).click();
    const combat = page.getByRole("tabpanel", { name: "Combat" });
    const picker = combat.getByRole("form", {
      name: "Ajouter des adversaires",
    });
    await picker
      .getByLabel("PNJ à ajouter")
      .selectOption({ label: "City Guard (eldoria)" });
    await picker.getByRole("button", { name: "Ajouter", exact: true }).click();
    const guard = combat.locator("article").filter({
      has: page.getByRole("heading", { name: "City Guard (1)", exact: true }),
    });
    await guard.getByRole("combobox", { name: "+ État" }).selectOption("prone");
    const condition = guard.getByRole("button", {
      name: "À terre",
      exact: true,
    });
    await expect(condition).toBeVisible();

    await page.getByRole("button", { name: "Règles" }).click();
    const drawer = page.getByRole("dialog", { name: "Règles" });
    await drawer.getByRole("radiogroup").getByText("États").click();
    const edit = drawer.getByRole("button", { name: "Modifier À terre" });
    await edit.click();
    const form = page.getByRole("dialog", { name: "Modifier l’état maison" });
    await form.getByRole("button", { name: "Supprimer", exact: true }).click();
    const prompt = form.getByRole("alertdialog");
    await expect(prompt).toHaveAccessibleName(
      "Supprimer cette règle ? Elle est utilisée 1 fois (PNJ, armes ou combattants).",
    );
    await prompt
      .getByRole("button", { name: "Supprimer définitivement" })
      .click();
    await expect(form).toBeHidden();
    await expect(page.getByRole("status").last()).toHaveText(
      "Règle « À terre » supprimée.",
    );
    await expect(edit).toHaveCount(0);
    await expect(condition).toHaveCount(0);

    const file = ["common", "rules", "states.json"];
    expect(await ids(dataDir, ...file)).not.toContain("prone");
    expect(await ids(dataDir, ".trash", ...file)).toEqual(["prone"]);
  });
});
