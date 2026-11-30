# Image integration report — owner-approved AI-generated editorial concepts

**Status: ready for owner review.** Not merged, deployed, published or approved for release. Indexing stays off (`noindex` on every page, unchanged).

| | |
| --- | --- |
| Repository | `i-chehab/iyc-demo-automotive` (remote verified) |
| Baseline | `83149a4eaa126737cde4bdb7fff5a186c1a07b3b` (tip of `claude/ecstatic-ritchie-mhzl8z`, unchanged) |
| Integration branch | `claude/ostrel-image-integration-wdcz4p`, fast-forwarded from `aa092d0` (an ancestor of the baseline, with no commits of its own) to the baseline, then this work |
| Date | 2026-11-30 |

## 1. Source acquisition and verification

The owner uploaded `OSTREL_Images.zip` to the session. It was not named `OSTREL_Images(1).zip`, but every PNG inside matches the required inventory byte for byte.

- Archive SHA-256 `9a643e7d4f23b3651cde2e5ec05664cbf2d475bedbc60a196070b35cef29b886`, 5,184,919 bytes.
- Three flat regular-file entries. No directories, symlinks, path traversal or unexpected entries (checked with `unzip -Z -l` before extraction).
- Extracted to a session-only directory. Each PNG passed `PIL.Image.verify()` and a full decode.

| Source | Native size | SHA-256 | Match |
| --- | --- | --- | --- |
| `campaign-hero.png` | 1774 × 887, 8-bit RGB | `b50e357c76cd2903185ec9b1ee63a8d107801128a4afe02a44c4083cd56916e2` | ✔ |
| `front-three-quarter.png` | 1536 × 1024, 8-bit RGB | `21dd2a503d2346f200ff445b8423c0073fbef47c406cbba8330d3534dcbda9a0` | ✔ |
| `rear-three-quarter.png` | 1536 × 1024, 8-bit RGB | `61e954b93ecd703ae2b4364218637e74fd378cd5e92f66e3c14dd1cc83b5d073` | ✔ |

Provenance as reported by the owner: ChatGPT image generation, generation date 2026-11-30. No prompt, settings or account record was supplied, and neither could be verified here. See `ASSET_LICENSES.md`.

The PNG originals are **not committed** and not publicly served. They were staged in the git-ignored `editorial-src/` for encoding only.

## 2. Fidelity check against ARC-01 — material identity mismatch

The images were compared with the committed renders of `public/models/arc01.glb`, the side elevation `public/drawings/arc01-side.svg` and the options in `lib/options.ts`.

| Aspect | Modelled ARC-01 | Editorial images |
| --- | --- | --- |
| Body | Two-door, two-seat coupé; long bonnet, glasshouse set well back | **Four-door** fastback (rear door and handle visible in the hero and rear views); cabin further forward |
| Front lamps | Split slim lamps | Continuous full-width light bar |
| Rear lamps | Rear light bar | Full-width red bar (similar idea, different form) |
| Wheels | Monolith / Vane / Lattice | Multi-blade turbine wheel matching none of them |
| Paint | Basalt, Chalk, Oxide, Fjord, Sand | Pale silver/champagne, inside no swatch |
| Environment | Brief: dark gallery (hero), pale cyclorama (front), dusk hall (rear) | All three: dark gallery with warm light slots |
| Badges | None | Small generic emblems on bonnet, boot lid and wheel centres. No real marque recognised visually; no trademark search made |
| Cabin | None modelled | Dark tinted glass only. Not used or presented as cabin imagery |

**Consequences.**

- None of the three images is labelled as ARC-01 as modelled, or as any selectable configuration.
- Every verified render stays in place: the model hero, all 7 gallery renders, the OG images, the showroom image, the home configure band and the model card.
- The editorial images use distinct `editorial-*` keys, so no model-exact asset key was reused or replaced.
- They do **not** fulfil any shot in `docs/IMAGE_BRIEFS.md`. They are below the brief's sizes (2560 × 1280 and 1800 × 1200), and the brief's binding requirement (exact ARC-01 silhouette) is not met.

## 3. Source → destination → route

| Source | Manifest key / files | Route · component | How it is labelled |
| --- | --- | --- | --- |
| `campaign-hero.png` | `editorial-campaign-hero` → `public/images/campaign/editorial-campaign-hero-{480,800,1200,1600,1774}.{avif,webp}` | `/en/`, `/ar/` · `app/[lang]/page.tsx` cover (`.cover__img--editorial`, the page's LCP image, `priority`) | Cover note (EN/AR, on a dark backing): "AI-generated concept image — not a photograph, not an exact render of ARC-01, not client work". Alt text says it is an AI-generated concept and not the modelled ARC-01 |
| `front-three-quarter.png` | `editorial-front-three-quarter` → `…-{480,800,1200,1536}.{avif,webp}` | `/en/models/arc-01/`, `/ar/models/arc-01/` · gallery frame **08 / 09** (`components/site/Gallery.tsx`, lazy) | In-image flag "AI-generated concept" / «تصوّر مولَّد بالذكاء الاصطناعي»; caption "… · not the modelled ARC-01"; section note explaining the differences; alt text |
| `rear-three-quarter.png` | `editorial-rear-three-quarter` → `…-{480,800,1200,1536}.{avif,webp}` | Same gallery, frame **09 / 09** | As above |

**Unchanged and verified by tests:**

- OG / Twitter image on every route (still the CGI `campaign-hero` or the page's own render).
- `/showroom/` (CGI `campaign-hero`), the ARC-01 model hero (CGI `front-three-quarter`), the home model card and configure band.
- The GLB, profile drawings, configurator, share links, no-WebGL fallback, all other routes and every V1/V2 fallback asset.

All three inputs are in use. None was withheld.

## 4. Derivatives, crops and focal points

Encoded with `scripts/encode_images.py --editorial` (Pillow 13.0.0, libavif 1.4.2, libwebp 1.6.0). The settings match the existing renders: AVIF q58 speed 6, WebP q80 method 6, Lanczos downscale. Widths are the existing breakpoints below native size, plus native. **Nothing is enlarged.** All 26 files decode at the listed sizes (910,682 bytes in total).

| Key | Width (AVIF / WebP bytes) |
| --- | --- |
| `editorial-campaign-hero` (2:1) | 480 (6,375 / 8,738) · 800 (14,107 / 18,330) · 1200 (26,238 / 35,254) · 1600 (40,631 / 53,470) · 1774 native (47,972 / 61,512) |
| `editorial-front-three-quarter` (3:2) | 480 (10,110 / 14,142) · 800 (22,808 / 31,022) · 1200 (42,557 / 56,234) · 1536 native (59,642 / 78,684) |
| `editorial-rear-three-quarter` (3:2) | 480 (8,741 / 12,630) · 800 (19,888 / 27,436) · 1200 (37,322 / 51,124) · 1536 native (53,335 / 72,380) |

**Resolution limit.** The CGI hero went up to 2400 px; the editorial hero stops at 1774 px. A 1440 px desktop at DPR 2 (or any viewport wider than 1774 CSS px at DPR 1) gets an image softer than the old render. The gallery frames stop at 1536 px (the old renders reached 1800 px).

**Crops.** No pixels were cropped in the files; framing is done with CSS only.

- **Home cover, desktop:** full-bleed `object-fit: cover`, existing `62% 50%` focal point. At 1440 × 900 and 1920 × 1080 the whole car and both wheels stay visible, and the vertical light slot on the right is trimmed.
- **Home cover, ≤ 760 px:** the frame for this image changes from 4:3 to **3:2**, with focal point **`90% 50%`**. Measured from the source, the car spans x 477–1648 of 1774 px. A 4:3 crop is 1183 px wide and would leave only 12 px of slack, so the existing `60%` focal point cut off the rear wheel (seen in a first capture). The 3:2 frame (1330 px) at 90% shows x ≈ 397–1727, keeping the whole car with about 80 px margin. The mobile shade height follows (`66.667vw`). The 320, 375 and 412 px captures show the whole car.
- **Gallery:** the existing 3:2 frame equals the native 3:2, so nothing is cropped. The lightbox uses `contain`.
- **RTL:** images are never mirrored (tested: computed transform `none` on the image and all its ancestors). Only the shade gradient and label position follow the reading direction.

## 5. Contrast adjustments (cover only)

On this image the silver bonnet sits under the "ARC—01" wordmark, and a lit wall sits under the cover note. Three CSS changes apply to the editorial cover only (`.cover__img--editorial` ~ …):

1. a deeper inline-start shade (`0.74 → 0.5 at 34% → 0 at 64%`, previously `0.45 → 0 at 50%`), mirrored in RTL;
2. a `rgb(10 10 12 / 0.72)` backing behind the AI label;
3. full-tone `--on-night` for the cover kicker.

**Method.** Cover text was made transparent (backgrounds kept), the cover captured, and the 95th-percentile and median background luminance taken inside each text box. Each was compared with the element's computed text colour using the WCAG formula. The same script ran against the baseline build and this build, with reduced motion, in Chromium. p95 is a deliberately harsh worst case: the brightest 5% of pixels behind the text.

| Element | Baseline (CGI) p95 / median | Editorial p95 / median |
| --- | --- | --- |
| AI / render note, desktop 1440 EN | 11.74 / 12.16 | 11.39 / 16.09 |
| AI / render note, 1920 EN | 12.08 / 12.29 | 8.73 / 16.09 (1.30 before the backing was added) |
| AI / render note, 412 / 320 AR | 1.12 / 10.18 · 1.21 / 10.03 | 15.80 / 16.00 · 14.73 / 15.90 |
| Kicker, 1440 EN / AR | 5.35 / 5.56 · 7.52 / 7.61 | 14.91 / 15.46 · 9.28 / 15.24 |
| Kicker, 1920 AR | 7.52 / 7.57 | **5.97 / 7.05** (slightly lower; still > 4.5) |
| "ARC—01" wordmark, 1440 EN / AR | 1.29 / 3.02 · 1.30 / 15.22 | 2.40 / 9.44 · 3.14 / 10.36 |
| "ARC—01" wordmark, 1920 EN / AR | 1.81 / 4.79 · 1.41 / 2.65 | 2.96 / 14.19 · 2.77 / 11.24 |
| Headline, 1440 EN / AR | 3.84 / 13.15 · 2.42 / 5.41 | 12.31 / 15.10 · 11.88 / 14.03 |
| Lede, 1440 EN / AR | 8.41 / 11.14 · 8.06 / 13.14 | 11.96 / 12.68 · 12.19 / 12.99 |
| Mobile wordmark / headline / lede | ≥ 10.08 | ≥ 12.66 |

**Remaining exceptions.**

- The giant wordmark still crosses the bonnet highlight on desktop. Its worst-case p95 is 2.4–3.1, which is better than the baseline's 1.3–1.8 (where the light slot ran behind it), and its median is ≥ 9.4.
- The wordmark also hides part of the front light bar on desktop EN. This is an art-direction choice for the owner.
- At 320 px the three-line AI label overlaps the car's roofline slightly.

## 6. Delivery and performance

- **Loading.** Explicit `width`/`height` on every image. The home cover is `eager`, `fetchpriority="high"` and preloaded (one AVIF `imagesrcset` preload, the only image preload on the page; tested). Gallery frames, thumbnails and the lightbox are `lazy`, and hidden frames are not fetched at full size until shown (tested). No art-direction `<source media>` alternatives exist, so none are preloaded. Each locale is a separate page, so no hidden locale is preloaded.
- **Preload leak fixed (`components/Picture.tsx`, new `components/HeroPreload.tsx`).** `Picture` used to call `ReactDOM.preload()` from a server component. That also wrote an image hint into the route's RSC prefetch payload, so every page that prefetched `/` (header logo, breadcrumbs) or `/design/`, `/technology/` or `/models/arc-01/` downloaded those pages' hero images. This already happened in the baseline. It was found here because, with the new hero, `/showroom/` and `/models/arc-01/` downloaded the editorial cover (+40 KiB) without showing it.
  - A first attempt, rendering a `<link rel="preload">` element, still produced the hint and added a duplicate preload, so it was reverted.
  - The fix calls `preload()` from a tiny client component. The HTML `<head>` still gets the same single preload, but no RSC payload carries an image hint any more (`grep ':HL["/images' out/**/*.txt` → 0 files). A regression test covers four routes per locale.
- **Build budget** (`scripts/measure_budget.py`, gzip -9, KiB). JS +0.1 on every route (the client preload component). CSS +0.2. HTML +0.2 (home) and +1.4 (ARC-01: two slides and the note). The home preloaded hero (1600w AVIF) is 39.7 vs 19.6.
- **Wire transfer** (`scripts/measure_transfer.mjs`, CDP `encodedDataLength`, cache disabled, both builds served by `serve-static.mjs`, same Chromium). In KiB. "Initial" = load and network idle, no scrolling. "Scrolled" = after scrolling to the bottom.

| Page | Viewport | Initial before → after (images) | Scrolled before → after (images) |
| --- | --- | --- | --- |
| `/en/` | 1440 × 900, DPR 1 | 587.8 → 571.2 (72.7 → 54.8) | 687.2 → 653.4 (153.7 → 118.7) |
| `/ar/` | 1440 × 900 | 595.3 → 579.0 (72.7 → 54.8) | 696.6 → 663.1 |
| `/en/models/arc-01/` | 1440 × 900 | 591.0 → 554.3 (72.7 → 34.4) | 707.7 → 677.0 |
| `/en/showroom/` | 1440 × 900 | 532.7 → 514.6 (38.8 → 20.4) | 576.5 → 539.7 |
| `/en/` | 412 × 915, DPR 2.625 | 502.5 → 515.7 (38.9 → 50.6) | 635.0 → 630.0 |
| `/ar/` | 412 × 915 | 506.6 → 519.9 | 644.5 → 639.7 |
| `/en/models/arc-01/` | 412 × 915 | 537.3 → 548.5 (64.5 → 74.0) | 683.5 → 657.4 |
| `/en/showroom/` | 412 × 915 | 465.2 → 465.6 | 575.3 → 534.0 |

  - **Mobile home: +13 KiB initial.** The editorial 1200w AVIF is 25.9 KiB vs 14.2 KiB for the CGI.
  - **Mobile ARC-01: +11 KiB initial,** from the two extra 480w thumbnails in the strip.
  - Every other figure is equal or lower (mobile showroom initial is +0.4 KiB), mainly because the leaked prefetch heroes are gone.
  - No GLB was requested on any measured marketing route, in either build. There were no third-party requests (tested).
  - Fonts (209.9 KiB) and JS dominate both builds and are unchanged.
- Measured on a loopback server with no throttling. These are byte counts, not timings. LCP and other timing metrics were not measured.

## 7. Verification

The package manager is pnpm 10.34.9 on Node 22.23.5, installed with `pnpm install --frozen-lockfile`.

| Check | Baseline `83149a4` | This branch |
| --- | --- | --- |
| `pnpm lint` | pass | pass |
| `pnpm typecheck` | pass | pass |
| `pnpm build` (static export, 28 pages) | pass | pass |
| Playwright, full suite (`desktop` 1440 × 900 + `mobile` Pixel 7) | **54 passed, 16 skipped, 0 failed** | **73 passed, 29 skipped, 0 failed** |

- **Skips.** The baseline's 16 skips are by design: project-scoped tests, the `SCREENSHOTS=1` capture suite and the `model.spec` mobile skip. The new skips are 3 project-scoped tests in the new spec and the 10 env-gated capture tests in `tests/image-integration-shots.spec.ts`.
- **Test changes.**
  - In `tests/site.spec.ts`, the gallery journey's counters changed from `/ 07` to `/ 09` (two frames were added). Every other assertion is unchanged.
  - The 19 new tests are in `tests/editorial-images.spec.ts`. They cover both locales on desktop and mobile:
    - AVIF selection and a real decode of the chosen file, with its pixel size checked;
    - a srcset choice that is neither too small nor oversized for the rendered width × DPR;
    - intrinsic sizes;
    - labels in both languages and in-viewport placement;
    - a single preload;
    - OG image unchanged;
    - CGI hero not downloaded on home;
    - no GLB and no remote hosts;
    - no RTL mirroring;
    - CLS < 0.1;
    - 320/375/412 px 3:2 crop, focal point and no overflow;
    - gallery order (7 renders, then 2 editorial frames);
    - lazy full-size loading only when shown;
    - lightbox label;
    - no preload leak on 4 routes per locale;
    - no editorial image on any other route.
- **Browser.** The project pins `@playwright/test` 1.62.0, whose browser build (1234) is not installed in this environment. Every run used the pre-installed Chrome for Testing 158.0.8127.36 through the project's existing `E2E_CHROMIUM` option. The first baseline attempt without it failed to launch (58 launch failures, no tests executed). It was rerun as above.
- **Test environment limits.** Headless Chromium only, with SwiftShader software WebGL (no GPU). Safari, Firefox and real devices were not tested.

## 8. Screenshot evidence

All in `screenshots/site/image-integration/` (JPEG q80, DPR 2, captured after images decoded). Earlier evidence in `screenshots/site`, `screenshots/before` and `screenshots/after` is untouched.

- **Before (baseline build), cover only:** `before-01-en-home-cover-desktop`, `before-02-ar-home-cover-desktop`, `before-03-{en,ar}-home-cover-412`, `before-12-{en,ar}-home-cover-375`, `before-13-{en,ar}-home-cover-320`.
- **After:**
  - covers: `after-01`/`02` (desktop EN/AR), `after-03`/`12`/`13` (412/375/320, EN and AR);
  - gallery: `after-05-en-arc01-gallery-editorial-front-desktop`, `after-06-ar-arc01-gallery-editorial-rear-desktop`, `after-07-en-arc01-lightbox-editorial-front-desktop`, `after-14-ar-arc01-gallery-editorial-front-412`, `after-15-en-arc01-gallery-editorial-rear-412`;
  - untouched views: `after-08-en-arc01-gallery-render-slide1-unchanged-desktop`, `after-09-en-arc01-model-hero-unchanged-desktop`, `after-10-en-home-band-render-unchanged-desktop`, and `after-11-en-configurator-3d-untouched-desktop` (live 3D, software WebGL).

To reproduce:

```bash
IMAGE_SHOTS=1 SHOT_TAG=after pnpm exec playwright test tests/image-integration-shots.spec.ts
```

For the `before` frames, run the same command against a baseline build served on `E2E_PORT` with `SHOT_TAG=before`.

## 9. Reproducing the encode

```bash
mkdir -p editorial-src && unzip -j OSTREL_Images.zip -d editorial-src   # owner-held originals, git-ignored
python3 scripts/encode_images.py --editorial                            # checks SHA-256 + size, writes editorial-* variants and the manifest
```

- **`--editorial` safeguards.** The command refuses a missing file, a hash mismatch or a size mismatch. It encodes only the three editorial keys, so CGI outputs are never touched by it.
- **Render pass safeguard.** The normal `pnpm images` pass (renders) refuses any `renders/editorial-*.png`, and `blender/campaign_stills.py` writes only its fixed CGI names. Re-rendering therefore cannot overwrite the editorial files, and the editorial run cannot overwrite the renders.

## 10. Unresolved items and release blockers (owner decisions)

1. **Identity mismatch on the home cover.** The cover headline reads "ARC—01" over a four-door car that is not the modelled ARC-01. It is labelled on the image and in the alt text, but the owner should confirm this inspiration use is acceptable, or keep the CGI cover. To revert, change the cover's `Picture` back to `campaign-hero`; the render is still committed.
2. **Rights and provenance.** The tool and date are owner-reported only. No terms, licence or trademark clearance was checked. The emblems are generic on inspection but unsearched. This must be confirmed before any public release.
3. **Resolution.** The editorial hero is capped at 1774 px and the gallery frames at 1536 px, so they are softer on high-DPR desktops than the renders they sit beside.
4. **Arabic copy.** The new Arabic labels, alt text and FAQ were written in this session and need a native review (an open item already listed in `docs/REPORT.md`).
5. **Desktop art direction.** The wordmark covers part of the front light bar and still crosses a bright highlight (§5). At 320 px the label touches the roofline.
6. **AVIF MIME type (pre-existing).** `scripts/serve-static.mjs` serves `.avif` as `application/octet-stream` with `nosniff`. Chromium decodes it regardless. Whether the production nginx image maps `image/avif` was not verified. No server configuration was changed.
7. **Browser coverage.** Chromium only (§7).
