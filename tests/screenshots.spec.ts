import { test } from "@playwright/test";
import { waitFor3D } from "./helpers";

// Captures review screenshots into ./screenshots/after (not a pixel-diff suite).
// ./screenshots/before holds the captures of the previous model for comparison.
const DIR = "screenshots/after";

test.describe("screenshots", () => {
  test.skip(!process.env.SCREENSHOTS, "set SCREENSHOTS=1 to capture");
  test.setTimeout(360_000); // software WebGL in headless CI is slow

  for (const lang of ["en", "ar"] as const) {
    test(`${lang} hero + full page`, async ({ page }, info) => {
      const p = info.project.name;
      await page.goto(`/${lang}/`);
      await waitFor3D(page);
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `${DIR}/${lang}-${p}-hero.png` });
      await page.locator("label", { hasText: lang === "en" ? "Oxide" : "أكسيد" }).click();
      await page.locator("label", { hasText: lang === "en" ? "Night" : "ليل" }).click();
      await page.waitForTimeout(600);
      await page.getByTestId("stage").screenshot({ path: `${DIR}/${lang}-${p}-night-stage.png` });
      await page.locator("label", { hasText: lang === "en" ? "Studio" : "استوديو" }).click();
      await page.locator("label", { hasText: lang === "en" ? "Chalk" : "طباشير" }).click();
      await page.locator("label", { hasText: lang === "en" ? "Titanium" : "تيتانيوم" }).click();
      await page.locator("label", { hasText: lang === "en" ? "Monolith" : "الكتلة" }).first().click();
      await page.keyboard.press("Tab");
      await page.getByTestId("stage").focus();
      await page.keyboard.press("6");
      await page.waitForTimeout(1600);
      await page.getByTestId("stage").screenshot({ path: `${DIR}/${lang}-${p}-wheel-stage.png` });
    });
  }

  for (const lang of ["en", "ar"] as const) {
    // Full-page layout review; uses the still render so it doesn't wait on software WebGL.
    test(`${lang} full page`, async ({ page }, info) => {
      await page.goto(`/${lang}/?no3d`);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          window.scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo({ top: 0, behavior: "instant" });
      });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${DIR}/${lang}-${info.project.name}-full.png`, fullPage: true });
    });
  }

  test("fallback", async ({ page }, info) => {
    await page.goto("/en/?no3d");
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${DIR}/en-${info.project.name}-fallback.png` });
  });

  test("story section", async ({ page }, info) => {
    await page.goto("/en/?no3d");
    const story = page.locator(".story");
    await story.scrollIntoViewIfNeeded();
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => undefined))));
    await page.waitForTimeout(800);
    await story.screenshot({ path: `${DIR}/en-${info.project.name}-story.png` });
  });

  test("night front + studio profile", async ({ page }, info) => {
    await page.goto("/en/?paint=chalk&light=night");
    await waitFor3D(page);
    await page.getByTestId("stage").focus();
    await page.keyboard.press("3");
    await page.waitForTimeout(1600);
    await page.getByTestId("stage").screenshot({ path: `${DIR}/en-${info.project.name}-night-front-stage.png` });
    await page.locator("label", { hasText: "Studio" }).click();
    await page.locator("label", { hasText: "Basalt" }).click();
    await page.getByTestId("stage").focus();
    await page.keyboard.press("2");
    await page.waitForTimeout(1600);
    await page.getByTestId("stage").screenshot({ path: `${DIR}/en-${info.project.name}-profile-stage.png` });
  });

  test("dusk rear", async ({ page }, info) => {
    await page.goto("/en/?paint=fjord&trim=bronze&light=dusk&wheel=lattice");
    await waitFor3D(page);
    await page.getByTestId("stage").focus();
    await page.keyboard.press("4");
    await page.waitForTimeout(1600);
    await page.getByTestId("stage").screenshot({ path: `${DIR}/en-${info.project.name}-dusk-rear-stage.png` });
  });
});
