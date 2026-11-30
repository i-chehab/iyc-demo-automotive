"""
Encode campaign renders into responsive AVIF + WebP variants and write lib/image-manifest.json.

  python3 scripts/encode_images.py [renders_dir]
  python3 scripts/encode_images.py --editorial [editorial_src_dir]

Sources: renders/*.png from blender/campaign_stills.py (lossless, not committed) plus the
committed V2 stills in public/images/ (story-*.webp, re-encoded only into smaller variants;
the originals are left untouched because the configurator poster and V2 links use them).
Output: public/images/campaign/<name>-<width>.(avif|webp). Unchanged outputs are skipped.
Needs Pillow with AVIF support (Pillow >= 11.3 wheels include it).

--editorial encodes only the owner-supplied, AI-generated editorial concept images listed in
EDITORIAL below (default source dir: editorial-src/, git-ignored). Each source must match its
recorded SHA-256 and native size or the run stops. Outputs use the reserved "editorial-" prefix,
so they can never replace a model-exact render of the same subject. The normal renders pass
refuses any renders/ file with that prefix, so re-rendering cannot overwrite editorial files.
Provenance: ASSET_LICENSES.md and docs/IMAGE_INTEGRATION_REPORT.md.
"""

import hashlib
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public/images/campaign")
MANIFEST = os.path.join(ROOT, "lib/image-manifest.json")
WIDTHS = [480, 800, 1200, 1600, 2400]
AVIF_Q, WEBP_Q = 58, 80
EDITORIAL_PREFIX = "editorial-"

# owner-supplied source file -> (manifest name, SHA-256, native width, native height)
EDITORIAL = {
    "campaign-hero.png": ("editorial-campaign-hero", "b50e357c76cd2903185ec9b1ee63a8d107801128a4afe02a44c4083cd56916e2", 1774, 887),
    "front-three-quarter.png": ("editorial-front-three-quarter", "21dd2a503d2346f200ff445b8423c0073fbef47c406cbba8330d3534dcbda9a0", 1536, 1024),
    "rear-three-quarter.png": ("editorial-rear-three-quarter", "61e954b93ecd703ae2b4364218637e74fd378cd5e92f66e3c14dd1cc83b5d073", 1536, 1024),
}


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def collect_renders(src):
    sources = {}
    if os.path.isdir(src):
        for f in sorted(os.listdir(src)):
            if not f.endswith(".png"):
                continue
            if f.startswith(EDITORIAL_PREFIX):
                print(f"refuse {f}: the '{EDITORIAL_PREFIX}' prefix is reserved for --editorial sources")
                continue
            sources[f[:-4]] = os.path.join(src, f)
    for legacy in ("story-cinematic", "story-wheel", "story-light", "story-glass"):
        sources.setdefault(legacy, os.path.join(ROOT, "public/images", f"{legacy}.webp"))
    return sources


def collect_editorial(src):
    sources = {}
    for fname, (name, digest, w, h) in EDITORIAL.items():
        path = os.path.join(src, fname)
        if not os.path.isfile(path) or os.path.islink(path):
            sys.exit(f"missing editorial source {path} (see docs/IMAGE_INTEGRATION_REPORT.md)")
        got = sha256(path)
        if got != digest:
            sys.exit(f"{fname}: SHA-256 {got} does not match the recorded {digest}")
        with Image.open(path) as im:
            if im.size != (w, h):
                sys.exit(f"{fname}: {im.size[0]}x{im.size[1]} does not match the recorded {w}x{h}")
        sources[name] = path
    return sources


def main(argv):
    if argv and argv[0] == "--editorial":
        sources = collect_editorial(argv[1] if len(argv) > 1 else os.path.join(ROOT, "editorial-src"))
    else:
        sources = collect_renders(argv[0] if argv else os.path.join(ROOT, "renders"))

    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    if os.path.exists(MANIFEST):
        manifest = json.load(open(MANIFEST))

    for name, path in sources.items():
        if not os.path.exists(path):
            print(f"skip {name}: missing {path}")
            continue
        im = Image.open(path).convert("RGB")
        w, h = im.size
        # never enlarge: every width is <= the native width
        widths = [x for x in WIDTHS if x < w] + [w if w <= max(WIDTHS) else max(WIDTHS)]
        widths = sorted(set(widths))
        src_mtime = os.path.getmtime(path)
        for tw in widths:
            th = round(h * tw / w)
            for ext, kw in (("avif", {"quality": AVIF_Q, "speed": 6}), ("webp", {"quality": WEBP_Q, "method": 6})):
                dst = os.path.join(OUT, f"{name}-{tw}.{ext}")
                if os.path.exists(dst) and os.path.getmtime(dst) >= src_mtime:
                    continue
                (im if tw == w else im.resize((tw, th), Image.LANCZOS)).save(dst, ext.upper(), **kw)
        manifest[name] = {"w": w, "h": h, "widths": widths}
        print(f"{name}: {w}x{h} -> {widths}")

    with open(MANIFEST, "w") as fh:
        json.dump(dict(sorted(manifest.items())), fh, indent=2)
        fh.write("\n")
    print(f"wrote {MANIFEST}")


if __name__ == "__main__":
    main(sys.argv[1:])
