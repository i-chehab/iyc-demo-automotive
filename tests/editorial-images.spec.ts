import { expect, test, type Locator, type Page } from "@playwright/test";
import { trackErrors } from "./helpers";

// Owner-approved AI-generated editorial images (docs/IMAGE_INTEGRATION_REPORT.md) show a different,
// four-door car. They live only in the home page's "Brand campaign" section. Everything that
// identifies or configures ARC-01 (home cover, ARC-01 page and gallery, configurator, OG images)
// uses the model-exact renders, and no text is laid over the campaign images.

const LOCALES = ["en", "ar"] as const;
const COPY = {
  en: { label: /^AI-generated campaign concept — not ARC-01/, alt: /^AI-generated campaign image/, render: /^Computer render of the digital study model/ },
  ar: { label: /^تصوّر حملة مولَّد بالذكاء الاصطناعي — ليس ARC-01/, alt: /^صورة حملة مولَّدة بالذكاء الاصطناعي/, render: /^صورة مُصيَّرة حاسوبيًا/ },
};
const CAMPAIGN = [
  { name: "editorial-campaign-hero", w: 1774, h: 887, widths: [480, 800, 1200, 1600, 1774] },
  { name: "editorial-front-three-quarter", w: 1536, h: 1024, widths: [480, 800, 1200, 1536] },
  { name: "editorial-rear-three-quarter", w: 1536, h: 1024, widths: [480, 800, 1200, 1536] },
];

/**
 * Scroll an image into view, wait for it to decode, and report what the browser picked. naturalWidth
 * of a srcset image is density-corrected, so the chosen file is decoded again on its own to read
 * its real pixel size.
 */
async function decoded(img: Locator) {
  await img.scrollIntoViewIfNeeded();
  return img.evaluate(async (el: HTMLImageElement) => {
    el.loading = "eager";
    await el.decode();
    const probe = new Image();
    probe.src = el.currentSrc;
    await probe.decode();
    return { src: el.currentSrc, nw: probe.naturalWidth, nh: probe.naturalHeight, w: el.getAttribute("width"), h: el.getAttribute("height") };
  });
}

async function neededPx(page: Page, img: Locator) {
  const box = (await img.boundingBox())!;
  return box.width * (await page.evaluate(() => window.devicePixelRatio));
}

const variantWidth = (src: string) => Number(/-(\d+)\.(?:avif|webp)$/.exec(src)?.[1]);

/** The pick must be no smaller than the largest candidate below the need, and no larger than the smallest candidate at or above it. */
function expectSensibleVariant(src: string, need: number, widths: number[]) {
  const w = variantWidth(src);
  expect(widths, src).toContain(w);
  const below = widths.filter((x) => x < need);
  const atOrAbove = widths.filter((x) => x >= need);
  const lo = below.length ? Math.max(...below) : widths[0]!;
  const hi = atOrAbove.length ? Math.min(...atOrAbove) : Math.max(...widths);
  expect(w, `${src} for ${Math.round(need)} px`).toBeGreaterThanOrEqual(lo);
  expect(w, `${src} for ${Math.round(need)} px`).toBeLessThanOrEqual(hi);
}

function watchRequests(page: Page) {
  const urls: string[] = [];
  page.on("request", (r) => urls.push(r.url()));
  return urls;
}

/** Nothing is drawn on top of the image: hit-test a grid of points inside it. */
async function nothingOver(img: Locator) {
  return img.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hits: string[] = [];
    for (const fx of [0.1, 0.3, 0.5, 0.7, 0.9])
      for (const fy of [0.1, 0.5, 0.9]) {
        const top = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
        if (top !== el) hits.push(`${fx},${fy}: ${top?.tagName}.${top?.className}`);
      }
    return hits;
  });
}

test.describe("home cover identifies ARC-01 and shows the model render", () => {
  for (const lang of LOCALES) {
    test(`${lang}: CGI cover, single render preload, no campaign image before scrolling`, async ({ page }) => {
      const errors = trackErrors(page);
      const urls = watchRequests(page);
      await page.goto(`/${lang}/`);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("ARC—01");
      const img = page.locator(".cover__img img");
      const d = await decoded(img);
      expect(d.src).toMatch(/\/images\/campaign\/campaign-hero-\d+\.avif$/);
      expect([d.w, d.h]).toEqual(["2560", "1280"]);
      await expect(page.locator(".cover > .render-note")).toHaveText(COPY[lang].render);
      const preloads = await page.locator('link[rel="preload"][as="image"]').evaluateAll((ls) => ls.map((l) => l.getAttribute("imagesrcset") ?? ""));
      expect(preloads).toHaveLength(1);
      expect(preloads[0]).toContain("/images/campaign/campaign-hero-");
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/images\/campaign\/campaign-hero-\d+\.webp$/);
      await page.waitForLoadState("networkidle");
      // the campaign sits far below the fold and is lazy: nothing editorial loads up front
      expect(urls.filter((u) => u.includes("editorial-"))).toEqual([]);
      expect(urls.filter((u) => u.endsWith(".glb"))).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});

test.describe("home brand campaign: AI-generated imagery kept apart and labelled", () => {
  for (const lang of LOCALES) {
    test(`${lang}: three labelled, uncovered, unmirrored images that decode at a sensible size`, async ({ page }) => {
      const errors = trackErrors(page);
      const urls = watchRequests(page);
      await page.goto(`/${lang}/`);
      const section = page.locator("section.campaign");
      await section.scrollIntoViewIfNeeded();
      await expect(section.getByRole("heading", { level: 2 })).toBeVisible();
      const figures = section.locator("figure");
      await expect(figures).toHaveCount(3);
      for (let k = 0; k < 3; k++) {
        const spec = CAMPAIGN[k]!;
        const fig = figures.nth(k);
        const img = fig.locator("img");
        await expect(img).toHaveAttribute("loading", "lazy"); // before decoded() forces eager
        await expect(img).toHaveAttribute("alt", COPY[lang].alt);
        const d = await decoded(img);
        expect(d.src).toMatch(new RegExp(`/${spec.name}-\\d+\\.avif$`));
        expect([d.w, d.h]).toEqual([String(spec.w), String(spec.h)]);
        expect(d.nw).toBe(variantWidth(d.src));
        expect(d.nh).toBe(Math.round((spec.h * d.nw) / spec.w));
        expectSensibleVariant(d.src, await neededPx(page, img), spec.widths);
        // label sits below the frame, never over the car
        const caption = fig.locator("figcaption .render-note");
        await expect(caption).toHaveText(COPY[lang].label);
        const ib = (await img.boundingBox())!;
        const cb = (await caption.boundingBox())!;
        expect(cb.y, `${spec.name} caption below image`).toBeGreaterThanOrEqual(ib.y + ib.height - 0.5);
        await img.evaluate((el) => el.scrollIntoView({ block: "center" }));
        expect(await nothingOver(img), `${spec.name} overlaid`).toEqual([]);
        const transforms = await img.evaluate((el) => {
          const out: string[] = [];
          for (let n: Element | null = el; n && n.tagName !== "SECTION"; n = n.parentElement) out.push(getComputedStyle(n).transform);
          return out;
        });
        expect(transforms.filter((t) => t !== "none" && !/^matrix\(1, 0, 0, 1, /.test(t)), `${spec.name} mirrored`).toEqual([]);
      }
      // the way to the actual car goes to the model renders
      await expect(section.locator("a.campaign__to-model")).toHaveAttribute("href", `/${lang}/models/arc-01/#gallery`);
      const host = new URL(page.url()).host;
      expect(urls.map((u) => new URL(u).host).filter((h) => h && h !== host)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test("narrow widths: captions clear of the images, native aspect, no overflow", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "narrow-width sweep");
    for (const width of [320, 375, 412]) {
      await page.setViewportSize({ width, height: 800 });
      for (const lang of LOCALES) {
        await page.goto(`/${lang}/`);
        const figures = page.locator("section.campaign figure");
        for (let k = 0; k < 3; k++) {
          const spec = CAMPAIGN[k]!;
          const img = figures.nth(k).locator("img");
          await decoded(img);
          const ib = (await img.boundingBox())!;
          expect(Math.abs(ib.width / ib.height - spec.w / spec.h), `${lang} @${width} ${spec.name} aspect`).toBeLessThan(0.02);
          const cb = (await figures.nth(k).locator("figcaption .render-note").boundingBox())!;
          expect(cb.y, `${lang} @${width} ${spec.name} caption`).toBeGreaterThanOrEqual(ib.y + ib.height - 0.5);
          expect(cb.x + cb.width, `${lang} @${width} caption inside viewport`).toBeLessThanOrEqual(width + 0.5);
          expect(cb.x).toBeGreaterThanOrEqual(-0.5);
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${lang} @${width}`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe("ARC-01 product views use only model renders", () => {
  for (const lang of LOCALES) {
    test(`${lang}: ARC-01 page hero and the seven-frame gallery are renders`, async ({ page }) => {
      const urls = watchRequests(page);
      await page.goto(`/${lang}/models/arc-01/`);
      expect((await decoded(page.locator(".model-hero img"))).src).toMatch(/\/images\/campaign\/front-three-quarter-\d+\.avif$/);
      const names = await page
        .locator(".gallery__slide img")
        .evaluateAll((is) => is.map((i) => (i.getAttribute("src") ?? "").replace(/^.*\/campaign\/|-\d+\.webp$/g, "")));
      expect(names).toEqual(["front-three-quarter", "rear-three-quarter", "side-profile", "wheel-detail", "detail-light", "detail-shoulder", "campaign-hero"]);
      await expect(page.locator(".gallery__caption")).toContainText("01 / 07");
      const srcs = await page.locator("img, source").evaluateAll((els) => els.map((e) => e.getAttribute("src") ?? e.getAttribute("srcset") ?? ""));
      expect(srcs.filter((s) => s.includes("editorial-"))).toEqual([]);
      await page.waitForLoadState("networkidle");
      expect(urls.filter((u) => u.includes("editorial-"))).toEqual([]);
    });
  }
});

test.describe("no editorial image outside the home campaign section", () => {
  const PAGES = ["/models/", "/models/arc-01/", "/design/", "/technology/", "/stories/", "/stories/one-line/", "/stories/light-signature/", "/studio/", "/showroom/", "/configure/?no3d"];
  for (const lang of LOCALES) {
    test(`${lang}: other routes reference and download only original renders`, async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "route sweep runs once");
      for (const path of PAGES) {
        const urls = watchRequests(page);
        await page.goto(`/${lang}${path}`);
        const srcs = await page.locator("img, source").evaluateAll((els) => els.map((e) => e.getAttribute("src") ?? e.getAttribute("srcset") ?? ""));
        expect(srcs.filter((s) => s.includes("editorial-")), `${lang}${path}`).toEqual([]);
        await expect(page.locator('meta[property="og:image"]')).not.toHaveAttribute("content", /editorial-/);
        await page.waitForLoadState("networkidle");
        expect(urls.filter((u) => u.includes("editorial-")), `${lang}${path} downloads`).toEqual([]);
        page.removeAllListeners("request");
      }
      // on the home page itself, editorial images appear only inside the campaign section
      await page.goto(`/${lang}/`);
      const outside = await page.evaluate(() =>
        [...document.querySelectorAll("img, source")]
          .filter((e) => !e.closest("section.campaign"))
          .map((e) => e.getAttribute("src") ?? e.getAttribute("srcset") ?? "")
          .filter((s) => s.includes("editorial-")),
      );
      expect(outside).toEqual([]);
    });
  }
});
