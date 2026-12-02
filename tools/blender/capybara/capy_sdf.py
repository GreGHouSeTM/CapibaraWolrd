"""Sculpture par champ de distance signé (SDF), en numpy pur.

Le capybara est une suite de formes douces (ellipsoïdes, boîtes arrondies, capsules effilées)
fusionnées par union lisse, puis creusées (orbites, narines, bouche). Chaque forme est attachée à un
« os » (bassin, poitrine, tête, membres) : la même liste de formes donne la pose bipède ou la pose à
quatre pattes selon la position des os. Le champ sert trois fois :
  1. maillage de la peau (grille dense -> openvdb -> quads) ;
  2. zones de fourrure (étiquettes des formes les plus proches : museau, ventre, nuque…) ;
  3. collision des mèches (une mèche qui entre dans le corps est repoussée dehors).
"""
import math

import numpy as np

F = np.float32


# ---------------------------------------------------------------- outils
def rot(rx=0.0, ry=0.0, rz=0.0):
    """Rotation en degrés, ordre XYZ (R = Rz @ Ry @ Rx). Colonnes = axes locaux dans le parent."""
    a, b, c = (math.radians(v) for v in (rx, ry, rz))
    Rx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


# ---------------------------------------------------------------- bruit
def _hash3(ix, iy, iz, seed):
    h = (ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791) ^ (seed * 2654435761)
    h = (h ^ (h >> 13)) * 1274126177
    h = h ^ (h >> 16)
    return (h & 0xFFFF).astype(F) / F(65535.0)


def value_noise(P, scale, seed=0):
    """Bruit de valeur 3D lisse dans [0, 1], P (n, 3) en mètres, scale = taille d'une cellule."""
    q = P / scale
    i0 = np.floor(q).astype(np.int64)
    f = (q - i0).astype(F)
    f = f * f * (3 - 2 * f)
    out = np.zeros(len(P), F)
    for dx in (0, 1):
        wx = f[:, 0] if dx else 1 - f[:, 0]
        for dy in (0, 1):
            wy = f[:, 1] if dy else 1 - f[:, 1]
            for dz in (0, 1):
                wz = f[:, 2] if dz else 1 - f[:, 2]
                out += wx * wy * wz * _hash3(i0[:, 0] + dx, i0[:, 1] + dy, i0[:, 2] + dz, seed)
    return out


def fbm(P, scale, octaves=3, seed=0):
    tot, amp, norm = np.zeros(len(P), F), 1.0, 0.0
    for o in range(octaves):
        tot += amp * value_noise(P, scale / (2 ** o), seed + 17 * o)
        norm += amp
        amp *= 0.5
    return tot / norm


# ---------------------------------------------------------------- formes
class Prim:
    """Une forme du sculpt.

    kind : 'ell' (r=(rx,ry,rz)), 'rbox' (b=demi-tailles, r=arrondi), 'cap' (a, b, ra, rb, en coordonnées de l'os),
           'sph' (r).
    op   : 'add' (union lisse), 'sub' (creuse), 'inter' (intersection).
    k    : rayon de la fusion lisse (m).
    label: zone de fourrure ('tete', 'museau', 'joue', 'menton', 'oreille', 'nuque', 'torse', 'poitrine',
           'bras', 'main', 'jambe', 'pied', 'doigt', 'ongle', 'truffe', 'paupiere', 'oreille_int').
    taper: (axe_long, axe_reduit, facteur) : l'axe réduit rétrécit le long de l'axe long (forme en coin).
    """

    def __init__(self, kind, bone, pos=(0, 0, 0), rot_deg=(0, 0, 0), op="add", k=0.02, label="torse", flow=None,
                 taper=None, **p):
        self.kind, self.bone, self.pos, self.rot_deg = kind, bone, np.array(pos, float), rot_deg
        self.op, self.k, self.label, self.flow_local, self.taper, self.p = op, k, label, flow, taper, p

    def place(self, bones):
        O, R = bones[self.bone]
        self.c = O + R @ self.pos
        self.R = R @ rot(*self.rot_deg)
        self.Rb = R
        if self.kind == "cap":
            self.a = O + R @ np.array(self.p["a"], float)
            self.b = O + R @ np.array(self.p["b"], float)
            ext = max(self.p["ra"], self.p["rb"])
            lo, hi = np.minimum(self.a, self.b) - ext, np.maximum(self.a, self.b) + ext
            self.flow = (self.b - self.a) / (np.linalg.norm(self.b - self.a) + 1e-9)
        else:
            if self.kind == "ell":
                ext = max(self.p["r"])
            elif self.kind == "rbox":
                ext = float(np.linalg.norm(self.p["b"])) + 0.001
            else:
                ext = self.p["r"] if not isinstance(self.p["r"], tuple) else max(self.p["r"])
            if self.taper:
                ext *= 1.0 + abs(self.taper[2])
            lo, hi = self.c - ext, self.c + ext
            fl = self.flow_local if self.flow_local is not None else bones.get("_flow_" + self.bone, (0, 0, -1))
            v = R @ np.array(fl, float)
            self.flow = v / (np.linalg.norm(v) + 1e-9)
        m = self.k + 0.004
        self.lo, self.hi = (lo - m).astype(F), (hi + m).astype(F)
        if self.kind == "cap":  # flux imposé par l'os quand il est donné
            if self.flow_local is not None:
                v = R @ np.array(self.flow_local, float)
                self.flow = v / (np.linalg.norm(v) + 1e-9)
        return self

    def dist(self, P):
        if self.kind == "cap":
            a, b = self.a.astype(F), self.b.astype(F)
            ba = b - a
            pa = P - a
            h = np.clip((pa @ ba) / F(ba @ ba), 0, 1)
            r = self.p["ra"] + (self.p["rb"] - self.p["ra"]) * h
            return np.linalg.norm(pa - h[:, None] * ba[None, :], axis=1) - r
        q = (P - self.c.astype(F)) @ self.R.astype(F)
        if self.taper:
            al, ar, t = self.taper
            ext = self.p["r"][al] if self.kind == "ell" else self.p["b"][al]
            s = 1.0 + t * np.clip(q[:, al] / ext, -1, 1)
            q = q.copy()
            q[:, ar] = q[:, ar] / s
        if self.kind == "sph":
            return np.linalg.norm(q, axis=1) - self.p["r"]
        if self.kind == "lid":  # coque sphérique coupée par un plan (paupière haute side=1, basse side=-1)
            ro = math.radians(self.p.get("roll", 0.0))
            x = q[:, 0] * math.cos(ro) + q[:, 2] * math.sin(ro)
            z = -q[:, 0] * math.sin(ro) + q[:, 2] * math.cos(ro)
            ds = np.linalg.norm(q, axis=1) - self.p["r"]
            u = np.clip(x / self.p["r"], -1, 1)
            arc = self.p.get("arc", 0.0) * self.p["r"]
            if self.p["side"] > 0:  # bord haut arqué : plus haut au centre
                dp = (self.p["h"] - arc * (u * u)) - z
            else:  # bord bas relevé au centre (oeil qui sourit)
                dp = z - (-self.p["h"] + arc * (1 - u * u))
            dp = dp * 0.8
            return np.maximum(ds, dp)
        if self.kind == "ell":
            r = np.array(self.p["r"], F)
            k0 = np.linalg.norm(q / r, axis=1)
            k1 = np.linalg.norm(q / (r * r), axis=1)
            return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)
        if self.kind == "rbox":
            b, rr = np.array(self.p["b"], F), F(self.p["r"])
            d = np.abs(q) - (b - rr)
            return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(axis=1), 0) - rr
        raise ValueError(self.kind)


class Body:
    def __init__(self, prims, bones, ground_k=0.006, ground=True):
        self.prims = [p.place(bones) for p in prims]
        self.bones = bones
        self.ground_k = ground_k
        self.ground = ground

    def _combine(self, d, dp, p):
        if p.op == "add":
            return smin(d, dp, p.k)
        if p.op == "sub":
            return smax(d, -dp, p.k)
        return smax(d, dp, p.k)

    def eval(self, P, labels=False):
        P = np.asarray(P, F)
        d = np.full(len(P), F(1.0))
        per = []
        for p in self.prims:
            m = np.all((P >= p.lo) & (P <= p.hi), axis=1)
            idx = np.nonzero(m)[0]
            if p.op == "inter":
                dp = np.full(len(P), F(1.0))
                if len(idx):
                    dp[idx] = p.dist(P[idx])
                d = self._combine(d, dp, p)
                continue
            if not len(idx):
                if labels and p.op == "add":
                    per.append(np.full(len(P), F(1.0)))
                continue
            dp = p.dist(P[idx])
            d[idx] = self._combine(d[idx], dp, p)
            if labels and p.op == "add":
                full = np.full(len(P), F(1.0))
                full[idx] = dp
                per.append(full)
        if self.ground:
            d = smax(d, -P[:, 2], self.ground_k)  # plante des pieds à plat sur le sol (z = 0)
        if labels:
            return d, per
        return d

    def add_prims(self):
        return [p for p in self.prims if p.op == "add"]

    def normal(self, P, eps=0.0015):
        P = np.asarray(P, F)
        g = np.zeros_like(P)
        for i in range(3):
            e = np.zeros(3, F)
            e[i] = eps
            g[:, i] = self.eval(P + e) - self.eval(P - e)
        return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)

    def bounds(self):
        lo = np.min([p.lo for p in self.prims if p.op == "add"], axis=0)
        hi = np.max([p.hi for p in self.prims if p.op == "add"], axis=0)
        lo[2] = max(lo[2], -0.01)
        return lo, hi

    def grid(self, voxel=0.003):
        """Évalue le champ sur une grille dense, forme par forme dans sa boîte englobante."""
        lo, hi = self.bounds()
        lo = lo - 2 * voxel
        hi = hi + 2 * voxel
        shape = np.ceil((hi - lo) / voxel).astype(int) + 1
        d = np.full(tuple(shape), F(1.0))
        axes = [lo[i] + voxel * np.arange(shape[i], dtype=F) for i in range(3)]
        for p in self.prims:
            if p.op == "inter":
                raise NotImplementedError("inter global non géré sur la grille")
            i0 = np.clip(np.floor((p.lo - lo) / voxel).astype(int), 0, shape - 1)
            i1 = np.clip(np.ceil((p.hi - lo) / voxel).astype(int) + 1, 0, shape)
            sl = tuple(slice(i0[i], i1[i]) for i in range(3))
            X, Y, Z = np.meshgrid(axes[0][sl[0]], axes[1][sl[1]], axes[2][sl[2]], indexing="ij")
            P = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)
            dp = p.dist(P).reshape(X.shape)
            d[sl] = self._combine(d[sl], dp, p)
        Z = axes[2][None, None, :]
        d = smax(d, -np.broadcast_to(Z, d.shape), self.ground_k)
        return d.astype(F), lo.astype(F), voxel


def mesh_from_grid(d, lo, voxel):
    """Grille SDF -> (verts (n,3), quads (m,4)) en mètres, normales vers l'extérieur."""
    import openvdb as vdb

    g = vdb.FloatGrid(F(1.0))
    g.copyFromArray(d)
    pts, quads = g.convertToQuads(isovalue=0.0)
    verts = lo[None, :] + pts.astype(F) * voxel
    quads = quads.astype(np.int64)
    # orientation : la normale du premier tiers des faces doit sortir (gradient du champ)
    a, b, c = verts[quads[:, 0]], verts[quads[:, 1]], verts[quads[:, 2]]
    n = np.cross(b - a, c - a)
    cen = verts[quads].mean(axis=1)
    idx = np.clip(np.round((cen - lo) / voxel).astype(int), 1, np.array(d.shape) - 2)
    grad = np.stack([d[idx[:, 0] + 1, idx[:, 1], idx[:, 2]] - d[idx[:, 0] - 1, idx[:, 1], idx[:, 2]],
                     d[idx[:, 0], idx[:, 1] + 1, idx[:, 2]] - d[idx[:, 0], idx[:, 1] - 1, idx[:, 2]],
                     d[idx[:, 0], idx[:, 1], idx[:, 2] + 1] - d[idx[:, 0], idx[:, 1], idx[:, 2] - 1]], 1)
    if float(np.mean(np.sum(n * grad, axis=1) > 0)) < 0.5:
        quads = quads[:, ::-1].copy()
    return verts, quads


def dist_label(body, P, label):
    """Distance minimale aux formes d'une étiquette (y compris creusées) : masques narines, bouche, oreille."""
    P = np.asarray(P, F)
    d = np.full(len(P), F(1.0))
    for p in body.prims:
        if p.label != label:
            continue
        m = np.all((P >= p.lo) & (P <= p.hi), axis=1)
        idx = np.nonzero(m)[0]
        if len(idx):
            d[idx] = np.minimum(d[idx], p.dist(P[idx]))
    return d
