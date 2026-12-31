import { appendFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const catalogPath = (dataDir: string) =>
  join(dataDir, "common", "talents.json");

async function entry(dataDir: string, id: string) {
  const catalog: { entries: { id: string }[] } = JSON.parse(
    await readFile(catalogPath(dataDir), "utf8"),
  );
  return catalog.entries.find((e) => e.id === id);
}

async function openTalents(page: Page) {
  await page.getByRole("tab", { name: "Talents" }).click();
  return page.getByRole("tabpanel", { name: "Talents" });
}

const editor = (page: Page) =>
  page.getByRole("dialog", { name: "Modifier le talent maison" });

test("edits a Custom talent's name and description", async ({ page }) => {
  await withTempServer(page, "talent-edit-", async (dataDir) => {
    const scenario = join(dataDir, "worlds", "eldoria", "scenario.md");
    await appendFile(scenario, "\nIl connaît [[talents:iron-stance]].\n");
    await page.goto("/");
    await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
    const panel = await openTalents(page);
    await panel
      .getByRole("button", { name: "Modifier Posture de fer" })
      .click();

    const form = editor(page);
    await form
      .getByRole("textbox", { name: "Nom en français (obligatoire)" })
      .fill("Garde de fer");
    const description = form.getByRole("textbox", {
      name: "Description en français",
    });
    await description.fill("Tient ");
    await description.press("Control+b");
    await description.press("End");
    await description.pressSequentially(" même ");
    await description.press("Control+k");
    await form.getByRole("combobox", { name: /^Chercher/ }).fill("terre");
    await page.keyboard.press("Enter");

    const written = "Tient **texte en gras** même [[states:prone|à terre]]";
    await expect(description).toHaveValue(written);
    const preview = form.getByRole("region", { name: "Aperçu" });
    await expect(preview.getByRole("heading")).toHaveText("Garde de fer");
    await expect(preview.locator("strong")).toHaveText("texte en gras");
    // The popover of a previewed Reference opens above the editor.
    await preview.getByRole("button", { name: "à terre" }).click();
    const popover = page.getByRole("dialog", { name: "À terre" });
    await popover.getByRole("button", { name: /Fermer/ }).click();
    await form.getByRole("button", { name: "Enregistrer" }).click();

    await expect(form).toBeHidden();
    await expect(page.getByRole("status").last()).toContainText(
      "Talent « Garde de fer » enregistré.",
    );
    const card = panel.locator("article").first();
    await expect(card.getByRole("heading")).toHaveText("Garde de fer");
    await expect(card).toContainText("à terre");
    expect(await entry(dataDir, "iron-stance")).toMatchObject({
      name: { fr: "Garde de fer", en: "Iron Stance" },
      description: { fr: written },
      source: "Synthetic Core",
    });

    // What cites it shows the new name.
    await page.getByRole("tab", { name: "Scénario" }).click();
    await page
      .getByRole("tabpanel", { name: "Scénario" })
      .getByRole("button", { name: "Garde de fer" })
      .first()
      .click();
    await expect(
      page.getByRole("dialog", { name: "Garde de fer" }),
    ).toBeVisible();
  });
});

test("offers no Edit on an Official talent and shows a refused save", async ({
  page,
}) => {
  await withTempServer(page, "talent-refused-", async (dataDir) => {
    const before = await readFile(catalogPath(dataDir), "utf8");
    await page.goto("/");
    const panel = await openTalents(page);
    const official = panel.locator("article", {
      hasText: "Culture à la carte",
    });
    await expect(official).toBeVisible();
    await expect(
      official.getByRole("button", { name: /Modifier/ }),
    ).toHaveCount(0);

    await panel
      .getByRole("button", { name: "Modifier Posture de fer" })
      .click();
    const form = editor(page);
    const french = form.getByRole("textbox", {
      name: "Description en français",
    });
    await french.fill("");
    await form
      .getByRole("textbox", { name: "Description en anglais" })
      .fill("");
    await form.getByRole("button", { name: "Enregistrer" }).click();

    await expect(form.getByRole("alert")).toHaveText(
      "Champ « description » invalide",
    );
    await expect(french).toHaveValue("");
    expect(await readFile(catalogPath(dataDir), "utf8")).toBe(before);

    // Escape asks before it drops the draft.
    await page.keyboard.press("Escape");
    await form.getByRole("button", { name: "Abandonner" }).click();
    await expect(form).toBeHidden();
  });
});

/** Renames `iron-stance` on disk, as another program would. */
async function renameOnDisk(dataDir: string, fr: string) {
  const text = await readFile(catalogPath(dataDir), "utf8");
  const catalog: { entries: { id: string; name: unknown }[] } =
    JSON.parse(text);
  const talent = catalog.entries.find((e) => e.id === "iron-stance");
  if (talent) talent.name = { fr, en: "Iron Stance" };
  await writeFile(catalogPath(dataDir), JSON.stringify(catalog, null, 2));
}

test("a stale save asks to reload or overwrite", async ({ page }) => {
  await withTempServer(page, "talent-stale-", async (dataDir) => {
    await page.goto("/");
    const panel = await openTalents(page);
    await panel
      .getByRole("button", { name: "Modifier Posture de fer" })
      .click();
    const form = editor(page);
    const name = form.getByRole("textbox", {
      name: "Nom en français (obligatoire)",
    });
    const save = form.getByRole("button", { name: "Enregistrer" });
    const prompt = form.getByRole("alertdialog");

    await name.fill("Ma version");
    await renameOnDisk(dataDir, "Version du fichier");
    await save.click();
    await expect(prompt).toBeVisible();
    // Escape answers the prompt, not the editor.
    await page.keyboard.press("Escape");
    await expect(prompt).toBeHidden();
    await expect(name).toHaveValue("Ma version");

    await save.click();
    await prompt.getByRole("button", { name: "Recharger" }).click();
    await expect(name).toHaveValue("Version du fichier");
    expect(await entry(dataDir, "iron-stance")).toMatchObject({
      name: { fr: "Version du fichier" },
    });

    await name.fill("Ma version");
    await renameOnDisk(dataDir, "Autre version");
    await save.click();
    await prompt.getByRole("button", { name: "Écraser" }).click();
    await expect(form).toBeHidden();
    expect(await entry(dataDir, "iron-stance")).toMatchObject({
      name: { fr: "Ma version" },
    });
  });
});

test("keeps an unsaved draft until Discard", async ({ page }) => {
  await withTempServer(page, "talent-draft-", async (dataDir) => {
    await page.goto("/");
    const panel = await openTalents(page);
    await panel
      .getByRole("button", { name: "Modifier Posture de fer" })
      .click();
    const form = editor(page);
    const name = form.getByRole("textbox", {
      name: "Nom en français (obligatoire)",
    });
    const prompt = form.getByRole("alertdialog", {
      name: "Abandonner les modifications ?",
    });
    await name.fill("Brouillon");

    await page.keyboard.press("Escape");
    await expect(prompt).toBeVisible();
    await prompt.getByRole("button", { name: "Continuer" }).click();

    const world = page.getByLabel("Monde", { exact: true });
    await world.selectOption("eldoria");
    await expect(page.getByRole("status").last()).toHaveText(
      "Enregistrez ou abandonnez vos modifications avant de changer de monde.",
    );
    await expect(world).toHaveValue("");

    // Another Page and back: no prompt, the draft intact.
    await page.getByRole("tab", { name: "Scénario" }).click();
    await expect(form).toBeHidden();
    await openTalents(page);
    await expect(prompt).toBeHidden();
    await expect(name).toHaveValue("Brouillon");

    // A refresh reads the changed file but leaves the draft.
    await renameOnDisk(dataDir, "Version du fichier");
    await page.getByRole("button", { name: "Actualiser" }).click();
    await expect(
      panel.getByRole("heading", { name: "Version du fichier" }),
    ).toBeVisible();
    await expect(name).toHaveValue("Brouillon");

    // By keyboard the cards behind stay in reach: Edit there asks too.
    const other = panel.getByRole("button", {
      name: "Modifier Égide de garde",
    });
    await other.press("Enter");
    await prompt.getByRole("button", { name: "Continuer" }).click();
    await expect(name).toHaveValue("Brouillon");

    await other.press("Enter");
    await prompt.getByRole("button", { name: "Abandonner" }).click();
    await expect(name).toHaveValue("Égide de garde");
    await form.getByRole("button", { name: "Annuler" }).click();
    await expect(form).toBeHidden();
    await world.selectOption("eldoria");
    await expect(world).toHaveValue("eldoria");
  });
});
