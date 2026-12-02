# U1, coût de l'eau (2026-12-01) : UN essai sur la densité du maillage d'eau (WaterMeshComponent.tessellation_factor de Zone_Eau).
# ARGS = [facteur] (6 = valeur d'origine du plugin ; 5 = quatre fois moins de sommets au niveau le plus fin). Puis sauvegarde.
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
f = int(ARGS[0]) if ARGS else 6
z = [a for a in EAS.get_all_level_actors() if a.get_actor_label() == 'Zone_Eau'][0]
m = z.get_component_by_class(unreal.WaterMeshComponent)
avant = m.get_editor_property('tessellation_factor')
z.modify(); m.modify()
m.set_editor_property('tessellation_factor', f)
try:
    z.mark_for_rebuild(unreal.WaterZoneRebuildFlags.ALL) if hasattr(z, 'mark_for_rebuild') else None
except Exception:
    pass
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
{'avant': avant, 'apres': m.get_editor_property('tessellation_factor')}
