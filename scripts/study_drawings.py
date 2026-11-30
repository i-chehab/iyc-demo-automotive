"""
Derive the two sketch-stage design studies from the ARC-01 side elevation.

  python3 scripts/study_drawings.py

Reads public/drawings/arc01-side.svg (written by blender/build_concept.py), applies a smooth
proportion change to every outline point, and writes public/drawings/study-02-longline.svg and
study-03-fieldline.svg. Each drawing shows the study in solid lines over ARC-01 in dashes.
These are line drawings only: no surface model exists for either study.
"""

import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIDE = os.path.join(ROOT, "public/drawings/arc01-side.svg")

# Drawing frame of arc01-side.svg: 1000 units per metre, rear bumper at x=200, ground at y=1400.
X_REAR, LENGTH = -2.31, 4.62
X_AXLE_F, X_AXLE_R = 1.38, -1.42
WB = X_AXLE_F - X_AXLE_R


def to_m(px, py):
    return (px - 200) / 1000 + X_REAR, (1400 - py) / 1000


def to_px(x, z):
    return (x - X_REAR) * 1000 + 200, 1400 - z * 1000


def clip(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def smooth(t):
    t = clip(t)
    return t * t * (3 - 2 * t)


def longline(x, z):
    """+120 mm wheelbase, +350 mm rear overhang, tail lowered up to 40 mm."""
    dx = -0.12 * clip((X_AXLE_F - x) / WB) - 0.35 * clip((X_AXLE_R - x) / (X_AXLE_R - X_REAR))
    dz = -0.04 * smooth((-0.4 - x) / 1.9) * smooth((z - 0.55) / 0.45)
    return x + dx, z + dz


def fieldline(x, z):
    """Roof carried rearward: up to +160 mm at the tail, only above the shoulder."""
    rear = smooth((-0.15 - x) / 1.55)
    upper = smooth((z - 0.86) / 0.3)
    return x, z + 0.16 * rear * upper


def warp_path(d, fn):
    def rep(m):
        x, z = to_m(float(m.group(1)), float(m.group(2)))
        px, py = to_px(*fn(x, z))
        return f"{px:.1f},{py:.1f}"

    return re.sub(r"(-?\d+\.?\d*),(-?\d+\.?\d*)", rep, d)


def build(name, title, fn, shift_axle):
    src = open(SIDE).read()
    paths = re.findall(r'<path class="(\w+)" d="([^"]+)"[^>]*/>', src)
    if not paths:
        paths = re.findall(r'<path class="(\w+)" d="([^"]+)"', src)
    width = {"body": 5, "canopy": 3, "line": 2}
    ghost, study = [], []
    for cls, d in paths:
        if cls == "body":
            ghost.append(f'<path class="ghost" d="{d}" stroke-width="2.5" stroke-dasharray="14 12" opacity="0.45"/>')
        study.append(f'<path class="{cls}" d="{warp_path(d, fn)}" stroke-width="{width.get(cls, 2)}"/>')
    for ax in (X_AXLE_F, X_AXLE_R):
        nx, _ = fn(ax, 0.352) if shift_axle else (ax, 0)
        cx, cy = to_px(nx, 0.352)
        study.append(f'<circle class="tyre" cx="{cx:.1f}" cy="{cy:.1f}" r="352" stroke-width="4"/>')
        study.append(f'<circle class="rim" cx="{cx:.1f}" cy="{cy:.1f}" r="268" stroke-width="2" opacity="0.55"/>')
        study.append(f'<line class="axis" x1="{cx:.1f}" y1="448" x2="{cx:.1f}" y2="1520" stroke-width="1.5" stroke-dasharray="4 12" opacity="0.5"/>')
    x0, _ = to_px(fn(X_REAR, 0.6)[0], 0)
    vb_x = min(-470, x0 - 200)  # shared frame so both studies draw at the same scale
    width_vb = 5020 - vb_x
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb_x:.0f} 120 {width_vb:.0f} 1440" fill="none" '
        f'stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">\n<title>{title}</title>\n'
        + "\n".join(ghost + study)
        + f'\n<line class="ground" x1="{vb_x:.0f}" y1="1400" x2="5020" y2="1400" stroke-width="2"/>\n</svg>\n'
    )
    out = os.path.join(ROOT, "public/drawings", name)
    open(out, "w").write(svg)
    print("wrote", out)


build("study-02-longline.svg", "Study 02 Longline, side elevation over ARC-01 (dashed)", longline, True)
build("study-03-fieldline.svg", "Study 03 Fieldline, side elevation over ARC-01 (dashed)", fieldline, False)
