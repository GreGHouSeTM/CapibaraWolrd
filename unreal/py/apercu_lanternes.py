# Aperçu dans l'éditeur (réglage de la nuit sans lancer le jeu) : ARGS = [intensité des lanternes en cd].
# Après réglage, TOUJOURS revenir à l'état de jour de la carte avant de sauvegarder : 07_lumiere.py jour, puis apercu_lanternes.py 0 0.
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
cd = float(ARGS[0]) if ARGS else 0.0
nuit = float(ARGS[1]) if len(ARGS) > 1 else 0.0
n = 0
for a in EAS.get_all_level_actors():
    if 'Lanterne' in [str(t) for t in a.tags]:
        a.point_light_component.set_editor_property('intensity', cd); n += 1
# MPC_Ambiance n'est PAS modifié ici (recréer son paramètre en change l'identifiant : voir 18_nuit.py) ; le verre se juge en jeu.
{'lanternes': n, 'cd': cd}
