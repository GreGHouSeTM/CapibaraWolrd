# Terrain v3, finitions : départ du joueur posé sur le nouveau sol de Capyville ; bornes et noms des régions de la v1 retirés
# (anciennes positions, régions fermées) ; caméras de mise au point retirées. Puis sauvegarde.
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.EditorLevelLibrary.get_editor_world()
h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(0, 0, 150000), unreal.Vector(0, 0, -10000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, [], unreal.DrawDebugTrace.NONE, True).to_tuple()
n = 0
for a in EAS.get_all_level_actors():
    lab = a.get_actor_label()
    if lab == 'Depart':
        a.modify()
        a.set_actor_location(unreal.Vector(0, 0, h[4].z + 150), False, False)
    elif lab.startswith(('Repere_', 'Nom_', 'Dbg_')):
        EAS.destroy_actor(a); n += 1
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
{'depart_z_m': round(h[4].z / 100 + 1.5, 1), 'retires': n}
