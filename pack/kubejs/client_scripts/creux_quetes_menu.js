// priority: -251
// Menu à deux volets. Le registre ne conserve aucune copie des droits après un paquet.
let qmRegistre = false, qmCle = '', qmDetail = false, qmPays = false
function qmCompatible() {
  try { return typeof QT.A.conseil == 'function' && typeof QT.A.rappels == 'function' } catch (e) { return false }
}
function qmLotHistoire(q) {
  let code = qsCode(q)
  return qmLot(/^D100[0-9]{2}$/.test(code) ? 'q' + code.slice(-2) : code)
}
function qmLot(cle) {
  return qsMenuActif() && cle ? qsDonnees.registre.find(l => l.cle == cle) : null
}
/** Toutes les parts dues : le serveur n’en détaille que cent à la fois. */
function qmParts() { return Number(qsDonnees.parts || qsDonnees.registre.length) }
function qmBascule() {
  let A = QT.A, menu = qsMenuActif()
  qmRegistre = false; qmCle = ''; qmDetail = false; qmPays = false
  A.conseil(menu ? qmAccueil : null)
  A.montrer('contrats', menu || cdjDisponible())
  A.volet('quetes', 'contrats', menu || cdjParOnglets() ? 'Contrats' : 'Contrats du jour')
  A.alerter('contrats', false)
  A.alerter('quetes', false)
  acA = 0
  if (!menu) return
  A.volet('quetes', 'quetes', 'Histoire')
  A.page('quetes', qmHistoire)
  A.montrer('chapitres', false)
  A.montrer('coffres', false)
  A.alerter('chapitres', false)
  A.alerter('coffres', false)
  A.attente('qs_coffre', 'coffres', null, '', '', null)
}
// Le volet se termine en a.y. Restaurer les coordonnées pour les autres pages.
function qmSousVolet(a, p, dessin) {
  let y = a.y, h = a.h
  try {
    a.y += QT.A.GOUTTIERE
    a.h -= QT.A.GOUTTIERE
    dessin(a, p)
  } finally { a.y = y; a.h = h }
}
function qmHistoire(a, p) { qmSousVolet(a, p, qmLivre) }
function qmLivre(a, p) {
  if (qsDeparts) {
    let v = qtLire(), r = v && qsSelection(v)
    if (r && r.pistes.length) {
      a.retourInterne('Histoire', () => { qsDeparts = false })
      return qsPistes(a, p, r)
    }
    qsDeparts = false
  }
  qtPage(a, p)
  if (qsRecherche) { a.chercher(); qsRecherche = false }
  QT.A.alerter('quetes', !!qtVue && qtVue.prises > 0)
}
function qmObjet(p, o, x, y, l) {
  let A = QT.A
  p.objet(A.objet(o.id), x, y, 15)
  cdjTexte(p, 1, 10, o.n + ' × ' + o.nom, x + 15 + A.INTERVALLE, y + 11, l - 15 - A.INTERVALLE, o.rare ? A.BRUN_FONCE : A.ENCRE)
}
function qmPrise(a, lot, x, y, l) {
  let A = QT.A
  a.bouton('qm_f_prendre_' + lot.cle, x, y, l, 21, qsPlein == lot.cle ? 'Sac plein · Réessayer' : 'Prendre ma part',
    A.STYLE_LAITON, A.objet('minecraft:chest'), true, () => {
      if (qmLot(lot.cle) && qtUneFois('coffre_' + lot.cle)) Client.player.sendData('creux_quetes_soir', { cle: lot.cle })
    })
}
function qmContrats(a, p) { qmSousVolet(a, p, qmTableau) }
function qmTableau(a, p) {
  let A = QT.A, lots = qsDonnees.registre, x = a.x, y = a.y, l = a.l, h = a.h
  let e = A.GOUTTIERE, iLot = 28 + e, pas = 15 + A.INTERVALLE
  if (!lots.length) qmRegistre = false
  if (qmRegistre || !cdjDisponible()) {
    if (!lots.length) { p.centrer(1, 11, 'Aucun contrat disponible', x + l / 2, y + 35, A.DOUX); return }
    let retour = () => { qmRegistre = false }
    if (cdjDisponible()) {
      a.retourInterne('Contrats', retour)
      a.bouton('qm_retour', x + l - 90, y, 90, 20, 'Contrats', A.STYLE_SOMBRE, null, true, retour)
    }
    let lot = qmLot(qmCle) || lots[0], w = Math.min(230, l * .55), g = l - w - e
    p.ecrire(3, 14, 'Registre des coffres', x, y + 15, A.CRAIE)
    y += 20 + e; h -= 20 + e
    let d = a.defiler('qm_lot', x, y, g, h, lots.length * iLot - e)
    lots.forEach((b, i) => {
      let haut = y + iLot * i - d, actif = b == lot
      let vise = a.zone('qm_lot_' + b.cle, x, haut, g, 28, () => { qmCle = b.cle })
      if (actif) p.pave(x, haut, g, 28, 4, A.PAPIER)
      else a.bois(x, haut, g, 28, vise)
      p.objet(A.objet('minecraft:chest'), x + 6, haut + 5, 18)
      // Aucun code interne ni nom d'un chapitre hors du livre visible.
      cdjTexte(p, 1, 11, 'Coffre ' + (i + 1) + ' · ' + b.lignes.length + ' lots', x + 30, haut + 18, g - 36, actif ? A.ENCRE : A.CRAIE)
    })
    a.finDefiler()
    x += g + e
    a.papier(x, y, w, h)
    p.ecrire(3, 12, 'Votre part', x + e, y + 17, A.ENCRE)
    let dy = a.defiler('qm_part', x + e, y + 20 + e, w - 2 * e, h - 41 - 3 * e, lot.lignes.length * pas)
    lot.lignes.forEach((o, i) => qmObjet(p, o, x + e, y + 20 + e + pas * i - dy, w - 2 * e))
    a.finDefiler()
    qmPrise(a, lot, x + e, y + h - 21 - e, w - 2 * e)
    return
  }
  if (!lots.length) return cdjContenu(a, p)
  let filtre = cdjParOnglets() && l >= 485
  let largeur = filtre ? 165 : l
  a.bouton('qm_registre', x + (l - largeur) / 2, filtre ? y + 23 + e : y + h - 21, largeur, filtre ? 19 : 21, 'Registre des coffres · ' + qmParts(), A.STYLE_SOMBRE,
    A.objet('minecraft:chest'), true, () => { qmCle = ''; qmRegistre = true })
  try { a.h = filtre ? h : h - 21 - e; cdjContenu(a, p) } finally { a.h = h }
}
