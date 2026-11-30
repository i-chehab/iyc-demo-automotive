"""
Encode campaign renders into responsive AVIF + WebP variants and write lib/image-manifest.json.

  python3 scripts/encode_images.py [renders_dir]

Sources: renders/*.png from blender/campaign_stills.py (lossless, not committed) plus the
committed V2 stills in public/images/ (story-*.webp, re-encoded only into smaller variants;
the originals are left untouched because the configurator poster and V2 links use them).
Output: public/images/campaign/<name>-<width>.(avif|webp). Unchanged outputs are skipped.
Needs Pillow with AVIF support (Pillow >= 11.3 wheels include it).
"""

import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "renders")
OUT = os.path.join(ROOT, "public/images/campaign")
MANIFEST = os.path.join(ROOT, "lib/image-manifest.json")
WIDTHS = [480, 800, 1200, 1600, 2400]
AVIF_Q, WEBP_Q = 58, 80

sources = {}
if os.path.isdir(SRC):
    for f in sorted(os.listdir(SRC)):
        if f.endswith(".png"):
            sources[f[:-4]] = os.path.join(SRC, f)
for legacy in ("story-cinematic", "story-wheel", "story-light", "story-glass"):
    sources.setdefault(legacy, os.path.join(ROOT, "public/images", f"{legacy}.webp"))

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
