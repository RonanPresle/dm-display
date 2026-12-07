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
  await page.setViewportSize({ width: 1024, height: 420 });
  await page.goto("/");
});

test("keeps a Page's scroll position across Page switches", async ({
  page,
}) => {
  const npcs = await openPage(page, "PNJ");
  await expect(npcs.locator("article")).toHaveCount(2);
  const scrolled = await scrollToBottom(npcs);
  expect(scrolled).toBeGreaterThan(0);

  await openPage(page, "Combat");
  await openPage(page, "PNJ");
  expect(await npcs.evaluate((el) => el.scrollTop)).toBe(scrolled);
});

test("shows the last item of a long Page above the music bar", async ({
  page,
}) => {
  const bar = page.getByRole("region", { name: "Music player" });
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
