# Ostrel — ARC-01 concept site (IYC creative demo D02)

A bilingual (English / Arabic) multi-page website for **Ostrel Form Studio**, a fictional automotive design studio, built around **ARC-01**, an original procedurally modelled concept coupé, and its live 3D configurator. It's an IYC concept demo, not client work. There is no real brand, vehicle, price, dealer, order flow or performance claim, and every image is labelled as what it is: a computer render, a line drawing, or (for three owner-supplied editorial images) an AI-generated concept.

**Routes** (each one exists under `/en/` and `/ar/`, with a statically exported `index.html`):

| Path | Page |
| --- | --- |
| `/` | Cinematic home: ARC-01 campaign, design, configurator, technology, journal, studio and showroom |
| `/models/` | Model range: the ARC-01 flagship, two clearly labelled sketch-stage design studies, and a table of what exists for each |
| `/models/arc-01/` | Model detail: exterior gallery (keyboard, swipe, full screen), design story, materials and options with deep links, illustrative dimensions, an honest note on the cabin |
| `/models/studies/` | Study 02 Longline and Study 03 Fieldline: line drawings derived from the ARC-01 elevation |
| `/configure/` | The V2 configurator, unchanged in function, plus curated looks and the inquiry block |
| `/design/` | Principles, the animated elevation, the four design decisions, colour and material, proportions |
| `/technology/` | How the study is made and shown (procedural geometry, named-part GLB, live PBR, renders, accessibility, performance). No invented powertrain data. |
| `/stories/`, `/stories/one-line/`, `/stories/light-signature/` | Journal index and two editorial stories |
| `/studio/` | Studio story: the fictional-brand disclosure, beliefs, method, and what the studio won't do |
| `/showroom/` | Inquiry and showroom: shows the configuration you bring, three ways to see ARC-01, an FAQ, and the CTA to https://iyc.global/. No dealers, booking or form. |

**Configurator** (preserved from V2):

- Real-time WebGL: orbit, pinch-zoom, six camera presets, keyboard control
- 5 paints, 3 wheel designs (separate meshes, so only the selected rim is visible from the first frame), 3 trim finishes, and 3 lighting modes (studio, dusk, night with emissive light bars)
- Configuration code, shareable URL, reset, copy link, "take it to the showroom", and an external inquiry CTA (nothing is submitted)
- Deep links: `?paint=&wheel=&trim=&light=` restore a configuration. `?view=threeQuarter|profile|front|rear|top|wheel` frames the camera once the model is ready (the parameter is then dropped from the address). V2 links to `/<lang>/?paint=…` forward to `/<lang>/configure/?paint=…`.
- The language switch keeps the current page and configuration
- Non-WebGL fallback (still render with working options), `?no3d` to force it, reduced-motion support, and a live text caption of the current view
- The 3D engine and GLB load only on `/configure/`, lazily, when the stage nears the viewport

## Requirements

- Node 22.x (`.nvmrc`; `engine-strict=true` rejects other majors) and pnpm 10.34.9 (pinned via `packageManager`; `corepack enable` picks it up)
- Network access at install and build time: the npm registry for `pnpm install`, and Google Fonts, because `next/font/google` downloads and self-hosts the fonts during `pnpm build`. No network is needed at runtime.
- Optional: Blender ≥ 4.2 (tested on 5.0.1) to regenerate the 3D asset. The generated files are committed in `public/`, so neither building nor deploying needs Blender.
- Playwright tests use the Chromium build for `@playwright/test` 1.62.0 (`pnpm exec playwright install chromium` if it's not cached). `pnpm test:e2e:gpu` also needs a GPU that ANGLE's OpenGL backend can use.

## Commands

```bash
pnpm install                 # install exact versions from pnpm-lock.yaml
pnpm dev                     # dev server on http://127.0.0.1:4172/en/
pnpm lint                    # ESLint (next core-web-vitals + TypeScript)
pnpm typecheck               # tsc --noEmit
pnpm build                   # static export to ./out
pnpm start                   # serve ./out on http://127.0.0.1:4172/ (zero-dependency Node server, gzip)
pnpm test:e2e                # Playwright: desktop + mobile (Pixel 7), EN/AR, reduced motion, WebGL fallback, GLB contract
pnpm test:e2e:gpu            # same suite on the machine's real GPU (ANGLE/OpenGL) instead of SwiftShader
pnpm test:screenshots        # writes the review captures to ./screenshots/site (JPEG, 2x)
```

The e2e suite starts its own static server on port 4182 (override with `E2E_PORT`) and needs a fresh `pnpm build` first. By default headless Chromium runs WebGL in software (SwiftShader); `E2E_GPU=1` switches to the real GPU. Both are set in `playwright.config.ts`. If the Chromium build pinned by `@playwright/test` isn't installed, point the suite at any local Chromium with `E2E_CHROMIUM=/path/to/chrome`.

Test files: `site.spec.ts` (every route in both locales, metadata, assets, overflow at 320/375/412 px, navigation, mobile menu, locale switch, end-to-end journeys, no third-party requests), `configurator.spec.ts` (the V2 configurator suite, now on `/configure/`), `fallback.spec.ts`, `no-webgl.spec.ts`, `model.spec.ts` (GLB contract) and `screenshots.spec.ts` (captures only, skipped unless `SCREENSHOTS=1`).

## Asset pipeline

The whole vehicle comes from `blender/build_concept.py`, which uses no external input:

```bash
pnpm assets          # GLB + SVG drawings (about 3 minutes; the exact booleans dominate)
pnpm assets:render   # also renders poster-hero.webp, og-image.jpg, story-*.webp, ground-shadow.png (Cycles CPU, roughly 30–45 minutes)
pnpm assets:measure  # print bounds and triangle count of the GLB
```

Useful generator flags (after `--`): `--preview DIR` writes five quick low-sample Cycles views for checking the shape, `--shots a,b` renders only the named shots, and `--pct 40 --samples 10` gives fast composition checks.

How the script builds the car (v2):

1. **Feature lines**: seven monotone-cubic lines run the length of the car: the floor, the sill top, the widest line, the shoulder crease, the beltline (fender crown ahead of the cabin), the roof rail (hood edge ahead of the cowl), and the centreline. Each is defined for heights and half-widths.
2. **Body sections**: each cross-section is sampled span by span between those lines, with a slight concave scallop on the lower door and crowned shoulder, glass and roof spans. The creases (sill, shoulder, beltline, roof rail) stay crisp, and every crease lands on the same mesh column all the way down the car. The nose closes to a rounded wedge where the lines converge. The tail is a flat Kamm face with an affine fillet, which can't self-intersect.
3. **Wheel arches**: exact Boolean cutters. The cut faces take the `Cavity` material, so they read as wheel wells.
4. **Glass, seams and trim**: these are thin skins laid in the body's (station, column) parameter space and offset along the surface normal:
   - the windshield, side glass and fastback rear screen (`Canopy`)
   - the window surrounds and flush door handles (`Trim`)
   - the door, hood, cowl and charge-flap shut lines (`Cavity`)
5. **Nose and tail details**: lens units, the light lines, the intake with slats, the splitter, the tail band and the lower diffuser are solved onto the surface point by point. Camera pods on blade stalks stand in for mirrors.
6. **Wheels**: a lathed tyre with tread grooves, shoulder, sidewall bulge and rim protector. Behind it sit a ventilated and slotted disc with a hat, and a monoblock caliper. There are three rim studies (Monolith, Vane, Lattice) with chamfered spokes, a polished lip, a satin barrel and a centre-lock nut. Each corner links the same mesh data, so the GLB stores each wheel part once.
7. **Export**: one GLB, about 2.0 MB (166,660 triangles including the wheel instances), with no textures.
   - All body-attached parts are joined into one `Body` mesh, which draws once per material.
   - The materials are named (`Paint`, `Canopy`, `Trim`, `Satin`, `Tyre`, `Rim`, `Disc`, `Caliper`, `Cavity`, `LampFront`, `LampRear`), and the web app re-skins them at runtime.
   - The wheel nodes are `Rim_<Design>_<FL|FR|RL|RR>`, `Tyre_*`, `Disc_*` and `Caliper_*`.
   - `tests/model.spec.ts` checks this contract and a 2.5 MB size budget.

### Website imagery

```bash
pnpm assets:campaign  # 8 Cycles stills of the committed GLB into renders/ (about 6 min each on 4 threads)
pnpm assets:studies   # Study 02/03 side elevations derived from public/drawings/arc01-side.svg
pnpm images           # AVIF + WebP variants (480–2400 px) into public/images/campaign + lib/image-manifest.json
```

`blender/campaign_stills.py` imports `public/models/arc01.glb` rather than regenerating geometry, so the stills always match the configurator. It builds the dark gallery, the pale cyclorama and the dusk hall from planes, a cove and area lights; the polished-concrete floor is procedural noise. Flags: `--preview` (30 % size, 16 samples), `--shots a,b`, `--samples N`. The committed stills were rendered with Blender 5.1.2 as the `bpy` Python module (`pip install bpy==5.1.2` on Python 3.13, then `python blender/campaign_stills.py -- --out renders`); the `pnpm assets:campaign` form uses a Blender binary instead. `renders/` holds the lossless masters and is git-ignored. `components/Picture.tsx` serves the variants as `<picture>` with intrinsic sizes and preloads only the page hero. Gaps in photographic realism and briefs for upgrading are in `docs/IMAGE_BRIEFS.md`.

Three owner-supplied AI-generated editorial concept images are encoded separately with `python3 scripts/encode_images.py --editorial <dir>`. The command checks each PNG's SHA-256 and size first, and writes `editorial-*` variants that no render can overwrite. They appear only in a separate, captioned "Brand campaign" section of the home page; everything that identifies or configures ARC-01 uses the model renders. Sources, crops, labels and open issues are in `docs/IMAGE_INTEGRATION_REPORT.md`.

The previous (v1) generator, GLB, drawings and stills are kept in `asset-backup/v1/`. To revert, copy them back into `blender/` and `public/`.

The distro Blender build used here has no Draco library and no OpenImageDenoise. The stills therefore disable caustics and clamp indirect light instead of denoising (the script turns OIDN on automatically when the build has it), and the GLB isn't Draco-compressed. Transfer compression comes from the server instead (the GLB gzips from 2.0 MB to about 0.9 MB). The bundled `scripts/serve-static.mjs` and the nginx config both gzip `.glb`.

## Architecture

```
app/
  (root)/                  "/" language gate (meta refresh to /en/)
  [lang]/layout.tsx        per-locale root: lang/dir, fonts, header, demo ribbon, footer, Reveal
  [lang]/page.tsx          home
  [lang]/models/…          range, arc-01 detail, studies
  [lang]/configure/        configurator (StudioProvider + Viewer + ConfigPanel)
  [lang]/design|technology|studio|showroom/
  [lang]/stories/[slug]/   journal (generateStaticParams, dynamicParams = false)
  globals.css              V2 visual system (tokens, configurator)
  site.css                 site shell and editorial pages (logical properties for RTL)
components/
  site/SiteHeader          nav with aria-current, Configure CTA, locale switch, mobile menu (Escape, focus)
  site/SiteFooter, Breadcrumbs, Gallery, StoryCard, ShowroomConfig, Proportions, LegacyConfigRedirect, ui
  Picture                  responsive AVIF/WebP from lib/image-manifest.json
  StudioProvider           config state, URL sync (+ ?view= deep link), view requests
  Viewer, ConfigPanel, StudioLink, WheelGlyph, InquiryCode   (V2 configurator)
  LangSwitch               same page in the other locale, carrying paint/wheel/trim/light
  Reveal                   GSAP one-shot reveals per route; mirrors reduced motion onto <html>
lib/
  content/{en,ar,types}.ts editorial copy for every page
  i18n.ts                  configurator dictionaries (V2)
  routes.ts, meta.ts       route table, active state, per-route metadata (canonical, hreflang, OG, robots)
  engine.ts, options.ts    three.js viewer and option model (V2)
blender/                   GLB generator (V2) + campaign_stills.py
scripts/                   serve-static.mjs, encode_images.py, study_drawings.py
tests/                     Playwright specs
```

- The site is a static export with no backend or database. It makes no third-party requests at runtime (fonts are self-hosted) and collects no personal data.
- Three.js is still driven imperatively; only the configurator imports it.
- Search indexing is off: every page sends `robots: noindex, nofollow` until the owner approves publication. Build with `NEXT_PUBLIC_ALLOW_INDEXING=1` to lift it. There is deliberately no sitemap while the site is noindex.

## Deployment

The site is a fully static export: HTML, JS, CSS, one GLB and images. There's no server code, runtime environment variable, database or third-party runtime request.

### Resources

| | |
| --- | --- |
| Build machine | Node 22.x, pnpm 10.34.9, about 650 MB disk for `node_modules` + `.next`, ≥ 2 GB RAM recommended. Measured: about 20 s and about 0.86 GB peak RSS for the largest process on an 8-core laptop, after install. |
| Build-time network | npm registry (`pnpm install`) and Google Fonts (`pnpm build`) |
| Build-time variables | `NEXT_PUBLIC_SITE_URL`: the public origin, for example `https://arc01.example.com`. It's baked into the canonical, hreflang and Open Graph URLs. `NEXT_PUBLIC_ALLOW_INDEXING=1` removes the noindex directive (only after publication approval). |
| Output | `out/`, about 11 MB in total (24 locale pages + gate). The largest file is `models/arc01.glb`: 2.0 MB raw, about 0.9 MB gzipped. Campaign images add 2.1 MB across all AVIF/WebP variants; a page downloads only the variants it needs. |
| Runtime | Any static host, CDN or nginx. No Node process is required in production. |

### Commands (static host)

```bash
corepack enable
pnpm install --frozen-lockfile
NEXT_PUBLIC_SITE_URL=https://<public-origin> pnpm build
# upload the contents of ./out/ to the host's web root
```

To preview the exact build locally before uploading, run `pnpm start` (serves `./out` on http://127.0.0.1:4172/).

### Commands (Docker: nginx image, port 8080)

```bash
docker build -t ostrel-arc01 --build-arg NEXT_PUBLIC_SITE_URL=https://<public-origin> .
docker run --rm -p 127.0.0.1:8080:8080 ostrel-arc01
```

The image runs nginx only. TLS is expected to terminate at a proxy, load balancer or CDN in front of it.

### What the host must do

`docker/nginx.conf` already does all of this. On any other host:

- Map directory URLs to `index.html` (`/en/` → `/en/index.html`) and redirect `/en` → `/en/`. The export uses `trailingSlash: true`.
- Serve `.glb` as `model/gltf-binary`, and keep the normal MIME types for everything else.
- Compress HTML, JS, CSS, SVG, JSON and `.glb` with gzip or brotli.
- Use `404.html` as the not-found page.
- Cache `/_next/static/*` as immutable, because those filenames are content-hashed. `/models`, `/images` and `/drawings` aren't hashed, so give them a short cache or purge them on redeploy.

### Deployment limitations

- **The build is per origin.** `NEXT_PUBLIC_SITE_URL` is compiled in. The local `out/` was built with the default `http://127.0.0.1:4172`, so rebuild it with the real origin before uploading.
- **Search indexing is off by default** (see Architecture).
- **`/` is a client-side language gate.** It's a meta refresh plus links to `/en/`, with no server-side `Accept-Language` redirect. This is inherent to a static export.
- **No security headers beyond the basics.** nginx sends `X-Content-Type-Options` and `Referrer-Policy` only. HTTPS, HSTS and a Content-Security-Policy are left to the edge. A CSP would need to allow Next's inline bootstrap scripts.
- **The Docker image build wasn't run end to end here.** `node:22-alpine` wasn't cached locally and the registry link is slow. The runtime half was verified: the exact `docker/nginx.conf` on `nginx:1.27-alpine` serving the built `out/`, checked for MIME types, gzip, redirects, 404 and caching, plus a browser load with the model ready and no console errors.
- **Uncompressed geometry.** The GLB has no Draco or meshopt compression; transfer size depends on the host's gzip or brotli.
- **Limited browser coverage.** Tests cover Chromium only. The V2 configurator was also checked on an Intel integrated GPU; this version ran with software WebGL (SwiftShader) only. Safari, Firefox and real phones are untested.
- **Unbranded 404.** Unknown URLs get the default Next.js `404.html`. A bilingual branded page would need the experimental `globalNotFound` flag, which was left off.

Nothing in this repo deploys, pushes or changes DNS.

## Licensing

See `ASSET_LICENSES.md`. All geometry, drawings and renders are original and generated here. The only exception is three owner-supplied AI-generated editorial concept images, which are labelled on the site and documented with their hashes in `ASSET_LICENSES.md`. No stock imagery or photographs are used. Typefaces are SIL OFL. The implementation report for this version is `docs/REPORT.md`.
# iyc-demo-automotive
# iyc-demo-automotive
