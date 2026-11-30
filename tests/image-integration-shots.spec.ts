import { test, type Page } from "@playwright/test";
import { waitFor3D } from "./helpers";

// Review evidence for the editorial image integration (docs/IMAGE_INTEGRATION_REPORT.md).
// Writes only to screenshots/site/image-integration/ with a SHOT_TAG prefix, so earlier review
// captures (other tags, and screenshots/site, /before, /after) are never overwritten.
//   IMAGE_SHOTS=1 SHOT_TAG=closure pnpm exec playwright test tests/image-integration-shots.spec.ts
const DIR = "screenshots/site/image-integration";
const TAG = process.env.SHOT_TAG ?? "closure";

test.skip(!process.env.IMAGE_SHOTS, "set IMAGE_SHOTS=1 to capture");
test.use({ deviceScaleFactor: 2 });
test.setTimeout(360_000);

/** Decode every image in (or near) the viewport and let reveals finish before capturing. */
async function settle(page: Page) {
  await page.evaluate(async () => {
    document.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
    await Promise.all([...document.images].filter((i) => i.getClientRects().length).map((i) => i.decode().catch(() => undefined)));
  });
  await page.waitForTimeout(1400);
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${DIR}/${TAG}-${name}.jpg`, type: "jpeg", quality: 80 });
}

async function scrollTo(page: Page, selector: string, offset = 0) {
  await page.locator(selector).first().evaluate((el, off) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off), offset);
  await settle(page);
}

test.describe("desktop 1440", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop"));

  test("home cover and brand campaign, EN/AR", async ({ page }) => {
    for (const [lang, n] of [
      ["en", "01"],
      ["ar", "02"],
    ]) {
      await page.goto(`/${lang}/`);
      await settle(page);
      await shot(page, `${n}-${lang}-home-cover-model-render-desktop`);
      await scrollTo(page, ".campaign", 0);
      await shot(page, `${n}-${lang}-home-campaign-wide-desktop`);
      await scrollTo(page, ".campaign__pair", 90);
      await shot(page, `${n}-${lang}-home-campaign-pair-desktop`);
    }
  });

  test("ARC-01 page and configurator use only model renders", async ({ page }) => {
    await page.goto("/en/models/arc-01/");
    await settle(page);
    await shot(page, "03-en-arc01-model-hero-desktop");
    await scrollTo(page, ".gallery__stage", 84);
    await shot(page, "04-en-arc01-gallery-renders-only-desktop");
    await page.goto("/en/configure/?paint=oxide&trim=bronze");
    await waitFor3D(page);
    await page.waitForTimeout(2500);
    await shot(page, "05-en-configurator-3d-untouched-desktop");
  });
});

test.describe("mobile", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "mobile"));

  test("home cover and campaign labels at 320, 375 and 412", async ({ page }) => {
    for (const width of [320, 375, 412]) {
      await page.setViewportSize({ width, height: width === 412 ? 915 : 760 });
      for (const lang of ["en", "ar"]) {
        await page.goto(`/${lang}/`);
        await settle(page);
        await shot(page, `06-${lang}-home-cover-model-render-${width}`);
        await scrollTo(page, ".campaign__wide", 70);
        await shot(page, `07-${lang}-home-campaign-wide-${width}`);
        await scrollTo(page, ".campaign__pair", 70);
        await shot(page, `08-${lang}-home-campaign-pair-${width}`);
      }
    }
  });
});
