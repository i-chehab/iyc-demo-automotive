"""
Initial transfer per route from a static build: module JS, CSS and HTML (gzip -9),
plus the preloaded hero image (the 1600w-class candidate a 1440 px desktop picks). Other
images are lazy and depend on the viewport, so measure those in a browser.

  python3 scripts/measure_budget.py [out_dir]
"""

import gzip
import os
import re
import sys

OUT = sys.argv[1] if len(sys.argv) > 1 else "out"


def gz(path):
    with open(path, "rb") as fh:
        return len(gzip.compress(fh.read(), 9))


rows = []
for root, _dirs, files in os.walk(OUT):
    if "index.html" not in files or "_next" in root:
        continue
    page = os.path.join(root, "index.html")
    html = open(page, encoding="utf8").read()
    tags = re.findall(r"<script[^>]*src=\"(/_next/static/[^\"]+\.js)\"[^>]*>", html)
    nomodule = {m for m in re.findall(r"<script[^>]*src=\"(/_next/static/[^\"]+\.js)\"[^>]*noModule[^>]*>", html)}
    js = sum(gz(OUT + j) for j in set(tags) if j not in nomodule)
    css = sum(gz(OUT + c) for c in set(re.findall(r"href=\"(/_next/static/[^\"]+\.css)\"", html)))
    # hero preload: either href= or imageSrcSet= (React emits the latter for srcset preloads);
    # report the 1600w candidate, i.e. what a ~1440 px desktop at DPR 1 fetches
    hero = re.findall(r"<link rel=\"preload\"[^>]*as=\"image\"[^>]*href=\"([^\"]+)\"", html)
    for srcset in re.findall(r"<link rel=\"preload\"[^>]*as=\"image\"[^>]*imageSrcSet=\"([^\"]+)\"", html):
        cands = [c.strip().split(" ") for c in srcset.split(",")]
        pick = [u for u, w in cands if int(w[:-1]) >= 1440] or [cands[-1][0]]
        hero.append(pick[0])
    hero_kb = sum(os.path.getsize(OUT + h) for h in hero if os.path.exists(OUT + h)) / 1024
    route = "/" + os.path.relpath(root, OUT).replace(os.sep, "/") + "/"
    rows.append((route.replace("/./", "/"), gz(page) / 1024, js / 1024, css / 1024, hero_kb))

print(f"{'route':34} {'html':>7} {'js':>7} {'css':>6} {'hero img':>9}  (KiB, gzip -9; JS excludes nomodule polyfills)")
for r in sorted(rows):
    print(f"{r[0]:34} {r[1]:7.1f} {r[2]:7.1f} {r[3]:6.1f} {r[4]:9.1f}")
