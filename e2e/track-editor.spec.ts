import { readFile, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const file = (dataDir: string) =>
  join(dataDir, "worlds", "eldoria", "music.json");
const stored = async (dataDir: string) => {
  const { entries } = JSON.parse(await readFile(file(dataDir), "utf8"));
  return entries as { title: string; url: string }[];
};
const DRUMS = { title: "Siege Drums", url: "https://youtu.be/VIDEO_ID_02" };
const STORM = { title: "Storm", url: "https://youtu.be/VIDEO_ID_09" };

const bar = (page: Page) =>
  page.getByRole("region", { name: "Lecteur de musique" });
const items = (page: Page) => bar(page).getByRole("listitem");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const title = (page: Page) => page.getByLabel("Titre (obligatoire)");
const link = (page: Page) =>
  page.getByLabel("Lien de la vidéo YouTube (obligatoire)");

async function openList(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
  await button(page, "Liste des pistes").click();
}

test("adds a track to a World and removes it", async ({ page }) => {
  await withTempServer(page, "track-add-", async (dataDir) => {
    await openList(page);
    await button(page, "+ Nouvelle piste").click();
    await title(page).fill(STORM.title);

    await link(page).fill("https://vimeo.com/1");
    await button(page, "Enregistrer").click();
    await expect(
      page.getByText("Ce lien n’est pas une vidéo YouTube reconnue."),
    ).toBeVisible();
    expect(await stored(dataDir)).toEqual([DRUMS]);

    await link(page).fill(STORM.url);
    await button(page, "Enregistrer").click();
    await expect(page.getByText("Piste « Storm » enregistrée.")).toBeVisible();
    await expect(items(page)).toHaveText([/Tavern/, /Siege Drums/, /Storm/]);
    expect(await stored(dataDir)).toEqual([DRUMS, STORM]);

    await button(page, "Modifier Storm").click();
    await button(page, "Supprimer").click();
    await button(page, "Supprimer définitivement").click();
    await expect(items(page)).toHaveText([/Tavern/, /Siege Drums/]);
    expect(await stored(dataDir)).toEqual([DRUMS]);
  });
});

test("edits a track", async ({ page }) => {
  await withTempServer(page, "track-edit-", async (dataDir) => {
    await openList(page);
    await button(page, "Modifier Siege Drums").click();
    await expect(link(page)).toHaveValue(DRUMS.url);
    await title(page).fill("War Drums");
    await button(page, "Enregistrer").click();
    await expect(
      page.getByText("Piste « War Drums » enregistrée."),
    ).toBeVisible();
    await expect(items(page)).toHaveText([/Tavern/, /War Drums/]);
    expect(await stored(dataDir)).toEqual([{ ...DRUMS, title: "War Drums" }]);
  });
});

test("shows why a save is refused and keeps the draft", async ({ page }) => {
  await withTempServer(page, "track-refused-", async (dataDir) => {
    await openList(page);
    await button(page, "Modifier Siege Drums").click();
    await title(page).fill("War Drums");
    // Linked out of DATA_DIR by hand: the server never follows it.
    const outside = `${dataDir}-outside.json`;
    const theirs = JSON.stringify({ entries: [DRUMS] });
    await writeFile(outside, theirs);
    try {
      await rm(file(dataDir));
      await symlink(outside, file(dataDir));
      await button(page, "Enregistrer").click();
      await expect(
        page.getByRole("alert").filter({ hasText: "Accès interdit" }),
      ).toBeVisible();
      await expect(title(page)).toHaveValue("War Drums");
      expect(await readFile(outside, "utf8")).toBe(theirs);
    } finally {
      await rm(outside);
    }
  });
});

test("asks before writing over a list that changed: reload or overwrite", async ({
  page,
}) => {
  await withTempServer(page, "track-stale-", async (dataDir) => {
    await openList(page);
    await button(page, "Modifier Siege Drums").click();
    await title(page).fill("War Drums");
    await writeFile(
      file(dataDir),
      JSON.stringify({ entries: [DRUMS, STORM] }, null, 2),
    );
    await button(page, "Enregistrer").click();
    await expect(
      page.getByText("Le fichier a changé depuis l’ouverture de l’éditeur."),
    ).toBeVisible();
    await button(page, "Recharger").click();
    await expect(title(page)).toHaveValue(DRUMS.title);

    await title(page).fill("War Drums");
    // Changed again, by hand, with a key the app does not know.
    const noted = { ...STORM, note: "keep me" };
    await writeFile(
      file(dataDir),
      JSON.stringify({ entries: [DRUMS, noted] }, null, 2),
    );
    await button(page, "Enregistrer").click();
    await button(page, "Écraser").click();
    await expect(items(page)).toHaveText([/Tavern/, /Storm/, /War Drums/]);
    expect(await stored(dataDir)).toEqual([
      { ...DRUMS, title: "War Drums" },
      noted,
    ]);
  });
});

test("keeps a list with an invalid track read-only", async ({ page }) => {
  await withTempServer(page, "track-broken-", async (dataDir) => {
    const broken = JSON.stringify({
      entries: [DRUMS, { title: "Bad", url: "nope" }],
    });
    await writeFile(file(dataDir), broken);
    await openList(page);
    await expect(bar(page)).toContainText("eldoria : liste en lecture seule");
    await expect(button(page, "Modifier Siege Drums")).toBeDisabled();

    await button(page, "+ Nouvelle piste").click();
    await expect(button(page, "Enregistrer")).toBeDisabled();
    expect(await readFile(file(dataDir), "utf8")).toBe(broken);
  });
});
