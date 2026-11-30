# Terrain v3, étape 3 : décor de preuve, pyramides provisoires, fermeture de la zone, sentier, caméras des preuves.
# - Rochers et fougère CC0 (Poly Haven, sources de la preuve forêt, lues seulement) : frame-test, rochers dans la crique et le torrent
#   (écume de contact). Registre : docs/u1/LICENCES.md.
# - Pyramides : volumes PROVISOIRES à l'échelle définitive (pyramide.glb unitaire, mise à l'échelle base × base × hauteur).
# - Fermeture : murs invisibles (cube caché en jeu, collision bloquante) le long du bord de la zone ouverte (zone_murs.json, zone_v3.mjs).
# - Sentier : BP_Sentier (composant spline) posé sur le tracé du sentier de l'Aurore (sentier_aurore.json), tag « Sentier ».
# - Caméras (étiquette = tag) : Vue_Ile, Sol_1..6, Sous_Eau, Mi_Eau, FrameTest, Sommet, Vue_<destination>.
# Idempotent (acteurs retrouvés par étiquette ; Blueprints réutilisés, jamais recréés sous le même nom).
import json, math, sys, importlib, os
sys.path.append('C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Content/Python')
import capy_mat
importlib.reload(capy_mat)
R = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief/'
PREUVE = 'C:/Users/greg7/Documents/CLAUDE/CapyForet-UE/Sources/modeles/'
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
EAL = unreal.EditorAssetLibrary
AT = unreal.AssetToolsHelpers.get_asset_tools()
world = unreal.EditorLevelLibrary.get_editor_world()
res = {'erreurs': []}
def trouve(label):
    for a in EAS.get_all_level_actors():
        if a.get_actor_label() == label:
            return a
    return None
IGN = [a for a in EAS.get_all_level_actors() if isinstance(a, (unreal.WaterBody, unreal.WaterZone)) or a.get_actor_label().startswith(('Mur_Zone_', 'Pyramide_', 'FT_', 'Crique_', 'Torrent_'))]
def sol(x, z):
    h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(x * 100, z * 100, 150000), unreal.Vector(x * 100, z * 100, -10000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, IGN, unreal.DrawDebugTrace.NONE, True).to_tuple()
    return h[4].z / 100 if h[0] else 0.0
def acteur(cls, label, loc, rot=unreal.Rotator(0, 0, 0), dossier='Monde', global_=True):
    a = trouve(label)
    if a is None:
        a = EAS.spawn_actor_from_class(cls, loc, rot)
        a.set_actor_label(label)
    a.modify()  # sans modify(), un acteur existant modifié par script n'est pas sauvegardé (paquet d'acteur externe non marqué)
    a.set_actor_location(loc, False, False)
    a.set_actor_rotation(rot, False)
    a.set_folder_path(dossier)
    if global_:
        try:
            a.set_editor_property('is_spatially_loaded', False)
        except Exception:
            pass
    return a
def importer(fichier, dest):
    t = unreal.AssetImportTask(); t.filename = fichier; t.destination_path = dest; t.automated = True; t.replace_existing = True; t.save = True
    AT.import_asset_tasks([t])
    return [str(p) for p in t.imported_object_paths]
def maillage(dossier):
    for p in EAL.list_assets(dossier, recursive=True):
        o = unreal.load_asset(p)
        if isinstance(o, unreal.StaticMesh):
            return o
    return None
# ---------------------------------------------------------------- modèles CC0 (un import par modèle, textures ramenées à 2K)
MODELES = {'boulder_01': 'boulder_01_4k.gltf', 'rock_07': None, 'rock_09': None, 'fern_02': 'fern_02_2k.gltf'}
SM = {}
for nom, f in MODELES.items():
    d = '/Game/Monde/Decor/' + nom
    if not EAL.does_directory_exist(d) or maillage(d) is None:
        if f is None:
            f = [g for g in os.listdir(PREUVE + nom) if g.endswith('.gltf')][0]
        importer(PREUVE + nom + '/' + f, d)
        for p in EAL.list_assets(d, recursive=True):
            o = unreal.load_asset(p)
            if isinstance(o, unreal.Texture2D):
                o.set_editor_property('max_texture_size', 2048)
                EAL.save_loaded_asset(o)
    SM[nom] = maillage(d)
res['modeles'] = {k: (v.get_name() if v else None) for k, v in SM.items()}
def poser(nom, label, x, z, ech=1.0, lacet=0.0, enfonce=0.25, dossier='Monde/Decor'):
    a = acteur(unreal.StaticMeshActor, label, unreal.Vector(x * 100, z * 100, (sol(x, z) - enfonce) * 100), unreal.Rotator(0, 0, lacet), dossier, False)
    a.static_mesh_component.set_static_mesh(SM[nom])
    a.set_actor_scale3d(unreal.Vector(ech, ech, ech))
    return a
# frame-test (Capyville ouest, regard vers le Pic de l'Aurore à ~2,2 km) : un gros rocher, deux petits, une touffe de fougères
FT = (-150.0, 450.0)
poser('boulder_01', 'FT_Rocher', FT[0], FT[1], 1.6, 35)
poser('rock_07', 'FT_Caillou_1', FT[0] + 2.2, FT[1] - 1.5, 1.0, 120)
poser('rock_09', 'FT_Caillou_2', FT[0] - 1.8, FT[1] + 1.9, 0.9, 260)
for k, (dx, dz, e) in enumerate([(1.4, 1.2, 1.1), (2.6, 0.4, 0.9), (0.6, 2.4, 1.0), (-1.0, -1.6, 0.8)]):
    poser('fern_02', 'FT_Fougere_%d' % k, FT[0] + dx, FT[1] + dz, e, k * 77, 0.05)
# rochers dans l'eau : crique du Loup (écume de contact) et torrent
for k, (x, z, e) in enumerate([(-3668, 30, 2.2), (-3676, 8, 1.6), (-3690, 44, 1.3), (-3700, 18, 2.6), (-3655, 70, 1.1)]):
    poser('boulder_01', 'Crique_Rocher_%d' % k, x, z, e, k * 53, 0.8)
for k, (x, z, e) in enumerate([(-3020, 99, 1.0), (-3160, 88, 1.2), (-3305, 76, 1.0), (-3440, 66, 1.3)]):
    poser('rock_07', 'Torrent_Rocher_%d' % k, x, z, e, k * 91, 0.5)
# ---------------------------------------------------------------- pyramides provisoires
if not EAL.does_asset_exist('/Game/Monde/Pyramides/pyramide/StaticMeshes/pyramide') and maillage('/Game/Monde/Pyramides') is None:
    importer(R + 'pyramide.glb', '/Game/Monde/Pyramides')
PYR = maillage('/Game/Monde/Pyramides')
CODE = r'''
float n = L.fbm(WP.xy * 0.004) * 0.5 + L.fbm(WP.xy * 0.05) * 0.5;
rugosite = 0.9;
return lerp(float3(0.62, 0.50, 0.34), float3(0.74, 0.62, 0.44), n);
'''
MP = capy_mat.construire('/Game/Monde/Pyramides/M_PierreProvisoire', CODE, [('WP', 'wp', None)], ['couleur', 'rugosite'])
for p in json.load(open(R + 'pyramides.json', encoding='utf-8')):
    a = acteur(unreal.StaticMeshActor, 'Pyramide_' + p['nom'].replace(' ', '_'), unreal.Vector(p['x'] * 100, p['z'] * 100, (p['sol'] - 1.0) * 100), dossier='Monde/Pyramides')
    a.static_mesh_component.set_static_mesh(PYR)
    a.static_mesh_component.set_material(0, MP)
    bb = PYR.get_bounding_box(); tx = (bb.max.x - bb.min.x) / 100.0; tz = (bb.max.z - bb.min.z) / 100.0  # taille réelle du maillage importé (m)
    a.set_actor_scale3d(unreal.Vector(p['base'] / tx, p['base'] / tx, (p['h'] + 1.0) / tz))
res['pyramides'] = PYR.get_name() if PYR else None
# ---------------------------------------------------------------- fermeture : murs invisibles
Z = json.load(open(R + 'zone_murs.json', encoding='utf-8'))
CUBE = unreal.load_asset('/Engine/BasicShapes/Cube')
vus = set()
for k, m in enumerate(Z['murs']):
    lab = 'Mur_Zone_%03d' % k
    vus.add(lab)
    dx, dz = m['x2'] - m['x1'], m['z2'] - m['z1']
    L = math.hypot(dx, dz) + 2.0
    cz = (m['bas'] + m['haut']) / 2
    a = acteur(unreal.StaticMeshActor, lab, unreal.Vector((m['x1'] + m['x2']) * 50, (m['z1'] + m['z2']) * 50, cz * 100),
               unreal.Rotator(0, 0, math.degrees(math.atan2(dz, dx))), 'Monde/Zone')
    c = a.static_mesh_component
    c.set_static_mesh(CUBE)
    a.set_actor_scale3d(unreal.Vector(L, 1.0, m['haut'] - m['bas']))  # cube de 1 m
    c.set_collision_profile_name('BlockAll')
    c.set_editor_property('cast_shadow', False)
    a.set_actor_hidden_in_game(True)
    a.tags = [unreal.Name('MurZone')]
for a in EAS.get_all_level_actors():  # murs en trop d'une version précédente de la zone
    if a.get_actor_label().startswith('Mur_Zone_') and a.get_actor_label() not in vus:
        EAS.destroy_actor(a)
res['murs'] = len(Z['murs']); res['zone_km2'] = Z['surface_km2']
# ---------------------------------------------------------------- sentier : Blueprint à composant spline
D = '/Game/Monde/Personnage/'
if EAL.does_asset_exist(D + 'BP_Sentier'):
    bps = unreal.load_asset(D + 'BP_Sentier')
else:
    f = unreal.BlueprintFactory(); f.set_editor_property('parent_class', unreal.Actor)
    bps = AT.create_asset('BP_Sentier', D[:-1], unreal.Blueprint, f)
    sds = unreal.get_engine_subsystem(unreal.SubobjectDataSubsystem)
    h0 = sds.k2_gather_subobject_data_for_blueprint(bps)[0]
    h, err = sds.add_new_subobject(unreal.AddNewSubobjectParams(parent_handle=h0, new_class=unreal.SplineComponent, blueprint_context=bps))
    sds.rename_subobject(h, 'Trace')
    unreal.BlueprintEditorLibrary.compile_blueprint(bps)
    EAL.save_loaded_asset(bps)
SENT = json.load(open(R + 'sentier_aurore.json', encoding='utf-8'))
sa = trouve('Sentier_Aurore')
if sa is None:
    sa = EAS.spawn_actor_from_class(bps.generated_class(), unreal.Vector(SENT[0][0] * 100, SENT[0][1] * 100, SENT[0][2] * 100), unreal.Rotator(0, 0, 0))
    sa.set_actor_label('Sentier_Aurore')
sa.modify()
sa.set_folder_path('Monde')
sa.set_editor_property('is_spatially_loaded', False)
sa.tags = [unreal.Name('Sentier')]
spc = sa.get_component_by_class(unreal.SplineComponent)
spc.modify()
spc.clear_spline_points(False)
for k, p in enumerate(SENT):
    if k % 3 == 0 or k == len(SENT) - 1:  # un point tous les ~6 m, à 0,5 m au-dessus du sol du sentier
        spc.add_spline_point(unreal.Vector(p[0] * 100, p[1] * 100, (p[2] + 0.5) * 100), unreal.SplineCoordinateSpace.WORLD, False)
for k in range(spc.get_number_of_spline_points()):
    spc.set_spline_point_type(k, unreal.SplinePointType.LINEAR, False)
spc.update_spline()
res['sentier_points'] = spc.get_number_of_spline_points(); res['sentier_m'] = round(spc.get_spline_length() / 100)
# ---------------------------------------------------------------- caméras des preuves (étiquette = tag)
def camera(label, x, z, hauteur, cible, fov=75.0, absolu=False):
    zc = hauteur if absolu else sol(x, z) + hauteur
    tx, tz, th = cible
    th = th if th is not None else sol(tx, tz) + 1.5
    lacet = math.degrees(math.atan2(tz - z, tx - x)); tangage = math.degrees(math.atan2(th - zc, math.hypot(tx - x, tz - z)))
    a = acteur(unreal.CameraActor, label, unreal.Vector(x * 100, z * 100, zc * 100), unreal.Rotator(0, tangage, lacet), 'Monde/Cameras')
    a.camera_component.set_editor_property('field_of_view', fov)
    a.camera_component.set_editor_property('constrain_aspect_ratio', False)
    a.tags = [unreal.Name(label)]
    return a
cams = [
    ('Vue_Ile', 0, 0, 12500, (0, -1, 0), 62.0, True),
    ('Sol_1', -2925, 120, 1.4, (-3060, 96, None), 80.0, False),      # torrent du Loup, amont
    ('Sol_2', -3200, 104, 1.3, (-3330, 70, None), 80.0, False),      # torrent, milieu (rochers dans le courant)
    ('Sol_3', -3480, 96, 1.6, (-3700, 50, 0.5), 80.0, False),        # embouchure du torrent sur la plage
    ('Sol_4', -3600, 230, 1.6, (-3640, 0, 0.3), 80.0, False),        # plage de la crique, regard vers les rochers
    ('Sol_5', -3630, 80, 1.2, (-3685, 25, 0.2), 70.0, False),        # rochers dans l'eau : écume de contact
    ('Sol_6', -3560, -160, 9.0, (-3720, 120, 0.0), 80.0, False),     # côte vue d'en haut : turquoise sur le sable
    ('Sous_Eau', -3745, 100, -1.8, (-3660, 40, -1.0), 80.0, True),   # sous l'eau, regard vers les rochers et la plage
    ('Mi_Eau', -3740, 95, 0.02, (-3650, 40, 0.0), 80.0, True),       # ligne de flottaison à mi-image
    ('FrameTest', FT[0] + 6.0, FT[1] - 4.0, 1.0, (-2300, 520, 330.0), 70.0, False),
    ('Sommet', -2300, 520, 1.7, (-1000, 560, None), 80.0, False),
]
for c in cams:
    camera(*c)
# destinations du menu : regard vers le relief le plus parlant
REG = json.load(open(R + 'regions.json', encoding='utf-8'))
VISEE = {'hub': (-2300, 520), 'belvedere': (-2300, 520), 'breche': (-2300, 520), 'aurore': (-2300, 520), 'sommet': (0, 0), 'col': (-3600, 60),
         'torrent': (-3700, 60), 'crique': (-3800, 40)}
for d in REG:
    tx, tz = VISEE.get(d['id'], (0, 0))
    camera('Vue_' + d['id'], d['x'], d['z'], 1.6, (tx, tz, None), 80.0, False)
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
res
