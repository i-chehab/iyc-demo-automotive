# D02 Ostrel — implementation report

Branch `claude/ecstatic-ritchie-mhzl8z`, based on `aa092d0` (identical to `main`, the V2 baseline). Nothing was merged, deployed or published.

## What was delivered

V2 was a single configurator page. It is now a bilingual (EN/AR) static multi-page site, with 12 routes per locale plus the language gate:

| Route | Content |
| --- | --- |
| `/` | Full-bleed campaign hero, studio statement, model range cards, a design feature, the configurator band (rear three-quarter at dusk), technology, the journal, and studio/showroom cards |
| `/models/` | ARC-01 flagship card, Study 02 Longline and Study 03 Fieldline (labelled "Sketch stage · side elevation only"), and a table of what exists for each |
| `/models/arc-01/` | Header and hero, 7-image gallery (prev/next, thumbnails, arrow keys mirrored in RTL, swipe, full-screen `<dialog>`), design story with the animated elevation and configurator deep links, materials render plus paint/metal/wheel/light lists with "Try it" deep links, illustrative dimensions, a cabin note, and a CTA band |
| `/models/studies/` | Both studies: drawing over a dashed ARC-01 outline, intent, question, changes, open questions |
| `/configure/` | The V2 studio (viewer + panel + summary), curated looks (the V2 close-ups), "look closer" camera actions, and the inquiry block |
| `/design/` | Principles, elevation, decisions, colour and material, proportions |
| `/technology/` | Six sections, the pipeline, facts in numbers, and an explicit "no invented powertrain data" note |
| `/stories/` + 2 articles | "Drawing ARC-01 in one line" and "Light as a signature", each with a hero, subheads, a pull quote, a figure and a configurator CTA |
| `/studio/` | Disclosure, beliefs, method, and what the studio won't do |
| `/showroom/` | The configuration you bring (from "Take it to the showroom"), three ways to see ARC-01, the iyc.global CTA and an FAQ (no buying, test drives or dealers) |

**Shell.** Sticky header with `aria-current` active states (section-aware, so `/models/arc-01/` lights "Models"). Below 1140 px a menu button opens a full-height panel that closes on Escape and on navigation and returns focus to the button. Breadcrumbs on every inner page, a footer with three link columns, and the fictional-brand ribbon on every page. The locale switch keeps the current path and carries `paint/wheel/trim/light`.

**Metadata.** Unique title and description per route, canonical URL, `hreflang` en/ar/x-default and a per-route OG image. `robots: noindex, nofollow` is on everywhere until `NEXT_PUBLIC_ALLOW_INDEXING=1`. There is deliberately no sitemap while the site is noindex.

## Preserved from V2

All 5 paints, 3 wheels, 3 trims, 3 lighting modes and 6 cameras are preserved, along with keyboard control (arrows, ±, 1–6, 0), share links, copy link, reset, the config code, reduced motion, the `?no3d` and real no-WebGL fallback, lazy engine start, demand rendering and disposal on unmount. The `data-rims` check still shows only the selected rim from the first frame. The V2 Playwright suite runs unchanged apart from moving to `/configure/`; the one exception is the iyc.global link count on the configurator, now 3 because the footer link is new. V2 share links (`/en/?paint=…`) forward to `/en/configure/?paint=…`. The GLB, generator, drawings, V1 backup and V1/V2 screenshots are untouched.

**New on the configurator:** a `?view=` camera deep link (applied once the model is ready, then removed from the URL), a "Take it to the showroom" handoff, and a config event so the locale switch carries live changes.

## Imagery and provenance

- **Campaign stills.** 8 new Cycles stills of the committed GLB, made with `blender/campaign_stills.py` (bpy 5.1.2, CPU, 64 samples, OIDN, about 6 min each on 4 threads): campaign hero, front ¾, rear ¾, side profile, wheel, light-line detail, shoulder detail and the materials board. The procedural rooms are a dark gallery with a light slot, a pale cyclorama and a dusk hall.
- **Delivery.** Responsive AVIF + WebP at 480–2400 px (2.1 MB for all variants), intrinsic sizes on every image, and a preload for the page hero only.
- **Study drawings.** Study 02 and Study 03 are derived from `arc01-side.svg` by `scripts/study_drawings.py`.
- **Excluded sources.** No stock photographs, AI-generated images, HDRIs, textures, real brands or real places. An image-generation connector was available in the session and was not used: it bills paid credits, and it could not guarantee the ARC-01 silhouette. All of this is recorded in `ASSET_LICENSES.md`.
- **Labelling.** Every render is captioned "Computer render of the digital study model — not a photograph", and every drawing is captioned as sketch-stage.

## Verification (this environment, Chromium 1243 with SwiftShader WebGL)

| Check | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | OK (lockfile unchanged) |
| `pnpm lint` | 0 errors, 0 warnings |
| `pnpm typecheck` | OK |
| `pnpm build` | OK, 28 static pages, `out/` about 11 MB |
| `pnpm test:e2e` (`E2E_CHROMIUM=/opt/pw-browsers/chromium`, desktop 1440×900 + Pixel 7) | **54 passed, 16 skipped, 0 failed** |
| `pnpm test:screenshots` | 5 passed, 5 skipped (project-scoped). Wrote 18 captures to `screenshots/site/` |

**What the 16 skips are.** 10 are screenshot captures that only run with `SCREENSHOTS=1`. The other 6 are project-scoped and run in exactly one of the two projects: the EN and AR route sweeps and the OG check (desktop), the 320/375/412 sweep and the mobile menu (mobile), and the GLB contract (desktop).

**What `site.spec.ts` covers:**

- Every route in both locales, loaded by direct URL. For each: HTTP 200, `lang`/`dir`, a single h1, unique titles, noindex, canonical and hreflang, an OG image that resolves, the disclosure ribbon, no broken images, no horizontal overflow, no failed requests and no console errors.
- No horizontal overflow on any page at 320, 375 and 412 px.
- Every primary nav link, with its active state.
- The mobile menu: full-height panel, focus, Escape.
- The locale switch on content pages, on the configurator with options set, and on the showroom.
- V2 link forwarding.
- The full journey: home → ARC-01 → gallery (button, key, thumbnail, dialog) → "Try it: Oxide" → change trim → showroom shows `A01-OXD-VAN-BRZ-STU` → continue configuring. Plus the empty showroom state, the `?view=front&light=night` deep link framing the camera, a journal-story CTA, and the range-to-study anchor.
- Zero third-party hosts. Every external link is iyc.global in a new tab. Reduced motion on content pages.

**Fixed during the single visual review:**

- The home cover and model title ran below their CTAs on phones (a V2 `.display { order: 1 }` rule).
- The "ARC—01" title wrapped at 320–375 px.
- The flagship title touched the column edge.
- A dimensions heading was duplicated.
- The mobile menu panel collapsed to a strip, because the header's `backdrop-filter` made it the containing block. The menu test now asserts the panel's height.

## Budgets (measured)

- **Initial module JS, gzip -9.** Excludes the `nomodule` polyfill; reproduce with `python3 scripts/measure_budget.py`.

  | Page | Initial module JS |
  | --- | --- |
  | V2 `/en/` (old configurator homepage, built from `aa092d0`) | **187.4 KiB** |
  | New content pages | **181.9–182.9 KiB** |
  | New `/en/showroom/` | 189.5 KiB |
  | New `/en/configure/` | **192.3 KiB** (+4.9 KiB versus V2, for the shell and navigation) |

  three.js (157 KiB gz) still loads only on `/configure/`.
- **Browser transfer, measured with CDP at 1440×900:**

  | Page | Initial images | Images after full scroll | Fonts | Prefetch |
  | --- | --- | --- | --- | --- |
  | `/en/` | 72 KiB | 153 KiB | 210 KiB | about 75–93 KiB |
  | `/en/models/arc-01/` | 72 KiB | 141 KiB | 210 KiB | about 58–106 KiB |
  | `/en/configure/` | 260 KiB | 285 KiB | 210 KiB | — (plus the GLB, see below) |

  - **Home on a Pixel 7:** 38 KiB initial images, 101 KiB after a full scroll.
  - **Fonts:** the 210 KiB is the same three OFL families as V2.
  - **Prefetch:** the 75–93 KiB is RSC payloads that `next/link` prefetches for in-viewport links.
  - **`/en/configure/`:** loads about 1.07 MB of GLB (gzipped) and 260 KiB of images, as in V2.
- **Not measured:** Lighthouse and real-GPU performance.

## Remaining gaps

- **Visual realism is not finished.** The renders are consistent with the live car but read as CGI: a smooth procedural body, no panel or seal detail, opaque glass and simple rooms. `docs/IMAGE_BRIEFS.md` has exact briefs for upgrading. There is no cabin image, because no interior exists, and the site says so.
- **Browser coverage.** Only Chromium with software WebGL was tested here. Safari, Firefox and real phones are untested, so the real-GPU visual quality of the live viewer was not re-checked in this pass.
- **Arabic copy.** It was written for this build, as natural MSA, but has not been reviewed by a native editor.
- **Unbranded 404.** The default Next.js `404.html` is unbranded (avoiding an experimental Next flag).
- **Docker.** The image build was not re-run in this pass (unchanged config).

**Readiness.** Functional readiness: complete. All journeys work in both locales, and the suite is green. Visual/publication readiness: not yet. It needs the photographic image upgrade (or owner acceptance of the CGI look), a native Arabic copy review, and owner approval before indexing is enabled.

## Run it

```bash
git fetch origin claude/ecstatic-ritchie-mhzl8z
git checkout claude/ecstatic-ritchie-mhzl8z
corepack enable
pnpm install --frozen-lockfile
pnpm build
pnpm start        # http://127.0.0.1:4172/en/
```

To run the e2e suite:

```bash
pnpm test:e2e
```

`pnpm dev` also serves on port 4172. If the Chromium build pinned by Playwright isn't installed, point the suite at a local Chromium with `E2E_CHROMIUM=/path/to/chrome pnpm test:e2e`.
