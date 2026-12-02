# U1 étape 7 : lumière du monde, jour et nuit dans la même carte.
# ARGS = ['jour'] ou ['nuit'] : ambiance montrée dans l'éditeur (+ réglages clé=valeur de cette ambiance pour les essais, ex. 'ev=1.5').
# Les deux étalonnages sont deux volumes de post-traitement (Etalonnage_Jour, Etalonnage_Nuit) ; la lumière, la brume et l'étalonnage
# de chaque ambiance sont écrits dans Sources/ambiances.json, que 09_personnage.py reprend pour la bascule en jeu (touche N, option -nuit).
# Références (docs/u1/REFERENCES.md) :
#  - jour : ciel clair d'été, soleil de milieu de journée chaud, lointains bleutés par l'atmosphère, ombres franches ;
#  - nuit : nuit « lisible » : lune froide et haute qui diffuse un ciel bleu nuit plus clair que le sol à l'horizon, sol dans les gris
#    très bas mais jamais noir, neige gris-bleu moyen, aucune lumière locale.
# Jour : exposition FIXE (min = max). Nuit (2026-12-01) : auto-exposition à plage ÉTROITE (ev_min..ev_max) et vitesse BORNÉE
# (vitesse_haut / vitesse_bas, en IL/s) : l'œil s'adapte un peu entre lanternes et pénombre, sans pompage.
# Les deux volumes restent actifs ; Etalonnage_Nuit a un poids (blend_weight) de 0 le jour, 1 la nuit : BP_AmbianceJN (18_nuit.py,
# 19_graphes_nuit.py) le fait varier en jeu avec la lumière, la brume et les lanternes (touche N, option -nuit).
# Brouillard volumétrique : réglé ici, allumé seulement la nuit par BP_AmbianceJN (halo des lanternes) ; coût mesuré de nuit.
import json
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
mode = ARGS[0] if ARGS else 'jour'
P = dict(a.split('=') for a in ARGS[1:]) if len(ARGS) > 1 else {}
AMB = {
    # Jour (2026-12-01, bible visuelle §3.1 et §7, mesures du DA, réglé aux pastilles de T1 FrameTest) : soleil 52° plein sud (derrière
    # les caméras FrameTest et crique), exposition +1 IL (EV 0,5), luminance du ciel ×3,6 (le ciel était plus sombre que l'herbe),
    # Sky Light 0,3 (le ciel plus lumineux le recharge : ombres moins bouchées et plus bleues), brume ×2,5 d'inscattering bleu ciel
    # (perspective atmosphérique), saturation 1,02, contraste local 1,0, vignettage 0,2. Mesures : docs/u1/mesures/pastilles-jour-nuit.json.
    'jour': {'haut': -52.0, 'cap': 180.0, 'lumiere': 10.0, 'couleur': [255, 238, 222], 'angle': 0.55,
             'brume': 0.005, 'chute': 0.02, 'brume_couleur': [0.36, 0.56, 0.82], 'brume_dir': [0.4, 0.34, 0.26], 'aerien': 2.5,
             'ev': 0.5, 'ciel': 0.3, 'ciel_lum': [3.6, 3.6, 3.6], 'sat': 1.02, 'bloom': 0.25, 'gain_ombres': [0.96, 0.99, 1.04], 'gamma_ombres': 1.0, 'contraste_ombres': 1.0, 'bas_ciel': [0.04, 0.045, 0.04]},
    # Nuit : lune froide à 35° venant du nord-ouest (relief rasant sur les faces nord et les montagnes à l'ouest de Capyville), bloom 0,5 ;
    # saturation 0,72 (bible : 0,85, mais la chroma mesurée du ciel et des montagnes restait 2× trop haute), auto-exposition bornée.
    'nuit': {'haut': -35.0, 'cap': 60.0, 'lumiere': 0.22, 'couleur': [160, 185, 255], 'angle': 0.6, 'aerien': 2.5, 'bloom': 0.5,
             'brume': 0.0025, 'chute': 0.02, 'brume_couleur': [0.007, 0.011, 0.02], 'brume_dir': [0.01, 0.012, 0.02],
             'ev': -1.0, 'ev_min': -0.1, 'ev_max': 0.4, 'sat_ombres': 0.45, 'ciel_lum': [7.2, 7.2, 4.8], 'lanterne_cd': 4.5, 'vitesse_haut': 1.5, 'vitesse_bas': 1.0, 'ciel': 0.3, 'sat': 0.72, 'gain_ombres': [0.86, 0.95, 1.18], 'gamma_ombres': 1.12, 'contraste_ombres': 0.7, 'bas_ciel': [0.01, 0.014, 0.024]},
}
A = AMB[mode]
for k, v in P.items():
    A[k] = [float(x) for x in v.split(',')] if ',' in v else float(v)
def trouve(label):
    for a in EAS.get_all_level_actors():
        if a.get_actor_label() == label:
            return a
    return None
def lin(c):
    return unreal.LinearColor(c[0], c[1], c[2], 1)
sun = trouve('Soleil')
sun.set_editor_property('tags', ['Soleil'])
lc = sun.get_component_by_class(unreal.DirectionalLightComponent)
sun.set_actor_rotation(unreal.Rotator(0, A['haut'], A['cap']), False)
lc.set_editor_property('intensity', A['lumiere'])
lc.set_editor_property('light_color', unreal.Color(r=int(A['couleur'][0]), g=int(A['couleur'][1]), b=int(A['couleur'][2]), a=255))
lc.set_editor_property('light_source_angle', A['angle'])
lc.set_editor_property('cast_shadows', True)
lc.set_editor_property('enable_light_shaft_bloom', False)
lc.set_editor_property('dynamic_shadow_distance_movable_light', 20000.0)
ciel = trouve('Ciel')
ciel.set_editor_property('tags', ['Ciel'])
sky = ciel.get_component_by_class(unreal.SkyLightComponent)
sky.set_editor_property('intensity', A.get('ciel', 1.0))
sky.set_editor_property('lower_hemisphere_is_black', False)
sky.set_editor_property('lower_hemisphere_color', lin(A['bas_ciel']))
at = trouve('Atmosphere').get_component_by_class(unreal.SkyAtmosphereComponent)
at.set_editor_property('aerial_pespective_view_distance_scale', A.get('aerien', 1.6))
cl = A.get('ciel_lum', [1.0, 1.0, 1.0])
at.set_editor_property('sky_luminance_factor', unreal.LinearColor(cl[0], cl[1], cl[2], 1.0))  # luminance du ciel seul (pas du sol)
brume = trouve('Brume')
brume.set_editor_property('tags', ['Brume'])
fc = brume.get_component_by_class(unreal.ExponentialHeightFogComponent)
fc.set_editor_property('enable_volumetric_fog', mode == 'nuit')
for k, v in (('volumetric_fog_scattering_distribution', 0.35), ('volumetric_fog_extinction_scale', 1.0), ('volumetric_fog_distance', 6000.0),
             ('volumetric_fog_start_distance', 0.0)):
    try:
        fc.set_editor_property(k, v)
    except Exception:
        pass
fc.set_editor_property('volumetric_fog_albedo', unreal.Color(r=255, g=255, b=255, a=255))
fc.set_editor_property('fog_density', A['brume'])
fc.set_editor_property('fog_height_falloff', A['chute'])
fc.set_editor_property('start_distance', 1500.0)
fc.set_editor_property('fog_max_opacity', 0.85)
fc.set_editor_property('fog_inscattering_luminance', lin(A['brume_couleur']))
fc.set_editor_property('directional_inscattering_luminance', lin(A['brume_dir']))
# ---- deux étalonnages (volumes de post-traitement sans limites) ; l'ancien « Etalonnage » devient Etalonnage_Jour
vieux = trouve('Etalonnage')
if vieux and trouve('Etalonnage_Jour') is None:
    vieux.set_actor_label('Etalonnage_Jour')
elif vieux:
    vieux.set_editor_property('enabled', False)  # doublon de la première passe : éteint (Etalonnage_Jour fait foi)
ERR = []
for nom in ('jour', 'nuit'):
    lab = 'Etalonnage_' + nom.capitalize()
    pp = trouve(lab)
    if pp is None:
        pp = EAS.spawn_actor_from_class(unreal.PostProcessVolume, unreal.Vector(0, 0, 0))
        pp.set_actor_label(lab)
        pp.set_folder_path('Monde/Lumiere')
    pp.set_editor_property('is_spatially_loaded', False)
    pp.set_editor_property('tags', [lab])
    pp.set_editor_property('unbound', True)
    pp.set_editor_property('priority', 1.0 if nom == 'nuit' else 0.0)
    pp.set_editor_property('enabled', True)
    pp.set_editor_property('blend_weight', 1.0 if (nom == 'jour' or mode == 'nuit') else 0.0)
    B = A if nom == mode else AMB[nom]
    s = pp.get_editor_property('settings')
    def ov(n, val):
        try:
            s.set_editor_property('override_' + n, True)
            s.set_editor_property(n, val)
        except Exception:
            ERR.append(n)
    ov('auto_exposure_method', unreal.AutoExposureMethod.AEM_HISTOGRAM)
    ov('auto_exposure_min_brightness', B.get('ev_min', B['ev']))
    ov('auto_exposure_max_brightness', B.get('ev_max', B['ev']))
    ov('auto_exposure_speed_up', B.get('vitesse_haut', 3.0))
    ov('auto_exposure_speed_down', B.get('vitesse_bas', 1.0))
    ov('auto_exposure_bias', 0.0)
    ov('color_saturation', unreal.Vector4(B['sat'], B['sat'], B['sat'], 1))
    ov('color_contrast', unreal.Vector4(1.05, 1.05, 1.05, 1))
    g = B['gain_ombres']
    ov('color_gain_shadows', unreal.Vector4(g[0], g[1], g[2], 1))
    if 'sat_ombres' in B:  # nuit : le vert de l'herbe hors lumière s'éteint vers le gris-bleu (bible : sol h 255, C 0,02)
        ov('color_saturation_shadows', unreal.Vector4(B['sat_ombres'], B['sat_ombres'], B['sat_ombres'], 1))
    ov('color_gamma_shadows', unreal.Vector4(1.0, 1.0, 1.0, B['gamma_ombres']))
    ov('vignette_intensity', 0.2)
    ov('bloom_intensity', B.get('bloom', 0.25))
    ov('film_grain_intensity', 0.0)
    ov('local_exposure_shadow_contrast_scale', B['contraste_ombres'])
    ov('local_exposure_highlight_contrast_scale', 0.8)
    ov('lumen_final_gather_quality', 1.0)
    ov('lumen_scene_detail', 1.0)
    ov('lumen_max_trace_distance', 20000.0)
    pp.set_editor_property('settings', s)
AMB[mode] = A
json.dump(AMB, open('C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/ambiances.json', 'w'), indent=1)
mode + ' appliqué ; ignorés : ' + ','.join(sorted(set(ERR)))
