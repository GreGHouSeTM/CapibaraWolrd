# Terrain v3 : preuve chiffrée du sentier de l'Aurore DANS l'éditeur (collision réelle du Landscape) : un lancer de rayon par mètre le long de
# la spline Sentier_Aurore ; pente le long du chemin (sur 2 m), pente maximale tolérée par le capybara (walkable_floor_angle = 50°),
# plus grande marche entre deux points (max_step_height = 30 cm), murs de zone traversés. Sortie : docs/u1/mesures/sentier-aurore.json.
import json, math
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.EditorLevelLibrary.get_editor_world()
A = EAS.get_all_level_actors()
IGN = [a for a in A if isinstance(a, (unreal.WaterBody, unreal.WaterZone)) or a.get_actor_label().startswith(('Mur_Zone_', 'Pyramide_', 'FT_', 'Crique_', 'Torrent_'))]
sp = [a for a in A if a.get_actor_label() == 'Sentier_Aurore'][0].get_component_by_class(unreal.SplineComponent)
L = sp.get_spline_length()
pts = []
d = 0.0
while d <= L:
    p = sp.get_location_at_distance_along_spline(d, unreal.SplineCoordinateSpace.WORLD)
    h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(p.x, p.y, p.z + 3000), unreal.Vector(p.x, p.y, p.z - 3000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, IGN, unreal.DrawDebugTrace.NONE, True).to_tuple()
    pts.append((p.x / 100, p.y / 100, h[4].z / 100 if h[0] else None))
    d += 100.0
manq = sum(1 for p in pts if p[2] is None)
pentes = []
for k in range(2, len(pts)):
    a, b = pts[k - 2], pts[k]
    if a[2] is None or b[2] is None:
        continue
    l = math.hypot(b[0] - a[0], b[1] - a[1])
    pentes.append(math.degrees(math.atan2(abs(b[2] - a[2]), max(l, 0.01))))
marche = max(abs(pts[k][2] - pts[k - 1][2]) - math.tan(math.radians(50)) * math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) for k in range(1, len(pts)) if pts[k][2] is not None and pts[k - 1][2] is not None)
murs = [a for a in A if a.get_actor_label().startswith('Mur_Zone_')]
coupe = 0
for m in murs:
    o, e = m.get_actor_bounds(False)
    for p in pts[::5]:
        if abs(p[0] * 100 - o.x) < e.x and abs(p[1] * 100 - o.y) < e.y:
            coupe += 1
            break
tri = sorted(pentes)
r = {'longueur_m': round(L / 100), 'points': len(pts), 'sans_sol': manq, 'depart_m': round(pts[0][2], 1), 'sommet_m': round(pts[-1][2], 1),
     'pente_max_deg': round(tri[-1], 1), 'pente_p99_deg': round(tri[int(len(tri) * 0.99)], 1), 'pente_mediane_deg': round(tri[len(tri) // 2], 1),
     'part_plus_30deg_pct': round(100 * sum(1 for x in tri if x > 30) / len(tri), 2), 'part_plus_45deg_pct': round(100 * sum(1 for x in tri if x > 45) / len(tri), 2),
     'marche_max_au_dela_de_50deg_m': round(marche, 2), 'murs_traverses': coupe, 'regle_capybara': 'walkable_floor_angle 50°, max_step_height 0,30 m'}
json.dump(r, open('C:/Users/greg7/Documents/CLAUDE/CapibaraWolrd/docs/u1/mesures/sentier-aurore.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
r
