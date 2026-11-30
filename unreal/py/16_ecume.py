# Terrain v3, finalisation : écume de contact autour des rochers de la crique du Loup (défaut 6).
# Ce qui reste appliqué : trois des cinq rochers existants (Crique_Rocher_0..2) sont reposés DANS l'eau de l'embouchure, face à la
# caméra Sol_5, enfoncés de 0,1 m et agrandis pour émerger d'au moins 0,4 m (ils étaient sur le sable, hors de l'eau : aucun contact).
# Essais écartés (session du 2026-11-30, voir docs/u1/COMPTE-RENDU-terrain-v3.md, « Finalisation ») :
#  - paramètres d'écume des matériaux du plugin (Foam Distance, Depth for DF Foam, Foam Boost, Foam Dpeth Min, interrupteur
#    Enable Ocean Foam sur la rivière) via des instances MI_Ecume_* : aucun anneau d'écume visible, car l'écume « champ de distance »
#    lit la cible WaterDistanceField écrite par la simulation de fluide du plugin (BP_FluidSim_01), absente ; et l'instance posée
#    sur la mer changeait le rendu de la mer hors de la zone d'eau (marche de luminance à 4,4 km du centre sur Vue_Ile) ;
#  - composant WaterTerrain sur les rochers : sans effet visible sur l'écume.
# Le script remet donc les matériaux d'origine du plugin, retire ces composants et supprime les instances d'essai.
# Usage : node unreal\outils\ue.cjs py unreal\py\16_ecume.py
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
EAL = unreal.EditorAssetLibrary
acts = {a.get_actor_label(): a for a in EAS.get_all_level_actors()}
res = {}
# 1) matériaux d'origine du plugin Water
for label, chemin in (('Mer_Ocean', '/Water/Materials/WaterSurface/Water_Material_Ocean'), ('Riviere_loup', '/Water/Materials/WaterSurface/Water_Material_River')):
    a = acts[label]; c = a.get_water_body_component()
    a.modify()
    c.set_editor_property('water_material', unreal.load_asset(chemin))
    res[label] = c.get_editor_property('water_material').get_path_name()
# 2) composants WaterTerrain retirés des rochers
n = 0
for k in range(5):
    a = acts['Crique_Rocher_%d' % k]
    for comp in a.get_components_by_class(unreal.WaterTerrainComponent):
        a.modify()
        comp.destroy_component(a); n += 1
res['terrain_eau_retires'] = n
# 3) rochers dans l'embouchure du torrent, à 10-20 m de la caméra Sol_5
world = unreal.EditorLevelLibrary.get_editor_world()
for k, (x, z, ech) in enumerate([(-3641, 70, 2.4), (-3650, 68, 2.2), (-3633, 71, 1.8)]):
    a = acts['Crique_Rocher_%d' % k]
    h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(x * 100, z * 100, 5000), unreal.Vector(x * 100, z * 100, -2000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, [a], unreal.DrawDebugTrace.NONE, True).to_tuple()
    a.modify()
    a.set_actor_location(unreal.Vector(x * 100, z * 100, h[4].z - 10), False, False)
    a.set_actor_scale3d(unreal.Vector(ech, ech, ech))
    o, e = a.get_actor_bounds(False)
    res['rocher_%d' % k] = {'fond_m': round(h[4].z / 100, 2), 'sommet_m': round((o.z + e.z) / 100, 2), 'niveau_eau_m': round(1.5 * (x + 3720) / 160, 2)}
# 4) reconstruction du rendu des corps d'eau, sauvegarde, puis suppression des instances d'essai
for a in EAS.get_all_level_actors():
    if isinstance(a, unreal.WaterBody):
        cc = a.get_water_body_component(); v = cc.get_editor_property('max_wave_height_offset')
        cc.set_editor_property('max_wave_height_offset', 1.0 if abs(v - 1.0) > 0.01 else 2.0)
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
for p in ('/Game/Monde/Eau/MI_Ecume_Mer', '/Game/Monde/Eau/MI_Ecume_Loup'):
    if EAL.does_asset_exist(p):
        res[p.split('/')[-1]] = 'supprimée' if EAL.delete_asset(p) else 'NON supprimée'
res
