"""
Ostrel ARC-01 — procedural concept vehicle generator.

Original, fictional design. Every surface is generated from the parametric
profiles below; no external meshes, scans, textures or reference blueprints.

Run (headless):
  blender --background --factory-startup --python blender/build_concept.py -- \
      --out public/models/arc01.glb --svg public/drawings [--render public/images]

Outputs
  * GLB with separately named meshes (Body, Canopy, Trim_*, Lamp_*, Wheel_* ...)
    and named materials the web app re-skins at runtime.
  * SVG side elevation + plan drawings derived from the same geometry.
  * Optional Cycles stills (poster / social preview / ground shadow) with --render.

Axes: Blender X = forward, Y = left, Z = up. glTF export converts to Y-up.
Units: metres.
"""

import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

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
RENDER_SAMPLES = int(arg("--samples", "96"))

# --------------------------------------------------------------------------
# Proportions (digital study model, not a production specification)
# --------------------------------------------------------------------------

LENGTH = 4.62
X_REAR, X_FRONT = -LENGTH / 2, LENGTH / 2
WHEELBASE = 2.80
X_AXLE_F = X_FRONT - 0.93
X_AXLE_R = X_AXLE_F - WHEELBASE
WHEEL_R = 0.352          # tyre outer radius
RIM_R = 0.262            # rim outer radius (bead seat)
TYRE_W = 0.255
TRACK_Y = 0.835          # wheel centre plane offset from centreline
ARCH_R = 0.392


def u_of_x(x):
    return (x - X_REAR) / LENGTH


def pchip(points):
    """Monotone cubic interpolation (Fritsch–Carlson) over (u, value) knots."""
    xs = np.array([p[0] for p in points], dtype=float)
    ys = np.array([p[1] for p in points], dtype=float)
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

    def f(u):
        u = np.clip(np.asarray(u, dtype=float), xs[0], xs[-1])
        i = np.clip(np.searchsorted(xs, u) - 1, 0, len(xs) - 2)
        t = (u - xs[i]) / h[i]
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i]
                + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1])

    return f


# Body profiles, u = 0 at the tail, 1 at the nose.
Z_TOP = pchip([(0.00, 0.80), (0.07, 0.885), (0.17, 0.925), (0.30, 0.90),
               (0.50, 0.86), (0.66, 0.85), (0.80, 0.83), (0.91, 0.72), (1.00, 0.58)])
Z_WIDE = pchip([(0.00, 0.58), (0.20, 0.54), (0.50, 0.51), (0.80, 0.49), (1.00, 0.46)])
Z_BOT = pchip([(0.00, 0.31), (0.07, 0.19), (0.18, 0.155), (0.82, 0.155),
               (0.93, 0.19), (1.00, 0.26)])
HALF_W = pchip([(0.00, 0.905), (0.10, 0.945), (0.21, 0.985), (0.38, 0.950),
                (0.58, 0.948), (0.78, 0.965), (0.91, 0.935), (1.00, 0.875)])

R_END_REAR = 0.11
R_END_FRONT = 0.42
N_TOP, M_TOP = 2.7, 2.25      # superellipse exponents, upper half
N_BOT, M_BOT = 3.6, 3.8       # lower half (flatter floor)


def end_round(x):
    """Rounding factor that closes the body at both ends."""
    d_r = x - X_REAR
    d_f = X_FRONT - x
    g = 1.0
    if d_r < R_END_REAR:
        t = 1 - max(d_r, 0) / R_END_REAR
        g *= math.sqrt(max(1 - t * t, 0))
    if d_f < R_END_FRONT:
        t = 1 - max(d_f, 0) / R_END_FRONT
        g *= math.sqrt(max(1 - t * t, 0))
    return g


def haunch(x):
    """Fender volume over each axle (shoulder lift), in metres."""
    s = 0.36
    return (0.060 * math.exp(-((x - X_AXLE_F) / s) ** 2)
            + 0.075 * math.exp(-((x - X_AXLE_R) / (s * 1.15)) ** 2))


def section(x):
    u = u_of_x(x)
    g = end_round(x)
    zw = float(Z_WIDE(u))
    a = float(HALF_W(u)) * g
    bt = (float(Z_TOP(u)) - zw) * g
    bb = (zw - float(Z_BOT(u))) * g
    return a, zw, bt, bb


def spow(v, p):
    return math.copysign(abs(v) ** p, v)


def body_point(x, theta):
    """theta in [0, 2pi): 0 = left side widest line, pi/2 = top, pi = right side."""
    a, zw, bt, bb = section(x)
    c, s = math.cos(theta), math.sin(theta)
    if s >= 0:
        y = a * spow(c, 2 / N_TOP)
        z = zw + bt * spow(s, 2 / M_TOP)
        w = math.sin(2 * theta) ** 2 if theta < math.pi else 0.0
        w = w ** 1.3
        hz = haunch(x) * end_round(x) ** 0.5
        z += hz * w
        y += math.copysign(hz * 0.35 * w, y) if abs(y) > 1e-6 else 0.0
    else:
        y = a * spow(c, 2 / N_BOT)
        z = zw + bb * spow(s, 2 / M_BOT)
    return (x, y, z)


def half_width_at(x, z):
    """Body half-width at station x, height z (ignores the haunch lift)."""
    a, zw, bt, bb = section(x)
    if z >= zw:
        if bt <= 1e-6:
            return 0.0
        q = (z - zw) / bt
        n, m = N_TOP, M_TOP
    else:
        if bb <= 1e-6:
            return 0.0
        q = (zw - z) / bb
        n, m = N_BOT, M_BOT
    if q >= 1:
        return 0.0
    return a * (1 - q ** m) ** (1 / n)


def surface_x(y, z, end):
    """X of the body surface at (|y|, z), searching from the given end."""
    y = abs(y)
    if end == "front":
        lo, hi = X_FRONT - 0.9, X_FRONT
    else:
        lo, hi = X_REAR, X_REAR + 0.9
    for _ in range(48):
        mid = 0.5 * (lo + hi)
        inside = half_width_at(mid, z) >= y
        if end == "front":
            lo, hi = (mid, hi) if inside else (lo, mid)
        else:
            lo, hi = (lo, mid) if inside else (mid, hi)
    return 0.5 * (lo + hi)


def body_top_at(x, y):
    """Body upper-surface height at (x, |y|), ignoring the haunch lift."""
    a, zw, bt, _ = section(x)
    q = min(abs(y) / max(a, 1e-6), 1.0)
    return zw + bt * (1 - q ** N_TOP) ** (1 / M_TOP)


# --------------------------------------------------------------------------
# Mesh helpers
# --------------------------------------------------------------------------

def cosine_stations(x0, x1, n, bias_ends=True):
    t = np.linspace(0, 1, n)
    if bias_ends:
        t = 0.5 - 0.5 * np.cos(np.pi * t)
    return x0 + (x1 - x0) * t


def mesh_from_grid(name, grid, close_v=True, pole_start=None, pole_end=None,
                   cap_start=False, cap_end=False):
    """grid: (nu, nv, 3). Builds quads; optional pole fans or n-gon caps."""
    nu, nv, _ = grid.shape
    verts = [tuple(p) for p in grid.reshape(-1, 3)]
    faces = []
    vmax = nv if close_v else nv - 1
    for i in range(nu - 1):
        for j in range(vmax):
            j2 = (j + 1) % nv
            faces.append((i * nv + j, i * nv + j2, (i + 1) * nv + j2, (i + 1) * nv + j))
    if pole_start is not None:
        verts.append(tuple(pole_start))
        p = len(verts) - 1
        for j in range(vmax):
            faces.append((p, (j + 1) % nv, j))
    if pole_end is not None:
        verts.append(tuple(pole_end))
        p = len(verts) - 1
        base = (nu - 1) * nv
        for j in range(vmax):
            faces.append((base + j, base + (j + 1) % nv, p))
    if cap_start:
        faces.append(tuple(reversed(range(nv))))
    if cap_end:
        faces.append(tuple((nu - 1) * nv + j for j in range(nv)))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate(clean_customdata=False)
    me.update()
    return me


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


def strip_solid(name, outer_pts, inner_pts, mat, parent=None):
    """Closed solid from two (n, k, 3) sheets (outer / inner) with side walls."""
    outer = np.asarray(outer_pts)
    inner = np.asarray(inner_pts)
    n, k, _ = outer.shape
    verts = [tuple(p) for p in outer.reshape(-1, 3)] + [tuple(p) for p in inner.reshape(-1, 3)]
    off = n * k
    faces = []
    for i in range(n - 1):
        for j in range(k - 1):
            a, b, c, d = i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j
            faces.append((a, b, c, d))
            faces.append((off + d, off + c, off + b, off + a))
    for i in range(n - 1):  # long edges
        for j in (0, k - 1):
            a, b = i * k + j, (i + 1) * k + j
            if j == 0:
                faces.append((a, b, off + b, off + a))
            else:
                faces.append((off + a, off + b, b, a))
    for i in (0, n - 1):  # end caps
        for j in range(k - 1):
            a, b = i * k + j, i * k + j + 1
            if i == 0:
                faces.append((off + a, off + b, b, a))
            else:
                faces.append((a, b, off + b, off + a))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    obj = new_obj(name, me, mat, parent)
    recalc_normals(obj)
    return obj


def revolve(name, profile, segments, mat, parent=None, axis="Y"):
    """Lathe a closed (r, a) profile around the axle (Y). profile is a loop."""
    verts, faces = [], []
    k = len(profile)
    for s in range(segments):
        ang = 2 * math.pi * s / segments
        ca, sa = math.cos(ang), math.sin(ang)
        for r, a in profile:
            verts.append((r * ca, a, r * sa))
    for s in range(segments):
        s2 = (s + 1) % segments
        for j in range(k):
            j2 = (j + 1) % k
            faces.append((s * k + j, s * k + j2, s2 * k + j2, s2 * k + j))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    obj = new_obj(name, me, mat, parent)
    recalc_normals(obj)
    return obj


# --------------------------------------------------------------------------
# Materials (names are the runtime contract with the web app)
# --------------------------------------------------------------------------

def material(name, color, metallic=0.0, roughness=0.5, coat=0.0,
             transmission=0.0, emission=None, strength=0.0):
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


# --------------------------------------------------------------------------
# Scene reset
# --------------------------------------------------------------------------

bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = {
    "Paint": material("Paint", srgb("#2b2d2f"), metallic=0.55, roughness=0.32, coat=1.0),
    "Canopy": material("Canopy", srgb("#0c0e10"), metallic=0.0, roughness=0.04, coat=1.0),
    "Trim": material("Trim", srgb("#3a3b3d"), metallic=1.0, roughness=0.3),
    "Satin": material("Satin", srgb("#141516"), metallic=0.2, roughness=0.55),
    "Tyre": material("Tyre", srgb("#151515"), roughness=0.85),
    "Rim": material("Rim", srgb("#8d9094"), metallic=1.0, roughness=0.28),
    "Disc": material("Disc", srgb("#5a5c5e"), metallic=1.0, roughness=0.45),
    "Caliper": material("Caliper", srgb("#c9c4ba"), metallic=0.2, roughness=0.4),
    "Cavity": material("Cavity", srgb("#08090a"), roughness=0.9),
    "LampFront": material("LampFront", srgb("#f4f1ea"), roughness=0.2,
                          emission=srgb("#f4f1ea"), strength=6.0),
    "LampRear": material("LampRear", srgb("#6a0d0d"), roughness=0.2,
                         emission=srgb("#ff2a1f"), strength=4.0),
}

root = bpy.data.objects.new("ARC01", None)
link(root)

# --------------------------------------------------------------------------
# Body shell
# --------------------------------------------------------------------------

NU_BODY, NV_BODY = 150, 112
xs = cosine_stations(X_REAR + 0.0015, X_FRONT - 0.0015, NU_BODY)
thetas = np.linspace(0, 2 * math.pi, NV_BODY, endpoint=False)
grid = np.array([[body_point(x, t) for t in thetas] for x in xs])
zw_r = section(X_REAR + 1e-4)[1]
zw_f = section(X_FRONT - 1e-4)[1]
body_me = mesh_from_grid("Body", grid, pole_start=(X_REAR, 0, zw_r), pole_end=(X_FRONT, 0, zw_f))
body = new_obj("Body", body_me, MAT["Paint"], root)
recalc_normals(body)

# Wheel arches: boolean cutters (cavity material transfers onto the cut faces)
cutters = []
for ax in (X_AXLE_F, X_AXLE_R):
    for side in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=ARCH_R, depth=0.62,
                                            location=(ax, side * (TRACK_Y + 0.17), WHEEL_R + 0.012),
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
shade(body, sharp_angle_deg=38)

# --------------------------------------------------------------------------
# Canopy (one-piece glass greenhouse)
# --------------------------------------------------------------------------

CAN_U0, CAN_U1 = 0.285, 0.765
CAN_A = pchip([(0.285, 0.30), (0.33, 0.58), (0.45, 0.705), (0.60, 0.695),
               (0.70, 0.60), (0.765, 0.32)])
CAN_ROOF = pchip([(0.285, 0.93), (0.34, 1.06), (0.44, 1.215), (0.53, 1.225),
                  (0.62, 1.15), (0.70, 1.00), (0.765, 0.875)])
R_CAN = 0.10


def canopy_point(x, phi):
    u = u_of_x(x)
    x0, x1 = X_REAR + CAN_U0 * LENGTH, X_REAR + CAN_U1 * LENGTH
    d = min(x - x0, x1 - x)
    g = 1.0
    if d < R_CAN:
        t = 1 - max(d, 0) / R_CAN
        g = math.sqrt(max(1 - t * t, 0))
    A = float(CAN_A(u)) * g
    z0 = body_top_at(x, A) - 0.035
    B = max(float(CAN_ROOF(u)) - z0, 0.0) * g
    c, s = math.cos(phi), math.sin(phi)
    return (x, A * spow(c, 2 / 2.35), z0 + B * spow(s, 2 / 1.9))


can_x0 = X_REAR + CAN_U0 * LENGTH
can_x1 = X_REAR + CAN_U1 * LENGTH
cxs = cosine_stations(can_x0 + 0.001, can_x1 - 0.001, 90)
phis = np.linspace(0, math.pi, 56)
cgrid = np.array([[canopy_point(x, p) for p in phis] for x in cxs])
can_me = mesh_from_grid("Canopy", cgrid, close_v=False)
canopy = new_obj("Canopy", can_me, MAT["Canopy"], root)
recalc_normals(canopy)
shade(canopy)

# Canopy surround band (trim) at the glass base
band_phi_l = np.linspace(0.035, 0.09, 3)
band_phi_r = np.linspace(math.pi - 0.09, math.pi - 0.035, 3)
for side_name, band in (("L", band_phi_l), ("R", band_phi_r)):
    bx = cosine_stations(can_x0 + 0.04, can_x1 - 0.04, 80)
    outer, inner = [], []
    for x in bx:
        row_o, row_i = [], []
        for p in band:
            px, py, pz = canopy_point(x, p)
            sgn = 1 if py >= 0 else -1
            row_o.append((px, py + sgn * 0.006, pz + 0.002))
            row_i.append((px, py - sgn * 0.004, pz))
        outer.append(row_o)
        inner.append(row_i)
    o = strip_solid(f"Trim_Surround_{side_name}", outer, inner, MAT["Trim"], root)
    shade(o)

# Roof spine
sx = np.linspace(X_REAR + 0.335 * LENGTH, X_REAR + 0.705 * LENGTH, 90)
outer, inner = [], []
for x in sx:
    row_o, row_i = [], []
    for p in np.linspace(math.pi / 2 - 0.022, math.pi / 2 + 0.022, 3):
        px, py, pz = canopy_point(x, p)
        row_o.append((px, py, pz + 0.004))
        row_i.append((px, py, pz - 0.004))
    outer.append(row_o)
    inner.append(row_i)
shade(strip_solid("Trim_Spine", outer, inner, MAT["Trim"], root))

# --------------------------------------------------------------------------
# Surface-following trim, lamps and apertures
# --------------------------------------------------------------------------

def front_band(name, z0, z1, ymax, mat, depth=0.012, proud=0.004, n=90, end="front"):
    """A band following the nose (or tail) surface between heights z0..z1."""
    sgn = 1 if end == "front" else -1
    ys = np.linspace(-ymax, ymax, n)
    zs = np.linspace(z0, z1, 3)
    outer, inner = [], []
    for y in ys:
        taper = 1 - (abs(y) / ymax) ** 6
        zc = 0.5 * (z0 + z1)
        ro, ri = [], []
        for z in zs:
            zz = zc + (z - zc) * (0.35 + 0.65 * taper)
            x = surface_x(y, zz, end)
            ro.append((x + sgn * proud, y, zz))
            ri.append((x - sgn * depth, y, zz))
        outer.append(ro)
        inner.append(ri)
    o = strip_solid(name, outer, inner, mat, root)
    shade(o, sharp_angle_deg=50)
    return o


front_band("Lamp_Front", 0.585, 0.612, 0.74, MAT["LampFront"])
front_band("Trim_Splitter", 0.215, 0.24, 0.72, MAT["Trim"], proud=0.012)
front_band("Aperture_Intake", 0.27, 0.33, 0.52, MAT["Cavity"], proud=0.002)
front_band("Lamp_Rear", 0.70, 0.725, 0.80, MAT["LampRear"], end="rear")
front_band("Trim_Tail", 0.655, 0.665, 0.78, MAT["Trim"], end="rear")


def side_blade(side):
    x0, x1 = X_AXLE_R + 0.52, X_AXLE_F - 0.50
    bxs = np.linspace(x0, x1, 70)
    outer, inner = [], []
    for x in bxs:
        t = (x - x0) / (x1 - x0)
        h = 0.045 * (0.25 + 0.75 * math.sin(math.pi * t) ** 0.35)
        zc = 0.30 + 0.025 * t
        ro, ri = [], []
        for z in (zc - h / 2, zc + h / 2):
            y = half_width_at(x, z)
            ro.append((x, side * (y + 0.008), z))
            ri.append((x, side * (y - 0.012), z))
        outer.append(ro)
        inner.append(ri)
    shade(strip_solid(f"Trim_Blade_{'L' if side > 0 else 'R'}", outer, inner, MAT["Trim"], root))


side_blade(1)
side_blade(-1)

# Rear diffuser: satin block + vertical trim fins
diff_x = X_REAR + 0.13
bpy.ops.mesh.primitive_cube_add(size=1, location=(diff_x + 0.17, 0, 0.225))
dif = bpy.context.active_object
dif.name = "Trim_Diffuser"
dif.scale = (0.34, 1.16, 0.085)
bpy.ops.object.transform_apply(scale=True)
bev = dif.modifiers.new("bev", "BEVEL")
bev.width = 0.02
bev.segments = 3
bpy.ops.object.modifier_apply(modifier=bev.name)
dif.data.materials.append(MAT["Satin"])
dif.parent = root
shade(dif, sharp_angle_deg=40)
for i, y in enumerate(np.linspace(-0.48, 0.48, 5)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(diff_x + 0.10, y, 0.205))
    fin = bpy.context.active_object
    fin.name = f"Trim_Fin_{i}"
    fin.scale = (0.24, 0.01, 0.075)
    bpy.ops.object.transform_apply(scale=True)
    fin.data.materials.append(MAT["Trim"])
    fin.parent = root

# --------------------------------------------------------------------------
# Wheels: tyre, disc, caliper and three rim studies per corner
# --------------------------------------------------------------------------

SEG = 72


def tyre_profile():
    r_o, r_i, hw = WHEEL_R, RIM_R - 0.004, TYRE_W / 2
    pts = []
    n = 12
    for k in range(n + 1):
        t = k / n
        a = (t - 0.5) * 2
        r = r_o - 0.03 * abs(a) ** 6
        pts.append((r, a * hw))
    pts.append((r_i + 0.035, hw * 0.97))
    pts.append((r_i, hw * 0.88))
    pts.append((r_i, -hw * 0.88))
    pts.append((r_i + 0.035, -hw * 0.97))
    return list(reversed(pts))


def rim_barrel(name, parent):
    hw = TYRE_W / 2 * 0.9
    prof = [(RIM_R + 0.008, hw + 0.004), (RIM_R - 0.012, hw + 0.006), (RIM_R - 0.02, hw - 0.01),
            (RIM_R - 0.03, -hw), (RIM_R - 0.012, -hw - 0.004), (RIM_R + 0.004, -hw + 0.002),
            (RIM_R - 0.002, hw - 0.02)]
    return revolve(name, prof, SEG, MAT["Rim"], parent)


def hub(name, parent, r=0.062, face=0.11):
    prof = [(0.0, face + 0.006), (r * 0.7, face + 0.004), (r, face - 0.008),
            (r, face - 0.05), (0.0, face - 0.05)]
    return revolve(name, prof, 40, MAT["Rim"], parent)


def spoke_solid(name, parent, n_spokes, ang_width, sweep=0.0, r0=0.06, r1=RIM_R - 0.012,
                face=0.108, dish=0.03, thick=0.022, split=0.0, nr=14, mat=None):
    """Spokes in the wheel plane. Face at +Y; dish makes the face concave."""
    obj_verts, obj_faces = [], []

    def add_spoke(a0, w):
        base = len(obj_verts)
        k = 4
        for i in range(nr):
            t = i / (nr - 1)
            r = r0 + (r1 - r0) * t
            ac = a0 + sweep * t ** 1.4
            ww = w * (1.15 - 0.3 * t)
            yf = face - dish * (1 - (1 - t) ** 2) + 0.004 * math.sin(math.pi * t)
            yb = yf - thick * (1.2 - 0.4 * t)
            for (aa, yy) in ((ac - ww / 2, yf), (ac + ww / 2, yf), (ac + ww / 2, yb), (ac - ww / 2, yb)):
                obj_verts.append((r * math.cos(aa), yy, r * math.sin(aa)))
        for i in range(nr - 1):
            for j in range(k):
                j2 = (j + 1) % k
                a, b = base + i * k + j, base + i * k + j2
                c, d = base + (i + 1) * k + j2, base + (i + 1) * k + j
                obj_faces.append((a, d, c, b))
        obj_faces.append(tuple(base + j for j in range(k)))
        obj_faces.append(tuple(base + (nr - 1) * k + j for j in reversed(range(k))))

    for s in range(n_spokes):
        a0 = 2 * math.pi * s / n_spokes
        if split > 0:
            add_spoke(a0 - split / 2, ang_width)
            add_spoke(a0 + split / 2, ang_width)
        else:
            add_spoke(a0, ang_width)
    me = bpy.data.meshes.new(name)
    me.from_pydata(obj_verts, [], obj_faces)
    me.update()
    obj = new_obj(name, me, mat or MAT["Rim"], parent)
    recalc_normals(obj)
    shade(obj, sharp_angle_deg=35)
    return obj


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


def build_wheel_meshes():
    """Builds one of each wheel mesh at the origin (face toward +Y)."""
    tmp = bpy.data.objects.new("tmp", None)
    link(tmp)
    tyre = revolve("Tyre", tyre_profile(), SEG, MAT["Tyre"], None)
    shade(tyre, sharp_angle_deg=60)
    disc = revolve("Disc", [(0.19, 0.03), (0.07, 0.03), (0.07, 0.006), (0.19, 0.006)],
                   48, MAT["Disc"], None)
    shade(disc, sharp_angle_deg=60)

    # caliper: arc block at the trailing upper quadrant
    cal_verts, cal_faces = [], []
    n = 10
    for i in range(n):
        a = math.radians(115 + 55 * i / (n - 1))
        for r, y in ((0.205, 0.058), (0.15, 0.058), (0.15, -0.012), (0.205, -0.012)):
            cal_verts.append((r * math.cos(a), y, r * math.sin(a)))
    for i in range(n - 1):
        for j in range(4):
            j2 = (j + 1) % 4
            cal_faces.append((i * 4 + j, i * 4 + j2, (i + 1) * 4 + j2, (i + 1) * 4 + j))
    cal_faces.append((3, 2, 1, 0))
    cal_faces.append(tuple((n - 1) * 4 + j for j in range(4)))
    me = bpy.data.meshes.new("Caliper")
    me.from_pydata(cal_verts, [], cal_faces)
    me.update()
    caliper = new_obj("Caliper", me, MAT["Caliper"])
    recalc_normals(caliper)
    shade(caliper, sharp_angle_deg=40)

    # Rim A — "Monolith": five broad aero blades, narrow apertures
    a_parts = [rim_barrel("a_barrel", None), hub("a_hub", None),
               spoke_solid("a_sp", None, 5, math.radians(58), sweep=0.0, dish=0.012, thick=0.03)]
    rim_a = join(a_parts, "Rim_Monolith")
    # Rim B — "Vane": ten swept turbine vanes
    b_parts = [rim_barrel("b_barrel", None), hub("b_hub", None, r=0.07),
               spoke_solid("b_sp", None, 10, math.radians(9), sweep=math.radians(32), dish=0.04)]
    rim_b = join(b_parts, "Rim_Vane")
    # Rim C — "Lattice": six split twin spokes
    c_parts = [rim_barrel("c_barrel", None), hub("c_hub", None, r=0.058),
               spoke_solid("c_sp", None, 6, math.radians(7), split=math.radians(13), dish=0.05,
                           thick=0.026)]
    rim_c = join(c_parts, "Rim_Lattice")
    bpy.data.objects.remove(tmp, do_unlink=True)
    return {"Tyre": tyre, "Disc": disc, "Caliper": caliper,
            "Rim_Monolith": rim_a, "Rim_Vane": rim_b, "Rim_Lattice": rim_c}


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
            inst.rotation_euler = (0, 0, 0)
            inst.scale = (-1, 1, 1)
for src in wheel_src.values():
    bpy.data.objects.remove(src, do_unlink=True)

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
    S = 1000  # mm per metre
    xs_s = np.linspace(X_REAR, X_FRONT, 400)

    def path(pts):
        return "M" + " L".join(f"{p[0]:.1f},{p[1]:.1f}" for p in pts) + " Z"

    # side elevation silhouette from body + canopy sections
    top, bot = [], []
    for x in xs_s:
        zs = [body_point(x, t)[2] for t in np.linspace(0, math.pi * 2, 160)]
        zmax, zmin = max(zs), min(zs)
        if can_x0 < x < can_x1:
            zmax = max(zmax, max(canopy_point(x, p)[2] for p in np.linspace(0, math.pi, 40)))
        top.append((x, zmax))
        bot.append((x, zmin))
    # canopy outline
    can_top = [(x, max(canopy_point(x, p)[2] for p in np.linspace(0, math.pi, 40)))
               for x in np.linspace(can_x0 + 0.01, can_x1 - 0.01, 160)]
    can_base = [(x, body_top_at(x, float(CAN_A(u_of_x(x))) * 0.98))
                for x in np.linspace(can_x1 - 0.01, can_x0 + 0.01, 160)]

    W, H = LENGTH * S + 400, 1.6 * S
    ox, oz = 200 - X_REAR * S, 1.4 * S

    def tf(p):
        return (ox + p[0] * S, oz - p[1] * S)

    outline = [tf(p) for p in top] + [tf(p) for p in reversed(bot)]
    canopy_d = [tf(p) for p in can_top] + [tf(p) for p in can_base]
    ground = oz
    side = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" '
            f'fill="none" stroke="currentColor" stroke-linejoin="round">',
            '<title>ARC-01 side elevation</title>',
            f'<path class="body" d="{path(outline)}" stroke-width="5"/>',
            f'<path class="canopy" d="{path(canopy_d)}" stroke-width="3"/>']
    for ax in (X_AXLE_F, X_AXLE_R):
        cx, cz = tf((ax, WHEEL_R))
        side.append(f'<circle class="arch" cx="{cx:.1f}" cy="{cz:.1f}" r="{ARCH_R * S:.1f}" '
                    f'stroke-width="2" stroke-dasharray="10 10"/>')
        side.append(f'<circle class="tyre" cx="{cx:.1f}" cy="{cz:.1f}" r="{WHEEL_R * S:.1f}" stroke-width="4"/>')
        side.append(f'<circle class="rim" cx="{cx:.1f}" cy="{cz:.1f}" r="{RIM_R * S:.1f}" stroke-width="2"/>')
        side.append(f'<line class="axis" x1="{cx:.1f}" y1="{cz - 600:.1f}" x2="{cx:.1f}" '
                    f'y2="{ground + 120:.1f}" stroke-width="1.5" stroke-dasharray="4 12"/>')
    side.append(f'<line class="ground" x1="0" y1="{ground:.1f}" x2="{W:.0f}" y2="{ground:.1f}" stroke-width="2"/>')
    side.append("</svg>")
    with open(os.path.join(out_dir, "arc01-side.svg"), "w") as fh:
        fh.write("\n".join(side))

    # plan view
    half = []
    for x in xs_s:
        ys = [abs(body_point(x, t)[1]) for t in np.linspace(0, math.pi * 2, 160)]
        half.append((x, max(ys)))
    Wp, Hp = LENGTH * S + 400, 2.4 * S
    oxp, oyp = 200 - X_REAR * S, 1.2 * S

    def tp(p):
        return (oxp + p[0] * S, oyp - p[1] * S)

    plan_outline = [tp(p) for p in half] + [tp((p[0], -p[1])) for p in reversed(half)]
    can_half = [(x, float(CAN_A(u_of_x(x)))) for x in np.linspace(can_x0 + 0.02, can_x1 - 0.02, 120)]
    can_outline = [tp(p) for p in can_half] + [tp((p[0], -p[1])) for p in reversed(can_half)]
    plan = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {Wp:.0f} {Hp:.0f}" '
            f'fill="none" stroke="currentColor" stroke-linejoin="round">',
            '<title>ARC-01 plan view</title>',
            f'<path class="body" d="{path(plan_outline)}" stroke-width="5"/>',
            f'<path class="canopy" d="{path(can_outline)}" stroke-width="3"/>',
            f'<line class="axis" x1="0" y1="{oyp:.1f}" x2="{Wp:.0f}" y2="{oyp:.1f}" '
            f'stroke-width="1.5" stroke-dasharray="4 12"/>']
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


def render_stills(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    sc = bpy.context.scene
    # stills show the default configuration only (Vane rims)
    for o in bpy.data.objects:
        if o.name.startswith(("Rim_Monolith", "Rim_Lattice")):
            o.hide_render = True
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = RENDER_SAMPLES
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
    bg.inputs["Color"].default_value = (*srgb("#d9d6d0"), 1)
    bg.inputs["Strength"].default_value = 0.35

    # cyclorama floor
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.name = "_floor"
    fm = material("_floor", srgb("#e4e1db"), roughness=0.6)
    floor.data.materials.append(fm)

    def area(name, loc, rot, size, energy, color="#ffffff"):
        ld = bpy.data.lights.new(name, "AREA")
        ld.size = size
        ld.energy = energy
        ld.color = srgb(color)
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = rot
        link(lo)
        return lo

    area("_key", (0.5, 0, 6), (0, 0, 0), 5.0, 2600)
    area("_rim", (-4.5, 3.5, 2.5), (math.radians(70), 0, math.radians(-130)), 3.0, 900)
    area("_fill", (4.0, -4.0, 2.0), (math.radians(70), 0, math.radians(45)), 4.0, 700)

    cam_d = bpy.data.cameras.new("_cam")
    cam = bpy.data.objects.new("_cam", cam_d)
    link(cam)
    sc.camera = cam

    def look(loc, target, lens):
        cam.location = loc
        d = Vector(target) - Vector(loc)
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        cam_d.lens = lens

    # name, camera, target, lens, width, height, format
    shots = [
        ("poster-hero", (6.1, -4.6, 1.65), (0.1, 0, 0.5), 40.6, 1920, 1080, "WEBP"),
        ("og-image", (6.1, -4.6, 1.65), (0.1, 0, 0.55), 46, 1200, 630, "JPEG"),
    ]
    sc.render.film_transparent = False
    ext = {"WEBP": ".webp", "JPEG": ".jpg", "PNG": ".png"}
    for name, loc, tgt, lens, w, h, fmt in shots:
        sc.render.image_settings.file_format = fmt
        if fmt in ("WEBP", "JPEG"):
            sc.render.image_settings.quality = 84
        sc.render.resolution_x, sc.render.resolution_y = w, h
        sc.render.resolution_percentage = 100
        look(loc, tgt, lens)
        sc.render.filepath = os.path.join(out_dir, name + ext[fmt])
        bpy.ops.render.render(write_still=True)
        print(f"[arc01] rendered {sc.render.filepath}")

    # top-down ground shadow (alpha) for the runtime contact shadow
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
        if o.name.startswith("_rim") or o.name.startswith("_fill"):
            o.hide_render = True
        elif o.type == "MESH" and not o.name.startswith("_"):
            o.visible_camera = False
    sc.render.filepath = os.path.join(out_dir, "ground-shadow.png")
    bpy.ops.render.render(write_still=True)
    print(f"[arc01] rendered {sc.render.filepath}")


if OUT_RENDER:
    render_stills(OUT_RENDER)
