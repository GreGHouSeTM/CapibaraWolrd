# Terrain v3, étape 2 : l'eau par le plugin Water d'Epic (rivières sur splines, lacs, mer de l'Océan, zone d'eau).
# Les lits sont déjà creusés par le générateur (terrain_v3.mjs) le long de ces mêmes splines, au même niveau d'eau :
# les corps d'eau ne déforment donc PAS le Landscape (affects_landscape = False), ce qui garde le relief figé et reproductible.
# Idempotent : les acteurs d'eau sont retrouvés par leur étiquette et leurs splines réécrites.
import json
R = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief/'
EAU = json.load(open(R + 'eau_v3.json', encoding='utf-8'))
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
res = {'erreurs': []}
def trouve(label):
    for a in EAS.get_all_level_actors():
        if a.get_actor_label() == label:
            return a
    return None
def essai(obj, prop, val):
    try:
        obj.set_editor_property(prop, val)
        return True
    except Exception as e:
        res['erreurs'].append(prop + ' : ' + str(e)[:90])
        return False
# ---- anciens plans d'eau de la v1 (maillage statique et plan de mer) : retirés
for vieux in ('Eau_Lacs_Rivieres', 'Mer'):
    a = trouve(vieux)
    if a:
        EAS.destroy_actor(a)
def acteur(cls, label, loc):
    a = trouve(label)
    if a is None:
        a = EAS.spawn_actor_from_class(cls, loc, unreal.Rotator(0, 0, 0))
        a.set_actor_label(label)
    a.modify()  # sans modify(), un acteur existant modifié par script n'est pas sauvegardé (paquet d'acteur externe non marqué)
    a.set_actor_location(loc, False, False)
    a.set_folder_path('Monde/Eau')
    try:
        a.set_editor_property('is_spatially_loaded', False)
    except Exception:
        pass
    return a
# ---- zone d'eau : couvre toute l'île (8,8 km), texture d'information fine (4 m par texel) pour les rivières étroites.
# Essai du 2026-11-30 (finalisation) : zone resserrée sur la zone ouverte + 500 m → coût de l'eau 2,79 → 2,72 ms seulement, mais
# rivières, lacs et eau turquoise des côtes disparus hors de la zone (Vue_Ile) : écarté, la zone complète est gardée.
zone = acteur(unreal.WaterZone, 'Zone_Eau', unreal.Vector(0, 0, 0))
essai(zone, 'zone_extent', unreal.Vector2D(880000, 880000))
essai(zone, 'render_target_resolution', unreal.IntPoint(2048, 2048))
def corps(body, niveau_cm):
    c = body.get_water_body_component()
    essai(c, 'affects_landscape', False)
    return c
def spline_pts(body, pts, ferme):
    body.modify(); sp = body.get_water_spline(); sp.modify()
    sp.clear_spline_points(False)
    for p in pts:
        sp.add_spline_point(unreal.Vector(p[0], p[1], p[2]), unreal.SplineCoordinateSpace.WORLD, False)
    sp.set_closed_loop(ferme, False)
    sp.update_spline()
    return sp
# ---- mer : spline fermée le long du rivage de l'île principale, niveau 0
ocean = acteur(unreal.WaterBodyOcean, 'Mer_Ocean', unreal.Vector(0, 0, 0))
oc = corps(ocean, 0)
spline_pts(ocean, [(q['x'] * 100, q['z'] * 100, 0) for q in EAU['mer']['cote']], True)
essai(oc, 'ocean_extents', unreal.Vector2D(1200000, 1200000))
essai(oc, 'collision_extents', unreal.Vector(1200000, 1200000, 6000))
essai(oc, 'affects_landscape', False)
# ---- rivières : un point tous les ~40 m, largeur et profondeur par point
for r in EAU['rivieres']:
    p0 = r['points'][0]
    body = acteur(unreal.WaterBodyRiver, 'Riviere_' + r['id'], unreal.Vector(p0['x'] * 100, p0['z'] * 100, p0['niveau'] * 100))
    c = corps(body, p0['niveau'] * 100)
    spline_pts(body, [(q['x'] * 100, q['z'] * 100, q['niveau'] * 100) for q in r['points']], False)
    for k, q in enumerate(r['points']):
        c.set_river_width_at_spline_input_key(float(k), q['largeur'] * 100 + 600)  # +6 m : la surface dépasse le trait de rive, cachée sous la berge
        c.set_river_depth_at_spline_input_key(float(k), q['profondeur'] * 100)
    essai(c, 'affects_landscape', False)  # set_editor_property déclenche PostEditChange : le corps d'eau reconstruit son maillage
    res['riviere_' + r['id']] = body.get_water_spline().get_number_of_spline_points()
# ---- lacs (oasis, source de l'Hudson) : spline fermée au niveau du lac
for l in EAU['lacs']:
    pts = l['points']
    cx = sum(q['x'] for q in pts) / len(pts); cz = sum(q['z'] for q in pts) / len(pts)
    body = acteur(unreal.WaterBodyLake, 'Lac_' + l['id'], unreal.Vector(cx * 100, cz * 100, l['niveau'] * 100))
    cl = corps(body, l['niveau'] * 100)
    spline_pts(body, [(q['x'] * 100, q['z'] * 100, l['niveau'] * 100) for q in pts], True)
    essai(cl, 'affects_landscape', False)
    res['lac_' + l['id']] = len(pts)
# reconstruction des données de rendu de chaque corps d'eau (maillages d'information de la zone d'eau) : seule une modification
# de propriété « de forme » la déclenche à coup sûr (OnPostEditChangeProperty → bShapeOrPositionChanged) ; valeur distincte pour
# que le paquet soit bien marqué modifié et sauvegardé avec les nouveaux maillages.
for a in EAS.get_all_level_actors():
    if isinstance(a, unreal.WaterBody):
        cc = a.get_water_body_component()
        v = cc.get_editor_property('max_wave_height_offset')
        cc.set_editor_property('max_wave_height_offset', 1.0 if abs(v - 1.0) > 0.01 else 2.0)
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
res
