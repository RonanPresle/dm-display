import { expect, test } from "@playwright/test";

test("loads worlds, warnings, world filter across tabs, and proxied APIs", async ({
  page,
  request,
}) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "DM Display" })).toBeVisible();

  const worldFilter = page.getByLabel("World filter");
  await expect(worldFilter.locator("option")).toHaveText([
    "All worlds",
    "eldoria",
    "frostholm",
  ]);

  const warnings = page.getByRole("region", { name: "Data warnings" });
  await expect(warnings).toBeVisible();
  await expect(warnings).toContainText("eldoria/broken.json");

  const npcsPanel = page.getByRole("tabpanel", { name: "NPCs" });
  await expect(npcsPanel).toContainText("2 NPCs");

  await worldFilter.selectOption("eldoria");
  await expect(npcsPanel).toContainText("eldoria");
  await expect(npcsPanel).toContainText("1 NPCs");

  await page.getByRole("tab", { name: "Combat" }).click();
  await expect(worldFilter).toHaveValue("eldoria");
  await expect(page.getByRole("tabpanel", { name: "Combat" })).toContainText(
    "eldoria",
  );

  await page.getByRole("tab", { name: "Scenario" }).click();
  await expect(worldFilter).toHaveValue("eldoria");
  await expect(page.getByRole("tabpanel", { name: "Scenario" })).toContainText(
    "eldoria",
  );

  await page.getByRole("tab", { name: "NPCs" }).click();
  await expect(worldFilter).toHaveValue("eldoria");
  await expect(npcsPanel).toContainText("1 NPCs");

  const scenario = await request.get("/api/worlds/eldoria/scenario");
  expect(scenario.status()).toBe(200);
  expect(scenario.headers()["content-type"]).toContain("text/markdown");
  expect(await scenario.text()).toContain("# Siege of Eldoria");

  const asset = await request.get("/api/worlds/eldoria/assets/city-guard.png");
  expect(asset.status()).toBe(200);
  expect(asset.headers()["content-type"]).toContain("image/png");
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
  await expect(page.getByRole("heading", { name: "DM Display" })).toBeVisible();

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
