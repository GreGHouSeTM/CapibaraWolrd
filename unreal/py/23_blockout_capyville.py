# U2 P0 : blockout jouable de Capyville (volumes gris, collisions, étiquettes 3D), posé d'après unreal/donnees/capyville_blockout.json
# (généré par node unreal/relief/capyville_u2.mjs ; altitudes absolues calculées sur le relief final, calque Capyville_Relief compris).
# Idempotent : tous les acteurs du blockout portent le tag « BO_U2 » et sont retirés puis reposés ; lanternes, caméras, départ et
# destinations sont déplacés (pas recréés). Après 18_nuit.py (qui pose les lanternes d'U1), toujours relancer ce script.
# Contenu : ouvrages (BO_*), place, rues (dalles sans collision : on marche sur le sol), escaliers (marches pleines à 0,15), ponts
# (tablier + garde-corps à 0,60), murs du torrent (parapet à 0,55), terrasse et murs ishigaki, tunnel des mille torii, portes, repères,
# vapeurs provisoires (colonnes translucides), 8 lanternes provisoires, caméras de preuve, départ, regions.json (destinations 1 et 2).
# Étiquettes : TextRenderActor tag « Etiquette » (touche E en jeu, option -sansetiquettes ; voir 10_graphes.py).
import json, math
D = json.load(open('C:/Users/greg7/Documents/CLAUDE/CapibaraWolrd/unreal/donnees/capyville_blockout.json', encoding='utf-8'))
AT = unreal.AssetToolsHelpers.get_asset_tools()
EAL = unreal.EditorAssetLibrary
MEL = unreal.MaterialEditingLibrary
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
SMS = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
DM = '/Game/Monde/Capyville/Blockout'
res = {'erreurs': []}
# ---------------------------------------------------------------- matériaux de blockout (couleurs plates, valeurs linéaires)
def mat(nom, base, rug=0.9, opacite=None, emissif=None):
    chemin = DM + '/' + nom
    if EAL.does_asset_exist(chemin):
        return unreal.load_asset(chemin)
    m = AT.create_asset(nom, DM, unreal.Material, unreal.MaterialFactoryNew())
    if opacite is not None:
        m.set_editor_property('blend_mode', unreal.BlendMode.BLEND_TRANSLUCENT)
        m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
    c = MEL.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, -600, 0)
    c.set_editor_property('constant', unreal.LinearColor(base[0], base[1], base[2], 1))
    MEL.connect_material_property(c, '', unreal.MaterialProperty.MP_EMISSIVE_COLOR if opacite is not None else unreal.MaterialProperty.MP_BASE_COLOR)
    if opacite is None:
        r = MEL.create_material_expression(m, unreal.MaterialExpressionConstant, -600, 200)
        r.set_editor_property('r', rug)
        MEL.connect_material_property(r, '', unreal.MaterialProperty.MP_ROUGHNESS)
    else:
        o = MEL.create_material_expression(m, unreal.MaterialExpressionConstant, -600, 200)
        o.set_editor_property('r', opacite)
        MEL.connect_material_property(o, '', unreal.MaterialProperty.MP_OPACITY)
    MEL.recompile_material(m)
    EAL.save_loaded_asset(m)
    return m
M = {
    'gris': mat('M_BO_Gris', (0.42, 0.42, 0.40)),        # murs des bâtiments : gris clair
    'toit': mat('M_BO_Toit', (0.10, 0.105, 0.115)),      # toits : gris anthracite
    'sacre': mat('M_BO_Sacre', (0.36, 0.10, 0.08)),      # torii, pagode : rouge éteint (la laque viendra en P2)
    'rue': mat('M_BO_Rue', (0.55, 0.53, 0.49), 0.8),     # dalles des rues et de la place
    'pierre': mat('M_BO_Pierre', (0.24, 0.24, 0.23)),    # murs de pierres sèches, marches, margelles
    'bois': mat('M_BO_Bois', (0.20, 0.14, 0.09)),        # ponts, roue, yatai
    'vegetal': mat('M_BO_Vegetal', (0.30, 0.13, 0.15)),  # couronne du Grand Cerisier (provisoire)
    'vapeur': mat('M_BO_Vapeur', (0.55, 0.55, 0.55), opacite=0.16),
}
# ---------------------------------------------------------------- maillages : cube, cylindre, toits importés (OBJ du dépôt)
CUBE = unreal.load_asset('/Engine/BasicShapes/Cube')
CYL = unreal.load_asset('/Engine/BasicShapes/Cylinder')
SPH = unreal.load_asset('/Engine/BasicShapes/Sphere')
TOITS = {}
for n in ('pignon', 'croupe', 'pyramide'):
    chemin = DM + '/SM_BO_Toit_' + n.capitalize()
    if not EAL.does_asset_exist(chemin):
        t = unreal.AssetImportTask()
        t.filename = 'C:/Users/greg7/Documents/CLAUDE/CapibaraWolrd/unreal/donnees/toit_%s.obj' % n
        t.destination_path = DM; t.destination_name = 'SM_BO_Toit_' + n.capitalize()
        t.automated = True; t.save = True; t.replace_existing = True
        AT.import_asset_tasks([t])
    sm = unreal.load_asset(chemin)
    if SMS.get_simple_collision_count(sm) == 0:
        SMS.add_simple_collisions(sm, unreal.ScriptCollisionShapeType.NDOP26)
        EAL.save_loaded_asset(sm)
    TOITS[n] = sm
# ---------------------------------------------------------------- retrait de l'ancien blockout
anciens = [a for a in EAS.get_all_level_actors() if unreal.Name('BO_U2') in a.tags]
res['retires'] = len(anciens)
if anciens:
    EAS.destroy_actors(anciens)
compte = {'volumes': 0, 'etiquettes': 0}
def V(x, z, h):
    return unreal.Vector(x * 100.0, z * 100.0, h * 100.0)
def acteur_mesh(label, sm, materiau, loc, rot, ech, collision=True, dossier='Blockout', ombre=True, cache=False):
    a = EAS.spawn_actor_from_class(unreal.StaticMeshActor, loc, rot)
    a.set_actor_label(label)
    c = a.static_mesh_component
    c.set_editor_property('mobility', unreal.ComponentMobility.STATIC)
    c.set_static_mesh(sm)
    c.set_material(0, materiau)
    c.set_collision_profile_name('BlockAll' if collision else 'NoCollision')
    c.set_editor_property('cast_shadow', ombre)
    a.set_actor_scale3d(unreal.Vector(*ech))
    a.set_folder_path('Capyville/' + dossier)
    a.set_editor_property('is_spatially_loaded', False)
    a.tags = [unreal.Name('BO_U2')]
    if cache:
        a.set_actor_hidden_in_game(True)
    compte['volumes'] += 1
    return a
def boite(label, x, z, h0, h1, w, d, lacet, materiau, collision=True, dossier='Blockout', ombre=True, tangage=0.0, roulis=0.0):
    # boîte de w (le long du lacet) × d (en travers) entre les altitudes h0 et h1 (au centre si incliné)
    return acteur_mesh(label, CUBE, materiau, V(x, z, (h0 + h1) / 2), unreal.Rotator(roll=roulis, pitch=tangage, yaw=lacet), (w, d, max(h1 - h0, 0.02)), collision, dossier, ombre)
def poutre(label, x0, z0, h0, x1, z1, h1, largeur, epaisseur, materiau, collision=True, dossier='Blockout'):
    # dalle inclinée de (x0,z0,h0) à (x1,z1,h1) : dessus aux altitudes données
    L = math.hypot(x1 - x0, z1 - z0); dh = h1 - h0
    lacet = math.degrees(math.atan2(z1 - z0, x1 - x0)); tang = math.degrees(math.atan2(dh, L))
    lg = math.hypot(L, dh)
    nx, nz = -math.sin(math.radians(tang)) * math.cos(math.radians(lacet)), -math.sin(math.radians(tang)) * math.sin(math.radians(lacet))
    cx, cz, ch = (x0 + x1) / 2, (z0 + z1) / 2, (h0 + h1) / 2 - epaisseur / 2 * math.cos(math.radians(tang))
    return acteur_mesh(label, CUBE, materiau, V(cx, cz, ch), unreal.Rotator(roll=0, pitch=tang, yaw=lacet), (lg, largeur, epaisseur), collision, dossier)
def etiquette(texte, x, z, h, taille=0.5):
    a = EAS.spawn_actor_from_class(unreal.TextRenderActor, V(x, z, h), unreal.Rotator(0, 0, 0))
    a.set_actor_label('Etiquette_' + texte[:40])
    c = a.text_render
    c.set_editor_property('text', unreal.Text(texte))
    c.set_editor_property('world_size', taille * 100.0)
    c.set_editor_property('horizontal_alignment', unreal.HorizTextAligment.EHTA_CENTER)
    c.set_editor_property('vertical_alignment', unreal.VerticalTextAligment.EVRTA_TEXT_BOTTOM)
    c.set_editor_property('text_render_color', unreal.Color(r=255, g=244, b=214, a=255))
    c.set_editor_property('cast_shadow', False)
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    a.set_folder_path('Capyville/Etiquettes')
    a.set_editor_property('is_spatially_loaded', False)
    a.tags = [unreal.Name('BO_U2'), unreal.Name('Etiquette')]
    compte['etiquettes'] += 1
    return a
def poteaux(label, x, z, sol, haut, w, d, lacet, cote=0.25, materiau=None):
    th = math.radians(lacet); ux, uz, vx, vz = math.cos(th), math.sin(th), -math.sin(th), math.cos(th)
    for i, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        px = x + ux * a * (w / 2 - 0.2) + vx * b * (d / 2 - 0.2); pz = z + uz * a * (w / 2 - 0.2) + vz * b * (d / 2 - 0.2)
        boite('%s_Poteau%d' % (label, i + 1), px, pz, sol - 0.3, haut, cote, cote, lacet, materiau or M['bois'])
def toit(label, forme, x, z, base, w, d, lacet, pente=0.32, debord=0.6, materiau=None):
    W, Dd = w + 2 * debord, d + 2 * debord
    if forme == 'auvent':
        return boite(label + '_Toit', x, z, base, base + 0.18, W, Dd, lacet, materiau or M['toit'], tangage=0, roulis=8)
    sm = TOITS['pyramide' if forme == 'pyramide' else ('croupe' if forme in ('croupe', 'chaume') else 'pignon')]
    hauteur = (0.55 if forme == 'chaume' else pente) * min(W, Dd) + (0 if forme != 'pyramide' else 0.3 * min(W, Dd))
    # faîte parallèle au plus grand côté
    lac, ew, ed = (lacet, W, Dd) if W >= Dd else (lacet + 90, Dd, W)
    return acteur_mesh(label + '_Toit', sm, materiau or M['toit'], V(x, z, base - 0.02), unreal.Rotator(0, 0, lac), (ew, ed, hauteur), True)
# ---------------------------------------------------------------- ouvrages
for o in D['ouvrages']:
    lab, x, z, w, d, lac = o['acteur'], o['x'], o['z'], o['w'], o['d'], o['lacet']
    sol, top = o['sol'], o['solMax'] + o['murs']
    haut_etiq = top + 0.32 * min(w, d) + 1.6
    t = o['type']
    if t == 'pagode':
        b = sol
        for i in range(5):
            s = 8.0 * (1 - 0.09 * i)
            boite('%s_Etage%d' % (lab, i + 1), x, z, b - (0.3 if i == 0 else 0), b + 3.2, s, s, lac, M['sacre'])
            boite('%s_Toit%d' % (lab, i + 1), x, z, b + 3.2, b + 3.7, s + 2.8, s + 2.8, lac, M['toit'])
            b += 4.2
        acteur_mesh(lab + '_Pointe', TOITS['pyramide'], M['toit'], V(x, z, b - 0.5), unreal.Rotator(0, 0, lac), (5.0, 5.0, 1.6), True)
        acteur_mesh(lab + '_Sorin', CYL, M['pierre'], V(x, z, b + 3.0), unreal.Rotator(0, 0, 0), (0.35, 0.35, 6.0), True)
        haut_etiq = b + 6.8
    elif o['id'] == 'belvedere':
        boite(lab + '_Socle', x, z, o['solSocle'], o['socle'], 7.0, 7.0, lac, M['pierre'])
        poteaux(lab, x, z, o['socle'] + 0.3, o['socle'] + 2.6, 4.0, 4.0, lac)
        toit(lab, 'croupe', x, z, o['socle'] + 2.6, 4.0, 4.0, lac)
        haut_etiq = o['socle'] + 5.5
    elif o['genre'] == 'ouvert':
        hp = {'azumaya': 2.6, 'shoro': 3.6, 'temizuya': 2.4, 'puits': 2.3, 'yatai': 2.2, 'ashiyu': 2.3}.get(t, 2.5)
        poteaux(lab, x, z, sol, sol + hp, w, d, lac)
        toit(lab, 'auvent' if t in ('yatai', 'ashiyu') else ('pignon' if t in ('puits', 'temizuya') else 'croupe'), x, z, sol + hp, w, d, lac, debord=0.4)
        if t == 'shoro':
            acteur_mesh(lab + '_Cloche', CYL, M['pierre'], V(x, z, sol + 2.2), unreal.Rotator(0, 0, 0), (0.8, 0.8, 1.1), False)
        if t == 'puits':
            acteur_mesh(lab + '_Margelle', CYL, M['pierre'], V(x, z, sol + 0.275 - 0.15), unreal.Rotator(0, 0, 0), (1.8, 1.8, 0.85), True)  # margelle à 0,55
        if t == 'yatai':
            boite(lab + '_Comptoir', x, z, sol - 0.2, sol + 0.80, w, d * 0.6, lac, M['bois'])  # comptoir à 0,80
        if t == 'ashiyu':
            th = math.radians(lac)
            for i, (a, b, ww, dd) in enumerate(((0, -1, w, 0.3), (0, 1, w, 0.3), (-1, 0, 0.3, d), (1, 0, 0.3, d))):
                px = x + math.cos(th) * a * (w / 2 - 0.15) - math.sin(th) * b * (d / 2 - 0.15); pz = z + math.sin(th) * a * (w / 2 - 0.15) + math.cos(th) * b * (d / 2 - 0.15)
                boite('%s_Bord%d' % (lab, i + 1), px, pz, sol - 0.2, sol + 0.35, ww, dd, lac, M['pierre'])  # assise à 0,35
        haut_etiq = sol + hp + 1.8
    else:
        boite(lab, x, z, sol - 0.3, top, w, d, lac, M['gris'])
        toit(lab, o['toit'], x, z, top, w, d, lac)
        if t == 'sento':
            pass
    etiquette(o['nom'], x, z, haut_etiq)
res['ouvrages'] = len(D['ouvrages'])
# roue du moulin, bief
R = D['relief']['roue']
acteur_mesh('BO_Moulin_Roue', CYL, M['bois'], V(R['x'], R['z'], R['centre']), unreal.Rotator(roll=0, pitch=90, yaw=0), (R['diametre'], R['diametre'], R['largeur']), True)
boite('BO_Moulin_Bief', R['x'], R['z'] - 8.0, 16.75, 17.15, 1.2, 11.0, 90, M['bois'])
etiquette('Roue de poitrine (5,5 m) et bief', R['x'] + 2.5, R['z'], R['centre'] + 4.2)
# ---------------------------------------------------------------- place, rues
P = D['place']
boite('BO_Place_Centre', 0, 0, P['h'] - 0.2, P['h'], 2 * P['demiX'] - 2 * P['pan'], 2 * P['demiZ'], 0, M['rue'], collision=False, dossier='Blockout/Rues')
boite('BO_Place_Ouest', -P['demiX'] + P['pan'] / 2, 0, P['h'] - 0.2, P['h'], P['pan'], 2 * P['demiZ'] - 2 * P['pan'], 0, M['rue'], collision=False, dossier='Blockout/Rues')
boite('BO_Place_Est', P['demiX'] - P['pan'] / 2, 0, P['h'] - 0.2, P['h'], P['pan'], 2 * P['demiZ'] - 2 * P['pan'], 0, M['rue'], collision=False, dossier='Blockout/Rues')
etiquette('Place du Grand Cerisier', 6, 8, P['h'] + 2.2, 0.6)
vu = set()
for i, dl in enumerate(D['dalles']):
    poutre('BO_Rue_%s_%03d' % (dl['rue'], i), dl['x0'], dl['z0'], dl['h0'], dl['x1'], dl['z1'], dl['h1'], dl['largeur'], 0.2, M['rue'], collision=False, dossier='Blockout/Rues')
    if dl['rue'] not in vu and dl['rue'] not in ('tour-etang',):
        vu.add(dl['rue'])
noms_rues = {'grand-rue': 'Grand-Rue', 'rue-col': 'Rue du Col', 'rue-levant': 'Rue du Levant', 'rue-yuzus': 'Rue des Yuzus', 'rue-etang': "Rue de l'Étang", 'rue-cedres': 'Rue des Cèdres',
             'rue-bains': 'Promenade des Bains', 'quai-ryokan': 'Quai du Grand Ryokan', 'ruelle-vapeur': 'Ruelle de la Vapeur', 'ruelle-lanternes': 'Ruelle des Lanternes',
             'chemin-moulin': 'Chemin du Moulin', 'tour-etang': "Tour de l'étang", 'raccord-sud': 'Chemin du Sud', 'sando': 'Allée du sanctuaire (sandō)'}
par_rue = {}
for dl in D['dalles']:
    par_rue.setdefault(dl['rue'], []).append(dl)
for rid, l in par_rue.items():
    if rid in noms_rues:
        m = l[len(l) // 2]
        etiquette(noms_rues[rid], (m['x0'] + m['x1']) / 2, (m['z0'] + m['z1']) / 2, max(m['h0'], m['h1']) + 2.6, 0.45)
# ---------------------------------------------------------------- escaliers (marches pleines jusqu'au sol, collision : le capybara monte 0,15 sans sauter)
for e in D['escaliers']:
    lac = math.degrees(math.atan2(e['dir'][1], e['dir'][0]))
    for k, m in enumerate(e['marches']):
        long = m['s1'] - m['s0']
        boite('BO_Esc_%s_%03d' % (e['id'], k + 1), m['x'], m['z'], min(m['sol'], m['h'] - 0.15) - 0.3, m['h'], long, e['largeur'], lac, M['pierre'], dossier='Blockout/Escaliers')
    mid = e['marches'][len(e['marches']) // 2]
    etiquette('%s (%d marches de %s)' % (e['nom'], e['n'], ('%.2f' % e['contremarche']).replace('.', ',')), mid['x'], mid['z'], mid['h'] + 2.2, 0.4)
for p in D['plateformes']:
    boite('BO_PalierMilleTorii', (p['x0'] + p['x1']) / 2, (p['z0'] + p['z1']) / 2, p['sol'], p['h'], p['x1'] - p['x0'], p['z1'] - p['z0'], 0, M['pierre'], dossier='Blockout/Escaliers')
for i, m in enumerate(D['murs_terrasse']):
    L = math.hypot(m['x1'] - m['x0'], m['z1'] - m['z0'])
    boite('BO_Ishigaki_%02d' % i, (m['x0'] + m['x1']) / 2, (m['z0'] + m['z1']) / 2, m['bas'], m['haut'], L, m['epaisseur'], math.degrees(math.atan2(m['z1'] - m['z0'], m['x1'] - m['x0'])), M['pierre'], dossier='Blockout/Sanctuaire')
# tunnel des mille torii
for i, t in enumerate(D['tunnel']):
    for c, s in (('G', -1), ('D', 1)):
        boite('BO_ToriiTunnel_%02d_%s' % (i + 1, c), t['x'] + 1.55 * s, t['z'], t['sol'] - 1.0, t['h'] + 3.2, 0.22, 0.22, 0, M['sacre'], dossier='Blockout/Sanctuaire')
    boite('BO_ToriiTunnel_%02d_Kasagi' % (i + 1), t['x'], t['z'], t['h'] + 3.2, t['h'] + 3.45, 3.8, 0.25, 0, M['sacre'], collision=False, dossier='Blockout/Sanctuaire')
    boite('BO_ToriiTunnel_%02d_Nuki' % (i + 1), t['x'], t['z'], t['h'] + 2.7, t['h'] + 2.85, 3.3, 0.15, 0, M['sacre'], collision=False, dossier='Blockout/Sanctuaire')
# ---------------------------------------------------------------- torii, portes
def torii(label, x, z, sol, h, lacet_rue, nom):
    ecart = max(h * 0.75, 2.4) / 2
    th = math.radians(lacet_rue + 90)
    for c, s in (('G', -1), ('D', 1)):
        boite('%s_%s' % (label, c), x + math.cos(th) * ecart * s, z + math.sin(th) * ecart * s, sol - 0.3, sol + h, h * 0.06, h * 0.06, 0, M['sacre'], dossier='Blockout/Torii')
    boite(label + '_Kasagi', x, z, sol + h, sol + h + h * 0.05, 2 * ecart + h * 0.35, h * 0.07, lacet_rue + 90, M['sacre'], collision=False, dossier='Blockout/Torii')
    boite(label + '_Nuki', x, z, sol + h * 0.8, sol + h * 0.84, 2 * ecart + h * 0.1, h * 0.05, lacet_rue + 90, M['sacre'], collision=False, dossier='Blockout/Torii')
    etiquette(nom, x, z, sol + h + 1.4, 0.45)
for t in D['torii']:
    torii('BO_Torii_' + t['id'].replace('-', ''), t['x'], t['z'], t['sol'], t['h'], t['lacet'], t['nom'])
for p in D['portes']:
    lab = p['acteur']
    if p['genre'] == 'torii':
        torii(lab, p['x'], p['z'], p['sol'], 9.0, p['lacet'], p['nom'] + ' (9 m)')
        continue
    th = math.radians(p['lacet'] + 90); e = p['largeur'] / 2 + 0.4
    for c, s in (('G', -1), ('D', 1)):
        px, pz = p['x'] + math.cos(th) * e * s, p['z'] + math.sin(th) * e * s
        if p['genre'] == 'lanternes':
            boite('%s_Lanterne%s' % (lab, c), px, pz, p['sol'] - 0.3, p['sol'] + 2.4, 0.9, 0.9, p['lacet'], M['pierre'], dossier='Blockout/Portes')
        else:
            boite('%s_Pilier%s' % (lab, c), px, pz, p['sol'] - 0.3, p['sol'] + 3.2, 0.35, 0.35, p['lacet'], M['bois'], dossier='Blockout/Portes')
    if p['genre'] != 'lanternes':
        boite(lab + '_Toit', p['x'], p['z'], p['sol'] + 3.2, p['sol'] + 3.6, 1.6, 2 * e + 1.4, p['lacet'], M['toit'], collision=False, dossier='Blockout/Portes')
    etiquette(p['nom'], p['x'], p['z'], p['sol'] + 5.0, 0.5)
# ---------------------------------------------------------------- ponts
for p in D['ponts']:
    lab = p['acteur']; (ax, az), (bx, bz) = p['a'], p['b']
    lac = math.degrees(math.atan2(bz - az, bx - ax)); L = math.hypot(bx - ax, bz - az)
    ux, uz = (bx - ax) / L, (bz - az) / L
    if p['genre'] == 'gue':
        for k, (px, pz) in enumerate(p['pierres']):
            boite('%s_Pierre%d' % (lab, k + 1), px, pz, p['eau'] - 1.2, p['eau'] + 0.15, p['pas_pierres'] - 0.2, 1.1, lac, M['pierre'], dossier='Blockout/Ponts')
    elif p['genre'] == 'dalle':
        boite(lab, (ax + bx) / 2, (az + bz) / 2, p['eau'] - 0.2, p['eau'] + 0.2, L + 1.0, p['largeur'], lac, M['pierre'], dossier='Blockout/Ponts')
    elif p['id'] == 'zigzag':
        pts = [(ax, az), (-148, 84), (-153, 80.5), (bx, bz)]
        for k in range(3):
            (x0, z0), (x1, z1) = pts[k], pts[k + 1]
            h0 = max(12.75, p['ha'] + (p['hb'] - p['ha']) * k / 3); h1 = max(12.75, p['ha'] + (p['hb'] - p['ha']) * (k + 1) / 3)
            poutre('%s_Planche%d' % (lab, k + 1), x0, z0, h0, x1, z1, h1, p['largeur'] + 0.2, 0.25, M['bois'], dossier='Blockout/Ponts')
    else:
        hm = (p['ha'] + p['hb']) / 2 + p['fleche']
        mx, mz = (ax + bx) / 2, (az + bz) / 2
        poutre(lab + '_Tablier1', ax, az, p['ha'], mx, mz, hm, p['largeur'], 0.35, M['bois'], dossier='Blockout/Ponts')
        poutre(lab + '_Tablier2', mx, mz, hm, bx, bz, p['hb'], p['largeur'], 0.35, M['bois'], dossier='Blockout/Ponts')
        for c, s in (('G', -1), ('D', 1)):
            ox, oz = -uz * (p['largeur'] / 2 - 0.06) * s, ux * (p['largeur'] / 2 - 0.06) * s
            poutre('%s_GardeCorps%s1' % (lab, c), ax + ox, az + oz, p['ha'] + 0.60, mx + ox, mz + oz, hm + 0.60, 0.12, 0.60, M['bois'], dossier='Blockout/Ponts')
            poutre('%s_GardeCorps%s2' % (lab, c), mx + ox, mz + oz, hm + 0.60, bx + ox, bz + oz, p['hb'] + 0.60, 0.12, 0.60, M['bois'], dossier='Blockout/Ponts')
    hl = max(p.get('ha', 0), p.get('hb', 0), p.get('eau', 0)) + (p.get('fleche', 0) or 0)
    etiquette(p['nom'], (ax + bx) / 2, (az + bz) / 2, hl + 2.0, 0.45)
# ---------------------------------------------------------------- murs du torrent (pierres sèches, parapet à 0,55 au-dessus du quai)
for i, m in enumerate(D['murs_torrent']):
    L = math.hypot(m['x1'] - m['x0'], m['z1'] - m['z0'])
    boite('BO_MurTorrent_%03d' % i, (m['x0'] + m['x1']) / 2, (m['z0'] + m['z1']) / 2, m['bas'], m['haut'], L + 0.3, m['epaisseur'], math.degrees(math.atan2(m['z1'] - m['z0'], m['x1'] - m['x0'])), M['pierre'], dossier='Blockout/Torrent')
# ---------------------------------------------------------------- éléments de l'eau chaude et repères
Rl = D['relief']
Y = Rl['yubatake']; ymid = ((Y['x0'] + Y['x1']) / 2, (Y['z0'] + Y['z1']) / 2)
hr = 18.0
for i, (x0, z0, x1, z1) in enumerate(((Y['x0'], Y['z0'], Y['x1'], Y['z0']), (Y['x1'], Y['z0'], Y['x1'], Y['z1']), (Y['x0'], Y['z1'], 44.1, Y['z1']), (45.9, Y['z1'], Y['x1'], Y['z1']), (Y['x0'], Y['z1'], Y['x0'], Y['z0']))):
    L = math.hypot(x1 - x0, z1 - z0); lc = math.degrees(math.atan2(z1 - z0, x1 - x0))
    boite('BO_Yubatake_Barriere%d' % (i + 1), (x0 + x1) / 2, (z0 + z1) / 2, Y['sol'], hr + 0.55, L + 0.3, 0.3, lc, M['pierre'], dossier='Blockout/Bains')  # barrière à 0,55
for k in range(7):
    zc = Y['z0'] + 0.9 + k * 1.0
    boite('BO_Yubatake_Canal%d' % (k + 1), 36.5, zc, Y['sol'] - 0.1, 18.3 - k * 0.333, 13.0, 0.6, 0, M['bois'], dossier='Blockout/Bains')
SMr = Rl['source_mere']
for k in range(8):
    a = k * math.pi / 4
    boite('BO_SourceMere_Margelle%d' % (k + 1), SMr['x'] + math.cos(a) * 1.85, SMr['z'] + math.sin(a) * 1.85, SMr['fond'], 18.55, 1.5, 0.35, math.degrees(a) + 90, M['pierre'], dossier='Blockout/Bains')
RT = Rl['rotenburo']
for k in range(16):
    a = k * math.pi / 8
    if abs(math.degrees(a) - 180) > 10:  # ouverture du bord pour l'escalier d'entrée (ouest) ; la banquette fait tout le tour
        boite('BO_Rotenburo_Bord%02d' % (k + 1), RT['x'] + math.cos(a) * 9.0, RT['z'] + math.sin(a) * 9.0, RT['fosse'] - 0.1, 18.15, 3.6, 0.7, math.degrees(a) + 90, M['pierre'], dossier='Blockout/Bains')
    boite('BO_Rotenburo_Banquette%02d' % (k + 1), RT['x'] + math.cos(a) * 7.4, RT['z'] + math.sin(a) * 7.4, RT['fosse'] - 0.1, RT['banquette'], 3.0, 2.2, math.degrees(a) + 90, M['pierre'], dossier='Blockout/Bains')
es = [e for e in D['escaliers'] if e['id'] == 'rotenburo'][0]  # palier en haut de l'escalier (le sol du maillage plonge vers le bassin)
boite('BO_Rotenburo_Palier', es['haut'][0] + es['dir'][0] * 1.0, es['haut'][1] + es['dir'][1] * 1.0, 16.8, es['hHaut'], 2.0, 1.8, 0, M['pierre'], dossier='Blockout/Bains')
boite('BO_Rotenburo_Deversoir', RT['x'] + 9.6, RT['z'] - 1.5, 16.0, 17.45, 1.2, 1.0, 0, M['pierre'], dossier='Blockout/Bains')
etiquette('Déversoir fumant (chute de 2,5 m)', RT['x'] + 10, RT['z'] - 1.5, 19.5, 0.35)
for r in D['reperes']:
    lab = r['acteur']
    if r['id'] == 'cerisier':
        acteur_mesh(lab + '_Tronc', CYL, M['bois'], V(r['x'], r['z'], r['sol'] + 2.0), unreal.Rotator(0, 0, 0), (0.9, 0.9, 4.6), True)
        acteur_mesh(lab + '_Couronne', SPH, M['vegetal'], V(r['x'], r['z'], r['sol'] + 8.5), unreal.Rotator(0, 0, 0), (13.0, 13.0, 9.0), False)
    elif r['id'] == 'panneau':
        boite(lab, r['x'], r['z'], r['sol'] - 0.3, r['sol'] + r['h'], 0.15, 0.15, 0, M['bois'])
        boite(lab + '_Fleches', r['x'], r['z'], r['sol'] + 1.6, r['sol'] + 1.9, 1.2, 0.05, 30, M['bois'], collision=False)
    elif r['id'] == 'cheminee':
        acteur_mesh(lab, CYL, M['pierre'], V(r['x'], r['z'], r['sol'] + r['h'] / 2), unreal.Rotator(0, 0, 0), (1.2, 1.2, r['h']), True)
    elif r['id'] == 'source-yuzawa':
        boite(lab + '_Jizo', r['x'] + 2.5, r['z'] + 1, r['sol'] - 0.3, r['sol'] + 0.9, 0.5, 0.4, 0, M['pierre'])
    elif r['id'] == 'perte':
        acteur_mesh(lab + '_Grille', CYL, M['pierre'], V(r['x'], r['z'], 12.2), unreal.Rotator(0, 0, 0), (3.2, 3.2, 0.25), False)
    etiquette(r['nom'], r['x'], r['z'], r['sol'] + r['h'] + 1.6 if r['id'] not in ('cerisier',) else r['sol'] + 14.5, 0.5)
# vapeurs et fumée provisoires : colonnes translucides (Niagara en P5)
for i, v in enumerate(D['vapeurs']):
    acteur_mesh('BO_Vapeur_%02d' % (i + 1), CYL, M['vapeur'], V(v['x'], v['z'], v['sol'] + v['h'] / 2), unreal.Rotator(0, 0, 0), (2.2 if not v.get('fumee') else 1.4, 2.2 if not v.get('fumee') else 1.4, v['h']), False, 'Blockout/Vapeur', ombre=False)
etiquette('Vapeur (provisoire)', D['vapeurs'][0]['x'], D['vapeurs'][0]['z'], D['vapeurs'][0]['sol'] + D['vapeurs'][0]['h'] + 1.0, 0.4)
# ---------------------------------------------------------------- lanternes provisoires d'U1, replacées (5) + 3 (même modèle que 18_nuit.py)
DL = '/Game/Monde/Lumiere/'
M_PAPIER, M_BOISL = unreal.load_asset(DL + 'M_Lanterne_Papier'), unreal.load_asset(DL + 'M_Lanterne_Bois')
CONE = unreal.load_asset('/Engine/BasicShapes/Cone')
def trouve(label):
    for a in EAS.get_all_level_actors():
        if a.get_actor_label() == label:
            return a
    return None
def place(label, cls, loc, rot=unreal.Rotator(0, 0, 0)):
    a = trouve(label)
    if a is None:
        a = EAS.spawn_actor_from_class(cls, loc, rot)
        a.set_actor_label(label)
    a.modify()
    a.set_actor_location(loc, False, False)
    a.set_actor_rotation(rot, False)
    return a
def mesh_l(label, sm, m, loc, ech, ombre=True):
    a = place(label, unreal.StaticMeshActor, loc)
    c = a.static_mesh_component
    c.set_editor_property('mobility', unreal.ComponentMobility.STATIC)
    c.set_static_mesh(sm); c.set_material(0, m)
    c.set_editor_property('cast_shadow', ombre)
    c.set_collision_profile_name('BlockAll' if ombre else 'NoCollision')
    a.set_actor_scale3d(unreal.Vector(*ech)); a.set_folder_path('Monde/Lanternes'); a.set_editor_property('is_spatially_loaded', False)
    return a
for i, l in enumerate(D['lanternes'], 1):
    X, Y_, g = l['x'] * 100, l['z'] * 100, l['sol'] * 100
    ox, oy = l['versX'] * 45.0, l['versZ'] * 45.0
    mesh_l('Lanterne_%d_Poteau' % i, CYL, M_BOISL, unreal.Vector(X, Y_, g + 125), (0.1, 0.1, 2.5))
    po = mesh_l('Lanterne_%d_Potence' % i, CUBE, M_BOISL, unreal.Vector(X + ox / 2, Y_ + oy / 2, g + 245), (0.52, 0.05, 0.05), ombre=False)
    po.set_actor_rotation(unreal.Rotator(0, 0, math.degrees(math.atan2(oy, ox))), False)
    mesh_l('Lanterne_%d_Papier' % i, CUBE, M_PAPIER, unreal.Vector(X + ox, Y_ + oy, g + 212), (0.24, 0.24, 0.32), ombre=False)
    mesh_l('Lanterne_%d_Toit' % i, CONE, M_BOISL, unreal.Vector(X + ox, Y_ + oy, g + 236), (0.34, 0.34, 0.14), ombre=False)
    li = place('Lanterne_%d_Lumiere' % i, unreal.PointLight, unreal.Vector(X + ox, Y_ + oy, g + 205))
    lc = li.point_light_component
    lc.set_editor_property('mobility', unreal.ComponentMobility.MOVABLE)
    lc.set_editor_property('intensity_units', unreal.LightUnits.CANDELAS)
    lc.set_editor_property('intensity', 0.0)
    lc.set_editor_property('use_temperature', True); lc.set_editor_property('temperature', 2700.0)
    lc.set_editor_property('attenuation_radius', 750.0); lc.set_editor_property('source_radius', 12.0)
    lc.set_editor_property('volumetric_scattering_intensity', 4.0); lc.set_editor_property('cast_shadows', True)
    li.tags = [unreal.Name('Lanterne')]
    li.set_folder_path('Monde/Lanternes'); li.set_editor_property('is_spatially_loaded', False)
res['lanternes'] = len(D['lanternes'])
# ---------------------------------------------------------------- caméras (étiquette = tag), départ du joueur, destinations
for c in D['cameras']:
    a = place(c['id'], unreal.CameraActor, V(c['x'], c['z'], c['h']), unreal.Rotator(roll=0, pitch=c['tangage'], yaw=c['lacet']))
    a.camera_component.set_editor_property('field_of_view', float(c['fov']))
    a.camera_component.set_editor_property('constrain_aspect_ratio', False)
    a.tags = [unreal.Name(c['id'])]
    a.set_folder_path('Monde/Cameras'); a.set_editor_property('is_spatially_loaded', False)
dp = D['depart']
ps = [a for a in EAS.get_all_level_actors() if isinstance(a, unreal.PlayerStart)][0]
ps.modify(); ps.set_actor_location(V(dp['x'], dp['z'], dp['h'] + 0.95), False, False); ps.set_actor_rotation(unreal.Rotator(0, 0, dp['lacet']), False)
RJ = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/Sources/relief/regions.json'
reg = json.load(open(RJ, encoding='utf-8'))
for r in D['regions']:
    for q in reg:
        if q['id'] == r['id']:
            q.update({'nom': r['nom'], 'x': r['x'], 'z': r['z'], 'h': r['h'], 'ue': [r['x'] * 100, r['z'] * 100, round(r['h'] * 100)]})
json.dump(reg, open(RJ, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# ---------------------------------------------------------------- variable de l'interrupteur des étiquettes (le graphe est écrit par 10_graphes.py, dans un autre appel)
B = unreal.BlueprintEditorLibrary
bp = unreal.load_asset('/Game/Monde/Personnage/BP_CapyProvisoire')
if 'EtiquettesCachees' not in [str(n) for n in B.list_member_variable_names(bp)]:
    B.add_member_variable(bp, 'EtiquettesCachees', B.get_basic_type_by_name('bool'))
    B.compile_blueprint(bp)
    EAL.save_loaded_asset(bp)
res.update(compte)
unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
res
