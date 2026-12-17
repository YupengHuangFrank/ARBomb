"""Build the AR Bomb casing in Blender (SPEC 30, optional milestone M8).

Run from the repo root (PowerShell):

    & "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b -P blender/build_bomb.py

Optional preview render (any path):

    & "...\\blender.exe" -b -P blender/build_bomb.py -- --render C:\\temp\\bomb.png

Writes `blender/bomb.blend` and `public/models/bomb.glb`.

Everything is built at real size in metres, Z-up, in bomb space (SPEC 6):
+X = right, +Y = back (serial side), -Y = front (Defuser side), base on z = 0.
One plate unit = 0.254 m. The game loads the .glb, scales it by 1 / 0.254 and
reads the named anchors (empties) to place modules and edgework.

Restyling: open bomb.blend, edit the `Casing` mesh or its materials, keep the
anchor empties where they are (the game's modules and edgework sit on them),
then rerun this script or export glTF (.glb) to public/models/bomb.glb with
"Apply Modifiers" on and +Y Up on.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

PU = 0.254  # metres per plate unit

# Casing size in plate units (SPEC 19.1)
CX, CY, CZ = 0.84, 0.56, 0.14
BEVEL = 0.02 * PU
SEAM_Z = 0.04  # top of the lower shell, plate units (below all edgework)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BLEND_PATH = os.path.join(HERE, "bomb.blend")
GLB_PATH = os.path.join(ROOT, "public", "models", "bomb.glb")


def pu(*v):
    """Plate units -> metres."""
    return Vector(v) * PU


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgba(h):
    return tuple(srgb_to_linear(((h >> s) & 0xFF) / 255) for s in (16, 8, 0)) + (1.0,)


def make_material(name, colour, metallic, roughness):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(colour)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    m.diffuse_color = hex_rgba(colour)  # viewport / workbench colour
    m.metallic = metallic
    m.roughness = roughness
    return m


def add_box(bm, deform, bevel_layer, x0, x1, y0, y1, z0, z1):
    """Axis-aligned box (metres) whose vertices are in the bevel vertex group."""
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res["verts"]:
        v.co = Vector((
            x0 if v.co.x < 0 else x1,
            y0 if v.co.y < 0 else y1,
            z0 if v.co.z < 0 else z1,
        ))
        v[deform][bevel_layer] = 1.0
    for f in bm.faces:
        if all(v in res["verts"] for v in f.verts):
            f.material_index = 0
            f.smooth = True


def add_bolt(bm, centre, normal):
    """Hex bolt head on a washer, standing out of a side face along `normal`."""
    n = normal.normalized()
    rot = n.to_track_quat("Z", "Y").to_matrix().to_4x4()
    parts = [  # (radius, depth, segments) in plate units, stacked outward
        (0.011, 0.0015, 12),  # washer
        (0.008, 0.0035, 6),   # hex head
    ]
    off = 0.0
    for r, d, seg in parts:
        mat = Matrix.Translation(centre + n * ((off + d / 2) * PU)) @ rot
        res = bmesh.ops.create_cone(
            bm, cap_ends=True, cap_tris=False, segments=seg,
            radius1=r * PU, radius2=r * PU, depth=d * PU, matrix=mat,
        )
        faces = {f for v in res["verts"] for f in v.link_faces}
        for f in faces:
            f.material_index = 1
            f.smooth = False
        off += d


def build_casing():
    mesh = bpy.data.meshes.new("Casing")
    obj = bpy.data.objects.new("Casing", mesh)
    bpy.context.scene.collection.objects.link(obj)
    vg = obj.vertex_groups.new(name="bevel")

    bm = bmesh.new()
    deform = bm.verts.layers.deform.verify()
    hx, hy = CX / 2 * PU, CY / 2 * PU
    # Two overlapping shells: their bevels meet in a V-groove that reads as a
    # lid seam, low enough (z ~ 0.03) to stay clear of all edgework.
    add_box(bm, deform, vg.index, -hx, hx, -hy, hy, 0.0, SEAM_Z * PU)
    add_box(bm, deform, vg.index, -hx, hx, -hy, hy, (SEAM_Z - 0.012) * PU, CZ * PU)

    # Corner bolts on the four side faces, outside the edgework zones
    # (batteries span |y| <= 0.2 on the sides, serial |x| <= 0.15 on the back,
    # indicators around x = +-0.18 on the front).
    zb = 0.085  # bolt height, plate units
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_bolt(bm, pu(sx * CX / 2, sy * 0.235, zb), Vector((sx, 0, 0)))
            add_bolt(bm, pu(sx * 0.365, sy * CY / 2, zb), Vector((0, sy, 0)))

    bm.to_mesh(mesh)
    bm.free()

    mesh.materials.append(make_material("CasingMetal", 0x3A3F44, 0.6, 0.5))
    mesh.materials.append(make_material("BoltSteel", 0x9AA3AB, 0.8, 0.35))

    bev = obj.modifiers.new("Bevel", "BEVEL")
    bev.width = BEVEL
    bev.segments = 3
    bev.limit_method = "VGROUP"
    bev.vertex_group = "bevel"
    bev.harden_normals = True
    bev.use_clamp_overlap = True
    return obj


def anchors():
    """Name -> location in plate units (bomb space)."""
    a = {}
    for i in range(6):
        a[f"SlotAnchor_{i}"] = (( -0.27, 0.0, 0.27)[i % 3], 0.13 if i < 3 else -0.13, CZ)
    a["SerialAnchor"] = (0.0, CY / 2, CZ / 2)
    for side, x in (("L", -CX / 2), ("R", CX / 2)):
        for i, y in enumerate((-0.15, 0.0, 0.15)):
            a[f"BatteryAnchor_{side}_{i}"] = (x, y, CZ / 2)
    a["IndicatorAnchor_ICE"] = (-0.18, -CY / 2, CZ / 2)
    a["IndicatorAnchor_VOX"] = (0.18, -CY / 2, CZ / 2)
    return a


def build_anchors():
    for name, p in anchors().items():
        e = bpy.data.objects.new(name, None)
        e.empty_display_type = "PLAIN_AXES"
        e.empty_display_size = 0.01
        e.location = pu(*p)
        bpy.context.scene.collection.objects.link(e)


def build_preview_rig():
    """Camera + lights for anyone opening bomb.blend (not exported)."""
    scene = bpy.context.scene
    cam = bpy.data.objects.new("PreviewCamera", bpy.data.cameras.new("PreviewCamera"))
    cam.data.lens = 50
    scene.collection.objects.link(cam)
    cam.location = Vector((0.20, -0.36, 0.30))  # front-right-above, Defuser's side
    target = Vector((0.0, 0.0, 0.012))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    sun = bpy.data.objects.new("PreviewSun", bpy.data.lights.new("PreviewSun", "SUN"))
    sun.data.energy = 3.0
    sun.rotation_euler = (math.radians(40), math.radians(15), math.radians(30))
    scene.collection.objects.link(sun)

    world = bpy.data.worlds.new("PreviewWorld")
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.55, 0.55, 0.58, 1.0)
    bg.inputs["Strength"].default_value = 0.8
    scene.world = world


def export_glb():
    os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        export_yup=True,  # standard glTF; the loader rotates +90 deg about X back to Z-up
        export_apply=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        use_selection=False,
    )


def render_preview(path):
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except TypeError:
        scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 800
    scene.render.filepath = path
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    render_path = argv[argv.index("--render") + 1] if "--render" in argv else None

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    build_casing()
    build_anchors()
    build_preview_rig()

    export_glb()
    bpy.context.preferences.filepaths.save_version = 0  # no bomb.blend1 backups
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH, check_existing=False)
    print(f"[build_bomb] wrote {BLEND_PATH}")
    print(f"[build_bomb] wrote {GLB_PATH} ({os.path.getsize(GLB_PATH)} bytes)")

    if render_path:
        render_preview(os.path.abspath(render_path))
        print(f"[build_bomb] rendered {render_path}")


main()
