import { readdir, readFile, writeFile } from "node:fs/promises";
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

    // The form's not-found counts are status regions too.
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "PNJ « Éclaireur » enregistré." }),
    ).toBeVisible();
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

test("adds a portrait, replaces it, then removes it", async ({ page }) => {
  await withTempServer(page, "npc-portrait-", async (dataDir) => {
    const images = join(dataDir, "worlds", "eldoria", "images");
    const picture = await readFile(join(images, "market.png"));
    const files = async () => (await readdir(join(images, "pnj"))).sort();
    const panel = await openNpcs(page);
    const card = panel.getByRole("button", { name: "City Guard", exact: true });
    await card.click();
    const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
    // The card's picture: the sheet and the card share the alt text.
    const cardImage = (stem: string) =>
      panel.locator(`img[src$="/images/pnj/${stem}.png"]`);
    const form = page.getByRole("dialog", { name: "Modifier le PNJ" });
    const choose = async (name: string) => {
      await sheet.getByRole("button", { name: "Modifier" }).click();
      await form
        .locator('input[type="file"]')
        .setInputFiles({ name, mimeType: "image/png", buffer: picture });
      await expect(form.getByRole("img", { name: "Portrait" })).toHaveAttribute(
        "src",
        /^blob:/,
      );
      await save(page);
      await expect(form).toBeHidden();
    };

    // The fixture has one: start from an NPC without.
    await sheet.getByRole("button", { name: "Modifier" }).click();
    await form.getByRole("button", { name: "Retirer", exact: true }).click();
    await save(page);
    await expect(form).toBeHidden();
    await expect(
      panel.getByRole("img", { name: "Portrait de City Guard" }),
    ).toHaveCount(0);
    expect(await npcFile(dataDir, "city-guard")).not.toHaveProperty("portrait");
    expect(await files()).toEqual(["city-guard.png"]);

    await choose("watchman.png");
    // On the card and on the sheet.
    await expect(cardImage("watchman")).toHaveCount(2);
    expect(await npcFile(dataDir, "city-guard")).toMatchObject({
      portrait: "pnj/watchman.png",
    });
    expect(await readFile(join(images, "pnj", "watchman.png"))).toEqual(
      picture,
    );
    await sheet
      .getByRole("button", { name: "Agrandir le portrait de City Guard" })
      .click();
    await expect(
      page.getByRole("img", { name: "Portrait du PNJ" }),
    ).toHaveAttribute("src", /pnj\/watchman\.png$/);
    await page.keyboard.press("Escape");

    await choose("captain.png");
    await expect(cardImage("captain")).toHaveCount(2);
    await expect(cardImage("watchman")).toHaveCount(0);
    expect(await npcFile(dataDir, "city-guard")).toMatchObject({
      portrait: "pnj/captain.png",
    });

    await sheet.getByRole("button", { name: "Modifier" }).click();
    await form.getByRole("button", { name: "Retirer", exact: true }).click();
    await save(page);
    await expect(form).toBeHidden();
    await expect(cardImage("captain")).toHaveCount(0);
    expect(await npcFile(dataDir, "city-guard")).not.toHaveProperty("portrait");
    expect(await files()).toEqual([
      "captain.png",
      "city-guard.png",
      "watchman.png",
    ]);
  });
});

test("gives an NPC a weapon with a quality, and an ability with a Reference", async ({
  page,
}) => {
  await withTempServer(page, "npc-gear-", async (dataDir) => {
    const panel = await openNpcs(page);
    await panel
      .getByRole("button", { name: "City Guard", exact: true })
      .click();
    const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
    await sheet.getByRole("button", { name: "Modifier" }).click();
    const form = page.getByRole("dialog", { name: "Modifier le PNJ" });

    await form.getByRole("button", { name: "+ Arme" }).click();
    const weapons = form.getByRole("region", { name: "Armes" });
    await weapons
      .getByRole("textbox", { name: "Nom (français)" })
      .last()
      .fill("Hallebarde");
    await weapons.getByRole("spinbutton", { name: "Dégâts" }).last().fill("4");
    await weapons.getByRole("button", { name: "+ Qualité" }).last().click();
    await weapons
      .getByRole("combobox", { name: "Qualité" })
      .last()
      .selectOption("pierce");
    await weapons.getByRole("spinbutton", { name: "Valeur" }).last().fill("2");

    await form.getByRole("button", { name: "+ Capacité" }).click();
    const abilities = form.getByRole("region", { name: "Capacités" });
    await abilities
      .getByRole("textbox", { name: "Nom (français)" })
      .last()
      .fill("Allonge");
    await abilities
      .getByRole("textbox", { name: "Effet (français)" })
      .last()
      .fill("Frappe **loin**, avec [[qualities:pierce|sa pointe]].");
    await save(page);
    await expect(form).toBeHidden();

    await expect(sheet.getByRole("region", { name: "Armes" })).toContainText(
      "Hallebarde · ",
    );
    const sheetAbilities = sheet.getByRole("region", { name: "Capacités" });
    await expect(sheetAbilities.locator("strong")).toHaveText("loin");
    await expect(
      sheetAbilities.getByRole("button", { name: "sa pointe" }),
    ).toBeVisible();
    expect(await npcFile(dataDir, "city-guard")).toMatchObject({
      weapons: [
        { name: "Shortsword" },
        {
          name: "Hallebarde",
          skill: "melee-light",
          damage: 4,
          range: "engaged",
          qualities: [{ id: "pierce", rating: 2 }],
        },
      ],
      abilities: expect.arrayContaining([
        {
          name: "Allonge",
          description: "Frappe **loin**, avec [[qualities:pierce|sa pointe]].",
        },
      ]),
    });
  });
});

const guardPath = (dataDir: string) =>
  join(dataDir, "worlds", "eldoria", "npcs", "city-guard.json");

async function editGuard(page: Page) {
  const panel = await openNpcs(page);
  await panel.getByRole("button", { name: "City Guard", exact: true }).click();
  const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
  await sheet.getByRole("button", { name: "Modifier" }).click();
  return page.getByRole("dialog", { name: "Modifier le PNJ" });
}

test("shows a refused save on its field and keeps the file", async ({
  page,
}) => {
  await withTempServer(page, "npc-refused-", async (dataDir) => {
    const before = await readFile(guardPath(dataDir), "utf8");
    const form = await editGuard(page);
    await form.getByRole("button", { name: "+ Capacité" }).click();
    const abilities = form.getByRole("region", { name: "Capacités" });
    await abilities
      .getByRole("textbox", { name: "Nom (français)" })
      .last()
      .fill("Allonge");
    await save(page);

    await expect(form.getByRole("alert")).toContainText(
      "« Capacités (Allonge) › Effet »",
    );
    expect(await readFile(guardPath(dataDir), "utf8")).toBe(before);
  });
});

/** Changes the guard's file, as another tab or a hand edit would. */
async function renameOnDisk(dataDir: string, name: string) {
  const npc: Record<string, unknown> = JSON.parse(
    await readFile(guardPath(dataDir), "utf8"),
  );
  await writeFile(guardPath(dataDir), JSON.stringify({ ...npc, name }));
}

test("a stale save asks to reload or overwrite", async ({ page }) => {
  await withTempServer(page, "npc-stale-", async (dataDir) => {
    const form = await editGuard(page);
    const name = form.getByRole("textbox", {
      name: "Nom (français, obligatoire)",
    });
    const saveButton = form.getByRole("button", { name: "Enregistrer" });
    const prompt = form.getByRole("alertdialog");

    await name.fill("Ma version");
    await renameOnDisk(dataDir, "Version du fichier");
    await saveButton.click();
    await expect(prompt).toBeVisible();
    // Escape answers the prompt, not the editor.
    await page.keyboard.press("Escape");
    await expect(prompt).toBeHidden();
    await expect(name).toHaveValue("Ma version");

    await saveButton.click();
    await prompt.getByRole("button", { name: "Recharger" }).click();
    await expect(name).toHaveValue("Version du fichier");

    await name.fill("Ma version");
    await renameOnDisk(dataDir, "Autre version");
    await saveButton.click();
    await prompt.getByRole("button", { name: "Écraser" }).click();
    await expect(form).toBeHidden();
    expect(
      JSON.parse(await readFile(guardPath(dataDir), "utf8")),
    ).toMatchObject({ name: "Ma version" });
  });
});
