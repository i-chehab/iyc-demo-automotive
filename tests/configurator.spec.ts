import { expect, test } from "@playwright/test";
import { code, trackErrors, waitFor3D } from "./helpers";

test.describe("configurator (EN)", () => {
  test("loads the 3D model and every option updates model, summary and URL", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/en/configure/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("ARC—01");
    await expect(page.getByRole("note").first()).toContainText("IYC concept demo");
    await waitFor3D(page);
    await expect(code(page)).toHaveText("A01-BAS-VAN-GRA-STU");
    // only the selected rim design is visible on the loaded model
    await expect(page.getByTestId("stage")).toHaveAttribute("data-rims", "Rim_Vane");

    await page.locator("label", { hasText: "Oxide" }).click();
    await page.locator("label", { hasText: "Lattice" }).click();
    await page.locator("label", { hasText: "Bronze" }).click();
    await page.locator("label", { hasText: "Night" }).click();

    await expect(code(page)).toHaveText("A01-OXD-LAT-BRZ-NGT");
    await expect(page.getByTestId("stage")).toHaveAttribute("data-rims", "Rim_Lattice");
    await expect(page.locator("figure.viewer")).toHaveAttribute("data-light", "night");
    await expect(page.getByTestId("summary")).toContainText("Oxide — Metallic iron red");
    await expect(page.locator("#viewer-caption")).toContainText("Oxide with Lattice wheels and Bronze trim, Night lighting");
    expect(new URL(page.url()).searchParams.get("paint")).toBe("oxide");
    expect(new URL(page.url()).searchParams.get("wheel")).toBe("lattice");

    await page.getByRole("button", { name: "Reset configuration" }).click();
    await expect(code(page)).toHaveText("A01-BAS-VAN-GRA-STU");
    expect(new URL(page.url()).search).toBe("");
    await expect(page.getByRole("button", { name: "Reset configuration" })).toBeDisabled();
    expect(errors).toEqual([]);
  });

  test("camera presets, keyboard orbit and reset view", async ({ page }) => {
    await page.goto("/en/configure/");
    await waitFor3D(page);
    const stage = page.getByTestId("stage");
    const views = page.getByRole("toolbar", { name: "Camera views" });

    await views.getByRole("button", { name: /Profile/ }).click();
    await expect(views.getByRole("button", { name: /Profile/ })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => Number(await stage.getAttribute("data-azimuth"))).toBe(0);

    await stage.focus();
    const before = Number(await stage.getAttribute("data-azimuth"));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => Number(await stage.getAttribute("data-azimuth"))).not.toBe(before);
    await expect(views.getByRole("button", { name: /Profile/ })).toHaveAttribute("aria-pressed", "false");

    await page.keyboard.press("4");
    await expect(views.getByRole("button", { name: /Rear/ })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("0");
    await expect(views.getByRole("button", { name: /Three-quarter/ })).toHaveAttribute("aria-pressed", "true");

    // pointer orbit on the canvas
    const box = (await stage.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(views.getByRole("button", { name: /Three-quarter/ })).toHaveAttribute("aria-pressed", "false");
  });

  test("shared link restores a configuration", async ({ page }) => {
    await page.goto("/en/configure/?paint=fjord&wheel=monolith&trim=titanium&light=dusk");
    await expect(code(page)).toHaveText("A01-FJD-MON-TIT-DSK");
    await expect(page.getByRole("radio", { name: /Fjord/ })).toBeChecked();
    // regression: options restored before the GLB arrives must reach the loaded meshes
    await waitFor3D(page);
    await expect(page.getByTestId("stage")).toHaveAttribute("data-rims", "Rim_Monolith");
    await expect(page.locator("figure.viewer")).toHaveAttribute("data-light", "dusk");
    // regression: hydration must not strip the shared parameters from the address bar
    const params = new URL(page.url()).searchParams;
    expect([params.get("paint"), params.get("wheel"), params.get("trim"), params.get("light")]).toEqual([
      "fjord",
      "monolith",
      "titanium",
      "dusk",
    ]);
  });

  test("every wheel, trim, light and camera state applies", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/en/configure/");
    await waitFor3D(page);
    const stage = page.getByTestId("stage");
    const rims = { Monolith: "Rim_Monolith", Vane: "Rim_Vane", Lattice: "Rim_Lattice" } as const;
    for (const [name, mesh] of Object.entries(rims)) {
      await page.locator("label", { hasText: new RegExp(`^${name}`) }).click();
      await expect(stage).toHaveAttribute("data-rims", mesh);
    }
    for (const [name, c] of [["Graphite", "GRA"], ["Bronze", "BRZ"], ["Titanium", "TIT"]] as const) {
      await page.locator("label", { hasText: new RegExp(`^${name}`) }).click();
      await expect(code(page)).toContainText(`-${c}-`);
    }
    for (const [name, attr] of [["Dusk", "dusk"], ["Night", "night"], ["Studio", "studio"]] as const) {
      await page.locator("label", { hasText: new RegExp(`^${name}`) }).click();
      await expect(page.locator("figure.viewer")).toHaveAttribute("data-light", attr);
    }
    const views = page.getByRole("toolbar", { name: "Camera views" });
    for (const name of ["Profile", "Front", "Rear", "Three-quarter"]) {
      await views.getByRole("button", { name: new RegExp(name) }).click();
      await expect(views.getByRole("button", { name: new RegExp(name) })).toHaveAttribute("aria-pressed", "true");
    }
    await stage.focus();
    for (const key of ["5", "6"]) {
      await page.keyboard.press(key);
      await expect(views.getByRole("button", { pressed: true })).toHaveCount(1);
    }
    expect(new URL(page.url()).searchParams.get("trim")).toBe("titanium");
    expect(new URL(page.url()).searchParams.get("wheel")).toBe("lattice");
    expect(errors).toEqual([]);
  });

  test("story close-ups open the matching configuration", async ({ page }) => {
    await page.goto("/en/configure/");
    await waitFor3D(page);
    await expect(page.getByRole("img", { name: /front three-quarter in a dark studio/ })).toBeAttached();
    await page.getByRole("button", { name: "Show this wheel" }).click();
    await expect(code(page)).toHaveText("A01-CHK-MON-TIT-STU");
    await expect(page.getByTestId("stage")).toHaveAttribute("data-rims", "Rim_Monolith");
    await expect(page.getByRole("toolbar", { name: "Camera views" }).getByRole("button", { name: /Wheel/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("story CTA frames the studio", async ({ page }) => {
    await page.goto("/en/configure/");
    await waitFor3D(page);
    await page.getByRole("button", { name: "Switch to night" }).click();
    await expect(page.locator("figure.viewer")).toHaveAttribute("data-light", "night");
    await expect(page.getByRole("toolbar", { name: "Camera views" }).getByRole("button", { name: /Front/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("stage")).toBeFocused();
  });

  test("inquiry CTAs link to iyc.global without a fake submission", async ({ page }) => {
    await page.goto("/en/configure/");
    // summary CTA, inquiry section CTA, footer link
    const ctas = page.locator('a[href="https://iyc.global/"]');
    await expect(ctas).toHaveCount(3);
    for (const a of await ctas.all()) {
      await expect(a).toHaveAttribute("target", "_blank");
      await expect(a).toHaveAttribute("rel", /noopener/);
    }
    await expect(page.locator("form")).toHaveCount(0);
  });

  test("metadata and social preview", async ({ page, request }) => {
    await page.goto("/en/configure/");
    await expect(page).toHaveTitle(/ARC-01/);
    const og = page.locator('meta[property="og:image"]');
    await expect(og).toHaveAttribute("content", /og-image\.jpg/);
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveCount(1);
    const img = await request.get("/images/og-image.jpg");
    expect(img.status()).toBe(200);
  });
});

test.describe("Arabic / RTL", () => {
  test("RTL layout with Arabic content and working options", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/ar/configure/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("دراسةٌ في خطٍّ واحدٍ متّصل");
    await page.locator("label", { hasText: "أكسيد" }).click();
    await page.locator("label", { hasText: "ليل" }).click();
    await expect(code(page)).toHaveText("A01-OXD-VAN-GRA-NGT");
    await expect(page.getByTestId("summary")).toContainText("أحمر حديدي معدني");
    // the summary sits on the left in RTL when side-by-side, i.e. mirrored
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      const stage = (await page.getByTestId("stage").boundingBox())!;
      const panel = (await page.getByTestId("summary").boundingBox())!;
      expect(panel.x).toBeLessThan(stage.x);
    }
    const lang = page.locator("a.lang").first();
    await expect(lang).toHaveAttribute("href", "/en/configure/?paint=oxide&light=night");
    expect(errors).toEqual([]);
  });
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("motion preference is honoured", async ({ page }) => {
    await page.goto("/en/configure/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    await waitFor3D(page);
    const stage = page.getByTestId("stage");
    await page.getByRole("toolbar", { name: "Camera views" }).getByRole("button", { name: /Profile/ }).click();
    // camera jumps instantly instead of tweening
    await expect.poll(async () => Number(await stage.getAttribute("data-azimuth")), { timeout: 1500 }).toBe(0);
    await page.locator("#notes").scrollIntoViewIfNeeded();
    await expect(page.locator(".chapter").first()).toHaveCSS("opacity", "1");
  });
});

test.describe("layout", () => {
  test("no horizontal overflow, all sections present", async ({ page }) => {
    for (const lang of ["en", "ar"]) {
      await page.goto(`/${lang}/configure/`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${lang} horizontal overflow`).toBeLessThanOrEqual(0);
      // V2's "process" section now lives on /technology/ (covered in site.spec.ts)
      for (const id of ["studio", "notes", "inquire"]) await expect(page.locator(`#${id}`)).toBeAttached();
    }
  });
});
