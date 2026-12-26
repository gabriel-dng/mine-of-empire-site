// Ce qui attend le joueur, sur l'accueil de l'application (docs/technical/ecrans.md, « Accueil »).
// Lu dans le livre de quêtes déjà reçu par le client, seulement pendant que l'accueil est à l'écran. Rien de caché n'est nommé.
let acA = 0, acErreur = false
/** « 12 sur 20 » pour la première tâche qui se compte, sinon « En cours » : un pourcentage ne dit pas quoi faire. */
function acReste(q, d) {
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
      if (!gains && (cours || part <= 0 || part >= 100)) return
      c.getQuests().forEach(q => {
        if (!q.isVisible(d)) return
        if (gains && d.hasUnclaimedRewards(moi, q)) { nb++; if (!prendre) prendre = q }
        let n = d.getRelativeProgress(q)
        if (!cours && n > 0 && n < 100 && d.canStartTasks(q)) cours = { q: q, dit: acReste(q, d) }
      })
    })
  }
  if (typeof qsActif == 'function' && qsActif()) {
    let vue = qtLire(), soir = vue && qsSelection(vue)
    if (soir && soir.fiche && !soir.fiche.fini) {
      let q = soir.fiche, t = q.taches.find(e => !e.fini && e.compte && e.but > 1)
      cours = { q: q.o, dit: t ? t.compte : q.part ? acReste(q.o, QT.livre.getInstance().selfTeamData) : 'À commencer' }
    }
  }
  let poser = (cle, q, texte, droite) => {
    let id = q ? String(q.getCodeString()) : ''
    A.attente(cle, typeof qsActif == 'function' && qsActif() ? 'chapitres' : 'quetes', q ? qtObjet(q) : null, q ? texte : '', droite, () => { if (typeof qtMontrer == 'function') qtMontrer(id) })
  }
  poser('recompense', prendre, prendre && qtNu(prendre.getTitle().getString()), nb > 1 ? nb + ' récompenses à prendre' : 'Récompense à prendre')
  poser('quete', cours && cours.q, cours && qtNu(cours.q.getTitle().getString()), cours ? cours.dit : '')
}
ClientEvents.tick(() => {
  if (acErreur || !QT.A || !Client.player || !QT.A.montre('accueil') || Date.now() - acA < 1500) return
  acA = Date.now()
  try { acQuetes() } catch (err) { acErreur = true; console.error('[Accueil] ' + err) }
})
