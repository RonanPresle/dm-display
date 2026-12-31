import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { withTempServer } from "./temp-server";

const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );

test("moves an NPC with a portrait and a Combatant to another World", async ({
  page,
}) => {
  await withTempServer(page, "npc-move-", async (dataDir) => {
    const worlds = join(dataDir, "worlds");
    const source = join("eldoria", "npcs", "city-guard.json");
    const target = join(worlds, "frostholm", "npcs", "city-guard.json");
    const portrait = join("images", "pnj", "city-guard.png");

    await page.goto("/");
    const world = page.getByLabel("Monde", { exact: true });
    await world.selectOption("eldoria");
    await page.getByRole("tab", { name: "PNJ" }).click();
    const panel = page.getByRole("tabpanel", { name: "PNJ" });
    const npc = panel.getByRole("button", { name: "City Guard", exact: true });
    await npc.click();
    const sheet = panel.getByRole("complementary", { name: "Fiche du PNJ" });
    await sheet.getByRole("button", { name: "Au combat" }).click();
    await page.getByRole("tab", { name: /^Combat/ }).click();
    const combat = page.getByRole("tabpanel", { name: "Combat" });
    const guard = combat
      .getByRole("list", { name: "Combattants" })
      .getByRole("article");
    await guard
      .getByRole("button", { name: "Augmenter les blessures" })
      .click();
    await guard.getByRole("combobox", { name: "+ État" }).selectOption("prone");

    await page.getByRole("tab", { name: "PNJ" }).click();
    await sheet.getByRole("button", { name: "Modifier" }).click();
    const form = page.getByRole("dialog", { name: "Modifier le PNJ" });
    await form
      .getByRole("combobox", { name: "Monde" })
      .selectOption("frostholm");
    await expect(form).toContainText(
      "Le PNJ ira dans frostholm. Le scénario de eldoria y renvoie 3 fois ; ces liens ne mèneront plus nulle part.",
    );
    await form.getByRole("button", { name: "Enregistrer" }).click();

    await expect(form).toBeHidden();
    await expect(npc).toHaveCount(0);
    await world.selectOption("frostholm");
    await expect(npc).toBeVisible();
    await expect(
      panel.locator('img[src*="/worlds/frostholm/"]').first(),
    ).toBeVisible();

    expect(await exists(join(worlds, source))).toBe(false);
    expect(await exists(join(dataDir, ".trash", "worlds", source))).toBe(true);
    expect(JSON.parse(await readFile(target, "utf8"))).toMatchObject({
      name: "City Guard",
      portrait: "pnj/city-guard.png",
    });
    expect(await readFile(join(worlds, "frostholm", portrait))).toEqual(
      await readFile(join(worlds, "eldoria", portrait)),
    );

    // The Combatant follows the NPC: a rename shows on its card.
    await npc.click();
    await sheet.getByRole("button", { name: "Modifier" }).click();
    await form
      .getByRole("textbox", { name: "Nom (français, obligatoire)" })
      .fill("Garde du nord");
    await form.getByRole("button", { name: "Enregistrer" }).click();
    await expect(form).toBeHidden();
    await page.getByRole("tab", { name: /^Combat/ }).click();
    await expect(guard).toHaveCount(1);
    await expect(guard).toContainText("Garde du nord");
    await expect(
      guard.getByRole("button", { name: "Blessures", exact: true }),
    ).toHaveText("1 / 12");
    await expect(guard.getByRole("list", { name: "États" })).toContainText(
      "À terre",
    );
  });
});
