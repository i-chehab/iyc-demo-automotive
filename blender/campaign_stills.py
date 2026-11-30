"""
ARC-01 campaign stills (Blender Cycles, headless).

Imports the committed runtime asset (public/models/arc01.glb) so every still shows exactly
the geometry the configurator renders, then lights it in procedural environments built
here: a dark gallery with a horizontal light slot, a pale cyclorama, and a dusk hall.
No external HDRIs, textures, photos or models are used.

  python -m venv env && env/bin/pip install bpy==5.1.2      # or a Blender >= 4.2 binary
  env/bin/python blender/campaign_stills.py -- --out renders/ [--preview] [--shots a,b] [--samples 64]

Writes lossless PNGs; scripts/encode_images.py turns them into responsive AVIF/WebP.
These are computer renders of a digital study model, not photographs.
"""

import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLB = arg("--glb", os.path.join(ROOT, "public/models/arc01.glb"))
OUT = arg("--out", os.path.join(ROOT, "renders"))
PREVIEW = "--preview" in argv
SAMPLES = int(arg("--samples", "64"))
ONLY = [s for s in (arg("--shots", "") or "").split(",") if s]
THREADS = int(arg("--threads", "0"))


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


# Same finishes as lib/options.ts (paint: colour, metallic, roughness, clearcoat).
PAINTS = {
    "basalt": ("#2b2d30", 0.6, 0.34, 1.0),
    "chalk": ("#e6e2d9", 0.0, 0.42, 1.0),
    "oxide": ("#8a3520", 0.55, 0.30, 1.0),
    "fjord": ("#1d3a41", 0.62, 0.30, 1.0),
    "sand": ("#a49883", 0.12, 0.78, 0.0),
}
TRIMS = {  # trim, rim, caliper
    "graphite": ("#2c2d2f", "#3b3c3f", "#1b1c1d"),
    "bronze": ("#7a5a36", "#80633f", "#b08d5f"),
    "titanium": ("#a7aaae", "#b9bcc0", "#ddd7ca"),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=GLB)


def bsdf(mat):
    return mat.node_tree.nodes.get("Principled BSDF")


def setp(mat, **kw):
    b = bsdf(mat)
    names = {
        "color": "Base Color", "metal": "Metallic", "rough": "Roughness", "coat": "Coat Weight",
        "coat_rough": "Coat Roughness", "emit": "Emission Color", "strength": "Emission Strength",
        "transmission": "Transmission Weight", "ior": "IOR", "alpha": "Alpha",
    }
    for k, v in kw.items():
        if k in ("color", "emit"):
            v = (*srgb(v), 1.0)
        b.inputs[names[k]].default_value = v


M = {m.name: m for m in bpy.data.materials}
# The GLB carries baseline PBR values; restore the authoring intent (coat, glass, lamps).
setp(M["Canopy"], color="#0b0d10", metal=0.0, rough=0.02, coat=1.0, coat_rough=0.01)
setp(M["Satin"], color="#141516", metal=0.2, rough=0.55)
setp(M["Tyre"], color="#141414", metal=0.0, rough=0.85)
setp(M["Disc"], color="#5a5c5e", metal=1.0, rough=0.42)
setp(M["Cavity"], color="#060708", metal=0.0, rough=0.9)


def lamps(on):
    setp(M["LampFront"], color="#f4f1ea", emit="#f4f1ea", strength=14.0 if on else 0.4, rough=0.2)
    setp(M["LampRear"], color="#5a0b0b", emit="#ff2a1f", strength=10.0 if on else 0.6, rough=0.2)


def look_car(paint, trim, wheel):
    c, met, rough, coat = PAINTS[paint]
    setp(M["Paint"], color=c, metal=met, rough=rough, coat=coat, coat_rough=0.03)
    t, r, k = TRIMS[trim]
    setp(M["Trim"], color=t, metal=1.0, rough=0.3)
    setp(M["Rim"], color=r, metal=1.0, rough=0.3)
    setp(M["Caliper"], color=k, metal=0.25, rough=0.4)
    for o in bpy.data.objects:
        if o.name.startswith("Rim_"):
            o.hide_render = not o.name.startswith(f"Rim_{wheel}")


car = [o for o in bpy.data.objects if o.type == "MESH"]

# ---------------------------------------------------------------------------
# Environment
# ---------------------------------------------------------------------------


def node_mat(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except AttributeError:
        pass
    return m


def concrete(name, dark, light, rough_lo, rough_hi, scale=3.0):
    """Polished concrete: noise-driven tone and roughness, fine bump. Fully procedural."""
    m = node_mat(name)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = scale
    n1.inputs["Detail"].default_value = 9.0
    n1.inputs["Roughness"].default_value = 0.62
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*srgb(dark), 1)
    ramp.color_ramp.elements[1].position = 0.68
    ramp.color_ramp.elements[1].color = (*srgb(light), 1)
    nt.links.new(n1.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = scale * 0.6
    n2.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = rough_lo
    mr.inputs["To Max"].default_value = rough_hi
    nt.links.new(n2.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], b.inputs["Roughness"])
    n3 = nt.nodes.new("ShaderNodeTexNoise")
    n3.inputs["Scale"].default_value = 220.0
    n3.inputs["Detail"].default_value = 2.0
    nt.links.new(tc.outputs["Object"], n3.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.035
    nt.links.new(n3.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def plain(name, color, rough=0.8, metal=0.0):
    m = node_mat(name)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(color), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


def emissive(name, color, strength):
    m = node_mat(name)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    b.inputs["Emission Color"].default_value = (*srgb(color), 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


ENV = bpy.data.collections.new("_env")
sc.collection.children.link(ENV)


def add(obj):
    ENV.objects.link(obj)
    return obj


def plane(name, size, loc, rot, mat, sx=1.0, sy=1.0):
    me = bpy.data.meshes.new(name)
    hx, hy = size * sx / 2, size * sy / 2
    me.from_pydata([(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new(name, me)
    o.location, o.rotation_euler = loc, rot
    o.data.materials.append(mat)
    return add(o)


def cove(name, mat, radius=3.0, width=60.0, height=14.0, segs=24, floor_len=30.0):
    """Floor-to-wall cyclorama: a flat floor (local +X) that bends up into a wall at local -X."""
    verts, faces = [], []
    prof = [(floor_len, 0.0), (0.0, 0.0)] if floor_len > 0 else [(0.0, 0.0)]
    for i in range(1, segs + 1):
        a = i / segs * math.pi / 2
        prof.append((-radius * math.sin(a), radius * (1 - math.cos(a))))
    prof.append((-radius, height))
    for x, z in prof:
        verts.append((x, -width / 2, z))
        verts.append((x, width / 2, z))
    for i in range(len(prof) - 1):
        a, b = 2 * i, 2 * i + 2
        faces.append((a, a + 1, b + 1, b))  # normal faces up / into the room
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    o.data.materials.append(mat)
    return add(o)


lights = {}


def area(name, loc, target, size, energy, color="#ffffff", sy=None, spread=None):
    ld = bpy.data.lights.new(name, "AREA")
    if sy:
        ld.shape = "RECTANGLE"
        ld.size, ld.size_y = size, sy
    else:
        ld.size = size
    ld.energy = energy
    ld.color = srgb(color)
    if spread:
        ld.spread = math.radians(spread)
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    d = Vector(target) - Vector(loc)
    lo.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    add(lo)
    lights[name] = lo
    return lo


world = bpy.data.worlds.new("_world")
sc.world = world
try:
    world.use_nodes = True
except AttributeError:
    pass
WBG = world.node_tree.nodes.get("Background")


def clear_env():
    for o in list(ENV.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    lights.clear()


def env_gallery(slot=True, floor_dark="#1a1a1b", floor_light="#2a2928", back_x=-6.5):
    """Dark gallery: polished concrete, matte back wall, a long horizontal light slot."""
    clear_env()
    WBG.inputs["Color"].default_value = (*srgb("#0c0c0d"), 1)
    WBG.inputs["Strength"].default_value = 0.4
    fl = concrete("_floor", floor_dark, floor_light, 0.16, 0.42, scale=1.6)
    plane("_floor", 80, (0, 0, 0), (0, 0, 0), fl)
    wall = plain("_wall", "#1c1c1d", rough=0.92)
    plane("_wall", 80, (back_x, 0, 10), (0, math.radians(90), 0), wall, sy=1.0)
    plane("_wall2", 80, (0, 14, 10), (math.radians(90), 0, 0), wall)
    if slot:
        s = plane("_slot", 1.0, (back_x + 0.02, 0, 2.6), (0, math.radians(90), 0),
                  emissive("_slotm", "#fff4e6", 9.0), sx=0.06, sy=22.0)
        s.visible_shadow = False
    # long overhead softbox + side strips draw the body lines
    area("_key", (0.3, 0, 5.6), (0.3, 0, 0), 7.5, 1500, sy=1.8)
    area("_stripL", (0.0, 5.5, 2.4), (0, 0, 0.6), 9.0, 420, sy=0.45)
    area("_stripR", (0.4, -5.5, 2.4), (0, 0, 0.6), 9.0, 520, sy=0.45)
    area("_rim", (-6.0, -3.0, 3.0), (0, 0, 0.6), 3.0, 600, "#dfe6ff")


def env_cyc(tone="#d8d5cf", floor_tone="#cfccc5"):
    """Pale cyclorama studio with a seamless cove."""
    clear_env()
    WBG.inputs["Color"].default_value = (*srgb(tone), 1)
    WBG.inputs["Strength"].default_value = 0.5
    m = concrete("_cyc", floor_tone, tone, 0.45, 0.62, scale=0.9)
    o = cove("_cyc", m, radius=3.5)
    o.location = (-7.5, 0, 0)
    # no floor of its own: coplanar floors occlude each other's shadow rays (black floor)
    side = cove("_cyc2", m, radius=3.5, floor_len=0)
    side.location = (0, 9.5, 0)
    side.rotation_euler = (0, 0, math.radians(-90))
    area("_key", (0.3, 0, 6.2), (0.3, 0, 0), 7.0, 2400, sy=2.8)
    area("_stripL", (0.0, 5.2, 2.2), (0, 0, 0.6), 7.5, 520, sy=0.55)
    area("_stripR", (0.4, -5.2, 2.2), (0, 0, 0.6), 7.5, 620, sy=0.55)
    area("_fill", (8.0, -6.0, 2.5), (0, 0, 0.6), 5.0, 500, "#fff8ef")


def env_dusk():
    """Dusk hall: deep blue ambience, a low warm key raking across the body, lamps on."""
    clear_env()
    WBG.inputs["Color"].default_value = (*srgb("#2b3346"), 1)
    WBG.inputs["Strength"].default_value = 0.55
    fl = concrete("_floor", "#2a2a2c", "#3b3a3a", 0.14, 0.38, scale=1.3)
    plane("_floor", 80, (0, 0, 0), (0, 0, 0), fl)
    wall = plain("_wall", "#24262c", rough=0.9)
    plane("_wall", 80, (-8.0, 0, 10), (0, math.radians(90), 0), wall)
    s = plane("_slot", 1.0, (-7.98, 0, 0.9), (0, math.radians(90), 0),
              emissive("_slotm", "#ffb070", 5.0), sx=0.04, sy=26.0)
    s.visible_shadow = False
    area("_sun", (7.0, -6.5, 1.6), (0, 0, 0.5), 1.6, 2600, "#ffb37a")
    area("_key", (0.3, 0, 5.8), (0.3, 0, 0), 7.0, 280, sy=2.0)
    area("_rim", (-6.5, 4.0, 2.8), (0, 0, 0.6), 4.0, 900, "#8ea3d8")
    area("_stripR", (0.4, -5.5, 2.4), (0, 0, 0.6), 9.0, 140, sy=0.45)


# ---------------------------------------------------------------------------
# Material plaques (paint and trim samples) for the material library image
# ---------------------------------------------------------------------------

def plaque(name, x, y, mat, w=0.42, h=0.6, bend=0.06):
    """A gently curved sample panel standing on the floor, like a paint chip."""
    verts, faces = [], []
    nx, nz = 24, 2
    for i in range(nx + 1):
        u = i / nx - 0.5
        off = bend * (1 - (2 * u) ** 2)
        for j in range(nz + 1):
            verts.append((x + off, y + u * w, 0.002 + j / nz * h))
    for i in range(nx):
        for j in range(nz):
            a = i * (nz + 1) + j
            faces.append((a, a + nz + 1, a + nz + 2, a + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    o.data.materials.append(mat)
    sol = o.modifiers.new("t", "SOLIDIFY")
    sol.thickness = 0.012
    bev = o.modifiers.new("b", "BEVEL")
    bev.width = 0.004
    bev.segments = 2
    return add(o)


def env_materials():
    env_cyc(tone="#d4d1cb", floor_tone="#c9c6bf")
    lights["_key"].data.energy = 1300
    lights["_key"].location = (1.0, 0, 4.0)
    for o in car:
        o.hide_render = True
    ys = [-1.25, -0.72, -0.19, 0.34, 0.87]
    for (k, (c, met, rough, coat)), y in zip(PAINTS.items(), ys):
        m = node_mat(f"_p_{k}")
        b = bsdf(m)
        b.inputs["Base Color"].default_value = (*srgb(c), 1)
        b.inputs["Metallic"].default_value = met
        b.inputs["Roughness"].default_value = rough
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.03
        o = plaque(f"_pl_{k}", 0.0, y, m)
        o.rotation_euler = (0, math.radians(-8), 0)
    for (k, (t, _r, _c)), y in zip(TRIMS.items(), [-0.9, -0.3, 0.3]):
        m = node_mat(f"_t_{k}")
        b = bsdf(m)
        b.inputs["Base Color"].default_value = (*srgb(t), 1)
        b.inputs["Metallic"].default_value = 1.0
        b.inputs["Roughness"].default_value = 0.26
        bpy.ops.mesh.primitive_cylinder_add(radius=0.045, depth=0.5, location=(0.62, y + 0.25, 0.045),
                                            rotation=(math.radians(90), 0, 0), vertices=64)
        cyl = bpy.context.active_object
        for coll in cyl.users_collection:
            coll.objects.unlink(cyl)
        ENV.objects.link(cyl)
        cyl.data.materials.append(m)
        bpy.ops.object.shade_smooth()


# ---------------------------------------------------------------------------
# Render setup and shots
# ---------------------------------------------------------------------------

sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
if THREADS:
    sc.render.threads_mode = "FIXED"
    sc.render.threads = THREADS
import _cycles  # noqa: E402

sc.cycles.use_denoising = bool(getattr(_cycles, "with_openimagedenoise", False))
if sc.cycles.use_denoising:
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
sc.cycles.caustics_reflective = False
sc.cycles.caustics_refractive = False
sc.cycles.sample_clamp_indirect = 2.0
sc.cycles.blur_glossy = 0.6
sc.cycles.max_bounces = 8
sc.cycles.use_adaptive_sampling = True
sc.view_settings.view_transform = "AgX"
try:
    sc.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass
sc.render.film_transparent = False

cam_d = bpy.data.cameras.new("_cam")
cam = bpy.data.objects.new("_cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
cam_d.sensor_width = 36


def look(loc, target, lens, fstop=None, focus=None):
    cam.location = loc
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam_d.lens = lens
    cam_d.dof.use_dof = fstop is not None
    if fstop is not None:
        cam_d.dof.aperture_fstop = fstop
        cam_d.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length


def show_car(v=True):
    for o in car:
        o.hide_render = not v
    # re-apply wheel visibility after unhiding
    return v


# name: (env, (paint, trim, wheel), lamps_on, cam loc, target, lens, w, h, dof)
SHOTS = {
    "campaign-hero": (lambda: env_gallery(), ("chalk", "titanium", "Vane"), True,
                      (5.6, -3.15, 0.78), (-0.05, 0.1, 0.58), 40, 2560, 1280, (8.0, (1.5, -0.5, 0.6))),
    "front-three-quarter": (lambda: env_cyc(), ("fjord", "graphite", "Vane"), False,
                            (5.2, -4.1, 1.35), (0.1, 0, 0.5), 45, 1800, 1200, None),
    "rear-three-quarter": (env_dusk, ("oxide", "bronze", "Lattice"), True,
                           (-5.0, -4.2, 1.05), (-0.1, 0, 0.55), 45, 1800, 1200, None),
    "side-profile": (lambda: env_cyc(tone="#cfccc6", floor_tone="#c4c1ba"), ("basalt", "graphite", "Monolith"), False,
                     (0.0, -11.5, 0.72), (0.0, 0, 0.58), 66, 2400, 1000, None),
    "wheel-detail": (lambda: env_gallery(slot=True), ("sand", "bronze", "Lattice"), False,
                     (2.35, -1.75, 0.42), (1.38, -0.86, 0.38), 70, 1200, 1500, (2.8, (1.38, -0.9, 0.38))),
    "detail-light": (lambda: env_gallery(slot=False, floor_dark="#0f0f10", floor_light="#1b1b1c"),
                     ("fjord", "graphite", "Vane"), True,
                     (4.1, -1.55, 0.62), (2.0, -0.2, 0.55), 58, 1200, 1500, (4.0, (2.25, -0.45, 0.6))),
    "detail-shoulder": (lambda: env_gallery(slot=True), ("oxide", "bronze", "Vane"), False,
                        (-4.3, -2.5, 0.8), (0.1, -0.55, 0.62), 48, 1200, 1500, (4.0, (-1.3, -0.95, 0.75))),
    "materials": (env_materials, ("basalt", "graphite", "Vane"), False,
                  (3.9, -0.15, 1.45), (0.2, -0.15, 0.3), 52, 2000, 1000, (8.0, (0.1, -0.2, 0.32))),
}

os.makedirs(OUT, exist_ok=True)
for name, (env, finish, lamp_on, loc, tgt, lens, w, h, dof) in SHOTS.items():
    if ONLY and name not in ONLY:
        continue
    show_car(True)
    look_car(*finish)
    lamps(lamp_on)
    env()  # after look_car: env_materials hides the whole car
    if name == "detail-light":
        lights["_key"].data.energy = 500
        lights["_stripR"].data.energy = 300
    if dof:
        look(loc, tgt, lens, dof[0], dof[1])
    else:
        look(loc, tgt, lens)
    sc.cycles.samples = 16 if PREVIEW else SAMPLES
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 30 if PREVIEW else 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.color_depth = "8"
    sc.render.filepath = os.path.join(OUT, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print(f"[campaign] rendered {sc.render.filepath}", flush=True)
