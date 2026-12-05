# U2 : Pic de l'Aurore à 1 250 m (poste terrain-artist, fiche docs/taches/U2-aurore-1250.md). Relief : unreal/relief/aurore_1250.mjs → Sources/relief_1250.
# ARGS[0] :
#   'examen'   : lecture seule : transform du Landscape et des parcelles, calques d'édition (nom, alpha), API disponible
#   'cameras'  : caméras de preuve A1250_* hors massifs (place v2, W2, rue marchande, rasantes) : mêmes caméras avant et après
#   'relief'   : nouveau codage (échelle Z 2,66, centre Z 620,96 m) sur le Landscape et ses parcelles, import de hauteur.r16 et des masques
#   'controle' : sommets, écart hors masque (grille), eau ; sortie docs/u1/terrain-aurore-1250/controle_editeur.json
#   'scene'    : murs de zone rehaussés, spline Sentier_Aurore sur la voie normale, caméras du sommet et du col
# Prérequis : carte Monde ouverte, charger_tout.py lancé. Repère : Unreal X = x*100, Y = z*100, Z = h*100 ; lacet = cap - 90.
import json, math, array, time
mode = ARGS[0] if globals().get('ARGS') else 'examen'
RES = None
R = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief_1250/'
DOC = 'C:/Users/greg7/Documents/CLAUDE/CapibaraWolrd/docs/u1/terrain-aurore-1250/'
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.EditorLevelLibrary.get_editor_world()
A = EAS.get_all_level_actors()
ls = [a for a in A if isinstance(a, unreal.Landscape)][0]
proxies = [a for a in A if isinstance(a, unreal.LandscapeStreamingProxy)]
IGN = [a for a in A if isinstance(a, (unreal.WaterBody, unreal.WaterZone)) or a.get_actor_label().startswith(('Mur_Zone_', 'Pyramide_', 'FT_', 'Crique_', 'Torrent_', 'A1250_'))]

def sol(x, z, ign=True):
    h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(x * 100, z * 100, 200000), unreal.Vector(x * 100, z * 100, -20000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, IGN if ign else [], unreal.DrawDebugTrace.NONE, True).to_tuple()
    return h[4].z / 100 if h[0] else None

def camera(label, x, z, h, cap, tangage, fov):
    lacet = cap - 90
    a = [b for b in EAS.get_all_level_actors() if b.get_actor_label() == label]
    a = a[0] if a else EAS.spawn_actor_from_class(unreal.CameraActor, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0))
    a.set_actor_label(label); a.modify()
    a.set_actor_location(unreal.Vector(x * 100, z * 100, h * 100), False, False)
    a.set_actor_rotation(unreal.Rotator(0, tangage, lacet), False)
    a.set_folder_path('Monde/Cameras/Aurore1250')
    a.camera_component.set_editor_property('field_of_view', fov)
    a.camera_component.set_editor_property('constrain_aspect_ratio', False)
    a.tags = [unreal.Name(label)]
    try:
        a.set_editor_property('is_spatially_loaded', False)
    except Exception:
        pass
    return {'x': x, 'z': z, 'h': round(h, 2), 'cap': round(cap, 2), 'tangage': round(tangage, 2), 'fov': fov}

def vise(x, z, h, tx, tz, th):
    cap = math.degrees(math.atan2(tx - x, -(tz - z))) % 360
    return cap, math.degrees(math.atan2(th - h, math.hypot(tx - x, tz - z)))

if mode == 'examen':
    def tr(a):
        t = a.get_actor_transform()
        return {'loc': [round(t.translation.x, 1), round(t.translation.y, 1), round(t.translation.z, 1)], 'scale': [round(t.scale3d.x, 4), round(t.scale3d.y, 4), round(t.scale3d.z, 4)]}
    out = {'landscape': ls.get_name(), 'transform': tr(ls), 'parcelles': len(proxies), 'parcelles_transforms_distinctes': sorted({json.dumps(tr(p)['scale']) + ' z=' + str(tr(p)['loc'][2]) for p in proxies})[:6],
           'methodes_calques': [m for m in dir(ls) if 'layer' in m.lower() or 'alpha' in m.lower()][:60],
           'methodes_editeur': [m for m in dir(unreal.get_editor_subsystem(unreal.LandscapeEditorSubsystem)) if not m.startswith('_')][:80]}
    try:
        out['calques'] = [str(n) for n in ls.get_edit_layer_names()] if hasattr(ls, 'get_edit_layer_names') else None
    except Exception as e:
        out['calques'] = 'erreur ' + str(e)
    out['sol_place'] = sol(-400, 125); out['sol_aurore_ancien_sommet'] = sol(-2320, 560)
    RES = out

elif mode == 'cameras':
    cams = {}
    # place v2 du Grand Cerisier (21,85 m), œil à 1,2 m : les trois sommets dans le cadre (Neiges 243°, Aurore 260°, Dent 280°)
    hp = max(21.85 + 1.2, (sol(-404, 128) or 0) + 1.2)
    cams['A1250_Place'] = camera('A1250_Place', -404, 128, hp, 261, 14, 80)
    # belvédère W2 du plan v2 (tel quel) et W2 tourné vers l'Aurore
    cams['A1250_W2'] = camera('A1250_W2', -430, -570, 167.75, 178, -11, 70)
    c, t = vise(-430, -570, 167.75, -2600, 520, 1250)
    cams['A1250_W2_Aurore'] = camera('A1250_W2_Aurore', -430, -570, 167.75, c, t - 12, 70)  # sommet près du haut du cadre, la ville en bas
    # V_RueMarchande du plan v2 (tel quel)
    cams['A1250_RueMarchande'] = camera('A1250_RueMarchande', -359, 147.53, max(21.03, (sol(-359, 147.53) or 0) + 1.1), 280.39, 12.26, 60)
    # rasantes (escalier de codage) : 1,2 m au-dessus du sol, regard presque à l'horizontale, soleil rasant inutile : on lit l'ombrage du sol
    for nom, x, z, cap in (('A1250_Ras_Place', -440, 120, 95), ('A1250_Ras_Crique', -3540, 120, 265), ('A1250_Ras_Plaine', 260, -180, 135)):
        cams[nom] = camera(nom, x, z, (sol(x, z) or 0) + 1.2, cap, -4, 60)
    unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
    json.dump(cams, open(DOC + 'cameras.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    RES = cams

elif mode in ('releve_avant', 'releve_apres'):
    # relevé des hauteurs (résultat fusionné, et calque Capyville_Relief) en cm monde, un sommet sur deux (grille de 4 m), float32 ;
    # le calque Capyville_Relief est aussi gardé en entier (pour le réécrire à l'identique en cm monde après le changement d'échelle)

    LES = unreal.get_editor_subsystem(unreal.LandscapeEditorSubsystem)
    t0 = time.time(); res = LES.get_landscape_resolution(ls)
    nxr, nyr = int(res.x), int(res.y)
    M = LES.get_heightmap_data(ls, '')
    sub = array.array('f', (M[j * nxr + i] for j in range(0, nyr, 2) for i in range(0, nxr, 2)))
    suf = mode.split('_')[1]
    sub.tofile(open(R + 'releve_fusion_%s.f32' % suf, 'wb'))
    out = {'resolution': [nxr, nyr], 'duree_s': round(time.time() - t0, 1), 'echantillons': len(sub)}
    if 'Capyville_Relief' in [str(n) for n in LES.get_edit_layer_names(ls)]:
        C = LES.get_heightmap_data(ls, 'Capyville_Relief')
        array.array('f', C).tofile(open(R + 'calque_capyville_%s.f32' % suf, 'wb'))
        z0 = ls.get_actor_location().z
        out['calque_capyville_sommets_non_nuls'] = sum(1 for v in C if abs(v - z0) > 0.5)
    RES = out

elif mode == 'relief':
    # 1) nouveau codage : échelle Z 266 (2,078125 cm par unité), centre Z 62 096 cm, sur le Landscape et chacune de ses parcelles
    info = json.load(open(R + 'relief_info.json', encoding='utf-8'))
    assert info['version'] == 'terrain v3 + aurore 1250', 'Sources/relief_1250 ne contient pas le bon relief'
    EZ, CZ = info['echelle_cm'][2], info['centre_cm'][2]
    LES = unreal.get_editor_subsystem(unreal.LandscapeEditorSubsystem)
    z_avant = 46428.8  # centre Z du Landscape au moment du relevé « avant » (codage 0,016 m), cm
    for a in [ls] + proxies:
        a.modify()
        l = a.get_actor_location(); s3 = a.get_actor_scale3d()
        a.set_actor_location(unreal.Vector(l.x, l.y, CZ), False, False)
        a.set_actor_scale3d(unreal.Vector(s3.x, s3.y, EZ))
    # 2) relief neuf dans le calque de base
    LES.import_heightmap_from_file(ls, 'Layer', R + 'hauteur.r16', False, False)
    # 3) calque Capyville_Relief réécrit à l'identique en cm monde (ses écarts codés seraient sinon multipliés par 266 / 204,8)
    out = {'echelle_z': EZ, 'centre_z_cm': CZ, 'parcelles': len(proxies)}
    if 'Capyville_Relief' in [str(n) for n in LES.get_edit_layer_names(ls)]:
        C = array.array('f'); C.fromfile(open(R + 'calque_capyville_avant.f32', 'rb'), 4065 * 4065)
        d = [CZ + (v - z_avant) for v in C]
        LES.set_heightmap_data(ls, 'Capyville_Relief', d)
        out['calque_capyville'] = 'réécrit en cm monde'
    # 4) masques des surfaces
    at = unreal.AssetToolsHelpers.get_asset_tools(); tasks = []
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
    out['masques'] = [str(p) for t in tasks for p in t.imported_object_paths]
    # 5) eau : reconstruction des corps d'eau (même déclencheur que 12_eau_v3.py)
    n = 0
    for a in EAS.get_all_level_actors():
        if isinstance(a, unreal.WaterBody):
            cc = a.get_water_body_component(); v = cc.get_editor_property('max_wave_height_offset')
            cc.set_editor_property('max_wave_height_offset', 1.0 if abs(v - 1.0) > 0.01 else 2.0); n += 1
    out['corps_eau'] = n
    RES = out

elif mode == 'sauver':
    unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
    RES = 'sauvé'

elif mode == 'controle':
    # comparaison des relevés fusionnés avant / après (grille de 4 m) hors du masque des massifs ; sommets par lancer de rayon
    S1 = 0.02078125
    av = array.array('f'); av.fromfile(open(R + 'releve_fusion_avant.f32', 'rb'), 2033 * 2033)
    ap = array.array('f'); ap.fromfile(open(R + 'releve_fusion_apres.f32', 'rb'), 2033 * 2033)
    mq = open(R + 'masque_massifs.u8', 'rb').read()
    emax = 0.0; ou = None; n = 0; hist = [0, 0, 0, 0]; emax_hors_village = 0.0
    for j in range(2033):
        for i in range(2033):
            o = j * 2033 + i
            if mq[(2 * j) * 4065 + 2 * i]:
                continue
            e = abs(ap[o] - av[o]) / 100.0; n += 1
            x, z = -4064 + 4 * i, -4064 + 4 * j
            hist[0 if e <= 0.0105 else 1 if e <= 0.021 else 2 if e <= 0.05 else 3] += 1
            if e > emax:
                emax = e; ou = [x, z, round(av[o] / 100, 2), round(ap[o] / 100, 2)]
            if math.hypot(x + 400, z - 125) > 330 and e > emax_hors_village:
                emax_hors_village = e
    som = {}
    for nom, x, z, r in (('aurore', -2602, 518, 20), ('neiges', -2464, 1155, 40), ('dent', -1950, -150, 20)):
        m = -1e9; mo = None
        for dz in range(-r, r + 1, 2):
            for dx in range(-r, r + 1, 2):
                hh = sol(x + dx, z + dz, False)
                if hh is not None and hh > m:
                    m = hh; mo = [x + dx, z + dz]
        som[nom] = {'mesure_m': round(m, 2), 'ou': mo}
    out = {'hors_masque': {'echantillons_grille_4m': n, 'ecart_max_m': round(emax, 4), 'ou_x_z_avant_apres': ou, 'ecart_max_hors_village_m': round(emax_hors_village, 4),
           'repartition': {'<= 1,05 cm (demi-pas)': hist[0], '<= 2,1 cm': hist[1], '<= 5 cm': hist[2], '> 5 cm': hist[3]}}, 'sommets_editeur': som,
           'transform': {'scale_z': ls.get_actor_scale3d().z, 'centre_z_cm': ls.get_actor_location().z}}
    json.dump(out, open(DOC + 'controle_editeur.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    RES = out

elif mode == 'scene':
    out = {}
    S1 = 0.02078125
    Hb = array.array('H'); Hb.fromfile(open(R + 'hauteur.r16', 'rb'), 4065 * 4065)
    def hr(x, z):
        i = max(0, min(4064, int(round((x + 4064) / 2)))); j = max(0, min(4064, int(round((z + 4064) / 2))))
        return Hb[j * 4065 + i] * S1 - 60
    # 1) murs de zone : mêmes positions ; le haut est relevé là où le relief neuf dépasse (haut = h max + 80, règle de zone_v3.mjs)
    Z = json.load(open('C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief/zone_murs.json', encoding='utf-8'))
    rel = []
    for k, m in enumerate(Z['murs']):
        mx = max(hr(m['x1'] + (m['x2'] - m['x1']) * t / 8, m['z1'] + (m['z2'] - m['z1']) * t / 8) for t in range(9))
        haut = max(m['haut'], round(max(mx, 0) + 80, 1))
        if haut <= m['haut'] + 0.05:
            continue
        a = [b for b in A if b.get_actor_label() == 'Mur_Zone_%03d' % k]
        if not a:
            continue
        a = a[0]; a.modify()
        l = a.get_actor_location(); s3 = a.get_actor_scale3d()
        a.set_actor_location(unreal.Vector(l.x, l.y, (m['bas'] + haut) / 2 * 100), False, False)
        a.set_actor_scale3d(unreal.Vector(s3.x, s3.y, haut - m['bas']))
        rel.append({'mur': k, 'haut_avant': m['haut'], 'haut_apres': haut})
    out['murs_releves'] = rel
    # 2) spline Sentier_Aurore sur la voie normale (point tous les 2 m, 0,5 m au-dessus du sol)
    V = json.load(open(R + 'voie_normale.json', encoding='utf-8'))
    sa = [b for b in A if b.get_actor_label() == 'Sentier_Aurore'][0]; sa.modify()
    spc = sa.get_component_by_class(unreal.SplineComponent)
    spc.clear_spline_points(False)
    for p in V:
        spc.add_spline_point(unreal.Vector(p[0] * 100, p[1] * 100, (p[2] + 0.5) * 100), unreal.SplineCoordinateSpace.WORLD, False)
    for k in range(spc.get_number_of_spline_points()):
        spc.set_spline_point_type(k, unreal.SplinePointType.CURVE, False)  # pointes de lacet arrondies (points tous les 2 m : écart au tracé < 0,5 m)
    spc.update_spline()
    out['sentier'] = {'points': spc.get_number_of_spline_points(), 'longueur_m': round(spc.get_spline_length() / 100)}
    # 3) caméras du sommet (existantes : on garde étiquette, dossier et réglages) et caméras de preuve « après »
    def deplacer(label, x, z, hauteur, cible):
        a = [b for b in EAS.get_all_level_actors() if b.get_actor_label() == label]
        if not a:
            return None
        a = a[0]; a.modify(); zc = (sol(x, z) or 0) + hauteur
        tx, tz, th = cible
        lacet = math.degrees(math.atan2(tz - z, tx - x)); tg = math.degrees(math.atan2(th - zc, math.hypot(tx - x, tz - z)))
        a.set_actor_location(unreal.Vector(x * 100, z * 100, zc * 100), False, False)
        a.set_actor_rotation(unreal.Rotator(0, tg, lacet), False)
        return {'x': x, 'z': z, 'h': round(zc, 1), 'lacet': round(lacet, 1), 'tangage': round(tg, 1)}
    out['Sommet'] = deplacer('Sommet', -2600, 521, 1.7, (-1000, 560, 600.0))
    out['Sommet_Ouest'] = deplacer('Sommet_Ouest', -2606, 524, 6.0, (-2700, 2400, 180.0))
    out['Sommet_NE'] = deplacer('Sommet_NE', -2597, 516, 4.0, (2400, -2400, 0.0))
    hs = (sol(-2600, 521) or 0) + 1.7
    out['A1250_Sommet'] = camera('A1250_Sommet', -2600, 521, hs, 95, -14, 80)
    # bord est du Col du Névé : seul point du col d'où le village se voit (ligne de vue dégagée), regard plongeant vers Capyville
    hc = (sol(-2340, 555) or 0) + 3.0
    out['A1250_Col_Village'] = camera('A1250_Col_Village', -2340, 555, hc, 78, -20, 70)
    kv = min(range(len(V)), key=lambda k: math.hypot(V[k][0] + 2125, V[k][1] - 508))
    a0, b0 = V[max(0, kv - 14)], V[min(len(V) - 1, kv + 8)]
    c, t = vise(a0[0], a0[1], a0[2] + 1.7, b0[0], b0[1], b0[2] + 1.0)
    out['A1250_Vire'] = camera('A1250_Vire', a0[0], a0[1], a0[2] + 1.7, c, t - 6, 85)
    unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
    json.dump(out, open(DOC + 'scene.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    RES = {k: (v if k != 'murs_releves' else len(v)) for k, v in out.items()}

elif mode == 'cam_col':
    hc = (sol(-2340, 555) or 0) + 3.0
    RES = camera('A1250_Col_Village', -2340, 555, hc, 78, -20, 70)
    unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
elif mode == 'voie':
    # 14_sentier_mesure.py adapté : un lancer de rayon par mètre le long de la spline Sentier_Aurore (collision réelle), pente sur 2 m,
    # marche au-delà de 50°, murs traversés, durée selon le modèle de vitesse de MONTAGNE-AURORE §2.2 (vitesse le long de la pente)
    sp = [a for a in A if a.get_actor_label() == 'Sentier_Aurore'][0].get_component_by_class(unreal.SplineComponent)
    L = sp.get_spline_length(); pts = []; d = 0.0
    while d <= L:
        p = sp.get_location_at_distance_along_spline(d, unreal.SplineCoordinateSpace.WORLD)
        h = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(p.x, p.y, p.z + 3000), unreal.Vector(p.x, p.y, p.z - 3000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, IGN, unreal.DrawDebugTrace.NONE, True).to_tuple()
        pts.append((p.x / 100, p.y / 100, h[4].z / 100 if h[0] else None)); d += 100.0
    pentes = []; pentes_corde = []; raides = []
    for k in range(2, len(pts)):
        a, b = pts[k - 2], pts[k]
        if a[2] is None or b[2] is None:
            continue
        c_ = pts[k - 1]; arc = math.hypot(c_[0] - a[0], c_[1] - a[1]) + math.hypot(b[0] - c_[0], b[1] - c_[1])
        pentes_corde.append(math.degrees(math.atan2(abs(b[2] - a[2]), max(math.hypot(b[0] - a[0], b[1] - a[1]), 0.01))))
        pentes.append(math.degrees(math.atan2(abs(b[2] - a[2]), max(arc, 0.01))))  # pente le long du chemin (distance parcourue)
        if pentes[-1] > 35:
            raides.append([k, round(b[0], 1), round(b[1], 1), round(b[2], 1), round(pentes[-1], 1)])
    V_ = [(0, 4.2), (8, 4.2), (15, 3.4), (20, 2.7), (25, 2.1), (30, 1.6), (35, 1.0), (40, 0.6), (41, 0.6), (41.001, 0.0)]
    def vit(a):
        for k in range(1, len(V_)):
            if a <= V_[k][0]:
                return V_[k - 1][1] + (V_[k][1] - V_[k - 1][1]) * (a - V_[k - 1][0]) / (V_[k][0] - V_[k - 1][0])
        return 0.0
    tps = 0.0; nul = 0
    for k in range(1, len(pts)):
        a, b = pts[k - 1], pts[k]
        if a[2] is None or b[2] is None:
            continue
        l = math.hypot(b[0] - a[0], b[1] - a[1]); dh = b[2] - a[2]
        if l < 1e-6:
            continue
        ang = math.degrees(math.atan2(abs(dh), l)); v = vit(ang) if dh > 0 else 4.2 * (1 + 0.12 * min(1, ang / 15))
        if v <= 0:
            nul += 1
        tps += math.hypot(l, dh) / max(v, 0.3)
    marche = max(abs(pts[k][2] - pts[k - 1][2]) - math.tan(math.radians(50)) * math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) for k in range(1, len(pts)) if pts[k][2] is not None and pts[k - 1][2] is not None)
    murs = [a for a in A if a.get_actor_label().startswith('Mur_Zone_')]; coupe = 0
    for m in murs:
        o, e = m.get_actor_bounds(False)
        for p in pts[::5]:
            if abs(p[0] * 100 - o.x) < e.x and abs(p[1] * 100 - o.y) < e.y:
                coupe += 1; break
    tri = sorted(pentes)
    r = {'longueur_m': round(L / 100), 'points': len(pts), 'sans_sol': sum(1 for p in pts if p[2] is None), 'depart_m': round(pts[0][2], 1), 'sommet_m': round(pts[-1][2], 1),
         'pente_max_deg': round(tri[-1], 1), 'pente_p99_deg': round(tri[int(len(tri) * 0.99)], 1), 'pente_mediane_deg': round(tri[len(tri) // 2], 1),
         'part_plus_35deg_pct': round(100 * sum(1 for x in tri if x > 35) / len(tri), 3), 'part_plus_41deg_pct': round(100 * sum(1 for x in tri if x > 41) / len(tri), 3),
         'duree_marche_pure_min': round(tps / 60, 1), 'pas_infranchissables': nul, 'marche_max_au_dela_de_50deg_m': round(marche, 2), 'murs_traverses': coupe,
         'regle_capybara': 'walkable_floor_angle 50°, max_step_height 0,30 m', 'points_plus_35deg': raides[:60],
         'methode_14_corde': {'pente_max_deg': round(max(pentes_corde), 1), 'part_plus_35deg_pct': round(100 * sum(1 for x in pentes_corde if x > 35) / len(pentes_corde), 3)}}
    json.dump(r, open(DOC + 'voie-normale-editeur.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    RES = r

RES
