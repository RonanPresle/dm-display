import { readFile, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const file = (dataDir: string) =>
  join(dataDir, "worlds", "eldoria", "scenario.md");
const stored = (dataDir: string) => readFile(file(dataDir), "utf8");

const world = (page: Page) => page.getByLabel("Monde", { exact: true });
const refs = (page: Page) => page.getByRole("region", { name: "Références" });
const textbox = (page: Page) =>
  page.getByRole("textbox", { name: "Texte du scénario (Markdown)" });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function openEditor(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await world(page).selectOption("eldoria");
  const panel = page.getByRole("tabpanel", { name: "Scénario" });
  await button(page, "Modifier le scénario").click();
  await expect(textbox(page)).toBeFocused();
  return panel;
}

/** Replaces the whole draft, without the triggers typing would set off. */
async function rewrite(page: Page, markdown: string) {
  await textbox(page).fill(markdown);
}

test("inserts an NPC Reference, reads it live and saves the file", async ({
  page,
}) => {
  await withTempServer(page, "scenario-edit-", async (dataDir) => {
    await writeFile(file(dataDir), "# Siege\n\n## Gate\n\nHold.\n");
    const panel = await openEditor(page);
    await expect(refs(page)).toBeHidden();

    await textbox(page).press("Control+End");
    await button(page, "Référence").click();
    const picker = page.getByRole("dialog", { name: "Référence" });
    await picker.getByRole("combobox").fill("city guard");
    await picker.getByRole("option", { name: /City Guard/ }).click();
    await expect(textbox(page)).toHaveValue(/\[\[npcs:city-guard\]\]/);
    await expect(
      panel.getByRole("button", { name: "City Guard", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Non enregistré")).toBeVisible();
    await expect(refs(page)).toBeHidden();

    await button(page, "Enregistrer").click();
    await expect(
      page.getByText("Scénario de eldoria enregistré."),
    ).toBeVisible();
    await expect(textbox(page)).toBeHidden();
    await expect(refs(page)).toContainText("City Guard");
    expect(await stored(dataDir)).toBe(
      "# Siege\n\n## Gate\n\nHold.\n[[npcs:city-guard]]\n",
    );
  });
});

test("marks a broken Reference, keeps the World and asks before discarding", async ({
  page,
}) => {
  await withTempServer(page, "scenario-discard-", async (dataDir) => {
    const before = await stored(dataDir);
    const panel = await openEditor(page);
    await rewrite(page, "## Gate\n\nSee [[npcs:ghost]].\n");
    await expect(panel.getByTitle("Introuvable")).toHaveText("ghost");
    await expect(panel.getByText("1 référence introuvable")).toBeVisible();

    await world(page).selectOption("frostholm");
    await expect(
      page.getByText(
        "Enregistrez ou abandonnez vos modifications avant de changer de monde.",
      ),
    ).toBeVisible();
    await expect(world(page)).toHaveValue("eldoria");

    await textbox(page).press("Escape");
    await expect(
      page.getByText("Abandonner les modifications ?"),
    ).toBeVisible();
    await button(page, "Continuer").click();
    await expect(textbox(page)).toHaveValue(/ghost/);
    await button(page, "Annuler").click();
    await button(page, "Abandonner").click();
    await expect(textbox(page)).toBeHidden();
    await expect(
      panel.getByRole("heading", { name: "Siege of Eldoria" }),
    ).toBeVisible();
    expect(await stored(dataDir)).toBe(before);
  });
});

test("reloads or overwrites a file changed since it was opened", async ({
  page,
}) => {
  await withTempServer(page, "scenario-conflict-", async (dataDir) => {
    await openEditor(page);
    await rewrite(page, "Mine.\n");
    await writeFile(file(dataDir), "Theirs.\n");
    await button(page, "Enregistrer").click();
    await button(page, "Recharger").click();
    await expect(textbox(page)).toHaveValue("Theirs.\n");

    await rewrite(page, "Mine.\n");
    // Deleted by hand: overwriting creates it again.
    await rm(file(dataDir));
    await button(page, "Enregistrer").click();
    await button(page, "Écraser").click();
    await expect(textbox(page)).toBeHidden();
    expect(await stored(dataDir)).toBe("Mine.\n");
  });
});

test("creates a Scenario from the template and writes scenario.md", async ({
  page,
}) => {
  await withTempServer(page, "scenario-create-", async (dataDir) => {
    const created = join(dataDir, "worlds", "frostholm", "scenario.md");
    await page.goto("/");
    await world(page).selectOption("frostholm");
    const panel = page.getByRole("tabpanel", { name: "Scénario" });
    await expect(
      panel.getByText("Aucun scenario.md dans ce monde."),
    ).toBeVisible();
    await expect(button(page, "Page blanche")).toBeVisible();

    await button(page, "Partir du modèle").click();
    await expect(textbox(page)).toHaveValue(/^# Titre du scénario\n/);
    await expect(page.getByText("Non enregistré")).toBeVisible();
    await textbox(page).press("Control+s");

    await expect(
      page.getByText("Scénario de frostholm enregistré."),
    ).toBeVisible();
    await expect(
      panel.getByRole("heading", { name: "Titre du scénario" }),
    ).toBeVisible();
    await expect(button(page, "Modifier le scénario")).toBeVisible();
    expect(await readFile(created, "utf8")).toMatch(
      /^# Titre du scénario\n[^]*\n- \[ \] \n$/,
    );
  });
});

test("shows why a save is refused and keeps the draft", async ({ page }) => {
  await withTempServer(page, "scenario-refused-", async (dataDir) => {
    await openEditor(page);
    await rewrite(page, "Mine.\n");
    // Linked out of DATA_DIR by hand: the server never follows it.
    const outside = `${dataDir}-outside.md`;
    await writeFile(outside, "Theirs.\n");
    try {
      await rm(file(dataDir));
      await symlink(outside, file(dataDir));
      await button(page, "Enregistrer").click();
      await expect(
        page.getByRole("alert").filter({ hasText: "Accès interdit" }),
      ).toBeVisible();
      await expect(textbox(page)).toHaveValue("Mine.\n");
      expect(await readFile(outside, "utf8")).toBe("Theirs.\n");
    } finally {
      await rm(outside);
    }
  });
});

for (const theme of ["dark", "light"] as const) {
  test(`the Scenario editor matches the canvas in ${theme} at 1440x900`, async ({
    page,
  }) => {
    await openEditor(page);
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
    }, theme);
    await expect(textbox(page)).toHaveValue(/Siege of Eldoria/);
    // The reading column shows the Illustration names once they resolve.
    await expect(
      page.getByRole("button", { name: "map of the realm" }),
    ).toBeVisible();
    await expect(page).toHaveScreenshot(`scenario-editor-${theme}.png`, {
      maxDiffPixels: 400,
    });
  });
}
