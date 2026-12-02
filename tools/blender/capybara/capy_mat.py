"""Matériaux : peau (attributs de couleur par zone), fourrure (Principled Hair), yeux (iris procédural + vernis)."""
import math

import bpy
import numpy as np

import capy_fur as fur
import capy_sdf as sd

F = np.float32


def _nodes(mat):
    nt = mat.node_tree
    nt.nodes.clear()
    return nt, nt.nodes, nt.links


def fur_material(name, P):
    m = bpy.data.materials.new(name)
    nt, N, Lk = _nodes(m)
    out = N.new("ShaderNodeOutputMaterial")
    h = N.new("ShaderNodeBsdfHairPrincipled")
    h.model = "CHIANG"
    h.parametrization = "COLOR"
    at = N.new("ShaderNodeAttribute")
    at.attribute_type = "GEOMETRY"
    at.attribute_name = "fur_col"
    gain = N.new("ShaderNodeMix")
    gain.data_type = "RGBA"
    gain.blend_type = "MULTIPLY"
    gain.inputs["Factor"].default_value = 1.0
    gain.inputs[7].default_value = (1, 1, 1, 1)
    gain.name = "gain"
    Lk.new(at.outputs["Color"], gain.inputs[6])
    Lk.new(gain.outputs[2], h.inputs["Color"])
    h.inputs["Roughness"].default_value = P["rugosite"] * 0.75
    h.inputs["Radial Roughness"].default_value = 0.4
    h.inputs["Coat"].default_value = 0.15
    h.inputs["Random Roughness"].default_value = 0.15
    Lk.new(h.outputs[0], out.inputs["Surface"])
    return m


def skin_material(name):
    m = bpy.data.materials.new(name)
    nt, N, Lk = _nodes(m)
    out = N.new("ShaderNodeOutputMaterial")
    b = N.new("ShaderNodeBsdfPrincipled")
    ac = N.new("ShaderNodeAttribute")
    ac.attribute_type, ac.attribute_name = "GEOMETRY", "peau_col"
    ar = N.new("ShaderNodeAttribute")
    ar.attribute_type, ar.attribute_name = "GEOMETRY", "peau_rug"
    asss = N.new("ShaderNodeAttribute")
    asss.attribute_type, asss.attribute_name = "GEOMETRY", "peau_sss"
    Lk.new(ac.outputs["Color"], b.inputs["Base Color"])
    Lk.new(ar.outputs["Fac"], b.inputs["Roughness"])
    Lk.new(asss.outputs["Fac"], b.inputs["Subsurface Weight"])
    b.inputs["Subsurface Radius"].default_value = (0.9, 0.35, 0.2)
    b.inputs["Subsurface Scale"].default_value = 0.004
    Lk.new(b.outputs[0], out.inputs["Surface"])
    return m


def skin_attributes(ob, body, P, pose, eyes):
    """Couleur de peau par sommet : même teinte que la fourrure, plus sombre de 0,15 ; truffe et coussinets brun-gris."""
    me = ob.data
    n = len(me.vertices)
    X = np.empty(n * 3, F)
    me.vertices.foreach_get("co", X)
    X = X.reshape(-1, 3)
    z = fur.zones(body, P, pose, eyes, X)
    W = z["W"]
    g = lambda k: W.get(k, 0)  # noqa: E731
    Ld, Cd, hd = P["c_dos"]
    Lc, Cc, hc = P["c_clair"]
    clair = np.clip(z["ventre"] + z["gorge"] + g("museau") * 0.8, 0, 1) * P["contre_ombre"]
    L = (Ld - 0.15) + (Lc - Ld) * clair * 0.8
    C = Cd * 0.8 + 0 * clair
    h = np.full(n, hd, F)
    # truffe, coussinets (paumes, plantes, doigts), ongles, tour de l'oeil, intérieur des oreilles, bouche
    pad = np.clip(z["truffe_doux"] * 0.7 + z["paume"] + g("doigt") * 0.6 + sd.smoothstep(0.012, 0.004, z["narine"]), 0, 1)
    nose_c = (0.33, 0.035, 42.0)
    L = L + (nose_c[0] - L) * pad
    C = C + (nose_c[1] - C) * pad
    h = h + (nose_c[2] - h) * pad
    rim = sd.smoothstep(0.006, 0.0015, z["oeil_d"])
    L = L + (0.20 - L) * rim
    C = C + (0.02 - C) * rim
    mo = np.maximum(sd.smoothstep(0.004, 0.0, z["bouche"]), sd.smoothstep(0.004, 0.0, z["narine"]))
    L = L + (0.24 - L) * mo
    C = C + (0.025 - C) * mo
    h = h + (30 - h) * mo
    ear = sd.smoothstep(0.004, -0.002, z["oreille_int"])
    L = L + (0.50 - L) * ear
    C = C + (0.06 - C) * ear
    h = h + (32 - h) * ear
    nail = g("ongle")
    L = L + (0.26 - L) * nail
    C = C + (0.02 - C) * nail
    col = fur.oklab_to_linear(L, C, h)
    rug = (0.62 - 0.12 * g("truffe") - 0.3 * nail - 0.25 * rim).astype(F)
    sss = (0.04 + 0.35 * ear + 0.15 * g("oreille")).astype(F)
    a = me.color_attributes.new("peau_col", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", np.concatenate([col, np.ones((n, 1), F)], 1).ravel())
    r = me.attributes.new("peau_rug", "FLOAT", "POINT")
    r.data.foreach_set("value", rug)
    s = me.attributes.new("peau_sss", "FLOAT", "POINT")
    s.data.foreach_set("value", sss)


def eye_material(name, P):
    """Oeil : sclère chaude, iris brun à anneau limbal sombre et stries, grande pupille, vernis net (reflet)."""
    m = bpy.data.materials.new(name)
    nt, N, Lk = _nodes(m)
    out = N.new("ShaderNodeOutputMaterial")
    b = N.new("ShaderNodeBsdfPrincipled")
    tc = N.new("ShaderNodeTexCoord")
    nrm = N.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    Lk.new(tc.outputs["Object"], nrm.inputs[0])
    sep = N.new("ShaderNodeSeparateXYZ")
    Lk.new(nrm.outputs["Vector"], sep.inputs[0])
    neg = N.new("ShaderNodeMath")
    neg.operation = "MULTIPLY"
    neg.inputs[1].default_value = -1.0
    Lk.new(sep.outputs["Y"], neg.inputs[0])
    acos = N.new("ShaderNodeMath")
    acos.operation = "ARCCOSINE"
    acos.use_clamp = True
    Lk.new(neg.outputs[0], acos.inputs[0])
    ratio = N.new("ShaderNodeMath")
    ratio.operation = "DIVIDE"
    ratio.inputs[1].default_value = math.radians(P["iris_deg"])
    Lk.new(acos.outputs[0], ratio.inputs[0])
    # stries radiales : bruit sur l'angle autour de l'axe
    at2 = N.new("ShaderNodeMath")
    at2.operation = "ARCTAN2"
    Lk.new(sep.outputs["X"], at2.inputs[0])
    Lk.new(sep.outputs["Z"], at2.inputs[1])
    comb = N.new("ShaderNodeCombineXYZ")
    Lk.new(at2.outputs[0], comb.inputs["X"])
    Lk.new(ratio.outputs[0], comb.inputs["Y"])
    noi = N.new("ShaderNodeTexNoise")
    noi.inputs["Scale"].default_value = 9.0
    noi.inputs["Detail"].default_value = 4.0
    scl = N.new("ShaderNodeVectorMath")
    scl.operation = "MULTIPLY"
    scl.inputs[1].default_value = (3.0, 0.6, 1.0)
    Lk.new(comb.outputs[0], scl.inputs[0])
    Lk.new(scl.outputs[0], noi.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    Lk.new(ratio.outputs[0], ramp.inputs["Fac"])
    cr = ramp.color_ramp
    cr.interpolation = "EASE"
    pu = P["pupille"]
    stops = [(0.0, (0.004, 0.003, 0.003)), (pu - 0.03, (0.006, 0.004, 0.003)), (pu + 0.03, (0.16, 0.075, 0.025)),
             (0.62, (0.11, 0.05, 0.016)), (0.86, (0.05, 0.022, 0.009)), (0.97, (0.012, 0.007, 0.005))]
    if P["sclere"]:
        stops += [(1.03, (0.62, 0.55, 0.47)), (1.6, (0.72, 0.64, 0.55))]
    else:
        stops += [(1.06, (0.03, 0.017, 0.01)), (1.6, (0.06, 0.035, 0.02))]
    els = cr.elements
    els[0].position, els[0].color = 0.0, (*stops[0][1], 1)
    els[1].position, els[1].color = min(1.0, stops[-1][0]), (*stops[-1][1], 1)
    for pos, c in stops[1:-1]:
        e = els.new(min(pos / 1.6, 1.0))
        e.color = (*c, 1)
    # positions relatives à 1,6 (la rampe couvre ratio 0..1,6)
    ratio2 = N.new("ShaderNodeMath")
    ratio2.operation = "DIVIDE"
    ratio2.inputs[1].default_value = 1.6
    Lk.new(ratio.outputs[0], ratio2.inputs[0])
    Lk.new(ratio2.outputs[0], ramp.inputs["Fac"])
    els[0].position = 0.0
    els[-1].position = 1.0
    # stries : multiplient l'iris (pas la pupille ni la sclère)
    mix = N.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.3
    mr.inputs["From Max"].default_value = 0.7
    mr.inputs["To Min"].default_value = 0.6
    mr.inputs["To Max"].default_value = 1.5
    Lk.new(noi.outputs["Fac"], mr.inputs["Value"])
    cm = N.new("ShaderNodeCombineColor")
    for i in range(3):
        Lk.new(mr.outputs[0], cm.inputs[i])
    irismask = N.new("ShaderNodeMapRange")
    irismask.inputs["From Min"].default_value = pu
    irismask.inputs["From Max"].default_value = pu + 0.06
    Lk.new(ratio.outputs[0], irismask.inputs["Value"])
    irisout = N.new("ShaderNodeMapRange")
    irisout.inputs["From Min"].default_value = 1.0
    irisout.inputs["From Max"].default_value = 0.94
    Lk.new(ratio.outputs[0], irisout.inputs["Value"])
    mm = N.new("ShaderNodeMath")
    mm.operation = "MULTIPLY"
    Lk.new(irismask.outputs[0], mm.inputs[0])
    Lk.new(irisout.outputs[0], mm.inputs[1])
    Lk.new(mm.outputs[0], mix.inputs["Factor"])
    Lk.new(ramp.outputs["Color"], mix.inputs[6])
    Lk.new(cm.outputs[0], mix.inputs[7])
    Lk.new(mix.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat Roughness"].default_value = 0.02
    b.inputs["Coat IOR"].default_value = 1.376
    b.inputs["Specular IOR Level"].default_value = 0.3
    Lk.new(b.outputs[0], out.inputs["Surface"])
    return m
