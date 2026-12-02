"""Construit une piste du capybara (bipède + quatre pattes), mesure ses cotes, sauve le .blend et rend les vues.

blender -b --factory-startup --python-exit-code 1 -P construire.py -- --piste C
    [--poses bipede,quadrupede] [--voxel 0.003] [--fourrure 1.0] [--save X.blend]
    [--vues face,profil,tq,tq4,visage] [--res 1920x1080] [--spp 256] [--out dossier] [--fmt WEBP]

Les rendus de contrôle : --res 512x512 --spp 48 --fourrure 0.3.
"""
import argparse
import json
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import numpy as np  # noqa: E402

import capy_fur as fur  # noqa: E402
import capy_mat as mat  # noqa: E402
import capy_mesh as cm  # noqa: E402
import capy_sdf as sd  # noqa: E402
import capy_studio as st  # noqa: E402
import pistes  # noqa: E402

F = np.float32


# ------------------------------------------------------------------ mesures
def _scan_top(body, xs, ys, z0=1.6):
    """Plus haut point de la surface sur une grille de verticales (x, y)."""
    zs = np.linspace(z0, 0.0, 1601, dtype=F)
    best = -1.0
    for x in xs:
        for y in ys:
            P = np.stack([np.full_like(zs, x), np.full_like(zs, y), zs], 1)
            d = body.eval(P)
            i = int(np.argmax(d < 0))
            if d[i] < 0:
                best = max(best, float(zs[i]))
    return best


def _width(body, y, z):
    xs = np.linspace(0.6, 0.0, 1201, dtype=F)
    P = np.stack([xs, np.full_like(xs, y), np.full_like(xs, z)], 1)
    d = body.eval(P)
    i = int(np.argmax(d < 0))
    return 2 * float(xs[i]) if d[i] < 0 else 0.0


def mesures(piste, pose, body, eyes, J, skin, fur_obs):
    P = pistes.PISTES[piste]
    out = {}
    Oh, Rh = body.bones["tete"]
    hy = np.linspace(Oh[1] - 0.2, Oh[1] + 0.2, 41)
    top = _scan_top(body, [0.0], hy)
    out["sommet_crane_m"] = round(top, 3)
    # tête seule (formes de la tête dans son repère) : hauteur et largeur
    Bh = {"tete": (np.zeros(3), np.eye(3)), "_flow_tete": (0, 1, 0)}
    fd, _ = pistes.face_details(P, Bh)
    head = sd.Body(pistes.head_prims(P) + [p for p in fd if p.label != "oreille"], Bh, ground=False)
    zz = np.linspace(-0.4, 0.4, 801, dtype=F)
    zmin, zmax = 9.0, -9.0
    for y in np.linspace(-0.45 * P["hl"], 0.45 * P["hl"], 19):
        for x in (0.0, 0.25 * P["hw"]):
            P0 = np.stack([np.full_like(zz, x), np.full_like(zz, y), zz], 1)
            iz = zz[head.eval(P0) < 0]
            if len(iz):
                zmin, zmax = min(zmin, float(iz.min())), max(zmax, float(iz.max()))
    ins = np.array([zmin, zmax])
    xx = np.linspace(-0.4, 0.4, 801, dtype=F)
    best_w = 0.0
    for z in np.linspace(-0.15, 0.1, 11):
        for y in np.linspace(-0.05, 0.1, 7):
            Px = np.stack([xx, np.full_like(xx, y), np.full_like(xx, z)], 1)
            ix = xx[head.eval(Px) < 0]
            if len(ix):
                best_w = max(best_w, float(ix.max() - ix.min()))
    yy = np.linspace(-0.4, 0.4, 801, dtype=F)
    Py = np.stack([np.zeros_like(yy), yy, np.full_like(yy, 0.0)], 1)
    iy = yy[head.eval(Py) < 0]
    hh = float(ins.max() - ins.min()) if len(ins) else 0.0
    out["tete_hauteur_m"] = round(hh, 3)
    out["tete_largeur_m"] = round(best_w, 3)
    out["tete_longueur_m"] = round(float(iy.max() - iy.min()), 3) if len(iy) else 0.0
    out["oeil_diametre_m"] = round(2 * eyes[0]["r"], 4)
    out["oeil_sur_largeur_tete"] = round(2 * eyes[0]["r"] / max(best_w, 1e-6), 3)
    out["museau_sur_longueur_tete"] = P["museau"]
    out["oreille_sur_hauteur_tete"] = P["oreille"]
    if pose == "bipede":
        out["H_m"] = out["sommet_crane_m"]
        out["nb_tetes"] = round(top / max(hh, 1e-6), 2)
        Ob = body.bones["bassin"][0]
        best = (0, 0)
        for z in np.linspace(0.2, 0.62, 43):
            w = _width(body, Ob[1] - 0.01, z)
            if w > best[0]:
                best = (w, z)
        out["ventre_largeur_m"] = round(best[0], 3)
        out["ventre_largeur_sur_H"] = round(best[0] / top, 3)
        out["ventre_hauteur_sur_H"] = round(best[1] / top, 3)
        S = J["epaule_L"]
        out["epaules_largeur_m"] = round(2 * (abs(S[0]) + P["bras_r"][0]), 3)
        out["epaules_sur_H"] = round(out["epaules_largeur_m"] / top, 3)
        out["jambe_hanche_sol_sur_H"] = round(P["hanche_z"] / top, 3)
        # bas de la main (sommets proches de la main)
        me = skin.data
        V = np.empty(len(me.vertices) * 3, F)
        me.vertices.foreach_get("co", V)
        V = V.reshape(-1, 3)
        Om = body.bones["main_L"][0]
        near = np.linalg.norm(V - Om.astype(F), axis=1) < 0.11
        out["main_bas_sur_H"] = round(float(V[near, 2].min()) / top, 3)
        out["pas_m"] = 0.22
    else:
        out["sommet_crane_4p_m"] = out["sommet_crane_m"]
        Sy = J["epaule_L"][1]
        out["garrot_m"] = round(_scan_top(body, [0.0], np.linspace(Sy + 0.06, Sy + 0.16, 11)), 3)
        me = skin.data
        V = np.empty(len(me.vertices) * 3, F)
        me.vertices.foreach_get("co", V)
        V = V.reshape(-1, 3)
        hi_v = V[V[:, 2] > 0.12]
        out["longueur_museau_croupe_m"] = round(float(hi_v[:, 1].max() - hi_v[:, 1].min()), 3)
        out["longueur_sur_garrot"] = round(out["longueur_museau_croupe_m"] / max(out["garrot_m"], 1e-6), 2)
        out["tete_sur_longueur_corps"] = round(out["tete_longueur_m"] / out["longueur_museau_croupe_m"], 3)
        # dessous du ventre (verticale sous le milieu du corps)
        zs = np.linspace(0.0, 0.6, 601, dtype=F)
        Pz = np.stack([np.zeros_like(zs), np.full_like(zs, 0.05), zs], 1)
        dzs = body.eval(Pz)
        out["dessous_ventre_m"] = round(float(zs[int(np.argmax(dzs < 0))]), 3)
    dims = skin.dimensions
    out["boite_peau_m"] = [round(v, 3) for v in dims]
    if fur_obs:
        zmax = -1
        for o in fur_obs:
            ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
            pos = np.empty(len(ev.data.points) * 3, F)
            ev.data.attributes["position"].data.foreach_get("vector", pos)
            zmax = max(zmax, float(pos.reshape(-1, 3)[:, 2].max()))
        out["hauteur_avec_fourrure_et_oreilles_m"] = round(zmax, 3)
    return out


# ------------------------------------------------------------------ construction
def build_pose(piste, pose, voxel, fur_scale, mats, seed=1):
    P = pistes.PISTES[piste]
    coll = bpy.data.collections.new(f"{piste}_{pose}")
    bpy.context.scene.collection.children.link(coll)
    body, eyes, J, B = pistes.build(piste, pose)
    skin, info = cm.skin_mesh(body, f"SK_Capy{piste}_{pose}_Peau", coll, voxel)
    mat.skin_attributes(skin, body, P, pose, eyes)
    skin.data.materials.append(mats["peau"])
    eobs = cm.eye_objects(eyes, coll, f"SK_Capy{piste}_{pose}", mats["oeil"])
    fur_obs, finfo = [], {}
    if fur_scale > 0:
        V = np.empty(len(skin.data.vertices) * 3, F)
        skin.data.vertices.foreach_get("co", V)
        lv = np.empty(len(skin.data.loops), np.int32)
        skin.data.loops.foreach_get("vertex_index", lv)
        Q = lv.reshape(-1, 4).astype(np.int64)
        fur_obs, finfo = fur.build_fur(body, P, pose, eyes, V.reshape(-1, 3), Q, coll, mats["fourrure"],
                                       scale=fur_scale, seed=seed, name=f"GR_Capy{piste}_{pose}_Fourrure")
        for o in fur_obs:
            o.parent = skin
    for o in eobs:
        o.parent = skin
        o.matrix_parent_inverse = skin.matrix_world.inverted()
    m = mesures(piste, pose, body, eyes, J, skin, fur_obs)
    return dict(coll=coll, body=body, skin=skin, eyes=eobs, fur=fur_obs, info=info, fur_info=finfo, mesures=m)


VUES = {
    # nom : (pose, cible, azimut, élévation, hauteur cadrée, largeur cadrée, focale)
    "face": ("bipede", (0, -0.03, 0.54), 0, 3, 1.12, 0.9, 85),
    "profil": ("bipede", (0, -0.05, 0.54), -90, 3, 1.12, 0.9, 85),
    "tq": ("bipede", (0, -0.03, 0.54), -36, 9, 1.12, 0.9, 85),
    "dos": ("bipede", (0, 0.0, 0.54), 155, 9, 1.12, 0.9, 85),
    "tq4": ("quadrupede", (0, 0.0, 0.34), -42, 13, 0.72, 1.25, 85),
    "profil4": ("quadrupede", (0, 0.0, 0.34), -90, 4, 0.72, 1.25, 85),
    "visage": ("bipede", "tete", -24, 5, 0.46, 0.6, 105),
    "visage_face": ("bipede", "tete", 0, 3, 0.46, 0.6, 105),
}


def render_views(piste, built, vues, res, spp, outdir, fmt, prefix=""):
    sc = bpy.context.scene
    st.setup_render(res, samples=spp, threshold=0.01 if spp >= 128 else 0.05)
    coll = bpy.data.collections.new("Studio")
    sc.collection.children.link(coll)
    piv, L = st.rig(coll, center=(0, 0, 0.5))
    paths = []
    for v in vues:
        pose, tgt, az, el, hfit, wfit, lens = VUES[v]
        for p, b in built.items():
            b["coll"].hide_render = p != pose
        if tgt == "tete":
            hc = built[pose]["body"].bones["tete"][0]
            tgt = (float(hc[0]), float(hc[1]) - 0.03, float(hc[2]) - 0.035)
        aspect = res[0] / res[1]
        d = max(st.fit_dist(hfit, lens=lens, aspect=aspect, fill=0.86),
                st.fit_dist(wfit / aspect, lens=lens, aspect=aspect, fill=0.86))
        cam = st.shoot(piv, coll, "CAM_" + v, tgt, az, el, d, lens)
        ext = "webp" if fmt == "WEBP" else "png"
        path = os.path.join(outdir, f"{prefix}{piste}_{v}.{ext}")
        t = time.time()
        st.render(path, cam, fmt=fmt)
        paths.append((path, round(time.time() - t, 1)))
    return paths


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--piste", default="C")
    ap.add_argument("--poses", default="bipede,quadrupede")
    ap.add_argument("--voxel", type=float, default=0.003)
    ap.add_argument("--fourrure", type=float, default=1.0)
    ap.add_argument("--save", default=None)
    ap.add_argument("--vues", default="")
    ap.add_argument("--res", default="1920x1080")
    ap.add_argument("--spp", type=int, default=256)
    ap.add_argument("--out", default=".")
    ap.add_argument("--fmt", default="WEBP")
    ap.add_argument("--prefix", default="")
    ap.add_argument("--mesures", default=None)
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    t0 = time.time()
    P = pistes.PISTES[a.piste]
    mats = dict(peau=mat.skin_material(f"M_Capy{a.piste}_Peau"), oeil=mat.eye_material(f"M_Capy{a.piste}_Oeil", P),
                fourrure=mat.fur_material(f"M_Capy{a.piste}_Fourrure", P))
    built = {}
    for pose in a.poses.split(","):
        built[pose] = build_pose(a.piste, pose, a.voxel, a.fourrure, mats)
        print("@@POSE", pose, json.dumps(built[pose]["info"]), json.dumps(built[pose]["fur_info"]))
        print("@@MES", pose, json.dumps(built[pose]["mesures"]))
    if a.mesures:
        with open(a.mesures, "w", encoding="utf-8") as f:
            json.dump({p: dict(mesures=b["mesures"], maillage=b["info"], fourrure=b["fur_info"]) for p, b in built.items()},
                      f, indent=1, ensure_ascii=False)
    if a.save:
        os.makedirs(os.path.dirname(a.save), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=a.save, compress=True)
    if a.vues:
        w, h = (int(v) for v in a.res.split("x"))
        paths = render_views(a.piste, built, a.vues.split(","), (w, h), a.spp, a.out, a.fmt, a.prefix)
        for p, s in paths:
            print("@@RENDU", p, s, "s")
    print("@@TOTAL", round(time.time() - t0, 1), "s")


main()
