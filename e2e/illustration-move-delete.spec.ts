import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );

async function ids(...path: string[]) {
  const catalog: { entries: { id: string }[] } = JSON.parse(
    await readFile(join(...path), "utf8"),
  );
  return catalog.entries.map((e) => e.id);
}

async function edit(page: Page, title: string) {
  await page.goto("/");
  await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
  await page.getByRole("tab", { name: "Illustrations" }).click();
  const panel = page.getByRole("tabpanel", { name: "Illustrations" });
  await panel.getByRole("button", { name: `Modifier ${title}` }).click();
  const form = page.getByRole("dialog", { name: "Modifier l’illustration" });
  return { panel, form };
}

test("moves a World Illustration to Common, keeping both files", async ({
  page,
}) => {
  await withTempServer(page, "illustration-move-", async (dataDir) => {
    const { panel, form } = await edit(page, "Garde de la ville");
    await form
      .getByRole("combobox", { name: "Monde" })
      .selectOption({ label: "Commun (tous les mondes)" });
    await expect(form).toContainText(
      "L’illustration ira dans Commun (tous les mondes).",
    );
    await form.getByRole("button", { name: "Enregistrer" }).click();
    await expect(form).toBeHidden();
    await expect(
      panel.getByRole("figure").filter({ hasText: "Garde de la ville" }),
    ).toBeVisible();

    const eldoria = join(dataDir, "worlds", "eldoria");
    const old = join(eldoria, "images", "pnj", "city-guard.png");
    const copy = join(
      dataDir,
      "common",
      "images",
      "illustrations",
      "city-guard.png",
    );
    expect(await exists(old)).toBe(true);
    expect(await readFile(copy)).toEqual(await readFile(old));
    const moved = "city-guard-portrait";
    expect(await ids(eldoria, "illustrations.json")).not.toContain(moved);
    expect(await ids(dataDir, "common", "illustrations.json")).toContain(moved);
  });
});

test("deletes an Illustration the Scenario cites", async ({ page }) => {
  await withTempServer(page, "illustration-delete-", async (dataDir) => {
    const { panel, form } = await edit(page, "Garde de la ville");
    await form.getByRole("button", { name: "Supprimer", exact: true }).click();
    const prompt = form.getByRole("alertdialog");
    await expect(prompt).toHaveAccessibleName(
      "Supprimer cette illustration ? Les scénarios y renvoient 1 fois.",
    );
    await prompt
      .getByRole("button", { name: "Supprimer définitivement" })
      .click();
    await expect(form).toBeHidden();
    await expect(page.getByRole("status").last()).toHaveText(
      "Illustration « Garde de la ville » supprimée.",
    );
    await expect(
      panel.getByRole("figure").filter({ hasText: "Garde de la ville" }),
    ).toHaveCount(0);

    const file = ["worlds", "eldoria", "illustrations.json"];
    const id = "city-guard-portrait";
    expect(await ids(dataDir, ...file)).not.toContain(id);
    expect(await ids(dataDir, ".trash", ...file)).toEqual([id]);
    const image = ["worlds", "eldoria", "images", "pnj", "city-guard.png"];
    expect(await exists(join(dataDir, ...image))).toBe(true);
    // The citation stays in the Scenario, and no longer resolves.
    const scenario = join(dataDir, "worlds", "eldoria", "scenario.md");
    expect(await readFile(scenario, "utf8")).toContain(
      `[[illustrations:${id}]]`,
    );
  });
});
