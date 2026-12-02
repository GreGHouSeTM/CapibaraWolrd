# U2 P0 : l'eau de Capyville par le plugin Water (corps d'eau sur splines, comme 12_eau_v3.py d'U1).
# Les lits et bassins sont creusés par le calque Capyville_Relief (22_relief_capyville.py) : les corps d'eau ne déforment pas le Landscape
# (affects_landscape = False). Hors de l'emprise du village (r > 318 m), le torrent est posé sur le sol (+ 0,25 m), sans creusement.
# Corps : Eau_U2_Torrent (Source du Yuzawa → étang), Eau_U2_Etang (12,5), Eau_U2_Rotenburo (17,4), Eau_U2_Yubatake, Eau_U2_Ashiyu,
# Eau_U2_SourceMere. Idempotent (retrouvés par leur étiquette, splines réécrites).
import json, math
D = json.load(open('C:/Users/greg7/Documents/CLAUDE/CapibaraWolrd/unreal/donnees/capyville_blockout.json', encoding='utf-8'))
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
res = {'erreurs': []}
def trouve(label):
    for a in EAS.get_all_level_actors():
        if a.get_actor_label() == label:
            return a
    return None
def acteur(cls, label, x, z, h):
    loc = unreal.Vector(x * 100, z * 100, h * 100)
    a = trouve(label)
    if a is None:
        a = EAS.spawn_actor_from_class(cls, loc, unreal.Rotator(0, 0, 0))
        a.set_actor_label(label)
    a.modify()
    a.set_actor_location(loc, False, False)
    a.set_folder_path('Capyville/Eau')
    a.set_editor_property('is_spatially_loaded', False)
    return a
def essai(obj, prop, val):
    try:
        obj.set_editor_property(prop, val); return True
    except Exception as e:
        res['erreurs'].append(prop + ' : ' + str(e)[:90]); return False
def spline(body, pts, ferme, lineaire=False):
    body.modify(); sp = body.get_water_spline(); sp.modify()
    sp.clear_spline_points(False)
    for p in pts:
        sp.add_spline_point(unreal.Vector(p[0] * 100, p[1] * 100, p[2] * 100), unreal.SplineCoordinateSpace.WORLD, False)
    if lineaire:
        for k in range(len(pts)):
            sp.set_spline_point_type(k, unreal.SplinePointType.LINEAR, False)
    sp.set_closed_loop(ferme, False)
    sp.update_spline()
    return sp
# ---- torrent : un point tous les 8 m, largeur (+1,2 m sous les murs et berges) et profondeur par point
T = D['torrent'][::2]
if D['torrent'][-1] is not T[-1]:
    T.append(D['torrent'][-1])
riv = acteur(unreal.WaterBodyRiver, 'Eau_U2_Torrent', T[0]['x'], T[0]['z'], T[0]['niveau'])
c = riv.get_water_body_component()
essai(c, 'affects_landscape', False)
spline(riv, [(q['x'], q['z'], q['niveau']) for q in T], False)
for k, q in enumerate(T):
    c.set_river_width_at_spline_input_key(float(k), (q['largeur'] + 1.2) * 100)
    c.set_river_depth_at_spline_input_key(float(k), max(q['profondeur'], 0.3) * 100)
essai(c, 'affects_landscape', False)
res['torrent_points'] = len(T)
# ---- lacs
def lac(label, pts, niveau, lineaire=False):
    cx = sum(p[0] for p in pts) / len(pts); cz = sum(p[1] for p in pts) / len(pts)
    b = acteur(unreal.WaterBodyLake, label, cx, cz, niveau)
    cl = b.get_water_body_component()
    essai(cl, 'affects_landscape', False)
    spline(b, [(p[0], p[1], niveau) for p in pts], True, lineaire)
    essai(cl, 'affects_landscape', False)
    return b
E = D['relief']['etang']
lac('Eau_U2_Etang', [(E['x'] + E['rx'] * 0.985 * math.cos(a), E['z'] + E['rz'] * 0.985 * math.sin(a)) for a in [k * math.pi / 14 for k in range(28)]], E['eau'])
R = D['relief']['rotenburo']
lac('Eau_U2_Rotenburo', [(R['x'] + 8.7 * math.cos(a), R['z'] + 8.7 * math.sin(a)) for a in [k * math.pi / 8 for k in range(16)]], R['eau'])
Y = D['relief']['yubatake']
lac('Eau_U2_Yubatake', [(Y['x0'] + 0.4, Y['z0'] + 0.4), (Y['x1'] - 0.4, Y['z0'] + 0.4), (Y['x1'] - 0.4, Y['z1'] - 0.4), (Y['x0'] + 0.4, Y['z1'] - 0.4)], Y['sol'] + 0.35, True)
S = D['relief']['source_mere']
lac('Eau_U2_SourceMere', [(S['x'] + 1.5 * math.cos(a), S['z'] + 1.5 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]], S['eau'])
A = [o for o in D['ouvrages'] if o['id'] == 'ashiyu'][0]
th = math.radians(A['lacet']); hw, hd = A['w'] / 2 - 0.35, A['d'] / 2 - 0.35
lac('Eau_U2_Ashiyu', [(A['x'] + math.cos(th) * a * hw - math.sin(th) * b * hd, A['z'] + math.sin(th) * a * hw + math.cos(th) * b * hd) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], A['sol'] + 0.25, True)
# reconstruction des maillages d'eau (voir 12_eau_v3.py : seule une propriété « de forme » la déclenche à coup sûr)
for a in EAS.get_all_level_actors():
    if isinstance(a, unreal.WaterBody) and a.get_actor_label().startswith('Eau_U2_'):
        cc = a.get_water_body_component()
        v = cc.get_editor_property('max_wave_height_offset')
        cc.set_editor_property('max_wave_height_offset', 1.0 if abs(v - 1.0) > 0.01 else 2.0)
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
res
