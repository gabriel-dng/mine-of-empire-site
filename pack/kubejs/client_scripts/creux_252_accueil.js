// Ce qui attend le joueur, sur l'accueil de l'application (docs/technical/ecrans.md, « Accueil »).
// Lu dans le livre de quêtes déjà reçu par le client, seulement pendant que l'accueil est à l'écran. Rien de caché n'est nommé.
let acA = 0, acErreur = false, acPrendre = '', acPrises = 0
/** « 12 sur 20 » pour la première tâche qui se compte, sinon « En cours » : un pourcentage ne dit pas quoi faire. */
function acReste(q, d) {
  let mairie = typeof mqRappel == 'function' && mqRappel(q, d)
  if (mairie) return mairie
  let dit = ''
  q.getTasks().forEach(t => { if (!dit && !d.isCompleted(t) && Number(t.getMaxProgress()) > 1 && !t.hideProgressNumbers()) dit = String(t.formatProgress(d, d.getProgress(t))) + ' sur ' + String(t.formatMaxProgress()) })
  return dit || 'En cours'
}
function acQuetes() {
  let A = QT.A, prendre = null, cours = null, nb = 0
  if (QT.livre.exists()) {
    let f = QT.livre.getInstance(), d = f.selfTeamData, moi = Client.player.uuid
    if (d) f.getVisibleChapters(d).forEach(c => {
      let gains = d.hasUnclaimedRewards(moi, c), part = d.getRelativeProgress(c)
      let projetsMairie = typeof mqActive == 'function' && mqActive() && mqCode(c) == MQ_CHAPITRE
      if (!gains && (cours || !projetsMairie && (part <= 0 || part >= 100))) return
      c.getQuests().forEach(q => {
        if (!qtVisible(q, d)) return
        if (gains && d.hasUnclaimedRewards(moi, q)) { nb++; if (!prendre) prendre = q }
        let n = d.getRelativeProgress(q)
        if (typeof mqAvance == 'function') n = mqAvance(q, d.isCompleted(q), n / 100) * 100
        if (!cours && n > 0 && n < 100 && d.canStartTasks(q)) cours = { q: q, dit: acReste(q, d) }
      })
    })
  }
  if (typeof qsActif == 'function' && qsActif()) {
    let vue = qtLire(), soir = vue && qsSelection(vue)
    if (soir && soir.fiche && !soir.fiche.fini) {
      let q = soir.fiche, t = q.taches.find(e => !e.fini && e.compte && e.but > 1)
      cours = { q: q.o, dit: t ? t.compte : q.mairieProjet || q.part ? acReste(q.o, QT.livre.getInstance().selfTeamData) : 'À commencer' }
    }
  }
  let poser = (cle, q, texte, droite) => {
    let id = q ? String(q.getCodeString()) : ''
    A.attente(cle, typeof qsActif == 'function' && qsActif() && !qsMenuActif() ? 'chapitres' : 'quetes', q ? qtObjet(q) : null, q ? texte : '', droite, () => { if (typeof qtMontrer == 'function') qtMontrer(id) })
  }
  acPrendre = prendre ? String(prendre.getCodeString()) : ''
  acPrises = nb
  if (qsMenuActif()) A.alerter('quetes', nb > 0)
  poser('recompense', prendre, prendre && qtNu(prendre.getTitle().getString()), nb > 1 ? nb + ' récompenses à prendre' : 'Récompense à prendre')
  poser('quete', cours && cours.q, cours && qtNu(cours.q.getTitle().getString()), cours ? cours.dit : '')
}
ClientEvents.tick(() => {
  if (acErreur || !QT.A || !Client.player || !QT.A.montre('accueil') || Date.now() - acA < 1500) return
  acA = Date.now()
  try { acQuetes() } catch (err) { acErreur = true; console.error('[Accueil] ' + err) }
})

// D-364. Le bouton « Autres infos » est posé par Accueil.java, en haut à droite.
function qmAccueil(a, p) {
  let A = QT.A, x = a.x, y = a.y, l = a.l, h = a.h, lot = qsDonnees.registre[0]
  let e = A.GOUTTIERE, i = A.INTERVALLE
  let carteVille = qsDonnees.carteMairie || qsDonnees.chantier
  if (qmPays && carteVille) {
    a.retourInterne('Accueil', () => { qmPays = false })
    a.bouton('qm_revenir', x, y, 95, 20, 'Retour', A.STYLE_SOMBRE, null, true, () => { qmPays = false })
    // Ici, les contrats ont déjà leurs cartes sur l’accueil.
    return qsTrois(a, p, [], x, y + 20 + e, l, Math.min(175, h - 20 - e), true)
  }
  qmPays = false
  let vue = qtGarde('lecture', qtLire), r = vue && qtGarde('soir', () => qsSelection(vue))
  let lignes = []
  if (cdjDisponible()) {
    if (cdjParOnglets()) lignes = cdjSoir()
    else cdjDonnees.lignes.forEach((b, i) => { if (i < 3) lignes.push(b) })
  }
  p.ecrire(3, 14, 'Maintenant', x, y + 15, A.CRAIE)
  if (carteVille) a.bouton('qm_pays', x + l - 96 - e - 102, y, 102, 20, 'Ville et pays', A.STYLE_SOMBRE, null, true, () => { qmPays = true })
  let q = r && r.fiche, actions = []
  if (lot) actions.push((X, Y, w) => a.bouton('qs_part', X, Y, w, 23, 'Votre part vous attend · ' + qmParts(),
    A.STYLE_SOMBRE, A.objet('minecraft:chest'), true, () => { qmCle = lot.cle; qmRegistre = true; a.detour('contrats') }))
  if (acPrises && acPrendre && !(acPrises == 1 && q && q.prendre && q.id == acPrendre)) {
    actions.push((X, Y, w) => a.bouton('qs_gain', X, Y, w, 23, acPrises > 1 ? acPrises + ' récompenses à prendre' : 'Récompense à prendre',
      A.STYLE_SOMBRE, A.objet('minecraft:experience_bottle'), true, () => { if (qtMontrer(acPrendre)) a.detour('quetes') }))
  }
  // Les attentes de l’accueil classique restent disponibles dans Autres infos.
  let rappels = []
  A.rappels((cle, b) => {
    if (cle == 'classe' || cle == 'ville_pas' || (cle == 'quete' && (!q || q.nom != b.texte()))) rappels.push({ cle: cle, b: b })
  })
  let etroit = l < 485, colonnes = etroit ? 1 : 2
  let cartes = lignes.length || qsContratsOnglets()
  let bas = cartes ? (qsContratsOnglets() ? 23 : 29) + (lignes.length ? e + (etroit ? (49 + e) * lignes.length - e : qsContratsOnglets() ? 53 : 61) : 0) : 0
  let rangs = n => (n == 3 && !etroit ? 1 : Math.ceil(n / colonnes)) * (23 + e)
  let pied = rangs(actions.length) + rangs(rappels.length)
  y += 20 + e; h -= 20 + e
  let haut = Math.max(etroit ? 131 : 84, Math.min(151, h - (cartes ? bas + e : 0) - pied))
  y -= a.defiler('qs_', x, y, l, h, haut + (cartes ? bas + e : 0) + pied)
  if (etroit) qsVedette(a, p, r, x, y, l, haut)
  else qmConseil(a, p, r, x, y, l, haut)
  y += haut + e
  if (cartes) { qsCourts(a, p, lignes, x, y, l, e); y += bas + e }
  let grille = (liste, dessiner) => {
    let trois = !etroit && liste.length == 3
    liste.forEach((v, j) => {
      if (trois) { dessiner(v, x + j * (l + e) / 3, y, (l - 2 * e) / 3); return }
      let w = colonnes == 1 || (j % 2 == 0 && j == liste.length - 1) ? l : (l - e) / 2
      dessiner(v, x + (j % colonnes) * (w + e), y + Math.floor(j / colonnes) * (23 + e), w)
    })
    y += rangs(liste.length)
  }
  grille(actions, (f, X, Y, w) => f(X, Y, w))
  grille(rappels, (v, X, Y, w) => {
    let b = v.b, vise = a.zone('qs_rappel_' + v.cle, X, Y, w, 23, () => {
      if (b.avant()) b.avant().run()
      a.aller(b.page())
    })
    a.bois(X, Y, w, 23, vise)
    p.objet(b.objet(), X + i, Y + i, 15)
    let droite = p.court(1, 10, b.droite(), w / 3)
    p.droite(1, 10, droite, X + w - e, Y + 15, A.OR)
    cdjTexte(p, 1, 10, b.texte(), X + 15 + 2 * i, Y + 15, w - 15 - 2 * i - 2 * e - p.largeur(1, 10, droite), A.CRAIE)
  })
  a.finDefiler()
}
function qmConseil(a, p, r, x, y, l, h) {
  let A = QT.A, e = A.GOUTTIERE, i = A.INTERVALLE, q = r && r.fiche
  qsBande(p, x, y, l, h, r && qsCode(r.chapitre.o).slice(0, 2) == 'E7' ? 'lavoir' : 'soir')
  let w = 146, X = x + l - e - w, Y = y + (h - 46 - i) / 2
  if (!q) {
    p.ecrire(3, 17, 'Aucune quête en cours', x + e, y + h / 2 + 5, A.CRAIE)
    a.bouton('qs_chapitres', X, y + h / 2 - 12, w, 24, 'Voir les chapitres', A.STYLE_LAITON, null, true, () => a.detour('quetes'))
    return
  }
  let objectif = qsObjectif(q), texte = l - w - 4 * e, gauche = x + 2 * e
  let lignes = qtListe(p.lignes(0, 11, objectif.phrase, texte, 2))
  let base = y + (h - (50 + lignes.length * (11 + i))) / 2
  cdjTexte(p, 1, 10, r.chapitre.nom, gauche, base + 9, texte, A.OR)
  cdjTexte(p, 3, 18, q.nom, gauche, base + 27 + i, texte, A.CRAIE)
  base += 27 + 2 * i
  lignes.forEach(t => { p.ecrire(0, 11, t, gauche, base + 10, A.CRAIE); base += 11 + i })
  let barre = objectif.part == null ? 0 : Math.min(190, texte / 2)
  if (barre) p.jauge(gauche, base + i, barre, 4, objectif.part, 0xff796147 | 0, A.LAITON)
  cdjTexte(p, 1, 10, objectif.compte, gauche + (barre ? barre + e : 0), base + 9, texte - barre - e, A.OR)
  let pistes = !r.departs.length && r.pistes.length
  a.bouton('qs_ouvrir', X, pistes ? Y : y + h / 2 - 11.5, w, 23, r.departs.length ? 'Choisir une piste' : q.prendre ? 'Voir le gain' : 'Voir la quête',
    A.STYLE_LAITON, null, true, () => { if (r.departs.length) qsVoirPistes(a); else qsAller(a, r.chapitre.id, q.id) })
  if (pistes) a.bouton('qs_pistes', X, Y + 23 + i, w, 23, r.histoire ? 'Pistes des Lavoirs' : 'Choisir une autre piste', A.STYLE_SOMBRE, null, true, () => qsVoirPistes(a))
}
// Revenir à l'accueil repart toujours du conseil et des contrats.
if (QT.A) QT.A.fond('accueil', null, quoi => { if (quoi == 'ouvrir') { qmPays = false; qmRegistre = false } return false })
