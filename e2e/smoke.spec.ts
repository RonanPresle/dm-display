import { expect, test } from "@playwright/test";

test("loads worlds, warnings, world filter across tabs, and proxied APIs", async ({
  page,
  request,
}) => {
  const worlds = await request.get("/api/worlds");
  expect(await worlds.json()).toEqual({
    worlds: [
      { name: "eldoria", hasScenario: true },
      { name: "frostholm", hasScenario: false },
    ],
    warnings: [],
  });
  const rules = await (await request.get("/api/rules")).json();
  expect(rules.states.map((r: { id: string }) => r.id)).toEqual([
    "staggered",
    "immobilized",
    "disoriented",
    "prone",
  ]);
  expect(rules.qualities).toHaveLength(29);
  expect(rules.criticalInjuries).toHaveLength(29);
  expect(rules.warnings).toEqual([]);
  const talents = await (await request.get("/api/talents")).json();
  const talentIds = talents.talents.map((t: { id: string }) => t.id);
  expect(talentIds).toHaveLength(523);
  expect(talentIds).toEqual(
    expect.arrayContaining(["grit", "iron-stance", "shield-ward"]),
  );
  expect(talents.warnings).toEqual([]);
  const skills = await (await request.get("/api/skills")).json();
  const skillIds = skills.skills.map((s: { id: string }) => s.id);
  expect(skillIds).toContain("melee-light");
  expect(skillIds).toContain("arcana");
  expect(skillIds.at(-1)).toBe("lore");
  expect(skills.warnings).toEqual([]);
  const npcs = await (await request.get("/api/npcs")).json();
  expect(
    npcs.npcs.map((n: { id: string; world: string }) => [n.id, n.world]),
  ).toEqual([
    ["eldoria/city-guard", "eldoria"],
    ["frostholm/frost-mage", "frostholm"],
  ]);
  expect(
    npcs.warnings.map((w: { path: string; code: string }) => w.code),
  ).toEqual(["invalidJson", "unknownRule"]);

  const illustrations = await (await request.get("/api/illustrations")).json();
  expect(
    illustrations.illustrations.map(
      (i: { id: string; world: string | null }) => [i.id, i.world],
    ),
  ).toEqual([
    ["realm-map", null],
    ["market-square", null],
    ["market-square", "eldoria"],
    ["city-guard-portrait", "eldoria"],
  ]);
  expect(
    illustrations.warnings.map((w: { code: string }) => w.code).sort(),
  ).toEqual([
    "duplicateIllustrationId",
    "duplicateIllustrationId",
    "illustrationFileMissing",
  ]);
  const illustrationImage = await request.get(
    illustrations.illustrations[0].url,
  );
  expect(illustrationImage.status()).toBe(200);

  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(
    page.getByRole("heading", { name: "Écran du MJ" }),
  ).toBeVisible();

  const worldFilter = page.getByLabel("Monde", { exact: true });
  await expect(worldFilter.locator("option")).toHaveText([
    "Tous les mondes",
    "eldoria",
    "frostholm",
  ]);

  await page.getByRole("button", { name: /^Avertissements/ }).click();
  const warnings = page.getByRole("dialog", { name: "Avertissements" });
  await expect(warnings).toContainText("worlds/eldoria/npcs/broken.json");
  const header = await page.getByRole("banner").boundingBox();
  const drawer = await warnings.boundingBox();
  expect(drawer!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
  await page.keyboard.press("l");
  await expect(page.getByRole("dialog", { name: "Warnings" })).toBeVisible();
  await page.keyboard.press("l");
  await page.keyboard.press("Escape");
  await expect(warnings).toBeHidden();

  await expect(page.getByRole("tabpanel", { name: "Scénario" })).toBeVisible();
  await page.getByRole("tab", { name: "PNJ" }).click();
  const npcsPanel = page.getByRole("tabpanel", { name: "PNJ" });
  await expect(npcsPanel).toContainText("2 PNJ");

  await worldFilter.selectOption("eldoria");
  await expect(npcsPanel).toContainText("eldoria");
  await expect(npcsPanel).toContainText("1 PNJ");

  await page.getByRole("tab", { name: "Combat" }).click();
  await expect(worldFilter).toHaveValue("eldoria");
  // Combat has no scope line (canvas): its picker lists eldoria's NPCs only.
  await expect(
    page
      .getByRole("tabpanel", { name: "Combat" })
      .getByRole("combobox", { name: "PNJ à ajouter" })
      .getByRole("option"),
  ).toHaveText(["City Guard"]);

  await page.getByRole("tab", { name: "Scénario" }).click();
  await expect(worldFilter).toHaveValue("eldoria");
  await expect(page.getByRole("tabpanel", { name: "Scénario" })).toContainText(
    "eldoria",
  );

  await page.getByRole("tab", { name: "PNJ" }).click();
  await expect(worldFilter).toHaveValue("eldoria");
  await expect(npcsPanel).toContainText("1 PNJ");

  const scenario = await request.get("/api/worlds/eldoria/scenario");
  expect(scenario.status()).toBe(200);
  expect(scenario.headers()["content-type"]).toContain("application/json");
  const envelope = (await scenario.json()) as {
    scenario: { markdown: string };
    warnings: unknown[];
  };
  expect(envelope.scenario.markdown).toContain("# Siege of Eldoria");
  expect(envelope.warnings).toEqual([]);

  const image = await request.get(
    "/api/worlds/eldoria/images/pnj/city-guard.png",
  );
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/png");
  const old = await request.get("/api/worlds/eldoria/assets/city-guard.png");
  expect(old.status()).toBe(404);
});

test("renders on the dark Classical tokens with self-hosted fonts", async ({
  page,
}) => {
  const fontRequests: string[] = [];
  page.on("request", (req) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(req.url())) {
      fontRequests.push(req.url());
    }
  });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Écran du MJ" }),
  ).toBeVisible();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(26, 24, 22)",
  );
  await expect(page.locator("body")).toHaveCSS("font-family", /^Lora/);
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.fonts].some(
          (face) =>
            face.family.replaceAll('"', "") === "Lora" &&
            face.status === "loaded",
        ),
      ),
    )
    .toBe(true);
  expect(fontRequests).toEqual([]);
});

for (const width of [1024, 800]) {
  test(`keeps every header control on screen at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 768 });
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("tab")).toHaveCount(5);
    // The widest header has the warnings button, which shows once data loads.
    await expect(
      header.getByRole("button", { name: /Avertissements|Warnings/ }),
    ).toBeVisible();
    const rights = await header
      .locator("button, select, h1")
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
    expect(Math.max(...rights)).toBeLessThanOrEqual(width);
  });
}
