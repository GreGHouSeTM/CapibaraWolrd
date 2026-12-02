# U1, nuit lisible et nom de région (2026-12-01). À lancer APRÈS 18_nuit.py et une sauvegarde (appel séparé : voir l'en-tête de 18).
# ARGS : [] écrit les deux graphes ; ['apercu'] écrit seulement les DSL dans Saved/ (relecture sans écriture).
#
# 1. BP_AmbianceJN (acteur « Ambiance ») : bascule jour ↔ nuit, touche N, transition douce de 4 s (Mix suit Cible à vitesse constante
#    0,25/s, adouci par FInterpEaseInOut). Chaque image où Mix change : soleil → lune (cap, élévation, intensité en échelle logarithmique,
#    couleur), Sky Light, brume (densité, inscattering, inscattering directionnel, brouillard volumétrique allumé la nuit seulement),
#    poids du volume Etalonnage_Nuit (exposition bornée, étalonnage), lanternes (tag Lanterne, 0 → N cd), MPC_Ambiance.Nuit (verre des
#    lanternes). Option de ligne de commande -nuit : la nuit tombe dès le début (mesures et captures).
#    Toutes les valeurs viennent de Sources/ambiances.json, écrit par 07_lumiere.py : une seule source pour l'éditeur et le jeu.
# 2. BP_HUDMonde : nom de la région où l'on entre, en fondu (0,6 s d'apparition, ~2 s lisible, 0,9 s de disparition), centré au tiers
#    haut, petite ligne du pays au-dessus et filet en dessous ; régions = disques (coordonnées du jeu), première correspondance gagnante ;
#    l'arête de l'Aurore exige une altitude > 180 m (sinon c'est la vallée de la Brèche en contrebas). Aide en haut à gauche pendant
#    20 s seulement ; -sansaide la masque (captures de revue) ; -nomregion=<s> retarde la détection (capture du nom).
#    Pas de PrintString (visible en Development, supprimé en Shipping) : le nom passe par le HUD dans les deux cas.
# Les noms de nœuds ont été vérifiés avec l'outil Schema (2026-12-01) avant la première écriture.
import json
R = 'C:/Users/greg7/Documents/CLAUDE/CapyWorld-UE/'
AMB = json.load(open(R + 'Sources/ambiances.json', encoding='utf-8'))
J, N = AMB['jour'], AMB['nuit']
LANTERNE_CD = float(N.get('lanterne_cd', 40.0))
def col255(c):
    return '(struct :`R` %.4f :`G` %.4f :`B` %.4f :`A` 1.0)' % tuple(v / 255.0 for v in c)
def collin(c):
    return '(struct :`R` %.4f :`G` %.4f :`B` %.4f :`A` 1.0)' % tuple(c)
ratio = N['lumiere'] / J['lumiere']
DSL_AMB = r'''
(event `self.ReceiveBeginPlay`
  (if (`KismetSystemLibrary.ParseParam` (`KismetSystemLibrary.GetCommandLine`) "nuit")
    (set `self.Cible` 1.0)))
(event `self.ReceiveTick` (params (DeltaSeconds))
  (bind pc (`GameplayStatics.GetPlayerController` 0))
  (if (`PlayerController.WasInputKeyJustPressed` pc (struct :`KeyName` "N"))
    (set `self.Cible` (- 1.0 (`self.Cible`))))
  (bind m (`KismetMathLibrary.FInterpTo_Constant` (`self.Mix`) (`self.Cible`) DeltaSeconds 0.25))
  (if (!= m (`self.Mix`))
    (set `self.Mix` m)
    (bind s (`KismetMathLibrary.FInterpEaseInOut` 0.0 1.0 m 2.0))
    (bind sa (`GameplayStatics.GetActorOfClass` "/Script/Engine.DirectionalLight"))
    (bind (sun _o1) (cast `DirectionalLight` sa :!pure true))
    (bind slc (`Light.LightComponent` sun))
    (`LightComponent.SetIntensity` :`self` slc :`NewIntensity` (* %(lj).4f (`KismetMathLibrary.MultiplyMultiply_FloatFloat` %(ratio).5f s)))
    (`LightComponent.SetLightColor` :`self` slc :`NewLightColor` (`KismetMathLibrary.LinearColorLerp` %(cj)s %(cn)s s) :`bSRGB` true)
    (`Actor.K2_SetActorRotation` :`self` sun :`NewRotation` (`KismetMathLibrary.RLerp` (struct :`Pitch` %(hj).2f :`Yaw` %(kj).2f) (struct :`Pitch` %(hn).2f :`Yaw` %(kn).2f) s true) :`bTeleportPhysics` false)
    (bind ka (`GameplayStatics.GetActorOfClass` "/Script/Engine.SkyLight"))
    (bind (sky _o2) (cast `SkyLight` ka :!pure true))
    (`SkyLightComponent.SetIntensity` :`self` (`SkyLight.LightComponent` sky) :`NewIntensity` (`KismetMathLibrary.Lerp` %(sj).4f %(sn).4f s))
    (bind aa (`GameplayStatics.GetActorOfClass` "/Script/Engine.SkyAtmosphere"))
    (bind (atm _o6) (cast `SkyAtmosphere` aa :!pure true))
    (`SkyAtmosphereComponent.SetSkyLuminanceFactor` :`self` (`SkyAtmosphere.SkyAtmosphereComponent` atm) :`NewValue` (`KismetMathLibrary.LinearColorLerp` %(lj_)s %(ln_)s s))
    (bind fa (`GameplayStatics.GetActorOfClass` "/Script/Engine.ExponentialHeightFog"))
    (bind (fog _o3) (cast `ExponentialHeightFog` fa :!pure true))
    (bind fc (`ExponentialHeightFog.Component` fog))
    (`ExponentialHeightFogComponent.SetVolumetricFog` :`self` fc :`bNewValue` (> s 0.02))
    (`ExponentialHeightFogComponent.SetFogInscatteringColor` :`self` fc :`Value` (`KismetMathLibrary.LinearColorLerp` %(bj)s %(bn)s s))
    (`ExponentialHeightFogComponent.SetDirectionalInscatteringColor` :`self` fc :`Value` (`KismetMathLibrary.LinearColorLerp` %(dj)s %(dn)s s))
    (`ExponentialHeightFogComponent.SetFogDensity` :`self` fc :`Value` (`KismetMathLibrary.Lerp` %(fj).5f %(fn).5f s))
    (bind pps (`GameplayStatics.GetAllActorsWithTag` "Etalonnage_Nuit"))
    (for p pps
      (bind (ppv _o4) (cast `PostProcessVolume` p :!pure true))
      (set `PostProcessVolume.BlendWeight` :`self` ppv :`BlendWeight` s))
    (bind ls (`GameplayStatics.GetAllActorsWithTag` "Lanterne"))
    (for l ls
      (bind (pl _o5) (cast `PointLight` l :!pure true))
      (`LightComponent.SetIntensity` :`self` (`PointLight.PointLightComponent` pl) :`NewIntensity` (* %(cd).2f s)))
    (`KismetMaterialLibrary.SetScalarParameterValue` "/Game/Monde/Lumiere/MPC_Ambiance.MPC_Ambiance" "Nuit" s)))
''' % dict(lj=J['lumiere'], ratio=ratio, cj=col255(J['couleur']), cn=col255(N['couleur']), hj=J['haut'], kj=J['cap'], hn=N['haut'], kn=N['cap'],
           sj=J.get('ciel', 1.0), sn=N.get('ciel', 1.0), bj=collin(J['brume_couleur']), bn=collin(N['brume_couleur']),
           dj=collin(J['brume_dir']), dn=collin(N['brume_dir']), fj=J['brume'], fn=N['brume'], cd=LANTERNE_CD,
           lj_=collin(J.get('ciel_lum', [1, 1, 1])), ln_=collin(N.get('ciel_lum', [1, 1, 1])))

# ---------------------------------------------------------------- régions (coordonnées du jeu en m : x est, z sud ; rayon en m)
GIVRE, COURONNE = 'Pays du Givre', 'Pays de la Couronne'
REGIONS = [
    ("Sommet de l'Aurore", GIVRE, [(-2300, 520, 230)], None),
    ('Crique du Loup', GIVRE, [(-3650, 60, 420)], None),
    ('Brèche du Loup', GIVRE, [(-2100, 190, 250)], None),
    ('Vallée du Loup', GIVRE, [(-2500, 140, 300), (-2800, 115, 300), (-3100, 95, 300), (-3350, 75, 300)], None),
    ("Arête de l'Aurore", GIVRE, [(-700, 560, 300), (-1000, 552, 300), (-1300, 545, 300), (-1600, 538, 300), (-1900, 530, 300)], 180.0),
    ('Vallée de la Brèche', GIVRE, [(-1000, 250, 340), (-1350, 315, 340), (-1700, 380, 340)], None),
    ('Belvédère de la Couronne', COURONNE, [(-430, -570, 200)], None),  # U2 (D2) : déplacé au nord-ouest
    ('Capyville', COURONNE, [(0, 0, 520)], None),
    ('Monts de la Couronne', COURONNE, [(0, 0, 1500)], None),
]
def cond(disques, alt):
    c = ' '.join('(< (`KismetMathLibrary.Vector_Distance2D` loc (%.1f %.1f 0.0)) %.1f)' % (x * 100, z * 100, r * 100) for x, z, r in disques)
    c = '(or %s)' % c if len(disques) > 1 else c
    if alt is not None:
        c = '(and %s (> (.z loc) %.1f))' % (c, alt * 100)
    return c
def pose(nom, pays):
    return '(set `self.Ici` "%s") (set `self.IciPays` "%s")' % (nom, pays)
chaine = '(if %s %s' % (cond(REGIONS[0][2], REGIONS[0][3]), pose(REGIONS[0][0], REGIONS[0][1]))
for nom, pays, dq, alt in REGIONS[1:]:
    chaine += '\n    (elif %s %s' % (cond(dq, alt), pose(nom, pays))  # elif imbriqués : chacun est la dernière forme du précédent
chaine += '\n    (else (set `self.Ici` ""))' + ')' * len(REGIONS)
REG = json.load(open(R + 'Sources/relief/regions.json', encoding='utf-8'))
lignes = ''.join('\n    (`self.DrawText` :`Text` "%d   %s" :`TextColor` (struct :`R` 1.0 :`G` 0.93 :`B` 0.8 :`A` 1.0) :`ScreenX` 70.0 :`ScreenY` %.1f :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` 0.9)'
                 % (i + 1, d['nom'].replace('"', ''), 120 + 34 * i) for i, d in enumerate(REG))
lignes += '\n    (`self.DrawText` :`Text` \"E : étiquettes du blockout (afficher / masquer)\" :`TextColor` (struct :`R` 0.8 :`G` 0.85 :`B` 0.9 :`A` 1.0) :`ScreenX` 70.0 :`ScreenY` 398.0 :`Font` \"/Engine/EngineFonts/Roboto.Roboto\" :`Scale` 0.8)'
DSL_HUD = r'''
(event `self.ReceiveBeginPlay`
  (bind (nr okn) (`KismetSystemLibrary.ParseParamValue` (`KismetSystemLibrary.GetCommandLine`) "nomregion="))
  (if okn
    (set `self.NomDepuis` (`KismetStringLibrary.Conv_StringToDouble` nr))))
(event `self.ReceiveDrawHUD` (params (SizeX) (SizeY))
  (bind pc (`self.GetOwningPlayerController`))
  (bind t (`KismetSystemLibrary.GetGameTimeInSeconds`))
  (bind k (/ (`KismetMathLibrary.Conv_IntToDouble` SizeY) 1080.0))
  (bind cx (/ (`KismetMathLibrary.Conv_IntToDouble` SizeX) 2.0))
  (bind pawn (`GameplayStatics.GetPlayerPawn` 0))
  (bind loc (`Actor.K2_GetActorLocation` :`self` pawn))
  %(chaine)s
  (if (and (!= (`self.Ici`) "") (!= (`self.Ici`) (`self.RegionNom`)) (> t (`self.NomDepuis`)))
    (set `self.RegionNom` (`self.Ici`))
    (set `self.RegionPays` (`self.IciPays`))
    (set `self.RegionTemps` t))
  (bind age (- t (`self.RegionTemps`)))
  (bind al (`KismetMathLibrary.FClamp` (`KismetMathLibrary.FMin` (/ age 0.6) (/ (- 3.5 age) 0.9)) 0.0 1.0))
  (if (and (> al 0.0) (!= (`self.RegionNom`) ""))
    (bind (w h) (`self.GetTextSize` :`Text` (`self.RegionNom`) :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` (* 2.6 k)))
    (bind (w2 h2) (`self.GetTextSize` :`Text` (`self.RegionPays`) :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` (* 1.15 k)))
    (bind y (* 190.0 k))
    (`self.DrawText` :`Text` (`self.RegionPays`) :`TextColor` (make `LinearColor` :`R` 0.0 :`G` 0.0 :`B` 0.0 :`A` (* 0.4 al)) :`ScreenX` (+ (- cx (/ w2 2.0)) (* 1.5 k)) :`ScreenY` (+ (- y (* 44.0 k)) (* 1.5 k)) :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` (* 1.15 k))
    (`self.DrawText` :`Text` (`self.RegionPays`) :`TextColor` (make `LinearColor` :`R` 0.95 :`G` 0.86 :`B` 0.7 :`A` (* 0.85 al)) :`ScreenX` (- cx (/ w2 2.0)) :`ScreenY` (- y (* 44.0 k)) :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` (* 1.15 k))
    (`self.DrawText` :`Text` (`self.RegionNom`) :`TextColor` (make `LinearColor` :`R` 0.0 :`G` 0.0 :`B` 0.0 :`A` (* 0.45 al)) :`ScreenX` (+ (- cx (/ w 2.0)) (* 2.0 k)) :`ScreenY` (+ y (* 2.0 k)) :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` (* 2.6 k))
    (`self.DrawText` :`Text` (`self.RegionNom`) :`TextColor` (make `LinearColor` :`R` 1.0 :`G` 0.97 :`B` 0.91 :`A` al) :`ScreenX` (- cx (/ w 2.0)) :`ScreenY` y :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` (* 2.6 k))
    (`self.DrawLine` :`StartScreenX` (- cx (* w 0.3)) :`StartScreenY` (+ y h (* 6.0 k)) :`EndScreenX` (+ cx (* w 0.3)) :`EndScreenY` (+ y h (* 6.0 k)) :`LineColor` (make `LinearColor` :`R` 1.0 :`G` 0.82 :`B` 0.55 :`A` (* 0.7 al)) :`LineThickness` (* 1.5 k)))
  (if (`PlayerController.IsInputKeyDown` pc (struct :`KeyName` "Tab"))
    (`self.DrawRect` (struct :`R` 0.02 :`G` 0.03 :`B` 0.04 :`A` 0.75) 40.0 50.0 560.0 380.0)
    (`self.DrawText` :`Text` "Aller à... (touches 1 à 8)" :`TextColor` (struct :`R` 1.0 :`G` 0.8 :`B` 0.45 :`A` 1.0) :`ScreenX` 70.0 :`ScreenY` 70.0 :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` 1.0)%(lignes)s
    (elif (and (< t 20.0) (not (`KismetSystemLibrary.ParseParam` (`KismetSystemLibrary.GetCommandLine`) "sansaide")))
      (`self.DrawText` :`Text` "Tab : aller à    1-8 : lieux    N : jour / nuit    E : étiquettes    Maj : courir    (capybara provisoire)" :`TextColor` (struct :`R` 1.0 :`G` 1.0 :`B` 1.0 :`A` 0.7) :`ScreenX` 30.0 :`ScreenY` 24.0 :`Font` "/Engine/EngineFonts/Roboto.Roboto" :`Scale` 0.7))))
''' % dict(chaine=chaine, lignes=lignes)

res = {}
APERCU = bool(globals().get('ARGS')) and ARGS[0] == 'apercu'
if APERCU:
    open(R + 'Saved/dsl_ambiance.txt', 'w', encoding='utf-8').write(DSL_AMB)
    open(R + 'Saved/dsl_hud_regions.txt', 'w', encoding='utf-8').write(DSL_HUD)
    res['apercu'] = 'Saved/dsl_ambiance.txt, Saved/dsl_hud_regions.txt'
else:
    for cle, chemin, dsl in (('ambiance', '/Game/Monde/Lumiere/BP_AmbianceJN', DSL_AMB), ('hud', '/Game/Monde/Personnage/BP_HUDMonde', DSL_HUD)):
        if globals().get('ARGS') and ARGS[0] in ('ambiance', 'hud') and ARGS[0] != cle:
            continue
        try:
            r = await call_tool('BlueprintToolsets.BlueprintDslToolset.Write', assetPath=chemin, dsl=dsl)
            t = str(r); i = t.find('warnings'); res[cle] = 'ok ; ' + (t[i:i + 400] if i >= 0 else '')
            b = unreal.load_asset(chemin)
            unreal.BlueprintEditorLibrary.compile_blueprint(b)
            unreal.EditorAssetLibrary.save_loaded_asset(b)
        except Exception as e:
            res[cle] = 'ERREUR : ' + str(e)[:1500]
res
