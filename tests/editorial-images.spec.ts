import { expect, test, type Locator, type Page } from "@playwright/test";
import { trackErrors } from "./helpers";

// Owner-approved AI-generated editorial concept images (see docs/IMAGE_INTEGRATION_REPORT.md).
// They appear only on the home cover and as two labelled frames at the end of the ARC-01 gallery;
// every model-exact render, the OG image, the GLB and the configurator stay as they were.

const LOCALES = ["en", "ar"] as const;
const LABEL = {
  en: { cover: /AI-generated concept image/, flag: "AI-generated concept", alt: /^AI-generated concept image/ },
  ar: { cover: /مولَّدة بالذكاء الاصطناعي/, flag: "تصوّر مولَّد بالذكاء الاصطناعي", alt: /^صورة مفاهيمية مولَّدة بالذكاء الاصطناعي/ },
};
const HERO_WIDTHS = [480, 800, 1200, 1600, 1774];
const GALLERY_WIDTHS = [480, 800, 1200, 1536];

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

/** Rendered px the image needs: CSS width x DPR. */
async function neededPx(page: Page, img: Locator) {
  const box = (await img.boundingBox())!;
  const dpr = await page.evaluate(() => window.devicePixelRatio);
  return box.width * dpr;
}

function variantWidth(src: string) {
  return Number(/-(\d+)\.(?:avif|webp)$/.exec(src)?.[1]);
}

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

test.describe("home cover: AI-generated editorial concept", () => {
  for (const lang of LOCALES) {
    test(`${lang}: decodes the AVIF editorial hero, labels it and keeps the render as OG image`, async ({ page }) => {
      const errors = trackErrors(page);
      const urls = watchRequests(page);
      const failed: string[] = [];
      page.on("response", (r) => {
        if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
      });
      await page.goto(`/${lang}/`);
      const img = page.locator(".cover__img img");
      await expect(img).toHaveAttribute("loading", "eager");
      const d = await decoded(img);
      expect(d.src).toMatch(/\/images\/campaign\/editorial-campaign-hero-\d+\.avif$/);
      expect(d.nw).toBe(variantWidth(d.src));
      expect([d.w, d.h]).toEqual(["1774", "887"]); // intrinsic size, no layout shift
      expectSensibleVariant(d.src, await neededPx(page, img), HERO_WIDTHS);
      expect(d.nh).toBe(Math.round((887 * d.nw) / 1774));
      await expect(img).toHaveAttribute("alt", LABEL[lang].alt);
      await expect(img).toHaveAttribute("fetchpriority", "high");

      // in-context label, both languages, inside the viewport
      const note = page.locator(".cover > .render-note");
      await expect(note).toHaveText(LABEL[lang].cover);
      await expect(note).toBeInViewport();

      // only the visible hero is preloaded, and it is the editorial one
      const preloads = await page.locator('link[rel="preload"][as="image"]').evaluateAll((ls) =>
        ls.map((l) => l.getAttribute("imagesrcset") ?? l.getAttribute("href") ?? ""),
      );
      expect(preloads).toHaveLength(1);
      expect(preloads[0]).toContain("editorial-campaign-hero-");

      // social preview stays the model-exact render
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/images\/campaign\/campaign-hero-\d+\.webp$/);

      // the CGI hero is not downloaded on the home page, no 3D, no remote hosts
      await page.waitForLoadState("networkidle");
      expect(urls.filter((u) => /\/campaign-hero-\d+\./.test(u) && !u.includes("editorial-"))).toEqual([]);
      expect(urls.filter((u) => u.endsWith(".glb"))).toEqual([]);
      const host = new URL(page.url()).host;
      expect(urls.map((u) => new URL(u).host).filter((h) => h && h !== host)).toEqual([]);
      // at most one hero variant per format family (no duplicate transfers)
      expect(urls.filter((u) => u.includes("editorial-campaign-hero-")).length).toBe(1);
      expect(failed).toEqual([]);
      expect(errors).toEqual([]);
    });

    test(`${lang}: the product is not mirrored in RTL and the cover does not shift`, async ({ page }) => {
      await page.addInitScript(() => {
        (window as unknown as { __cls: number }).__cls = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
            if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(`/${lang}/`);
      const img = page.locator(".cover__img img");
      await decoded(img);
      const transforms = await img.evaluate((el) => {
        const out: string[] = [];
        for (let n: Element | null = el; n; n = n.parentElement) out.push(getComputedStyle(n).transform);
        return out;
      });
      expect(transforms.every((t) => t === "none")).toBe(true);
      await page.waitForTimeout(800);
      const shiftsInCover = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
      expect(shiftsInCover).toBeLessThan(0.1);
    });
  }

  test("narrow widths keep the whole cover visible, labelled and free of overflow", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "narrow-width sweep");
    for (const width of [320, 375, 412]) {
      await page.setViewportSize({ width, height: 800 });
      for (const lang of LOCALES) {
        await page.goto(`/${lang}/`);
        const img = page.locator(".cover__img img");
        const d = await decoded(img);
        expect(d.src, `${lang} @${width}`).toContain("editorial-campaign-hero-");
        expectSensibleVariant(d.src, await neededPx(page, img), HERO_WIDTHS);
        const box = (await img.boundingBox())!;
        // 3:2 frame with a 90% focal point keeps the whole car (x 477–1648 of 1774) in view
        expect(Math.abs(box.width / box.height - 3 / 2), `${lang} @${width} 3:2 crop`).toBeLessThan(0.02);
        await expect(img).toHaveCSS("object-position", "90% 50%");
        await expect(page.locator(".cover > .render-note")).toBeInViewport();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${lang} @${width}`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe("ARC-01 gallery: two labelled editorial frames after the renders", () => {
  for (const lang of LOCALES) {
    test(`${lang}: renders stay first, editorial frames load only when shown and are labelled`, async ({ page }) => {
      const errors = trackErrors(page);
      const urls = watchRequests(page);
      await page.goto(`/${lang}/models/arc-01/`);

      // model hero is still the model-exact render
      const hero = page.locator(".model-hero img");
      expect((await decoded(hero)).src).toMatch(/\/images\/campaign\/front-three-quarter-\d+\.avif$/);

      const gallery = page.locator(".gallery");
      await gallery.scrollIntoViewIfNeeded();
      const slides = gallery.locator(".gallery__slide");
      await expect(slides).toHaveCount(9);
      const names = await slides.locator("img").evaluateAll((is) => is.map((i) => (i.getAttribute("src") ?? "").replace(/^.*\/campaign\/|-\d+\.webp$/g, "")));
      expect(names).toEqual([
        "front-three-quarter",
        "rear-three-quarter",
        "side-profile",
        "wheel-detail",
        "detail-light",
        "detail-shoulder",
        "campaign-hero",
        "editorial-front-three-quarter",
        "editorial-rear-three-quarter",
      ]);
      // only the 7 render slides are unflagged
      await expect(gallery.locator(".gallery__flag")).toHaveCount(2);

      // hidden editorial slides are not fetched at full size before they are shown (thumbnails are 480w)
      await page.waitForLoadState("networkidle");
      const bigEditorial = () => urls.filter((u) => /editorial-(front|rear)-three-quarter-(800|1200|1536)\./.test(u));
      expect(bigEditorial()).toEqual([]);

      for (const [k, file] of [
        [7, "editorial-front-three-quarter"],
        [8, "editorial-rear-three-quarter"],
      ] as const) {
        await gallery.locator(".gallery__thumbs button").nth(k).click();
        await expect(gallery.locator(".gallery__caption")).toContainText(`0${k + 1} / 09`);
        await expect(gallery.locator(".gallery__caption")).toContainText(LABEL[lang].flag);
        const slide = gallery.locator(".gallery__slide:not([hidden])");
        const img = slide.locator("img");
        await expect(img).toHaveAttribute("loading", "lazy"); // before decoded() forces eager
        const d = await decoded(img);
        expect(d.src).toMatch(new RegExp(`/${file}-\\d+\\.avif$`));
        expect([d.w, d.h]).toEqual(["1536", "1024"]);
        expect(d.nw).toBe(variantWidth(d.src));
        expectSensibleVariant(d.src, await neededPx(page, img), GALLERY_WIDTHS);
        await expect(img).toHaveAttribute("alt", LABEL[lang].alt);
        await expect(slide.locator(".gallery__flag")).toHaveText(LABEL[lang].flag);
        await expect(slide.locator(".gallery__flag")).toBeVisible();
        const t = await img.evaluate((el) => getComputedStyle(el).transform);
        expect(t).toBe("none");
      }
      expect(bigEditorial().length).toBeGreaterThan(0);

      // lightbox shows the same labelled frame
      await gallery.getByTestId("gallery-open").click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.locator("img")).toHaveAttribute("alt", LABEL[lang].alt);
      await expect(dialog.locator(".lightbox__caption")).toContainText(LABEL[lang].flag);
      await page.keyboard.press("Escape");

      // section-level explanation of the identity differences
      await expect(page.locator("#gallery .fine").last()).toContainText(lang === "en" ? "four-door" : "بأربعة أبواب");

      expect(urls.filter((u) => u.endsWith(".glb"))).toEqual([]);
      const host = new URL(page.url()).host;
      expect(urls.map((u) => new URL(u).host).filter((h) => h && h !== host)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});

test.describe("hero preload does not leak through route prefetch", () => {
  // The home hero's preload must not ride along in the RSC prefetch payload of "/" and make every
  // other page download an image it never shows.
  for (const lang of LOCALES) {
    test(`${lang}: pages that do not show the editorial cover never download it`, async ({ page }) => {
      for (const path of ["/showroom/", "/models/arc-01/", "/design/", "/studio/"]) {
        const urls = watchRequests(page);
        await page.goto(`/${lang}${path}`);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(500);
        expect(urls.filter((u) => u.includes("editorial-campaign-hero-")), `${lang}${path}`).toEqual([]);
        page.removeAllListeners("request");
      }
    });
  }
});

test.describe("preserved model-exact placements", () => {
  // No editorial image anywhere except the home cover and the ARC-01 gallery.
  const PAGES = ["/models/", "/design/", "/technology/", "/stories/", "/stories/one-line/", "/stories/light-signature/", "/studio/", "/showroom/", "/configure/?no3d"];
  for (const lang of LOCALES) {
    test(`${lang}: other routes use only the original renders`, async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "route sweep runs once");
      for (const path of PAGES) {
        await page.goto(`/${lang}${path}`);
        const srcs = await page.locator("img, source").evaluateAll((els) =>
          els.map((e) => e.getAttribute("src") ?? e.getAttribute("srcset") ?? ""),
        );
        expect(srcs.filter((s) => s.includes("editorial-")), `${lang}${path}`).toEqual([]);
        await expect(page.locator('meta[property="og:image"]')).not.toHaveAttribute("content", /editorial-/);
      }
      // the showroom keeps the CGI campaign render, the home band keeps the CGI rear three-quarter
      await page.goto(`/${lang}/showroom/`);
      await expect(page.locator('img[src*="/campaign-hero-"]').first()).toHaveAttribute("src", /\/images\/campaign\/campaign-hero-/);
      await page.goto(`/${lang}/`);
      await expect(page.locator(".band__media img")).toHaveAttribute("src", /\/images\/campaign\/rear-three-quarter-/);
      await expect(page.locator(".model-card--hero img")).toHaveAttribute("src", /\/images\/campaign\/front-three-quarter-/);
    });
  }
});
