// priority: -219
// D-343, seconde version retenue : l'offre ou le garde choisi en grande image, les autres en vignettes, un bouton principal.
// Trois pages dans l'écran de Gaspard (creux_213_mercenaires.js, « mra ») avec les gestes du comptoir (creux_240, « cpa ») : compagnie, escorte, dépenses.
// Le serveur garde les prix et les conditions (creux_213, creux_215_ordres, creux_218_depenses). Images : textures/gui/taverne, scripts/images_taverne.cjs.
let tavPage = '', tavVue = null, tavCle = '', tavLot = {}, tavPoste = 0, tavDetail = false, tavEnvoi = 0, tavMot = '', tavMotA = 0, tavImages = {}, tavTic = 0, tavOuvre = 0
const TAV_GARDES = ['alix', 'brun', 'seve', 'orme']
// Hauteur visée dans l'image carrée : en grand, puis en vignette. 0 en haut, 1 en bas.
const TAV_CADRE = { halle: [0.35, 0.25], tour: [0.1, 0.14], marchand: [0.4, 0.42], tresor: [0.7, 0.72], alix: [0.1, 0.2], brun: [0.1, 0.2], seve: [0.1, 0.2], orme: [0.1, 0.1] }
const TAV = { fond: 0xff1a120f | 0, nuit: 0xff19110e | 0, creme: 0xfffbefd6 | 0, sable: 0xffd9c8a3 | 0, vide: 0xff6a5038 | 0, bord: 0xff4e3626 | 0, trait: 0xff7a5a38 | 0, eteint: 0xff3a2a20 | 0, bien: 0xffa9d18e | 0, mal: 0xffffa090 | 0 }
const $TavLieu = Java.loadClass('net.minecraft.resources.ResourceLocation')

function tavOublier() { tavPage = ''; tavDetail = false; tavEnvoi = 0; tavMot = '' }
function tavDevant() { return !!mercEcran && Client.screen == mercEcran } // menu pause, mort ou autre écran : on n'y touche pas
function tavFermer() { if (tavDevant()) mercFermer(); else mercQuitter() }
/** Où commence le clavier. Une piste en cours n'a pas de bouton : on part de sa vignette. */
function tavDepart() { return cpaZones.some(z => z.id == 'agir') ? 'agir' : tavPage == 'depenses' ? 'offre' + tavCle : 'poste' + tavPoste }
function tavAttend() { return Date.now() - tavEnvoi < 3000 } // sans réponse du serveur, la main revient
function tavDire(t) { tavMot = t; tavMotA = Date.now() }
/** Une image carrée, recadrée sans déformation. vise : hauteur visée ; fondu : part gauche qui sort du fond. */
function tavImage(p, nom, x, y, l, h, rayon, vise, fondu) {
  if (!nom || typeof p.portrait != 'function' && typeof p.image != 'function') return false
  if (!(nom in tavImages)) {
    let id = $TavLieu.parse('creux:textures/gui/taverne/' + nom + '.png')
    tavImages[nom] = typeof Client.getResourceManager != 'function' || Client.getResourceManager().getResource(id).isPresent() ? id : null
  }
  if (!tavImages[nom]) return false
  let c = Math.max(l, h), u = (1 - l / c) / 2, v = (1 - h / c) * vise
  // Écrans et HUD (26) arrondit les quatre coins ; sans lui, les deux de droite.
  if (!fondu && typeof p.portrait == 'function') p.portrait(tavImages[nom], x, y, l, h, rayon, u, v, u + l / c, v + h / c)
  else if (typeof p.image == 'function') p.image(tavImages[nom], x, y, l, h, rayon, u, v, u + l / c, v + h / c, fondu)
  else return false
  return true
}

// ---- Messages ----
function tavDemander(action, o, k, jeton) {
  if (tavAttend()) return
  tavEnvoi = Date.now()
  if (action == 'ouvrir') tavOuvre = tavEnvoi
  Client.player.sendData('creux_depense', { action: action, cle: o ? o.cle : '', k: k || '', jeton: jeton || '' })
}
function tavOrdre(poste, ordre, taverne) {
  if (tavAttend() || mercEnvoi) return
  tavEnvoi = Date.now()
  if (taverne) mercEnvoi = true // la réponse revient dans la page de la compagnie, sans repasser par Gaspard
  CREUX_UI.son('valider')
  Client.player.sendData('creux_ordre', { poste: poste, ordre: ordre, taverne: !!taverne })
}
function tavMontrer(page) {
  let neuf = !(mraVif && Client.screen == mercEcran && tavPage == page)
  if (!mraOuvrir()) return false
  tavPage = page
  if (neuf) { mraMenu = mraLong = mraConfirme = false; tavDetail = false; tavMot = ''; cpaZones = []; cpaVise = 'agir'; mraA = Date.now(); mraP.placer('page', 0) }
  return true
}
NetworkEvents.dataReceived('creux_depenses', e => {
  if (!Client.player) return
  tavEnvoi = 0
  if (e.data.getBoolean('fermer')) { if (tavPage == 'depenses') tavFermer(); return }
  let ouvre = e.data.getBoolean('ouvre')
  let demande = ouvre && Date.now() - tavOuvre < 3000 // demandé depuis le menu de Gaspard, et non par le marchand ou /batir
  tavOuvre = 0
  if (demande && !tavDevant() || !ouvre && (tavPage != 'depenses' || !tavDevant())) return // écran quitté entre-temps
  let vue = JSON.parse(String(e.data.getString('vue')))
  if (!vue.offres.length) { if (tavPage == 'depenses') tavFermer(); if (vue.message) Client.player.tell(Text.of(vue.message)); return }
  tavVue = vue
  if (ouvre && e.data.getString('choix')) tavCle = String(e.data.getString('choix'))
  if (!vue.offres.some(o => o.cle == tavCle)) tavCle = vue.offres[0].cle
  if (!tavMontrer('depenses')) { Client.player.tell(Text.of(vue.offres.map(o => ({ chantier: '/batir places', passage: '/passage', piste: '/piste' })[o.genre]).filter((c, i, l) => c && l.indexOf(c) == i).join(' · '))); return }
  tavDire(vue.message)
})
NetworkEvents.dataReceived('creux_escorte', e => {
  if (!Client.player) return
  let ouvre = e.data.getBoolean('ouvre')
  tavEnvoi = 0
  if (!ouvre && (tavPage != 'escorte' || !tavDevant())) return
  let vue = JSON.parse(String(e.data.getString('vue')))
  if (!vue.postes.length) { if (tavPage == 'escorte') tavFermer(); return }
  tavVue = vue
  if (ouvre) tavPoste = e.data.getInt('choix')
  if (tavMontrer('escorte') && vue.message) tavDire(vue.message)
})
// Vie et distance bougent : une lecture par seconde, page ouverte seulement.
ClientEvents.tick(() => {
  if (tavPage != 'escorte' || !mraVif || !tavDevant() || !Client.player || ++tavTic % 20) return
  Client.player.sendData('creux_ordre', { ordre: 'voir', poste: 0 })
})
function tavRetour() {
  if (tavPage == 'depenses' && mraTaverne && mraMenuUtile()) { tavOublier(); mraChanger(true) }
  else mercFermer()
}

// ---- Dessin ----
function tavBouton(p, id, x, y, l, t, actif, principal, f) {
  let A = $MraAppli, v = cpaZone(p, id, x, y, l, 28, f) && actif, police = principal ? 11 : 10
  if (principal) p.pave(x, y, l, 28, 4, actif ? v ? A.LAITON_VISE : A.LAITON : TAV.eteint)
  else { p.pave(x, y, l, 28, 4, v ? A.BOIS_VISE : 0xff241813 | 0); p.contour(x, y, l, 28, 4, 0.7, actif ? TAV.trait : TAV.eteint) }
  p.centrer(1, police, p.court(1, police, t, l - 12), x + l / 2, y + 14, principal && actif ? CPA.encre : actif ? A.CRAIE : principal ? TAV.sable : A.ETEINT)
  return x + l + 10.7
}
/** Le bouton principal, son second (texte, geste, geste de refus s'il est grisé) et ce qu'il restera en bourse. Un double clic n'agit qu'une fois. */
function tavBas(p, q, t, actif, f, second, prix, solde) {
  let faire = g => () => { if (Date.now() - mraA < 450 || tavAttend() || mercEnvoi) return; g(); mraA = Date.now() }
  let x = q.x, attend = mercEnvoi || tavAttend()
  if (t) x = tavBouton(p, 'agir', x, q.bas, 146.7, attend ? 'Un instant…' : t, actif && !attend, true, actif ? faire(f) : () => CREUX_UI.son('refus'))
  if (second) x = tavBouton(p, 'second', x, q.bas, Math.max(60, p.largeur(1, 10, second[0]) + 24), second[0], !second[2], false, second[2] ? () => { CREUX_UI.son('refus'); second[2]() } : faire(second[1]))
  if (actif && prix > 0) { let u = p.ecrire(0, 9.7, 'Bourse ', x, q.bas + 17.5, TAV.sable); p.ecrire(1, 11, solde + ' → ' + (solde - prix), u, q.bas + 17.5, TAV.creme) }
}
/** Le grand cadre : image à droite, textes à gauche. Rend les repères du texte. */
function tavGrand(p, x, y, l, h, image, sur, nom, mot) {
  let il = Math.min(263, l * 0.44), q = { x: x + 18, y: y, l: l - il - 24, bas: y + h - 43.7 }
  p.pave(x, y, l, h, 5.3, TAV.fond)
  tavImage(p, image, x + l - il, y, il, h, 5.3, TAV_CADRE[image][0], 0.3)
  p.ecrire(1, 9.7, sur, q.x, y + 22, $MraAppli.OR)
  let t = cpaMot(nom), corps = 24
  while (corps > 13 && p.largeur(3, corps, t) > q.l) corps--
  p.ecrire(3, corps, t, q.x, y + 47, TAV.creme)
  if (mot) p.ecrire(0, 11, p.court(0, 11, cpaMot(mot), q.l), q.x, y + 65, $MraAppli.CRAIE)
  return q
}
function tavValeur(p, q, y, nom, t) { p.ecrire(1, 11, String(t), p.ecrire(0, 11, nom + ' ', q.x, y, $MraAppli.CRAIE), y, TAV.creme) }
function tavParts(p, x, y, n, plein) { let l = (213 - (n - 1) * 4.7) / n; for (let i = 0; i < n; i++) p.pave(x + i * (l + 4.7), y, l, 4, 2, i < plein ? $MraAppli.LAITON : TAV.vide) }
function tavNote(p, q, t) {
  if (!t) return
  let bien = ['Équipement reçu', 'Engagement à demeure', 'En route', 'En attente', 'Retour en ville', 'Plan tracé au sol', 'Achat reçu.', 'Trésor reçu.'].indexOf(t) >= 0 || /min$/.test(t) && !/^Emmener/.test(t)
  p.ecrire(1, 9.7, p.court(1, 9.7, cpaMot(t), q.l), q.x, q.bas - 8, bien ? TAV.bien : TAV.mal)
}
/** Quatre places par rangée, toujours la même taille. */
function tavVignettes(p, x, y, l, liste) {
  let A = $MraAppli, w = (l - 22) / 4, h = 72
  liste.forEach((q, i) => {
    let u = x + i * (w + 7.33), v = cpaZone(p, q.id, u, y, w, h, q.f)
    tavImage(p, q.image, u + 1, y + 1, w - 2, h - 2, 4, TAV_CADRE[q.image][1], 0)
    p.degrade(u + 1, y + 37, w - 2, 16, 0x00140d0a, 0xe6140d0a | 0)
    p.aplat(u + 1, y + 53, w - 2, h - 54, 0xe6140d0a | 0)
    p.contour(u, y, w, h, 4.7, 1.33, q.choisi ? A.LAITON : v ? A.OR : TAV.bord)
    let t = String(q.droite), dl = p.largeur(3, 9.7, t), piece = typeof q.droite == 'number'
    p.ecrire(3, 9.7, t, u + w - 7 - dl, y + 63, A.OR)
    if (piece) p.objet(A.objet('creux:mereau'), u + w - 21 - dl, y + 54.3, 11)
    p.ecrire(3, 9.7, p.court(3, 9.7, q.nom, w - dl - (piece ? 32 : 18)), u + 7.5, y + 63, TAV.creme)
  })
}
function tavPeindre(p) {
  let A = $MraAppli, P = $MraPeintre, compagnie = !tavPage, d = compagnie ? mercVueClient : tavVue
  let l = Math.min(p.l, 760) - 37.4, x = (p.l - l) / 2, h = Math.max(150, Math.min(p.h - 166.6, 236)), y = Math.max(44, 46.7 + (p.h - 166.6 - h) / 2)
  p.aplat(0, 0, p.l, p.h, A.FOND)
  p.lueur(p.l * 0.5, p.h * 0.45, 370, 260, P.alpha(A.LUEUR, 0.9))
  p.aplat(0, 0, p.l, 34.7, TAV.nuit); p.aplat(0, 34.7, p.l, 0.7, CPA.ligne)
  let titres = compagnie ? ['Taverne', 'Compagnie'] : tavPage == 'escorte' ? ['Garde de Port-Sec', 'Expédition'] : ['Port-Sec', 'Bourse commune']
  let u = p.ecrire(3, 11.7, titres[0], x, 21.3, A.OR)
  u = p.ecrire(3, 11.7, '/', u + 8.7, 21.3, CPA.cadre)
  p.ecrire(3, 11.7, titres[1], u + 8.7, 21.3, A.OR)
  if (tavPage != 'escorte') {
    let solde = String(Math.round(p.suivre('solde', d.solde, 0.3))), w = p.largeur(3, 11.7, solde)
    p.ecrire(3, 11.7, solde, x + l - w, 21.3, A.OR)
    p.objet(A.objet('creux:mereau'), x + l - w - 21.5, 10, 14.7)
    if (d.reserve) p.droite(0, 9, 'Réserve ' + d.reserve, x + l - w - 36, 20.6, TAV.sable)
  }
  let k = p.suivre('page', 1, 0.16)
  p.voile(0, (1 - k) * 9, k)
  if (compagnie) tavCompagnie(p, x, y, l, h, d); else if (tavPage == 'escorte') tavEscorte(p, x, y, l, h, d); else tavDepenses(p, x, y, l, h, d)
  p.voile(0, 0, 1)
  let retour = compagnie && mraConfirme && !mercEnvoi ? 'Annuler' : compagnie && !mercEnvoi || tavPage == 'depenses' && mraTaverne && mraMenuUtile() ? 'Retour' : 'Fermer'
  let cy = p.h - 16.5, e = Math.max(12, p.largeur(1, 7.7, 'Échap') + 7), fin = e + 5 + p.largeur(0, 9, retour)
  if (cpaZone(p, 'fermer', x - 4, cy - 9, fin + 9, 18, mraRetour)) p.contour(x - 4, cy - 9, fin + 9, 18, 4, 0.7, A.BORD)
  cpaCle(p, 'Échap', x, cy); p.ecrire(0, 9, retour, x + e + 5, cy + 2.9, A.DOUX)
}

// ---- La compagnie, chez Gaspard ----
function tavCompagnie(p, x, y, l, h, d) {
  let A = $MraAppli, cfg = d.compagnie, r = d.rangs, vus = []
  d.postes.forEach((a, i) => { if (i < d.places || a.permanent || a.reste) vus.push(i) })
  if (vus.indexOf(mraIndex) < 0) mraIndex = vus[0]
  let i = mraIndex, a = d.postes[i], o = a.offre, s = a.sortie, j = a.niveau - 1, image = TAV_GARDES[a.portrait], empeche = ''
  let sur = s ? r[a.rang].nom + ' · ' + (s.ordre == 'attendre' ? 'En attente' : 'En route') : a.reste ? 'Contrat · ' + a.reste + '/' + d.duree :
    (a.permanent ? r[a.rang].nom : 'Disponible') + ' · Niveau ' + a.niveau
  let mot = tavDetail ? 'Services rendus à la ville' : s ? 'En expédition' : a.reste ? 'Finir le contrat en cours' : !o ? 'Équipement complet' : o.rang ? 'Prochain équipement : ' + r[o.rang].nom.toLowerCase() : 'Garder à demeure'
  let q = tavGrand(p, x, y, l, h, image, sur, a.nom, mot)
  if (d.escorte && a.permanent && !s) { // les refus d'escOrdre (creux_215_escorte.js) que l'on connaît d'avance
    let hors = d.postes.filter(v => v.sortie), non = a.repos ? 'au repos, encore ' + a.repos + ' min' : hors.some(v => !v.sortie.mien) ? 'autre meneur' : hors.length >= (d.escortePlaces || 1) ? 'escorte complète' : d.refusPoste ? d.refusPoste.charAt(0).toLowerCase() + d.refusPoste.slice(1) : ''
    if (non) empeche = 'Emmener : ' + non
  }
  let dx = q.x + p.largeur(1, 9.7, sur) + 14, dt = tavDetail ? 'Équipement  ›' : 'Services  ›', dl = p.largeur(0, 9.7, dt)
  let vise = cpaZone(p, 'detail', dx - 4, y + 11, dl + 8, 16, () => { tavDetail = !tavDetail; mraConfirme = false; CREUX_UI.son('clic') })
  p.ecrire(0, 9.7, dt, dx, y + 22, vise ? TAV.creme : TAV.sable)
  if (tavDetail) {
    let fini = j >= 2, fait = fini ? 1 : a.services - cfg.services[j], besoin = fini ? 1 : cfg.services[j + 1] - cfg.services[j]
    tavParts(p, q.x, y + 78, besoin, fait)
    p.ecrire(1, 11, fini ? 'Niveau maximal' : fait + ' / ' + besoin + ' services', q.x, y + 97, TAV.creme)
    if (!fini) p.ecrire(0, 9.7, 'Niveau ' + (j + 2) + ' : +' + (cfg.bonusVie[j + 1] - cfg.bonusVie[j]) + ' PV et un galon', q.x, y + 111, TAV.sable)
    p.ecrire(0, 9.7, 'Repos après une chute : ' + cfg.repos[j] + ' min', q.x, y + (fini ? 111 : 125), TAV.sable)
  } else if (s) {
    tavValeur(p, q, y + 89, 'Vie', s.vie + ' / ' + s.max)
    if (s.distance >= 0) tavValeur(p, q, y + 105, 'Distance', s.distance + (s.distance > 1 ? ' blocs' : ' bloc'))
  } else {
    let vie = a.permanent ? r[a.rang].vie + cfg.bonusVie[j] : 0, n = o ? r[o.rang] : r[a.rang], apres = n.vie + (a.reste ? 0 : cfg.bonusVie[j])
    tavValeur(p, q, y + 89, 'Vie', vie && o ? vie + ' → ' + apres : apres)
    let avant = r[a.rang]
    let degats = mercDegatsVille(n) + ' / ' + n.coup
    tavValeur(p, q, y + 105, 'Dégâts ville / assaut', vie && o ? mercDegatsVille(avant) + ' / ' + avant.coup + ' → ' + degats : degats)
    let note = o && o.insignes ? 'Il faut aussi ' + o.insignes + (o.insignes > 1 ? ' insignes de bande.' : ' insigne de bande.') : ''
    if (empeche || a.repos) note = (note ? 'Équiper : ' + o.insignes + (o.insignes > 1 ? ' insignes' : ' insigne') + ' · ' : '') + (empeche || 'De retour dans ' + a.repos + ' min')
    if (note) p.ecrire(0, 9.7, note, q.x, y + 122, TAV.sable)
  }
  if (s) {
    tavNote(p, q, d.message)
    if (s.mien && d.escorte) tavBas(p, q, s.ordre == 'attendre' ? 'Suivre' : 'Attendre', true, () => tavOrdre(i, s.ordre == 'attendre' ? 'suivre' : 'attendre', true), ['Rentrer', () => tavOrdre(i, 'rentrer', true)], 0, 0)
    else tavBas(p, q, 'Avec un autre groupe', false, null, null, 0, 0)
  } else {
    let refus = d.refusPoste || (!o ? a.reste ? 'Sous contrat' : 'Tout équipé' : mercDisponible(d) < o.prix ? cpaManque(o.prix - mercDisponible(d)) : '')
    if (d.message != refus) tavNote(p, q, d.message)
    tavBas(p, q, refus || (mraConfirme ? 'Confirmer' : o.rang ? 'Équiper' : 'Engager') + ' · ' + o.prix, !refus, mraEngagement,
      d.escorte && a.permanent ? ['Emmener', () => tavOrdre(i, 'suivre', true), empeche ? () => { d.message = empeche } : null] : null, o ? o.prix : 0, d.solde)
  }
  tavVignettes(p, x, y + h + 9.3, l, vus.map(n => ({ id: 'poste' + n, image: TAV_GARDES[d.postes[n].portrait], nom: d.postes[n].nom, choisi: n == mraIndex,
    droite: d.postes[n].sortie ? d.postes[n].sortie.ordre == 'attendre' ? 'Attend' : 'En route' : d.postes[n].repos ? 'Repos ' + d.postes[n].repos + ' min' : 'Niv. ' + d.postes[n].niveau, f: () => {
      if (mercEnvoi) return
      mraIndex = n; mraConfirme = false; d.message = ''
      if (cpaClavier) cpaVise = 'agir'
      CREUX_UI.son('clic')
    } })))
}

// ---- L'escorte, en expédition ----
function tavEscorte(p, x, y, l, h, d) {
  let a = d.postes.filter(v => v.poste == tavPoste)[0] || d.postes[0], s = a.sortie, r = d.rangs[a.rang], image = TAV_GARDES[a.portrait]
  let q = tavGrand(p, x, y, l, h, image, r.nom + ' · Niveau ' + a.niveau, a.nom, s ? !s.mien ? 'En expédition' : s.ordre == 'attendre' ? 'Vous attend' : 'Vous suit' : a.repos ? 'Au repos, encore ' + a.repos + ' min' : 'En ville')
  tavValeur(p, q, y + 89, 'Vie', s ? s.vie + ' / ' + s.max : a.vie)
  if (s && s.distance >= 0) tavValeur(p, q, y + 105, 'Distance', s.distance + (s.distance > 1 ? ' blocs' : ' bloc'))
  else tavValeur(p, q, y + 105, 'Dégâts en escorte', r.coup)
  let n = d.postes.filter(v => v.sortie).length
  p.ecrire(0, 9.7, 'Groupe : ' + n + ' sur ' + d.places + (s ? '. En tombant, le garde rentre.' : ''), q.x, y + 122, TAV.sable)
  if (Date.now() - tavMotA < 4000) tavNote(p, q, tavMot)
  let autre = s && !s.mien || !s && d.postes.some(v => v.sortie && !v.sortie.mien)
  if (autre) tavBas(p, q, 'Avec un autre meneur', false, null, null, 0, 0)
  else if (s) tavBas(p, q, s.ordre == 'attendre' ? 'Suivre' : 'Attendre', true, () => tavOrdre(a.poste, s.ordre == 'attendre' ? 'suivre' : 'attendre'), ['Rentrer', () => tavOrdre(a.poste, 'rentrer')], 0, 0)
  else tavBas(p, q, a.repos ? 'Au repos · ' + a.repos + ' min' : n >= d.places ? 'Escorte complète' : 'Emmener', !a.repos && n < d.places, () => tavOrdre(a.poste, 'suivre'), null, 0, 0)
  tavVignettes(p, x, y + h + 9.3, l, d.postes.map(v => ({ id: 'poste' + v.poste, image: TAV_GARDES[v.portrait], nom: v.nom, choisi: v == a,
    droite: v.sortie ? v.sortie.ordre == 'attendre' ? 'Attend' : 'En route' : v.repos ? 'Repos ' + v.repos + ' min' : 'En ville', f: () => { tavPoste = v.poste; tavMot = ''; if (cpaClavier) cpaVise = 'agir'; CREUX_UI.son('clic') } })))
}

// ---- Les dépenses de la ville ----
function tavImageDe(o) { return o.genre == 'chantier' ? o.cle : o.genre == 'passage' ? 'marchand' : 'tresor' }
/** Le lot ou la place choisis dans une offre, ou le premier encore possible. */
function tavChoix(o) {
  let l = o.genre == 'chantier' ? o.places.map(v => v.id) : o.lots.map(v => v.k), dispo = o.genre == 'chantier' ? l : o.lots.filter(v => !v.vendu).map(v => v.k)
  return l.indexOf(tavLot[o.cle]) >= 0 ? tavLot[o.cle] : dispo[0] || l[0] || ''
}
function tavChoisir(o, k) { tavLot[o.cle] = k; tavMot = ''; if (cpaClavier) cpaVise = 'agir'; CREUX_UI.son('clic') }
function tavDepenses(p, x, y, l, h, d) {
  let A = $MraAppli, o = d.offres.filter(v => v.cle == tavCle)[0] || d.offres[0], k = tavChoix(o), libre = d.solde - d.reserve
  if (o.genre == 'chantier') {
    let q = tavGrand(p, x, y, l, h, tavImageDe(o), 'Projet de la ville', o.nom, o.mot), lieu = o.places.filter(v => v.id == k)[0], pret = !!o.devis && (o.devis == 'oui' || o.devis == k)
    tavParts(p, q.x, y + 77, o.etapes.length, o.etape)
    p.ecrire(0, 9.7, (o.prix ? 'À financer : ' : 'Déjà payé : ') + o.etapes[o.etape] + ', étape ' + (o.etape + 1) + ' sur ' + o.etapes.length, q.x, y + 94, TAV.sable)
    let u = q.x
    if (o.places.length > 1) o.places.forEach(v => {
      let ici = v.id == k, vise = cpaZone(p, 'place' + v.id, u, y + 102, 20, 17, () => tavChoisir(o, v.id))
      p.pave(u, y + 102, 20, 17, 3, ici ? A.LAITON : vise ? A.BOIS_VISE : 0xff241813 | 0); p.contour(u, y + 102, 20, 17, 3, 0.7, ici ? A.LAITON : TAV.trait)
      p.centrer(1, 9.7, v.id.toUpperCase(), u + 10, y + 110.5, ici ? CPA.encre : A.CRAIE)
      u += 25
    })
    let ou = lieu ? (lieu.conseil ? 'Conseillée · ' : o.places.length > 1 ? '' : 'Place : ') + lieu.ou : o.ou && 'Place : ' + o.ou
    if (ou) p.ecrire(0, 9.7, p.court(0, 9.7, cpaMot(ou), q.l - (u - q.x)), u + (u > q.x ? 3 : 0), y + 113.7, TAV.sable)
    tavNote(p, q, tavMot)
    let refus = o.refus || (o.prix > libre ? cpaManque(o.prix - libre) : '')
    tavBas(p, q, refus || (!o.prix ? pret ? 'Confirmer' : 'Reprendre' : (pret ? 'Confirmer · ' : 'Financer · ') + o.prix), !refus,
      () => { CREUX_UI.son(pret ? 'valider' : 'clic'); tavDemander(pret ? 'confirmer' : 'voir', o, k) }, o.refus ? null : ['Voir la place', () => tavDemander('lieu', o, k)], o.prix, d.solde)
  } else {
    let marchand = o.genre == 'passage', lot = o.lots.filter(v => v.k == k)[0], pret = o.devis && o.devis.k == k
    let nom = o.cours || (lot ? lot.nom : ''), mot = marchand ? 'Départ dans ' + o.minutes + ' min' + (o.ici ? '' : ' · ' + o.ou) : o.cours ? o.indice : k == 'chasse' ? 'Suivre la lune rouge' : 'Dans des ruines déjà libérées'
    let q = tavGrand(p, x, y, l, h, tavImageDe(o), marchand ? 'Marchand de passage' : 'Piste au trésor', nom, mot), haut = y + 73
    if (o.lots.length > 1) o.lots.forEach((v, i) => {
      let b = haut + i * 17, ici = v.k == k, vise = cpaZone(p, 'lot' + v.k, q.x, b, 213, 15.5, () => tavChoisir(o, v.k))
      p.pave(q.x, b, 213, 15.5, 3, ici ? A.BOIS_VISE : vise ? A.BOIS : 0xff241813 | 0)
      if (ici) p.contour(q.x, b, 213, 15.5, 3, 0.7, A.LAITON)
      p.ecrire(ici ? 1 : 0, 9.7, cpaMot(v.nom), q.x + 7, b + 11, v.vendu ? A.ETEINT : A.CRAIE)
      p.droite(1, 9.7, v.vendu ? 'Vendu' : String(v.prix), q.x + 206, b + 11, v.vendu ? A.ETEINT : A.OR)
    })
    if (!marchand) p.ecrire(0, 9.7, p.court(0, 9.7, '16 flèches spectrales, 2 soins puissants, un trophée', q.l), q.x, haut + (o.lots.length > 1 ? 46 : 14), TAV.sable)
    tavNote(p, q, tavMot == o.indice ? '' : tavMot) // la piste dit déjà son indice
    if (o.cours) tavBas(p, q, o.gagne ? 'Prendre le trésor' : '', o.gagne, () => { CREUX_UI.son('valider'); tavDemander('prendre', o) }, null, 0, 0)
    else {
      let refus = lot.vendu ? 'Vendu' : !o.ici ? marchand ? 'Allez voir le marchand' : 'Revenez à la taverne' : lot.prix > libre ? cpaManque(lot.prix - libre) : ''
      tavBas(p, q, refus || (pret ? 'Confirmer · ' : marchand ? 'Acheter · ' : 'Suivre · ') + lot.prix, !refus,
        () => { CREUX_UI.son(pret ? 'valider' : 'clic'); tavDemander(pret ? 'confirmer' : 'voir', o, k, pret ? o.devis.jeton : '') }, null, lot.prix, d.solde)
    }
  }
  tavVignettes(p, x, y + h + 9.3, l, d.offres.map(v => {
    let c = v.genre == 'chantier' ? null : v.lots.filter(z => z.k == tavChoix(v))[0]
    return { id: 'offre' + v.cle, image: tavImageDe(v), nom: v.genre == 'chantier' ? v.court : v.genre == 'passage' ? 'Marchand' : 'Piste au trésor', choisi: v == o,
      droite: v.genre == 'chantier' ? v.prix || 'Payé' : v.cours ? v.gagne ? 'Trouvé' : 'En cours' : c.vendu ? 'Vendu' : c.prix, f: () => { tavCle = v.cle; tavMot = ''; if (cpaClavier) cpaVise = 'agir'; CREUX_UI.son('clic') } }
  }))
}
