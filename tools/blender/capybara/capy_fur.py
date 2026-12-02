"""Fourrure en hair curves, générée depuis le sculpt SDF.

Pour chaque racine posée sur la peau :
  - zone (museau, joues, crâne, nuque, dos, flancs, ventre, membres, pattes) par les formes les plus proches ;
  - direction : flux de l'os (du nez vers la nuque, de la nuque vers la croupe, de l'épaule vers les doigts),
    couché sur la peau avec un angle qui se relève à la racine et se couche à la pointe ;
  - longueur, densité, couleur par zone (bible §5.2) : museau, ventre, tour des yeux plus clairs, nuque plus dense,
    racines plus sombres, pointes plus claires ;
  - touffes (mèches regroupées), frisure légère, et collision : aucune mèche ne rentre dans le corps.
"""
import math
import time

import bpy
import numpy as np

import capy_sdf as sd

F = np.float32


# ------------------------------------------------------------------ couleurs
def oklab_to_linear(L, C, h):
    L, C, h = np.broadcast_arrays(np.asarray(L, F), np.asarray(C, F), np.asarray(h, F))
    a = C * np.cos(np.radians(h))
    b = C * np.sin(np.radians(h))
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return np.clip(np.stack([r, g, bb], -1), 0, 1).astype(F)


def linear_to_oklab(rgb):
    rgb = np.asarray(rgb, F)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = np.cbrt(l), np.cbrt(m), np.cbrt(s)
    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    A = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    return np.stack([L, np.hypot(A, B), (np.degrees(np.arctan2(B, A)) + 360) % 360], -1)


# ------------------------------------------------------------------ zones
def zones(body, P, pose, eyes, X, N=None):
    """Champs de zone aux points X (sur la peau). Retourne un dict de tableaux (n,)."""
    d, per = body.eval(X, labels=True)
    adds = body.add_prims()
    D = np.stack(per, 1)  # (n, prims)
    dmin = D.min(axis=1, keepdims=True)
    w = np.exp(-(D - dmin) / 0.006)
    w /= w.sum(axis=1, keepdims=True)
    labels = sorted(set(p.label for p in adds))
    W = {lb: np.zeros(len(X), F) for lb in labels}
    flow = np.zeros((len(X), 3), F)
    for i, p in enumerate(adds):
        W[p.label] += w[:, i]
        flow += w[:, [i]] * p.flow.astype(F)[None, :]
    if N is None:
        N = body.normal(X)
    z = dict(W=W, flow=flow, N=N)
    # repères des os pour lire « dos / ventre » et « haut / bas » de la tête
    Rb = body.bones["bassin"][1].astype(F)
    Rc = body.bones["poitrine"][1].astype(F)
    Rh = body.bones["tete"][1].astype(F)
    nb, nc, nh = N @ Rb, N @ Rc, N @ Rh
    tor = W.get("torse", 0) + W.get("nuque", 0)
    che = W.get("poitrine", 0)
    z["dos"] = sd.smoothstep(-0.15, 0.65, nb[:, 1]) * tor + sd.smoothstep(-0.15, 0.65, nc[:, 1]) * che
    z["ventre"] = sd.smoothstep(0.05, 0.8, -nb[:, 1]) * tor + sd.smoothstep(0.0, 0.75, -nc[:, 1]) * che
    # dessous de la tête et des joues (gorge claire)
    head = W.get("joue", 0) + W.get("menton", 0)
    z["gorge"] = head * sd.smoothstep(-0.25, 0.55, -nh[:, 2])
    # tour des yeux
    de = np.full(len(X), F(9.0))
    re = eyes[0]["r"]
    for e in eyes:
        de = np.minimum(de, np.linalg.norm(X - e["c"].astype(F), axis=1))
    z["oeil_d"] = de - re
    z["re"] = re
    z["narine"] = sd.dist_label(body, X, "narine")
    z["truffe_doux"] = sd.smoothstep(0.022, -0.004, sd.dist_label(body, X, "truffe"))
    z["bouche"] = sd.dist_label(body, X, "bouche")
    z["oreille_int"] = sd.dist_label(body, X, "oreille_int")
    z["nh"] = nh
    # paumes et plantes : faces tournées vers le sol ou vers +Y de la main
    palm = np.zeros(len(X), F)
    for s in ("L", "R"):
        O, R = body.bones["main_" + s]
        nl = N @ R.astype(F)
        near = np.linalg.norm(X - O.astype(F), axis=1) < 0.09
        palm = np.maximum(palm, near * sd.smoothstep(0.2, 0.7, nl[:, 1]))
    sole = sd.smoothstep(0.02, 0.006, X[:, 2]) * sd.smoothstep(-0.2, -0.7, N[:, 2])
    z["paume"] = np.maximum(palm, sole)
    z["sol"] = sd.smoothstep(0.012, 0.0, X[:, 2])
    # épi (sommet du crâne) et croissant (poitrail) : signatures de la piste C
    Oh = body.bones["tete"][0].astype(F)
    hl, hh = P["hl"], P["hh"]
    q = (X - Oh) @ Rh
    z["hq"] = q
    z["epi"] = np.zeros(len(X), F)
    if P.get("epi"):
        cxy = np.array([0.0, -0.03 * hl], F)
        r = np.hypot(q[:, 0] - cxy[0], (q[:, 1] - cxy[1]) * 0.8)
        z["epi"] = sd.smoothstep(0.03, 0.016, r) * (q[:, 2] > 0.25 * hh) * sd.smoothstep(0.3, 0.7, nh[:, 2])
    z["croissant"] = np.zeros(len(X), F)
    if P.get("croissant"):
        Oc = body.bones["poitrine"][0].astype(F)
        qc = (X - Oc) @ Rc
        # croissant : disque clair moins un disque décalé vers le haut, sur la face avant (-Y local)
        r1 = np.hypot(qc[:, 0], qc[:, 2] - 0.02)
        r2 = np.hypot(qc[:, 0], qc[:, 2] - 0.085)
        front = sd.smoothstep(0.25, 0.6, -nc[:, 1])
        z["croissant"] = (sd.smoothstep(0.125, 0.11, r1) * sd.smoothstep(0.112, 0.128, r2) * front).astype(F)
    return z


def field_lengths(P, z):
    W = z["W"]
    g = lambda k: W.get(k, 0)  # noqa: E731
    dos, ventre = z["dos"], z["ventre"]
    l_torse = P["l_flanc"] + (P["l_dos"] - P["l_flanc"]) * dos
    l_torse = l_torse + (P["l_ventre"] - l_torse) * ventre
    face = P["l_face"]
    hl = P["hl"]
    arr = sd.smoothstep(-0.12 * hl, 0.15 * hl, z["hq"][:, 1])  # 0 devant (vers le nez), 1 derrière
    L = (g("crane") * (face * 1.3 + (P["l_crane"] - face * 1.3) * arr)
         + g("museau") * face + g("truffe") * 0.0032 + g("joue") * (face * 1.2 + (P["l_crane"] - face) * 0.6 * arr) + g("menton") * face * 1.3
         + g("oreille") * 0.0045 + g("paupiere") * 0.003 + (g("torse") + g("poitrine")) * l_torse
         + g("nuque") * P["l_dos"] * 1.12 + g("bras") * P["l_membre"] + g("jambe") * P["l_membre"] * 1.15
         + g("main") * P["l_main"] + g("pied") * P["l_main"] + g("doigt") * 0.0026 + g("ongle") * 0.0)
    # crâne : court devant (vers le nez), plus long derrière
    L = L * (1.0 + 0.35 * z["croissant"])
    # tour des yeux : la fourrure raccourcit jusqu'au bord de la paupière
    L = L * sd.smoothstep(0.001, 0.016, z["oeil_d"])
    L = L * sd.smoothstep(0.002, 0.009, z["narine"]) * sd.smoothstep(0.0008, 0.004, z["bouche"])
    L = L * (1 - 0.8 * sd.smoothstep(0.004, -0.001, z["oreille_int"]))
    L = L * (1 - z["paume"])
    return L.astype(F)


def field_density(P, z):
    W = z["W"]
    g = lambda k: W.get(k, 0)  # noqa: E731
    f = (1.0 + 1.6 * (g("museau") + g("truffe") * 1.2 + g("joue") + g("menton") + g("paupiere") + g("crane") * 0.6)
         + (P["nuque"] - 1.0) * g("nuque") + 0.5 * (g("main") + g("pied") + g("doigt")) + 0.3 * g("oreille"))
    f = f * (1.0 - g("ongle")) * (1 - z["paume"])
    f = f * sd.smoothstep(0.0005, 0.004, z["oeil_d"]) * sd.smoothstep(0.0015, 0.007, z["narine"])
    f = f * sd.smoothstep(0.0005, 0.003, z["bouche"])
    f = f * (1 + 1.2 * z["epi"]) * (1 + 0.3 * z["croissant"])
    return np.maximum(f, 0).astype(F)


def field_colors(P, z, X, rng):
    """Couleur OKLab par mèche -> linéaire. Base = dos ; clair = ventre, museau, gorge, tour des yeux."""
    W = z["W"]
    g = lambda k: W.get(k, 0)  # noqa: E731
    Ld, Cd, hd = P["c_dos"]
    Lc, Cc, hc = P["c_clair"]
    cs = P["contre_ombre"]
    clair = (z["ventre"] * 1.0 + z["gorge"] * 0.95 + g("museau") * 0.85 + g("menton") * 1.0
             + g("paupiere") * 0.4)
    ring = sd.smoothstep(0.016, 0.004, z["oeil_d"]) * 0.7
    clair = np.clip(np.maximum(clair, ring) * cs, 0, 1)
    clair = np.maximum(clair, z["croissant"] * 1.15)
    # flancs un peu plus clairs que le dos, dos plus roux
    flanc = (1 - z["dos"]) * (1 - clair) * 0.35
    L = Ld + (Lc - Ld) * clair + 0.025 * flanc
    C = Cd + (Cc - Cd) * clair
    h = hd + (hc - hd) * clair
    L = L + 0.045 * z["croissant"]
    # truffe : velours court plus sombre et plus gris (bible : nez brun-gris), bord fondu
    tr = np.clip(z["truffe_doux"], 0, 1)
    L = L + (0.40 - L) * tr
    C = C + (0.035 - C) * tr
    h = h + (45 - h) * tr
    # variations : grandes plages (bruit) + mèche à mèche
    v = sd.fbm(X, 0.09, 3, seed=3) - 0.5
    L = L + 0.06 * v + rng.normal(0, 0.018, len(X)).astype(F)
    C = C + 0.012 * v
    return L.astype(F), C.astype(F), h.astype(F)


# ------------------------------------------------------------------ génération
def sample_roots(verts, quads, weights_face, n_target, rng):
    tri = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    wf = np.concatenate([weights_face, weights_face])
    a, b, c = verts[tri[:, 0]], verts[tri[:, 1]], verts[tri[:, 2]]
    area = 0.5 * np.linalg.norm(np.cross(b - a, c - a), axis=1)
    p = area * wf
    tot = p.sum()
    n = int(n_target)
    idx = rng.choice(len(tri), size=n, p=p / tot)
    u, v = rng.random(n, dtype=F), rng.random(n, dtype=F)
    flip = u + v > 1
    u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    X = a[idx] + u[:, None] * (b[idx] - a[idx]) + v[:, None] * (c[idx] - a[idx])
    return X.astype(F), float(area.sum())


def grow(body, X, N, flow, L, lift0, lift1, K, rng, clump=0.5, cell=0.0045, frizz=0.001, gravity=0.15,
         twist_deg=14.0):
    n = len(X)
    t = flow - np.sum(flow * N, axis=1, keepdims=True) * N
    bad = np.linalg.norm(t, axis=1) < 1e-4
    if bad.any():
        alt = np.cross(N[bad], np.array([1.0, 0, 0], F))
        t[bad] = alt
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    phi = np.radians(rng.normal(0, twist_deg, n)).astype(F)
    b = np.cross(N, t)
    t = np.cos(phi)[:, None] * t + np.sin(phi)[:, None] * b
    lift0 = np.radians(lift0 + rng.normal(0, 6, n)).astype(F)
    lift1 = np.radians(np.broadcast_to(lift1, (n,))).astype(F)
    Lr = (L * (1 + rng.normal(0, 0.12, n))).astype(F)
    pts = np.zeros((n, K, 3), F)
    pts[:, 0] = X + N * 0.0002
    seg = Lr / (K - 1)
    grav = np.array([0, 0, -1.0], F)
    rnd = rng.normal(0, 1, (n, 3)).astype(F)
    for k in range(1, K):
        s = k / (K - 1)
        ang = lift0 + (lift1 - lift0) * (s ** 0.75)
        d = np.cos(ang)[:, None] * t + np.sin(ang)[:, None] * N + grav * gravity * s * (Lr[:, None] / 0.02)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        pts[:, k] = pts[:, k - 1] + seg[:, None] * d
    # touffes : les pointes d'une même cellule se rapprochent
    if clump > 0:
        key = np.floor(X / cell).astype(np.int64)
        key = (key[:, 0] * 73856093) ^ (key[:, 1] * 19349663) ^ (key[:, 2] * 83492791)
        _, inv = np.unique(key, return_inverse=True)
        cnt = np.bincount(inv).astype(F)
        for k in range(1, K):
            s = k / (K - 1)
            cen = np.stack([np.bincount(inv, pts[:, k, i]) / cnt for i in range(3)], 1)[inv]
            pts[:, k] += (cen - pts[:, k]) * (clump * s ** 1.4)
    # frisure : léger désordre qui grandit vers la pointe
    for k in range(1, K):
        s = k / (K - 1)
        pts[:, k] += (rnd + rng.normal(0, 0.6, (n, 3)).astype(F)) * frizz * s * (Lr[:, None] / 0.02)
    # collision : on repousse hors du corps (le long de la normale de racine)
    for k in range(1, K):
        dk = body.eval(pts[:, k])
        tgt = 0.0004 + 0.0006 * k / (K - 1)
        m = dk < tgt
        if m.any():
            pts[m, k] += N[m] * (tgt - dk[m])[:, None]
    return pts, Lr


def curves_object(name, pts, cols_pt, radius_pt, coll, mat):
    n, K, _ = pts.shape
    cv = bpy.data.hair_curves.new(name)
    cv.add_curves([K] * n)
    cv.attributes["position"].data.foreach_set("vector", pts.reshape(-1).astype(F))
    rad = cv.attributes.get("radius") or cv.attributes.new("radius", "FLOAT", "POINT")
    rad.data.foreach_set("value", radius_pt.reshape(-1).astype(F))
    col = cv.attributes.new("fur_col", "FLOAT_COLOR", "POINT")
    c4 = np.concatenate([cols_pt.reshape(-1, 3), np.ones((n * K, 1), F)], 1)
    col.data.foreach_set("color", c4.reshape(-1).astype(F))
    ob = bpy.data.objects.new(name, cv)
    coll.objects.link(ob)
    cv.materials.append(mat)
    return ob


def build_fur(body, P, pose, eyes, verts, quads, coll, mat, scale=1.0, seed=1, name="Fourrure"):
    """Pose la fourrure sur la peau (verts, quads). scale < 1 : aperçu (moins de mèches, plus épaisses)."""
    t0 = time.time()
    rng = np.random.default_rng(seed)
    cen = verts[quads].mean(axis=1).astype(F)
    zf = zones(body, P, pose, eyes, cen)
    dens = field_density(P, zf) * (field_lengths(P, zf) > 0.0008)
    # nombre de mèches visé
    a = verts[quads[:, 1]] - verts[quads[:, 0]]
    b = verts[quads[:, 2]] - verts[quads[:, 0]]
    area_q = np.linalg.norm(np.cross(a, b), axis=1)
    n_target = float((area_q * dens).sum() * P["densite"] * scale)
    X, area = sample_roots(verts, quads, dens, n_target, rng)
    z = zones(body, P, pose, eyes, X)
    L = field_lengths(P, z)
    keep = L > 0.0012
    X, L = X[keep], L[keep]
    z = {k: (v[keep] if isinstance(v, np.ndarray) and v.shape[:1] == keep.shape else v) for k, v in z.items()}
    z["W"] = {k: v[keep] for k, v in z["W"].items()}
    N = z["N"]
    K = 6
    lift0 = np.full(len(X), P["lift_racine"], F)
    lift1 = np.full(len(X), P["lift_pointe"], F)
    # poitrail du croissant : un peu bouffant
    lift0 = lift0 + 12 * z["croissant"]
    pts, Lr = grow(body, X, N, z["flow"], L, lift0, lift1, K, rng, clump=P["touffe"], cell=P["touffe_cell"],
                   frizz=P["frisure"], gravity=0.12)
    Lc, Cc, hc = field_colors(P, z, X, rng)
    s = np.linspace(0, 1, K, dtype=F)[None, :]
    # racines plus sombres (-0,10 L), pointes plus claires (+0,06 L)
    court = np.clip(Lr / P["l_dos"], 0.25, 1.0)[:, None]  # poil court : pointe moins éclaircie
    Lp = (Lc[:, None] - P["racine"] * court * (1 - sd.smoothstep(0.0, 0.55, s))
          + P["pointe"] * court * sd.smoothstep(0.6, 1.0, s))
    cols = oklab_to_linear(Lp, np.broadcast_to(Cc[:, None], Lp.shape), np.broadcast_to(hc[:, None], Lp.shape))
    r0 = 0.000085 / math.sqrt(max(scale, 0.05))
    rad = (r0 * (1.0 - 0.78 * s)).astype(F) * np.ones((len(X), 1), F)
    ob = curves_object(name, pts, cols, rad, coll, mat)
    info = dict(meches=int(len(X)), surface_m2=round(area, 3), long_moy_mm=round(float(Lr.mean()) * 1000, 1),
                long_max_mm=round(float(Lr.max()) * 1000, 1), s=round(time.time() - t0, 1))
    out = [ob]
    # mèche-épi : touffe de 30-40 mm dressée puis couchée vers l'avant, en 4-5 mèches nettes
    if P.get("epi"):
        ob2, n2 = build_epi(body, P, eyes, X, z, coll, mat, rng, scale)
        out.append(ob2)
        info["epi_meches"] = n2
    return out, info


def build_epi(body, P, eyes, X, z, coll, mat, rng, scale):
    m = z["epi"] > 0.2
    idx = np.nonzero(m)[0]
    reps = 3
    Xr = np.repeat(X[idx], reps, axis=0) + rng.normal(0, 0.0015, (len(idx) * reps, 3)).astype(F)
    Nr = body.normal(Xr)
    d = body.eval(Xr)
    Xr = Xr - Nr * d[:, None]
    Rh = body.bones["tete"][1].astype(F)
    fwd = -Rh[:, 1]
    up = Rh[:, 2]
    n = len(Xr)
    K = 10
    L = (0.040 * (0.8 + 0.35 * rng.random(n))).astype(F)
    # 5 mèches : chaque racine rejoint la pointe de sa mèche
    Oh = body.bones["tete"][0].astype(F)
    q = (Xr - Oh) @ Rh
    ang = np.arctan2(q[:, 0], q[:, 1] + 0.03 * P["hl"])
    lock = np.floor((ang + math.pi) / (2 * math.pi) * 5).astype(int) % 5
    lock_dir = []
    for i in range(5):
        a = (i + 0.5) / 5 * 2 * math.pi - math.pi
        side = Rh[:, 0] * math.sin(a) * 0.45 + (-Rh[:, 1]) * (0.55 + 0.25 * math.cos(a))
        lock_dir.append(side)
    lock_dir = np.array(lock_dir, F)
    pts = np.zeros((n, K, 3), F)
    pts[:, 0] = Xr + Nr * 0.0002
    for k in range(1, K):
        s = k / (K - 1)
        # se dresse (70°) puis se courbe vers l'avant et vers sa mèche
        dvec = up[None, :] * (1.15 - 1.1 * s) + lock_dir[lock] * (0.35 + 1.1 * s) + fwd[None, :] * 0.3 * s
        dvec = dvec / np.linalg.norm(dvec, axis=1, keepdims=True)
        pts[:, k] = pts[:, k - 1] + (L / (K - 1))[:, None] * dvec
    # regroupement par mèche (pointes ensemble)
    for k in range(2, K):
        s = k / (K - 1)
        cen = np.stack([np.bincount(lock, pts[:, k, i], 5) / np.maximum(np.bincount(lock, None, 5), 1)
                        for i in range(3)], 1)[lock]
        pts[:, k] += (cen - pts[:, k]) * 0.55 * s ** 1.5
    pts[:, 1:] += rng.normal(0, 0.0007, (n, K - 1, 3)).astype(F) * np.linspace(0, 1, K - 1, dtype=F)[None, :, None]
    Ld, Cd, hd = P["c_dos"]
    s = np.linspace(0, 1, K, dtype=F)[None, :]
    Lp = (Ld - 0.05 + rng.normal(0, 0.015, (n, 1))) - P["racine"] * (1 - sd.smoothstep(0, 0.4, s)) + 0.04 * sd.smoothstep(
        0.5, 1.0, s)
    cols = oklab_to_linear(Lp, np.full(Lp.shape, Cd * 0.9, F), np.full(Lp.shape, hd - 2, F))
    r0 = 0.00011 / math.sqrt(max(scale, 0.05))
    rad = (r0 * (1 - 0.8 * s)).astype(F) * np.ones((n, 1), F)
    return curves_object("Epi", pts, cols, rad, coll, mat), int(n)
