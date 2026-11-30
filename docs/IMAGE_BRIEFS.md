# Image briefs — ARC-01 campaign

## Where the imagery stands

> **Update (2026-11-30).** Three owner-supplied AI-generated editorial concept images sit only in a separate "Brand campaign" section of the home page, under separate `editorial-*` names. They do **not** fulfil any shot below: they show a four-door body that differs from ARC-01, and their sizes (1774 × 887 and 1536 × 1024) are below the targets. Every shot in the table is still the Cycles render. See `docs/IMAGE_INTEGRATION_REPORT.md`.

Apart from those editorial concepts, every image on the site is a Cycles render of the committed `public/models/arc01.glb`. That keeps the campaign stills, the gallery and the live configurator on one silhouette. The renders are clean and consistent, but they still read as CGI rather than photography:

- The procedural body is smooth and simplified. There are no panel tolerances, no sealing rubbers, no badging, no tyre sidewall detail, and the glass is an opaque dark mirror because there is no cabin behind it.
- The rooms are built from planes and noise textures, with no real-world clutter, dust or lens character.
- Paint is a single clear-coated layer with no metallic flake.

The visual realism of the imagery is therefore **not** finished. The briefs below describe the assets a photographic-quality campaign would need. Each must keep the exact ARC-01 silhouette: produce it from `arc01.glb` or a refined descendant of `blender/build_concept.py`, never from a different car, and label it as a render.

## Shared requirements

- **Subject.** ARC-01 only: the committed GLB, or a refined model that is checked against `public/drawings/arc01-side.svg` (±10 mm on the profile).
- **No real brands.** No real manufacturer badges, logos, number plates, locations or recognisable buildings.
- **Finishes.** Use the paint and metal values in `lib/options.ts`. Adding metallic flake and a coat normal is encouraged, but the hue must stay inside the swatch.
- **Delivery.** Lossless 16-bit PNG at the listed size into `renders/`, then run `python3 scripts/encode_images.py`. The encoder writes AVIF/WebP variants and the manifest, so no code changes are needed when a file name is kept.
- **Honesty.** Every caption keeps "Computer render of the digital study model — not a photograph".

## Shot list

| # | File (`renders/…png`) | Subject and finish | Camera | Framing and aspect | Lighting and environment | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `campaign-hero` | Chalk / Titanium / Vane, lamps on | 40 mm, eye height 0.8 m, front three-quarter from the left | 2560×1280 (2:1). Car in the right two-thirds with room for type on the left | Restrained dark gallery, polished concrete with soft reflections, one horizontal light slot echoing the light bar | Rendered (CGI quality) |
| 2 | `front-three-quarter` | Fjord / Graphite / Vane | 45 mm, 1.35 m height | 1800×1200 (3:2), whole car, 8% margin | Pale seamless cyclorama, large overhead softbox, long side strips drawing the shoulder line | Rendered |
| 3 | `rear-three-quarter` | Oxide / Bronze / Lattice, lamps on | 45 mm, 1.05 m height, rear three-quarter from the left | 1800×1200 (3:2) | Dusk hall, deep blue ambience, low warm key raking the flank, warm floor slot | Rendered |
| 4 | `side-profile` | Basalt / Graphite / Monolith | 66 mm, 11.5 m distance, lens at wheel-centre height (orthographic feel) | 2400×1000, car centred | Pale cyclorama, even top light, a soft reflection line along the shoulder | Rendered |
| 5 | `wheel-detail` | Sand / Bronze / Lattice | 70 mm, f/2.8 equivalent, 0.42 m height | 1200×1500 (4:5), front wheel filling two-thirds | Dark gallery, rim light picking out the spoke chamfers; disc and caliper visible | Rendered. A photographic upgrade needs tyre sidewall moulding and disc wear texture |
| 6 | `detail-light` | Fjord / Graphite / Vane, lamps on | 58 mm, f/4, nose at 0.6 m | 1200×1500 (4:5) | Near-black room; the light bar is the key light | Rendered |
| 7 | `detail-shoulder` | Oxide / Bronze / Vane | 48 mm, f/4, low rear three-quarter | 1200×1500 (4:5) | Dark gallery, one long highlight running along the shoulder crease | Rendered |
| 8 | `materials` | Five paint panels and three metal bars | 52 mm, f/8 | 2000×1000 (2:1) | Pale cyclorama, soft top light | Rendered. A photographic upgrade needs real flake and a brushed anisotropic finish on the bronze |
| 9 | `cabin-concept` *(not made)* | **Only if** an interior is designed and modelled for ARC-01 | 24 mm through the open door | 1800×1200 | Daylight studio | **Not justified at present.** No interior exists, and the site explains this. Do not substitute another car's cabin. |

## Upgrading to photographic quality (when tools allow)

1. **Model.** Add panel gaps with real depth, door and glass seals, a tinted transmissive glass layer over a simple dark cabin volume, tyre sidewall lettering (a generic pattern, no brands) and a brake disc texture.
2. **Look.** Use a layered car paint (base with flake, plus clear coat) and a light lens and bloom pass in the compositor.
3. **Environments.** Keep them restrained. Better floor materials (polished concrete with real-scale scratches and sealer variation) and a camera with a small amount of chromatic aberration and vignetting would add most of the realism.
4. **Sampling.** Use 256+ samples at the same resolutions, with OIDN, on a machine with more cores. The current 64-sample pass took about 6 minutes per still on 4 CPU threads.
5. **Generated imagery.** Use it only from a tool the owner approves, with the GLB render as a structural reference. Check the silhouette against the side elevation, and record the tool, settings and prompt in `ASSET_LICENSES.md`.
