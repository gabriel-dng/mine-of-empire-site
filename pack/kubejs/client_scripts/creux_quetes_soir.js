// priority: -245
// D-312. La sélection du soir ne remplace jamais celle de l'arbre. Les filtres de visibilité restent ceux du livre.
let qsPlein = '', qsRelu = false, qsDonnees = null, qsDeparts = false, qsChoix = '', qsTontes = null, qsRecherche = false, qsSuivant = 0, qsCache = null
const QS_BUTS = {
  C10001: 'Suivez le chemin au nord et parlez aux gens du camp.',
  C10002: 'Posez la mairie avec l’outil de construction à moins de 160 pas du bassin puis touchez-la.',
  C10003: 'Ouvrez le coffre au fond de la cave, à l’est du campement.',
  C10004: 'Montez par la tourelle, manivelle en main. Clic droit maintenu sur la vanne pour l’ouvrir. Laissez courir l’eau un moment puis refermez-la de même.',
  C10005: 'Passez deux nuits à moins de 450 pas du bassin. Dormir compte.',
  C10006: 'Broyez 48 pavés à la meule du bassin, à la manivelle. Déposez la pierre broyée dans le coffre du bassin.',
  C10007: 'Après vos deux nuits, laissez 32 pierres broyées au coffre du bassin. Portez les 32 mortiers au coffre de l’arche. Prenez-y enfin la clé et posez-la, clic droit sous la brèche.',
  C10008: 'Passez la grille à l’est du bassin. Manivelle en main, clic droit maintenu sur la vanne centrale pour quatre crans. Battez ensuite les dernières bêtes.',
  C10009: 'Ouvrez la vanne en haut de la tourelle à la manivelle.',
  C10010: 'Dès l’aube suivante, rejoignez le visiteur au pied de l’arche.',
  C100F1: 'Construisez une tour de garde et postez-y un garde.',
  C100F2: 'Rejoignez le pied du Fil, au nord du bassin.',
  C100F3: 'Ramassez un éclat par jour au pied du Fil. Donnez-en trois à Nine au campement, éclats en main.',
  C100F4: 'Approchez à moins de 60 pas de la grande roue, au sud-est du bassin.',
  C100F5: 'Logez dix habitants en ville.',
  E70001: 'À moins de 128 pas de la mairie, plantez 24 cultures irriguées dans un carré de 9 × 9. Touchez ensuite un plant près du milieu, accroupi, main vide.',
  E70002: 'Dans le même carré de 9 × 9, gardez 24 plants irrigués dont 12 mûrs, de 3 sortes au moins. Avant de récolter, touchez un plant près du milieu, accroupi, main vide.',
  E70003: 'À deux joueurs ou plus, préparez à l’établi 10 brochettes, 10 sandwichs aux œufs et 10 assiettes de bacon aux œufs au total.',
  E70004: 'Fabriquez et posez 6 lanternes : à la mairie, au bassin, trois en chemin et à la scierie. Touchez-les dans cet ordre, accroupi, main vide.',
  E70005: 'De nuit, touchez les 6 lanternes dans le même ordre, de la mairie à la scierie, accroupi, main vide.',
  E70006: 'Faites 6 tontes aux cisailles et fabriquez 3 teintures de couleurs différentes à l’établi.',
  E70007: 'À moins de 128 pas de la mairie, suspendez 3 bannières de couleurs différentes, avec vos teintures. Juste au-dessus de chacune, posez côte à côte 4 laines de la même couleur, à 2 pas au plus. Touchez chaque bannière, accroupi, main vide.',
  E70008: 'Aux Grands travaux, choisissez un ouvrage à poser, pas un lot d’équipement. Installez-le en ville.',
  E70009: 'Logez 8 habitants dont 2 gardes en poste.',
  E7000A: 'Repoussez une attaque près de la mairie avec vos deux gardes.',
  E7000B: 'Dégagez les 3 poches à l’est de la Carrière.',
  E7000C: 'Battez le maître de la Carrière et reprenez les Abords, à la scierie.',
  E70010: 'De nuit, battez 6 monstres entre 240 et 500 pas du bassin. Deux au plus comptent par coin de 48 pas.',
  E70011: 'Battez 4 squelettes à moins de 160 pas de la scierie. Deux au plus comptent par coin de 48 pas.'
}
// Seul le bandeau abrège la consigne, sur deux lignes. Les détails et la carte restent sur la fiche.
const QS_RESUMES = {
  C10002: 'Posez la mairie à moins de 160 pas du bassin puis touchez-la.',
  C10004: 'Manivelle en main, ouvrez la vanne de la tourelle puis refermez-la.',
  C10006: 'Broyez 48 pavés et livrez la pierre au coffre du bassin.',
  C10007: 'Livrez 32 mortiers au coffre de l’arche puis posez la clé sous la brèche.',
  C10008: 'Manivelle en main, fermez la vanne sous le bassin de quatre crans.',
  C100F3: 'Donnez à Nine trois éclats ramassés au pied du Fil, un par jour.',
  E70001: 'En ville, plantez 24 cultures irriguées puis touchez-en une, accroupi, main vide.',
  E70002: 'Sur 24 plants, 12 mûrs de 3 sortes. Touchez-en un, accroupi, main vide.',
  E70003: 'À deux, préparez 10 brochettes, 10 sandwichs et 10 bacons aux œufs.',
  E70004: 'De la mairie à la scierie, posez 6 lanternes et touchez-les, accroupi, main vide.',
  E70005: 'De nuit, touchez les 6 lanternes dans l’ordre, accroupi, main vide.',
  E70006: 'Faites 6 tontes et fabriquez 3 teintures de couleurs différentes.',
  E70007: 'En ville, touchez 3 bannières de 3 couleurs sous 4 laines, accroupi, main vide.',
  E70008: 'Installez en ville un ouvrage à poser des Grands travaux.',
  E70010: 'De nuit, battez 6 monstres entre 240 et 500 pas du bassin, 2 par coin.',
  E70011: 'Battez 4 squelettes à moins de 160 pas de la scierie, 2 par coin.'
}
// D-351. Chantier ouvert, la page des Grands travaux est cachée : la consigne mène au tableau.
const QS_CHANTIER = {
  E70008: ['Au tableau du chantier, en ville, choisissez un ouvrage, pas un lot d’équipement. Apportez ce qu’il demande. S’il ne se bâtit pas tout seul, posez-le là où le tableau l’indique.',
    'Au tableau du chantier, faites bâtir un ouvrage en ville.']
}
function qsConsigneMairie(k, court, fini) {
  if (k != 'E70008' || typeof mqActive != 'function' || !mqActive()) return ''
  if (fini) return mqFermee() ? '' : 'Un ouvrage de la ville est en service.'
  if (mqFermee()) return MQ_FERMEE + (court ? '' : ' À son retour, achetez-y un ouvrage à poser.')
  return (court ? 'Achetez à la mairie un ouvrage pour la ville.' : 'À la mairie, achetez un ouvrage à poser, pas un lot d’équipement. Posez-le si la mairie vous le demande.')
}
function qsConsigne(k, court, fini) {
  let mairie = qsConsigneMairie(k, court, fini)
  if (mairie) return mairie
  let c = qsDonnees && qsDonnees.chantier && QS_CHANTIER[k]
  return c ? c[court ? 1 : 0] : (court ? QS_RESUMES : QS_BUTS)[k]
}
const QS_POINTS = {
  C10001: [-34, -8989], C10002: [0, -9000], C10003: [80, -8960], C10004: [-81, -9000],
  C10005: [-34, -8989], C10006: [0, -9000], C10007: [-64, -9000], C10008: [28, -9000],
  C10009: [-81, -9000], C10010: [-64, -9000], C100F2: [0, -9399], C100F3: [0, -9391], C100F4: [170, -8860],
  E70010: [0, -9300], E40010: [329, -9393]
}
function qsMenuActif() { return !!qsDonnees && !!qsDonnees.menu }
function qsActif() { return !!qsDonnees && qsDonnees.ouvert }
function qsCode(o) { return qtCode(o).slice(-6).toUpperCase() }
function qsFiche(v, tu) {
  let s = qsDonnees
  if (!s || tu) return
  let k = qsCode(v.o), gain = s.gains[k], t = v.taches[0]
  if (gain && v.dons.length) v.dons[0].nom = gain[0] + (gain[0] == 1 ? ' méreau' : ' méreaux') + (gain[1] ? ' · ' + gain[1] + ' XP · coffre' : ' pour la ville')
  if (!s.ouvert || !t || v.mairieProjet) return
  if (s.histoire && s.histoire[k] && v.ouvert && !v.dons.length) v.dons.push({ nom: '+' + s.histoire[k] + ' XP', objet: QT.A.objet('minecraft:experience_bottle'), equipe: true })
  let phrase = qsConsigne(k, false, v.fini)
  if (phrase) {
    v.resume = qsConsigne(k, true, v.fini)
    v.livre = true
    v.textes = [{ t: phrase, agir: true }]
  }
  let m = s.mesures[k]
  if (m) {
    t.n = t.fini ? m[1] : Math.min(m[0], m[1]); t.but = m[1]; t.part = t.n / t.but
    t.compte = t.n + ' / ' + t.but
    if (!t.fini && m[2]) {
      v.textes.push({ t: m[2], agir: false })
      // Plusieurs preuves pour une seule tâche FTB. Une jauge pleine ne suffit pas.
      if (t.n == t.but) {
        for (let suite of m[2].split(' · ')) {
          let n = suite.match(/^(\d+)\/(\d+)/)
          if (n && Number(n[1]) >= Number(n[2])) continue
          t.reste = { compte: suite, part: n ? Number(n[1]) / Number(n[2]) : null }
          break
        }
      }
    }
  } else v.taches.forEach(a => { if (!a.compte && a.estObjet && a.but == 1 && !a.o.hideProgressNumbers()) a.compte = (a.fini ? '1' : '0') + ' / 1' })
  if (v.fini || !v.ouvert) return
  let point = QS_POINTS[k]
  if (point && !t.lieux.length) {
    let publicId = /^C1000[1256]$/.test(k) ? k : ''
    t.lieux.push({ x: point[0], z: point[1], mot: 'Lieu', publicId: publicId })
  }
  if (s.mairie && (/^E7000[123456789A]$/.test(k) || /^(C3|E[2356])/.test(k))) t.lieux.unshift({ x: s.mairie[0], z: s.mairie[1], mot: 'Mairie' })
  if (k == 'E70004') t.nom = 'Mairie, bassin et scierie à 32 pas au plus. Les trois feux du chemin à 40 pas au moins des autres.'
}
// Les trois départs des Lavoirs, dans l'ordre du livre. Une piste porte le code de son départ.
const QS_DEPARTS = ['E70001', 'E70004', 'E70006']
// Le ou les départs d'une étape, remontés dans les dépendances du livre. Les combats partent d'une autre porte.
function qsRacines(q, vus) {
  let l = [], k = qsCode(q), parents = 0
  vus = vus || {}
  if (vus[k]) return l
  vus[k] = true
  qtListe(q.streamDependencies().toList()).forEach(o => {
    let d = o.getRelatedQuest()
    if (d && qsCode(d).slice(0, 2) == 'E7') { parents++; qsRacines(d, vus).forEach(r => { if (l.indexOf(r) < 0) l.push(r) }) }
  })
  return parents ? l : [k]
}
// Un choix explicite : un départ, ou « Suivre » sur une étape d'une seule piste. Le serveur le garde pour ce joueur.
// « Ne plus suivre » un combat rend la main aux pistes.
function qsChoisir(q, lacher) {
  if (!qsActif() || qsCode(q).slice(0, 2) != 'E7') return
  let l = qsRacines(q)
  if (l.length != 1 || !!lacher != (l[0] == qsChoix) || lacher && l[0] != 'E70012') return
  qsChoix = lacher ? '' : l[0]
  qsCache = null
  Client.player.sendData('creux_quetes_soir', { piste: qsChoix || 'aucune' })
}
// La piste choisie. Si elle n'a rien à faire pour l'instant, la suivante dans l'ordre du livre, sans regarder qui y travaille.
function qsPiste(etapes) {
  let sur = k => etapes.find(b => b.racines.indexOf(k) >= 0), i = QS_DEPARTS.indexOf(qsChoix)
  if (!qsChoix) return null
  return sur(qsChoix) || i >= 0 && (sur(QS_DEPARTS[(i + 1) % 3]) || sur(QS_DEPARTS[(i + 2) % 3])) || null
}
function qsSelection(vue) {
  if (qsCache && qsCache.vue == vue) return qsCache
  let s = qtDonnees(), histoire = [], lavoirs = [], combats = [], reste = [], gains = []
  if (!s) return null
  vue.chapitres.forEach(c => {
    let g = qsCode(c.o).slice(0, 2)
    c.quetes.forEach(q => {
      let a = { c: c, q: q }
      if (s.d.isCompleted(q)) {
        if (s.d.hasUnclaimedRewards(s.moi, q)) gains.push(a)
        return
      }
      if (!qtOuverte(s.d, q) || qsCode(q) == 'E70012') return
      // Lanternes fabriquées et teintures sont des totaux de carrière. Les tontes
      // antérieures à la première vue peuvent également dater de Port-Sec.
      let k = qsCode(q), m = qsDonnees.mesures[k]
      let part = s.d.getRelativeProgress(q) / 100
      if (typeof mqAvance == 'function') part = mqAvance(q, false, part)
      a.commence = part > 0 || !!(m && m[0] > (k == 'E70006' ? qsTontes : 0))
      if (g == 'E7') {
        a.racines = qsRacines(q)
        if (a.racines.some(k => QS_DEPARTS.indexOf(k) >= 0)) lavoirs.push(a); else combats.push(a)
      }
      else if ((g == 'C1' && !qsDonnees.suite || g == 'D1') && !q.isOptional()) histoire.push(a)
      else reste.push(a)
    })
  })
  // Le choix personnel reste prioritaire, quoi que fassent les équipiers. Les combats ne se proposent qu'à défaut d'étape principale.
  // Un combat suivi cède la place dès que la suite commune des pistes s'ouvre.
  let choix = qsPiste(lavoirs.some(b => b.racines.length > 1) ? lavoirs : lavoirs.concat(combats))
  let a = histoire[0] || choix || lavoirs.find(b => b.commence) || lavoirs[0] || combats[0] || gains[0] || reste[0]
  if (!a) return null
  let fiche = qtDetailler(qtLireQuete(a.q, s.d, s.moi), a.c, s.d, s.moi)
  let neuf = !a.commence && !fiche.taches.some(t => t.part > 0) && !a.c.quetes.some(q => !/^E7001[012]$/.test(qsCode(q)) && s.d.isCompleted(q))
  // L'étape du moment de chaque piste. Toujours à un clic, même si le groupe a déjà commencé.
  let pistes = QS_DEPARTS.map(k => lavoirs.find(b => b.racines.length == 1 && b.racines[0] == k)).filter(b => b)
  let departs = neuf && !choix && a == lavoirs[0] && pistes.length > 1 ? pistes : []
  return qsCache = { vue: vue, neuf: neuf, fiche: fiche, chapitre: a.c, departs: departs, pistes: pistes.length > 1 || combats.indexOf(a) >= 0 ? pistes : [], histoire: histoire.length }
}
function qsAller(a, chapitre, quete) {
  qsDeparts = false
  qtMot = ''
  qtAller(chapitre, quete)
  if (qsMenuActif()) { if (!QT.A.montre('quetes')) a.detour('quetes'); qmDetail = !!quete }
  else a.detour('chapitres')
}

// D-336. Le chiffre et la jauge décrivent le même objectif, en unités du livre.
// Une étape masquée ou absente n'est jamais transformée en faux « 0 / 1 ».
function qsObjectif(q) {
  if (q.prendre) return { phrase: 'Récupérez votre récompense dans la fiche.', part: 1, compte: 'Terminé' }
  let t = q.taches.find(e => !e.fini), texte = q.textes.find(e => e.agir)
  if (q.mairieProjet && (t || q.noteMairie)) return { phrase: t ? t.nom : q.noteMairie, part: null, compte: q.mot }
  if (!t) return { phrase: texte ? texte.t : 'Consultez la fiche de la quête.', part: q.part, compte: q.mot }
  let multiple = q.taches.length > 1, phrase = !multiple && texte ? q.resume || texte.t : t.nom
  if (t.estObjet) phrase = (t.remettre ? 'Remettre ' : 'Obtenir ') + t.nom
  if (multiple) phrase = 'Objectif ' + (q.taches.indexOf(t) + 1) + '/' + q.taches.length + ' · ' + phrase
  if (t.reste) return { phrase: phrase, part: t.reste.part, compte: t.reste.compte }
  let compte = t.compte, part = t.part
  if (t.estObjet && compte) {
    let n = Math.min(t.but, t.a)
    compte = n + ' / ' + t.but
    part = n / t.but
  }
  return { phrase: phrase || 'Consultez la fiche de la quête.', part: compte ? part : null, compte: compte || 'En cours' }
}
// D-341. Remplacer la vue provisoire de Port-Sec ici quand son dessin sera prêt.
const QS_VUES = {
  ville: { chemin: 'creux:textures/gui/objectifs/ville.png' },
  pays: { chemin: 'creux:textures/gui/pays/2_1_0.png' },
  soir: { chemin: 'creux_ecrans:textures/soir.png', rapport: 1024 / 784, centre: 0.54 },
  lavoir: { chemin: 'creux:textures/gui/quetes/lavoir.png', rapport: 3, centre: 0.553, axe: 0.91 }
}
const QS_IMAGES = {}
function qsImage(nom) {
  if (!QS_IMAGES[nom]) {
    let chemin = QS_VUES[nom] ? QS_VUES[nom].chemin : 'creux:textures/gui/competences/' + nom + '.png'
    QS_IMAGES[nom] = Java.loadClass('net.minecraft.resources.ResourceLocation').parse(chemin)
  }
  return QS_IMAGES[nom]
}
// Le même cadrage pour les deux fondus. Le dessin reste discret derrière la consigne.
// Part du bandeau, à gauche, où le texte se lit. Jamais moins large que la consigne la plus étroite.
function qsSombre(l) { return Math.min(1, Math.max(l < 485 ? 0.58 : 0.445, 260 / l)) }
function qsBande(p, x, y, l, h, nom) {
  let vue = QS_VUES[nom], image = qsImage(nom)
  let u = Math.min(1, l / h / vue.rapport), v = Math.min(1, h / l * vue.rapport)
  let haut = Math.max(0, Math.min(1 - v, vue.centre - v / 2)), gauche = (1 - u) * (vue.axe || 0.5)
  p.pave(x, y, l, h, 5, 0xff160f09 | 0)
  p.image(image, x, y, l, h, 5, gauche, haut, gauche + u, haut + v, 0.655)
  p.pave(x, y, l, h, 5, 0xab1a110c | 0)
  let debut = qsSombre(l)
  p.image(image, x + l * debut, y, l * (1 - debut), h, 5, gauche + u * debut, haut, gauche + u, haut + v, 0.38)
}
function qsVoirPistes(a) {
  if (qsMenuActif()) a.detour('quetes')
  qsDeparts = true
}
function qsVedette(a, p, r, x, y, l, h) {
  let A = QT.A, q = r && r.fiche, marge = l < 440 ? 12 : 20, X = x + marge, w = l - marge * 2
  qsBande(p, x, y, l, h, r && qsCode(r.chapitre.o).slice(0, 2) == 'E7' ? 'lavoir' : 'soir')
  let titre = q ? q.nom : 'Aucune quête en cours'
  let etat = q ? r.chapitre.nom + '   ·   ' + (q.prendre ? 'Récompense à prendre' : r.histoire ? 'Histoire en cours' : r.neuf ? 'Nouveau' : 'En cours') : 'Ce soir'
  let taille = p.largeur(3, 24, titre) > w * 0.6 ? 18 : 24
  let objectif = q && qsObjectif(q)
  let ecrire = large => qtListe(p.lignes(0, 12, objectif.phrase, Math.min(w * 0.82, Math.max(236, large)), 2))
  let lignes = objectif ? ecrire(l * qsSombre(l) - marge - 4) : []
  if (lignes.some(t => String(t).endsWith('…'))) lignes = ecrire(w * (l < 485 ? 0.82 : 0.55)) // mieux vaut déborder un peu que couper une consigne
  // Avec les trois cartes dessous, le bandeau est plus bas : mêmes lignes, moins d'air.
  let m = h < 140 ? { etat: 19, titre: 42, ligne: 59, jauge: 68, bouton: 83, haut: 119 } : { etat: 25, titre: 54, ligne: 75, jauge: 88, bouton: 108, haut: 151 }
  let Y = y + (h - m.haut) / 2 - (lignes.length > 1 ? 7 : 0)
  p.ecrire(1, 11, p.court(1, 11, etat, w), X, Y + m.etat, A.OR)
  p.ecrire(3, taille, p.court(3, taille, titre, w), X, Y + m.titre, A.CRAIE)
  if (!q) {
    a.bouton('qs_chapitres', X, Y + m.ligne + 3, 126, 26, 'Voir les chapitres', A.STYLE_LAITON, null, true, () => a.detour(qsMenuActif() ? 'quetes' : 'chapitres'))
    return
  }
  lignes.forEach((t, i) => p.ecrire(0, 12, t, X, Y + m.ligne + 14 * i, A.CRAIE))
  if (lignes.length > 1) Y += 14
  let compte = p.court(1, 11, objectif.compte, w * 0.5)
  let barre = Math.min(190, w - p.largeur(1, 11, compte) - 9)
  if (objectif.part != null) p.jauge(X, Y + m.jauge, barre, 4, objectif.part, 0xff796147 | 0, A.LAITON)
  p.ecrire(1, 11, compte, X + (objectif.part != null ? barre + 9 : 0), Y + m.jauge + 6, A.OR)
  let bouton = r.departs.length ? 'Choisir parmi ' + r.departs.length + ' pistes' : q.prendre ? 'Voir le gain' : 'Voir la quête'
  a.bouton('qs_ouvrir', X, Y + m.bouton, 126, 26, bouton, A.STYLE_LAITON, null, true, () => {
    if (r.departs.length) qsVoirPistes(a)
    else qsAller(a, r.chapitre.id, q.id)
  })
  if (!r.departs.length && r.pistes.length) {
    a.bouton('qs_pistes', X + 136, Y + m.bouton, 156, 26, r.histoire ? 'Pistes des Lavoirs' : 'Choisir une autre piste', A.STYLE_SOMBRE, null, true, () => qsVoirPistes(a))
    if (!A.ILLUSTRE) p.contour(X + 136, Y + m.bouton, 156, 26, 4, 0.7, A.LAITON)
  }
}
function qsPistes(a, p, r) {
  let x = a.x, l = a.l, A = QT.A, y = a.y + 5 - a.defiler('qs_', x, a.y, l, a.h, 56 + 56 * r.pistes.length)
  p.ecrire(3, 16, r.departs.length ? 'Par où commencer ?' : 'Choisir une piste', x, y + 20, A.CRAIE)
  a.bouton('qs_retour', x + l - 105, y, 105, 23, qsMenuActif() ? 'Retour' : 'Retour à ce soir', A.STYLE_SOMBRE, null, true, () => { qsDeparts = false })
  r.pistes.forEach((b, i) => {
    let haut = y + 38 + i * 56, vise = a.zone('qs_dep' + i, x, haut, l, 50, () => {
      qsChoisir(b.q)
      qsAller(a, b.c.id, qtCode(b.q))
    })
    p.pave(x, haut, l, 50, 5, vise ? A.BOIS_VISE : A.BOIS)
    p.objet(qtObjet(b.q) || A.objet('minecraft:paper'), x + 10, haut + 13, 24)
    p.ecrire(2, 12, p.court(2, 12, qtNu(b.q.getTitle().getString()), l - 72), x + 45, haut + 20, A.CRAIE)
    p.ecrire(0, 10, p.court(0, 10, qsConsigne(qsCode(b.q), true) || qsConsigne(qsCode(b.q)) || 'Voir la quête', l - 72), x + 45, haut + 36, A.DOUX)
    p.droite(2, 15, '›', x + l - 12, haut + 29, A.OR)
  })
  a.finDefiler()
}
// Ce que rapporte un contrat, calé à droite : la pièce et l'objet, un chiffre chacun. Plafond atteint : l'objet seul.
function qsGain(p, b, prix, droite, base) {
  let gains = []
  if (b.qte) gains.push([b.pile, b.qte])
  if (prix) gains.push([QT.A.objet('creux:mereau'), prix])
  gains.forEach(g => {
    p.droite(1, 10.7, String(g[1]), droite, base, QT.A.CRAIE)
    droite -= p.largeur(1, 10.7, String(g[1])) + 16
    p.objet(g[0], droite, base - 10, 12)
    droite -= 8
  })
  return droite
}
const QS_VERT = 0xff8fc46f | 0
// La coche en carrés, comme les dessins du jeu, sur le coin de l'image.
function qsCoche(p, x, y) {
  p.pave(x, y, 15, 15, 7.5, QS_VERT)
  ;[[3, 7], [4.5, 8.5], [6, 10], [7.5, 8.5], [9, 7], [10.5, 5.5]].forEach(c => p.aplat(x + c[0], y + c[1] - 1, 1.6, 2.4, 0xff160f09 | 0))
}
function qsContratsOnglets() { return typeof cdjParOnglets == 'function' && cdjParOnglets() }
function qsCourts(a, p, lignes, x, y, l, espace) {
  if (qsContratsOnglets()) return qsNouveauxContrats(a, p, lignes, x, y, l, 0, espace)
  let A = QT.A, etroit = l < 485, e = espace || 10, w = etroit ? l : (l - 2 * e) / 3, h = etroit ? 49 : 61
  let vise = a.zone('qs_contrats', x, y + (espace ? 0 : 4), l, 29, () => { if (typeof qmRegistre != 'undefined') qmRegistre = false; a.detour('contrats') })
  p.ecrire(3, 14.7, 'Contrats du jour', x, y + 25, A.CRAIE)
  p.droite(1, 11, 'Tout voir  ›', x + l - 1, y + 25, vise ? A.CRAIE : A.OR)
  lignes.forEach((suivant, i) => {
    // Un contrat rempli reste coché un instant sous les yeux du joueur, puis le suivant prend sa place.
    let rempli = typeof cdjRempli == 'function' ? cdjRempli(i) : null, b = rempli || suivant, fini = b.n >= b.but
    let X = x + (etroit ? 0 : (w + e) * i), Y = y + (espace ? 29 + e : 35) + (etroit ? (espace ? h + e : 55) * i : 0)
    let actif = a.zone('qs_c' + i, X, Y, w, h, () => { if (rempli) delete cdjRemplis[i]; if (typeof qmRegistre != 'undefined') qmRegistre = false; cdjChoix = i; a.detour('contrats') })
    p.pave(X, Y, w, h, 5, actif ? 0xff5d402c | 0 : 0xff463022 | 0)
    if (fini) p.contour(X, Y, w, h, 5, 1.2, QS_VERT)
    let cote = etroit ? 26 : 30, tx = X + cote + 19
    let image = ['cultures', 'minage', 'epee'][i]
    if (i == 0 && b.objet != 'minecraft:wheat' && b.objet != 'minecraft:carrot') p.objet(b.icone, X + 10, Y + (etroit ? 7 : 11), cote)
    else p.imageRonde(qsImage(image), X + 10, Y + (etroit ? 7 : 11), cote, cote, 3)
    let titre = p.largeur(2, 12, b.titre) <= w - cote - 27 ? 12 : 9.5
    p.ecrire(2, titre, p.court(2, titre, b.titre, w - cote - 27), tx, Y + (etroit ? 16 : 21), A.CRAIE)
    if (fini) qsCoche(p, X + cote + 1, Y + cote - (etroit ? 6 : 2))
    p.ecrire(1, 10.7, fini ? 'Fait' : b.n + ' / ' + b.but, tx, Y + (etroit ? 30 : 37), fini ? QS_VERT : A.OR)
    qsGain(p, b, fini ? b.verse : b.prix, X + w - 10, Y + (etroit ? 30 : 37))
    p.jauge(X + 10, Y + h - (etroit ? 8 : 13), w - 20, 3, b.n / b.but, 0xff664a34 | 0, fini ? QS_VERT : A.LAITON)
  })
}
// D-351. Trois cartes : le chantier de la ville, les contrats du jour, la conquête. Seulement quand le chantier est ouvert.
const QS_LARGE = 3600 // blocs montrés ; l'image va de -12800 à 0 et de -10080 à 2720
function qsCadre(a, p, id, X, Y, w, h, clic) {
  let vise = a.zone(id, X, Y, w, h, clic)
  p.pave(X, Y, w, h, 5, vise ? 0xff5d402c | 0 : 0xff463022 | 0)
  p.contour(X, Y, w, h, 5, 0.7, vise ? QT.A.LAITON : 0xff664a34 | 0)
}
// Dessin en haut, puis le nom, l'effet sur deux lignes au plus et l'avancée. « dessin » est la hauteur de l'image, 0 en fenêtre étroite.
function qsCarte(p, c, X, Y, w, h, dessin) {
  let A = QT.A, y = Y + dessin, compte = c.but ? c.fait + ' / ' + c.but + (c.unite ? ' ' + c.unite : '') : ''
  if (p.largeur(1, 10.7, compte) > w * 0.55) compte = c.fait + ' / ' + c.but
  p.ecrire(3, 13, p.court(3, 13, c.nom, w - 20), X + 10, y + 16, A.CRAIE)
  qtListe(p.lignes(0, 10.5, c.effet, w - 20, 2)).forEach((t, i) => p.ecrire(0, 10.5, t, X + 10, y + 30 + 12 * i, A.DOUX))
  if (!c.but) return
  let large = p.largeur(1, 10.7, compte)
  p.jauge(X + 10, Y + h - 13, w - 29 - large, 3, Math.min(1, c.fait / c.but), 0xff664a34 | 0, c.fait >= c.but ? QS_VERT : A.LAITON)
  p.droite(1, 10.7, compte, X + w - 10, Y + h - 8, A.OR)
}
function qsDessinVille(p, c, X, Y, w, h) {
  let t = Math.min(1, 3 * h / w)
  p.portrait(qsImage('ville'), X + 1, Y + 1, w - 2, h, 4, 0, (1 - t) / 2, 1, (1 + t) / 2)
  if (c.objet) p.objet(QT.A.objet(c.objet), X + w - 48, Y + h - 42, 36)
}
function qsDessinPays(p, c, X, Y, w, h) {
  let o = c.lieu, k = QS_LARGE / (w - 2), x = Math.max(-12800, Math.min(-QS_LARGE, o[0] - QS_LARGE / 2)), z = Math.max(-10080, Math.min(2720 - h * k, o[1] - h * k / 2)), u = v => (v + 12800) / 12800, t = v => (v + 10080) / 12800
  p.portrait(qsImage('pays'), X + 1, Y + 1, w - 2, h, 4, u(x), t(z), u(x + QS_LARGE), t(z + h * k))
  let px = X + 1 + (o[0] - x) / k, py = Y + 1 + (o[1] - z) / k
  if (px < X + 8 || px > X + w - 8 || py < Y + 8 || py > Y + h - 8) return // hors de l'image du pays : la carte, sans point
  p.pave(px - 6, py - 6, 12, 12, 6, QT.A.CRAIE)
  p.pave(px - 4.5, py - 4.5, 9, 9, 4.5, [0xff8a5cc7 | 0, 0xffef992e | 0, 0xff388fe3 | 0][c.etat])
}
// Les trois contrats dans une seule carte : le titre entier, puis la jauge, le compte et le gain sur la même ligne.
function qsListe(a, p, lignes, X, Y, w, h) {
  if (qsContratsOnglets()) return qsNouveauxContrats(a, p, lignes, X, Y, w, h)
  let A = QT.A, pas = (h - 27) / 3
  let vise = a.zone('qs_contrats', X, Y, w, 25, () => { if (typeof qmRegistre != 'undefined') qmRegistre = false; a.detour('contrats') })
  p.pave(X, Y, w, h, 5, 0xff463022 | 0)
  if (vise) p.pave(X + 3, Y + 3, w - 6, 21, 4, 0xff5d402c | 0)
  p.contour(X, Y, w, h, 5, 0.7, 0xff664a34 | 0)
  p.ecrire(3, 13, 'Contrats du jour', X + 10, Y + 17, A.CRAIE)
  p.droite(1, 12, '›', X + w - 10, Y + 17, A.OR)
  lignes.forEach((suivant, i) => {
    let rempli = typeof cdjRempli == 'function' ? cdjRempli(i) : null, b = rempli || suivant, fini = b.n >= b.but, y = Y + 25 + pas * i, tx = X + 39, fin = X + w - 10
    if (a.zone('qs_c' + i, X + 3, y, w - 6, pas, () => { if (rempli) delete cdjRemplis[i]; if (typeof qmRegistre != 'undefined') qmRegistre = false; cdjChoix = i; a.detour('contrats') })) p.pave(X + 3, y, w - 6, pas, 4, 0xff5d402c | 0)
    if (i == 0 && b.objet != 'minecraft:wheat' && b.objet != 'minecraft:carrot') p.objet(b.icone, X + 10, y + 4, 22)
    else p.imageRonde(qsImage(['cultures', 'minage', 'epee'][i]), X + 10, y + 4, 22, 22, 3)
    if (fini) qsCoche(p, X + 21, y + 14)
    let taille = p.largeur(2, 11, b.titre) <= fin - tx ? 11 : 9.5
    p.ecrire(2, taille, p.court(2, taille, b.titre, fin - tx), tx, y + 13, A.CRAIE)
    let compte = fini ? 'Fait' : b.n + ' / ' + b.but, bout = qsGain(p, b, fini ? b.verse : b.prix, fin, y + 26), large = p.largeur(1, 10, compte)
    p.droite(1, 10, compte, bout, y + 26, fini ? QS_VERT : A.OR)
    if (bout - large - 6 - tx > 12) p.jauge(tx, y + 21, bout - large - 6 - tx, 3, Math.min(1, b.n / b.but), 0xff664a34 | 0, fini ? QS_VERT : A.LAITON)
  })
}
// Même identifiant pour la carte, la coche temporaire et la ligne de destination.
function qsNouveauxContrats(a, p, lignes, x, y, l, h, espace) {
  let A = QT.A, colonne = !!h, empiler = l < 485, e = espace || 10, w = colonne || empiler ? l : (l - 2 * e) / 3
  let pas = colonne ? (h - 27) / 3 : empiler ? (espace ? 49 + e : 55) : 61
  if (colonne) p.pave(x, y, l, h, 5, A.BOIS)
  let bouton = colonne ? l - 8 : 122, X = x + l - bouton - (colonne ? 4 : 0)
  if (!colonne) cdjTexte(p, 3, 14, 'Contrats du jour', x, y + (espace ? 17 : 24), l - bouton - 6, A.CRAIE)
  a.bouton('qs_contrats', X, y + (espace ? 0 : colonne ? 3 : 6), bouton, colonne ? 19 : 23,
    'Tous les contrats', A.STYLE_LAITON, null, true, () => { if (typeof qmRegistre != 'undefined') qmRegistre = false; cdjFiltre = false; a.detour('contrats') })
  lignes.forEach((r, i) => {
    let gauche = x + (empiler || colonne ? 0 : (w + e) * i)
    let haut = y + (espace ? 23 + e : colonne ? 25 : 35) + (empiler || colonne ? pas * i : 0)
    let hauteur = colonne ? pas : empiler ? 49 : espace ? 53 : 61, cote = colonne ? 20 : 26
    let vise = a.zone('qs_c' + i, gauche, haut, w, hauteur, () => {
      delete cdjRemplis['@' + r.id]
      cdjSelection(r.section, r.id)
      a.detour('contrats')
    })
    if (!colonne || vise) p.pave(gauche, haut, w, hauteur, 4, vise ? A.BOIS_VISE : 0xff463022 | 0)
    let tx = gauche + cote + 12, largeur = w - cote - 19, base = haut + (colonne ? 12 : empiler ? 15 : 19)
    p.objet(r.icone, gauche + 6, haut + (colonne ? 4 : 8), cote)
    if (r.fini) qsCoche(p, gauche + cote - 5, haut + (colonne ? 13 : 20))
    cdjTexte(p, 2, colonne ? 10 : 11, r.titre, tx, base, largeur, A.CRAIE)
    let lot = r.lot[0], prix = cdjPrix(r), fin = gauche + w - 7
    let compte = r.fini ? 'Fait' : cdjCompte(r)
    base += colonne ? 13 : 15
    ;[[prix, 'creux:mereau'], [lot && lot.n, lot && lot.objet]].forEach(g => {
      if (!g[0]) return
      let n = String(g[0]), taille = p.largeur(1, 9.5, n) + 15
      if (fin - taille < tx + 25) return
      p.droite(1, 9.5, n, fin, base, A.CRAIE)
      p.objet(A.objet(g[1]), fin - taille, base - 10, 12)
      fin -= taille + 5
    })
    let xp = '+' + r.xp + ' XP', place = p.largeur(1, 9.5, xp)
    if (fin - place - 5 >= tx + p.largeur(1, 10, compte)) {
      p.droite(1, 9.5, xp, fin, base, A.DOUX)
      fin -= place + 5
    }
    cdjTexte(p, 1, 10, compte, tx, base, fin - tx, r.fini ? QS_VERT : A.OR)
    if (!colonne) cdjBarre(p, r, gauche + 9, haut + hauteur - 10, w - 18, false)
  })
}
function qsTrois(a, p, lignes, x, y, l, h, paysSeul) {
  let v = qsDonnees, etroit = l < 491, X = x, cartes = [], dessin = etroit ? 0 : h - 71
  cartes.push((X, Y, w, h) => {
    let carte = v.carteMairie || v.chantier
    qsCadre(a, p, v.carteMairie ? 'qs_mairie' : 'qs_chantier', X, Y, w, h, () => {
      if (!v.carteMairie && typeof chDemande != 'undefined') chDemande = 'chantier'
      a.detour('ville')
    })
    if (dessin) qsDessinVille(p, carte, X, Y, w, dessin)
    qsCarte(p, carte, X, Y, w, h, dessin)
  })
  if (!paysSeul && (lignes.length || qsContratsOnglets())) cartes.push((X, Y, w, h) => qsListe(a, p, lignes, X, Y, w, h))
  if (v.conquete) cartes.push((X, Y, w, h) => {
    qsCadre(a, p, 'qs_conquete', X, Y, w, h, () => { if (typeof cnRegion == 'function') cnRegion(v.conquete.i, v.conquete.cle); a.detour('conquete') })
    if (dessin) qsDessinPays(p, v.conquete, X, Y, w, dessin)
    qsCarte(p, v.conquete, X, Y, w, h, dessin)
  })
  let e = paysSeul ? QT.A.GOUTTIERE : 10
  let w = etroit ? l : (l - e * (cartes.length - 1)) / cartes.length
  cartes.forEach((f, i) => {
    let haut = etroit ? (paysSeul ? 66 : qsHaut(lignes, i)) : h
    f(X, y, w, haut)
    if (etroit) y += haut + (paysSeul ? e : 8); else X += w + e
  })
}
function qsHaut(lignes, i) { return (lignes.length || qsContratsOnglets()) && i == 1 ? 117 : 66 }
function qsPage(a, p) {
  if (!qsActif()) return qtPage(a, p)
  let vue = qtGarde('lecture', qtLire), r = vue && qtGarde('soir', () => qsSelection(vue))
  // Livre pas encore reçu, ou lecture impossible : la page d'origine le dit.
  if (!vue || r === undefined) return qtPage(a, p)
  QT.A.alerter('chapitres', !!vue && vue.prises > 0)
  if (qsDeparts && r && r.pistes.length) return qsPistes(a, p, r)
  qsDeparts = false
  let lignes = [], afficher = qsContratsOnglets()
  if (afficher) lignes = cdjSoir()
  else if (typeof cdjDisponible == 'function' && cdjDisponible()) cdjDonnees.lignes.forEach((r, i) => { if (i < 3) lignes.push(r) })
  afficher = afficher || lignes.length > 0
  if (qsDonnees.chantier || qsDonnees.carteMairie) {
    let etroit = a.l < 491, dessous = etroit ? 66 + 8 + (afficher ? 125 : 0) + (qsDonnees.conquete ? 74 : 0) : Math.max(123, Math.min(160, (a.h - 8) / 2)), bande = etroit ? 151 : Math.max(122, a.h - 8 - dessous)
    let total = bande + 8 + dessous, y = a.y - a.defiler('qs_', a.x, a.y, a.l, a.h, total)
    qsVedette(a, p, r, a.x, y, a.l, bande)
    qsTrois(a, p, lignes, a.x, y + bande + 8, a.l, dessous)
    a.finDefiler()
    return
  }
  let h = afficher ? 151 : Math.max(151, a.h)
  let total = h + (afficher ? a.l < 485 ? 35 + 55 * Math.max(1, lignes.length) : 102 : 0)
  let y = a.y + (afficher ? 4 : 0) + Math.max(0, (a.h - total) / 2) - a.defiler('qs_', a.x, a.y, a.l, a.h, total)
  qsVedette(a, p, r, a.x, y, a.l, h)
  if (afficher) qsCourts(a, p, lignes, a.x, y + h, a.l)
  a.finDefiler()
}
function qsCoffrePage(a, p) {
  let lot = qsDonnees && qsDonnees.lot, A = QT.A
  if (!lot) { a.aller('quetes'); return }
  let plein = qsPlein == lot.cle
  let x = a.x, y = a.y, l = a.l - 209, X = x + l + 21, h = a.h, fin = !!lot.fin
  p.pave(x, y, l, h, 5, 0x66120b08)
  p.centrer(3, 16, fin ? 'Groupe terminé' : 'Votre coffre', x + l / 2, y + 39, A.CRAIE)
  p.objet(A.objet(fin ? lot.lignes[0].id : 'minecraft:chest'), x + l / 2 - 36, y + h / 2 - 36, 72)
  p.centrer(1, 10, 'Votre part vous attend, même si le sac est plein.', x + l / 2, y + h - 24, A.OR)
  a.papier(x + l + 9, y, 200, h)
  p.ecrire(3, 13, 'Dans votre coffre', X, y + 24, A.ENCRE)
  lot.lignes.forEach((o, i) => {
    let haut = y + 35 + i * 26
    p.objet(A.objet(o.id), X, haut, 18)
    p.ecrire(1, 10, p.court(1, 10, o.n + ' × ' + o.nom, 146), X + 25, haut + 13, o.rare ? A.BRUN_FONCE : A.ENCRE)
  })
  p.ecrire(0, 9.5, plein ? 'Libérez des cases dans le sac.' : lot.lignes.some(o => o.rare) ? 'Une surprise dans ce coffre !' : 'Un coffre pour chacun.', X, y + h - 47, A.BRUN_FONCE)
  a.bouton('qs_prendre', X, y + h - 36, 176, 24, plein ? 'Réessayer' : 'Prendre ma part', A.STYLE_LAITON, null, true, () => {
    if (qtUneFois('coffre_' + lot.cle)) Client.player.sendData('creux_quetes_soir', { cle: lot.cle })
  })
}
function qsRecevoir(texte) {
  let ancien = qsActif(), menuAvant = qsMenuActif()
  qsDonnees = texte ? JSON.parse(texte) : null
  qsCache = null; qtVueA = 0
  let ouvert = qsActif(), lot = qsDonnees && qsDonnees.lot
  if (qsMenuActif() ? !qmLot(qsPlein) : !lot || qsPlein != lot.cle) qsPlein = ''
  if (!ouvert) { qsDeparts = false; qsChoix = ''; qsRecherche = false; qsSuivant = 0 }
  // À l'ouverture seulement : ensuite, un paquet déjà en route ne défait pas le choix du joueur.
  else if (!ancien && /^E700(01|04|06|12)$/.test(qsDonnees.piste || '')) qsChoix = qsDonnees.piste
  if (!ouvert || !qsDonnees.suite) qsTontes = null
  else if (qsTontes == null && qsDonnees.mesures.E70006) qsTontes = qsDonnees.mesures.E70006[0]
  if (menuAvant != qsMenuActif()) {
    qmBascule()
    qsDeparts = false
  }
  if (qsMenuActif()) {
    QT.A.alerter('contrats', !!qsDonnees.registre.length)
    return
  }
  if (ancien != ouvert || menuAvant) {
    QT.A.volet('quetes', 'quetes', ouvert ? 'Ce soir' : 'Quêtes')
    QT.A.page('quetes', ouvert ? qsPage : qtPage)
    QT.A.montrer('chapitres', ouvert)
  }
  if (!ouvert) QT.A.alerter('chapitres', false)
  QT.A.montrer('coffres', !!lot)
  QT.A.alerter('coffres', !!lot)
  QT.A.attente('qs_coffre', 'coffres', lot ? QT.A.objet('minecraft:chest') : null, lot ? 'Votre part vous attend' : '', lot ? String(lot.nombre) : '', null)
}
// Les titres affichés dans les avis sont publics. Aucun nom de chapitre d'histoire à découvrir.
function qsAnnoncer() {
  if (!qsActif() || !Client.player || Date.now() < qsSuivant || typeof CREUX_UI == 'undefined' || !CREUX_UI.annoncer) return
  qsSuivant = Date.now() + 7000
  let s = qtDonnees()
  if (!s) return
  let liste = qtListe(s.f.getVisibleChapters(s.d)), nouveaux = [], titre = ''
  for (let g of ['E7','E3','E6','E4','E1','E2','C3','E5','D1']) {
    if (qsDonnees.vus.indexOf(g) >= 0) continue
    let c = liste.find(b => qsCode(b).slice(0, 2) == g)
    if (!c || !qtListe(c.getQuests()).some(q => qtVisible(q, s.d) && !s.d.isCompleted(q) && qtOuverte(s.d, q))) continue
    if (!titre) titre = g == 'D1' ? 'L’histoire continue' : qtNu(c.getTitle().getString())
    nouveaux.push(g)
  }
  if (!nouveaux.length) return
  let suite = nouveaux.length == 1 ? 'Nouvelles quêtes' : '+' + (nouveaux.length - 1) + ' autres groupes'
  CREUX_UI.annoncer(titre, suite + (qsMenuActif() ? ' · Histoire' : ' · Ce soir'), 'palier', 4500, 'minecraft:book')
  qsDonnees.vus = qsDonnees.vus.concat(nouveaux)
  Client.player.sendData('creux_quetes_soir', { vu: nouveaux.join(',') })
}
if (QT.A) {
  QT.A.volet('quetes', 'chapitres', 'Chapitres')
  // Les touches directes de l’application passent avant ce geste. Pas de champ invisible.
  QT.A.fond('quetes', null, (quoi, touche) => {
    if (quoi == 'ouvrir') { if (typeof qmRegistre != 'undefined') qmRegistre = false; qsDeparts = false; qsRecherche = false; if (qsMenuActif()) qmDetail = false }
    if (qsMenuActif()) {
      if (quoi == 'touche' && touche == 70 && (qsDeparts || qmDetail)) {
        qsDeparts = false; qmDetail = false; qsRecherche = true
        return true
      }
      return false
    }
    if (quoi != 'touche' || !qsActif()) return false
    if (touche != 70) return false
    qsDeparts = false
    qsRecherche = true
    Client.screen.detour('chapitres')
    return true
  })
  QT.A.page('chapitres', (a, p) => {
    if (!qsActif()) { a.aller('quetes'); return }
    qtPage(a, p)
    QT.A.alerter('chapitres', !!qtVue && qtVue.prises > 0)
    if (qsRecherche && typeof a.chercher == 'function') a.chercher()
    qsRecherche = false
  })
  QT.A.montrer('chapitres', false)
  // Réserver la troisième place au tableau, dont le script enregistre la page juste après celui-ci.
  QT.A.volet('quetes', 'contrats', 'Contrats du jour')
  QT.A.montrer('contrats', false)
  QT.A.volet('quetes', 'coffres', 'Coffres')
  QT.A.page('coffres', qsCoffrePage)
  QT.A.montrer('coffres', false)
  NetworkEvents.dataReceived('creux_coffre_plein', e => { qsPlein = String(e.data.getString('cle')) })
  NetworkEvents.dataReceived('creux_quetes_soir', e => qtGarde('soir_paquet', () => qsRecevoir(String(e.data.getString('texte')))))
  NetworkEvents.dataReceived('creux_quetes_version', () => { qsRelu = false })
  ClientEvents.tick(() => {
    if (!Client.player) return
    if (!qsRelu) { qsRelu = true; Client.player.sendData('creux_quetes_soir', { vu: 'relire', menu: typeof qmCompatible == 'function' && qmCompatible() ? '1' : '0' }) }
    if (qsActif() && Date.now() >= qsSuivant) qtGarde('soir_avis', qsAnnoncer)
  })
  ClientEvents.loggedOut(() => { qsRelu = false; qsRecevoir('') })
}
ItemEvents.modifyTooltips(e => {
  e.add('creux:lanterne_lavoirs', Text.of('En main gauche, éclaire la route.').gold())
  e.add('creux:lanterne_lavoirs', Text.of('Révèle certains monstres jusqu’à 12 blocs, 5 secondes par minute au plus.').gray())
  e.add('creux:lanterne_lavoirs', Text.of('Guerrier · Sans bouclier, vous passez en Attaque.').gray())
})
if (typeof FP_SOURCES != 'undefined') FP_SOURCES.coffres = 'Quête'
