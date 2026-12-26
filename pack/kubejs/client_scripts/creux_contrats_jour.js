// priority: -248
// D-308. Volet de Quêtes, aussi ouvert par la pancarte. Aucune action de paiement côté client.
let cdjDonnees = null
const $CdjAppli = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
// Le recruteur de la taverne peut ouvrir cette même page, sans bloc ni requête serveur.
function cdjDisponible() { return !!cdjDonnees && !!$CdjAppli }
function cdjOuvrir() { if (cdjDisponible()) $CdjAppli.ouvrir('contrats') }
function cdjChasseVue() {
  if (!cdjDisponible()) return null
  let l = cdjDonnees.lignes[5]
  return { titre: l.titre, n: l.n, but: l.but, avec: l.avec }
}
let cdjChoix = 0
const CDJ_LOTS = { bread: 'pains', torch: 'torches', iron_ingot: 'lingots de fer', gold_ingot: 'lingots d’or', arrow: 'flèches' }
function cdjDessiner(a, p) {
  let v = cdjDonnees, A = $CdjAppli
  if (!v) { a.aller('quetes'); return }
  let l = a.l - 209, x = a.x, y = a.y, h = a.h
  let titre = 'Le tableau de la taverne', reste = v.resteContrats
  let budget = reste ? 'Encore ' + reste + (reste == 1 ? ' méreau' : ' méreaux') + ' pour toute la ville aujourd’hui' : 'XP et objets seulement'
  let empiler = p.largeur(2, 12, titre) + p.largeur(1, 9.5, budget) + 22 > l
  let entete = empiler ? 39 : 24, ligne = Math.min(28, Math.max(21, (h - entete - 6) / 10))
  p.ecrire(2, 12, titre, x + 5, y + 15, A.CRAIE)
  if (empiler) p.ecrire(1, 9.5, budget, x + 5, y + 30, A.OR)
  else p.droite(1, 9.5, budget, x + l - 5, y + 15, A.OR)
  let d = a.defiler('cdj_liste', x, y + entete, l, h - entete, ligne * 10)
  v.lignes.forEach((r, i) => {
    let haut = y + entete + ligne * i - d, actif = cdjChoix == i
    let vise = a.zone('cdj_liste_' + i, x, haut, l - 4, ligne - 1, () => { cdjChoix = i })
    if (actif || vise) p.pave(x, haut, l - 4, ligne - 1, 4, actif ? A.PAPIER : A.BOIS_VISE)
    let c = actif ? A.ENCRE : A.CRAIE
    p.objet(r.icone, x + 5, haut + 2, 16)
    p.ecrire(0, 9.5, i == 9 ? 'Personnel' : r.duree, x + 26, haut + 13, actif ? A.BRUN_FONCE : A.OR)
    let compteur = r.n >= r.but ? 'Fait' : r.n + ' / ' + r.but
    p.ecrire(2, 10, p.court(2, 10, r.titre, l - 98 - p.largeur(1, 10, compteur)), x + 79, haut + 13, c)
    p.droite(1, 10, compteur, x + l - 12, haut + 13, c)
    p.jauge(x + 79, haut + ligne - 6, l - 91, 3, r.n / r.but, actif ? A.VIDE : A.BORD, actif ? A.BRUN : A.LAITON)
  })
  a.finDefiler()
  let r = v.lignes[cdjChoix], X = x + l + 9, fini = r.n >= r.but, prix = fini ? r.verse : r.prix
  a.papier(X, y, 200, h)
  y -= a.defiler('cdj_detail', X, y, 200, h, v.plafondTravail ? 230 : 212)
  X += 13
  p.ecrire(1, 10, r.duree, X, y + 20, A.BRUN_FONCE)
  p.ecrire(3, 12, p.court(3, 12, r.titre, 174), X, y + 41, A.ENCRE)
  p.ecrire(0, 10, p.court(0, 10, r.lieu, 174), X, y + 59, A.ENCRE_DOUCE)
  p.ecrire(1, 10, fini ? 'Terminé' : 'Encore ' + (r.but - r.n), X, y + 77, A.ENCRE)
  p.jauge(X, y + 84, 174, 5, r.n / r.but, A.VIDE, A.BRUN)
  p.ecrire(0, 9.5, cdjChoix == 9 ? 'Pour vous' : r.avec ? 'Vous avez participé.' : 'Pour chaque participant', X, y + 107, A.ENCRE_DOUCE)
  p.objet(r.pile, X, y + 114, 16)
  p.ecrire(1, 10, r.qte + ' ' + CDJ_LOTS[r.lot.slice(10)] + ' · +' + r.xp + ' XP', X + 21, y + 126, A.ENCRE)
  p.ecrire(1, 10, prix ? '+' + prix + (prix == 1 ? ' méreau' : ' méreaux') + ' en bourse' : fini ? 'Terminé sans méreaux' : 'Plafond du jour atteint', X, y + 146, A.BRUN_FONCE)
  p.aplat(X, y + 157, 174, 0.6, A.FILET)
  ;['Chasse · 2 prises par coin de 48 pas.', 'Les contrats courts et moyens se', 'renouvellent dès la fin. Jour à 4 h UTC.'].forEach((t, i) =>
    p.ecrire(0, 9.4, t, X, y + 174 + i * 13, A.ENCRE_DOUCE))
  if (v.plafondTravail) p.ecrire(1, 9.7, 'Travail · ' + v.travail + '/' + v.plafondTravail + '   Ville · ' + v.paie + '/' + v.plafond, X, y + 219, A.BRUN_FONCE)
  a.finDefiler()
}
function cdjRecevoir(texte, ouvrir) {
  let A = $CdjAppli, avant = cdjDonnees
  if (!A) return
  try { cdjDonnees = texte ? JSON.parse(texte) : null }
  catch (err) { cdjDonnees = null; console.error('[Contrats] ' + err) }
  A.montrer('contrats', !!cdjDonnees)
  if (!cdjDonnees) { cdjChoix = 0; return }
  let v = cdjDonnees
  v.lignes.forEach((r, i) => {
    r.icone = A.objet(r.objet)
    r.pile = A.objet(r.lot)
    if (avant && avant.jour == v.jour && avant.lignes[i].finis < r.finis &&
        typeof CREUX_UI != 'undefined' && CREUX_UI.annoncer)
      CREUX_UI.annoncer(r.dernier, r.verse ? '+' + r.verse + (r.verse == 1 ? ' méreau' : ' méreaux') + ' en bourse' : 'Contrat rempli', 'palier', 4200, avant.lignes[i].objet)
  })
  if (ouvrir) cdjOuvrir()
}
if ($CdjAppli) {
  $CdjAppli.volet('quetes', 'contrats', 'Contrats du jour')
  $CdjAppli.page('contrats', cdjDessiner)
  $CdjAppli.montrer('contrats', false)
  NetworkEvents.dataReceived('creux_contrats_jour', event => cdjRecevoir(String(event.data.getString('texte')), event.data.getBoolean('ouvrir')))
  ClientEvents.loggedOut(() => cdjRecevoir('', false))
}
if (typeof FP_SOURCES != 'undefined') FP_SOURCES.contrats = 'Contrat du jour'
