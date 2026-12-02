"""Aperçu argile rapide (forme seule, sans fourrure) : face, profil, trois-quarts, en planche 512 px.

blender -b --factory-startup -P apercu_argile.py -- --piste C --pose bipede --out <dossier>
"""
import argparse
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import numpy as np  # noqa: E402

import capy_mesh as cm  # noqa: E402
import capy_studio as st  # noqa: E402
import pistes  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--piste", default="C")
    ap.add_argument("--pose", default="bipede")
    ap.add_argument("--out", required=True)
    ap.add_argument("--voxel", type=float, default=0.004)
    ap.add_argument("--res", type=int, default=512)
    ap.add_argument("--vues", default="face,profil,tq,tete")
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    coll = bpy.context.scene.collection
    t = time.time()
    body, eyes, J, B = pistes.build(a.piste, a.pose)
    ob, info = cm.skin_mesh(body, "Peau", coll, a.voxel)
    clay = bpy.data.materials.new("Argile")
    b = next(n for n in clay.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (0.30, 0.17, 0.09, 1)
    b.inputs["Roughness"].default_value = 0.6
    ob.data.materials.append(clay)
    em = bpy.data.materials.new("OeilNoir")
    b = next(n for n in em.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (0.02, 0.012, 0.008, 1)
    b.inputs["Roughness"].default_value = 0.05
    cm.eye_objects(eyes, coll, "C", em)
    dims = tuple(round(v, 3) for v in ob.dimensions)
    st.setup_render((a.res, a.res), samples=24, threshold=0.1)
    hz = 0.5 if a.pose == "bipede" else 0.35
    piv, L = st.rig(coll, center=(0, 0, hz))
    H = 1.15 if a.pose == "bipede" else 0.75
    d = st.fit_dist(H, aspect=1.0, fill=0.9)
    views = {"face": (0, 4), "profil": (-90, 4), "tq": (-35, 12), "dos": (150, 12)}
    os.makedirs(a.out, exist_ok=True)
    for v in a.vues.split(","):
        if v == "tete":
            hc = body.bones["tete"][0]
            cam = st.shoot(piv, coll, "cam_" + v, tuple(hc), -30, 8, st.fit_dist(0.5, aspect=1.0, fill=0.9))
        elif v in ("hf", "hp", "ht"):
            hc = body.bones["tete"][0]
            az = {"hf": 0, "hp": -90, "ht": -35}[v]
            cam = st.shoot(piv, coll, "cam_" + v, tuple(hc), az, 4, st.fit_dist(0.5, aspect=1.0, fill=0.9))
        else:
            az, el = views[v]
            cam = st.shoot(piv, coll, "cam_" + v, (0, 0, H / 2 - 0.02), az, el, d)
        st.render(os.path.join(a.out, f"{a.piste}_{a.pose}_{v}.png"), cam, fmt="PNG")
    print("@@INFO", info, "dims", dims, "t", round(time.time() - t, 1))


main()
