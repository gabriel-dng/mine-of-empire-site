// D-370. La vue du catalogue est indépendante des coordonnées de la mairie dans « Ce soir ».
let mqCatalogue = null
const MQ_CHAPITRE = 'E60000', MQ_RELAIS = 'E60006'
const MQ_FERMEE = 'La mairie est fermée pour le moment.'
function mqActive() { return mqCatalogue !== null }
function mqFermee() { return mqActive() && !!mqCatalogue.ferme }
function mqCode(q) { return qtCode(q).slice(-6).toUpperCase() }
function mqRelaisMasque(q, d) { return mqActive() && mqCode(q) == MQ_RELAIS && !d.isCompleted(q) }
function mqProjet(q) {
  return mqActive() && mqCode(q.getChapter()) == MQ_CHAPITRE && /^E600(?:0[1-9A-F]|10)$/.test(mqCode(q))
}
function mqAvance(q, fini, part) {
  if (fini || !mqProjet(q)) return part
  let a = mqCatalogue[mqCode(q)]
  return a && a.paye ? 0.5 : 0
}
function mqTache(nom, fini) {
  return { nom: nom, fini: fini, estObjet: false, remettre: false, compte: '', part: fini ? 1 : 0, lieux: [] }
}
function mqFiche(v, tu) {
  if (!mqProjet(v.o) || v.fini && mqFermee()) return
  if (v.fini) {
    v.textes = []; v.taches = []; v.projets = false; v.livre = false
    return
  }
  let code = mqCode(v.o), a = mqCatalogue[code]
  v.mairieProjet = true
  v.projets = true
  v.livre = false
  v.textes = []; v.taches = []
  if (tu) return
  if (!a) return
  if (!a.paye && mqFermee()) { v.taches.push(mqTache(MQ_FERMEE, false)); return }
  let prix = String(a.prix).replace(/\B(?=(\d{3})+$)/g, ' ')
  v.taches.push(mqTache('Acheter à la mairie' + (a.paye ? '' : ' · ' + prix + ' points'), a.paye))
  if (a.main) v.taches.push(mqTache('Poser en ville', false))
  else if (a.part) v.noteMairie = 'Puis prenez votre part au tableau.'
  else if (a.paye) v.taches.push(mqTache(mqFermee() ? 'Poser en ville' : 'Pose en ville, bientôt', false))
}
function mqRappel(q, d) {
  if (!mqProjet(q) || d.isCompleted(q)) return ''
  let a = mqCatalogue[mqCode(q)]
  if (!a) return ''
  if (!a.paye) return mqFermee() ? 'Mairie fermée' : 'Acheter à la mairie'
  // Fermée, la pose automatique attend, mais un ouvrage payé se pose encore à la main.
  return a.main || mqFermee() && !a.part ? 'Poser en ville' : a.part ? 'À prendre au tableau' : 'Pose en ville, bientôt'
}
function mqRecevoir(texte) {
  mqCatalogue = texte ? JSON.parse(texte) : null
  qtVueA = 0
  if (typeof acA != 'undefined') acA = 0
}
NetworkEvents.dataReceived('creux_mairie_quetes', e => qtGarde('mairie_quetes', () => mqRecevoir(String(e.data.getString('texte')))))
ClientEvents.loggedOut(() => mqRecevoir(''))
