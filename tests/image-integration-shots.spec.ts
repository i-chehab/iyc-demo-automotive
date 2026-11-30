import { test, type Page } from "@playwright/test";
import { waitFor3D } from "./helpers";

// Review evidence for the editorial image integration (docs/IMAGE_INTEGRATION_REPORT.md).
// Writes only to screenshots/site/image-integration/ so earlier review captures are never touched.
//   IMAGE_SHOTS=1 SHOT_TAG=after  pnpm exec playwright test tests/image-integration-shots.spec.ts
// SHOT_TAG=before against a baseline build captures the comparable "before" frames only.
const DIR = "screenshots/site/image-integration";
const TAG = process.env.SHOT_TAG ?? "after";
const AFTER = TAG === "after";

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

async function shot(page: Page, name: string, fullPage = false) {
  await page.screenshot({ path: `${DIR}/${TAG}-${name}.jpg`, type: "jpeg", quality: 80, fullPage });
}

async function scrollTo(page: Page, selector: string, offset = 0) {
  await page.locator(selector).first().evaluate((el, off) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off), offset);
  await settle(page);
}

async function gallerySlide(page: Page, lang: string, index: number) {
  await page.goto(`/${lang}/models/arc-01/`);
  await page.locator(".gallery__thumbs button").nth(index).click();
  await scrollTo(page, ".gallery__stage", 84); // whole frame, flag and caption below the fixed header
  await settle(page);
}

test.describe("desktop 1440", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop"));

  test("home cover EN/AR", async ({ page }) => {
    for (const [lang, n] of [
      ["en", "01"],
      ["ar", "02"],
    ]) {
      await page.goto(`/${lang}/`);
      await settle(page);
      await shot(page, `${n}-${lang}-home-cover-desktop`);
    }
  });

  test("ARC-01 gallery editorial frames, lightbox and untouched views", async ({ page }) => {
    test.skip(!AFTER, "editorial frames exist only after the integration");
    await gallerySlide(page, "en", 7);
    await shot(page, "05-en-arc01-gallery-editorial-front-desktop");
    await page.getByTestId("gallery-open").click();
    await settle(page);
    await shot(page, "07-en-arc01-lightbox-editorial-front-desktop");
    await page.keyboard.press("Escape");
    await gallerySlide(page, "ar", 8);
    await shot(page, "06-ar-arc01-gallery-editorial-rear-desktop");
    await gallerySlide(page, "en", 0);
    await shot(page, "08-en-arc01-gallery-render-slide1-unchanged-desktop");

    await page.goto("/en/models/arc-01/");
    await settle(page);
    await shot(page, "09-en-arc01-model-hero-unchanged-desktop");
    await page.goto("/en/");
    await scrollTo(page, ".band");
    await shot(page, "10-en-home-band-render-unchanged-desktop");
  });

  test("configurator (untouched interactive 3D view)", async ({ page }) => {
    test.skip(!AFTER, "captured once");
    await page.goto("/en/configure/?paint=oxide&trim=bronze");
    await waitFor3D(page);
    await page.waitForTimeout(2500);
    await shot(page, "11-en-configurator-3d-untouched-desktop");
  });
});

test.describe("mobile", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "mobile"));

  test("home cover EN/AR at 412, 375 and 320", async ({ page }) => {
    for (const width of [412, 375, 320]) {
      await page.setViewportSize({ width, height: width === 412 ? 915 : 760 });
      for (const lang of ["en", "ar"]) {
        await page.goto(`/${lang}/`);
        await settle(page);
        await shot(page, `${width === 412 ? "03" : width === 375 ? "12" : "13"}-${lang}-home-cover-${width}`);
      }
    }
  });

  test("ARC-01 gallery editorial frame", async ({ page }) => {
    test.skip(!AFTER, "editorial frames exist only after the integration");
    await gallerySlide(page, "ar", 7);
    await shot(page, "14-ar-arc01-gallery-editorial-front-412");
    await gallerySlide(page, "en", 8);
    await shot(page, "15-en-arc01-gallery-editorial-rear-412");
  });
});
