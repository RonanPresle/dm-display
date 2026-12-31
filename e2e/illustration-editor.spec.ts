import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const PNG = join(__dirname, "fixtures/data/common/images/maps/overview.png");
const images = (dataDir: string) =>
  join(dataDir, "worlds", "eldoria", "images", "illustrations");

async function openPage(page: Page) {
  await page.goto("/");
  await page.getByLabel("Monde", { exact: true }).selectOption("eldoria");
  await page.getByRole("tab", { name: "Illustrations" }).click();
  return page.getByRole("tabpanel", { name: "Illustrations" });
}

async function catalog(dataDir: string) {
  const path = join(dataDir, "worlds", "eldoria", "illustrations.json");
  const read: { entries: { file: string; title: unknown }[] } = JSON.parse(
    await readFile(path, "utf8"),
  );
  return read.entries;
}

const imageFiles = (dataDir: string) =>
  readdir(images(dataDir)).catch(() => []);

const save = (page: Page) =>
  page.getByRole("button", { name: "Enregistrer" }).click();

test("creates an Illustration, then replaces its image", async ({ page }) => {
  await withTempServer(page, "illustration-create-", async (dataDir) => {
    const panel = await openPage(page);
    await panel
      .getByRole("button", { name: "+ Nouvelle illustration" })
      .click();
    const form = page.getByRole("dialog", { name: "Nouvelle illustration" });
    await form.locator("input[type=file]").setInputFiles(PNG);
    await expect(form.getByRole("img", { name: "Image" })).toBeVisible();
    expect(await imageFiles(dataDir)).toEqual([]);
    await form
      .getByRole("textbox", { name: "Titre en français (obligatoire)" })
      .fill("Ruines");
    await save(page);

    await expect(page.getByRole("status")).toContainText(
      "Illustration « Ruines » enregistrée.",
    );
    const card = panel.getByRole("figure").filter({ hasText: "Ruines" });
    await expect
      .poll(() =>
        card
          .getByRole("img")
          .evaluate(
            (img) => img instanceof HTMLImageElement && img.naturalWidth,
          ),
      )
      .toBeGreaterThan(0);
    expect(await imageFiles(dataDir)).toEqual(["overview.png"]);
    expect(await readFile(join(images(dataDir), "overview.png"))).toEqual(
      await readFile(PNG),
    );

    await card.getByRole("button", { name: "Modifier Ruines" }).click();
    const edit = page.getByRole("dialog", { name: "Modifier l’illustration" });
    await edit.locator("input[type=file]").setInputFiles(PNG);
    await save(page);
    await expect(edit).toBeHidden();
    expect(await imageFiles(dataDir)).toEqual([
      "overview-2.png",
      "overview.png",
    ]);
    expect(await catalog(dataDir)).toContainEqual(
      expect.objectContaining({
        title: "Ruines",
        file: "illustrations/overview-2.png",
      }),
    );
  });
});

test("cancelling leaves no file on disk", async ({ page }) => {
  await withTempServer(page, "illustration-cancel-", async (dataDir) => {
    const panel = await openPage(page);
    await panel
      .getByRole("button", { name: "+ Nouvelle illustration" })
      .click();
    const form = page.getByRole("dialog", { name: "Nouvelle illustration" });
    await form.locator("input[type=file]").setInputFiles(PNG);
    await form.getByRole("button", { name: "Annuler" }).click();
    await form.getByRole("button", { name: "Abandonner" }).click();
    await expect(form).toBeHidden();
    expect(await imageFiles(dataDir)).toEqual([]);
  });
});

test("refuses JPEG bytes in a file named .png", async ({ page }) => {
  await withTempServer(page, "illustration-mismatch-", async (dataDir) => {
    const panel = await openPage(page);
    await panel
      .getByRole("button", { name: "+ Nouvelle illustration" })
      .click();
    const form = page.getByRole("dialog", { name: "Nouvelle illustration" });
    await form.locator("input[type=file]").setInputFiles({
      name: "portrait.png",
      mimeType: "image/png",
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    });
    await form
      .getByRole("textbox", { name: "Titre en français (obligatoire)" })
      .fill("Faux");
    await save(page);
    await expect(form.getByRole("alert")).toHaveText(
      "Le contenu du fichier ne correspond pas à son type d’image",
    );
    expect(await imageFiles(dataDir)).toEqual([]);
    expect(JSON.stringify(await catalog(dataDir))).not.toContain("Faux");
  });
});
