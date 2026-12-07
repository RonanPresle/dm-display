import { expect, test } from "@playwright/test";

test("sets a dark data-theme before paint while the toggle is off", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    localStorage.setItem("dm-display:theme:v1", "light");
    // Record the theme when <body> is first parsed, before anything paints.
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      observer.disconnect();
      sessionStorage.setItem(
        "themeAtBody",
        document.documentElement.dataset.theme ?? "none",
      );
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/");
  expect(await page.evaluate(() => sessionStorage.getItem("themeAtBody"))).toBe(
    "dark",
  );
  await expect(
    page.getByRole("heading", { name: "Écran du MJ" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: /Thème/ })).toHaveCount(0);
});
