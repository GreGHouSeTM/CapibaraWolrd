# U1, nuit lisible (2026-12-01) : acteurs et assets de la bascule jour ↔ nuit. Les graphes sont écrits par 19_graphes_nuit.py, dans un
# AUTRE appel, après la sauvegarde de ce script (une écriture de graphe refusée sur un Blueprint créé dans la même transaction fait planter
# l'éditeur : voir docs/ETAT-U1.md, plantages 2 et 3).
# - MPC_Ambiance (paramètre scalaire « Nuit », 0 le jour, 1 la nuit) : allume le verre des lanternes.
# - 5 lanternes PROVISOIRES à Capyville (poteau, lanterne, toit en formes simples ; le studio modélisera les vraies, U2) le long de l'axe
#   de la vue d'arrivée (cap 167°) : lumière ponctuelle 2 700 K, contribution volumétrique (halo dans le brouillard), ombres du poteau.
#   Lumières à 0 cd dans la carte (jour) ; BP_AmbianceJN les monte à 40 cd la nuit. Toutes chargées en permanence (non spatialisées),
#   pour qu'une lanterne chargée en pleine nuit ne s'allume pas « en jour ».
# - BP_AmbianceJN (Actor, nom unique) : posé une fois (« Ambiance », non spatialisé), variables Mix et Cible (réels).
# - BP_HUDMonde : variables du nom de région (RegionNom, RegionPays, RegionTemps, Ici, IciPays).
# - Caméras de preuve (étiquette = tag) : Nuit_Capyville (allée des lanternes, à hauteur de capybara) et Nuit_Arete (arête de l'Aurore).
import math
AT = unreal.AssetToolsHelpers.get_asset_tools()
EAL = unreal.EditorAssetLibrary
MEL = unreal.MaterialEditingLibrary
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
B = unreal.BlueprintEditorLibrary
world = unreal.EditorLevelLibrary.get_editor_world()
DL = '/Game/Monde/Lumiere/'
res = {}
def sol(x, z):
    # les lanternes déjà posées sont ignorées (sinon une relance pose la nouvelle lanterne sur le haut de l'ancien poteau)
    ign = [a for a in EAS.get_all_level_actors() if a.get_actor_label().startswith('Lanterne_')]
    h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(x * 100, z * 100, 150000), unreal.Vector(x * 100, z * 100, -10000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, ign, unreal.DrawDebugTrace.NONE, True).to_tuple()
    if not h[0]:
        raise RuntimeError('pas de sol : lancer charger_tout.py')
    return h[4].z / 100
def trouve(label):
    for a in EAS.get_all_level_actors():
        if a.get_actor_label() == label:
            return a
    return None
def acteur(cls, label, loc, rot=unreal.Rotator(0, 0, 0), dossier='Monde/Lanternes'):
    a = trouve(label)
    if a is None:
        a = EAS.spawn_actor_from_class(cls, loc, rot)
        a.set_actor_label(label)
    a.modify()
    a.set_actor_location(loc, False, False)
    a.set_actor_rotation(rot, False)
    a.set_folder_path(dossier)
    a.set_editor_property('is_spatially_loaded', False)
    return a
# ---------------------------------------------------------------- MPC et matériau des lanternes
if EAL.does_asset_exist(DL + 'MPC_Ambiance'):
    mpc = unreal.load_asset(DL + 'MPC_Ambiance')
else:
    mpc = AT.create_asset('MPC_Ambiance', DL[:-1], unreal.MaterialParameterCollection, unreal.MaterialParameterCollectionFactoryNew())
# le paramètre n'est créé qu'une fois : le recréer change son identifiant, et le matériau déjà compilé ne le retrouve plus en jeu
# (verre des lanternes resté éteint la nuit, vu le 2026-12-01)
if not [q for q in mpc.get_editor_property('scalar_parameters') if str(q.get_editor_property('parameter_name')) == 'Nuit']:
    p = unreal.CollectionScalarParameter()
    p.set_editor_property('parameter_name', 'Nuit')
    p.set_editor_property('default_value', 0.0)
    mpc.set_editor_property('scalar_parameters', [p])
EAL.save_loaded_asset(mpc)
def mat_simple(nom, base, rug, emissif=None):
    chemin = DL + nom
    if EAL.does_asset_exist(chemin):
        m = unreal.load_asset(chemin)
        MEL.delete_all_material_expressions(m)
    else:
        m = AT.create_asset(nom, DL[:-1], unreal.Material, unreal.MaterialFactoryNew())
    c = MEL.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, -600, 0)
    c.set_editor_property('constant', unreal.LinearColor(base[0], base[1], base[2], 1))
    MEL.connect_material_property(c, '', unreal.MaterialProperty.MP_BASE_COLOR)
    r = MEL.create_material_expression(m, unreal.MaterialExpressionConstant, -600, 200)
    r.set_editor_property('r', rug)
    MEL.connect_material_property(r, '', unreal.MaterialProperty.MP_ROUGHNESS)
    if emissif:
        e = MEL.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, -900, 400)
        e.set_editor_property('constant', unreal.LinearColor(emissif[0], emissif[1], emissif[2], 1))
        n = MEL.create_material_expression(m, unreal.MaterialExpressionCollectionParameter, -900, 550)
        n.set_editor_property('collection', mpc)
        n.set_editor_property('parameter_name', 'Nuit')
        mu = MEL.create_material_expression(m, unreal.MaterialExpressionMultiply, -500, 450)
        MEL.connect_material_expressions(e, '', mu, 'A')
        MEL.connect_material_expressions(n, '', mu, 'B')
        MEL.connect_material_property(mu, '', unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    MEL.recompile_material(m)
    EAL.save_loaded_asset(m)
    return m
# papier de lanterne : cible bible §6.4 « papier 0,86 / 0,12 / 72 » la nuit (luminance réglée sur capture)
M_PAPIER = mat_simple('M_Lanterne_Papier', (0.62, 0.45, 0.25), 0.8, emissif=(1.6, 0.6, 0.1))
M_BOIS = mat_simple('M_Lanterne_Bois', (0.09, 0.06, 0.04), 0.75)
# ---------------------------------------------------------------- lanternes provisoires (allée vers l'ouest, axe de la vue d'arrivée)
CYL = unreal.load_asset('/Engine/BasicShapes/Cylinder')
CUBE = unreal.load_asset('/Engine/BasicShapes/Cube')
CONE = unreal.load_asset('/Engine/BasicShapes/Cone')
cap = math.radians(167.3)
d = (math.cos(cap), math.sin(cap)); pp = (-d[1], d[0])
POS = [(7, 2.8), (15, -3.0), (24, 3.2), (34, -2.8), (46, 3.0)]  # (distance le long de l'axe, décalage latéral), en m
def mesh(label, sm, mat, loc, ech, ombre=True):
    a = acteur(unreal.StaticMeshActor, label, loc)
    c = a.static_mesh_component
    c.set_editor_property('mobility', unreal.ComponentMobility.STATIC)
    c.set_static_mesh(sm)
    c.set_material(0, mat)
    c.set_editor_property('cast_shadow', ombre)
    c.set_collision_profile_name('BlockAll' if ombre else 'NoCollision')
    a.set_actor_scale3d(unreal.Vector(*ech))
    return a
lant = []
for i, (s, l) in enumerate(POS, 1):
    x = d[0] * s + pp[0] * l; z = d[1] * s + pp[1] * l
    g = sol(x, z) * 100
    X, Y = x * 100, z * 100
    # la lanterne pend au bout d'une potence (45 cm vers l'allée) : une lumière posée au-dessus du poteau faisait, sous elle,
    # un disque d'ombre de 1,5 m de rayon (cône d'ombre du poteau)
    sgn = -1.0 if l > 0 else 1.0
    ox, oy = pp[0] * sgn * 45.0, pp[1] * sgn * 45.0
    mesh('Lanterne_%d_Poteau' % i, CYL, M_BOIS, unreal.Vector(X, Y, g + 125), (0.1, 0.1, 2.5))
    po = mesh('Lanterne_%d_Potence' % i, CUBE, M_BOIS, unreal.Vector(X + ox / 2, Y + oy / 2, g + 245), (0.52, 0.05, 0.05), ombre=False)
    po.set_actor_rotation(unreal.Rotator(0, 0, math.degrees(math.atan2(oy, ox))), False)
    mesh('Lanterne_%d_Papier' % i, CUBE, M_PAPIER, unreal.Vector(X + ox, Y + oy, g + 212), (0.24, 0.24, 0.32), ombre=False)
    mesh('Lanterne_%d_Toit' % i, CONE, M_BOIS, unreal.Vector(X + ox, Y + oy, g + 236), (0.34, 0.34, 0.14), ombre=False)
    li = acteur(unreal.PointLight, 'Lanterne_%d_Lumiere' % i, unreal.Vector(X + ox, Y + oy, g + 205))
    lc = li.point_light_component
    lc.set_editor_property('mobility', unreal.ComponentMobility.MOVABLE)
    lc.set_editor_property('intensity_units', unreal.LightUnits.CANDELAS)
    lc.set_editor_property('intensity', 0.0)
    lc.set_editor_property('use_temperature', True)
    lc.set_editor_property('temperature', 2700.0)
    lc.set_editor_property('light_color', unreal.Color(r=255, g=255, b=255, a=255))
    lc.set_editor_property('attenuation_radius', 750.0)  # tache au sol de 2 à 3 m (bible §6.4), halo au-delà
    lc.set_editor_property('source_radius', 12.0)
    lc.set_editor_property('soft_source_radius', 0.0)
    lc.set_editor_property('volumetric_scattering_intensity', 4.0)
    lc.set_editor_property('cast_shadows', True)
    li.tags = [unreal.Name('Lanterne')]
    lant.append([round(x, 1), round(z, 1), round(g / 100, 2)])
res['lanternes'] = lant
# ---------------------------------------------------------------- caméras de preuve
def camera(label, x, z, hauteur, cible, fov=80.0):
    zc = sol(x, z) + hauteur
    tx, tz, th = cible
    lacet = math.degrees(math.atan2(tz - z, tx - x)); tangage = math.degrees(math.atan2(th - zc, math.hypot(tx - x, tz - z)))
    a = acteur(unreal.CameraActor, label, unreal.Vector(x * 100, z * 100, zc * 100), unreal.Rotator(0, tangage, lacet), 'Monde/Cameras')
    a.camera_component.set_editor_property('field_of_view', fov)
    a.camera_component.set_editor_property('constrain_aspect_ratio', False)
    a.tags = [unreal.Name(label)]
    return [round(zc, 1), round(lacet, 1), round(tangage, 1)]
cx, cz = -d[0] * 3 + pp[0] * 0.5, -d[1] * 3 + pp[1] * 0.5
fx, fz = d[0] * 40, d[1] * 40
res['Nuit_Capyville'] = camera('Nuit_Capyville', cx, cz, 1.2, (fx, fz, sol(fx, fz) + 3.0), 80.0)
# arête de l'Aurore vue de la vallée de la Brèche (-1000, 255) : face nord de l'arête et sommet en silhouette sur le ciel
res['Nuit_Arete'] = camera('Nuit_Arete', -1000, 255, 2.0, (-2000, 500, 620.0), 75.0)
# ---------------------------------------------------------------- BP_AmbianceJN (nom unique) et son acteur
D = '/Game/Monde/Lumiere/BP_AmbianceJN'
if EAL.does_asset_exist(D):
    bp = unreal.load_asset(D); res['bp'] = 'existant'
else:
    f = unreal.BlueprintFactory()
    f.set_editor_property('parent_class', unreal.Actor)
    bp = AT.create_asset('BP_AmbianceJN', DL[:-1], unreal.Blueprint, f); res['bp'] = 'cree'
noms = [str(n) for n in B.list_member_variable_names(bp)] if hasattr(B, 'list_member_variable_names') else []
for v in ('Mix', 'Cible'):
    if v not in noms:
        B.add_member_variable(bp, v, B.get_basic_type_by_name('real'))
B.compile_blueprint(bp)
EAL.save_loaded_asset(bp)
amb = trouve('Ambiance')
if amb is None:
    amb = EAS.spawn_actor_from_class(bp.generated_class(), unreal.Vector(0, 0, 3000))
    amb.set_actor_label('Ambiance')
amb.modify()
amb.set_folder_path('Monde/Lumiere')
amb.set_editor_property('is_spatially_loaded', False)
amb.tags = [unreal.Name('Ambiance')]
# ---------------------------------------------------------------- variables du HUD (nom de région)
hud = unreal.load_asset('/Game/Monde/Personnage/BP_HUDMonde')
nh = [str(n) for n in B.list_member_variable_names(hud)] if hasattr(B, 'list_member_variable_names') else []
for v, t in (('RegionNom', 'string'), ('RegionPays', 'string'), ('Ici', 'string'), ('IciPays', 'string'), ('RegionTemps', 'real'), ('NomDepuis', 'real')):
    if v not in nh:
        B.add_member_variable(hud, v, B.get_basic_type_by_name(t))
B.compile_blueprint(hud)
EAL.save_loaded_asset(hud)
res['hud_variables'] = [str(n) for n in B.list_member_variable_names(hud) if '/' not in str(n)]
res['amb_variables'] = [str(n) for n in B.list_member_variable_names(bp) if '/' not in str(n)]
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
res
