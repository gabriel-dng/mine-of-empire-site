// priority: -249
// D-361. La vue reçue reste la seule source des gains, des buts et des périodes.
function cdjMonnaie(n) { return n + (n == 1 ? ' méreau' : ' méreaux') }
function cdjPrix(r) { return r.verse || (r.fini ? 0 : r.prix) }
function cdjCompte(r) { return r.n + ' / ' + r.but }
function cdjTemps(v, section) {
  let periode = section == 'semaine' ? v.semaine : section == 'mois' ? v.mois : v
  if (!periode) return ''
  let j = periode.attente || periode.jours
  return j ? 'Nouveaux contrats dans ' + j + (j > 1 ? ' jours' : ' jour') : cdjDans(periode, 'Nouveaux contrats')
}
function cdjTexte(p, f, taille, texte, x, y, l, couleur) {
  if (l > 0 && texte) p.ecrire(f, taille, p.court(f, taille, String(texte), l), x, y, couleur)
}
function cdjBarre(p, r, x, y, l, papier) {
  let A = $CdjAppli
  p.jauge(x, y, l, 4, Math.min(1, r.n / r.but), papier ? A.VIDE : A.BORD, papier ? A.BRUN : A.LAITON)
}
function cdjMenu() { return typeof qsMenuActif == 'function' && qsMenuActif() }
function cdjOnglets(a, p, liste) {
  let A = $CdjAppli, ecart = cdjMenu() ? $CdjAppli.INTERVALLE : 4, taille = 11, x = a.x
  let place = a.l - (liste.length - 1) * ecart, total = 0
  let largeurs = liste.map(o => {
    let l = p.largeur(1, taille, o.nom) + 12
    total += l
    return l
  })
  liste.forEach((o, i) => {
    let l = total > place ? largeurs[i] * place / total : largeurs[i] + (place - total) / liste.length
    let actif = o.id == cdjSection && !cdjFiltre
    let vise = a.zone('cdjo_' + o.id, x, a.y, l, 23, () => cdjSelection(o.id))
    if (actif) p.pave(x, a.y, l, 23, 4, A.LAITON)
    else a.bois(x, a.y, l, 23, vise)
    p.centrer(1, taille, p.court(1, taille, o.nom, l - 10), x + l / 2, a.y + 11, actif ? A.ENCRE : A.CRAIE)
    if (actif) p.aplat(x + 6, a.y + 20, l - 12, 1, A.BRUN_FONCE)
    x += l + ecart
  })
}
function cdjLigne(a, p, r, x, y, l, h, cle) {
  let A = $CdjAppli, actif = cdjId == r.id
  let vise = a.zone(cle + '_' + r.id, x, y, l, h, () => { cdjId = r.id })
  if (actif) p.pave(x, y, l, h, 4, A.PAPIER)
  else a.bois(x, y, l, h, vise)
  let c = actif ? A.ENCRE : A.CRAIE, or = actif ? A.BRUN_FONCE : A.OR
  let haut = y + h / 2 - 4, bas = haut + 14, tx = x + 34, gain = x + l - Math.min(135, l * .37)
  let compte = cdjCompte(r), largeur = Math.min(78, (gain - tx) * .45)
  compte = p.court(1, 10, compte, largeur)
  p.objet(r.icone, x + 5, y + h / 2 - 11, 22)
  cdjTexte(p, 2, 11, r.titre, tx, haut, gain - tx - p.largeur(1, 10, compte) - 13, c)
  p.droite(1, 10, compte, gain - 8, haut, c)
  let info = r.fini ? 'Fini' : r.duree, w = Math.min(90, (gain - tx) * .56, p.largeur(1, 9.5, info) + 6)
  cdjTexte(p, 1, 9.5, info, tx, bas, w - 4, or)
  cdjBarre(p, r, tx + w, bas - 5, gain - tx - w - 8, actif)
  let lot = r.lot[0], mois = r.section == 'mois', place = x + l - gain - 5
  if (mois || lot) p.objet(mois ? A.objet('minecraft:chest') : lot.pile, gain, haut - 11, 13)
  let xp = '+' + r.xp + ' XP'
  let libelle = mois ? 'Grand coffre' : lot ? lot.n + ' ' + lot.nom : ''
  if (!mois && lot && p.largeur(1, 9.5, libelle + ' · ' + xp) > place - 16) libelle = String(lot.n)
  cdjTexte(p, 1, 9.5, mois ? libelle : (libelle ? libelle + ' · ' : '') + xp, gain + 16, haut, place - 16, c)
  if (mois) cdjTexte(p, 1, 10, xp, gain + 16, bas, place - 16, or)
  else {
    let prix = cdjPrix(r)
    if (prix) p.objet(A.objet('creux:mereau'), gain, bas - 10, 12)
    let texte = prix ? cdjMonnaie(prix) : r.fini ? 'Sans méreau' : 'XP et objets'
    if (r.coffre) texte += ' · Coffre'
    cdjTexte(p, 1, 9.5, texte, gain + (prix ? 16 : 0), bas, place - (prix ? 16 : 0), or)
  }
}
// Même dessin que la maquette. Une bande par suite de pixels de même couleur.
const CDJ_DORURES = [0xff301b14, 0xff193d4c, 0xff23646c, 0xff409593, 0xffdc8620, 0xffffcf4f, 0xfffff7ad, 0xff68fff1]
const CDJ_ECRIN = [
  '  000000000000  ', ' 06555555555540 ', '0654433333345540', '0545322222254450',
  '0545221111254450', '0444445555444440', '0000056666500000', '0555545775455550',
  '0412154775412140', '0412104554012140', '0412210000122140', '0411111111111140',
  '0555444444445550', ' 00000000000000 '
]
function cdjEcrin(p, x, y, u) {
  CDJ_ECRIN.forEach((s, j) => {
    for (let i = 0; i < s.length;) {
      let k = i + 1
      while (k < s.length && s[k] == s[i]) k++
      if (s[i] != ' ') p.aplat(x + i * u, y + j * u, (k - i) * u, u, CDJ_DORURES[Number(s[i])] | 0)
      i = k
    }
  })
}
function cdjColonnes(l) { return Math.max(1, Math.floor((l - 50) / 32)) }
function cdjGrandCoffre(p, r, x, y, l, compact) {
  let A = $CdjAppli, colonnes = compact ? Math.floor((l - 44) / 30) : cdjColonnes(l)
  let menu = cdjMenu(), iLot = menu ? 14 + A.INTERVALLE : 19
  let serre = menu && compact ? 3 : 0 // les points pris ici desserrent le titre de la fiche
  let h = menu ? cdjHauteurLot(r, colonnes, compact) : 48 + 19 * Math.ceil(r.lot.length / colonnes)
  p.pave(x, y, l, h, 4, A.BOIS)
  p.contour(x, y, l, h, 4, 1, A.LAITON)
  cdjEcrin(p, x + 5, y + h / 2 - 14, 2)
  cdjTexte(p, 3, 10, 'Grand coffre · +' + r.xp + ' XP', x + 42, y + 14 - (serre ? 2 : 0), l - 47, A.OR)
  cdjTexte(p, 0, 9, r.jauges.length ? 'Par jauge pleine' : 'Par participant', x + 42, y + 26 - serre, l - 47, A.DOUX)
  r.lot.forEach((lot, i) => {
    let X = x + 42 + (i % colonnes) * (compact ? 30 : 32), Y = y + 30 - serre + iLot * Math.floor(i / colonnes)
    p.objet(lot.pile, X, Y, 14)
    cdjTexte(p, 1, 9.5, lot.n, X + (menu ? 14 + A.INTERVALLE : 15), Y + 11, menu ? 12 : 17, A.CRAIE)
  })
  if (r.surprise) cdjTexte(p, 0, 10, '+ ' + r.surprise.nom, x + 42, y + h - (serre ? 5 : 6), l - 47, A.DOUX)
}
function cdjHauteurLot(r, colonnes, compact) {
  return (compact ? 27 : 30) + (14 + $CdjAppli.INTERVALLE) * Math.ceil(r.lot.length / colonnes) + (r.surprise ? compact ? 13 : 15 : 0)
}
function cdjFiche(a, p, v, r, x, y, l, h) {
  let A = $CdjAppli, w = l - 22, mois = r.section == 'mois', trio = r.jauges.length
  let consigne = p.lignes(0, 10, r.consigne || '', w, 3)
  let notes = []
  consigne.forEach(s => { if (s) notes.push(s) })
  let part = mois && typeof qmLot == 'function' && qmLot(r.id)
  let menu = cdjMenu(), e = A.GOUTTIERE, compact = part && h < 236
  let jauge = compact ? 15 : 16, tete = compact ? menu ? 19 : 14 : 37, pas = menu ? jauge + 4 + A.INTERVALLE : 25
  let gain = mois ? 48 + 19 * Math.ceil(r.lot.length / (compact ? Math.floor((w - 44) / 30) : cdjColonnes(w))) : 39 + 18 * r.lot.length
  if (menu && mois) gain = cdjHauteurLot(r, compact ? Math.floor((w - 44) / 30) : cdjColonnes(w), compact)
  let total = (menu ? tete + e - A.INTERVALLE + 17 : 70) + notes.length * 13 + (trio || 1) * pas + gain
  a.papier(x, y, l, h)
  if (part) {
    qmPrise(a, part, x + e, y + h - 21 - e, l - 2 * e)
    h -= 21 + 2 * e
  }
  let cle = 'cdjf_' + r.id
  y -= a.defiler(cle, x, y, l - 5, h, total)
  x += 10
  if (!compact) cdjTexte(p, 1, 10, r.duree, x, y + 15, w, A.BRUN_FONCE)
  cdjTexte(p, 3, compact ? 11 : 12, r.titre, x, y + (compact ? 13 : 32), w, A.ENCRE)
  y += tete
  let noter = () => notes.forEach(s => { cdjTexte(p, 0, 10, s, x, y + 10, w, A.ENCRE_DOUCE); y += 13 })
  // Sur la petite fiche, le coffre à prendre passe avant la consigne : elle suit en faisant défiler.
  let apres = menu && compact
  if (!apres) noter()
  ;(trio ? r.jauges : [r]).forEach(j => {
    let compte = p.court(1, 10, cdjCompte(j), w * .5)
    let nom = trio ? j.nom : r.fini ? 'Terminé' : 'Encore ' + (r.but - r.n)
    cdjTexte(p, 1, 10, nom, x, y + 12, w - p.largeur(1, 10, compte) - 5, A.ENCRE)
    p.droite(1, 10, compte, x + w, y + 12, A.ENCRE)
    cdjBarre(p, j, x, y + jauge, w, true)
    y += pas
  })
  y += menu ? e - A.INTERVALLE : 5
  if (mois) cdjGrandCoffre(p, r, x, y, w, compact)
  else {
    let prix = cdjPrix(r)
    let ville = prix ? '+' + cdjMonnaie(prix) + (r.verse ? (prix == 1 ? ' versé' : ' versés') : ' pour la ville') : r.fini ? 'Terminé sans méreaux' : 'Plafond de la ville atteint : XP et objets'
    cdjTexte(p, 1, 10, ville, x, y + 10, r.coffre ? w - 56 : w, A.BRUN_FONCE)
    p.aplat(x, y + 16, w, .6, A.FILET)
    let qui = trio ? 'Par jauge pleine' : r.taille == 'perso' ? r.duree : 'Par participant'
    cdjTexte(p, 1, 10, qui + ' · +' + r.xp + ' XP', x, y + 29, w, A.ENCRE)
    r.lot.forEach((lot, i) => {
      p.objet(lot.pile, x, y + 33 + i * 18, 16)
      cdjTexte(p, 1, 10, lot.n + ' ' + lot.nom, x + 20, y + 45 + i * 18, w - 20, A.ENCRE)
    })
    if (r.coffre) {
      p.objet(A.objet('minecraft:chest'), x + w - 53, y + 1, 13)
      cdjTexte(p, 1, 10, 'Coffre', x + w - 37, y + 11, 37, A.BRUN_FONCE)
    }
  }
  y += gain
  if (apres) noter()
  cdjTexte(p, 1, 10, cdjTemps(v, r.section), x, y + 13, w, A.BRUN_FONCE)
  a.finDefiler()
}
function cdjTableauOnglets(a, p, v) {
  let A = $CdjAppli, menu = cdjMenu(), e = A.GOUTTIERE
  let x = a.x, y = a.y + (menu ? 23 + e : 26), etroit = a.l < 485
  let o = v.onglets.find(t => t.id == cdjSection)
  if (!o) { p.centrer(1, 11, 'Aucun contrat', x + a.l / 2, y, A.DOUX); return }
  cdjOnglets(a, p, v.onglets)
  let attente = !cdjFiltre && o.id == 'mois' && v.mois && v.mois.attente > 0
  let fiche = Math.min(232, Math.max(180, a.l * .33)), l = etroit ? a.l - 6 : a.l - fiche - (menu ? e : 12)
  if (attente) {
    p.centrer(1, 11, cdjTemps(v, o.id), x + a.l / 2, y + 49, A.DOUX)
    return
  }
  let vise = a.zone('cdj_filtre', x, y, 100, 19, () => { cdjFiltre = !cdjFiltre; cdjCadrer = true })
  p.contour(x + 1, y + 4, 10, 10, 2, 1, vise ? A.OR : A.DOUX)
  if (cdjFiltre) p.pave(x + 3, y + 6, 6, 6, 1, A.LAITON)
  p.ecrire(1, 10, 'Presque finis', x + 16, y + 13, vise ? A.OR : A.CRAIE)
  let registre = menu && !etroit && qsDonnees.registre.length
  if (!cdjFiltre && o.coffre) {
    let texte = o.coffre.recu ? 'Coffre reçu' : o.coffre.ferme ? '3 coffres reçus' : 'Coffre · ' + cdjCompte(o.coffre) + ' contrats'
    let fin = registre ? (a.l - 165) / 2 - e : l
    p.droite(1, 10, p.court(1, 10, texte, Math.max(0, fin - 105)), x + fin, y + 13, A.OR)
  }
  if (!etroit) p.droite(0, 9.5, 'Changez d’onglet : V / Maj + V', x + a.l, y + 13, A.DOUX)
  let lignes = cdjFiltre ? v.lignes.filter(r => !r.fini && r.n * 5 >= r.but * 3) : o.lignes
  if (!lignes.length) {
    let vide = cdjFiltre ? 'Aucun contrat presque fini' : 'Aucun contrat'
    p.centrer(1, 11, vide, x + a.l / 2, y + 49, A.DOUX)
    return
  }
  let r = lignes.find(t => t.id == cdjId) || lignes[0]
  cdjId = r.id
  let h = a.h - (menu ? 42 + 2 * e : 48), haut = etroit ? Math.floor(h * .48) : h
  let pas = Math.max(34, Math.min(49, haut / lignes.length)), cle = 'cdjl_' + (cdjFiltre ? 'filtre' : o.id)
  if (menu) pas = Math.max(31 + e, Math.min(49 + e, (haut + e) / lignes.length))
  if (cdjCadrer) {
    let d = Math.max(0, (lignes.indexOf(r) + 1) * pas - haut - (menu ? e : 0))
    p.placer('d' + cle, d); p.placer('e' + cle, d)
    cdjCadrer = false
  }
  y += menu ? 19 + e : 22
  let d = a.defiler(cle, x, y, l, haut, pas * lignes.length - (menu ? e : 0))
  lignes.forEach((ligne, i) => cdjLigne(a, p, ligne, x, y + i * pas - d, l, pas - (menu ? e : 3), cle))
  a.finDefiler()
  if (etroit) cdjFiche(a, p, v, r, x, y + haut + (menu ? e : 7), a.l, h - haut - (menu ? e : 7))
  else cdjFiche(a, p, v, r, x + l + (menu ? e : 12), y, fiche, h)
}
