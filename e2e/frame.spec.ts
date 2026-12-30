import { expect, test, type Locator, type Page } from "@playwright/test";

const openPage = async (page: Page, name: string) => {
  await page.getByRole("tab", { name }).click();
  return page.getByRole("tabpanel", { name });
};
const scrollToBottom = (panel: Locator) =>
  panel.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 360 });
  await page.goto("/");
});

test("keeps a Page's scroll position across Page switches", async ({
  page,
}) => {
  const npcs = await openPage(page, "PNJ");
  await expect(npcs.locator("article")).toHaveCount(2);
  // Scroll partway: the bottom can move by a few px as late layout settles.
  const scrolled = await npcs.evaluate((el) => {
    el.scrollTop = Math.floor((el.scrollHeight - el.clientHeight) / 2);
    return el.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0);

  await openPage(page, "Combat");
  await openPage(page, "PNJ");
  expect(await npcs.evaluate((el) => el.scrollTop)).toBe(scrolled);
});

test("shows the last item of a long Page above the music bar", async ({
  page,
}) => {
  const bar = page.getByRole("region", { name: "Lecteur de musique" });
  await expect(bar).toBeVisible();
  const npcs = await openPage(page, "PNJ");
  await expect(npcs.locator("article")).toHaveCount(2);
  await scrollToBottom(npcs);

  const last = await npcs.locator("article").last().boundingBox();
  const barBox = await bar.boundingBox();
  expect(last!.y + last!.height).toBeLessThanOrEqual(barBox!.y);
  await expect(page.locator("html")).toHaveJSProperty(
    "scrollHeight",
    await page.evaluate(() => window.innerHeight),
  );
});

test("restores the last Page and World after a reload", async ({ page }) => {
  const npcs = await openPage(page, "PNJ");
  await page.getByLabel("Monde", { exact: true }).selectOption("frostholm");
  await expect(npcs).toContainText("1 PNJ");

  await page.reload();
  await expect(page.getByRole("tab", { name: "PNJ" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByLabel("Monde", { exact: true })).toHaveValue(
    "frostholm",
  );
  await expect(page.getByRole("tabpanel", { name: "PNJ" })).toContainText(
    "1 PNJ",
  );
});
