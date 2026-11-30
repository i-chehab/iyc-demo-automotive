import { expect, test } from "@playwright/test";

// Real WebGL absence: Chromium launched with 3D APIs disabled (no ?no3d override).
test.use({ launchOptions: { args: ["--disable-3d-apis", "--disable-gpu"], executablePath: process.env.E2E_CHROMIUM || undefined } });

test("detects missing WebGL and falls back (AR)", async ({ page }) => {
  await page.goto("/ar/configure/");
  await expect(page.getByTestId("fallback")).toBeVisible();
  await expect(page.getByTestId("fallback")).toContainText("المعاينة ثلاثية الأبعاد غير متاحة");
  await expect(page.getByTestId("stage")).toHaveAttribute("data-status", "fallback");
});
