import { test, type Page } from "@playwright/test";
import { waitFor3D } from "./helpers";

// Review captures of the finished site into ./screenshots/site (not a pixel-diff suite).
// ./screenshots/before and ./screenshots/after hold the V1 and V2 configurator captures.
const DIR = "screenshots/site";

test.skip(!process.env.SCREENSHOTS, "set SCREENSHOTS=1 to capture");
test.use({ deviceScaleFactor: 2 });
test.setTimeout(360_000); // software WebGL in headless Chromium is slow

/** Load every lazy image and let one-shot reveals finish before capturing. */
async function settle(page: Page) {
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 500) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(40);
  }
  await page.evaluate(async () => {
    document.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
    await Promise.all([...document.images].map((i) => i.decode().catch(() => undefined)));
  });
  await page.waitForTimeout(1200);
}

async function shotAt(page: Page, selector: string, name: string, offset = 0) {
  await page.locator(selector).first().evaluate((el, off) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off), offset);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${DIR}/${name}.jpg`, type: "jpeg", quality: 82 });
}

test.describe("desktop", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop"));

  test("home", async ({ page }) => {
    await page.goto("/en/");
    await settle(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${DIR}/01-en-home-hero.jpg`, type: "jpeg", quality: 82 });
    await shotAt(page, ".range", "02-en-home-range", 60);
    await shotAt(page, ".band", "03-en-home-configure-band", 0);
  });

  test("models and ARC-01", async ({ page }) => {
    await page.goto("/en/models/");
    await settle(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${DIR}/04-en-models.jpg`, type: "jpeg", quality: 82 });
    await page.goto("/en/models/arc-01/");
    await settle(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${DIR}/05-en-arc01-detail.jpg`, type: "jpeg", quality: 82 });
    await shotAt(page, "#gallery", "06-en-arc01-gallery", 70);
    await shotAt(page, ".materials", "07-en-arc01-materials", 70);
  });

  test("configurator", async ({ page }) => {
    await page.goto("/en/configure/?paint=fjord&trim=titanium");
    await waitFor3D(page);
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${DIR}/08-en-configurator.jpg`, type: "jpeg", quality: 82 });
    await page.goto("/ar/configure/?paint=oxide&wheel=lattice&trim=bronze&light=night&view=front");
    await waitFor3D(page);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${DIR}/09-ar-configurator-night.jpg`, type: "jpeg", quality: 82 });
  });

  test("secondary pages", async ({ page }) => {
    for (const [path, name] of [
      ["/en/models/studies/", "10-en-studies"],
      ["/ar/design/", "11-ar-design"],
      ["/en/technology/", "12-en-technology"],
      ["/ar/stories/light-signature/", "13-ar-story"],
      ["/en/showroom/?paint=oxide&trim=bronze", "14-en-showroom"],
    ] as const) {
      await page.goto(path);
      await settle(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${DIR}/${name}.jpg`, type: "jpeg", quality: 82 });
    }
  });
});

test.describe("mobile", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "mobile"));

  test("home, menu and model", async ({ page }) => {
    await page.goto("/ar/");
    await settle(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${DIR}/15-ar-mobile-home.jpg`, type: "jpeg", quality: 82 });
    await page.getByRole("button", { name: "القائمة" }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${DIR}/16-ar-mobile-menu.jpg`, type: "jpeg", quality: 82 });
    await page.goto("/en/models/arc-01/");
    await settle(page);
    await shotAt(page, "#gallery", "17-en-mobile-gallery", 60);
    await page.goto("/en/configure/?paint=chalk&wheel=monolith");
    await waitFor3D(page);
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${DIR}/18-en-mobile-configurator.jpg`, type: "jpeg", quality: 82 });
  });
});
