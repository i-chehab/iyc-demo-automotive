"""
Ostrel ARC-01 — procedural concept vehicle generator (v2).

Original, fictional design. Every surface is generated from the parametric
lines below; no external meshes, scans, textures or reference blueprints.

Run (headless):
  blender --background --factory-startup --python blender/build_concept.py -- \
      --out public/models/arc01.glb --svg public/drawings [--render public/images]

Outputs
  * GLB with named meshes (Body, Rim_<Design>_<corner>, Tyre_*, Disc_*, Caliper_*)
    and named materials the web app re-skins at runtime.
  * SVG side elevation + plan drawings derived from the same geometry.
  * Optional Cycles stills (poster, social preview, story shots, ground shadow).

Construction
  The body is a loft of cross-sections. Each half-section is built from seven
  feature lines that run the length of the car (floor, sill, widest line,
  shoulder crease, beltline/fender crown, roof rail/hood edge, centreline).
  Spans between them are sampled separately, so creases stay crisp and land
  on fixed mesh columns. Glass, lamps, seams and trim are thin surface-following
  solids placed in the body's (x, column) parameter space.

Axes: Blender X = forward, Y = left, Z = up. glTF export converts to Y-up.
Units: metres.
"""

import math
import os
import sys
from functools import lru_cache

import bmesh
import bpy
import numpy as np
from mathutils import Vector

# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default=None):
    if name in argv:
        return argv[argv.index(name) + 1]
    return default


OUT_GLB = arg("--out", "public/models/arc01.glb")
OUT_SVG = arg("--svg", None)
OUT_RENDER = arg("--render", None)
OUT_PREVIEW = arg("--preview", None)
RENDER_SAMPLES = int(arg("--samples", "96"))
RENDER_PCT = int(arg("--pct", "100"))   # resolution percentage, for quick composition checks
ONLY_SHOTS = [s for s in (arg("--shots", "") or "").split(",") if s]

# --------------------------------------------------------------------------
# Proportions (digital study model, not a production specification)
# --------------------------------------------------------------------------

LENGTH = 4.62
X_REAR, X_FRONT = -LENGTH / 2, LENGTH / 2
WHEELBASE = 2.80
X_AXLE_F = X_FRONT - 0.93
X_AXLE_R = X_AXLE_F - WHEELBASE
WHEEL_R = 0.352          # tyre outer radius
RIM_R = 0.268            # rim bead seat radius
TYRE_W = 0.265
TRACK_Y = 0.83           # wheel centre plane offset from centreline
ARCH_R = 0.388
ARCH_Z = WHEEL_R + 0.008
R_TAIL = 0.075           # fillet radius around the flat Kamm tail


def pchip(points):
    """Monotone cubic interpolation (Fritsch–Carlson) over (x, value) knots."""
    xs = np.array([p[0] for p in points], dtype=float)
    ys = np.array([p[1] for p in points], dtype=float)
    order = np.argsort(xs)
    xs, ys = xs[order], ys[order]
    h = np.diff(xs)
    d = np.diff(ys) / h
    m = np.zeros_like(ys)
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1):
        if d[i - 1] * d[i] <= 0:
            m[i] = 0.0
        else:
            w1 = 2 * h[i] + h[i - 1]
            w2 = h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    xs_l, ys_l, h_l, m_l = xs.tolist(), ys.tolist(), h.tolist(), m.tolist()
    n = len(xs_l)

    def f(u):
        u = min(max(u, xs_l[0]), xs_l[-1])
        i = 0
        lo, hi = 0, n - 2
        while lo < hi:  # binary search for the interval
            mid = (lo + hi + 1) // 2
            if xs_l[mid] <= u:
                lo = mid
            else:
                hi = mid - 1
        i = lo
        t = (u - xs_l[i]) / h_l[i]
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys_l[i] + (t3 - 2 * t2 + t) * h_l[i] * m_l[i]
                + (-2 * t3 + 3 * t2) * ys_l[i + 1] + (t3 - t2) * h_l[i] * m_l[i + 1])

    return f


# Feature lines along the car (x from tail -2.31 to nose +2.31).
# z: heights; w: half-widths.  The nose closes to a rounded wedge at the
# leading edge (all lines converge), the tail is a flat Kamm face with a fillet.
ZF = pchip([(2.31, .448), (2.27, .37), (2.2, .30), (2.05, .215), (1.8, .165), (1.2, .135),
            (-1.2, .135), (-1.75, .17), (-2.0, .24), (-2.2, .31), (-2.31, .34)])
ZS = pchip([(2.31, .45), (2.2, .40), (2.0, .34), (1.6, .30), (1.0, .28), (-1.0, .28),
            (-1.7, .31), (-2.0, .36), (-2.31, .40)])
ZW = pchip([(2.31, .452), (2.2, .47), (2.0, .48), (1.38, .50), (0.0, .49), (-1.42, .52),
            (-2.0, .53), (-2.31, .53)])
ZH = pchip([(2.31, .455), (2.24, .53), (2.12, .62), (1.95, .70), (1.65, .76), (1.38, .775),
            (1.0, .762), (0.5, .735), (0.0, .722), (-0.6, .74), (-1.0, .78), (-1.42, .82),
            (-1.85, .815), (-2.1, .80), (-2.31, .78)])
Z6 = pchip([(2.31, .458), (2.24, .56), (2.12, .65), (1.95, .735), (1.65, .79), (1.38, .805),
            (1.0, .808), (0.62, .81), (0.3, .815), (0.0, .818), (-0.5, .826), (-1.0, .848),
            (-1.42, .87), (-1.85, .865), (-2.1, .86), (-2.31, .855)])
Z7 = pchip([(2.31, .46), (2.24, .575), (2.12, .665), (1.95, .735), (1.65, .77), (1.38, .785),
            (1.0, .80), (0.72, .81), (0.60, .83), (0.45, .885), (0.3, .95), (0.0, 1.06),
            (-0.28, 1.15), (-0.55, 1.17), (-0.85, 1.155), (-1.15, 1.105), (-1.45, 1.025),
            (-1.75, .94), (-2.0, .89), (-2.31, .875)])
Z8 = pchip([(2.31, .462), (2.24, .58), (2.12, .665), (1.95, .725), (1.65, .755), (1.38, .765),
            (1.0, .785), (0.72, .80), (0.60, .825), (0.45, .895), (0.3, .965), (0.0, 1.09),
            (-0.28, 1.185), (-0.55, 1.205), (-0.85, 1.19), (-1.15, 1.135), (-1.45, 1.045),
            (-1.75, .95), (-2.0, .90), (-2.31, .885)])
WMAX = pchip([(2.31, .66), (2.28, .72), (2.22, .79), (2.12, .855), (1.95, .91), (1.7, .945),
              (1.38, .958), (1.0, .95), (0.4, .935), (-0.3, .935), (-0.9, .955), (-1.42, .978),
              (-1.85, .97), (-2.1, .945), (-2.31, .91)])
W6 = pchip([(2.31, .64), (2.22, .72), (2.1, .77), (1.9, .80), (1.38, .815), (1.0, .80),
            (0.62, .765), (0.3, .745), (0.0, .735), (-0.5, .73), (-1.0, .745), (-1.42, .80),
            (-1.85, .83), (-2.1, .84), (-2.31, .84)])
W7 = pchip([(2.31, .50), (2.2, .53), (1.9, .56), (1.38, .57), (1.0, .585), (0.72, .62),
            (0.60, .68), (0.45, .685), (0.2, .665), (-0.28, .625), (-0.55, .61), (-0.85, .585),
            (-1.15, .56), (-1.45, .55), (-1.75, .58), (-2.0, .66), (-2.31, .72)])

# Column layout of a half-section (0 = bottom centre ... V_TOP = top centre)
GROUP_SEGS = {"A": [2, 2, 2, 2], "B": [2, 2, 3, 3], "C": [3, 3], "D": [4, 4]}
N_ROOF = 12
V_SILL = sum(GROUP_SEGS["A"])                 # sill-top crease
V_WIDE = V_SILL + 4                           # widest line
V_SHOULDER = V_SILL + sum(GROUP_SEGS["B"])     # shoulder crease
V_BELT = V_SHOULDER + sum(GROUP_SEGS["C"])     # beltline / fender crown
V_RAIL = V_BELT + sum(GROUP_SEGS["D"])         # roof rail / hood edge
V_TOP = V_RAIL + N_ROOF                        # top centre
NVH = V_TOP + 1


def _cr(p0, p1, p2, p3, t):
    t2, t3 = t * t, t * t * t
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                  + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)


def _group(points, segs):
    """Catmull–Rom through points; returns samples excluding the last point."""
    P = [np.asarray(p, dtype=float) for p in points]
    ext = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    out = []
    for i, n in enumerate(segs):
        for k in range(n):
            out.append(_cr(ext[i], ext[i + 1], ext[i + 2], ext[i + 3], k / n))
    return out


def _crowned_mid(a, b, crown):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    L = float(np.hypot(*d))
    if L < 1e-9:
        return (a + b) / 2
    nrm = np.array([d[1], -d[0]]) / L  # outward for CCW traversal
    return (a + b) / 2 + nrm * crown * min(1.0, L / 0.2)


def tail_inset(x):
    d = x - X_REAR
    if d >= R_TAIL:
        return 0.0
    d = max(d, 0.0)
    return R_TAIL - math.sqrt(max(R_TAIL ** 2 - (R_TAIL - d) ** 2, 0.0))


@lru_cache(maxsize=200000)
def half_section(x):
    """(NVH, 2) array of (y, z) from bottom centre round the left side to top centre."""
    zf, zs, zw, zh = ZF(x), ZS(x), ZW(x), ZH(x)
    z6, z7, z8 = Z6(x), Z7(x), Z8(x)
    W, w6, w7 = WMAX(x), W6(x), W7(x)
    w_sill = W - 0.032
    w_sh = W - 0.016
    dz = min(0.045, 0.4 * (zs - zf))
    p0 = (0.0, zf)
    q = (max(W - 0.36, 0.0), zf)
    p1 = (W - 0.10, zf + 0.15 * dz)
    p2 = (w_sill, zf + dz)
    p3 = (w_sill, zs)
    p4 = (W, zw)
    p5 = (w_sh, zh)
    p6 = (w6, z6)
    p7 = (w7, z7)
    pts = []
    pts += _group([p0, q, p1, p2, p3], GROUP_SEGS["A"])
    pts += _group([p3, _crowned_mid(p3, p4, -0.008), p4, _crowned_mid(p4, p5, 0.016), p5],
                  GROUP_SEGS["B"])
    pts += _group([p5, _crowned_mid(p5, p6, 0.02), p6], GROUP_SEGS["C"])
    pts += _group([p6, _crowned_mid(p6, p7, 0.01), p7], GROUP_SEGS["D"])
    c = np.array([0.55 * w7, z8])
    P7, P8 = np.array(p7), np.array([0.0, z8])
    for k in range(N_ROOF + 1):
        t = k / N_ROOF
        pts.append((1 - t) ** 2 * P7 + 2 * (1 - t) * t * c + t * t * P8)
    arr = np.array(pts)
    arr[0, 0] = 0.0
    arr[-1, 0] = 0.0
    inset = tail_inset(x)
    if inset > 0:
        arr = _inset_half(arr, inset)
    arr.setflags(write=False)
    return arr


def _inset_half(arr, d):
    """Shrink a half-section by d at its extremes (affine, so it can never fold)."""
    out = arr.copy()
    ymax = float(arr[:, 0].max())
    z0, z1 = float(arr[:, 1].min()), float(arr[:, 1].max())
    zc, hz = (z0 + z1) / 2, (z1 - z0) / 2
    out[:, 0] = arr[:, 0] * (1 - d / ymax)
    out[:, 1] = zc + (arr[:, 1] - zc) * (1 - d / hz)
    return out


def S(x, v, sgn=1):
    """Surface point at station x, fractional column v (0..V_TOP), side sgn."""
    sec = half_section(round(float(x), 6))
    v = min(max(v, 0.0), V_TOP)
    i = min(int(v), V_TOP - 1)
    t = v - i
    y, z = sec[i] * (1 - t) + sec[i + 1] * t
    return np.array([x, sgn * y, z])


def S_normal(x, v, sgn=1):
    h = 0.004
    dx = S(x + h, v, sgn) - S(x - h, v, sgn)
    i = min(int(v), V_TOP - 1)
    dv = S(x, i + 0.98, sgn) - S(x, i + 0.02, sgn)
    n = np.cross(dx, dv)
    L = np.linalg.norm(n)
    if L < 1e-12:
        return np.array([0.0, sgn, 0.0])
    n /= L
    p = S(x, v, sgn)
    if np.dot(n, p - np.array([x, 0.0, 0.55])) < 0:
        n = -n
    return n


def half_width_at(x, z):
    """Outermost |y| of the body section at station x and height z."""
    sec = half_section(round(float(x), 6))
    best = 0.0
    for i in range(len(sec) - 1):
        (y0, z0), (y1, z1) = sec[i], sec[i + 1]
        if (z0 - z) * (z1 - z) <= 0 and z0 != z1:
            t = (z - z0) / (z1 - z0)
            best = max(best, y0 + (y1 - y0) * t)
    return best


def surface_x(y, z, end):
    """X of the body surface at (|y|, z), searching from the given end."""
    y = abs(y)
    if end == "front":
        lo, hi = X_FRONT - 0.7, X_FRONT
    else:
        lo, hi = X_REAR, X_REAR + 0.7
    for _ in range(30):
        mid = 0.5 * (lo + hi)
        inside = half_width_at(mid, z) >= y
        if end == "front":
            lo, hi = (mid, hi) if inside else (lo, mid)
        else:
            lo, hi = (lo, mid) if inside else (mid, hi)
    return 0.5 * (lo + hi)


# --------------------------------------------------------------------------
# Mesh helpers
# --------------------------------------------------------------------------

def link(obj, coll=None):
    (coll or bpy.context.scene.collection).objects.link(obj)
    return obj


def new_obj(name, me, mat=None, parent=None):
    obj = bpy.data.objects.new(name, me)
    if mat is not None:
        me.materials.append(mat)
    link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def mesh_obj(name, verts, faces, mat, parent=None, recalc=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    me.validate(clean_customdata=False)
    me.update()
    obj = new_obj(name, me, mat, parent)
    if recalc:
        recalc_normals(obj)
    return obj


def shade(obj, sharp_angle_deg=None):
    me = obj.data
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if sharp_angle_deg is not None:
        bm = bmesh.new()
        bm.from_mesh(me)
        lim = math.radians(sharp_angle_deg)
        for e in bm.edges:
            if len(e.link_faces) == 2:
                if e.link_faces[0].normal.angle(e.link_faces[1].normal, 0) > lim:
                    e.smooth = False
            else:
                e.smooth = False
        bm.to_mesh(me)
        bm.free()
    me.update()


def recalc_normals(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()


def strip_solid(name, outer_pts, inner_pts, mat, parent=None, sharp=40, closed=True):
    """Solid from two (n, k, 3) sheets (outer / inner) with side walls.
    closed=False drops the inner sheet (parts that sit on the body are only seen from outside)."""
    outer = np.asarray(outer_pts, dtype=float)
    inner = np.asarray(inner_pts, dtype=float)
    n, k, _ = outer.shape
    verts = list(outer.reshape(-1, 3)) + list(inner.reshape(-1, 3))
    off = n * k
    faces = []
    for i in range(n - 1):
        for j in range(k - 1):
            a, b, c, d = i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j
            faces.append((a, b, c, d))
            if closed:
                faces.append((off + d, off + c, off + b, off + a))
    for i in range(n - 1):
        for j in (0, k - 1):
            a, b = i * k + j, (i + 1) * k + j
            if j == 0:
                faces.append((a, b, off + b, off + a))
            else:
                faces.append((off + a, off + b, b, a))
    for i in (0, n - 1):
        for j in range(k - 1):
            a, b = i * k + j, i * k + j + 1
            if i == 0:
                faces.append((off + a, off + b, b, a))
            else:
                faces.append((a, b, off + b, off + a))
    if not closed:
        # open skins can't use recalc; orient them so the outer sheet faces away from the inner one
        V = np.array(verts)
        score = 0.0
        for f in faces[: max(1, (n - 1) * (k - 1))]:
            a, b, c = V[f[0]], V[f[1]], V[f[2]]
            score += float(np.dot(np.cross(b - a, c - a), outer.reshape(-1, 3)[f[0]] - inner.reshape(-1, 3)[f[0]]))
        if score < 0:
            faces = [tuple(reversed(f)) for f in faces]
    obj = mesh_obj(name, verts, faces, mat, parent, recalc=closed)
    shade(obj, sharp_angle_deg=sharp)
    return obj


def revolve(name, profile, segments, mat, parent=None, closed=True):
    """Lathe an (r, a) profile around the axle (local Y)."""
    verts, faces = [], []
    k = len(profile)
    for s in range(segments):
        ang = 2 * math.pi * s / segments
        ca, sa = math.cos(ang), math.sin(ang)
        for r, a in profile:
            verts.append((r * ca, a, r * sa))
    kmax = k if closed else k - 1
    for s in range(segments):
        s2 = (s + 1) % segments
        for j in range(kmax):
            j2 = (j + 1) % k
            faces.append((s * k + j, s * k + j2, s2 * k + j2, s2 * k + j))
    return mesh_obj(name, verts, faces, mat, parent)


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    o.data.name = name
    return o


# --------------------------------------------------------------------------
# Materials (names are the runtime contract with the web app)
# --------------------------------------------------------------------------

def material(name, color, metallic=0.0, roughness=0.5, coat=0.0,
             transmission=0.0, emission=None, strength=0.0, coat_rough=0.03):
    mat = bpy.data.materials.new(name)
    try:
        mat.use_nodes = True
    except AttributeError:
        pass
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    mat.diffuse_color = (*color, 1.0)
    return mat


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = {
    "Paint": material("Paint", srgb("#2b2d30"), metallic=0.6, roughness=0.34, coat=1.0),
    "Canopy": material("Canopy", srgb("#0b0d10"), metallic=0.0, roughness=0.03, coat=1.0),
    "Trim": material("Trim", srgb("#3a3b3d"), metallic=1.0, roughness=0.3),
    "Satin": material("Satin", srgb("#141516"), metallic=0.2, roughness=0.55),
    "Tyre": material("Tyre", srgb("#161616"), roughness=0.82),
    "Rim": material("Rim", srgb("#3b3c3f"), metallic=1.0, roughness=0.32),
    "Disc": material("Disc", srgb("#5a5c5e"), metallic=1.0, roughness=0.42),
    "Caliper": material("Caliper", srgb("#1b1c1d"), metallic=0.25, roughness=0.4),
    "Cavity": material("Cavity", srgb("#060708"), roughness=0.9),
    "LampFront": material("LampFront", srgb("#f4f1ea"), roughness=0.2,
                          emission=srgb("#f4f1ea"), strength=6.0),
    "LampRear": material("LampRear", srgb("#5a0b0b"), roughness=0.2,
                         emission=srgb("#ff2a1f"), strength=4.0),
}

root = bpy.data.objects.new("ARC01", None)
link(root)
PARTS = []   # body-attached parts, joined into "Body" before export


def part(obj):
    PARTS.append(obj)
    return obj


# --------------------------------------------------------------------------
# Body shell
# --------------------------------------------------------------------------

def body_stations():
    k = np.arange(12)
    rear = X_REAR + R_TAIL * (1 - np.cos(k / 12 * math.pi / 2))
    mid = np.linspace(X_REAR + R_TAIL, 1.95, 176, endpoint=False)
    t = np.linspace(0, 1, 44)
    front = 1.95 + (X_FRONT - 0.002 - 1.95) * np.sin(t * math.pi / 2)
    return np.concatenate([rear, mid, front])


def ring(x):
    sec = half_section(round(float(x), 6))
    left = [(x, y, z) for y, z in sec]
    right = [(x, -y, z) for y, z in sec[-2:0:-1]]
    return left + right


def build_body():
    xs = body_stations()
    rings = [ring(x) for x in xs]
    nv = len(rings[0])
    verts = [p for r in rings for p in r]
    faces = []
    nu = len(rings)
    for i in range(nu - 1):
        for j in range(nv):
            j2 = (j + 1) % nv
            faces.append((i * nv + j, i * nv + j2, (i + 1) * nv + j2, (i + 1) * nv + j))
    # flat tail cap and nose closure as single n-gons (triangulated on export)
    faces.append(tuple(reversed(range(nv))))
    faces.append(tuple((nu - 1) * nv + j for j in range(nv)))
    return mesh_obj("Body", verts, faces, MAT["Paint"], root)


body = build_body()

# Wheel arches: boolean cutters (cavity material transfers onto the cut faces)
cutters = []
for ax in (X_AXLE_F, X_AXLE_R):
    for side in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=112, radius=ARCH_R, depth=0.70,
                                            location=(ax, side * (TRACK_Y + 0.20), ARCH_Z),
                                            rotation=(math.pi / 2, 0, 0))
        c = bpy.context.active_object
        c.data.materials.append(MAT["Cavity"])
        cutters.append(c)

for c in cutters:
    mod = body.modifiers.new("arch", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.solver = "EXACT"
    mod.object = c
    try:
        mod.material_mode = "TRANSFER"
    except (AttributeError, TypeError):
        pass
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier=mod.name)
for c in cutters:
    bpy.data.objects.remove(c, do_unlink=True)
shade(body, sharp_angle_deg=34)
for poly in body.data.polygons:   # the planar tail cap (re-triangulated by the boolean) shades flat
    if poly.center.x < X_REAR + 0.001 and poly.normal.x < -0.999:
        poly.use_smooth = False
part(body)

# --------------------------------------------------------------------------
# Surface-following parts in (x, column) parameter space
# --------------------------------------------------------------------------


def sheet(name, fn, ns, nr, mat, off=0.0025, thick=0.003, sharp=40):
    """fn(s, r) -> (x, v, sgn). Builds a thin solid offset along the body normal."""
    outer, inner = [], []
    for i in range(ns):
        ro, ri = [], []
        for j in range(nr):
            x, v, sg = fn(i / (ns - 1), j / (nr - 1))
            p = S(x, v, sg)
            n = S_normal(x, v, sg)
            ro.append(p + n * off)
            ri.append(p + n * (off - thick))
        outer.append(ro)
        inner.append(ri)
    return part(strip_solid(name, outer, inner, mat, root, sharp=sharp, closed=False))


def ribbon(name, path, mat, width=0.0045, off=0.0007, depth=0.003):
    """path: list of (x, v, sgn). Thin band lying on the surface along the path."""
    P = [S(x, v, s) for x, v, s in path]
    N = [S_normal(x, v, s) for x, v, s in path]
    outer, inner = [], []
    for i in range(len(P)):
        a = P[max(i - 1, 0)]
        b = P[min(i + 1, len(P) - 1)]
        T = b - a
        B = np.cross(N[i], T)
        B /= max(np.linalg.norm(B), 1e-9)
        o = P[i] + N[i] * off
        u = P[i] + N[i] * (off - depth)
        outer.append([o - B * width / 2, o + B * width / 2])
        inner.append([u - B * width / 2, u + B * width / 2])
    return part(strip_solid(name, outer, inner, mat, root, sharp=60, closed=False))


def lerp(a, b, t):
    return a + (b - a) * t


def polyline(knots, n_per=24):
    """Linear (x, v) path through knots, densely sampled."""
    out = []
    for (x0, v0), (x1, v1) in zip(knots[:-1], knots[1:]):
        for k in range(n_per):
            t = k / n_per
            out.append((lerp(x0, x1, t), lerp(v0, v1, t)))
    out.append(knots[-1])
    return out


# ---- Glass ------------------------------------------------------------------
X_COWL, X_HEADER = 0.60, -0.27
X_ROOF_END, X_BACKLIGHT_END = -0.80, -1.66
SIDE_GLASS_FRONT = 0.47
SIDE_GLASS_REAR_LO, SIDE_GLASS_REAR_HI = -1.10, -0.80
WS_EDGE = 1.0     # columns kept between roof rail and windshield / backlight


def across(s_x0, s_x1, v_edge):
    """(s, r) -> (x, v, sgn) spanning both sides over the roof span."""
    def fn(s, r):
        x = lerp(s_x0, s_x1, s)
        u = r * 2 - 1
        v = V_TOP - (V_TOP - v_edge) * abs(u)
        return x, v, (1 if u >= 0 else -1)
    return fn


sheet("Glass_Windshield", across(X_COWL - 0.01, X_HEADER, V_RAIL + WS_EDGE), 40, 41, MAT["Canopy"])
sheet("Glass_Rear", across(X_ROOF_END, X_BACKLIGHT_END, V_RAIL + WS_EDGE + 0.4), 36, 41, MAT["Canopy"])

DLO_LO, DLO_HI = V_BELT + 0.35, V_RAIL - 0.3


def side_glass_x(s, r):
    x_front = SIDE_GLASS_FRONT - 0.05 * r
    x_rear = lerp(SIDE_GLASS_REAR_LO, SIDE_GLASS_REAR_HI, r)
    return lerp(x_front, x_rear, s)


for sg, tag in ((1, "L"), (-1, "R")):
    sheet(f"Glass_Side_{tag}",
          lambda s, r, sg=sg: (side_glass_x(s, r), lerp(DLO_LO, DLO_HI, r), sg), 48, 10, MAT["Canopy"])
    # bright window surround following the glass outline
    loop = ([(side_glass_x(s, 0), DLO_LO) for s in np.linspace(0, 1, 60)]
            + [(side_glass_x(1, r), lerp(DLO_LO, DLO_HI, r)) for r in np.linspace(0, 1, 12)[1:]]
            + [(side_glass_x(s, 1), DLO_HI) for s in np.linspace(1, 0, 60)[1:]]
            + [(side_glass_x(0, r), lerp(DLO_LO, DLO_HI, r)) for r in np.linspace(1, 0, 8)[1:]])
    ribbon(f"Trim_DLO_{tag}", [(x, v, sg) for x, v in loop], MAT["Trim"], width=0.011, off=0.0034,
           depth=0.004)

# ---- Panel seams -----------------------------------------------------------
SEAM = dict(width=0.009, off=0.0008, depth=0.0025)   # a touch wider than life so it holds at web scale
V_DOOR_LO = V_SILL + 0.45
DOOR_F, DOOR_R_LO, DOOR_R_HI = 0.80, -0.56, -0.64
for sg, tag in ((1, "L"), (-1, "R")):
    door = polyline([(DOOR_F, V_BELT - 0.2), (DOOR_F, V_DOOR_LO + 0.3), (DOOR_F - 0.03, V_DOOR_LO),
                     (DOOR_R_LO + 0.03, V_DOOR_LO), (DOOR_R_LO, V_DOOR_LO + 0.3),
                     (DOOR_R_HI, V_BELT - 0.2)], 30)
    ribbon(f"Seam_Door_{tag}", [(x, v, sg) for x, v in door], MAT["Cavity"], **SEAM)
    # flush handle
    ribbon(f"Trim_Handle_{tag}", [(x, V_SHOULDER - 1.6, sg) for x in np.linspace(-0.34, -0.17, 12)],
           MAT["Trim"], width=0.017, off=0.0016, depth=0.004)

# hood: two shut lines along the fender joins plus front and cowl cross lines
HOOD_V = V_RAIL + 0.45
HOOD_X0, HOOD_X1 = 0.70, 2.02
for sg, tag in ((1, "L"), (-1, "R")):
    ribbon(f"Seam_Hood_{tag}", [(x, HOOD_V, sg) for x in np.linspace(HOOD_X0, HOOD_X1, 90)],
           MAT["Cavity"], **SEAM)
for name, x in (("Seam_Hood_Front", HOOD_X1), ("Seam_Cowl", HOOD_X0)):
    pts = [(x, V_TOP - (V_TOP - HOOD_V) * abs(u), 1 if u >= 0 else -1) for u in np.linspace(-1, 1, 61)]
    ribbon(name, pts, MAT["Cavity"], **SEAM)

# charge flap (left rear quarter)
cf = polyline([(-0.80, V_SHOULDER + 0.8), (-0.95, V_SHOULDER + 0.8), (-0.95, V_SHOULDER + 3.0),
               (-0.80, V_SHOULDER + 3.0), (-0.80, V_SHOULDER + 0.8)], 12)
ribbon("Seam_Flap", [(x, v, 1) for x, v in cf], MAT["Cavity"], **SEAM)

# ---- Camera pods (in place of mirrors) --------------------------------------


def pod(sg, tag):
    L, Wd, H = 0.17, 0.05, 0.044
    cx, cy, cz = 0.545, sg * 0.945, 0.862
    toe = math.radians(4) * sg
    ns, nr = 22, 20
    verts, faces = [], []
    ring_pts = []
    for i in range(ns):
        t = i / (ns - 1)
        f = math.sin(min(1.0, t / 0.42) * math.pi / 2) ** 0.75 * (1 - 0.18 * max(0, (t - 0.42) / 0.58))
        f = max(f, 0.02)
        x = cx + L / 2 - L * t
        rp = []
        for j in range(nr):
            a = 2 * math.pi * j / nr
            y = Wd / 2 * f * math.copysign(abs(math.cos(a)) ** 0.8, math.cos(a))
            z = H / 2 * f * math.copysign(abs(math.sin(a)) ** 0.8, math.sin(a)) - 0.004 * t
            yy = y * math.cos(toe) + (x - cx) * math.sin(toe)
            xx = (x - cx) * math.cos(toe) - y * math.sin(toe) + cx
            rp.append((xx, cy + yy, cz + z))
        ring_pts.append(rp)
    for rp in ring_pts:
        verts += rp
    for i in range(ns - 1):
        for j in range(nr):
            j2 = (j + 1) % nr
            faces.append((i * nr + j, i * nr + j2, (i + 1) * nr + j2, (i + 1) * nr + j))
    verts.append((cx + L / 2 + 0.002, cy, cz))
    tip = len(verts) - 1
    for j in range(nr):
        faces.append((tip, (j + 1) % nr, j))
    base = (ns - 1) * nr
    faces.append(tuple(base + j for j in range(nr)))
    o = mesh_obj(f"Pod_{tag}", verts, faces, MAT["Paint"], root)
    shade(o, sharp_angle_deg=50)
    part(o)
    # camera lens on the trailing face
    last = np.array(ring_pts[-1])
    c = last.mean(axis=0)
    lv, lf = [], []
    for j in range(24):
        a = 2 * math.pi * j / 24
        lv.append((c[0] - 0.002, c[1] + 0.012 * math.cos(a), c[2] + 0.012 * math.sin(a)))
    for j in range(24):
        a = 2 * math.pi * j / 24
        lv.append((c[0] + 0.004, c[1] + 0.012 * math.cos(a), c[2] + 0.012 * math.sin(a)))
    lf.append(tuple(range(24)))
    lf.append(tuple(range(47, 23, -1)))
    for j in range(24):
        j2 = (j + 1) % 24
        lf.append((j, j2, 24 + j2, 24 + j))
    lens = mesh_obj(f"Pod_Lens_{tag}", lv, lf, MAT["Canopy"], root)
    shade(lens, sharp_angle_deg=40)
    part(lens)
    # blade stalk from the door shoulder to the pod
    a0 = S(0.585, V_BELT - 0.4, sg) - np.array([0, sg * 0.012, 0.002])
    a1 = np.array([cx + 0.012, cy - sg * 0.008, cz - 0.006])
    outer, inner = [], []
    for k in range(10):
        t = k / 9
        p = a0 * (1 - t) + a1 * t
        w = 0.06 * (1 - 0.45 * t)
        outer.append([p + np.array([w / 2, 0, 0.005]), p + np.array([-w / 2, 0, 0.005])])
        inner.append([p + np.array([w / 2, 0, -0.005]), p + np.array([-w / 2, 0, -0.005])])
    part(strip_solid(f"Pod_Stalk_{tag}", outer, inner, MAT["Satin"], root, sharp=50))


pod(1, "L")
pod(-1, "R")

# ---- Nose and tail features (solved on the surface) -------------------------


def face_patch(name, mat, y0, y1, z0, z1, end="front", proud=0.003, depth=0.01, ny=72, nz=4,
               taper=0.35, round_ends=True):
    """Patch on the nose / tail face spanning y0..y1, z0..z1 (x solved per point)."""
    sgn = 1 if end == "front" else -1
    ys = np.linspace(y0, y1, ny)
    zc = 0.5 * (z0 + z1)
    grid = np.zeros((ny, nz, 3))
    for i, y in enumerate(ys):
        if round_ends:
            e = min(abs(y - y0), abs(y1 - y)) / max(abs(y1 - y0), 1e-6)
            k = 1 - (1 - min(e / 0.08, 1.0)) ** 2
            k = taper + (1 - taper) * k
        else:
            k = 1.0
        for j, z in enumerate(np.linspace(z0, z1, nz)):
            zz = zc + (z - zc) * k
            grid[i, j] = (surface_x(y, zz, end), y, zz)
    # normals from the grid (implicit surface x = X(y, z))
    outer = np.zeros_like(grid)
    inner = np.zeros_like(grid)
    for i in range(ny):
        for j in range(nz):
            a = grid[min(i + 1, ny - 1), j] - grid[max(i - 1, 0), j]
            b = grid[i, min(j + 1, nz - 1)] - grid[i, max(j - 1, 0)]
            n = np.cross(a, b)
            n /= max(np.linalg.norm(n), 1e-9)
            if n[0] * sgn < 0:
                n = -n
            outer[i, j] = grid[i, j] + n * proud
            inner[i, j] = grid[i, j] - n * depth
    return part(strip_solid(name, outer, inner, mat, root, sharp=50, closed=False))


# Front: one continuous light line over two smoked lamp lenses, a lower intake and splitter.
face_patch("Lens_Front_L", MAT["Canopy"], 0.40, 0.86, 0.578, 0.628, proud=0.002, ny=50, taper=0.55)
face_patch("Lens_Front_R", MAT["Canopy"], -0.86, -0.40, 0.578, 0.628, proud=0.002, ny=50, taper=0.55)
face_patch("Lamp_Front", MAT["LampFront"], -0.86, 0.86, 0.594, 0.612, proud=0.0045, ny=110, nz=3)
face_patch("Aperture_Intake", MAT["Cavity"], -0.50, 0.50, 0.262, 0.385, proud=0.0015, ny=70)
for i, z in enumerate((0.295, 0.325, 0.355)):
    face_patch(f"Intake_Slat_{i}", MAT["Satin"], -0.48, 0.48, z - 0.004, z + 0.004, proud=0.004,
               ny=50, nz=2, taper=0.9)
face_patch("Trim_Intake_Top", MAT["Trim"], -0.505, 0.505, 0.389, 0.396, proud=0.003, ny=70, nz=2,
           taper=0.9)
face_patch("Trim_Splitter", MAT["Satin"], -0.80, 0.80, 0.205, 0.228, proud=0.018, ny=90, nz=3)

# Rear: satin tail band carrying the rear light line; diffuser below.
face_patch("Tail_Band", MAT["Satin"], -0.86, 0.86, 0.725, 0.835, end="rear", proud=0.0025, ny=90)
face_patch("Tail_Lower", MAT["Satin"], -0.80, 0.80, 0.375, 0.48, end="rear", proud=0.002, ny=80,
           taper=0.6)
face_patch("Lamp_Rear", MAT["LampRear"], -0.90, 0.90, 0.783, 0.803, end="rear", proud=0.006,
           ny=110, nz=3)
face_patch("Trim_Tail", MAT["Trim"], -0.72, 0.72, 0.700, 0.706, end="rear", proud=0.003, ny=60,
           nz=2, taper=0.9)


def side_blade(sg):
    x0, x1 = X_AXLE_R + ARCH_R + 0.09, X_AXLE_F - ARCH_R - 0.09
    outer, inner = [], []
    for x in np.linspace(x0, x1, 70):
        t = (x - x0) / (x1 - x0)
        h = 0.034 * (0.3 + 0.7 * math.sin(math.pi * t) ** 0.3)
        zc = ZF(x) + 0.075
        ro, ri = [], []
        for z in (zc - h / 2, zc + h / 2):
            y = half_width_at(x, z)
            ro.append((x, sg * (y + 0.010), z))
            ri.append((x, sg * (y - 0.012), z))
        outer.append(ro)
        inner.append(ri)
    part(strip_solid(f"Trim_Blade_{'L' if sg > 0 else 'R'}", outer, inner, MAT["Trim"], root))


side_blade(1)
side_blade(-1)

# Rear diffuser: satin block + vertical trim fins
bpy.ops.mesh.primitive_cube_add(size=1, location=(X_REAR + 0.22, 0, 0.29))
dif = bpy.context.active_object
dif.name = "Diffuser"
dif.scale = (0.40, 1.16, 0.07)
bpy.ops.object.transform_apply(scale=True)
bev = dif.modifiers.new("bev", "BEVEL")
bev.width = 0.018
bev.segments = 3
bpy.ops.object.modifier_apply(modifier=bev.name)
dif.data.materials.append(MAT["Satin"])
dif.parent = root
shade(dif, sharp_angle_deg=40)
part(dif)
for i, y in enumerate(np.linspace(-0.50, 0.50, 6)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(X_REAR + 0.15, y, 0.27))
    fin = bpy.context.active_object
    fin.name = f"Trim_Fin_{i}"
    fin.scale = (0.26, 0.008, 0.07)
    bpy.ops.object.transform_apply(scale=True)
    fin.data.materials.append(MAT["Trim"])
    fin.parent = root
    part(fin)

# --------------------------------------------------------------------------
# Wheels: tyre, ventilated disc, caliper and three rim studies per corner
# --------------------------------------------------------------------------

SEG = 96
HW = TYRE_W / 2
A_LIP = HW + 0.004   # rim lip face plane


def tyre_profile():
    R, Rr = WHEEL_R, RIM_R
    g = 0.0075
    half = [(R, 0.0), (R, 0.022), (R - g, 0.0225), (R - g, 0.0335), (R, 0.034),
            (R, 0.068), (R - g, 0.0685), (R - g, 0.0795), (R, 0.080), (R, 0.101),
            (R - 0.004, 0.113), (R - 0.012, 0.123), (R - 0.026, 0.1305), (R - 0.045, HW),
            (Rr + 0.064, HW + 0.0005), (Rr + 0.061, HW + 0.0022), (Rr + 0.055, HW + 0.0022),
            (Rr + 0.052, HW), (Rr + 0.030, HW - 0.002), (Rr + 0.017, HW - 0.001),
            (Rr + 0.011, HW + 0.006), (Rr + 0.004, HW + 0.0055), (Rr - 0.004, HW - 0.004),
            (Rr - 0.004, 0.10)]
    full = half + [(r, -a) for r, a in reversed(half[1:])]
    return full[:-1]


def disc_parts():
    parts = []
    d = revolve("Disc", [(0.192, 0.024), (0.118, 0.024), (0.118, -0.012), (0.192, -0.012)],
                SEG, MAT["Disc"])
    shade(d, sharp_angle_deg=50)
    parts.append(d)
    vent = revolve("Disc_vent", [(0.1935, 0.012), (0.1935, -0.001), (0.17, -0.001), (0.17, 0.012)],
                   SEG, MAT["Cavity"])
    parts.append(vent)
    hat = revolve("Disc_hat", [(0.118, 0.026), (0.112, 0.050), (0.068, 0.054), (0.0, 0.054),
                               (0.0, 0.020), (0.118, 0.020)], 48, MAT["Satin"])
    shade(hat, sharp_angle_deg=40)
    parts.append(hat)
    # curved slots on the outboard face
    sv, sf = [], []
    for k in range(12):
        a0 = 2 * math.pi * k / 12
        base = len(sv)
        n = 6
        for i in range(n):
            t = i / (n - 1)
            r = 0.128 + 0.054 * t
            a = a0 + 0.35 * t
            for dr in (-0.0022, 0.0022):
                for aa in (0.0246, 0.0252):
                    sv.append(((r + dr) * math.cos(a), aa, (r + dr) * math.sin(a)))
        for i in range(n - 1):
            q = base + i * 4
            sf.append((q + 1, q + 3, q + 7, q + 5))
            sf.append((q + 0, q + 4, q + 6, q + 2))
            sf.append((q + 0, q + 1, q + 5, q + 4))
            sf.append((q + 2, q + 6, q + 7, q + 3))
    parts.append(mesh_obj("Disc_slots", sv, sf, MAT["Cavity"]))
    return join(parts, "Disc")


def caliper():
    verts, faces = [], []
    n = 16
    sec = []
    rr0, rr1, a0, a1, rad = 0.152, 0.236, -0.036, 0.064, 0.016
    corners = [(rr1 - rad, a1 - rad, 0), (rr0 + rad, a1 - rad, 90), (rr0 + rad, a0 + rad, 180),
               (rr1 - rad, a0 + rad, 270)]
    for cr, ca, start in corners:
        for k in range(3):
            ang = math.radians(start + 45 * k)
            sec.append((cr + rad * math.cos(ang), ca + rad * math.sin(ang)))
    m = len(sec)
    for i in range(n):
        t = i / (n - 1)
        ang = math.radians(100 + 62 * t)
        e = min(t, 1 - t) / 0.12
        s = 0.55 + 0.45 * math.sin(min(e, 1.0) * math.pi / 2)
        rc, ac = (rr0 + rr1) / 2, (a0 + a1) / 2
        for r, a in sec:
            r2 = rc + (r - rc) * s
            a2 = ac + (a - ac) * (0.8 + 0.2 * s)
            verts.append((r2 * math.cos(ang), a2, r2 * math.sin(ang)))
    for i in range(n - 1):
        for j in range(m):
            j2 = (j + 1) % m
            faces.append((i * m + j, i * m + j2, (i + 1) * m + j2, (i + 1) * m + j))
    faces.append(tuple(reversed(range(m))))
    faces.append(tuple((n - 1) * m + j for j in range(m)))
    o = mesh_obj("Caliper", verts, faces, MAT["Caliper"])
    shade(o, sharp_angle_deg=45)
    return o


def rim_shell(tag):
    lip = revolve(f"{tag}_lip", [(RIM_R + 0.013, A_LIP - 0.006), (RIM_R + 0.012, A_LIP + 0.001),
                                 (RIM_R + 0.004, A_LIP + 0.004), (RIM_R - 0.012, A_LIP + 0.003),
                                 (RIM_R - 0.018, A_LIP - 0.004), (RIM_R - 0.020, A_LIP - 0.020),
                                 (RIM_R - 0.004, A_LIP - 0.020)], SEG, MAT["Rim"])
    shade(lip, sharp_angle_deg=40)
    barrel = revolve(f"{tag}_barrel", [(RIM_R - 0.020, A_LIP - 0.020), (RIM_R - 0.024, 0.04),
                                       (RIM_R - 0.030, -HW + 0.01), (RIM_R - 0.004, -HW + 0.006),
                                       (RIM_R - 0.004, A_LIP - 0.02)], SEG, MAT["Satin"])
    shade(barrel, sharp_angle_deg=40)
    return [lip, barrel]


def hub(tag, r=0.074, face=0.088):
    prof = [(0.0, face + 0.002), (r * 0.82, face), (r, face - 0.01), (r, face - 0.06),
            (0.0, face - 0.06)]
    h = revolve(f"{tag}_hub", prof, 48, MAT["Rim"])
    shade(h, sharp_angle_deg=35)
    nut = revolve(f"{tag}_nut", [(0.0, face + 0.016), (0.017, face + 0.016), (0.023, face + 0.011),
                                 (0.024, face - 0.002), (0.0, face - 0.002)], 6, MAT["Trim"])
    nut.rotation_euler = (0, math.radians(30), 0)
    shade(nut, sharp_angle_deg=20)
    return [h, nut]


def spokes(name, n, w_in, w_out, sweep=0.0, split=None, r0=0.068, r1=RIM_R - 0.016,
           face_out=A_LIP - 0.004, dish=0.048, thick=0.03, nr=16, valley=0.0):
    """Spokes with chamfered faces; arc widths in metres. Face toward +Y."""
    V, F = [], []

    def one(a_center, w0, w1):
        base = len(V)
        prof = [(-0.36, 0.0), (0.36, 0.0), (0.5, -0.006), (0.5, -1.0), (-0.5, -1.0), (-0.5, -0.006)]
        k = len(prof)
        for i in range(nr):
            t = i / (nr - 1)
            r = r0 + (r1 - r0) * t
            ac = a_center + sweep * t ** 1.3
            w = w0 + (w1 - w0) * t
            yf = face_out - dish * (1 - t) ** 1.6 - valley * math.sin(math.pi * t)
            th = thick * (1.15 - 0.35 * t)
            for fx, fy in prof:
                ang = ac + fx * w / r
                yy = yf + (fy if fy > -0.5 else -th)
                V.append((r * math.cos(ang), yy, r * math.sin(ang)))
        for i in range(nr - 1):
            for j in range(k):
                j2 = (j + 1) % k
                a, b = base + i * k + j, base + i * k + j2
                c, d = base + (i + 1) * k + j2, base + (i + 1) * k + j
                F.append((a, d, c, b))
        F.append(tuple(base + j for j in range(k)))
        F.append(tuple(base + (nr - 1) * k + j for j in reversed(range(k))))

    for s in range(n):
        a0 = 2 * math.pi * s / n
        if split:
            s_in, s_out = split
            # twin spokes converge toward the hub
            for sgn in (-1, 1):
                base = len(V)
                one(a0, w_in, w_out)
                for idx in range(base, len(V)):
                    x, y, z = V[idx]
                    r = math.hypot(x, z)
                    t = (r - r0) / (r1 - r0)
                    da = sgn * (s_in + (s_out - s_in) * max(0.0, min(1.0, t))) / max(r, 1e-6) / 2
                    ang = math.atan2(z, x) + da
                    V[idx] = (r * math.cos(ang), y, r * math.sin(ang))
        else:
            one(a0, w_in, w_out)
    o = mesh_obj(name, V, F, MAT["Rim"])
    shade(o, sharp_angle_deg=32)
    return o


def build_wheel_meshes():
    tyre = revolve("Tyre", tyre_profile(), SEG, MAT["Tyre"])
    shade(tyre, sharp_angle_deg=55)
    disc = disc_parts()
    cal = caliper()
    a = join(rim_shell("a") + hub("a", r=0.08)
             + [spokes("a_sp", 5, 0.085, 0.205, dish=0.03, thick=0.034, valley=0.006)], "Rim_Monolith")
    b = join(rim_shell("b") + hub("b", r=0.072)
             + [spokes("b_sp", 10, 0.030, 0.040, sweep=math.radians(34), dish=0.052)], "Rim_Vane")
    c = join(rim_shell("c") + hub("c", r=0.066)
             + [spokes("c_sp", 6, 0.019, 0.023, split=(0.026, 0.07), dish=0.058, thick=0.028)],
             "Rim_Lattice")
    return {"Tyre": tyre, "Disc": disc, "Caliper": cal,
            "Rim_Monolith": a, "Rim_Vane": b, "Rim_Lattice": c}


wheel_src = build_wheel_meshes()

CORNERS = {
    "FL": (X_AXLE_F, TRACK_Y, 0.0),
    "FR": (X_AXLE_F, -TRACK_Y, math.pi),
    "RL": (X_AXLE_R, TRACK_Y, 0.0),
    "RR": (X_AXLE_R, -TRACK_Y, math.pi),
}
for corner, (cx, cy, rot) in CORNERS.items():
    hub_empty = bpy.data.objects.new(f"Wheel_{corner}", None)
    link(hub_empty)
    hub_empty.parent = root
    hub_empty.location = (cx, cy, WHEEL_R)
    hub_empty.rotation_euler = (0, 0, rot)
    for key, src in wheel_src.items():
        inst = bpy.data.objects.new(f"{key}_{corner}", src.data)  # linked mesh data
        link(inst)
        inst.parent = hub_empty
        if key == "Caliper" and rot != 0.0:
            # keep calipers trailing the axle on the mirrored side
            inst.scale = (-1, 1, 1)
for src in wheel_src.values():
    bpy.data.objects.remove(src, do_unlink=True)

# Join every body-attached part into one "Body" mesh (one draw call per material).
for o in PARTS:
    o.parent = None
body = join(PARTS, "Body")
body.parent = root

# --------------------------------------------------------------------------
# Export GLB
# --------------------------------------------------------------------------

os.makedirs(os.path.dirname(os.path.abspath(OUT_GLB)), exist_ok=True)
bpy.ops.object.select_all(action="DESELECT")
gltf_kwargs = dict(filepath=os.path.abspath(OUT_GLB), export_format="GLB",
                   export_apply=True, export_yup=True, export_materials="EXPORT",
                   export_texcoords=False, export_cameras=False, export_lights=False)
try:
    bpy.ops.export_scene.gltf(**gltf_kwargs)
except TypeError:
    gltf_kwargs.pop("export_texcoords")
    bpy.ops.export_scene.gltf(**gltf_kwargs)

tri_count = 0
for o in bpy.data.objects:
    if o.type == "MESH":
        o.data.calc_loop_triangles()
        tri_count += len(o.data.loop_triangles)
print(f"[arc01] exported {OUT_GLB} ({os.path.getsize(OUT_GLB) / 1024:.0f} KiB, "
      f"{tri_count} triangles incl. instances)")

# --------------------------------------------------------------------------
# SVG drawings (side elevation + plan), derived from the same geometry
# --------------------------------------------------------------------------


def svg_drawings(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    Sm = 1000  # mm per metre
    xs_s = np.linspace(X_REAR, X_FRONT, 420)

    def path(pts, close=True):
        return "M" + " L".join(f"{p[0]:.1f},{p[1]:.1f}" for p in pts) + (" Z" if close else "")

    top, bot = [], []
    for x in xs_s:
        sec = half_section(round(float(x), 6))
        top.append((x, float(sec[:, 1].max())))
        bot.append((x, float(sec[:, 1].min())))

    W, H = LENGTH * Sm + 400, 1.6 * Sm
    ox, oz = 200 - X_REAR * Sm, 1.4 * Sm

    def tf(p):
        return (ox + p[0] * Sm, oz - p[1] * Sm)

    def side_pt(x, v):
        p = S(x, v, 1)
        return (p[0], p[2])

    outline = [tf(p) for p in top] + [tf(p) for p in reversed(bot)]
    dlo = ([side_pt(side_glass_x(s, 0), DLO_LO) for s in np.linspace(0, 1, 60)]
           + [side_pt(side_glass_x(1, r), lerp(DLO_LO, DLO_HI, r)) for r in np.linspace(0, 1, 10)]
           + [side_pt(side_glass_x(s, 1), DLO_HI) for s in np.linspace(1, 0, 60)]
           + [side_pt(side_glass_x(0, r), lerp(DLO_LO, DLO_HI, r)) for r in np.linspace(1, 0, 6)])
    shoulder = [side_pt(x, V_SHOULDER) for x in np.linspace(X_AXLE_R - 0.2, X_FRONT - 0.2, 160)]
    door = [side_pt(x, v) for x, v in polyline([(DOOR_F, V_BELT - 0.2), (DOOR_F, V_DOOR_LO),
                                                (DOOR_R_LO, V_DOOR_LO), (DOOR_R_HI, V_BELT - 0.2)], 20)]
    ground = oz
    side = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" '
            f'fill="none" stroke="currentColor" stroke-linejoin="round">',
            '<title>ARC-01 side elevation</title>',
            f'<path class="body" d="{path(outline)}" stroke-width="5"/>',
            f'<path class="canopy" d="{path([tf(p) for p in dlo])}" stroke-width="3"/>',
            f'<path class="line" d="{path([tf(p) for p in shoulder], False)}" stroke-width="2"/>',
            f'<path class="line" d="{path([tf(p) for p in door], False)}" stroke-width="2"/>']
    for ax in (X_AXLE_F, X_AXLE_R):
        cx, cz = tf((ax, WHEEL_R))
        acx, acz = tf((ax, ARCH_Z))
        side.append(f'<circle class="arch" cx="{acx:.1f}" cy="{acz:.1f}" r="{ARCH_R * Sm:.1f}" '
                    f'stroke-width="2" stroke-dasharray="10 10"/>')
        side.append(f'<circle class="tyre" cx="{cx:.1f}" cy="{cz:.1f}" r="{WHEEL_R * Sm:.1f}" stroke-width="4"/>')
        side.append(f'<circle class="rim" cx="{cx:.1f}" cy="{cz:.1f}" r="{RIM_R * Sm:.1f}" stroke-width="2"/>')
        side.append(f'<line class="axis" x1="{cx:.1f}" y1="{cz - 600:.1f}" x2="{cx:.1f}" '
                    f'y2="{ground + 120:.1f}" stroke-width="1.5" stroke-dasharray="4 12"/>')
    side.append(f'<line class="ground" x1="0" y1="{ground:.1f}" x2="{W:.0f}" y2="{ground:.1f}" stroke-width="2"/>')
    side.append("</svg>")
    with open(os.path.join(out_dir, "arc01-side.svg"), "w") as fh:
        fh.write("\n".join(side))

    # plan view
    half = []
    for x in xs_s:
        sec = half_section(round(float(x), 6))
        half.append((x, float(sec[:, 0].max())))
    Wp, Hp = LENGTH * Sm + 400, 2.4 * Sm
    oxp, oyp = 200 - X_REAR * Sm, 1.2 * Sm

    def tp(p):
        return (oxp + p[0] * Sm, oyp - p[1] * Sm)

    plan_outline = [tp(p) for p in half] + [tp((p[0], -p[1])) for p in reversed(half)]
    gx = np.linspace(X_BACKLIGHT_END, X_COWL, 160)
    g_half = [(x, float(W7(x))) for x in gx]
    can_outline = [tp(p) for p in g_half] + [tp((p[0], -p[1])) for p in reversed(g_half)]
    plan = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {Wp:.0f} {Hp:.0f}" '
            f'fill="none" stroke="currentColor" stroke-linejoin="round">',
            '<title>ARC-01 plan view</title>',
            f'<path class="body" d="{path(plan_outline)}" stroke-width="5"/>',
            f'<path class="canopy" d="{path(can_outline)}" stroke-width="3"/>',
            f'<line class="axis" x1="0" y1="{oyp:.1f}" x2="{Wp:.0f}" y2="{oyp:.1f}" '
            f'stroke-width="1.5" stroke-dasharray="4 12"/>']
    for x in (X_COWL, X_HEADER, X_ROOF_END):
        a, b = tp((x, float(W7(x)))), tp((x, -float(W7(x))))
        plan.append(f'<line class="line" x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" '
                    f'y2="{b[1]:.1f}" stroke-width="2"/>')
    for ax in (X_AXLE_F, X_AXLE_R):
        for sy in (1, -1):
            x0, y0 = tp((ax - WHEEL_R, sy * (TRACK_Y + TYRE_W / 2)))
            x1, y1 = tp((ax + WHEEL_R, sy * (TRACK_Y - TYRE_W / 2)))
            plan.append(f'<rect class="tyre" x="{min(x0, x1):.1f}" y="{min(y0, y1):.1f}" '
                        f'width="{abs(x1 - x0):.1f}" height="{abs(y1 - y0):.1f}" rx="30" '
                        f'stroke-width="2" stroke-dasharray="10 8"/>')
    plan.append("</svg>")
    with open(os.path.join(out_dir, "arc01-plan.svg"), "w") as fh:
        fh.write("\n".join(plan))
    print(f"[arc01] wrote SVG drawings to {out_dir}")


if OUT_SVG:
    svg_drawings(OUT_SVG)

# --------------------------------------------------------------------------
# Optional Cycles stills
# --------------------------------------------------------------------------

PAINT_STILLS = {   # lib/options.ts values; Basalt's metal is eased so Cycles matches the live viewer
    "basalt": ("#26282b", 0.35, 0.36),
    "oxide": ("#8a3520", 0.55, 0.30),
    "chalk": ("#e6e2d9", 0.0, 0.42),
    "fjord": ("#1d3a41", 0.62, 0.30),
}
TRIM_STILLS = {
    "graphite": ("#2c2d2f", "#3b3c3f", "#1b1c1d"),
    "bronze": ("#7a5a36", "#80633f", "#b08d5f"),
    "titanium": ("#a7aaae", "#b9bcc0", "#ddd7ca"),
}


def set_look(paint, trim, wheel):
    c, met, rough = PAINT_STILLS[paint]
    b = MAT["Paint"].node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(c), 1)
    b.inputs["Metallic"].default_value = met
    b.inputs["Roughness"].default_value = rough
    tc, rc, cc = TRIM_STILLS[trim]
    for name, col in (("Trim", tc), ("Rim", rc), ("Caliper", cc)):
        MAT[name].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*srgb(col), 1)
    for o in bpy.data.objects:
        if o.name.startswith("Rim_"):
            o.hide_render = not o.name.startswith(f"Rim_{wheel}")


def render_stills(out_dir, preview=False):
    os.makedirs(out_dir, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24 if preview else RENDER_SAMPLES
    # Distro Blender builds may ship without OpenImageDenoise, so suppress the main
    # noise sources directly: floor caustics from the metallic body and indirect fireflies.
    import _cycles
    sc.cycles.use_denoising = bool(getattr(_cycles, "with_openimagedenoise", False))
    if sc.cycles.use_denoising:
        sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 1.5
    sc.cycles.blur_glossy = 1.0
    sc.cycles.max_bounces = 6
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass

    world = bpy.data.worlds.new("Studio")
    sc.world = world
    try:
        world.use_nodes = True
    except AttributeError:
        pass
    bg = world.node_tree.nodes.get("Background")

    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.name = "_floor"
    fm = material("_floor", srgb("#e4e1db"), roughness=0.6)
    floor.data.materials.append(fm)
    fb = fm.node_tree.nodes["Principled BSDF"]

    lights = {}

    def area(name, loc, rot, size, energy, color="#ffffff", sy=None):
        ld = bpy.data.lights.new(name, "AREA")
        if sy:
            ld.shape = "RECTANGLE"
            ld.size, ld.size_y = size, sy
        else:
            ld.size = size
        ld.energy = energy
        ld.color = srgb(color)
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = rot
        link(lo)
        lights[name] = lo
        return lo

    # studio rig: long overhead softbox + two side strips (they draw the reflections)
    area("_key", (0.3, 0, 6), (0, 0, 0), 6.5, 2600, sy=2.6)
    area("_stripL", (0.0, 5.0, 2.2), (math.radians(-68), 0, 0), 7.0, 650, sy=0.5)
    area("_stripR", (0.0, -5.0, 2.2), (math.radians(68), 0, 0), 7.0, 650, sy=0.5)
    area("_rim", (-5.0, 3.0, 2.6), (math.radians(70), 0, math.radians(-125)), 3.0, 700)
    area("_sun", (-6, 4, 1.3), (math.radians(82), 0, math.radians(-122)), 1.2, 0, "#ffa060")

    def studio():
        bg.inputs["Color"].default_value = (*srgb("#d9d6d0"), 1)
        bg.inputs["Strength"].default_value = 0.35
        fb.inputs["Base Color"].default_value = (*srgb("#e4e1db"), 1)
        fb.inputs["Roughness"].default_value = 0.6
        # the live viewer's environment has a dark ground; keep the pale floor out of the paint
        floor.visible_glossy = False
        for k, e in (("_key", 2600), ("_stripL", 650), ("_stripR", 650), ("_rim", 700), ("_sun", 0)):
            lights[k].data.energy = e
        lights["_rim"].data.color = srgb("#ffffff")

    def dusk():
        floor.visible_glossy = True
        bg.inputs["Color"].default_value = (*srgb("#3a4152"), 1)
        bg.inputs["Strength"].default_value = 0.5
        fb.inputs["Base Color"].default_value = (*srgb("#4a4846"), 1)
        fb.inputs["Roughness"].default_value = 0.42
        for k, e in (("_key", 260), ("_stripL", 220), ("_stripR", 0), ("_rim", 900), ("_sun", 2600)):
            lights[k].data.energy = e
        lights["_rim"].data.color = srgb("#8fa2d4")

    def reveal():
        floor.visible_glossy = True
        """Dark studio: overhead softbox and side strips draw the form; lamps carry the light line."""
        bg.inputs["Color"].default_value = (*srgb("#0b0c0e"), 1)
        bg.inputs["Strength"].default_value = 1.0
        fb.inputs["Base Color"].default_value = (*srgb("#111214"), 1)
        fb.inputs["Roughness"].default_value = 0.45
        for k, e in (("_key", 1100), ("_stripL", 950), ("_stripR", 950), ("_rim", 900), ("_sun", 0)):
            lights[k].data.energy = e
        lights["_rim"].data.color = srgb("#cfdcff")

    cam_d = bpy.data.cameras.new("_cam")
    cam = bpy.data.objects.new("_cam", cam_d)
    link(cam)
    sc.camera = cam

    def look(loc, target, lens):
        cam.location = loc
        d = Vector(target) - Vector(loc)
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        cam_d.lens = lens

    # name, setup, look, camera, target, lens, w, h, format
    default = ("basalt", "graphite", "Vane")
    shots = [
        # same pose and ~45° horizontal field of view as the live three-quarter camera
        ("poster-hero", studio, default, (5.35, -4.05, 1.38), (0.05, 0, 0.5), 43.5, 1920, 1080, "WEBP"),
        ("og-image", studio, default, (5.35, -4.05, 1.38), (0.05, 0, 0.52), 45, 1200, 630, "JPEG"),
        ("story-cinematic", reveal, ("oxide", "bronze", "Lattice"), (5.4, -3.6, 0.62), (0.05, 0, 0.55),
         36, 2100, 900, "WEBP"),
        ("story-wheel", studio, ("chalk", "titanium", "Monolith"), (2.55, -1.62, 0.5), (1.38, -0.86, 0.36),
         50, 1000, 1000, "WEBP"),
        ("story-light", reveal, ("fjord", "graphite", "Vane"), (3.7, -1.75, 0.72), (2.05, -0.35, 0.56),
         50, 1000, 1000, "WEBP"),
        ("story-glass", studio, ("basalt", "bronze", "Vane"), (2.05, -2.35, 1.28), (0.42, -0.86, 0.9),
         42, 1000, 1000, "WEBP"),
    ]
    if preview:
        shots = [
            ("pv-34", studio, default, (6.0, -4.5, 1.55), (0.05, 0, 0.52), 40.6, 960, 540, "PNG"),
            ("pv-side", studio, default, (0.0, -9.2, 0.75), (0, 0, 0.55), 40, 960, 540, "PNG"),
            ("pv-front", studio, default, (7.0, -2.2, 1.0), (0.4, 0, 0.55), 45, 960, 540, "PNG"),
            ("pv-rear", studio, default, (-6.0, -3.6, 1.7), (0, 0, 0.6), 42, 960, 540, "PNG"),
            ("pv-wheel", studio, ("chalk", "titanium", "Monolith"), (2.55, -1.62, 0.5), (1.38, -0.86, 0.36),
             50, 700, 700, "PNG"),
        ]
    if ONLY_SHOTS:
        shots = [s for s in shots if s[0] in ONLY_SHOTS]
    sc.render.film_transparent = False
    ext = {"WEBP": ".webp", "JPEG": ".jpg", "PNG": ".png"}
    for name, setup, (paint, trim, wheel), loc, tgt, lens, w, h, fmt in shots:
        setup()
        set_look(paint, trim, wheel)
        sc.render.image_settings.file_format = fmt
        if fmt in ("WEBP", "JPEG"):
            sc.render.image_settings.quality = 84
        sc.render.resolution_x, sc.render.resolution_y = w, h
        sc.render.resolution_percentage = RENDER_PCT
        look(loc, tgt, lens)
        sc.render.filepath = os.path.join(out_dir, name + ext[fmt])
        bpy.ops.render.render(write_still=True)
        print(f"[arc01] rendered {sc.render.filepath}")

    if preview or (ONLY_SHOTS and "ground-shadow" not in ONLY_SHOTS):
        return
    # top-down ground shadow (alpha) for the runtime contact shadow
    studio()
    set_look(*default)
    floor.is_shadow_catcher = True
    sc.render.film_transparent = True
    cam_d.type = "ORTHO"
    cam_d.ortho_scale = 6.4
    cam.location = (0, 0, 8)
    cam.rotation_euler = (0, 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = 512, 256
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.compression = 100
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.name != "_key":
            o.hide_render = True
        elif o.type == "MESH" and not o.name.startswith("_"):
            o.visible_camera = False
    sc.render.filepath = os.path.join(out_dir, "ground-shadow.png")
    bpy.ops.render.render(write_still=True)
    print(f"[arc01] rendered {sc.render.filepath}")


if OUT_PREVIEW:
    render_stills(OUT_PREVIEW, preview=True)
if OUT_RENDER:
    render_stills(OUT_RENDER)
