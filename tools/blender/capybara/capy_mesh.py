"""Maillage de la peau et des yeux dans Blender, à partir du sculpt SDF (pistes.py)."""
import math
import time

import bpy
import numpy as np

import capy_sdf as sd

F = np.float32


def mesh_object(name, verts, quads, coll):
    me = bpy.data.meshes.new(name)
    nv, nf = len(verts), len(quads)
    me.vertices.add(nv)
    me.vertices.foreach_set("co", verts.astype(F).ravel())
    me.loops.add(nf * 4)
    me.loops.foreach_set("vertex_index", quads.astype(np.int32).ravel())
    me.polygons.add(nf)
    me.polygons.foreach_set("loop_start", np.arange(0, nf * 4, 4, dtype=np.int32))
    me.update(calc_edges=True)
    me.validate(clean_customdata=False)
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def skin_mesh(body, name, coll, voxel=0.003):
    t = time.time()
    d, lo, vx = body.grid(voxel)
    verts, quads = sd.mesh_from_grid(d, lo, vx)
    del d
    ob = mesh_object(name, verts, quads, coll)
    return ob, dict(voxel_m=voxel, quads=int(len(quads)), verts=int(len(verts)), s=round(time.time() - t, 1))


def uv_sphere(name, r, coll, seg=64, rings=40):
    """Sphère UV propre (pôle sur l'axe -Y local = direction du regard)."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    # pôle Z -> -Y : rotation de -90° autour de X... (Z vers -Y)
    from mathutils import Matrix
    bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.radians(90), 4, "X"), verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def eye_objects(eyes, coll, prefix, mat):
    from mathutils import Matrix, Vector
    obs = []
    for e in eyes:
        side = "L" if e["side"] > 0 else "R"
        ob = uv_sphere(f"{prefix}_Oeil_{side}", e["r"], coll)
        R = e.get("Ri", e["R"])
        M = Matrix([list(R[0]) + [e["c"][0]], list(R[1]) + [e["c"][1]], list(R[2]) + [e["c"][2]], [0, 0, 0, 1]])
        ob.matrix_world = M
        ob.data.materials.append(mat)
        obs.append(ob)
    return obs
