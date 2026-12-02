"""Les 3 pistes du capybara héros (bible visuelle §5.1 et §5.4) et leurs deux poses.

Repère : Z vers le haut, le capybara regarde vers -Y, sa gauche est +X, pivot au sol entre les pieds.
Unités : mètres. H (bipède, sommet du crâne sans les oreilles) = 1,00 m.

Chaque piste = un dictionnaire de cotes. `build_prims(piste, pose)` rend la liste des formes (capy_sdf.Prim)
et les os. Les mêmes formes servent aux deux poses : seuls les os bougent (et le torse s'allonge un peu à quatre
pattes, à volume presque constant).
"""
import copy
import math

import numpy as np

from capy_sdf import Body, Prim, rot

# ------------------------------------------------------------------ cotes par piste
BASE = dict(
    nom="?", H=1.00,
    # tête : hauteur, longueur (nuque -> nez), largeur (joues)
    hh=0.36, hl=0.35, hw=0.34, museau=0.40, oeil=0.12, oreille=0.14,
    yeux_ouvert=0.62, yeux_bas=0.62, arc_haut=0.35, arc_bas=0.22, paupiere_roulis=6.0, oeil_lacet=17.0,
    regard_lacet=12.0,
    iris_deg=44.0, pupille=0.55, sclere=True,
    joues=1.0, sourire=1.0,
    # corps bipède
    ventre_r=(0.29, 0.22, 0.255), ventre_z=0.40, poitrine_r=(0.19, 0.165, 0.15), poitrine_z=0.625,
    penche=4.0, epaule_x=0.148, bras_r=(0.056, 0.044, 0.037), avant_bras=1.0,
    hanche_z=0.25, jambe_r=(0.085, 0.068, 0.054), pied=1.0, main=1.0,
    # corps à quatre pattes (torse allongé)
    q_ventre_r=(0.235, 0.19, 0.31), q_poitrine_r=(0.185, 0.17, 0.15),
    # fourrure (m, mèches/m²)
    densite=230000.0, l_dos=0.022, l_flanc=0.014, l_ventre=0.013, l_face=0.0065, l_crane=0.011, l_membre=0.010,
    l_main=0.004, nuque=1.6, lift_racine=38.0, lift_pointe=8.0, touffe=0.55, touffe_cell=0.0045, frisure=0.0012,
    rugosite=0.42,
    # couleurs cibles rendues (OKLab L, C, h) : dos, clair (ventre/museau), racines -, pointes +
    c_dos=(0.58, 0.09, 58.0), c_clair=(0.72, 0.06, 74.0), contre_ombre=0.85, racine=0.10, pointe=0.06,
    epi=False, croissant=False,
)

PISTES = {
    "A": dict(BASE, nom="La peluche",
              hh=0.40, hl=0.345, hw=0.38, museau=0.35, oeil=0.13, oreille=0.14,
              yeux_ouvert=0.72, yeux_bas=0.72, arc_haut=0.3, arc_bas=0.18, paupiere_roulis=4.0, oeil_lacet=21.0, regard_lacet=6.0,
              iris_deg=50.0, pupille=0.58, sclere=False, joues=1.15,
              ventre_r=(0.29, 0.235, 0.26), ventre_z=0.37, poitrine_r=(0.205, 0.17, 0.14), poitrine_z=0.58,
              penche=0.0, epaule_x=0.13, bras_r=(0.058, 0.047, 0.040), avant_bras=0.85,
              hanche_z=0.22, jambe_r=(0.09, 0.072, 0.058),
              q_ventre_r=(0.25, 0.2, 0.31), q_poitrine_r=(0.19, 0.175, 0.15),
              densite=300000.0, l_dos=0.025, l_flanc=0.021, l_ventre=0.020, l_face=0.008, l_crane=0.016,
              l_membre=0.013, lift_racine=52.0, lift_pointe=18.0, touffe=0.35, touffe_cell=0.0055, frisure=0.0018,
              c_dos=(0.60, 0.085, 62.0), c_clair=(0.76, 0.055, 76.0), contre_ombre=1.0),
    "B": dict(BASE, nom="Le vrai capybara, en plus doux",
              hh=0.31, hl=0.38, hw=0.29, museau=0.45, oeil=0.10, oreille=0.12,
              yeux_ouvert=0.12, yeux_bas=0.62, arc_haut=0.15, arc_bas=0.12, paupiere_roulis=8.0, oeil_lacet=34.0, regard_lacet=24.0,
              iris_deg=52.0, pupille=0.5, sclere=False, joues=0.9, sourire=0.6,
              ventre_r=(0.255, 0.215, 0.27), ventre_z=0.42, poitrine_r=(0.185, 0.165, 0.16), poitrine_z=0.66,
              penche=2.0, epaule_x=0.13, bras_r=(0.052, 0.041, 0.034), avant_bras=1.0,
              hanche_z=0.27, jambe_r=(0.08, 0.063, 0.05),
              q_ventre_r=(0.22, 0.185, 0.32), q_poitrine_r=(0.175, 0.165, 0.155),
              densite=200000.0, l_dos=0.015, l_flanc=0.012, l_ventre=0.010, l_face=0.005, l_crane=0.008,
              l_membre=0.008, lift_racine=28.0, lift_pointe=4.0, touffe=0.7, touffe_cell=0.004, frisure=0.0009,
              rugosite=0.5,
              c_dos=(0.52, 0.095, 50.0), c_clair=(0.64, 0.06, 66.0), contre_ombre=0.55),
    "C": dict(BASE, nom="Le petit aventurier", epi=True, croissant=True, avant_bras=1.12, penche=5.0),
}


# ------------------------------------------------------------------ os des deux poses
def bones_for(P, pose):
    hh = P["hh"]
    B = {"monde": (np.zeros(3), np.eye(3))}
    if pose == "bipede":
        B["bassin"] = (np.array([0, 0.0, P["ventre_z"]]), rot(P["penche"], 0, 0))
        B["poitrine"] = (np.array([0, -0.012 - 0.6 * P["penche"] * 0.01, P["poitrine_z"]]), rot(P["penche"] * 1.4, 0, 0))
        B["tete"] = (np.array([0, -0.035 - 0.8 * P["penche"] * 0.01, P["H"] - hh / 2]), rot(3, 0, 0))
    else:
        B["bassin"] = (np.array([0, 0.10, 0.36]), rot(90, 0, 0))
        B["poitrine"] = (np.array([0, -0.19, 0.375]), rot(84, 0, 0))
        B["tete"] = (np.array([0, -0.40, 0.62 - hh / 2]), rot(7, 0, 0))
    B["_flow_bassin"] = (0, 0.15, -1)
    B["_flow_poitrine"] = (0, 0.15, -1)
    B["_flow_tete"] = (0, 1, -0.3)
    B["_flow_main_L"] = B["_flow_main_R"] = (0, 0, -1)
    B["_flow_pied_L"] = B["_flow_pied_R"] = (0, -1, 0)
    return B


def limbs_for(P, pose, B):
    """Articulations (monde) : épaule, coude, poignet ; hanche, genou, cheville ; + repères mains/pieds."""
    J = {}
    for s, sx in (("L", 1), ("R", -1)):
        if pose == "bipede":
            O, R = B["poitrine"]
            S = O + R @ np.array([sx * P["epaule_x"], -0.015, -0.005])
            ab = P["avant_bras"]
            E = S + np.array([sx * 0.065, -0.045, -0.075])
            W = E + ab * np.array([-sx * 0.006, -0.058, -0.042])
            J["epaule_" + s], J["coude_" + s], J["poignet_" + s] = S, E, W
            J["main_" + s] = (W + np.array([0, -0.004, 0.006]), rot(-24, 0, sx * -14))
            Hp = np.array([sx * 0.118, 0.03, P["hanche_z"]])
            K = np.array([sx * 0.13, -0.005, P["hanche_z"] * 0.55])
            A = np.array([sx * 0.13, 0.012, 0.06])
            J["hanche_" + s], J["genou_" + s], J["cheville_" + s] = Hp, K, A
            J["pied_" + s] = (np.array([sx * 0.132, 0.0, 0.0]), rot(0, 0, sx * 12))
        else:
            S = np.array([sx * 0.15, -0.23, 0.36])
            E = np.array([sx * 0.165, -0.20, 0.20])
            W = np.array([sx * 0.162, -0.245, 0.055])
            J["epaule_" + s], J["coude_" + s], J["poignet_" + s] = S, E, W
            J["main_" + s] = (np.array([sx * 0.162, -0.252, 0.026]), rot(-90, 0, sx * 6))
            Hp = np.array([sx * 0.15, 0.30, 0.30])
            K = np.array([sx * 0.17, 0.19, 0.17])
            A = np.array([sx * 0.16, 0.32, 0.06])
            J["hanche_" + s], J["genou_" + s], J["cheville_" + s] = Hp, K, A
            J["pied_" + s] = (np.array([sx * 0.16, 0.29, 0.0]), rot(0, 0, sx * 4))
        B["main_" + s] = J["main_" + s]
        B["pied_" + s] = J["pied_" + s]
    return J


# ------------------------------------------------------------------ formes
def head_prims(P):
    hh, hl, hw, mf = P["hh"], P["hl"], P["hw"], P["museau"]
    j = P["joues"]
    T = "tete"
    mz = -hl / 2 + mf * hl / 2 + 0.006
    pr = [
        Prim("ell", T, (0, 0.10 * hl, 0.10 * hh), r=(0.43 * hw, 0.38 * hl, 0.38 * hh), k=0.035, label="crane"),
        _bridge(P),
        # museau : bloc large, face avant presque plate (l'identité du capybara)
        Prim("rbox", T, (0, mz, -0.03 * hh), (-7, 0, 0), b=(0.30 * hw, mf * hl / 2 + 0.006, 0.27 * hh),
             r=0.62 * min(0.30 * hw, 0.27 * hh), taper=(2, 0, -0.07), k=0.04, label="museau"),
        Prim("ell", T, (0, -hl / 2 + 0.014, 0.12 * hh), r=(0.22 * hw, 0.024, 0.105 * hh), k=0.02, label="truffe"),
        # joues rondes (bajoues) et menton large
        Prim("ell", T, (0.29 * hw, 0.04 * hl, -0.20 * hh), r=(0.24 * hw * j, 0.31 * hl, 0.27 * hh * j), k=0.03,
             label="joue"),
        Prim("ell", T, (-0.29 * hw, 0.04 * hl, -0.20 * hh), r=(0.24 * hw * j, 0.31 * hl, 0.27 * hh * j), k=0.03,
             label="joue"),
        Prim("ell", T, (0, -0.21 * hl, -0.35 * hh), r=(0.25 * hw, 0.27 * hl, 0.12 * hh), k=0.03, label="menton"),
        # volume doux au-dessus de l'oeil (pas un sourcil humain : un coussin de fourrure)
        Prim("ell", T, (0.23 * hw, -0.18 * hl, 0.30 * hh), r=(0.10 * hw, 0.11 * hl, 0.05 * hh), k=0.035, label="crane"),
        Prim("ell", T, (-0.23 * hw, -0.18 * hl, 0.30 * hh), r=(0.10 * hw, 0.11 * hl, 0.05 * hh), k=0.035, label="crane"),
    ]
    return pr


def _bridge(P):
    """Chanfrein du crâne au nez : la longue ligne de dos de nez, signature du capybara."""
    hh, hl, hw = P["hh"], P["hl"], P["hw"]
    T1 = np.array([0.0, 0.0 * hl, 0.46 * hh])
    T2 = np.array([0.0, -0.45 * hl, 0.25 * hh])
    u = T2 - T1
    a = math.atan2(-u[2], -u[1])
    bz = 0.15 * hh
    nrm = np.array([0, -math.sin(a), math.cos(a)])
    c = (T1 + T2) / 2 - bz * nrm
    by = np.linalg.norm(u) / 2 + 0.02
    return Prim("rbox", "tete", tuple(c), (math.degrees(a), 0, 0), b=(0.27 * hw, by, bz), r=0.13 * hh,
                taper=(1, 0, 0.10), k=0.07, label="crane")


def _march(body, O, d, t0=-0.3, t1=0.3, n=600):
    """Premier point où la demi-droite O + t d entre dans le corps (de t0 vers t1)."""
    ts = np.linspace(t0, t1, n)
    pts = O[None, :] + ts[:, None] * d[None, :]
    v = body.eval(pts)
    i = int(np.argmax(v < 0))
    if v[i] >= 0:
        raise RuntimeError("rayon sans impact")
    a, b = ts[max(i - 1, 0)], ts[i]
    return O + 0.5 * (a + b) * d


def face_details(P, bones):
    """Yeux, paupières, narines, bouche, oreilles : posés sur la surface réelle de la tête (en repère tête)."""
    hh, hl, hw = P["hh"], P["hl"], P["hw"]
    Bh = {"tete": (np.zeros(3), np.eye(3)), "_flow_tete": (0, 1, 0)}
    head = Body(head_prims(P), Bh, ground=False)
    re = P["oeil"] * hw / 2.0
    out, eyes = [], []
    T = "tete"
    for sx in (1, -1):
        # oeil : direction de pose (vers l'extérieur) ; centre enfoncé de 0,38 r sous la surface
        yaw = math.radians(P["oeil_lacet"]) * sx
        gaze = np.array([math.sin(yaw), -math.cos(yaw), 0.05])
        gaze /= np.linalg.norm(gaze)
        O = np.array([sx * 0.235 * hw, -0.17 * hl, 0.185 * hh])
        s = _march(head, O + gaze * 0.25, -gaze, 0, 0.5)
        c = s - gaze * re * 0.36
        # repère de l'oeil : -Y = direction de pose
        yv = -gaze
        xv = np.cross(np.array([0, 0, 1.0]), yv)
        xv /= np.linalg.norm(xv)
        zv = np.cross(yv, xv)
        Re = np.stack([xv, yv, zv], 1)
        er = tuple(map(float, c))
        rx, ry, rz = _euler_from(Re)
        out.append(Prim("sph", T, er, op="sub", k=0.003, r=re + 0.0016, label="orbite"))
        # paupière supérieure et inférieure (coques autour de l'oeil, coupées par un plan)
        roll = P["paupiere_roulis"] * sx
        out.append(Prim("lid", T, er, (math.degrees(rx), math.degrees(ry), math.degrees(rz)), k=0.004,
                        r=re + 0.0055, h=P["yeux_ouvert"] * re, side=1, roll=roll, arc=P["arc_haut"], label="paupiere"))
        out.append(Prim("lid", T, er, (math.degrees(rx), math.degrees(ry), math.degrees(rz)), k=0.004,
                        r=re + 0.0042, h=P["yeux_bas"] * re, side=-1, roll=-roll * 0.5, arc=P["arc_bas"],
                        label="paupiere"))
        out.append(Prim("sph", T, er, op="sub", k=0.0015, r=re + 0.0012, label="orbite"))
        # repère de l'iris : le regard converge un peu plus vers l'avant que l'axe du globe
        yi = math.radians(P["regard_lacet"]) * sx
        gi = np.array([math.sin(yi), -math.cos(yi), -0.03])
        gi /= np.linalg.norm(gi)
        xi = np.cross(np.array([0, 0, 1.0]), -gi)
        xi /= np.linalg.norm(xi)
        Ri = np.stack([xi, -gi, np.cross(-gi, xi)], 1)
        eyes.append(dict(c=c, R=Re, Ri=Ri, r=re, side=sx))
        # narine (virgule inclinée), creusée dans la truffe
        nO = np.array([sx * 0.115 * hw, -0.3, 0.13 * hh])
        ns = _march(head, nO, np.array([0, 1.0, 0]), 0, 0.3)
        out.append(Prim("ell", T, tuple(ns + np.array([0, 0.007, -0.002])), (25, 0, sx * 32), op="sub", k=0.004,
                        r=(0.045 * hw, 0.013, 0.015 * hh), label="narine"))
        # oreille : posée sur le coin haut-arrière du crâne
        eO = np.array([0, 0.18 * hl, 0.08 * hh])
        ed = np.array([sx * 0.70, 0.30, 0.66])
        ed /= np.linalg.norm(ed)
        es = _march(head, eO + ed * 0.4, -ed, 0, 0.45)
        eh = P["oreille"] * hh
        ec = es + ed * eh * 0.28
        ang = (-14, sx * 24, sx * 32)
        out.append(Prim("ell", T, tuple(ec), ang, k=0.012, r=(eh * 0.47, eh * 0.2, eh * 0.56), label="oreille",
                        flow=(0, 0, 1)))
        Ro = rot(*ang)
        ic = ec + Ro @ np.array([0, -eh * 0.16, eh * 0.06])
        out.append(Prim("ell", T, tuple(ic), ang, op="sub", k=0.004, r=(eh * 0.32, eh * 0.1, eh * 0.4),
                        label="oreille_int"))
    # bouche : philtrum + sourire, sillons creusés à fleur de peau
    sm = P["sourire"]
    pts2d = [(0.0, 0.0), (0.0, -0.15), (0.07, -0.19), (0.15, -0.185 + 0.012 * sm), (0.215, -0.16 + 0.03 * sm)]
    pts3 = []
    for x, z in pts2d:
        s = _march(head, np.array([x * hw, -0.4, z * hh]), np.array([0, 1.0, 0]), 0, 0.4)
        pts3.append(s + np.array([0, 0.0009, 0]))
    segs = [(0, 1), (1, 2), (2, 3), (3, 4)]
    for sx in (1, -1):
        for a, b in segs:
            if a == 0 and sx == -1:
                continue
            pa, pb = pts3[a].copy(), pts3[b].copy()
            pa[0] *= sx
            pb[0] *= sx
            r0 = 0.0021 if a else 0.0016
            out.append(Prim("cap", T, op="sub", k=0.0018, a=tuple(pa), b=tuple(pb), ra=r0, rb=0.0021 if b < 4 else 0.0013,
                            label="bouche"))
    return out, eyes


def _euler_from(R):
    """Angles XYZ (radians) tels que rot(...) == R."""
    sy = -R[2, 0]
    ry = math.asin(max(-1, min(1, sy)))
    rx = math.atan2(R[2, 1], R[2, 2])
    rz = math.atan2(R[1, 0], R[0, 0])
    return rx, ry, rz


def body_prims(P, pose, J):
    q = pose != "bipede"
    vr = P["q_ventre_r"] if q else P["ventre_r"]
    pr_ = P["q_poitrine_r"] if q else P["poitrine_r"]
    pr = [
        Prim("ell", "bassin", (0, -0.01, 0), r=vr, k=0.0, label="torse"),
        Prim("ell", "bassin", (0, -0.05, -0.06), r=(vr[0] * 0.8, vr[1] * 0.85, vr[2] * 0.7), k=0.06, label="torse"),
        Prim("ell", "bassin", (0.105, 0.075, -0.10), r=(0.135, 0.14, 0.13), k=0.06, label="torse"),
        Prim("ell", "bassin", (-0.105, 0.075, -0.10), r=(0.135, 0.14, 0.13), k=0.06, label="torse"),
        Prim("ell", "poitrine", (0, 0, 0), r=pr_, k=0.07, label="poitrine"),
        Prim("cap", "poitrine", a=(-P["epaule_x"] + 0.02, 0.01, 0.0), b=(P["epaule_x"] - 0.02, 0.01, 0.0), ra=0.07, rb=0.07,
             k=0.06, label="torse", flow=(0, 0, -1)),
        Prim("ell", "poitrine", (0, 0.06, 0.09), r=(0.15, 0.11, 0.10), k=0.06, label="nuque"),
    ]
    br = P["bras_r"]
    jr = P["jambe_r"]
    for s, sx in (("L", 1), ("R", -1)):
        S, E, W = J["epaule_" + s], J["coude_" + s], J["poignet_" + s]
        pr.append(Prim("cap", "monde", a=tuple(S), b=tuple(E), ra=br[0], rb=br[1], k=0.03, label="bras"))
        pr.append(Prim("cap", "monde", a=tuple(E), b=tuple(W), ra=br[1], rb=br[2], k=0.02, label="bras"))
        Hp, K, A = J["hanche_" + s], J["genou_" + s], J["cheville_" + s]
        pr.append(Prim("cap", "monde", a=tuple(Hp), b=tuple(K), ra=jr[0], rb=jr[1], k=0.04, label="jambe"))
        pr.append(Prim("cap", "monde", a=tuple(K), b=tuple(A), ra=jr[1], rb=jr[2], k=0.025, label="jambe"))
        pr += hand_prims("main_" + s, P["main"], sx)
        pr += foot_prims("pied_" + s, P["pied"], sx)
    return pr


def hand_prims(bone, k, sx):
    """Patte avant : paume + 4 doigts courts palmés + ongles émoussés (doigts le long de -Z, paume vers +Y)."""
    pr = [Prim("ell", bone, (0, 0, -0.022 * k), r=(0.034 * k, 0.023 * k, 0.03 * k), k=0.02, label="main")]
    for xi in (-0.025, -0.0085, 0.0085, 0.025):
        x = xi * k
        a = (x, -0.002, -0.038 * k)
        b = (x * 1.22, -0.006, -0.064 * k)
        pr.append(Prim("cap", bone, a=a, b=b, ra=0.0115 * k, rb=0.0098 * k, k=0.009, label="doigt"))
        pr.append(Prim("ell", bone, (x * 1.26, -0.0085, -0.0715 * k), (-20, 0, 0), r=(0.0072 * k, 0.0048 * k, 0.0062 * k),
                       k=0.0025, label="ongle"))
    return pr


def foot_prims(bone, k, sx):
    """Patte arrière : plante + talon + 3 orteils palmés + ongles (orteils le long de -Y)."""
    pr = [Prim("ell", bone, (0, -0.028 * k, 0.03 * k), r=(0.05 * k, 0.085 * k, 0.034 * k), k=0.03, label="pied"),
          Prim("ell", bone, (0, 0.035 * k, 0.034 * k), r=(0.043 * k, 0.042 * k, 0.036 * k), k=0.03, label="pied")]
    for xi in (-0.024, 0.0, 0.024):
        x = xi * k
        a = (x, -0.08 * k, 0.022 * k)
        b = (x * 1.3, -0.122 * k, 0.017 * k)
        pr.append(Prim("cap", bone, a=a, b=b, ra=0.0165 * k, rb=0.0142 * k, k=0.011, label="doigt"))
        pr.append(Prim("ell", bone, (x * 1.34, -0.136 * k, 0.017 * k), (8, 0, 0), r=(0.0088 * k, 0.0075 * k, 0.0068 * k),
                       k=0.003, label="ongle"))
    return pr


def build(piste, pose):
    """-> (Body, eyes (repère monde), J, bones)."""
    P = PISTES[piste]
    B = bones_for(P, pose)
    J = limbs_for(P, pose, B)
    fd, eyes = face_details(P, B)
    bp = body_prims(P, pose, J)
    prims = bp[:7] + head_prims(P) + fd + bp[7:]
    # yeux et paupières sont dans le repère tête : on les passe au monde
    O, R = B["tete"]
    weyes = [dict(c=O + R @ e["c"], R=R @ e["R"], Ri=R @ e["Ri"], r=e["r"], side=e["side"]) for e in eyes]
    body = Body(prims, B)
    return body, weyes, J, B
