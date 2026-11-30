# Ostrel ARC-01 — automotive 3D configurator (IYC creative demo D02)

An editorial site for **Ostrel Form Studio**, a fictional automotive design studio, built around **ARC-01**, an original procedurally modelled concept coupé. It's an IYC concept demo, not client work. No real brand, vehicle, price, order flow or performance claim.

- Real-time WebGL configurator: orbit, pinch-zoom, six camera presets, keyboard control
- Options that the model supports: 5 paints, 3 wheel designs (separate meshes), 3 trim finishes (trim, wheels, calipers), 3 lighting modes (studio, dusk, night with emissive light bars)
- Configuration summary with a code, shareable URL, reset, and an inquiry CTA to https://iyc.global/ (nothing is submitted from the page)
- English and Arabic (`/en/`, `/ar/`) with a mirrored RTL layout, Arabic typography, and the configuration carried across the language switch
- Feature storytelling: one cinematic still and three close-ups (offline Cycles renders of the same model) that open the matching configuration live, plus design notes with "show in studio" actions, a scroll-drawn side elevation and measured study proportions
- Non-WebGL fallback (still render + fully working options), reduced-motion support, a text caption describing the current view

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
pnpm test:screenshots        # writes review screenshots to ./screenshots/after (./screenshots/before = previous model)
```

The e2e suite starts its own static server on port 4182 (override with `E2E_PORT`) and needs a fresh `pnpm build` first. By default headless Chromium runs WebGL in software (SwiftShader); `E2E_GPU=1` switches to the real GPU. Both are set in `playwright.config.ts`.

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

The previous (v1) generator, GLB, drawings and stills are kept in `asset-backup/v1/`. To revert, copy them back into `blender/` and `public/`.

The distro Blender build used here has no Draco library and no OpenImageDenoise. The stills therefore disable caustics and clamp indirect light instead of denoising (the script turns OIDN on automatically when the build has it), and the GLB isn't Draco-compressed. Transfer compression comes from the server instead (the GLB gzips from 2.0 MB to about 0.9 MB). The bundled `scripts/serve-static.mjs` and the nginx config both gzip `.glb`.

## Architecture

```
app/
  (root)/            "/" language gate (meta refresh to /en/)
  [lang]/            root layout per locale (lang/dir, fonts, metadata) + page
  globals.css        the whole visual system (logical properties for RTL)
components/
  StudioProvider     config state, URL sync, view requests, reduced-motion detection
  Viewer             lazy-starts the engine (IntersectionObserver + dynamic import), poster/fallback,
                     camera toolbar, keyboard handling, live caption
  ConfigPanel        native radio groups (fieldset/legend) + Summary (code, reset, copy link, CTA)
  StudioLink         story CTAs: apply a preset, scroll to and focus the stage
  Reveal             GSAP one-shot reveals + elevation draw-in (skipped under reduced motion)
lib/
  engine.ts          imperative three.js viewer: demand rendering, OrbitControls, GSAP camera tweens,
                     runtime PBR materials, procedural reflection environments per lighting mode
                     (gradient dome + emissive softboxes/strips, PMREM), baked ground shadow, lamp pools
  options.ts         option ids, material specs, config code, URL (de)serialisation, measured facts
  i18n.ts            EN / AR dictionaries
blender/             asset generator + measurement script
tests/               Playwright specs
```

- The site is a static export with no backend or database, and it uses no trackers or third-party requests at runtime.
- Three.js is driven imperatively instead of through React Three Fiber: there's one viewer, frames render on demand only, and camera tweens and keyboard orbit need direct control. That's one dependency fewer.
- The first paint is usable before WebGL starts. The text, options and a pre-rendered still are server-rendered, and the 3D bundle and GLB load lazily.

## Deployment

The site is a fully static export: HTML, JS, CSS, one GLB and images. There's no server code, runtime environment variable, database or third-party runtime request.

### Resources

| | |
| --- | --- |
| Build machine | Node 22.x, pnpm 10.34.9, about 650 MB disk for `node_modules` + `.next`, ≥ 2 GB RAM recommended. Measured: about 20 s and about 0.86 GB peak RSS for the largest process on an 8-core laptop, after install. |
| Build-time network | npm registry (`pnpm install`) and Google Fonts (`pnpm build`) |
| Build-time variable | `NEXT_PUBLIC_SITE_URL`: the public origin, for example `https://arc01.example.com`. It's baked into the canonical, hreflang and Open Graph URLs. |
| Output | `out/`, 5.1 MB in total. The largest file is `models/arc01.glb`: 2.0 MB raw, about 0.9 MB gzipped. |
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
- **`/` is a client-side language gate.** It's a meta refresh plus links to `/en/`, with no server-side `Accept-Language` redirect. This is inherent to a static export.
- **No security headers beyond the basics.** nginx sends `X-Content-Type-Options` and `Referrer-Policy` only. HTTPS, HSTS and a Content-Security-Policy are left to the edge. A CSP would need to allow Next's inline bootstrap scripts.
- **The Docker image build wasn't run end to end here.** `node:22-alpine` wasn't cached locally and the registry link is slow. The runtime half was verified: the exact `docker/nginx.conf` on `nginx:1.27-alpine` serving the built `out/`, checked for MIME types, gzip, redirects, 404 and caching, plus a browser load with the model ready and no console errors.
- **Uncompressed geometry.** The GLB has no Draco or meshopt compression; transfer size depends on the host's gzip or brotli.
- **Limited browser coverage.** Tests cover Chromium only, with software WebGL and an Intel integrated GPU. Safari, Firefox and real phones are untested.

Nothing in this repo deploys, pushes or changes DNS.

## Licensing

See `ASSET_LICENSES.md`. All geometry, drawings and renders are original and generated here. Typefaces are SIL OFL.
# iyc-demo-automotive
# iyc-demo-automotive
