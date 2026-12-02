# U2 P0 : relevé des hauteurs du sol réel (lancers de rayon sur la collision du Landscape), grille de 10 m sur 2 × 2 km autour de la place.
# ARGS : ['avant'] (avant le calque Capyville_Relief) ou ['apres'] ; sortie : CapyWorld-UE/Sources/capyville/releve_<nom>.json (cm).
# À lancer après charger_tout.py, et AVANT de poser le blockout (les lanternes sont ignorées, rien d'autre n'est posé dans la zone).
# La comparaison est faite hors de l'éditeur : node unreal/relief/capyville_controle.mjs
import json
nom = ARGS[0] if globals().get('ARGS') else 'avant'
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.EditorLevelLibrary.get_editor_world()
ign = [a for a in EAS.get_all_level_actors() if a.get_actor_label().startswith(('Lanterne_', 'BO_', 'Eau_U2_'))]
PAS, R = 10, 1000
val, rate = [], 0
for z in range(-R, R + 1, PAS):
    for x in range(-R, R + 1, PAS):
        h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(x * 100, z * 100, 150000), unreal.Vector(x * 100, z * 100, -20000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, ign, unreal.DrawDebugTrace.NONE, True).to_tuple()
        if h[0]:
            val.append(round(h[4].z, 1))
        else:
            val.append(None); rate += 1
json.dump({'pas_m': PAS, 'demi_cote_m': R, 'ordre': 'z puis x, de -R à +R', 'h_cm': val}, open('C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/capyville/releve_%s.json' % nom, 'w'))
{'releve': nom, 'points': len(val), 'rates': rate}
