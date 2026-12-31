import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { withTempServer } from "./temp-server";

async function entries(dataDir: string, ...path: string[]) {
  const file = join(dataDir, "common", ...path);
  const catalog: { entries: { id: string }[] } = JSON.parse(
    await readFile(file, "utf8"),
  );
  return catalog.entries;
}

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
