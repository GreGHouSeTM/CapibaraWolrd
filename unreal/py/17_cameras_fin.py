# Terrain v3, finalisation : deux caméras de preuve depuis le sommet de l'Aurore (étiquette = tag, comme 13_scene_v3.py) :
# Sommet_Ouest : vers le sud de la chaîne (Mont des Neiges, Crêtes Blanches : montagnes de l'ouest érodées) ;
# Sommet_NE : vers le nord-est (désert nord, baie de New York, Hudson, Pôle à l'horizon).
import math
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.EditorLevelLibrary.get_editor_world()
def sol(x, z):
    h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(x * 100, z * 100, 150000), unreal.Vector(x * 100, z * 100, -10000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, [], unreal.DrawDebugTrace.NONE, True).to_tuple()
    return h[4].z / 100 if h[0] else 0.0
def camera(label, x, z, hauteur, cible, fov):
    zc = sol(x, z) + hauteur
    tx, tz, th = cible
    lacet = math.degrees(math.atan2(tz - z, tx - x)); tangage = math.degrees(math.atan2(th - zc, math.hypot(tx - x, tz - z)))
    a = [b for b in EAS.get_all_level_actors() if b.get_actor_label() == label]
    a = a[0] if a else EAS.spawn_actor_from_class(unreal.CameraActor, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0))
    a.set_actor_label(label); a.modify()
    a.set_actor_location(unreal.Vector(x * 100, z * 100, zc * 100), False, False)
    a.set_actor_rotation(unreal.Rotator(0, tangage, lacet), False)
    a.set_folder_path('Monde/Cameras')
    a.camera_component.set_editor_property('field_of_view', fov)
    a.camera_component.set_editor_property('constrain_aspect_ratio', False)
    a.tags = [unreal.Name(label)]
    try:
        a.set_editor_property('is_spatially_loaded', False)
    except Exception:
        pass
    return {'z_m': round(zc, 1), 'lacet': round(lacet, 1), 'tangage': round(tangage, 1)}
res = {'Sommet_Ouest': camera('Sommet_Ouest', -2310, 560, 6.0, (-2700, 2400, 180.0), 75.0),
       'Sommet_NE': camera('Sommet_NE', -2280, 515, 4.0, (2400, -2400, 0.0), 75.0)}
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
res
