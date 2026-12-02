# U2 P0, décision D1 : relief local de Capyville dans un CALQUE D'ÉDITION NON DESTRUCTIF du Landscape (« Capyville_Relief »).
# Le relief livré (calque « Layer ») n'est pas touché : supprimer le calque Capyville_Relief rend le terrain d'U1 au bit près.
# Contenu du calque (calculé hors éditeur par node unreal/relief/capyville_u2.mjs → Sources/capyville/relief_u2.png) :
#   butte sacrée (sommet 36,0 ; terrasse 24,0 ; falaise NO), cuvette de l'étang (eau 12,5, fond 10,5, îlot, perte), fosse du yubatake (2 m),
#   bassin du rotenburo, Source-Mère, lit du torrent dans l'emprise, couloirs des escaliers ; delta nul au-delà de r = 318 m.
# Codage : calque additif (LandscapeEditLayersHeightmaps.usf : delta = valeur − 32768) ; échelle Z du Landscape 204,8 → 1,6 cm par unité ;
# image RGBA8 4065², hauteur = R << 8 | G (import « depuis les canaux RG »).
# ARGS : [] importe ; ['sauver'] sauvegarde (appel séparé, après la fusion des calques par l'éditeur) ; ['supprimer'] retire le calque.
import json
P = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/capyville/'
mode = ARGS[0] if globals().get('ARGS') else 'importer'
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
LES = unreal.get_editor_subsystem(unreal.LandscapeEditorSubsystem)
world = unreal.EditorLevelLibrary.get_editor_world()
la = [a for a in EAS.get_all_level_actors() if isinstance(a, unreal.Landscape)][0]
CALQUE = 'Capyville_Relief'
res = {'calques_avant': [str(n) for n in LES.get_edit_layer_names(la)]}
if mode == 'supprimer':
    if CALQUE in res['calques_avant']:
        LES.delete_edit_layer(la, CALQUE)
    res['calques'] = [str(n) for n in LES.get_edit_layer_names(la)]
elif mode == 'sauver':
    la.modify()
    unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
    res['sauve'] = True
else:
    if CALQUE not in res['calques_avant']:
        LES.create_edit_layer(la, CALQUE, unreal.LandscapeEditLayer, -1)
    idx = LES.get_edit_layer_index(la, CALQUE)
    res['index'] = idx
    tex = unreal.RenderingLibrary.import_file_as_texture2d(world, P + 'relief_u2.png')
    res['srgb_import'] = tex.get_editor_property('srgb')
    # l'image importée est décodée en sRGB par défaut (témoins relus : 128 → 55) ; une fois srgb = False, les octets sont copiés tels quels
    tex.set_editor_property('srgb', False)
    res['texture'] = [tex.blueprint_get_size_x(), tex.blueprint_get_size_y()]
    # matériau de copie (non éclairé, émissif = texture) : créé une fois
    MEL = unreal.MaterialEditingLibrary
    chemin = '/Game/Monde/Capyville/Outils/M_CopieTexture'
    if unreal.EditorAssetLibrary.does_asset_exist(chemin):
        m = unreal.load_asset(chemin)
    else:
        m = unreal.AssetToolsHelpers.get_asset_tools().create_asset('M_CopieTexture', '/Game/Monde/Capyville/Outils', unreal.Material, unreal.MaterialFactoryNew())
        m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
        t = MEL.create_material_expression(m, unreal.MaterialExpressionTextureSampleParameter2D, -500, 0)
        t.set_editor_property('parameter_name', 'T')
        # texture par défaut sRGB (obligatoire pour compiler) ; la texture réelle est non sRGB : l'échantillonneur ne convertit pas,
        # c'est le format de la texture qui décide (contrôlé par les pixels témoins ci-dessous)
        t.set_editor_property('sampler_type', unreal.MaterialSamplerType.SAMPLERTYPE_COLOR)
        t.set_editor_property('texture', unreal.load_asset('/Engine/EngineResources/DefaultTexture'))
        MEL.connect_material_property(t, 'RGB', unreal.MaterialProperty.MP_EMISSIVE_COLOR)
        MEL.recompile_material(m)
        unreal.EditorAssetLibrary.save_loaded_asset(m)
    mid = unreal.MaterialLibrary.create_dynamic_material_instance(world, m)
    mid.set_texture_parameter_value('T', tex)
    rt = unreal.RenderingLibrary.create_render_target2d(world, 4065, 4065, unreal.TextureRenderTargetFormat.RTF_RGBA8, unreal.LinearColor(0, 0, 0, 1), False)
    unreal.RenderingLibrary.clear_render_target2d(world, rt, unreal.LinearColor(0.5, 0, 0, 1))
    unreal.RenderingLibrary.draw_material_to_render_target(world, rt, mid)
    # contrôle : pixels témoins relus dans la cible de rendu, comparés à l'image (R, G attendus)
    info = json.load(open(P + 'relief_u2_info.json', encoding='utf-8'))
    ecarts = []
    for t in info['temoins_pixels']:
        c = unreal.RenderingLibrary.read_render_target_pixel(world, rt, t['i'], t['j'])
        ecarts.append([t['x'], t['z'], t['r'], t['g'], c.r, c.g])
    res['temoins'] = ecarts
    ok = all(e[2] == e[4] and e[3] == e[5] for e in ecarts)
    res['temoins_ok'] = ok
    if ok:
        la.modify()
        res['import'] = la.landscape_import_heightmap_from_render_target(rt, True, idx)
    res['calques'] = [str(n) for n in LES.get_edit_layer_names(la)]
res
