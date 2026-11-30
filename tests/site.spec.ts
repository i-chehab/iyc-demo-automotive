import { expect, test, type Page } from "@playwright/test";
import { code, trackErrors, waitFor3D } from "./helpers";

// Every page of the static export, per locale.
const PATHS = [
  "/",
  "/models/",
  "/models/arc-01/",
  "/models/studies/",
  "/configure/",
  "/design/",
  "/technology/",
  "/stories/",
  "/stories/one-line/",
  "/stories/light-signature/",
  "/studio/",
  "/showroom/",
];
const LOCALES = ["en", "ar"] as const;

async function overflowX(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/** Scroll through the page so lazy images load, then report any that failed. */
async function brokenImages(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo(0, 0);
  });
  return page.evaluate(async () => {
    const imgs = [...document.querySelectorAll("img")].filter((i) => i.getClientRects().length > 0);
    imgs.forEach((i) => (i.loading = "eager"));
    // wait for each image to settle (load or error), bounded so a stuck request fails instead of hanging
    await Promise.all(
      imgs.map(
        (i) =>
          new Promise<void>((done) => {
            if (i.complete) return done();
            i.addEventListener("load", () => done(), { once: true });
            i.addEventListener("error", () => done(), { once: true });
            setTimeout(done, 10_000);
          }),
      ),
    );
    return imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.currentSrc || i.src);
  });
}

test.describe("routes", () => {
  for (const lang of LOCALES) {
    test(`${lang}: every page loads directly with metadata, assets and no errors`, async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "route sweep runs once; mobile layouts are swept below");
      test.setTimeout(240_000);
      const titles = new Set<string>();
      for (const path of PATHS) {
        const errors = trackErrors(page);
        const failed: string[] = [];
        page.on("requestfailed", (r) => failed.push(r.url()));
        page.on("response", (r) => {
          if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
        });
        const url = `/${lang}${path}${path === "/configure/" ? "?no3d" : ""}`;
        const res = await page.goto(url);
        expect(res?.status(), url).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
        await expect(page.getByRole("heading", { level: 1 }), url).toHaveCount(1);
        const title = await page.title();
        expect(titles.has(title), `duplicate title ${title}`).toBe(false);
        titles.add(title);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${lang}${path.replace(/\//g, "\\/")}$`));
        await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute("href", new RegExp(`/ar${path.replace(/\//g, "\\/")}$`));
        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\.(webp|jpg)$/);
        await expect(page.getByRole("note").first()).toBeVisible(); // fictional-brand disclosure ribbon
        expect(await brokenImages(page), `${url} broken images`).toEqual([]);
        expect(await overflowX(page), `${url} horizontal overflow`).toBeLessThanOrEqual(0);
        expect(failed, `${url} failed requests`).toEqual([]);
        expect(errors, `${url} console errors`).toEqual([]);
        page.removeAllListeners("requestfailed");
        page.removeAllListeners("response");
      }
    });
  }

  test("og:image of each page resolves", async ({ page, request }, info) => {
    test.skip(info.project.name !== "desktop", "asset check runs once");
    for (const path of PATHS) {
      await page.goto(`/en${path}${path === "/configure/" ? "?no3d" : ""}`);
      const og = await page.locator('meta[property="og:image"]').getAttribute("content");
      const res = await request.get(new URL(og!).pathname);
      expect(res.status(), og!).toBe(200);
    }
  });

  test("no page overflows horizontally at 320, 375 and 412 px", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "narrow-width sweep");
    test.setTimeout(300_000);
    for (const width of [320, 375, 412]) {
      await page.setViewportSize({ width, height: 800 });
      for (const lang of LOCALES) {
        for (const path of PATHS) {
          const url = `/${lang}${path}${path === "/configure/" ? "?no3d" : ""}`;
          await page.goto(url);
          expect(await overflowX(page), `${url} @${width}`).toBeLessThanOrEqual(0);
        }
      }
    }
  });
});

test.describe("navigation", () => {
  test("primary navigation reaches every section with an active state", async ({ page }, info) => {
    const mobile = info.project.name === "mobile";
    await page.goto("/en/");
    const items: [string, string][] = [
      ["Models", "/en/models/"],
      ["Design", "/en/design/"],
      ["Technology", "/en/technology/"],
      ["Journal", "/en/stories/"],
      ["Studio", "/en/studio/"],
      ["Showroom", "/en/showroom/"],
    ];
    for (const [name, path] of items) {
      if (mobile) {
        await page.getByRole("button", { name: "Menu" }).click();
        await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
      }
      const nav = page.getByRole("navigation", { name: "Primary" }).filter({ visible: true });
      await nav.getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      if (mobile) await expect(page.locator(".menu-panel")).toBeHidden();
      if (!mobile) await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "page");
    }
    // the detail page keeps its section active
    await page.goto("/en/models/arc-01/");
    if (!mobile) {
      await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Models" })).toHaveAttribute("aria-current", "page");
    }
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Models" })).toHaveAttribute("href", "/en/models/");
  });

  test("mobile menu opens, traps nothing and closes with Escape", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "menu is a mobile control");
    await page.goto("/ar/");
    const btn = page.getByRole("button", { name: "القائمة" });
    await btn.click();
    const panel = page.locator(".menu-panel");
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("link", { name: "صالة العرض" })).toBeVisible();
    // the panel must cover the viewport below the header (regression: it collapsed to a strip)
    const box = (await panel.boundingBox())!;
    expect(box.height).toBeGreaterThan((page.viewportSize()?.height ?? 800) * 0.8);
    await expect(panel.getByRole("link", { name: "خصّص" })).toBeInViewport();
    await expect(panel.getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(btn).toBeFocused();
  });

  test("locale switch keeps the page and the configuration", async ({ page }) => {
    await page.goto("/en/models/arc-01/");
    await expect(page.locator("a.lang").first()).toHaveAttribute("href", "/ar/models/arc-01/");
    await page.locator("a.lang").first().click();
    await expect(page).toHaveURL(/\/ar\/models\/arc-01\/$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.goto("/en/stories/light-signature/");
    await expect(page.locator("a.lang").first()).toHaveAttribute("href", "/ar/stories/light-signature/");
    await page.goto("/en/configure/?no3d&paint=sand&wheel=lattice");
    await expect(page.locator("a.lang").first()).toHaveAttribute("href", "/ar/configure/?paint=sand&wheel=lattice");
    await page.goto("/en/showroom/?paint=oxide");
    await expect(page.locator("a.lang").first()).toHaveAttribute("href", "/ar/showroom/?paint=oxide");
  });

  test("V2 shared links on the homepage forward to the configurator", async ({ page }) => {
    await page.goto("/en/?paint=oxide&light=night");
    await expect(page).toHaveURL(/\/en\/configure\/\?paint=oxide&light=night$/);
    await expect(code(page)).toHaveText("A01-OXD-VAN-GRA-NGT");
  });
});

test.describe("journeys", () => {
  test("discover ARC-01, browse the gallery, pick a paint, take it to the showroom", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/en/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("ARC—01");
    // home does not pull in the 3D model
    let glb = false;
    page.on("request", (r) => {
      if (r.url().endsWith(".glb")) glb = true;
    });
    await page.getByRole("link", { name: "Explore ARC-01" }).first().click();
    await expect(page).toHaveURL(/\/en\/models\/arc-01\/$/);
    expect(glb, "detail page must not load the GLB").toBe(false);

    const gallery = page.getByRole("region", { name: "Gallery: Exterior" });
    await gallery.scrollIntoViewIfNeeded();
    await expect(gallery.locator(".gallery__caption")).toContainText("01 / 07");
    await gallery.getByRole("button", { name: "Next image" }).click();
    await expect(gallery.locator(".gallery__caption")).toContainText("02 / 07");
    await expect(gallery.locator(".gallery__slide:not([hidden]) img")).toHaveAttribute("alt", /Rear three-quarter/);
    await gallery.getByRole("button", { name: "Next image" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(gallery.locator(".gallery__caption")).toContainText("03 / 07");
    await gallery.getByRole("button", { name: /Lattice wheel/ }).click();
    await expect(gallery.locator(".gallery__caption")).toContainText("04 / 07");
    await gallery.getByTestId("gallery-open").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("img")).toHaveAttribute("alt", /Lattice wheel/);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.getByRole("link", { name: "Try it: Oxide" }).click();
    await expect(page).toHaveURL(/\/en\/configure\/\?paint=oxide$/);
    await expect(page.getByRole("radio", { name: /Oxide/ })).toBeChecked();
    await page.locator("label", { hasText: /^Bronze/ }).click();
    await expect(code(page)).toHaveText("A01-OXD-VAN-BRZ-STU");

    await page.getByTestId("to-showroom").click();
    await expect(page).toHaveURL(/\/en\/showroom\/\?paint=oxide&trim=bronze$/);
    await expect(page.getByTestId("showroom-code")).toHaveText("A01-OXD-VAN-BRZ-STU");
    const ext = page.locator('main a[href="https://iyc.global/"]');
    await expect(ext).toHaveAttribute("target", "_blank");
    await expect(ext).toHaveAttribute("rel", /noopener/);
    await expect(page.locator("form")).toHaveCount(0);
    await page.getByRole("link", { name: "Continue configuring" }).click();
    await expect(page).toHaveURL(/\/en\/configure\/\?paint=oxide&trim=bronze$/);
    await expect(code(page)).toHaveText("A01-OXD-VAN-BRZ-STU");
    expect(errors).toEqual([]);
  });

  test("showroom without a configuration offers a way in", async ({ page }) => {
    await page.goto("/ar/showroom/");
    await expect(page.getByTestId("showroom-config")).toHaveAttribute("data-state", "empty");
    await page.getByRole("link", { name: "ابدأ التخصيص" }).click();
    await expect(page).toHaveURL(/\/ar\/configure\/$/);
  });

  test("design-story deep link frames the camera once the model is ready", async ({ page }) => {
    await page.goto("/en/models/arc-01/");
    await page.getByRole("link", { name: "See it at night" }).click();
    await expect(page).toHaveURL(/\/en\/configure\/\?light=night$/); // ?view= is consumed
    await waitFor3D(page);
    await expect(page.locator("figure.viewer")).toHaveAttribute("data-light", "night");
    await expect(page.getByRole("toolbar", { name: "Camera views" }).getByRole("button", { name: /Front/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("journal story leads to its configured view", async ({ page }) => {
    await page.goto("/ar/stories/");
    await page.getByRole("link", { name: /رسم ARC-01 بخطّ واحد/ }).click();
    await expect(page).toHaveURL(/\/ar\/stories\/one-line\/$/);
    await expect(page.locator("blockquote")).toBeVisible();
    await page.getByRole("link", { name: "افتح المنظر الجانبي" }).click();
    await expect(page).toHaveURL(/\/ar\/configure\/\?paint=sand$/);
    await expect(code(page)).toHaveText("A01-SND-VAN-GRA-STU");
  });

  test("model range lists ARC-01 and two labelled studies", async ({ page }) => {
    await page.goto("/en/models/");
    await expect(page.getByRole("heading", { name: "ARC—01" })).toBeVisible();
    await expect(page.getByText("Sketch stage · side elevation only")).toHaveCount(2);
    await page.getByRole("link", { name: /Study 03 · Fieldline/ }).click();
    await expect(page).toHaveURL(/\/en\/models\/studies\/#fieldline$/);
    await expect(page.locator("#fieldline")).toBeInViewport();
  });
});

test.describe("site-wide guarantees", () => {
  test("no third-party requests at runtime", async ({ page }) => {
    const hosts = new Set<string>();
    page.on("request", (r) => hosts.add(new URL(r.url()).host));
    for (const path of ["/en/", "/ar/models/arc-01/", "/en/configure/"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
    }
    const base = new URL(page.url()).host;
    expect([...hosts].filter((h) => h && h !== base)).toEqual([]);
  });

  test("every external link is iyc.global in a new tab", async ({ page }) => {
    for (const path of ["/en/", "/en/showroom/", "/ar/configure/?no3d"]) {
      await page.goto(path);
      const external = await page.$$eval("a[href^='http']", (as) => as.map((a) => [a.getAttribute("href"), a.getAttribute("target"), a.getAttribute("rel") ?? ""]));
      for (const [h, target, rel] of external) {
        expect(h).toBe("https://iyc.global/");
        expect(target).toBe("_blank");
        expect(rel).toContain("noopener");
      }
    }
  });

  test.describe("reduced motion", () => {
    test.use({ contextOptions: { reducedMotion: "reduce" } });
    test("content pages render fully without animation", async ({ page }) => {
      await page.goto("/en/design/");
      await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
      const last = page.locator("[data-reveal]").last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toHaveCSS("opacity", "1");
    });
  });
});
