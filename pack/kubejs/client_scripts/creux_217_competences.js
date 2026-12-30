// L'onglet Compétences : les sept compétences à gauche, l'arbre de celle qu'on regarde, le détail du nœud choisi à droite.
// Tous les chiffres viennent du serveur (creux_pratiques) ; ce script ne fait que les montrer. Ce qui est fermé n'apparaît pas.
// Voies, forge, classes : CREUX_COMPETENCES.section(…), plus bas. Rien n'est réservé à l'écran tant qu'une section n'est pas ouverte.
const CP_PRATIQUES = [
  { nom: 'Épée', objet: 'minecraft:iron_sword', titre: 'Dégâts', quoi: 'de dégâts à l’épée', gain: v => '+' + cpCent(v), unite: 'monstre', texte: 'Chaque coup d’épée frappe plus fort.',
    passif: 'Riposte', image: 'minecraft:wind_charge', force: v => '+' + cpCent(v), effet: 'de dégâts sur un coup',
    dit: r => 'Un monstre vous touche, ou vous parez : votre coup suivant, dans les ' + r[3] + ' secondes, frappe plus fort et le repousse.',
    faire: r => 'Touchez des monstres à l’épée. ' + r[0] + ' coups comptent par monstre.',
    borne: r => 'Au même endroit, les coups rapportent moitié moins après ' + r[1] + ', puis plus rien après ' + 2 * r[1] + ', pendant ' + r[2] + ' minutes.' },
  { get nom() { return cpArbalete() ? 'Arc et arbalète' : 'Arc' }, objet: 'minecraft:bow', titre: 'Dégâts', get quoi() { return cpArbalete() ? 'de dégâts au tir' : 'de dégâts à l’arc' }, gain: v => '+' + cpCent(v), unite: 'monstre',
    get texte() { return cpArbalete() ? 'Les flèches et les carreaux frappent plus fort.' : 'Chaque flèche tirée à l’arc frappe plus fort. L’arbalète ne compte pas.' },
    passif: 'Flèche fidèle', image: 'minecraft:arrow', force: v => cpCent(v), effet: 'de chances',
    dit: () => 'La flèche qui touche un monstre revient dans votre sac.',
    faire: r => 'Touchez des monstres à l’arc' + (cpArbalete() ? ' ou à l’arbalète' : '') + '. ' + r[0] + ' tirs comptent par monstre.',
    borne: r => 'Au même endroit, les flèches rapportent moitié moins après ' + r[1] + ', puis plus rien après ' + 2 * r[1] + ', pendant ' + r[2] + ' minutes.' },
  { nom: 'Minage', objet: 'minecraft:iron_pickaxe', titre: 'Vitesse', quoi: 'de vitesse à la pioche', gain: v => '+' + cpCent(v), unite: 'minerai', texte: 'La pioche casse tout plus vite.',
    passif: 'Filon généreux', image: 'minecraft:raw_iron', force: v => cpCent(v), effet: 'de chances',
    dit: () => 'Un minerai naturel donne le double. Jamais avec Toucher de soie.',
    faire: () => 'Cassez des minerais naturels avec la bonne pioche.',
    borne: r => 'Un filon cassé d’un seul coup compte pour ' + r[0] + ' minerais. Un minerai reposé ne compte pas.' },
  { nom: 'Chasse', objet: 'minecraft:leather', titre: 'Butin', quoi: 'de viande et de cuir', gain: v => '+' + cpCent(v), unite: 'bête', texte: 'Une bête sauvage laisse plus souvent un morceau de plus.',
    passif: 'Part du groupe', image: 'minecraft:cooked_beef', force: v => cpCent(v), effet: 'de chances',
    dit: r => 'Chaque ami à moins de ' + r[2] + ' blocs reçoit son morceau, et votre chien mange.',
    faire: () => 'Chassez lapins, vaches, cochons et moutons sauvages, à la main' + (cpArbalete() ? ', à l’arc ou à l’arbalète.' : ' ou à l’arc.'),
    borne: r => r[0] + ' bêtes au plus au même endroit en ' + r[1] + ' minutes. L’élevage ne compte pas.' },
  { nom: 'Endurance', objet: 'minecraft:leather_boots', titre: 'Vie', quoi: 'de vie', gain: v => '+' + cpCoeurs(v), unite: 'km', km: true, texte: 'Votre vie maximale augmente.',
    passif: 'Encore debout', image: 'minecraft:totem_of_undying', force: v => cpCoeurs(v), effet: 'en se relevant',
    dit: () => 'Une fois par jour, un coup mortel vous laisse en vie. Ne sauve pas du vide.',
    faire: () => 'Courez, à pied.',
    borne: () => 'Ni la nage, ni la monture, ni le vol ne comptent.' },
  { nom: 'Cultures', objet: 'minecraft:wheat', titre: 'Récolte', quoi: 'de récolte', gain: v => '+' + cpCent(v), unite: 'plant', texte: 'Un plant mûr donne plus de fruits. Les graines ne changent pas.',
    passif: 'Main verte', image: 'minecraft:bone_meal', force: v => cpCent(v), effet: 'de chances',
    dit: () => 'Récolter fait pousser un plant voisin d’un cran.',
    faire: () => 'Récoltez des plants mûrs.',
    borne: r => 'Le même plant ne compte qu’une fois en ' + r[0] + ' minutes.' },
  { nom: 'Bâtir', objet: 'minecraft:brick', titre: 'Portée', quoi: 'de portée', gain: v => '+' + cpDemi(v), unite: 'bloc', bloc: true, texte: 'Vous posez et cassez les blocs de plus loin.',
    passif: 'Pied sûr', image: 'minecraft:feather', force: v => '−' + cpCent(v), effet: 'de dégâts de chute',
    dit: () => 'Vos chutes font moins mal.',
    faire: () => 'Posez des blocs. Torches, fleurs et semis ne comptent pas.',
    borne: r => r[0] + ' blocs au plus au même endroit en ' + r[1] + ' minutes.' }
]
// Un talent au niveau 3, une maîtrise au niveau 5, ouverts séparément. Le serveur envoie leurs chiffres ; sans eux, ils n'existent pas à l'écran.
// t : les nombres de ce palier, dans l'ordre de pratiques.json ; f : la force du passif au niveau 5.
const CP_TALENTS = [
  [{ nom: 'Bonne garde', image: 'minecraft:shield', valeur: t => t[0] + ' s', mot: 'pour riposter', texte: () => 'La Riposte reste prête plus longtemps.' },
    { nom: 'Enchaînement', image: 'minecraft:golden_sword', valeur: (t, f) => '+' + cpCent(f), mot: 'à chaque Riposte de suite', texte: t => 'Si le monstre meurt dans les ' + t[0] + ' secondes, même achevé par un ami, une autre Riposte est prête.' }],
  [{ nom: 'Tir tendu', image: 'minecraft:spectral_arrow', valeur: t => '+' + cpCent(t[0]), mot: 'de vitesse de flèche', texte: () => (cpArbalete() ? 'Arc tendu à fond ou arbalète chargée' : 'Arc bandé à fond') + ', la flèche file plus droit et plus loin. Ses dégâts ne changent pas.' },
    { nom: 'Flèche retrouvée', image: 'minecraft:bundle', valeur: t => cpCent(t[0]), mot: 'des flèches plantées', texte: () => 'La flèche plantée dans un bloc revient droit dans votre sac.' }],
  [{ nom: 'Élan de veine', image: 'minecraft:golden_pickaxe', valeur: t => '+' + cpCent(t[0]), mot: 'de vitesse', texte: t => 'Pendant ' + t[1] + ' secondes après un minerai naturel, vous cassez tout plus vite.' },
    { nom: 'Pleine veine', image: 'minecraft:clock', valeur: t => '+' + cpCent(t[0]), mot: 'de vitesse', texte: t => 'Dès le deuxième minerai, l’Élan de veine grandit. Il dure ' + t[1] + ' secondes.' }],
  [{ nom: 'Droit au sac', image: 'minecraft:rabbit_hide', valeur: t => t[0] + ' blocs', mot: 'autour de vous', texte: () => 'Ce que laisse votre prise va droit dans votre sac. S’il est plein, le reste tombe au sol.' },
    { nom: 'Grande tablée', image: 'minecraft:campfire', valeur: t => t[0] + ' blocs', mot: 'autour de la prise', texte: t => 'La Part du groupe sert de plus loin, et vous avez toujours ' + t[1] + ' morceau de plus.' }],
  [{ nom: 'Fond', image: 'minecraft:bread', valeur: t => '−' + cpCent(t[0]), mot: 'de faim en courant', texte: () => 'Courir creuse moins. Sauter et se battre creusent autant.' },
    { nom: 'Second départ', image: 'minecraft:ender_eye', valeur: t => '−' + cpCent(t[1]), mot: 'de dégâts reçus', texte: t => 'Pendant ' + t[0] + ' secondes après Encore debout. Contre un boss, −' + cpCent(t[2]) + '.' }],
  [{ nom: 'Pied léger', image: 'minecraft:farmland', valeur: () => 'Aucun', mot: 'champ piétiné', texte: () => 'Vous pouvez courir et sauter dans les champs sans les abîmer.' },
    { nom: 'Pousse soudaine', image: 'minecraft:wheat_seeds', valeur: t => '1 fois sur ' + Math.round(1 / t[0]), mot: '', texte: () => 'Le plant voisin mûrit d’un coup au lieu de gagner un cran.' }],
  [{ nom: 'Grande enjambée', image: 'minecraft:stone_stairs', valeur: () => '1 bloc', mot: 'monté sans sauter', texte: () => 'Vous montez une marche d’un bloc en marchant. Accroupi, vous restez retenu au bord.' },
    { nom: 'Échafaudeur', image: 'minecraft:scaffolding', valeur: t => '+' + cpCent(t[0]), mot: 'de vitesse accroupi', texte: () => 'Vous avancez plus vite, accroupi au bord du vide.' }]
]
const CP_CLES = ['epee', 'arc', 'minage', 'chasse', 'endurance', 'cultures', 'batir']
const CP_MAX = 5, CP_PALIER_TALENT = [3, 5]

function cpCent(v) { return Math.round(v * 100) + ' %' }
function cpDemi(v) { let n = Math.floor(v), demi = v - n >= 0.5; return (n || !demi ? String(n) : '') + (demi ? '½' : '') }
function cpCoeurs(v) { return cpDemi(v / 2) + (v >= 4 ? ' cœurs' : ' cœur') }
function cpNombre(q, n) {
  if (q.km) return n > 0 ? (n / 1000).toFixed(n < 10000 ? 1 : 0).replace('.', ',') : '0'
  return String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1 ')
}
function cpUnites(q, n) { return cpNombre(q, n) + ' ' + q.unite + (q.km || n < 2 ? '' : 's') }

let $CpSuivi = null
try { $CpSuivi = Java.loadClass('creux.pratiques.Suivi') } catch (e) {}
let $CpAppli = null
if (Platform.isLoaded('creux_ecrans')) {
  try { $CpAppli = Java.loadClass('fr.creux.ecrans.Appli') } catch (e) {}
}
let cpVersion = -1, cpEtats = [], cpBareme = [], cpErreurs = {}, cpChoix = 0, cpNoeud = null, cpDernier = null, cpSection = '', cpFamille = '', cpTrois = false

// Les objets restent disponibles pour les annonces et les anciennes versions du menu.
const CP_IMAGES = {
  'creux:baton_lumiere': 'baton',
  'minecraft:iron_sword': 'epee',
  'minecraft:wind_charge': 'riposte',
  'minecraft:bow': 'arc',
  'creux:arc_erable': 'arc',
  'minecraft:arrow': 'fleche_fidele',
  'minecraft:iron_pickaxe': 'minage',
  'minecraft:raw_iron': 'filon_genereux',
  'minecraft:leather': 'chasse',
  'minecraft:cooked_beef': 'part_du_groupe',
  'minecraft:leather_boots': 'endurance',
  'minecraft:totem_of_undying': 'encore_debout',
  'minecraft:wheat': 'cultures',
  'minecraft:bone_meal': 'main_verte',
  'minecraft:brick': 'batir',
  'minecraft:feather': 'pied_sur',
  'minecraft:shield': 'bonne_garde',
  'minecraft:golden_sword': 'enchainement',
  'minecraft:spectral_arrow': 'tir_tendu',
  'minecraft:bundle': 'fleche_retrouvee',
  'minecraft:golden_pickaxe': 'elan_de_veine',
  'minecraft:clock': 'pleine_veine',
  'minecraft:rabbit_hide': 'droit_au_sac',
  'minecraft:campfire': 'grande_tablee',
  'minecraft:bread': 'fond',
  'minecraft:ender_eye': 'second_depart',
  'minecraft:farmland': 'pied_leger',
  'minecraft:wheat_seeds': 'pousse_soudaine',
  'minecraft:stone_stairs': 'grande_enjambee',
  'minecraft:scaffolding': 'echafaudeur'
}
let $CpIllustrations = null
if ($CpAppli) {
  try { $CpIllustrations = Java.loadClass('fr.creux.ecrans.Illustrations') } catch (e) {}
}
function cpIcone(p, A, objet, cx, cy, taille, repli) {
  let nom = CP_IMAGES[objet]
  let lieu = nom && $CpIllustrations ? $CpIllustrations.competence(nom) : null
  if (lieu && typeof p.imageRonde == 'function') p.imageRonde(lieu, cx - taille / 2, cy - taille / 2, taille, taille, 3)
  else p.objet(A.objet(objet), cx - repli / 2, cy - repli / 2, repli)
}

function cpGarde(nom, fn) {
  try { return fn() } catch (err) { if (!cpErreurs[nom]) { cpErreurs[nom] = true; console.error('[compétences] ' + nom + ' : ' + err) } }
}
function cpLire() {
  let lu = String($CpSuivi.lire())
  return lu ? lu.split('|').map(t => {
    let v = t.split(';')
    return { niveau: Number(v[0]), part: Number(v[1]), reste: Number(v[2]), gain: Number(v[3]), suivant: Number(v[4]) }
  }) : []
}
// « buts;gains;passif;talents;règles;maîtrises ». Un serveur plus ancien envoie moins : ce qui manque n'apparaît pas.
function cpArbalete() { return !!cpBareme[1] && cpBareme[1].regles[3] == 1 }
function cpLireBareme() {
  let lu = String($CpSuivi.bareme())
  return lu ? lu.split('|').map(t => {
    let v = t.split(';').map(x => x ? x.split(',').map(Number) : [])
    return { buts: v[0], gains: v[1], forces: v[2] || [], talents: [v[3] || [], v[5] || []], regles: v[4] || [] }
  }) : []
}

// ---- Ce que les autres scripts ajoutent à la page ----
// section({ id, nom, objet, ouvert: () => bool, dire: () => 'trois mots', dessiner: (a, p, x, y, l, h) => … }) : voie, forge, classe.
//   Fermée, elle n'existe pas : ni nom, ni place. dessiner reçoit toute la place à droite de la liste.
// recoltes(() => [famille]) : paliers de récolte, rangés dans leur compétence. Voir docs/technical/competences.md.
let cpSections = [], cpFamilles = null
const CREUX_COMPETENCES = {
  section: s => { cpSections = cpSections.filter(o => o.id != s.id); cpSections.push(s) },
  recoltes: f => { cpFamilles = f },
  montrer: id => {
    if (typeof metVueOuvrir == 'function' && metVueOuvrir(id)) return
    let i = CP_CLES.indexOf(id)
    cpSection = i < 0 ? id : ''
    if (i >= 0) { cpChoix = i; cpNoeud = null }
    if ($CpAppli) $CpAppli.ouvrir('competences')
  }
}
function cpOuvertes() { return cpSections.filter(s => cpGarde('section ' + s.id, () => s.ouvert()) === true) }

// ---- L'arbre ----
/** Ce qu'on peut choisir dans l'arbre : genre (racine, gain, passif, talent) et niveau. */
function cpAller(genre, niveau) { cpNoeud = { genre: genre, niveau: niveau } }
function cpProchain(i) {
  let n = cpEtats[i] ? cpEtats[i].niveau : 1
  cpAller('gain', Math.min(CP_MAX, n + 1))
}
function cpEtatNoeud(e, niveau) { return e.niveau >= niveau ? 2 : e.niveau + 1 == niveau ? 1 : 0 }

/** Un nœud de l'arbre : une image (talent, racine) ou un chiffre (gain, passif). */
function cpPastille(a, p, A, genre, niveau, contenu, x, y, l, h, etat) {
  let X = x - l / 2, Y = y - h / 2, vise = a.zone('cpn' + genre + niveau, X, Y, l, h, () => { cpAller(genre, niveau) }), ici = cpNoeud.genre == genre && cpNoeud.niveau == niveau
  if (etat == 2) p.pave(X - 1.3, Y - 1.3, l + 2.6, h + 2.6, 6.3, A.LAITON)
  p.pave(X, Y, l, h, 5, etat == 2 ? A.PAPIER : vise ? A.BOIS_VISE : A.CREUX)
  if (etat < 2) p.contour(X, Y, l, h, 5, etat == 1 ? 1.2 : 0.7, etat == 1 ? A.LAITON : A.BORD)
  if (contenu.indexOf(':') < 0) p.centrer(1, 10.5, contenu, x, y, etat == 2 ? A.ENCRE : etat == 1 ? A.CRAIE : A.ETEINT)
  else {
    cpIcone(p, A, contenu, x, y, l - 4, 20)
    if (!etat && !vise && !ici) p.pave(X + 1, Y + 1, l - 2, h - 2, 4, CP_OMBRE)
  }
  if (ici) p.contour(X - 4, Y - 4, l + 8, h + 8, 8.5, 1.3, A.CRAIE)
}
const CP_OMBRE = 0x8c1c130e | 0

function cpBranche(p, A, x0, x1, y, etat) {
  p.aplat(Math.min(x0, x1), y - 1, Math.abs(x1 - x0), 2, etat == 2 ? A.LAITON : A.BORD)
}

function cpEtage(a, p, A, q, e, b, niveau, cx, y, bras) {
  let j = niveau - 2, etat = cpEtatNoeud(e, niveau), passif = b.forces.length > 0
  cpBranche(p, A, cx - bras, cx, y, etat)
  cpPastille(a, p, A, 'gain', niveau, q.gain(b.gains[j]), cx - bras, y, 54, 23, etat)
  if (passif) {
    cpBranche(p, A, cx, cx + bras, y, etat)
    cpPastille(a, p, A, 'passif', niveau, q.force(b.forces[j]), cx + bras, y, 54, 23, etat)
  }
  let k = CP_PALIER_TALENT.indexOf(niveau), t = k >= 0 && b.talents[k].length ? CP_TALENTS[cpChoix][k] : null, by = y
  if (t) {
    cpPastille(a, p, A, 'talent', niveau, t.image, cx, y, 32, 32, etat)
    cpNomTalent(p, A, t.nom, cx, y - 26.5, niveau < CP_MAX, etat)
    by = y + 16
  }
  // Le numéro du niveau, sur le tronc.
  p.pave(cx - 7.5, by - 7.5, 15, 15, 7.5, etat == 2 ? A.LAITON : etat == 1 ? A.PAPIER : A.BORD)
  p.centrer(3, 9.5, String(niveau), cx, by, etat ? A.ENCRE : A.DOUX)
}
/** Le nom d'un talent se lit sans clic, au-dessus de lui ; un fond coupe le tronc qui passe derrière. */
function cpNomTalent(p, A, nom, cx, m, tronc, etat) {
  let w = p.largeur(3, 10, nom)
  if (tronc) p.pave(cx - w / 2 - 5, m - 6, w + 10, 12, 3.5, A.CREUX)
  p.ecrire(3, 10, nom, cx - w / 2, m + 3.4, etat == 2 ? A.OR : etat == 1 ? A.CRAIE : A.DOUX)
}
function cpColonne(p, A, image, nom, cx, y) {
  let w = p.largeur(2, 10, nom), x = cx - (w + 16) / 2
  cpIcone(p, A, image, x + 6, y, 14, 12)
  p.ecrire(2, 10, nom, x + 16, y + 3.4, A.DOUX)
}

/** Nom, niveau, ce qu'il manque. Rend le haut de la suite. */
function cpTete(p, A, q, e, x, y, l) {
  let fini = e.niveau >= CP_MAX
  let taille = Math.min(18, 18 * (l - p.largeur(3, 12, 'Niveau ' + e.niveau) - 6) / p.largeur(3, 18, q.nom))
  p.ecrire(3, taille, q.nom, x, y + 15, A.CRAIE)
  p.droite(3, 12, 'Niveau ' + e.niveau, x + l, y + 14, A.OR)
  p.ecrire(0, 9.7, fini ? 'Au maximum' : 'Encore ' + cpUnites(q, e.reste) + (q.km ? ' de course' : '') + ' avant le niveau ' + (e.niveau + 1), x, y + 28, A.DOUX)
  return y + 32
}

function cpArbre(a, p, A, q, e, b, x, y, l, h) {
  let passif = b.forces.length > 0, cx = passif ? x + l / 2 : x + l * 0.6, bras = Math.min(84, l * 0.335)
  // Les étages : le niveau 1 est la racine, en bas ; on monte.
  let haut = y + 34, bas = y + h - 15, pas = (bas - haut) / (CP_MAX - 1), ou = n => bas - (n - 1) * pas
  cpColonne(p, A, q.objet, q.titre, cx - bras, y + 7.5)
  if (passif) cpColonne(p, A, q.image, q.passif, cx + bras, y + 7.5)
  p.pave(cx - 2.5, haut, 5, bas - haut, 2.5, A.BORD)
  let seve = ou(Math.min(CP_MAX, e.niveau + (e.niveau >= CP_MAX ? 0 : e.part)))
  if (bas - seve > 1) p.pave(cx - 2.5, seve, 5, bas - seve, 2.5, A.LAITON)
  for (let n = 2; n <= CP_MAX; n++) cpEtage(a, p, A, q, e, b, n, cx, ou(n), bras)
  cpPastille(a, p, A, 'racine', 1, q.objet, cx, bas, 26, 26, 2)
  p.ecrire(0, 9, 'Comment progresser', cx + 21, bas + 3, cpNoeud.genre == 'racine' ? A.CRAIE : A.DOUX)
}

// ---- Le détail, sur le papier ----
function cpTexte(p, corps, texte, x, base, l, max, couleur) {
  let lignes = p.lignes(0, corps, texte, l, max), n = Number(lignes.size ? lignes.size() : lignes.length)
  for (let k = 0; k < n; k++) p.ecrire(0, corps, String(lignes.get ? lignes.get(k) : lignes[k]), x, base + k * (corps + 1.6), couleur)
  return base + n * (corps + 1.6)
}
function cpIlYA(quand) {
  let m = Math.floor((Date.now() - quand) / 60000)
  return m < 1 ? 'à l’instant' : m < 60 ? 'il y a ' + m + ' min' : 'il y a ' + Math.floor(m / 60) + ' h'
}
/** Nom, chiffre et phrase du nœud choisi ; avant : ce que l'on a aujourd'hui. */
function cpFicheDe(q, e, b) {
  let n = cpNoeud.niveau, j = n - 2, a = e.niveau - 2
  if (cpNoeud.genre == 'passif') return { nom: q.passif, image: q.image, valeur: q.force(b.forces[j]), mot: q.effet, texte: q.dit(b.regles), avant: a >= 0 ? q.force(b.forces[a]) : '' }
  if (cpNoeud.genre == 'talent') {
    let k = CP_PALIER_TALENT.indexOf(n), t = CP_TALENTS[cpChoix][k], v = b.talents[k]
    return { nom: t.nom, image: t.image, valeur: t.valeur(v, b.forces[CP_MAX - 2]), mot: t.mot, texte: t.texte(v), avant: '' }
  }
  return { nom: q.titre, image: q.objet, valeur: q.gain(b.gains[j]), mot: q.bloc ? (b.gains[j] >= 2 ? 'blocs ' : 'bloc ') + q.quoi : q.quoi, texte: q.texte, avant: a >= 0 ? q.gain(b.gains[a]) : '' }
}

function cpPapier(a, p, A, q, e, b, x, y, l, h) {
  let X = x + 12, w = l - 24, Y = y + 12, racine = cpNoeud.genre == 'racine'
  a.papier(x, y, l, h)
  if (racine) {
    p.ecrire(3, 15, 'Progresser', X, Y + 12, A.ENCRE)
    Y = cpTexte(p, 9.7, q.faire(b.regles), X, Y + 30, w, 4, A.ENCRE) + 6
    if (b.regles.length || q.km) Y = cpTexte(p, 9, q.borne(b.regles), X, Y, w, 5, A.ENCRE_DOUCE) + 4
    // Le chemin entier, écrit d'avance.
    for (let n = 2; n <= CP_MAX; n++) {
      let fait = e.niveau >= n
      p.aplat(X, Y, w, 0.7, A.FILET)
      p.ecrire(fait || e.niveau + 1 == n ? 1 : 0, 9.7, 'Niveau ' + n, X, Y + 12.5, A.ENCRE)
      p.droite(fait ? 0 : 1, 9.7, fait ? 'Atteint' : cpUnites(q, b.buts[n - 2]), X + w, Y + 12.5, fait ? A.BRUN_FONCE : A.ENCRE)
      Y += 18
    }
  } else {
    let f = cpFicheDe(q, e, b), n = cpNoeud.niveau, etat = cpEtatNoeud(e, n)
    p.pave(X, Y, 28, 28, 4, A.BOIS)
    cpIcone(p, A, f.image, X + 14, Y + 14, 26, 18)
    p.ecrire(3, 13, p.court(3, 13, f.nom, w - 36), X + 36, Y + 12, A.ENCRE)
    p.ecrire(0, 9.7, 'Niveau ' + n + (etat == 2 ? ', acquis' : ''), X + 36, Y + 25, etat == 2 ? A.BRUN_FONCE : A.ENCRE_DOUCE)
    Y += 52
    p.ecrire(3, 20, f.valeur, X, Y, A.ENCRE)
    if (f.mot) Y = cpTexte(p, 9.7, f.mot, X, Y + 13, w, 2, A.ENCRE_DOUCE)
    else Y += 10
    Y = cpTexte(p, 9.7, f.texte, X, Y + 6, w, 5, A.ENCRE) + 2
    if (etat < 2 && f.avant) { p.ecrire(1, 9.7, 'Aujourd’hui : ' + f.avant, X, Y + 2, A.BRUN_FONCE); Y += 14 }
    // Ce qu'il manque pour l'avoir.
    if (etat < 2) {
      let but = b.buts[n - 2], fait = Math.max(0, b.buts[e.niveau - 1] - e.reste)
      p.jauge(X, Y + 3, w, 5, Math.min(1, fait / but), A.VIDE, A.BRUN)
      p.ecrire(0, 9.7, cpNombre(q, fait) + ' sur ' + cpUnites(q, but), X, Y + 20, A.ENCRE_DOUCE)
      Y += 30
    } else Y += 6
    // Le reste du niveau : tout s'obtient ensemble.
    let k = CP_PALIER_TALENT.indexOf(n), aussi = []
    if (cpNoeud.genre != 'gain') aussi.push([q.titre, q.gain(b.gains[n - 2])])
    if (cpNoeud.genre != 'passif' && b.forces.length) aussi.push([q.passif, q.force(b.forces[n - 2])])
    if (cpNoeud.genre != 'talent' && k >= 0 && b.talents[k].length) aussi.push([CP_TALENTS[cpChoix][k].nom, ''])
    if (aussi.length && Y + 13 + aussi.length * 12 < y + h - 38) {
      p.ecrire(1, 9.7, 'Au niveau ' + n + ' aussi', X, Y + 8, A.ENCRE)
      for (let i = 0; i < aussi.length; i++) {
        p.ecrire(0, 9.7, aussi[i][0], X, Y + 21 + i * 12, A.ENCRE_DOUCE)
        p.droite(1, 9.7, aussi[i][1], X + w, Y + 21 + i * 12, A.ENCRE)
      }
    }
  }
  let d = cpDernier
  if (d) {
    p.aplat(X, y + h - 35, w, 0.7, A.FILET)
    p.ecrire(1, 9.7, 'Dernier progrès', X, y + h - 22, A.ENCRE)
    p.ecrire(0, 9.7, p.court(0, 9.7, CP_PRATIQUES[d.i].nom + (d.n > 0 ? ', ' + cpUnites(CP_PRATIQUES[d.i], d.n) : '') + ', ' + cpIlYA(d.quand), w), X, y + h - 10, A.ENCRE_DOUCE)
  }
}

// ---- Les récoltes : des paliers de blocs, rangés dans leur compétence ----
/** Les familles d'une compétence, ou toutes avec -1. */
function cpRecoltes(i) {
  let l = cpFamilles ? cpGarde('recoltes', cpFamilles) : null
  return l ? i < 0 ? l : l.filter(f => f.competence == CP_CLES[i]) : []
}
function cpMilliers(n) { return String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1 ') }
function cpEtape(f) { return f.etapes.filter(t => !t.recu)[0] }
function cpFamilleLigne(a, p, A, f, x, y, l, h) {
  let ici = cpFamille == f.id, vise = a.zone('cpfamille' + f.id, x, y, l, h, () => { cpFamille = f.id }), t = cpEtape(f)
  p.pave(x, y, l, h, 4, ici || vise ? A.BOIS_VISE : A.BOIS)
  if (ici) p.pave(x, y + 4, 2.4, h - 8, 1.2, A.LAITON)
  p.objet(A.objet(f.objet), x + 9, y + h / 2 - 9, 18)
  p.ecrire(3, 10.5, f.nom, x + 34, y + 14, A.CRAIE)
  p.droite(1, 9.7, cpMilliers(f.total), x + l - 9, y + 14, A.OR)
  p.jauge(x + 34, y + 19.5, l - 43, 4, t ? Math.min(1, f.total / t.but) : 1, A.CREUX, A.LAITON)
  p.ecrire(0, 9, f.attend ? 'Votre sac est plein' : t ? 'Encore ' + cpMilliers(Math.max(0, t.but - f.total)) : 'Tout est atteint', x + 34, y + 33, f.attend ? A.OR : A.DOUX)
  let q = CP_PRATIQUES[CP_CLES.indexOf(String(f.competence))]
  let nom = typeof metNomRecolte == 'function' && metNomRecolte(f.id)
  if (nom || q) p.droite(0, 9, nom || q.nom, x + l - 9, y + 33, A.ETEINT)
}
function cpRecolteListe(a, p, A, familles, x, y, l, h) {
  let pas = 43, d = a.defiler('cpfamille', x, y, l, h, familles.length * pas - 4)
  for (let k = 0; k < familles.length; k++) cpFamilleLigne(a, p, A, familles[k], x, y - d + k * pas, l, pas - 4)
  a.finDefiler()
}
/** Un compteur, le mien ou celui du groupe : on clique dessus pour voir ses paliers. Les parts du groupe se suivent dans la barre. */
function cpCompteur(a, p, A, id, nom, c, parts, ici, x, y, l) {
  let t = cpEtape(c), but = t ? t.but : Math.max(1, c.total), vise = a.zone(id, x, y, l, 31, () => { cpTrois = id == 'cptrois' })
  if (ici || vise) p.pave(x, y, l, 31, 4, ici ? A.CASE : A.CLAIR)
  p.ecrire(ici ? 1 : 0, 9.7, nom, x + 6, y + 12, A.ENCRE)
  p.droite(1, 9.7, cpMilliers(c.total) + (t ? ' / ' + cpMilliers(t.but) : ''), x + l - 6, y + 12, A.ENCRE)
  let X = x + 6, w = l - 12
  p.jauge(X, y + 19, w, 5.5, parts ? 0 : Math.min(1, c.total / but), A.VIDE, A.BRUN)
  if (!parts) return
  for (let i = 0; i < parts.length; i++) {
    let m = w * parts[i].n / but
    if (m >= 1) p.aplat(X, y + 19, Math.min(m, x + l - 6 - X), 5.5, CP_PARTS[i % 3])
    X += m
    if (X >= x + l - 6) return
  }
}
const CP_PARTS = [0xffa96f1f | 0, 0xff6d5338 | 0, 0xffd9a650 | 0]
function cpRecoltePapier(a, p, A, f, x, y, l, h) {
  let X = x + 12, w = l - 24, Y = y + 12, k = 0, trois = cpTrois && !!f.groupe, c = trois ? f.groupe : f
  a.papier(x, y, l, h)
  p.pave(X, Y, 28, 28, 4, A.BOIS)
  p.objet(A.objet(f.objet), X + 5, Y + 5, 18)
  p.ecrire(3, 13, p.court(3, 13, f.nom, w - 36), X + 36, Y + 18.5, A.ENCRE)
  Y += 34
  cpCompteur(a, p, A, 'cpmoi', 'Moi', f, null, !trois, X - 6, Y, w + 12)
  Y += 32
  if (f.groupe) { cpCompteur(a, p, A, 'cptrois', 'À trois', f.groupe, f.groupe.parts, trois, X - 6, Y, w + 12); Y += 32 }
  Y += 4
  // La dernière étape reçue, puis celles qui viennent.
  while (k < c.etapes.length && c.etapes[k].recu) k++
  let parts = trois && f.groupe.parts ? f.groupe.parts : [], bas = y + h - (f.attend ? 26 : 8) - parts.length * 12 - (parts.length ? 6 : 0)
  for (let j = Math.max(0, k - 1); j < c.etapes.length; j++) {
    let t = c.etapes[j], pas = t.avant ? 17 : 28
    if (Y + pas > bas) break
    p.aplat(X, Y, w, 0.7, A.FILET)
    p.ecrire(j == k ? 3 : 1, 10, cpMilliers(t.but), X, Y + 12, t.recu ? A.ENCRE_DOUCE : A.ENCRE)
    if (t.recu) p.droite(0, 9, t.avant ? 'avant l’ouverture' : 'reçu', X + w, Y + 12, A.BRUN_FONCE)
    if (!t.avant) p.ecrire(0, 9.7, p.court(0, 9.7, t.gain, w), X, Y + 23, A.ENCRE_DOUCE)
    Y += pas
  }
  for (let i = 0; i < parts.length; i++) {
    let by = y + h - 10 - (parts.length - 1 - i) * 12
    p.pave(X, by - 6.5, 7, 7, 1.5, CP_PARTS[i % 3])
    p.ecrire(0, 9.7, p.court(0, 9.7, parts[i].nom, w - 60), X + 12, by, A.ENCRE)
    p.droite(1, 9.7, cpMilliers(parts[i].n), X + w, by, A.ENCRE)
  }
  if (f.attend && !trois) p.ecrire(1, 9.7, 'Faites de la place dans votre sac', X, y + h - 11, A.BRUN_FONCE)
}

// ---- La liste ----
// Le niveau du joueur, quand feat/niveaux-et-stats l'a ouvert ; il mène à « Mon profil ».
function cpNiveau(a, p, A, m, x, y, l, h) {
  let vise = a.zone('cpniveau', x, y, l, h, () => a.detour('profil'))
  p.pave(x, y, l, h, 4, vise ? A.BOIS_VISE : A.BOIS)
  p.visage(x + 9, y + h / 2 - 9, 18)
  p.ecrire(3, 10.5, 'Niveau ' + m.niveau, x + 34, y + h / 2 - 0.5, A.CRAIE)
  p.jauge(x + 34, y + h / 2 + 5, l - 43, 3.4, m.part, A.CREUX, A.LAITON)
}
function cpLigne(a, p, A, id, objet, nom, ici, x, y, l, h, agir) {
  let vise = a.zone(id, x, y, l, h, agir)
  if (ici || vise) p.pave(x, y, l, h, 4, ici ? A.BOIS_VISE : A.BOIS)
  if (ici) p.pave(x, y + 4, 2.4, h - 8, 1.2, A.LAITON)
  if (id.startsWith('cps')) p.objet(A.objet(objet), x + 9, y + h / 2 - 9, 18)
  else cpIcone(p, A, objet, x + 18, y + h / 2, Math.min(26, h - 3), 18)
  p.ecrire(3, 10.5, nom, x + 34, y + h / 2 - 0.5, ici ? A.CRAIE : A.DOUX)
}
function cpRangee(a, p, A, i, x, y, l, h) {
  let q = CP_PRATIQUES[i], e = cpEtats[i], ici = !cpSection && cpChoix == i
  cpLigne(a, p, A, 'cp' + i, q.objet, q.nom, ici, x, y, l, h, () => { cpSection = ''; cpChoix = i; cpProchain(i) })
  p.jauge(x + 34, y + h / 2 + 5, l - 62, 3.4, e.niveau >= CP_MAX ? 1 : e.part, A.CREUX, A.LAITON)
  p.centrer(3, 14, String(e.niveau), x + l - 13, y + h / 2, e.niveau > 1 ? A.OR : A.ETEINT)
}
function cpRangeeSection(a, p, A, s, x, y, l, h) {
  cpLigne(a, p, A, 'cps' + s.id, s.objet, s.nom, cpSection == s.id, x, y, l, h, () => { cpSection = s.id })
  p.ecrire(0, 9, p.court(0, 9, String(cpGarde('dire ' + s.id, () => s.dire()) || ''), l - 40), x + 34, y + h / 2 + 10, A.ETEINT)
}

const cpPage = (a, p) => {
  if (typeof metVuePage == 'function' && metVuePage(a, p)) return
  let A = $CpAppli, n = CP_PRATIQUES.length, sections = cpOuvertes(), pret = cpEtats.length >= n && cpBareme.length >= n
  let moi = typeof CREUX_NIVEAUX == 'undefined' ? null : CREUX_NIVEAUX.moi()
  if (!pret && !sections.length) { p.centrer(2, 14, 'Pas encore disponibles ici', a.x + a.l / 2, a.y + a.h / 2, A.DOUX); return }
  if (!cpNoeud) cpProchain(cpChoix)
  let s = sections.filter(o => o.id == cpSection)[0]
  if (!s) { cpSection = ''; if (!pret) s = sections[0] }
  // La liste : moi, ma classe et le reste s'ils sont ouverts, puis les compétences.
  let L = 142, avant = sections.length + (moi ? 1 : 0), ecart = avant && pret ? 8 : 0, pas = Math.min(38.3, Math.max(26, (a.h - ecart) / (avant + (pret ? n : 0))))
  let y = a.y - a.defiler('cp', a.x, a.y, L, a.h, (avant + (pret ? n : 0)) * pas + ecart - 3)
  if (moi) { cpNiveau(a, p, A, moi, a.x, y, L, pas - 3); y += pas }
  for (let k = 0; k < sections.length; k++) { cpRangeeSection(a, p, A, sections[k], a.x, y, L, pas - 3); y += pas }
  if (ecart) { p.aplat(a.x + 9, y + 1, L - 18, 0.7, A.BORD); y += ecart }
  if (pret) for (let i = 0; i < n; i++) { cpRangee(a, p, A, i, a.x, y, L, pas - 3); y += pas }
  a.finDefiler()
  let x = a.x + L + 16, reste = a.l - L - 16
  if (s) { cpGarde('dessin ' + s.id, () => s.dessiner(a, p, x, a.y, reste, a.h)); return }
  let P = Math.max(176, reste * 0.4), l = reste - P - 16, q = CP_PRATIQUES[cpChoix], e = cpEtats[cpChoix], b = cpBareme[cpChoix]
  // Un nœud que le serveur vient de fermer n'est plus à l'écran.
  if (cpNoeud.genre == 'passif' && !b.forces.length || cpNoeud.genre == 'talent' && !b.talents[CP_PALIER_TALENT.indexOf(cpNoeud.niveau)].length) cpProchain(cpChoix)
  let familles = cpRecoltes(cpChoix), haut = cpTete(p, A, q, e, x, a.y, l)
  cpArbre(a, p, A, q, e, b, x, haut, l, a.y + a.h - haut)
  if (familles.length) a.bouton('cprecolte', x, a.y + a.h - 25, 62, 20, 'Récoltes', A.STYLE_SOMBRE, null, true, () => { cpFamille = familles[0].id; a.detour('recolte') })
  cpPapier(a, p, A, q, e, b, a.x + a.l - P, a.y, P, a.h)
}
if ($CpAppli) { $CpAppli.page('competences', cpPage); $CpAppli.volet('competences', 'competences', 'Arbre') }

// Le second volet, « Récoltes » : il n'existe que si un script donne des familles.
const cpPageRecolte = (a, p) => {
  let A = $CpAppli, familles = cpRecoltes(-1)
  if (!familles.length) return
  let f = familles.filter(o => o.id == cpFamille)[0] || familles[0], P = 224, l = a.l - P - 14
  cpFamille = f.id
  cpRecolteListe(a, p, A, familles, a.x, a.y, l, a.h)
  cpRecoltePapier(a, p, A, f, a.x + a.l - P, a.y, P, a.h)
}
if ($CpAppli) { $CpAppli.page('recolte', cpPageRecolte); $CpAppli.montrer('recolte', false) }
let cpRecolteVue = false

function cpFeter(montee) {
  let q = CP_PRATIQUES[montee], e = cpEtats[montee], b = cpBareme[montee]
  if (!q || !e || !b) return
  let k = CP_PALIER_TALENT.indexOf(e.niveau)
  cpChoix = montee
  cpNoeud = null
  if (typeof CREUX_UI == 'undefined' || !CREUX_UI.annoncer) return
  let suite = k >= 0 && b.talents[k].length ? '\n' + CP_TALENTS[montee][k].nom : b.forces.length ? '\n' + q.passif + ' ' + q.force(b.forces[e.niveau - 2]) : ''
  CREUX_UI.annoncer(q.nom + ' · niveau ' + e.niveau, q.gain(e.gain) + ' ' + (q.bloc ? (e.gain >= 2 ? 'blocs ' : 'bloc ') + q.quoi : q.quoi) + suite, 'fete', 2800, q.objet)
}

/** Ce qui vient d'être fait, d'après ce qui restait avant et ce qui reste après. */
function cpNoter(i, avant, apres) {
  let n = avant && avant.niveau == apres.niveau ? avant.reste - apres.reste : 0, d = cpDernier
  // Un filon ou une course : on additionne tant que les gains se suivent.
  if (d && d.i == i && Date.now() - d.quand < 20000) n += d.n
  cpDernier = { i: i, n: n, quand: Date.now() }
}

ClientEvents.loggedOut(() => {
  if ($CpSuivi && 'vider' in $CpSuivi) $CpSuivi.vider()
  cpDernier = null; cpNoeud = null; cpSection = ''; cpChoix = 0; cpEtats = []; cpBareme = []; cpVersion = -1
})
ClientEvents.tick(() => {
  if (!$CpAppli) return
  let recolte = cpRecoltes(-1).length > 0
  if (recolte != cpRecolteVue) { cpRecolteVue = recolte; $CpAppli.montrer('recolte', recolte) }
  if (!$CpSuivi || !Client.player) return
  cpGarde('suivi', () => {
    let version = Number($CpSuivi.version())
    if (version == cpVersion) return
    let avant = cpVersion, anciens = cpEtats, gagnee = Number($CpSuivi.gagnee())
    cpVersion = version
    cpEtats = cpLire()
    cpBareme = cpLireBareme()
    cpAppliquerBaton()
    let montee = Number($CpSuivi.montee())
    // Plusieurs messages peuvent arriver pendant le même tour du client.
    let montees = []
    for (; montee >= 0 && montees.length < CP_PRATIQUES.length; montee = Number($CpSuivi.montee())) montees.push(montee)
    if (typeof metVueActive == 'function' && metVueActive()) return
    if (avant < 0 || !cpEtats.length) return
    if (gagnee >= 0) cpNoter(gagnee, anciens[gagnee], cpEtats[gagnee])
    // Le seul message : un niveau gagné. L'arbre s'ouvrira dessus.
    montees.forEach(cpFeter)
  })
})

// Bâton arrive séparément. Toujours en fin de liste pour conserver les sept indices de Suivi.
let cpBaton = null
const CP_BATON = {
  nom: 'Bâton', objet: 'creux:baton_lumiere', titre: 'Soin', quoi: 'de portée du soin', bloc: true,
  gain: v => '+' + v, unite: 'trait', texte: 'En magicien principal, vous soignez un ami de plus loin. La réserve reste la même.',
  faire: r => 'Magicien principal, touchez les monstres au bâton. ' + r[0] + ' traits par monstre. Les rebonds ne comptent pas.',
  borne: r => 'Au même endroit, moitié après ' + r[1] + ' coups, plus rien après ' + (2 * r[1]) + ', pendant ' + r[2] + ' minutes.'
}
function cpAppliquerBaton() {
  let b = cpBaton, i = CP_CLES.indexOf('baton')
  if (!b) {
    if (i < 0) return
    CP_CLES.splice(i, 1); CP_PRATIQUES.splice(i, 1)
    cpEtats.splice(i, 1); cpBareme.splice(i, 1)
    if (cpChoix == i) { cpChoix = 0; cpNoeud = null }
    if (cpDernier && cpDernier.i == i) cpDernier = null
    return
  }
  if (i < 0) { i = CP_CLES.length; CP_CLES.push('baton'); CP_PRATIQUES.push(CP_BATON) }
  if (cpEtats.length < i || cpBareme.length < i) return
  let j = b.niveau - 1, bas = j ? b.buts[j - 1] : 0, haut = b.buts[j], fait = b.points / 2
  cpEtats[i] = { niveau: b.niveau, part: haut ? (fait - bas) / (haut - bas) : 1,
    reste: haut ? Math.ceil(haut - fait) : 0, gain: b.gains[j - 1] || 0, suivant: b.gains[j] || 0 }
  cpBareme[i] = { buts: b.buts, gains: b.gains, forces: [], talents: [[], []], regles: b.regles }
}
NetworkEvents.dataReceived('creux_baton25', event => cpGarde('bâton', () => {
  let texte = String(event.data.getString('texte')), avant = cpBaton
  cpBaton = texte ? JSON.parse(texte) : null
  cpAppliquerBaton()
  if (avant && cpBaton && cpBaton.niveau > avant.niveau && typeof CREUX_UI != 'undefined' && CREUX_UI.annoncer) {
    let n = cpBaton.gains[cpBaton.niveau - 2]
    CREUX_UI.annoncer('Bâton · niveau ' + cpBaton.niveau, '+' + n + (n > 1 ? ' blocs' : ' bloc') + ' de portée du soin', 'fete', 2800, CP_BATON.objet)
  }
}))
ClientEvents.loggedOut(() => { cpBaton = null; cpAppliquerBaton() })
