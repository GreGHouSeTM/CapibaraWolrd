# Terrain v3, étape 1 dans l'éditeur : relief neuf (unreal/relief/terrain_v3.mjs → Sources/relief) importé dans le Landscape existant
# (même emprise, même codage), puis masques des surfaces réimportés. Un seul import du Landscape complet (décision du client).
# Prérequis : carte Monde ouverte, charger_tout.py lancé (toutes les parcelles chargées).
import json
R = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief/'
info = json.load(open(R + 'relief_info.json', encoding='utf-8'))
assert info.get('version') == 'terrain v3', 'Sources/relief ne contient pas le relief v3'
LES = unreal.get_editor_subsystem(unreal.LandscapeEditorSubsystem)
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
ls = [a for a in EAS.get_all_level_actors() if isinstance(a, unreal.Landscape)][0]
LES.import_heightmap_from_file(ls, 'Layer', R + 'hauteur.r16', False, False)
# masques (même réglages que 04_textures.py)
at = unreal.AssetToolsHelpers.get_asset_tools()
tasks = []
for f in ('masques_a.png', 'masques_b.png'):
    t = unreal.AssetImportTask(); t.filename = R + f; t.destination_path = '/Game/Monde/Textures'; t.automated = True; t.replace_existing = True; t.save = True
    tasks.append(t)
at.import_asset_tasks(tasks)
for t in tasks:
    for p in t.imported_object_paths:
        tex = unreal.load_asset(p)
        tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_DEFAULT)
        tex.set_editor_property('srgb', False)
        tex.set_editor_property('lod_group', unreal.TextureGroup.TEXTUREGROUP_WORLD)
        tex.set_editor_property('address_x', unreal.TextureAddress.TA_CLAMP)
        tex.set_editor_property('address_y', unreal.TextureAddress.TA_CLAMP)
        unreal.EditorAssetLibrary.save_loaded_asset(tex)
# contrôle : quelques points mesurés par lancer de rayon contre les hauteurs du fichier
world = unreal.EditorLevelLibrary.get_editor_world()
pts = {'Capyville': (0, 0), 'Paris': (-150, -2650), 'Aurore': (-2300, 520), 'Loup': (-3150, 110), 'Oasis': (2330, 2600)}
mes = {}
for n, (x, z) in pts.items():
    h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(x * 100, z * 100, 150000), unreal.Vector(x * 100, z * 100, -10000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, [], unreal.DrawDebugTrace.NONE, True).to_tuple()
    mes[n] = round(h[4].z / 100, 2) if h[0] else None
{'landscape': ls.get_name(), 'masques': [str(p) for t in tasks for p in t.imported_object_paths], 'hauteurs_m': mes}
