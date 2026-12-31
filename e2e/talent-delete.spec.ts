import { appendFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { withTempServer } from "./temp-server";

async function ids(...path: string[]) {
  const catalog: { entries: { id: string }[] } = JSON.parse(
    await readFile(join(...path), "utf8"),
  );
  return catalog.entries.map((e) => e.id);
}

test("deletes a talent an NPC uses, and never reuses its id", async ({
  page,
}) => {
  await withTempServer(page, "talent-delete-", async (dataDir) => {
    // A link in a World that is not selected counts too.
    const scenario = join(dataDir, "worlds", "eldoria", "scenario.md");
    await appendFile(scenario, "\nIl connaît [[talents:iron-stance]].\n");
    await page.goto("/");
    await page.getByRole("tab", { name: "Talents" }).click();
    const panel = page.getByRole("tabpanel", { name: "Talents" });
    const edit = panel.getByRole("button", { name: "Modifier Posture de fer" });
    await edit.click();
    const form = page.getByRole("dialog", {
      name: "Modifier le talent maison",
    });
    const prompt = form.getByRole("alertdialog");
    const remove = form.getByRole("button", { name: "Supprimer", exact: true });

    await remove.click();
    await expect(prompt).toHaveAccessibleName(
      "Supprimer ce talent ? 1 PNJ l’utilise. 1 lien dans les textes ne mènera plus nulle part.",
    );
    // Escape answers the question, not the editor.
    await page.keyboard.press("Escape");
    await expect(prompt).toBeHidden();
    await expect(remove).toBeFocused();

    await remove.click();
    await prompt
      .getByRole("button", { name: "Supprimer définitivement" })
      .click();
    await expect(form).toBeHidden();
    await expect(page.getByRole("status").last()).toHaveText(
      "Talent « Posture de fer » supprimé.",
    );
    await expect(edit).toHaveCount(0);

    const common = [dataDir, "common", "talents.json"];
    const trash = [dataDir, ".trash", "common", "talents.json"];
    expect(await ids(...common)).not.toContain("iron-stance");
    expect(await ids(...trash)).toEqual(["iron-stance"]);

    // The NPC keeps the id, now a warning.
    await page.getByRole("button", { name: /avertissement/i }).click();
    await expect(
      page.getByText("Talent inconnu dans « talents.0.id » : iron-stance"),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    // A name that slugs to the deleted id takes the next one.
    const create = async () => {
      await panel.getByRole("button", { name: "+ Nouveau talent" }).click();
      const blank = page.getByRole("dialog", { name: "Nouveau talent maison" });
      await blank
        .getByRole("textbox", { name: "Nom en français (obligatoire)" })
        .fill("Iron Stance");
      await blank
        .getByRole("textbox", { name: "Description en français" })
        .fill("Tient.");
      await blank.getByRole("button", { name: "Enregistrer" }).click();
      await expect(blank).toBeHidden();
    };
    await create();
    expect(await ids(...common)).toContain("iron-stance-2");
  });
});
