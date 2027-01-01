// priority: -248
// D-308. Volet de Quêtes, aussi ouvert par la pancarte. Aucune action de paiement côté client.
let cdjDonnees = null
const $CdjAppli = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
// Le recruteur de la taverne peut ouvrir cette même page, sans bloc ni requête serveur.
function cdjDisponible() { return !!cdjDonnees && !!$CdjAppli }
function cdjOuvrir() {
  if (!cdjDisponible()) return
  if (typeof qmRegistre != 'undefined') qmRegistre = false
  $CdjAppli.ouvrir('contrats')
}
function cdjChasseVue() {
  if (!cdjDisponible()) return null
  let l = null
  cdjDonnees.lignes.forEach((r, i) => {
    let chasse = cdjParOnglets() ? r.section == 'chasse' : i != 8 && r.chasse
    if (chasse && !r.fini && r.n < r.but && (!l || r.n * l.but > l.n * r.but)) l = r
  })
  if (!l) return null
  return { titre: l.titre, n: l.n, but: l.but, avec: l.avec, choisir: () => {
    if (cdjParOnglets()) cdjSelection(l.section, l.id)
    else if (cdjDonnees && cdjDonnees.lignes.indexOf(l) >= 0) cdjChoix = cdjDonnees.lignes.indexOf(l)
  } }
}
let cdjChoix = 0
// Les trois cartes de « Ce soir » que ce joueur vient d'aider à remplir. Cochées 2,6 s dès qu'il les voit, oubliées après cinq minutes.
let cdjRemplis = {}
function cdjRempli(i) {
  let r = cdjRemplis[i]
  if (!r) return null
  let t = Date.now()
  if (!r.vu && t - r.recu < 300000) r.vu = t
  if (r.vu && t - r.vu < 2600) return r
  delete cdjRemplis[i]
  return null
}
const CDJ_LOTS = { bread: 'pains', torch: 'torches', iron_ingot: 'lingots de fer', gold_ingot: 'lingots d’or', arrow: 'flèches' }
function cdjDans(v, quoi) { return !v.heures ? '' : quoi + ' dans ' + (v.heures == 1 ? 'moins d’une heure' : v.heures + ' h') }
function cdjDessiner(a, p) {
  if (typeof qsMenuActif == 'function' && qsMenuActif()) return qmContrats(a, p)
  cdjContenu(a, p)
}
function cdjContenu(a, p) {
  let v = cdjDonnees, A = $CdjAppli
  if (!v) { a.aller('quetes'); return }
  if (v.mode == 'onglets') return cdjTableauOnglets(a, p, v)
  let l = a.l - 209, x = a.x, y = a.y, h = a.h
  let titre = 'Le tableau de la taverne', reste = v.resteContrats
  let budget = reste ? 'Encore ' + reste + (reste == 1 ? ' méreau' : ' méreaux') + ' pour toute la ville aujourd’hui' : 'XP et objets seulement'
  let empiler = p.largeur(2, 12, titre) + p.largeur(1, 9.5, budget) + 22 > l
  let entete = empiler ? 39 : 24, ligne = Math.min(28, Math.max(21, (h - entete - 6) / 10))
  p.ecrire(2, 12, titre, x + 5, y + 15, A.CRAIE)
  if (empiler) p.ecrire(1, 9.5, p.court(1, 9.5, budget, l - 10), x + 5, y + 30, A.OR)
  else p.droite(1, 9.5, budget, x + l - 5, y + 15, A.OR)
  let d = a.defiler('cdj_liste', x, y + entete, l, h - entete, ligne * 10)
  v.lignes.forEach((r, i) => {
    let haut = y + entete + ligne * i - d, actif = cdjChoix == i
    let vise = a.zone('cdj_liste_' + i, x, haut, l - 4, ligne - 1, () => { cdjChoix = i })
    if (actif || vise) p.pave(x, haut, l - 4, ligne - 1, 4, actif ? A.PAPIER : A.BOIS_VISE)
    let c = actif ? A.ENCRE : A.CRAIE
    p.objet(r.icone, x + 5, haut + 2, 16)
    p.ecrire(0, 8.5, i == 9 ? 'Personnel' : r.duree, x + 26, haut + 13, actif ? A.BRUN_FONCE : A.OR)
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
  p.ecrire(1, 10, prix ? '+' + prix + (prix == 1 ? ' méreau' : ' méreaux') + ' pour la ville' : fini ? 'Terminé sans méreaux' : 'Plafond du jour atteint', X, y + 146, A.BRUN_FONCE)
  p.aplat(X, y + 157, 174, 0.6, A.FILET)
  // Seulement ce qui vaut pour ce contrat : la chasse, puis ce qui le remplace et quand.
  let notes = [cdjChoix == 8 ? 'Change chaque semaine.' : cdjDans(v, 'Nouveaux contrats')]
  if (cdjChoix != 8) notes.unshift('Fini, un autre le remplace aussitôt.')
  if (r.chasse) notes.unshift('2 prises par jour et par coin de 48 pas.')
  notes.filter(t => t).forEach((t, i) =>
    p.ecrire(0, 9.4, t, X, y + 174 + i * 13, A.ENCRE_DOUCE))
  if (v.plafondTravail) p.ecrire(1, 9.7, 'Méreaux · Travail ' + v.travail + '/' + v.plafondTravail + ' · Ville ' + v.paie + '/' + v.plafond, X, y + 219, A.BRUN_FONCE)
  a.finDefiler()
}
// D-361. Le rang dans « Ce soir » peut changer à chaque message.
let cdjSection = '', cdjId = '', cdjFiltre = false, cdjCadrer = false, cdjAnnonces = {}
function cdjParOnglets() { return !!cdjDonnees && cdjDonnees.mode == 'onglets' }
function cdjSelection(section, id) {
  if (typeof qmRegistre != 'undefined') qmRegistre = false
  cdjSection = section
  cdjId = id || ''
  cdjFiltre = false
  cdjCadrer = true
}
function cdjGeste(quoi, touche) {
  if (quoi != 'touche' || touche != 86 || !cdjParOnglets()) return false
  if (typeof qmRegistre != 'undefined') qmRegistre = false
  let liste = cdjDonnees.onglets
  if (!liste.length) return false
  let i = 0
  liste.forEach((o, j) => { if (o.id == cdjSection) i = j })
  let sens = Java.loadClass('net.minecraft.client.gui.screens.Screen').hasShiftDown() ? -1 : 1
  cdjSelection(liste[(i + sens + liste.length) % liste.length].id)
  return true
}
function cdjValide(r) {
  return r && typeof r.titre == 'string' && typeof r.objet == 'string' && typeof r.but == 'number' && r.but > 0 && typeof r.n == 'number' && r.n >= 0
}
function cdjLire(texte, A) {
  if (!texte) return null
  let v = JSON.parse(texte)
  if (!v || typeof v != 'object') return null
  if (v.mode != 'onglets') return Array.isArray(v.lignes) && v.lignes.length == 10 &&
    v.lignes.every(r => cdjValide(r) && typeof r.lot == 'string' && typeof r.duree == 'string' && typeof r.lieu == 'string') ? v : null
  if (!Array.isArray(v.onglets) || !Array.isArray(v.soir)) return null
  v.lignes = []
  v.index = {}
  v.annonces = Array.isArray(v.annonces) ? v.annonces.filter(r => cdjValide(r) && r.fini &&
    typeof r.id == 'string' && typeof r.verse == 'number' && typeof r.xp == 'number' && Array.isArray(r.lot)) : []
  for (let o of v.onglets) {
    if (!o || !o.id || typeof o.nom != 'string' || !Array.isArray(o.lignes)) return null
    if (o.id == 'mois' && v.mois && v.mois.attente > 0) o.lignes = []
    for (let r of o.lignes) {
      if (!cdjValide(r) || typeof r.duree != 'string' || typeof r.xp != 'number' ||
          typeof r.prix != 'number' || typeof r.verse != 'number' || !r.id || v.index['@' + r.id] || !Array.isArray(r.lot) || !Array.isArray(r.jauges) ||
          !r.jauges.every(j => j && j.but > 0 && j.n >= 0 && typeof j.nom == 'string') ||
          !r.lot.every(l => l && typeof l.objet == 'string' && typeof l.nom == 'string' && l.n > 0)) return null
      r.section = o.id
      r.icone = A.objet(r.objet)
      r.lot.forEach(l => { l.pile = A.objet(l.objet) })
      if (o.id == 'mois') {
        r.surprise = r.lot.find(l => l.objet == 'minecraft:chest')
        r.lot = r.lot.filter(l => l != r.surprise)
      }
      v.index['@' + r.id] = r
      v.lignes.push(r)
    }
  }
  return v
}
function cdjActualiser(v, avant) {
  if (!v.onglets.some(o => o.id == cdjSection)) cdjSection = v.onglets.length ? v.onglets[0].id : ''
  let suivis = v.lignes.concat(v.annonces)
  Object.keys(cdjAnnonces).forEach(cle => { if (!suivis.some(r => '@' + r.id == cle)) delete cdjAnnonces[cle] })
  suivis.forEach(r => {
    let cle = '@' + r.id, ancien = avant && avant.index[cle]
    if (!r.fini || cdjAnnonces[cle]) return
    cdjAnnonces[cle] = true
    if (!ancien || ancien.fini) return
    if (r.avec && (avant.soir.indexOf(r.id) >= 0 || v.soir.indexOf(r.id) >= 0)) {
      r.icone = ancien.icone
      r.section = ancien.section
      cdjRemplis[cle] = { recu: Date.now(), ligne: r }
    }
    if (typeof CREUX_UI != 'undefined' && CREUX_UI.annoncer)
      CREUX_UI.annoncer(r.titre, r.verse ? '+' + cdjMonnaie(r.verse) + ' pour la ville' : '+' + r.xp + ' XP et votre lot', 'palier', 4200, r.objet)
  })
}
function cdjSoir() {
  let v = cdjDonnees, lignes = []
  function ajouter(r) {
    if (r && lignes.length < 3 && !lignes.some(l => l.id == r.id)) lignes.push(r)
  }
  Object.keys(cdjRemplis).forEach(cle => {
    if (lignes.length >= 3) return
    let coche = cdjRempli(cle)
    if (coche) ajouter(coche.ligne)
  })
  v.soir.forEach(id => ajouter(v.index['@' + id]))
  return lignes
}
function cdjRecevoir(texte, ouvrir) {
  let A = $CdjAppli, avant = cdjDonnees
  if (!A) return
  try { cdjDonnees = cdjLire(texte, A) }
  catch (err) { cdjDonnees = null; console.error('[Contrats] ' + err) }
  let v = cdjDonnees
  let menu = typeof qsMenuActif == 'function' && qsMenuActif()
  A.montrer('contrats', !!v || menu)
  if (!v || !avant || avant.mode != v.mode) {
    cdjChoix = 0
    cdjSelection('', '')
    A.volet('quetes', 'contrats', menu || cdjParOnglets() ? 'Contrats' : 'Contrats du jour')
    avant = null
  }
  if (!avant || avant.jour != v.jour) {
    cdjRemplis = {}
    cdjAnnonces = {}
    avant = null
  }
  if (!v) return
  if (cdjParOnglets()) {
    cdjActualiser(v, avant)
    if (ouvrir) cdjOuvrir()
    return
  }
  v.lignes.forEach((r, i) => {
    r.icone = A.objet(r.objet)
    r.pile = A.objet(r.lot)
    if (!avant || avant.jour != v.jour || avant.lignes[i].finis >= r.finis) return
    if (i < 3 && r.dernierAvec) cdjRemplis[i] = { recu: Date.now(), titre: r.dernier, objet: r.dernierObjet, icone: A.objet(r.dernierObjet), pile: r.pile, qte: r.qte, n: 1, but: 1, verse: r.verse }
    else delete cdjRemplis[i]
    if (typeof CREUX_UI != 'undefined' && CREUX_UI.annoncer)
      CREUX_UI.annoncer(r.dernier, r.verse ? '+' + r.verse + (r.verse == 1 ? ' méreau' : ' méreaux') + ' pour la ville' : 'Contrat rempli', 'palier', 4200, r.dernierObjet || avant.lignes[i].objet)
  })
  if (ouvrir) cdjOuvrir()
}
if ($CdjAppli) {
  $CdjAppli.volet('quetes', 'contrats', 'Contrats du jour')
  $CdjAppli.page('contrats', cdjDessiner)
  if (typeof $CdjAppli.fond == 'function') $CdjAppli.fond('contrats', null, cdjGeste)
  $CdjAppli.montrer('contrats', false)
  NetworkEvents.dataReceived('creux_contrats_jour', event => cdjRecevoir(String(event.data.getString('texte')), event.data.getBoolean('ouvrir')))
  ClientEvents.loggedOut(() => cdjRecevoir('', false))
}
if (typeof FP_SOURCES != 'undefined') FP_SOURCES.contrats = 'Contrat du jour'
