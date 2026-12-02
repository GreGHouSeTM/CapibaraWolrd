# U2 P0 : parcours automatique du capybara provisoire dans le blockout (jeu dans l'éditeur, PIE), pour prouver qu'on monte et descend
# chaque escalier et chaque pont, et qu'on traverse le village sans tomber ni rester coincé.
# Le capybara est téléporté au départ de chaque essai puis « poussé » vers ses cibles successives (AddMovementInput, comme le clavier),
# à la vitesse de marche (2,6 m/s) ; un essai réussit si la dernière cible est atteinte (≤ 0,7 m) avant le délai, à la bonne altitude.
# ARGS : ['lancer'] démarre (PIE + rappel à chaque image) ; ['etat'] rend le résultat (Sources/capyville/parcours.json).
import json, math, time, builtins
D = json.load(open('C:/Users/greg7/Documents/CLAUDE/CapibaraWolrd/unreal/donnees/capyville_blockout.json', encoding='utf-8'))
SORTIE = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/capyville/parcours.json'
mode = ARGS[0] if globals().get('ARGS') else 'etat'
def essais():
    L = []
    for e in D['escaliers']:
        dx, dz = e['dir']
        recul = 0.6 if e['id'] == 'rotenburo' else 1.6  # rotenburo : départ sur la banquette (la fosse est 0,30 plus bas, cote de la fiche)
        bas = (e['bas'][0] - dx * recul, e['bas'][1] - dz * recul)
        haut = (e['haut'][0] + dx * 1.6, e['haut'][1] + dz * 1.6)
        mont = [e['bas'], e['haut']] + ([e['sortie']] if e.get('sortie') else [haut])
        L.append({'nom': 'escalier %s : montée' % e['id'], 'depart': bas, 'h0': e['hBas'], 'cibles': mont, 'h_fin': e['hHaut']})
        desc = ([e['sortie'], e['haut']] if e.get('sortie') else [haut, e['haut']])
        L.append({'nom': 'escalier %s : descente' % e['id'], 'depart': desc[0], 'h0': e['hHaut'], 'cibles': [desc[1], e['bas']] + ([] if e.get('sortie') else [bas]), 'h_fin': e['hBas']})
    for p in D['ponts']:
        (ax, az), (bx, bz) = p['a'], p['b']
        Lg = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / Lg, (bz - az) / Lg
        a2, b2 = (ax - ux * 1.2, az - uz * 1.2), (bx + ux * 1.2, bz + uz * 1.2)
        pts = [(ax, az), (-148, 84), (-153, 80.5), (bx, bz)] if p['id'] == 'zigzag' else [(ax, az), (bx, bz)]
        L.append({'nom': 'pont %s : aller' % p['id'], 'depart': a2, 'h0': None, 'cibles': pts + [b2], 'h_fin': None})
        L.append({'nom': 'pont %s : retour' % p['id'], 'depart': b2, 'h0': None, 'cibles': list(reversed(pts)) + [a2], 'h_fin': None})
    s, m = D['escaliers'][0], D['escaliers'][1]
    L.append({'nom': 'traversée : Grand Torii → place → sandō → terrasse → mille torii → pagode', 'depart': (-5.5, 126.5), 'h0': None,
              'cibles': [(-6, 118), (0, 95), (1, 60), (0, 22), (-8, -10), (-16, -22), (-20, -36), (-22, -50), s['bas'], s['haut'], (-30, -78), (-41, -76), (-45.5, -76), m['bas'], m['haut'], (-44, -112)], 'h_fin': 36.0})
    L.append({'nom': 'traversée : place → Rue du Levant → pont → Grand Ryokan → Pont des Lanternes → Promenade des Bains → rotenburo', 'depart': (0, 0), 'h0': None,
              'cibles': [(24, -14), (44, -21), (54, -24.8), (72, -31.2), (78, -20), (77, 6), (58, 6), (56.5, 20), (57.5, 40), (52, 58), (49.7, 70), (53.3, 70), (57, 70)], 'h_fin': None})
    return L
def sol_attendu(x, z):
    return None
if mode == 'lancer':
    st = {'essais': essais(), 'i': 0, 'phase': 'attente', 't': time.time(), 'res': [], 'fini': False}
    builtins._capy_etat_parcours = st
    les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    les.editor_request_begin_play()
    def tic(dt):
        st = builtins._capy_etat_parcours
        if st['fini']:
            return
        w = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_game_world()
        if w is None:
            if time.time() - st['t'] > 90:
                st['fini'] = True; st['erreur'] = 'PIE absent'
            return
        pawn = unreal.GameplayStatics.get_player_pawn(w, 0)
        if pawn is None:
            return
        now = time.time()
        if st['phase'] == 'attente':
            if now - st['t'] < 4.0:
                return
            st['phase'] = 'tp'
        if st['i'] >= len(st['essais']):
            st['fini'] = True
            json.dump({'date': time.strftime('%Y-%m-%d %H:%M'), 'resultats': st['res']}, open(SORTIE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).editor_request_end_play()
            return
        e = st['essais'][st['i']]
        if st['phase'] == 'tp':
            x, z = e['depart']
            h = unreal.SystemLibrary.line_trace_single(w, unreal.Vector(x * 100, z * 100, 100000), unreal.Vector(x * 100, z * 100, -5000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, [pawn], unreal.DrawDebugTrace.NONE, True).to_tuple()
            g = h[4].z if h[0] else 2000.0
            pawn.set_actor_location(unreal.Vector(x * 100, z * 100, g + 80), False, True)
            pawn.get_movement_component().stop_movement_immediately()
            st.update({'phase': 'pose', 't': now, 'k': 0, 'zmin': 1e9, 'zmax': -1e9, 'blocage': 0.0, 'dern': None})
            return
        loc = pawn.get_actor_location()
        pied = (loc.z - 32.0) / 100.0  # capsule : demi-hauteur 32 cm (rayon compris)
        if st['phase'] == 'pose':
            if now - st['t'] > 0.8:
                st.update({'phase': 'marche', 't': now})
            return
        st['zmin'] = min(st['zmin'], pied); st['zmax'] = max(st['zmax'], pied)
        tx, tz = e['cibles'][st['k']]
        dx, dz = tx - loc.x / 100.0, tz - loc.y / 100.0
        d = math.hypot(dx, dz)
        # blocage : moins de 5 cm parcourus en 1,5 s
        if st['dern'] is None or now - st['dern'][2] > 1.5:
            if st['dern'] is not None and math.hypot(loc.x / 100 - st['dern'][0], loc.y / 100 - st['dern'][1]) < 0.05:
                st['blocage'] += 1
            st['dern'] = (loc.x / 100, loc.y / 100, now)
        if d < 0.7:
            st['k'] += 1
            if st['k'] >= len(e['cibles']):
                ok = st['blocage'] == 0 and (e['h_fin'] is None or abs(pied - e['h_fin']) < 0.45)
                st['res'].append({'essai': e['nom'], 'ok': ok, 'duree_s': round(now - st['t'], 1), 'pied_fin_m': round(pied, 2), 'attendu_m': e['h_fin'], 'z_min_m': round(st['zmin'], 2), 'z_max_m': round(st['zmax'], 2), 'blocages': st['blocage']})
                st['i'] += 1; st['phase'] = 'tp'
            return
        longueur = sum(math.hypot(e['cibles'][k + 1][0] - e['cibles'][k][0], e['cibles'][k + 1][1] - e['cibles'][k][1]) for k in range(len(e['cibles']) - 1)) + 4
        if now - st['t'] > longueur / 2.6 * 2.0 + 6 or st['blocage'] >= 3:
            st['res'].append({'essai': e['nom'], 'ok': False, 'cible_atteinte': st['k'], 'cibles': len(e['cibles']), 'position': [round(loc.x / 100, 1), round(loc.y / 100, 1), round(pied, 2)], 'blocages': st['blocage'], 'duree_s': round(now - st['t'], 1)})
            st['i'] += 1; st['phase'] = 'tp'
            return
        pawn.add_movement_input(unreal.Vector(dx / d, dz / d, 0.0), 1.0, False)
    def tic_sur(dt):
        # une erreur arrête l'essai proprement (pas de journal inondé à chaque image)
        try:
            tic(dt)
        except Exception as ex:
            s = builtins._capy_etat_parcours; s['fini'] = True; s['erreur'] = str(ex)[:300]
            unreal.unregister_slate_post_tick_callback(builtins._capy_ph)
            unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).editor_request_end_play()
    builtins._capy_ph = unreal.register_slate_post_tick_callback(tic_sur)
    resultat = {'lance': len(st['essais'])}
else:
    st = getattr(builtins, '_capy_etat_parcours', None)
    if st and st['fini'] and getattr(builtins, '_capy_ph', None) is not None:
        unreal.unregister_slate_post_tick_callback(builtins._capy_ph); builtins._capy_ph = None
    resultat = {'en_cours': bool(st) and not st['fini'], 'i': st['i'] if st else None, 'n': len(st['essais']) if st else None, 'erreur': st.get('erreur') if st else None}
    if st and st['fini']:
        r = json.load(open(SORTIE, encoding='utf-8'))['resultats']
        resultat['reussis'] = sum(1 for q in r if q['ok']); resultat['echecs'] = [q for q in r if not q['ok']]
resultat
