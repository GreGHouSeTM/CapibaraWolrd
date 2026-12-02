"""Studio de présentation : Cycles GPU, trois points, cyclorama neutre chaud, caméras, sortie WebP."""
import math
import os

import bpy
import numpy as np
from mathutils import Vector


def kelvin_rgb(k):
    """Couleur approchée d'un corps noir (linéaire), normalisée."""
    t = k / 100.0
    r = 255 if t <= 66 else 329.698727446 * ((t - 60) ** -0.1332047592)
    g = 99.4708025861 * math.log(t) - 161.1195681661 if t <= 66 else 288.1221695283 * ((t - 60) ** -0.0755148492)
    b = 255 if t >= 66 else (0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307)
    c = [max(0, min(255, v)) / 255.0 for v in (r, g, b)]
    c = [v ** 2.2 for v in c]
    m = max(c)
    return tuple(v / m for v in c)


def setup_render(res=(1920, 1080), samples=256, threshold=0.01, scale=100):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for dev in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = dev
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == dev]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == dev
                break
        except TypeError:
            continue
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = threshold
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = "OPTIX"
    except TypeError:
        pass
    sc.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    sc.cycles.max_bounces = 12
    sc.cycles.diffuse_bounces = 4
    sc.cycles.glossy_bounces = 4
    sc.cycles.transmission_bounces = 8
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.sample_clamp_indirect = 8.0
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = scale
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Base Contrast"
    except TypeError:
        pass
    sc.view_settings.exposure = 0.0
    sc.render.use_persistent_data = True
    return dict(device=prefs.compute_device_type, gpus=[d.name for d in prefs.devices if d.use])


def _mat_backdrop():
    m = bpy.data.materials.get("M_Fond") or bpy.data.materials.new("M_Fond")
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (0.56, 0.50, 0.43, 1)  # gris chaud (sRGB ~ 196/188/176)
    b.inputs["Roughness"].default_value = 0.85
    return m


def cyclorama(coll, width=8.0, depth=6.0, height=4.0, radius=1.2, y0=1.2):
    """Sol + fond courbe (sans arête visible), centré sur x=0, le fond derrière y = y0."""
    import bmesh
    me = bpy.data.meshes.new("Cyclo")
    bm = bmesh.new()
    prof = [(-depth, 0.0)]
    for i in range(17):
        a = i / 16 * math.pi / 2
        prof.append((y0 - radius + radius * math.sin(a), radius - radius * math.cos(a)))
    prof.append((y0, height))
    nx = 2
    rows = []
    for (y, z) in prof:
        rows.append([bm.verts.new((x, y, z)) for x in np.linspace(-width / 2, width / 2, nx)])
    for r0, r1 in zip(rows[:-1], rows[1:]):
        for i in range(nx - 1):
            bm.faces.new((r0[i], r0[i + 1], r1[i + 1], r1[i]))
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    ob = bpy.data.objects.new("Cyclo", me)
    coll.objects.link(ob)
    ob.data.materials.append(_mat_backdrop())
    return ob


def area(name, coll, loc, target, power, size, kelvin, shape="DISK", size_y=None, spec=True):
    li = bpy.data.lights.new(name, "AREA")
    li.energy = power
    li.shape = shape
    li.size = size
    if size_y:
        li.size_y = size_y
    li.color = kelvin_rgb(kelvin)
    ob = bpy.data.objects.new(name, li)
    coll.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    if not spec:
        ob.visible_glossy = False
    return ob


def look_at(ob, target):
    d = Vector(target) - Vector(ob.location)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


POWER = 1.45


def studio(coll, center=(0, 0, 0.5), scale=1.0, key_az=-40.0):
    """Trois points pour la fourrure : clé douce chaude, débouchage froid à 1/3, contre-jour fort (liseré velours)."""
    c = Vector(center)

    def pos(az, el, dist):
        a, e = math.radians(az), math.radians(el)
        return c + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist * scale

    L = {}
    k = POWER * scale ** 2
    L["cle"] = area("Cle", coll, pos(key_az, 34, 3.2), c, 120 * k, 1.6 * scale, 4900)
    L["debouchage"] = area("Debouchage", coll, pos(-key_az * 1.4, 10, 3.4), c, 34 * k, 2.4 * scale, 6500)
    L["contre"] = area("Contre", coll, pos(150 if key_az < 0 else -150, 40, 2.6),
                       c + Vector((0, 0, 0.2 * scale)), 190 * k, 1.0 * scale, 5300)
    L["contre2"] = area("Contre2", coll, pos(-155 if key_az < 0 else 155, 28, 2.8),
                        c + Vector((0, 0, 0.1 * scale)), 90 * k, 1.0 * scale, 5800)
    w = bpy.data.worlds.get("Studio") or bpy.data.worlds.new("Studio")
    bpy.context.scene.world = w
    bg = next((n for n in w.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg is None:
        bg = w.node_tree.nodes.new("ShaderNodeBackground")
        out = next(n for n in w.node_tree.nodes if n.type == "OUTPUT_WORLD")
        w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    bg.inputs["Color"].default_value = (0.62, 0.56, 0.50, 1)
    bg.inputs["Strength"].default_value = 0.12
    return L


def camera(coll, name, loc, target, lens=85.0, sensor=36.0):
    cam = bpy.data.cameras.new(name)
    cam.lens = lens
    cam.sensor_width = sensor
    cam.clip_start = 0.05
    cam.clip_end = 200
    ob = bpy.data.objects.new(name, cam)
    coll.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    return ob


def orbit_cam(coll, name, target, az, el, dist, lens=85.0):
    t = Vector(target)
    a, e = math.radians(az), math.radians(el)
    loc = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    return camera(coll, name, loc, t, lens)


def fit_dist(height, lens=85.0, sensor=36.0, aspect=16 / 9, fill=0.78):
    """Distance pour qu'un sujet de hauteur `height` occupe `fill` de la hauteur d'image."""
    vfov = 2 * math.atan(sensor / aspect / 2 / lens)
    return height / fill / 2 / math.tan(vfov / 2)


def render(path, cam, fmt="WEBP", quality=92):
    sc = bpy.context.scene
    sc.camera = cam
    os.makedirs(os.path.dirname(path), exist_ok=True)
    s = sc.render.image_settings
    s.file_format = fmt
    if fmt == "WEBP":
        s.quality = quality
        s.color_mode = "RGB"
    elif fmt == "PNG":
        s.color_mode = "RGB"
        s.color_depth = "8"
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


def rig(coll, center=(0, 0, 0.5), scale=1.0, cyclo=True):
    """Platine : fond + lumières enfants d'un pivot ; tourner le pivot = tourner le studio avec la caméra."""
    piv = bpy.data.objects.new("Pivot", None)
    coll.objects.link(piv)
    objs = []
    if cyclo:
        objs.append(cyclorama(coll, y0=1.6 * scale, radius=1.2 * scale, height=4.0 * scale, width=10.0 * scale))
    L = studio(coll, center, scale)
    objs += list(L.values())
    for o in objs:
        o.parent = piv
    return piv, L


def shoot(piv, coll, name, target, az, el, dist, lens=85.0):
    """Caméra face au studio (azimut 0 local), le pivot tourne de az : lumière identique d'une vue à l'autre."""
    piv.rotation_euler = (0, 0, math.radians(az))
    t = Vector(target)
    e = math.radians(el)
    loc = t + Vector((0, -math.cos(e), math.sin(e))) * dist
    cam = camera(coll, name, loc, t, lens)
    bpy.context.view_layer.update()
    # la caméra tourne avec le pivot autour de l'axe Z passant par l'origine
    from mathutils import Matrix
    tz = Vector((t.x, t.y, 0))
    M = Matrix.Translation(tz) @ Matrix.Rotation(math.radians(az), 4, "Z") @ Matrix.Translation(-tz)
    cam.matrix_world = M @ cam.matrix_world
    return cam
