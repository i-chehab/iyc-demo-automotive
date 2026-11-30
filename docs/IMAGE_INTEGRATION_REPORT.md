# Image integration report — owner-approved AI-generated editorial images

**Status: ready for owner review.** Not merged, deployed, published or approved for release. Indexing stays off (`noindex` on every page, unchanged).

| | |
| --- | --- |
| Repository | `i-chehab/iyc-demo-automotive` (remote verified) |
| Baseline | `83149a4eaa126737cde4bdb7fff5a186c1a07b3b` (tip of `claude/ecstatic-ritchie-mhzl8z`, unchanged) |
| Integration branch | `claude/ostrel-image-integration-wdcz4p` |
| Revisions | `333c5ca` first integration; this commit: visual-consistency closure (§11) |

## 1. Current placement in one paragraph

The three AI-generated images appear **only** in a separate, captioned **"Brand campaign"** section of the home page (`/en/`, `/ar/`). That section presents them as mood imagery for the fictional Ostrel brand and states that they show a different, four-door car, not ARC-01.

**Everything that identifies or configures ARC-01 uses the original model-based renders, exactly as at the baseline.** That covers:
- the home cover (H1 "ARC—01");
- the ARC-01 page hero and its seven-frame gallery;
- the configurator, the showroom, every other route;
- every Open Graph image.

## 2. Source acquisition and verification

The owner uploaded `OSTREL_Images.zip` to the session. It was not named `OSTREL_Images(1).zip`, but every PNG inside matches the required inventory byte for byte.

- Archive SHA-256 `9a643e7d4f23b3651cde2e5ec05664cbf2d475bedbc60a196070b35cef29b886`, 5,184,919 bytes.
- Three flat regular-file entries. No directories, symlinks, path traversal or unexpected entries (checked with `unzip -Z -l` before extraction).
- Each PNG passed `PIL.Image.verify()` and a full decode.

| Source | Native size | SHA-256 | Match |
| --- | --- | --- | --- |
| `campaign-hero.png` | 1774 × 887, 8-bit RGB | `b50e357c76cd2903185ec9b1ee63a8d107801128a4afe02a44c4083cd56916e2` | ✔ |
| `front-three-quarter.png` | 1536 × 1024, 8-bit RGB | `21dd2a503d2346f200ff445b8423c0073fbef47c406cbba8330d3534dcbda9a0` | ✔ |
| `rear-three-quarter.png` | 1536 × 1024, 8-bit RGB | `61e954b93ecd703ae2b4364218637e74fd378cd5e92f66e3c14dd1cc83b5d073` | ✔ |

Provenance as reported by the owner: ChatGPT image generation, generation date 2026-11-30. No prompt, settings or account record was supplied, and neither could be verified here.

The PNG originals are **not committed** and not publicly served. They are staged in the git-ignored `editorial-src/` for encoding only.

## 3. Why the images are kept apart from ARC-01

The images were compared with the committed renders of `public/models/arc01.glb`, the side elevation `public/drawings/arc01-side.svg` and the options in `lib/options.ts`.

| Aspect | Modelled ARC-01 | AI-generated images |
| --- | --- | --- |
| Body | Two-door, two-seat coupé; long bonnet, glasshouse set well back | **Four-door** fastback (rear door and handle visible); cabin further forward |
| Front lamps | Split slim lamps | Continuous full-width light bar |
| Wheels | Monolith / Vane / Lattice | Multi-blade turbine wheel matching none of them |
| Paint | Basalt, Chalk, Oxide, Fjord, Sand | Pale silver/champagne, inside no swatch |
| Badges | None | Small generic emblems on bonnet, boot lid and wheel centres; no real marque recognised visually; no trademark search made |
| Cabin | None modelled | Dark tinted glass only; not used or presented as cabin imagery |

They therefore never sit next to the ARC-01 name, a configuration, a specification or a "configure" action. They do **not** fulfil any shot in `docs/IMAGE_BRIEFS.md`: they are below the brief's sizes, and the brief requires the exact ARC-01 silhouette.

## 4. Source → destination → route

| Source | Manifest key / files | Route · component | Label in context |
| --- | --- | --- | --- |
| `campaign-hero.png` | `editorial-campaign-hero` → `public/images/campaign/editorial-campaign-hero-{480,800,1200,1600,1774}.{avif,webp}` | `/en/`, `/ar/` · `app/[lang]/page.tsx`, `section.campaign`, wide frame (lazy) | Caption below the frame, EN/AR: "AI-generated campaign concept — not ARC-01, not a photograph, not client work"; section lede; alt text |
| `front-three-quarter.png` | `editorial-front-three-quarter` → `…-{480,800,1200,1536}.{avif,webp}` | same section, first of the two-up pair (lazy) | Same caption below the frame; alt text |
| `rear-three-quarter.png` | `editorial-rear-three-quarter` → `…-{480,800,1200,1536}.{avif,webp}` | same section, second of the pair (lazy) | Same caption below the frame; alt text |

- **Section placement:** between the Journal teaser and the Studio/Showroom cards, among the brand-level content and well away from the ARC-01 cover.
- **Section copy:** kicker "Brand campaign" / «حملة العلامة», title "A mood, not a model." / «مزاجٌ، لا نموذج.». The lede says the images are AI-generated concepts of a different, four-door car that match no selectable configuration and are not photographs or client work.
- **Link out:** the section's only link, "See ARC-01 as modelled", goes to the ARC-01 render gallery.
- **The showroom FAQ** ("Are the images photographs?") says the same in both languages.

**Unchanged from the baseline (verified by diff and tests):**
- home cover, ARC-01 page and gallery (7 frames), configurator, showroom;
- all other routes, OG/Twitter images, GLB, drawings, share links, the no-WebGL fallback, and every V1/V2 fallback asset.

## 5. Derivatives

Encoded with `scripts/encode_images.py --editorial` (Pillow 13.0.0, libavif 1.4.2, libwebp 1.6.0). The settings match the renders: AVIF q58 speed 6, WebP q80 method 6, Lanczos downscale. Widths are the existing breakpoints below native size, plus native. **Nothing is enlarged.** The 26 files total 910,682 bytes, and the derivatives are unchanged since `333c5ca`.

| Key | Width (AVIF / WebP bytes) |
| --- | --- |
| `editorial-campaign-hero` (2:1) | 480 (6,375 / 8,738) · 800 (14,107 / 18,330) · 1200 (26,238 / 35,254) · 1600 (40,631 / 53,470) · 1774 native (47,972 / 61,512) |
| `editorial-front-three-quarter` (3:2) | 480 (10,110 / 14,142) · 800 (22,808 / 31,022) · 1200 (42,557 / 56,234) · 1536 native (59,642 / 78,684) |
| `editorial-rear-three-quarter` (3:2) | 480 (8,741 / 12,630) · 800 (19,888 / 27,436) · 1200 (37,322 / 51,124) · 1536 native (53,335 / 72,380) |

**Crops.** None, in the files or in CSS. Each frame shows the full native aspect (2:1 and 3:2; tested at 320, 375 and 412 px).

**Sizes.**
- Wide frame: `(min-width: 1680px) 1600px, 100vw`. It sits inside the page width, so it is never displayed wider than about 1592 CSS px.
- Pair: `(min-width: 1680px) 790px, (min-width: 760px) 48vw, 100vw`.

**Images are never mirrored in RTL** (tested): only the order of the pair follows the reading direction.

## 6. Legibility and labels

- **No text is laid over any campaign image.** A hit test at 15 points per image finds only the image itself. This removes the earlier problem of the "ARC—01" wordmark covering the AI car's front light bar.
- **Every caption sits in normal flow below its frame**, which removes the earlier label/roofline overlap at 320 px. It is tested at 320/375/412 px: caption below the image, inside the viewport, no horizontal overflow.
- **Contrast on the dark band** (`--night` `#0d0e10`), computed with the WCAG formula from the CSS colours:

| Element | Colour | Contrast |
| --- | --- | --- |
| Caption | `rgb(233 231 225 / 0.72)` | **8.33:1** |
| Lede | `#d3d1cb` | **12.65:1** |
| Kicker | `#a19f99` | **7.30:1** |
| Title | `--on-night` | higher |

- **The home cover** uses the baseline render, and its markup and CSS are unchanged from `83149a4` (the page diff only adds the campaign section). Its wordmark sits clear of ARC-01's lamps (closure capture `01`), so the cover contrast is the baseline's.

## 7. Delivery and performance

- **Lazy loading.** The campaign images are `lazy`, with explicit `width`/`height`. They are not downloaded on first load: the section is far below the fold, which is tested on desktop and mobile in both locales. Only the visible home hero (the CGI render) is preloaded, with one image preload per page (tested).
- **Prefetch leak fix (kept from `333c5ca`).** `components/HeroPreload.tsx` issues the hero `preload()` from a client component. This stops route prefetch from downloading other routes' hero images. No RSC payload contains an image hint, and no route other than the home page downloads an editorial image (tested on 10 routes per locale).
- **Build budget** (`scripts/measure_budget.py`, gzip -9, KiB, baseline → now):
  - home HTML 9.8 → 11.8 (EN) / 11.2 → 13.1 (AR), from the section markup;
  - JS 182.2 → 182.3 (+0.1, the client preload component);
  - CSS 12.4 → 12.5;
  - preloaded hero 19.6 → 19.6 (unchanged).
- **Wire transfer** (`scripts/measure_transfer.mjs`, CDP `encodedDataLength`, cache disabled, same Chromium, both builds served by `scripts/serve-static.mjs`). In KiB.

| Page | Viewport | Initial: baseline → now (images) | Scrolled to bottom: baseline → now (images) |
| --- | --- | --- | --- |
| `/en/` | 1440 × 900, DPR 1 | 587.8 → 552.5 (72.7 → 34.7) | 687.2 → 716.9 (153.7 → 180.8) |
| `/ar/` | 1440 × 900 | 595.3 → 560.2 (72.7 → 34.7) | 696.6 → 726.4 |
| `/en/models/arc-01/` | 1440 × 900 | 591.0 → 553.5 (72.7 → 34.4) | 707.7 → 656.4 |
| `/en/showroom/` | 1440 × 900 | 532.7 → 515.0 (38.8 → 20.4) | 576.5 → 539.3 |
| `/en/` | 412 × 915, DPR 2.625 | 502.5 → 505.4 (38.9 → 38.9; +2.9 HTML) | 635.0 → 724.2 (101.6 → 188.0) |
| `/ar/` | 412 × 915 | 506.6 → 509.4 | 644.5 → 733.6 |
| `/en/models/arc-01/` | 412 × 915 | 542.0 → 528.7 | 688.1 → 636.8 |
| `/en/showroom/` | 412 × 915 | 465.2 → 466.1 | 575.3 → 533.6 |

  - **Home, scrolled:** +29.7 KiB (desktop) and +89.1 KiB (mobile, 1200w AVIFs at DPR 2.625). This is the cost of the three campaign images, paid only by visitors who scroll to them.
  - **Everything else is equal or lower.** The main reason is that the prefetch leak is gone.
  - No GLB on any measured marketing route, no third-party requests (tested).
  - These are loopback byte counts with no throttling, not timings. LCP was not measured.

## 8. Verification

The package manager is pnpm 10.34.9 on Node 22.23.5. Every run started with `pnpm install --frozen-lockfile`.

| Check | Baseline `83149a4` | `333c5ca` | This closure |
| --- | --- | --- | --- |
| `pnpm lint` | pass | pass | pass |
| `pnpm typecheck` | pass | pass | pass |
| `pnpm build` (28 pages, clean `.next`/`out`) | pass | pass | pass |
| Playwright, full suite (`desktop` 1440 × 900 + `mobile` Pixel 7) | 54 passed, 16 skipped | 73 passed, 29 skipped | **69 passed, 25 skipped, 0 failed** |

- **`tests/site.spec.ts`** is byte-identical to the baseline again, including the gallery journey's `/ 07` counters.
- **`tests/editorial-images.spec.ts`** has 18 tests: 15 run and 3 are project-scoped. They cover:
  - CGI cover with a single render preload and no campaign image before scrolling;
  - in the campaign section: lazy loading; AVIF decode with the chosen file's real pixel size; a sensible srcset choice; alt text and caption in both languages; caption below the frame; nothing drawn over the image; no mirroring; the link to the ARC-01 renders;
  - 320/375/412 px caption, aspect and overflow checks;
  - ARC-01 hero and 7-frame gallery as renders only;
  - no editorial reference or download on 10 other routes per locale, and none outside the campaign section on home.
- **`tests/image-integration-shots.spec.ts`** holds 6 capture tests, skipped unless `IMAGE_SHOTS=1`.
- **Browser.** The project pins `@playwright/test` 1.62.0, whose browser build is not installed here. All runs used the pre-installed Chrome for Testing 158.0.8127.36 through the project's existing `E2E_CHROMIUM` option: headless, SwiftShader software WebGL, no GPU. Safari, Firefox and real devices were not tested.

## 9. Screenshot evidence

All captures are in `screenshots/site/image-integration/` (JPEG q80, DPR 2, after images decoded). The current state is the `closure-*` set:

- **Home cover, model render:**
  - `closure-01-en-home-cover-model-render-desktop.jpg`, `closure-02-ar-home-cover-model-render-desktop.jpg`
  - `closure-06-{en,ar}-home-cover-model-render-{320,375,412}.jpg`
- **Brand campaign:**
  - desktop: `closure-0{1,2}-{en,ar}-home-campaign-wide-desktop.jpg`, `closure-0{1,2}-{en,ar}-home-campaign-pair-desktop.jpg`
  - mobile: `closure-07-{en,ar}-home-campaign-wide-{320,375,412}.jpg`, `closure-08-{en,ar}-home-campaign-pair-{320,375,412}.jpg`
- **ARC-01 product views:** `closure-03-en-arc01-model-hero-desktop.jpg`, `closure-04-en-arc01-gallery-renders-only-desktop.jpg`
- **Untouched interactive view:** `closure-05-en-configurator-3d-untouched-desktop.jpg` (live 3D, software WebGL)

The `before-*` files are the baseline cover. The `after-*` files record the superseded `333c5ca` placement (AI image on the cover and in the ARC-01 gallery) and are kept as history, not as the current state. Earlier evidence in `screenshots/site`, `screenshots/before` and `screenshots/after` is untouched.

To reproduce:

```bash
IMAGE_SHOTS=1 SHOT_TAG=closure pnpm exec playwright test tests/image-integration-shots.spec.ts
```

## 10. Reproducing the encode

```bash
mkdir -p editorial-src && unzip -j OSTREL_Images.zip -d editorial-src   # owner-held originals, git-ignored
python3 scripts/encode_images.py --editorial                            # checks SHA-256 + size, writes editorial-* variants and the manifest
```

- **`--editorial` safeguards.** The command refuses a missing file, a hash mismatch or a size mismatch, and encodes only the three editorial keys.
- **Render pass safeguard.** The normal `pnpm images` pass refuses any `renders/editorial-*.png`, and `blender/campaign_stills.py` writes only its fixed CGI names. Neither pass can overwrite the other's files.

## 11. Revision history

- **`333c5ca` — first integration.**
  - The AI hero was the home cover under the "ARC—01" headline, with a deeper shade and a 3:2 mobile crop.
  - The two three-quarter views were flagged frames 08/09 in the ARC-01 gallery.
  - Review found this implied the four-door AI car was ARC-01; the wordmark covered the AI car's front light bar on desktop; and the cover label touched the roofline at 320 px.
- **This commit — visual-consistency closure.**
  - **Cover and ARC-01 page:** the home cover and the ARC-01 page (hero and gallery) are restored to the baseline renders and markup. The cover-only CSS, the gallery flag CSS and the related content keys are removed.
  - **Campaign section:** the three images move to a new, separately labelled home "Brand campaign" section. It reuses the existing section head, render note, picture and text-link patterns on the existing `--night` band colour.
  - **FAQ:** updated in both languages.
  - **Unchanged:** no image was generated or re-encoded, and no vehicle model, configurator code, route or dependency changed.

## 12. Unresolved items and release blockers (owner decisions)

1. **Rights and provenance.** The tool and date are owner-reported only. No service terms, licence or trademark clearance was checked. The emblems are generic on inspection but unsearched. This must be confirmed before any public release.
2. **Resolution.** The campaign images are capped at 1774 px and 1536 px. On high-DPR desktops the wide frame is slightly softer than a 2× source would allow.
3. **Arabic copy.** The new Arabic section text, captions, alt text and FAQ answer were written in this session and need a native review (also an open item in `docs/REPORT.md`).
4. **Campaign section design.** This is the one new section on the site, built only from existing components and tokens. The owner should confirm its position (before Studio/Showroom) and its wording.
5. **AVIF MIME type (pre-existing).** `scripts/serve-static.mjs` serves `.avif` as `application/octet-stream` with `nosniff`. Chromium decodes it regardless. Whether the production nginx image maps `image/avif` was not verified, and no server configuration was changed.
6. **Browser coverage.** Chromium only (§8).
