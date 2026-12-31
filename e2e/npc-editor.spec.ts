import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

async function npcFile(dataDir: string, stem: string) {
  const path = join(dataDir, "worlds", "eldoria", "npcs", `${stem}.json`);
  const read: unknown = JSON.parse(await readFile(path, "utf8"));
  return read;
}

async function openNpcs(page: Page) {
  await page.goto("/");
  await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
  await page.getByRole("tab", { name: "PNJ" }).click();
  return page.getByRole("tabpanel", { name: "PNJ" });
}

const save = (page: Page) =>
  page.getByRole("button", { name: "Enregistrer" }).click();

test("creates an NPC, then edits a characteristic and a Skill rank", async ({
  page,
}) => {
  await withTempServer(page, "npc-create-", async (dataDir) => {
    const panel = await openNpcs(page);
    await panel.getByRole("button", { name: "+ Nouveau PNJ" }).click();
    const form = page.getByRole("dialog", { name: "Nouveau PNJ" });
    await form
      .getByRole("textbox", { name: "Nom (français, obligatoire)" })
      .fill("Éclaireur");
    await form.getByRole("textbox", { name: "Nom (anglais)" }).fill("Scout");
    await form.getByRole("button", { name: "+ Compétence" }).click();
    await form
      .getByRole("combobox", { name: "Compétence" })
      .selectOption("vigilance");
    await form.getByRole("spinbutton", { name: "Rang" }).fill("1");
    await save(page);

    await expect(page.getByRole("status")).toContainText(
      "PNJ « Éclaireur » enregistré.",
    );
    const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
    await expect(sheet.getByRole("heading", { level: 3 })).toContainText(
      "Éclaireur",
    );
    await expect(
      panel.getByRole("button", { name: "Éclaireur" }),
    ).toBeVisible();

    await sheet.getByRole("button", { name: "Modifier" }).click();
    const edit = page.getByRole("dialog", { name: "Modifier le PNJ" });
    await edit.getByRole("spinbutton", { name: "Vigueur" }).fill("4");
    await edit.getByRole("spinbutton", { name: "Rang" }).fill("3");
    await save(page);

    await expect(edit).toBeHidden();
    await expect(sheet.getByLabel("Caractéristiques")).toContainText("4");
    await expect(sheet.getByLabel("Compétences")).toContainText("3");
    expect(await npcFile(dataDir, "eclaireur")).toMatchObject({
      name: { fr: "Éclaireur", en: "Scout" },
      characteristics: { brawn: 4 },
      skills: [{ id: "vigilance", rank: 3 }],
    });
  });
});

test("renames an NPC in combat in place, then duplicates it", async ({
  page,
}) => {
  await withTempServer(page, "npc-rename-", async (dataDir) => {
    const panel = await openNpcs(page);
    await panel
      .getByRole("button", { name: "City Guard", exact: true })
      .click();
    const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
    await sheet.getByRole("button", { name: "Au combat" }).click();
    await sheet.getByRole("button", { name: "Modifier" }).click();
    await page
      .getByRole("textbox", { name: "Nom (français, obligatoire)" })
      .fill("Garde de la porte");
    await save(page);

    await expect(
      panel.getByRole("button", { name: "Garde de la porte", exact: true }),
    ).toBeVisible();
    expect(await npcFile(dataDir, "city-guard")).toMatchObject({
      name: "Garde de la porte",
      weapons: [{ name: "Shortsword" }],
      portrait: "pnj/city-guard.png",
    });

    await page.getByRole("tab", { name: "Combat" }).click();
    await expect(page.getByRole("tabpanel", { name: "Combat" })).toContainText(
      "Garde de la porte",
    );

    await page.getByRole("tab", { name: "PNJ" }).click();
    await sheet.getByRole("button", { name: "Dupliquer" }).click();
    await save(page);
    await expect(
      panel.getByRole("button", {
        name: "Garde de la porte (copie)",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      await npcFile(dataDir, "garde-de-la-porte-copie"),
    ).not.toHaveProperty("portrait");
  });
});
