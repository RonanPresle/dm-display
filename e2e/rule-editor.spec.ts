import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

async function entries(dataDir: string, ...path: string[]) {
  const file = join(dataDir, "common", ...path);
  const catalog: { entries: { id: string }[] } = JSON.parse(
    await readFile(file, "utf8"),
  );
  return catalog.entries;
}

const statesPath = (dataDir: string) =>
  join(dataDir, "common", "rules", "states.json");

/** Opens the editor of the fixtures' one Custom state. */
async function editProne(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Règles" }).click();
  const drawer = page.getByRole("dialog", { name: "Règles" });
  await drawer.getByRole("radiogroup").getByText("États").click();
  await drawer.getByRole("button", { name: "Modifier À terre" }).click();
  return page.getByRole("dialog", { name: "Modifier l’état maison" });
}

/** Renames `prone` on disk, as another program would. */
async function renameOnDisk(dataDir: string, fr: string) {
  const catalog: { entries: { id: string; name: unknown }[] } = JSON.parse(
    await readFile(statesPath(dataDir), "utf8"),
  );
  const state = catalog.entries.find((e) => e.id === "prone");
  if (state) state.name = { fr, en: "Prone" };
  await writeFile(statesPath(dataDir), JSON.stringify(catalog, null, 2));
}

test("shows a refused save and keeps the file", async ({ page }) => {
  await withTempServer(page, "rule-refused-", async (dataDir) => {
    const before = await readFile(statesPath(dataDir), "utf8");
    const form = await editProne(page);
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
    expect(await readFile(statesPath(dataDir), "utf8")).toBe(before);
  });
});

test("a stale save asks to reload or overwrite", async ({ page }) => {
  await withTempServer(page, "rule-stale-", async (dataDir) => {
    const form = await editProne(page);
    const name = form.getByRole("textbox", {
      name: "Nom en français (obligatoire)",
    });
    const save = form.getByRole("button", { name: "Enregistrer" });
    const prompt = form.getByRole("alertdialog");
    const prone = async () =>
      (await entries(dataDir, "rules", "states.json")).find(
        (e) => e.id === "prone",
      );

    await name.fill("Ma version");
    await renameOnDisk(dataDir, "Version du fichier");
    await save.click();
    await prompt.getByRole("button", { name: "Recharger" }).click();
    await expect(name).toHaveValue("Version du fichier");
    expect(await prone()).toMatchObject({
      name: { fr: "Version du fichier" },
    });

    await name.fill("Ma version");
    await renameOnDisk(dataDir, "Autre version");
    await save.click();
    await prompt.getByRole("button", { name: "Écraser" }).click();
    await expect(form).toBeHidden();
    expect(await prone()).toMatchObject({ name: { fr: "Ma version" } });
  });
});

test("creates and edits a state, and duplicates an Official Skill", async ({
  page,
}) => {
  await withTempServer(page, "rule-editor-", async (dataDir) => {
    const states = await entries(dataDir, "rules", "states.json");
    const skills = await entries(dataDir, "skills.json");
    await page.goto("/");
    await page.getByRole("button", { name: "Règles" }).click();
    const drawer = page.getByRole("dialog", { name: "Règles" });
    const card = (name: string) =>
      drawer.locator("article", {
        has: page.getByRole("heading", { name, exact: true }),
      });

    await drawer.getByRole("radiogroup").getByText("États").click();
    await drawer.getByRole("button", { name: "+ Nouvel état" }).click();
    const created = page.getByRole("dialog", { name: "Nouvel état maison" });
    const nameFr = (form: typeof created) =>
      form.getByRole("textbox", { name: "Nom en français (obligatoire)" });
    const description = (form: typeof created) =>
      form.getByRole("textbox", { name: "Description en français" });
    await nameFr(created).fill("Trempé");
    await description(created).fill("Ruisselle.");
    await created.getByRole("button", { name: "Enregistrer" }).click();
    await expect(created).toBeHidden();
    await expect(card("Trempé")).toContainText("Maison");
    await expect(card("Trempé")).toContainText("Ruisselle.");

    await drawer.getByRole("button", { name: "Modifier Trempé" }).click();
    const edited = page.getByRole("dialog", { name: "Modifier l’état maison" });
    await description(edited).fill("Grelotte.");
    await edited.getByRole("button", { name: "Enregistrer" }).click();
    await expect(edited).toBeHidden();
    await expect(card("Trempé")).toContainText("Grelotte.");

    await drawer.getByRole("radiogroup").getByText("Compétences").click();
    await drawer
      .getByRole("button", {
        name: "Dupliquer Athlétisme en règle maison",
      })
      .click();
    const copy = page.getByRole("dialog", {
      name: "Nouvelle compétence maison",
    });
    await expect(nameFr(copy)).toHaveValue("Athlétisme (maison)");
    await description(copy).fill("Même [[states:trempe|trempé]].");
    await copy.getByRole("button", { name: "Enregistrer" }).click();
    await expect(copy).toBeHidden();
    // The saved card comes first and unfolded; its Reference already resolves.
    await expect(card("Athlétisme (maison)")).toBeInViewport();
    await card("Athlétisme (maison)")
      .getByRole("button", { name: "trempé" })
      .click();
    await expect(page.getByRole("dialog", { name: "Trempé" })).toContainText(
      "Grelotte.",
    );

    const statesAfter = await entries(dataDir, "rules", "states.json");
    expect(statesAfter.slice(0, states.length)).toEqual(states);
    expect(statesAfter.slice(states.length)).toMatchObject([
      { id: "trempe", name: "Trempé", description: "Grelotte." },
    ]);
    const skillsAfter = await entries(dataDir, "skills.json");
    expect(skillsAfter.slice(0, skills.length)).toEqual(skills);
    expect(skillsAfter.slice(skills.length)).toMatchObject([
      {
        id: "athletisme-maison",
        name: { fr: "Athlétisme (maison)" },
        characteristic: "brawn",
      },
    ]);
    expect(skillsAfter.at(-1)).not.toHaveProperty("source");
  });
});
