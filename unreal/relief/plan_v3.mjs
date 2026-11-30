// Terrain v3 : le plan de l'île, posé à la main (source de vérité du relief neuf ; rien n'est repris de l'ancien relief).
// Repère du jeu : mètres, x vers l'est, z vers le sud (nord = -z), origine = place de Capyville. Unreal : X = x, Y = z (× 100).
// Références regardées avant de poser ce plan : docs/references/prive/u1-terrain/REFERENCES.md.

// ---------------------------------------------------------------- côtes (polygones, sens horaire vu du dessus)
// Île principale. Encoches : fjord du Glacier (ouest), baie de New York (est). L'estuaire de la Tamise, celui de la Seine
// et l'embouchure de la rivière des Clarines sont creusés par les rivières.
// Version livrée le 2026-11-30 (commit 62aed57), gardée pour régénérer l'ancien relief à l'identique (option --livre) :
// la zone ouverte du relief finalisé en est recopiée bit à bit.
export const COTE_LIVRE = [
  [-3300, -3050], [-2950, -3330], [-2500, -3470], [-1900, -3600], [-1300, -3680], [-700, -3720], [-100, -3730], [450, -3680],
  [850, -3520], [1080, -3200], [1300, -2860], [1650, -2640], [2100, -2520], [2650, -2440], [3200, -2390], [3780, -2300],
  [3830, -1800], [3780, -1300], [3000, -1250], [2960, -800], [2960, -620], [3750, -560], // quais de NY puis baie, ouverte à l'est
  [3800, -200], [3750, 600], [3800, 1500], [3740, 2500], [3550, 3300], [3050, 3720], [2000, 3780], [1000, 3740], [300, 3760],
  [-700, 3720], [-1600, 3570], [-2400, 3220], [-3150, 2650], [-3580, 1900], [-3650, 1420],
  [-3200, 1380], [-3180, 1300], [-3650, 1250], // fjord du Glacier
  [-3640, 600], [-3660, -200], [-3700, -900], [-3720, -1500], [-3660, -2050], [-3520, -2600],
];
// Finalisation (2026-11-30) : côtes du nord-est et de l'est (jusqu'au Sahara) redessinées d'après les côtes réelles (Grand Nord canadien, baie de
// New York) : caps, anses, détroit entre Manhattan et la pointe de Brooklyn ; la baie fait partie du polygone (plus de rectangle).
export const COTE = [
  [-3300, -3050], [-2950, -3330], [-2500, -3470], [-1900, -3600], [-1300, -3680], [-700, -3720], [-100, -3730], [450, -3680],
  [850, -3520], [1080, -3200], [1180, -3010], [1330, -2880], [1480, -2770], [1650, -2710], [1800, -2610], [1980, -2590],
  [2150, -2500], [2330, -2540], [2500, -2450], [2700, -2490], [2880, -2400], [3060, -2450], [3250, -2370], [3450, -2410],
  [3620, -2310], [3800, -2290], [3890, -2060], [3800, -1860], [3870, -1650], [3730, -1480], [3540, -1440], [3390, -1320], // anse de l'Est
  [3220, -1360], [3090, -1250], [3030, -1080], [3070, -940], [2990, -810], [3010, -700], [2940, -630], // rive est de Manhattan, pointe
  [2780, -600], [2620, -615], [2480, -575], [2300, -560], [2190, -500], [2120, -380], [2150, -270], [2260, -190], // baie de New York
  [2420, -150], [2620, -130], [2820, -170], [3000, -250], [3150, -360], [3300, -520], [3420, -410], [3600, -330], // pointe de Brooklyn
  [3780, -250], [3830, -60], [3760, 250], [3900, 600], [3640, 880], [3540, 1100], [3780, 1300], [3870, 1550], [3640, 1800], [3830, 2100], [3700, 2350], // caps et anses
  [3560, 2600], [3730, 2900], [3550, 3300], [3050, 3720], [2000, 3780], [1000, 3740], [300, 3760],
  [-700, 3720], [-1600, 3570], [-2400, 3220], [-3150, 2650], [-3580, 1900], [-3650, 1420],
  [-3200, 1380], [-3180, 1300], [-3650, 1250], // fjord du Glacier
  [-3640, 600], [-3660, -200], [-3700, -900], [-3720, -1500], [-3660, -2050], [-3520, -2600],
];
// Baie de New York : la côte sud de la presqu'île de Manhattan est le bord nord de la baie (z ≈ -560) ; le bord sud de la baie
// est la côte nord du désert. Le polygone passe par la pointe (2960, -620) puis longe la baie vers l'est : la baie est donc dans la mer.
// Le bord sud de la baie est donné par BAIE_SUD (terre ajoutée au sud de la baie).
export const BAIE = { x0: 2150, x1: 3800, zNord: -560, zSud: -230 }; // rectangle d'eau arrondi entre NY et le désert
// Île du Pôle (de l'autre côté du bras de mer, comme le Groenland face au Grand Nord canadien)
export const COTE_POLE_LIVRE = [
  [1380, -3250], [1520, -3020], [2000, -2900], [2700, -2800], [3300, -2760], [3850, -2700], [3870, -3300], [3800, -3800],
  [3000, -3830], [2100, -3820], [1500, -3700],
];
// Finalisation : contour de côte glacée (Groenland, Baffin) : caps, criques, et cinq fjords étroits taillés vers l'intérieur.
export const COTE_POLE = [
  [1350, -3300], [1420, -3120], [1580, -3010], [1760, -3060], [1900, -2930], [2080, -2960], [2250, -2860], [2420, -2900],
  [2560, -2810], [2760, -2850], [2900, -2760], [3080, -2800], [3260, -2720], [3450, -2780], [3620, -2700], [3800, -2760],
  [3900, -2950], [3820, -3120], [3920, -3300], [3860, -3480], [3930, -3650], [3780, -3800], [3560, -3760], [3400, -3880],
  [3150, -3820], [2900, -3900], [2650, -3830], [2380, -3880], [2100, -3800], [1850, -3840], [1650, -3720], [1480, -3600], [1400, -3450],
];
// fjords du Pôle : [x, z] de l'embouchure vers le fond ; demi-largeur w à l'embouchure, qui se resserre vers le fond
export const FJORDS_POLE = [
  { w: 55, pts: [[2420, -2860], [2360, -3060], [2400, -3220], [2330, -3360]] },
  { w: 45, pts: [[3450, -2740], [3380, -2930], [3230, -3060], [3150, -3150]] },
  { w: 60, pts: [[3960, -3300], [3760, -3320], [3600, -3400], [3470, -3430]] },
  { w: 45, pts: [[2650, -3880], [2700, -3700], [2620, -3560], [2660, -3460]] },
  { w: 50, pts: [[1340, -3450], [1560, -3420], [1720, -3480], [1860, -3460]] },
];
// Falaises voulues (côtes) : hauteur au sommet
export const FALAISES = [
  { nom: 'Falaises Blanches', h: 42, pts: [[-3400, -2900], [-3000, -3320], [-2400, -3490], [-1800, -3610]] },
  { nom: 'Côte des Fjords', h: 28, pts: [[-3570, 1950], [-3650, 1450], [-3650, 1220], [-3640, 450]] },
  { nom: 'Falaises Noires du Fuji', h: 34, pts: [[0, 3760], [500, 3760], [1100, 3740]] },
  { nom: 'Côte glacée du Pôle', h: 24, pts: [[1450, -3120], [2000, -2900], [2700, -2800], [3300, -2760], [3850, -2700], [3870, -3300], [3800, -3800], [3000, -3830], [2100, -3820], [1500, -3700], [1380, -3250], [1450, -3120]] },
];
// Finalisation : la falaise du Pôle suit le nouveau contour
export const FALAISES_FIN = FALAISES.map((f) => (f.nom === 'Côte glacée du Pôle' ? { ...f, pts: [...COTE_POLE, COTE_POLE[0]] } : f));

// ---------------------------------------------------------------- la chaîne (crête continue, du nord au sud)
// type : pic (sommet pointu), col (ensellement plat), bout (extrémité qui s'abaisse)
export const CHAINE = [
  { x: -1400, z: -900, h: 60, type: 'bout' },
  { x: -1650, z: -560, h: 300, type: 'col', nom: 'Épaule du Loup' },
  { x: -1950, z: -150, h: 700, type: 'pic', nom: 'Dent du Loup' },
  { x: -2120, z: 170, h: 520, type: 'col', nom: 'Brèche du Loup' },
  { x: -2300, z: 520, h: 950, type: 'pic', nom: 'Pic de l’Aurore' },
  { x: -2480, z: 880, h: 580, type: 'col', nom: 'Col des Neiges' },
  { x: -2520, z: 1200, h: 820, type: 'pic', nom: 'Mont des Neiges' },
  { x: -2350, z: 1580, h: 420, type: 'col', nom: 'Col des Aurores' },
  { x: -2100, z: 1850, h: 600, type: 'pic', nom: 'Crêtes Blanches' },
  { x: -1800, z: 2000, h: 360, type: 'col', nom: 'Col du Levant' },
  { x: -1560, z: 2080, h: 440, type: 'pic', nom: 'Pointe du Levant' },
  { x: -1300, z: 2100, h: 60, type: 'bout' },
];
export const CHAINE_LARGEUR = { est: 880, ouest: 680, bout: 420 }; // demi-largeur de base (m)
// Vallées en U taillées dans la chaîne (fond (x, z, altitude du fond)), du col vers l'aval
export const VALLEES = [
  { nom: 'Vallée des Clarines', w0: 45, pts: [[-2480, 880, 565], [-2250, 930, 360], [-1950, 920, 210], [-1650, 885, 135], [-1350, 950, 102], [-1120, 1220, 74], [-980, 1600, 42], [-920, 2000, 18], [-820, 2380, 6]] },
  { nom: 'Vallée du Couchant (fjord)', w0: 55, pts: [[-2350, 1580, 405], [-2700, 1450, 230], [-3000, 1340, 95], [-3250, 1310, 4], [-3500, 1300, -18]] },
  { nom: 'Vallée de la Brèche', w0: 40, pts: [[-2120, 170, 508], [-1950, 280, 330], [-1700, 380, 190], [-1420, 360, 110], [-1050, 260, 55], [-650, 150, 30]] },
  { nom: 'Vallon de l’Aurore', w0: 35, pts: [[-2350, 1580, 405], [-2100, 1400, 260], [-1800, 1150, 160], [-1550, 1000, 118], [-1350, 950, 102]] },
  { nom: 'Vallée du Levant', w0: 40, pts: [[-1800, 2000, 350], [-1780, 2350, 140], [-1720, 2800, 40], [-1660, 3400, 2]] },
  { nom: 'Vallée du Loup', w0: 45, pts: [[-2120, 170, 508], [-2400, 150, 330], [-2700, 120, 150], [-3000, 100, 55], [-3300, 75, 18], [-3560, 60, 0]] },
];

// ---------------------------------------------------------------- reliefs secondaires (crêtes arrondies)
// forme : dome (sommet arrondi), palissade (falaise à l'est, versant doux à l'ouest)
export const MASSIFS = [
  { nom: 'Monts Fauves', W: 520, forme: 'dome', pts: [[450, -800, 120], [750, -1450, 260], [950, -2050, 190], [1050, -2450, 90]] },
  { nom: 'Collines du Couchant', W: 420, forme: 'dome', pts: [[-1000, -1950, 70], [-1500, -2350, 120], [-2100, -2700, 90]] },
  { nom: 'Monts de Jade', W: 480, forme: 'dome', pts: [[950, 1200, 150], [1100, 1950, 420], [1250, 2650, 300], [1300, 3250, 150]] },
  { nom: 'Palissades de l’Hudson', W: 260, forme: 'palissade', pts: [[2120, -2000, 30], [2130, -1700, 55], [2150, -1350, 60], [2160, -1050, 45], [2180, -800, 20]] },
  { nom: 'Hauteurs du Sud-Ouest', W: 600, forme: 'dome', pts: [[-2300, 2350, 160], [-2850, 2350, 120]] },
];
// Finalisation : les Palissades suivent la rive ouest du nouvel Hudson (à ~130 m de sa rive), au lieu d'une ligne nord-sud droite
export const MASSIFS_FIN = MASSIFS.map((m) => (m.forme === 'palissade' ? { ...m, pts: [[2235, -1960, 25], [2245, -1800, 45], [2200, -1640, 58], [2105, -1490, 60], [2045, -1340, 55], [2075, -1190, 45], [2160, -1050, 30], [2160, -900, 15]] } : m));
// Couronne de Capyville : collines rondes en cercle autour de la place, ouvertes vers les quatre vallées
export const COURONNE = { x: 0, z: 0, r: 780, h: [110, 140, 95, 150, 120, 90, 130], ouvertures: [0, 120, 200, 285] }; // caps en degrés

// ---------------------------------------------------------------- villes en plaine (rayon aplati r, puis raccord sur 350 m)
export const VILLES = [
  { id: 'hub', nom: 'Capyville', x: 0, z: 0, sol: 18, r: 320 },
  { id: 'paris', nom: 'Paris', x: -150, z: -2650, sol: 12, r: 430 },
  { id: 'newyork', nom: 'New York', x: 2680, z: -950, sol: 9, r: 430 },
  { id: 'london', nom: 'Londres', x: -2400, z: -1350, sol: 10, r: 430 },
  { id: 'japan', nom: 'Le Japon', x: -800, z: 2380, sol: 8, r: 430 },
  { id: 'pole', nom: 'Le Pôle Nord', x: 2450, z: -3080, sol: 9, r: 220 },
];

// ---------------------------------------------------------------- fleuves (amont → aval) : [x, z, niveau d'eau, largeur, profondeur, berge]
export const RIVIERES = [
  { id: 'seine', vallee: [950, 0.085], nom: 'La Seine', pts: [
    [380, -1250, 30, 34, 2.5, 2], [300, -1600, 26, 44, 3, 2.5], [120, -1950, 21, 56, 3.5, 3], [80, -2250, 15, 70, 4, 3],
    [60, -2480, 10, 90, 4.5, 3.5], [-40, -2610, 8, 110, 5, 4], [-180, -2675, 7.6, 120, 5, 4.5], [-330, -2640, 7.2, 115, 5, 4.5],
    [-430, -2530, 6.6, 110, 5, 3.5], [-620, -2470, 6, 115, 5, 3], [-780, -2620, 5.2, 120, 5, 3], [-720, -2860, 4.4, 125, 5, 3],
    [-500, -3020, 3.6, 130, 5, 3], [-470, -3220, 2.8, 140, 5, 3], [-680, -3380, 2, 160, 5, 2.5], [-930, -3460, 1.2, 200, 5, 2],
    [-1050, -3620, 0.4, 300, 5, 1.5], [-1100, -3800, 0, 460, 6, 1]] },
  { id: 'tamise', vallee: [900, 0.085], nom: 'La Tamise', pts: [
    [-1250, -950, 26, 30, 2.5, 2], [-1500, -1130, 22, 40, 3, 2.5], [-1800, -1200, 17, 55, 3.5, 3], [-2050, -1290, 12, 75, 4, 3],
    [-2200, -1420, 10, 90, 4.5, 3], [-2300, -1560, 9, 100, 5, 3], [-2450, -1610, 8.4, 105, 5, 3], [-2570, -1500, 7.8, 110, 5, 3],
    [-2580, -1340, 7.2, 115, 5, 3], [-2700, -1270, 6.2, 130, 5, 3], [-2950, -1340, 4.5, 180, 5, 2.5], [-3250, -1400, 2.4, 280, 5, 2],
    [-3500, -1430, 0.8, 420, 5, 1.5], [-3800, -1450, 0, 620, 6, 1]] },
  { id: 'hudson', vallee: [700, 0.1], nom: 'L’Hudson', pts: [
    [2440, -2050, 14, 130, 4, 2.5], [2420, -1800, 12, 160, 5, 3], [2390, -1500, 9.5, 190, 6, 3], [2360, -1200, 6.5, 210, 7, 3],
    [2340, -900, 3.5, 230, 7, 3], [2330, -650, 1.2, 260, 8, 2], [2330, -420, 0, 320, 9, 1]], fin: [
    // Finalisation : cours sinueux d'estuaire à marée (Hudson réel : défilé étroit des Highlands, élargissements de Haverstraw et de
    // Tappan Zee, rive ouest en falaise), qui s'évase dans la baie de New York
    [2440, -2050, 14, 110, 4, 2.5], [2420, -1910, 12.8, 130, 4.5, 2.6], [2455, -1770, 11.6, 150, 5, 3], [2430, -1630, 10.4, 200, 5.5, 3],
    [2370, -1490, 9.2, 270, 6, 3], [2330, -1340, 8, 310, 6.5, 3], [2350, -1190, 6.6, 270, 7, 3], [2400, -1060, 5.2, 220, 7, 3],
    [2405, -920, 3.8, 230, 7, 3], [2370, -780, 2.5, 250, 7.5, 3], [2385, -660, 1.2, 290, 8, 2], [2420, -540, 0.3, 360, 8.5, 1.5],
    [2460, -400, 0, 440, 9, 1]] },
  { id: 'loup', vallee: [220, 0.45], nom: 'Le Torrent du Loup', pts: [
    [-2880, 108, 86, 12, 0.9, 1.2], [-3000, 100, 58, 14, 1, 1.2], [-3150, 88, 36, 17, 1.2, 1.3], [-3300, 75, 18, 20, 1.4, 1.5],
    [-3450, 66, 7, 24, 1.6, 1.5], [-3560, 60, 1.5, 30, 1.8, 1.2], [-3720, 55, 0, 60, 2.5, 1]] },
  { id: 'clarines', vallee: [260, 0.4], nom: 'La Rivière des Clarines', pts: [
    [-1700, 882, 136, 16, 1.2, 1.5], [-1500, 900, 118, 20, 1.4, 1.5], [-1330, 960, 100, 24, 1.6, 2], [-1150, 1180, 76, 28, 1.8, 2],
    [-1000, 1550, 45, 34, 2, 2], [-930, 1950, 20, 40, 2.2, 2], [-860, 2250, 10, 50, 2.5, 2], [-760, 2500, 6, 55, 2.5, 2],
    [-720, 2950, 3, 65, 3, 2], [-680, 3400, 1, 80, 3, 1.5], [-660, 3800, 0, 120, 4, 1]] },
];
// Îles de la Seine au cœur de Paris (cité, Saint-Louis) : ellipses dans le lit, orientées selon le courant
export const ILES = [
  { nom: 'Île de la Cité', riviere: 'seine', x: -150, z: -2668, a: 46, b: 16, h: 3.2 },
  { nom: 'Île Saint-Louis', riviere: 'seine', x: -55, z: -2632, a: 30, b: 14, h: 3.0 },
];
// Lacs : niveau L, rayon du rivage r, profondeur D ; oasis = cuvette avec palmeraie réservée (anneau plat)
export const LACS = [
  { id: 'lac-hudson', nom: 'Lac des Sources de l’Hudson', x: 2460, z: -2140, r: 170, L: 14, D: 9 },
  { id: 'oasis-nord', nom: 'Oasis des Palmes', x: 2150, z: 2620, r: 120, L: 28, D: 6, oasis: true },
  { id: 'oasis-sud', nom: 'Oasis de la Source Bleue', x: 3120, z: 3080, r: 90, L: 22, D: 5, oasis: true },
];

// ---------------------------------------------------------------- désert (au sud de New York)
// Nord : pampa et plateau de grès découpé en mesas et canyons (canyons d'anciennes rivières, à sec) ; transition ; Sahara au sud.
export const DESERT = { nordZ1: 1150, ergZ0: 1850, ergZ1: 2250 };
export const CANYONS = [
  { nom: 'Canyon Rouge', w0: 26, ww: 34, pts: [[1450, 250, 92], [1800, 430, 80], [2200, 340, 66], [2600, 580, 52], [3000, 480, 38], [3400, 700, 20], [3820, 720, -6]] },
  { nom: 'Canyon des Strates', w0: 18, ww: 30, pts: [[2050, -120, 96], [2150, 120, 82], [2200, 340, 66]] },
  { nom: 'Canyon du Couchant', w0: 16, ww: 28, pts: [[2700, 1150, 88], [2650, 850, 66], [2600, 580, 52]] },
  { nom: 'Gorge de l’Arche', w0: 14, ww: 26, pts: [[1650, 880, 98], [1780, 650, 86], [1800, 430, 80]] },
];
export const PLATEAU_PYRAMIDES = { x: 2720, z: 2000, r: 330, sol: 58 };
export const PYRAMIDES = [ // volumes provisoires à l'échelle définitive (base carrée, côtés alignés nord-sud)
  { nom: 'Grande Pyramide', x: 2610, z: 1920, base: 160, h: 100 },
  { nom: 'Pyramide du Milieu', x: 2760, z: 2040, base: 140, h: 90 },
  { nom: 'Petite Pyramide', x: 2870, z: 2135, base: 70, h: 45 },
];
// Mont Fuji (volcan isolé au sud-est du Japon, déplacé pour laisser la ville en plaine)
export const FUJI = { x: 650, z: 3050, h: 620, R: 1130, cratere: 70 };

// ---------------------------------------------------------------- sentier du Pic de l'Aurore (pente plafonnée)
// Arête de l'Aurore : longue crête entre la vallée de la Brèche et celle des Clarines, pente de crête ≤ 54 % ; posée après l'érosion
// (sa crête est le chemin naturel vers le sommet, comme une arête de randonnée alpine).
export const ARETES = [{ nom: 'Arête de l’Aurore', W: 480, pts: [[-2300, 520, 950], [-2100, 560, 840], [-1850, 600, 705], [-1600, 630, 570], [-1350, 640, 435], [-1100, 630, 300], [-850, 600, 170], [-600, 560, 70], [-450, 530, 40]] }];
export const SENTIER = { depart: [-600, 560], sommet: [-2300, 520], arete: [-2100, 560], penteMax: 0.58, largeur: 3 };

// ---------------------------------------------------------------- zone ouverte (décision du client du 2026-11-29) : Capyville et ses
// environs + couloir vers l'Aurore et la crique du Loup. Union de disques et de capsules [x1, z1, x2, z2, rayon] ; tout le reste est fermé
// (murs invisibles posés le long du bord par 13_zone.py). Pour ouvrir une région plus tard : ajouter sa capsule ici et relancer 13_zone.py.
export const ZONE_OUVERTE = [
  [0, 0, 0, 0, 1500],                // Capyville et ses environs (1,5 km)
  [-1000, 250, -1700, 380, 380],     // vallée de la Brèche
  [-600, 560, -2300, 520, 330],      // arête, sentier et sommet de l'Aurore
  [-1950, 280, -2120, 170, 260],     // haut de la vallée, Brèche du Loup (col)
  [-2120, 170, -2400, 150, 280],     // descente vers l'ouest
  [-2400, 150, -3560, 60, 320],      // vallée et torrent du Loup
  [-3650, 60, -3650, 60, 380],       // crique du Loup : plage et mer
];
// ---------------------------------------------------------------- destinations du menu « Aller à » (touches 1 à 8), toutes en zone ouverte
export const DESTINATIONS = [
  { id: 'hub', nom: 'Capyville', x: 0, z: 0 },
  { id: 'belvedere', nom: 'Belvédère de la Couronne', x: 520, z: -560 },
  { id: 'breche', nom: 'Vallée de la Brèche', x: -1100, z: 280 },
  { id: 'aurore', nom: 'Sentier du Pic de l’Aurore', x: -600, z: 560 },
  { id: 'sommet', nom: 'Sommet de l’Aurore', x: -2300, z: 520 },
  { id: 'col', nom: 'Brèche du Loup (col)', x: -2120, z: 170 },
  { id: 'torrent', nom: 'Torrent du Loup', x: -3150, z: 110 },
  { id: 'crique', nom: 'Crique du Loup', x: -3540, z: 120 },
];

// anciennes positions (pour le plan : écarts expliqués)
export const ANCIENNES = {
  newyork: [2350, -1450], pole: [-2650, 2150], desert: [2300, 1350], fuji: [305, 2899], aurore: [-2349, 1451],
};
