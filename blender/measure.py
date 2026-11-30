"""Print the overall bounds of a GLB (metres, Blender axes). Usage:
blender --background --factory-startup --python blender/measure.py -- public/models/arc01.glb"""
import sys
import bpy
from mathutils import Vector

path = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)
lo = Vector((1e9,) * 3)
hi = Vector((-1e9,) * 3)
tris = 0
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c)
        lo = Vector(map(min, lo, w))
        hi = Vector(map(max, hi, w))
    o.data.calc_loop_triangles()
    tris += len(o.data.loop_triangles)
d = hi - lo
print(f"[measure] length={d.x:.3f} width={d.y:.3f} height={hi.z:.3f} triangles={tris}")
