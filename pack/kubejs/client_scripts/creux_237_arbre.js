// Port-Sec dans l'application (creux_ecrans), en quatre volets : Objectifs, Grands travaux, Arbre, La ville (D-230).
// Tout vient du serveur (creux_197_projets.js, creux_238_port_sec.js) ; les gestes repassent par /projets, qu'il vérifie.
// Aucun droit n'est calculé ici : un bouton faux ne donnerait rien.
const $AvAppli = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
const $AvT = $AvAppli ? Java.loadClass('fr.creux.ecrans.Atelier') : null
let avCarnet = null
try { if (Platform.isLoaded('creux_colonie')) avCarnet = Java.tryLoadClass('fr.creux.colonie.client.Carnet') } catch (e) {}
const AV_VERT = 0xff406730 | 0, AV_PALE = 0xffa08a6c | 0
// L'arbre : trois troncs, et l'ordre sous chacun. Un projet que ces listes ne connaissent pas se range à la suite.
const AV_TRONCS = [
  { cle: 'la_ville', nom: 'Améliorations', icone: 'minecraft:bell', x: 0, ordre: ['guet', 'ratelier', 'lanterne', 'lavage', 'carrier', 'billot', 'epouvantail', 'relais'], dit: 'Ce que la ville sait faire pour vous.', court: 'Ce que la ville sait faire pour vous.' },
  { cle: 'pour_chacun', nom: 'Pour chacun', icone: 'minecraft:iron_chestplate', x: 160, ordre: ['lame', 'pic', 'arc', 'trouvailles', 'vivres'], dit: 'Une part pour chacun de vous. Un lot complet rapporte aussi des points.', court: 'Une part pour chacun de vous.' },
  { cle: 'en_commun', nom: 'En commun', icone: 'minecraft:barrel', x: 285, ordre: ['gardes', 'grenier', 'atelier'], dit: 'Des objets à partager, une fois pour la ville, et des points.', court: 'Des objets à partager, une fois pour la ville.' }
]
function avTronc(n) { return AV_TRONCS[!(n.lot > 0) && !n.objet ? 0 : n.commun ? 2 : 1] }
let avVue = null, avVueA = 0, avDemandeA = 0, avMot = '', avMotA = 0, avMotDe = ''
let avArbre = null, avArbreVu = '', avArbreCadre = 0, avTravail = '', avDon = '', avHotelA = 0, avHotelLa = null

// ---- Recevoir, demander ----
/** Une photographie du serveur. ouvrir : le joueur l'a demandé en jeu (panneau, commande). */
function avRecevoir(json, ouvrir) {
  let v = JSON.parse(json)
  if (!v.noeuds.length) return
  if (!!v.mairie != !!(avVue && avVue.mairie)) maVolets(!!v.mairie)
  avVue = v; avVueA = Date.now()
  // Chantier ouvert (D-351) : un volet de moins, et la page du chantier (creux_237_chantier.js) à la place des Objectifs
  $AvAppli.volet('ville', 'ville', v.chantier ? 'Chantier' : 'Objectifs')
  let cache = !!v.chantier && $AvAppli.montre('travaux')
  $AvAppli.montrer('travaux', !v.chantier)
  if (cache) $AvAppli.ouvrir('ville') // on regardait la page qui disparaît
  if (v.info) { avMot = String(v.info); avMotA = avVueA }
  // Sur l'accueil et en point rouge : seulement ce qui se règle d'un geste, tout de suite
  let b = (v.buts || [])[0], attend = !!b && !!b.geste && b.geste.indexOf('repere') != 0
  $AvAppli.attente('ville_pas', 'ville', attend ? $AvAppli.objet(b.icone) : null, attend ? b.titre : '', 'Port-Sec', null)
  $AvAppli.alerter('ville', attend)
  // La réponse à notre propre demande ne ramène personne de force sur l'onglet.
  if (!ouvrir || Date.now() - avDemandeA <= 4000 && !(v.mairie && v.page == 'travaux')) return
  if (v.page == 'travaux' && v.chantier) { chDemande = 'fete'; $AvAppli.ouvrir('ville') }
  else if (v.page == 'travaux') { avTravail = 'million'; $AvAppli.ouvrir('travaux') } else $AvAppli.ouvrir('ville')
}
function avEnvoyer(commande) { if (Client.player && Client.player.connection) Client.player.connection.sendCommand('projets' + (commande ? ' ' + commande : '')) }
// Le serveur envoie toutes les deux secondes pendant deux minutes : on ne redemande que s'il s'est tu.
function avActualiser() {
  let t = Date.now()
  if (t - avVueA > 5000 && t - avDemandeA > 5000) { avDemandeA = t; avEnvoyer('') }
}
let avAgiA = 0
function avAgir(commande) {
  // Un geste fait changer le bouton sous le pointeur : un double clic ne doit pas lancer le suivant
  if (Date.now() - avAgiA < 900) return false
  avAgiA = Date.now()
  avMot = ''; avMotDe = commande // le refus d'avant ne répond pas à ce geste-ci
  avEnvoyer(commande)
  // À faire en jeu, tout de suite : poser l'objet, suivre le repère
  if (commande.indexOf('poser ') == 0 || commande.indexOf('repere ') == 0) Java.loadClass('fr.creux.ecrans.Navigation').quitter()
  return true
}
/** Rien ne s'affiche à l'écran si la ligne de projet est éteinte dans Affichage : suivre l'allume. */
function avSuivre(v, n) {
  let deja = v.suivi == n.cle
  v.suivi = deja ? '' : n.cle; avMotDe = ''
  if (!deja && typeof CREUX_UI != 'undefined' && CREUX_UI.definirReglage) CREUX_UI.definirReglage('ligne_projet', 'oui')
  avEnvoyer(deja ? 'masquer' : 'suivre ' + n.cle)
}

// ---- Lire la vue ----
function avNombre(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ' ') }
function avNom(id) { let o = $AvAppli.objet(id); return o.getHoverName ? String(o.getHoverName().getString()) : String(id).split(':').pop() }
function avNoeudDe(v, cle) { return v.noeuds.filter(n => n.cle == cle)[0] || null }
function avFerme(n) { return !n.obtenu && !!n.verrou }
function avLivre(n) { return n.cout.every(c => c.n >= c.but) }
function avFini(n) { return n.lot > 0 || n.objet ? n.recu : n.actif }
function avPorte(n) { return n.cout.some(c => c.n < c.but && c.sac > 0) }
function avPart(n) { let r = 0; n.cout.forEach(c => { r += Math.min(1, c.n / c.but) / n.cout.length }); return r }
function avReste(n) { return n.cout.reduce((t, c) => t + Math.max(0, c.but - c.n), 0) }
function avEtat(v, n) {
  if (avFerme(n)) return $AvT.FERME
  if (avFini(n)) return $AvT.FAIT
  if (n.obtenu || !n.lot && avLivre(n) && v.solde >= n.prix) return $AvT.PRET
  return n.cout.some(c => c.n > 0) ? $AvT.EN_COURS : $AvT.LIBRE
}
/** Le seul geste utile maintenant : [mots, commande]. Sans commande, il n'y a rien à faire ici. */
function avGeste(v, n) {
  if (avFerme(n)) return ['', '']
  if (n.obtenu) {
    if (n.objet || n.lot > 0) return n.recu ? ['', ''] : [n.objet ? 'Prendre' : 'Prendre le lot', 'prendre ' + n.cle]
    if (n.pose) return ['Ranger', 'ranger ' + n.cle]
    return [n.actif && n.cle == 'relais' ? 'Placer le relais' : 'Poser en ville', 'poser ' + n.cle]
  }
  if (v.donsFermes) return ['La mairie remplace les dons.', '']
  if (n.lot > 0 || !avLivre(n)) return !v.depot ? ['Me guider au tableau', v.tableau ? 'repere tableau' : ''] : avPorte(n) ? ['Déposer ce que j’ai', 'livrer ' + n.cle] : ['Rien à déposer sur vous', '']
  if (v.solde < n.prix) return ['Il manque ' + avNombre(n.prix - v.solde) + ' points', '']
  return ['Acheter · ' + avNombre(n.prix) + ' points', 'acheter ' + n.cle]
}
/** L'hôtel de ville (creux_colonie), s'il est là et si l'on est assez près. Relu une fois par seconde. */
function avHotel() {
  let t = Date.now()
  if (t - avHotelA < 1000) return avHotelLa
  avHotelA = t; avHotelLa = null
  if (Platform.isLoaded('creux_colonie')) try { let c = Java.loadClass('fr.creux.colonie.client.Client'); if (c.hotelPossible()) avHotelLa = c } catch (e) {}
  return avHotelLa
}

// ---- Pièces communes aux quatre volets ----
/** La réponse au bouton des insignes s'écrit au-dessus de lui, tant qu'il est là ; les autres, à droite des volets. */
function avMotIci(v) { return avMotDe == 'insignes' && !!avMot && Date.now() - avMotA < 5000 && v.tresor.insignes > 0 }
/** La vue, ou rien tant que le serveur n'a pas répondu. À droite des volets : ce qu'il vient de dire, sinon le prochain pas. */
function avDebut(a, p, ici) {
  let A = $AvAppli, v = avVue
  avActualiser()
  // Place libre à droite des volets. L'appel reste consultable après sa première annonce.
  if (ici == 'ville' && avCarnet && (!avMot || Date.now() - avMotA >= 5000)) {
    try { avCarnet.bouton(a, a.x + a.l - 159, a.y - 25, 159) }
    catch (e) { avCarnet = null; console.error('[Appels de chantier] ' + e) }
  }
  let cy = a.y - 15, droite = a.x + a.l, dit = avMot && Date.now() - avMotA < 5000
  // Le serveur ne répond pas en créatif ni en spectateur (projetJoueur, creux_197_projets.js) : on le dit.
  let muet = Client.player && (Client.player.isCreative() || Client.player.isSpectator())
  if (!muet && v && v.buts && ici == 'gestion_ville' && avMotIci(v)) dit = false
  if (dit) p.droite(1, 9.7, p.court(1, 9.7, avMot, 300), droite, cy + 3.4, A.OR) // avant tout : une vue incomplète garde son explication
  if (muet || !v || !v.buts) { p.centrer(2, 14, muet ? 'En survie seulement' : 'Un instant', a.x + a.l / 2, a.y + a.h / 2, A.DOUX); return null }
  if (typeof chBascule == 'function') chBascule(a, v)
  let b = v.buts[0]
  if (v.chantier && ici == 'gestion_ville' && b && b.vue == 'ville' && b.cle != 'choisir') b = null // on y est déjà
  if (!dit && b && ici != 'ville') {
    let t = p.court(1, 9.7, b.titre, 250), l = p.largeur(1, 9.7, t) + 34
    a.bouton('av_pas', droite - l, cy - 10, l, 20, t, A.STYLE_SOMBRE, A.objet(b.icone), true, () => { if (v.chantier) chBut(a, v, b); else a.aller('ville') })
  }
  return v
}
function avAller(a, v, b) {
  if (v.mairie && b.vue == 'arbre' && maProjet(v.mairie, b.cle)) { maChoix = b.cle; a.aller('travaux'); return }
  if (v.mairie && (b.vue == 'travaux' || b.vue == 'arbre')) { avTravail = b.cle; a.aller('arbre_ville'); return }
  if (b.vue == 'travaux') { avTravail = b.cle; a.aller('travaux') }
  else if (b.vue == 'arbre') { if (avArbre) avArbre.choisir(b.cle); else avChoixArbre = b.cle; a.aller('arbre_ville') }
  else if (b.vue == 'ville') a.aller('gestion_ville')
}
let avChoixArbre = ''
/** En bas d'un panneau : le geste principal, et un second plus discret à gauche ou au-dessus. */
function avBoutons(a, id, x, y, l, h, un, deux) {
  let A = $AvAppli, X = x + 14, w = l - 28, large = w > 260, by = y + h - 36
  if (deux) a.bouton(id + '_2', X, large || !un ? by : by - 27, large && un ? w * 0.36 : w, large || !un ? 24 : 22, deux[0], A.STYLE_PAPIER, null, true, deux[1])
  if (un) a.bouton(id + '_1', X + (large && deux ? w * 0.36 + 8 : 0), by, large && deux ? w * 0.64 - 8 : w, 24, un[0], A.STYLE_LAITON, null, !!un[1], un[1] || (() => {}))
}
function avGens(a, p, gens, x, y, l, mot) {
  let A = $AvAppli
  p.ecrire(0, 9.3, gens.length ? mot : 'Personne n’a encore donné', x, y, A.ENCRE_DOUCE)
  if (gens.length) p.droite(1, 9.3, p.court(1, 9.3, gens.map(g => g.n + ' ' + avNombre(g.q)).join(' · '), l - 72), x + l, y, A.ENCRE)
}
/** Les objets d'un lot, réunis par sorte. */
function avLot(a, p, n, x, y) {
  let par = {}, i = 0
  ;(n.recoit || []).forEach(r => { par[r[0]] = (par[r[0]] || 0) + r[1] })
  Object.keys(par).forEach(id => { $AvT.vignette(a, p, 'av_lot' + i, x + 28 * i, y, 24, $AvAppli.objet(id), par[id], null); i++ })
  return i
}
function avMatieres(a, p, n, x, y, l) {
  n.cout.forEach((c, i) => { $AvT.apport(a, p, 'av_c' + i, x, y, l, $AvAppli.objet(c.icone), c.nom, c.n, c.but, c.sac || 0, c.stock || 0, c.source || null, null); y += $AvT.APPORT_H })
  return y
}
function avPhrase(p, texte, x, y, l, n) {
  p.lignes(0, 9.7, texte, l, n).forEach(s => { p.ecrire(0, 9.7, s, x, y, $AvAppli.ENCRE); y += 12.5 })
  return y
}
/** D'où viennent les points et à quoi ils servent : dit là où l'on en voit un nombre, jamais en paragraphe. */
const AV_DONNER = 'Chaque don au tableau rapporte des points.', AV_ACHETER = 'Les points achètent les améliorations de la ville.'
function avGain(t) { return (t[2] ? t[2] + ' fers' : '') + (t[3] ? ', ' + t[3] + (t[3] > 1 ? ' diamants' : ' diamant') : '') + ', ' + t[1] + ' méreaux' }
function avPaliers(a, p, v, x, y, l, combien) {
  let t = v.travaux
  t.paliers.forEach((q, i) => {
    if (i < t.fait || i >= t.fait + combien) return
    $AvT.palier(a, p, 'av_p' + i, x, y, l, q[4], t.total, q[0], $AvAppli.objet(q[3] ? 'minecraft:diamond' : 'minecraft:iron_ingot'), avGain(q), i == t.fait ? $AvT.EN_COURS : $AvT.LIBRE, null)
    y += $AvT.PALIER_H
  })
  return y
}

// D-337. L’ordre, les actions et les chiffres restent ceux du serveur. L’illustration
// n'est demandée que pour le but visible. Sans dessin de cette sorte, son objet suffit.
function avObjectif(a, p, v, b) {
  let A = $AvAppli, m = A.MARGE, g = A.GOUTTIERE, x = a.x, X = x + m, l = a.l, w = l - 2 * m
  let n = avNoeudDe(v, b.cle), o = v.ouvrages.filter(q => q.cle == b.cle)[0]
  let matieres = n && !n.obtenu ? n.cout : [], lot = n && n.recoit && n.recoit.length
  let besoins = b.cle == 'ville' && v.ville ? v.ville.regler.slice(0, 5) : []
  let type = o ? 'ouvrage' : !n ? b.cle : lot ? 'lot' : n.obtenu ? 'acquis' : 'projet'
  let corps = matieres.length ? 46 : 0
  if (lot) corps += 28
  if (o) corps = 26 + $AvT.APPORT_H
  if (b.cle == 'million') corps = 3 * $AvT.PALIER_H
  if (besoins.length) corps = 21 * besoins.length
  if (b.cle == 'attaque') corps = 51
  let boutons = a.y + a.h - A.PRINCIPAL, bas = boutons - g
  let h = corps ? corps + 2 * m : 0, y = bas - h
  let haut = y - a.y - (h ? g : 0), texte = w * 0.64
  a.bois(x, a.y, l, haut, false)
  let dessin = A.dessinObjectif(b.cle, type)
  if (dessin) {
    // Panoramas 3:1. Recadrer au centre et garder les textes sur le bois.
    let largeur = l - texte - m, u = Math.min(1, largeur / (3 * haut)), t = Math.min(1, 3 * haut / largeur)
    p.image(dessin, x + l - largeur, a.y, largeur, haut, 5, (1-u)/2, (1-t)/2, (1+u)/2, (1+t)/2, 0.24)
  } else {
    let cote = Math.min(64, haut - 24)
    p.objet(A.objet(b.icone), x + l - (l - texte - m + cote) / 2, a.y + (haut - cote) / 2, cote)
  }
  let sous = b.sous + (b.geste.indexOf('repere') == 0 && v.tableau ? '. Le tableau est ' + v.tableau : '')
  let apport = n && n.apport && n.apport != b.sous ? n.apport : ''
  if (apport && b.sous == n.gain) { sous = apport; apport = '' }
  let prix = n && !n.obtenu && n.prix > 0 ? 'Prix : ' + avNombre(n.prix) + ' points' : ''
  let titre = 20
  while (titre > 15 && p.largeur(3, titre, b.titre) > texte) titre--
  let consigne = [], details = []
  p.lignes(1, A.CORPS, sous, texte, 2).forEach(s => consigne.push(s))
  if (apport) p.lignes(0, A.CORPS, apport, texte, 2).forEach(s => details.push(s))
  let taille = titre + 6 + 12 * (consigne.length + details.length) + (prix ? 16 : 0)
  let base = a.y + (haut - taille) / 2 + titre
  p.ecrire(3, titre, p.court(3, titre, b.titre, texte), X, base, A.CRAIE)
  base += 6
  consigne.forEach(s => { base += 12; p.ecrire(1, A.CORPS, s, X, base, A.CRAIE) })
  details.forEach(s => { base += 12; p.ecrire(0, A.CORPS, s, X, base, A.DOUX) })
  if (prix) p.ecrire(1, A.CORPS, prix, X, base + 16, A.OR)
  if (h) {
    a.papier(x, y, l, h)
    let Y = y + m
    if (matieres.length) {
      let col = (w - (matieres.length - 1) * 2 * m) / matieres.length
      matieres.forEach((c, i) => $AvT.apportDetail(a, p, 'av_c' + i, X + i * (col + 2 * m), Y, col,
        A.objet(c.icone), c.nom, c.n, c.but, c.sac || 0, c.stock || 0, c.source || null))
      Y += 46
    }
    if (lot) avLot(a, p, n, X, Y)
    if (o) avOuvrage(a, p, o, X, Y, w)
    else if (b.cle == 'million') avPaliers(a, p, v, X, Y, w, 3)
    else if (besoins.length) avRegler(a, p, besoins, X, Y, w)
    else if (b.cle == 'attaque') avEtatVille(p, v, X, Y + 10, w, A.ENCRE_DOUCE, A.ENCRE, A.BRUN_FONCE, true)
  }
  let reserve = avNombre(v.solde) + ' points communs'
  let larg = avLargeurBut(v, l), pris = p.largeur(1, A.CORPS, reserve)
  if (dessin) p.pave(x + l - pris - m - 5, a.y + 7, pris + 10, 16, 3, A.CREUX)
  p.droite(1, A.CORPS, reserve, x + l - m, a.y + 18.5, A.OR)
  // Un seul but : pas de suite à ouvrir, la place reste vide.
  if (v.buts.length > 1) a.bouton('av_suite', x, boutons, larg, A.PRINCIPAL, 'Voir la suite', A.STYLE_SOMBRE, null, true, () => a.voirSuite(true))
  if (n && !avFini(n)) a.bouton('av_but_2', x + l - 2 * larg - g, boutons, larg, A.PRINCIPAL,
    v.suivi == n.cle ? 'Ne plus suivre' : 'Suivre à l’écran', A.STYLE_SOMBRE, null, true, () => avSuivre(v, n))
  if (b.geste || b.vue) a.bouton('av_but_1', x + l - larg, boutons, larg, A.PRINCIPAL, b.mot, A.STYLE_LAITON, null, true,
    b.geste ? () => avAgir(b.geste) : () => avAller(a, v, b))
}

function avLargeurBut(v, l) {
  let b = v.buts[0], n = avNoeudDe(v, b.cle)
  let nombre = n && !avFini(n) ? 3 : 2
  return (l - (nombre - 1) * $AvAppli.GOUTTIERE) / nombre
}

// Le mode de la 25 reste disponible pour la comparaison sur copie.
const avPageObjectifs = (a, p) => {
  let v = avDebut(a, p, 'ville'), A = $AvAppli
  if (!v) return
  if (v.chantier) return chPageChantier(a, p, v)
  let g = Math.round(a.l * 0.58), b = v.buts[0], x = a.x, X = x + 14, w = g - 28
  let illustre = 'voirSuite' in a && A.ILLUSTRE
  if (!b) {
    if (illustre && a.enSuite()) a.voirSuite(false)
    $AvT.detail(a, p, x, a.y, illustre ? a.l : g, a.h, A.objet('minecraft:bell'), 'La ville est tranquille', 'Tout ce qui était prévu est fait.')
    return
  }
  if (illustre) {
    if (!a.enSuite()) avObjectif(a, p, v, b)
    else avEnsuite(a, p, v, x, a.l, true)
    return
  }
  let n = avNoeudDe(v, b.cle), redit = n && b.sous == n.gain // le gain court et l'apport diraient deux fois la même chose
  let y = $AvT.detail(a, p, x, a.y, g, a.h, A.objet(b.icone), b.titre, (redit ? n.apport || n.gain : b.sous) + (b.geste.indexOf('repere') == 0 && v.tableau ? '. Le tableau est ' + v.tableau : '')) + 4, o = v.ouvrages.filter(q => q.cle == b.cle)[0]
  if (n) {
    if (!n.obtenu) y = avMatieres(a, p, n, X, y, w) + 12
    if (!redit) y = avPhrase(p, n.apport || n.gain, X, y + 4, w, 3); else y += 4
    if (n.recoit) avLot(a, p, n, X, y)
  } else if (o) avOuvrage(a, p, o, X, y, w)
  else if (b.cle == 'million') avPaliers(a, p, v, X, y, w, 3)
  else if (b.cle == 'ville' && v.ville) avRegler(a, p, v.ville.regler.slice(0, 5), X, y, w)
  else if (b.cle == 'attaque') avEtatVille(p, v, X, y + 6, w, A.ENCRE_DOUCE, A.ENCRE, A.ALERTE, true)
  let un = b.geste ? [b.mot, () => avAgir(b.geste)] : b.vue ? [b.mot, () => avAller(a, v, b)] : null
  avBoutons(a, 'av_but', x, a.y, g, a.h, un, n && !avFini(n) ? [v.suivi == n.cle ? 'Ne plus suivre' : 'Suivre à l’écran', () => avSuivre(v, n)] : null)
  avEnsuite(a, p, v, x + g + 9, a.l - g - 9, false)
}

function avEnsuite(a, p, v, sx, sl, pleine) {
  let A = $AvAppli, h = pleine ? a.h - A.PRINCIPAL - A.GOUTTIERE : a.h
  let pas = Math.min(36, (h - (pleine ? 36 : 60)) / 6)
  a.bois(sx, a.y, sl, h, false)
  p.ecrire(2, 11, 'Ensuite', sx + 12, a.y + 19, A.CRAIE)
  p.droite(1, 9.7, avNombre(v.solde) + ' points communs', sx + sl - 12, a.y + 18.5, A.OR)
  v.buts.slice(1).forEach((q, i) => {
    let ry = a.y + 29 + pas * i, vise = a.zone('av_s_' + q.cle, sx + 5, ry, sl - 10, pas - 2, () => avAller(a, v, q))
    if (vise) p.pave(sx + 5, ry, sl - 10, pas - 2, 4, A.BOIS_VISE)
    p.objet(A.objet(q.icone), sx + 12, ry + (pas - 20) / 2, 18)
    p.ecrire(1, 9.7, p.court(1, 9.7, q.titre, sl - 52), sx + 38, ry + 14.5, A.CRAIE)
    let m = avNoeudDe(v, q.cle), lt = p.largeur(1, 9.7, q.titre) + 7
    if (m && m.effet && q.sous != m.gain && lt + p.largeur(0, 9, m.effet) < sl - 50) p.ecrire(0, 9, m.effet, sx + 38 + lt, ry + 14.5, A.OR)
    p.ecrire(0, 9.3, p.court(0, 9.3, q.sous, sl - 52), sx + 38, ry + 26, A.DOUX)
  })
  if (pleine) {
    let y = a.y + a.h - A.PRINCIPAL, largeur = avLargeurBut(v, sl)
    a.bouton('av_retour', sx, y, largeur, A.PRINCIPAL, 'Retour à l’objectif', A.STYLE_SOMBRE, null, true, () => a.voirSuite(false))
    p.ecrire(0, A.NOTE, AV_DONNER, sx + largeur + A.MARGE, y + 9, A.DOUX)
    p.ecrire(0, A.NOTE, AV_ACHETER, sx + largeur + A.MARGE, y + 20, A.DOUX)
  } else {
    p.aplat(sx + 12, a.y + a.h - 29, sl - 24, 0.7, A.CREUX)
    p.ecrire(0, 9, p.court(0, 9, AV_DONNER, sl - 24), sx + 12, a.y + a.h - 17, A.DOUX)
    p.ecrire(0, 9, p.court(0, 9, AV_ACHETER, sl - 24), sx + 12, a.y + a.h - 6, A.DOUX)
  }
  if (v.buts.length < 2) p.ecrire(0, 9.7, 'Rien d’autre pour l’instant', sx + 12, a.y + 42, A.DOUX)
}

// ---- Grands travaux : la liste, puis un ouvrage en entier ----
function avListe(v) {
  let l = [], suivant = v.travaux.paliers[v.travaux.fait]
  l.push({ cle: 'million', nom: 'Le million', icone: 'minecraft:barrel', sous: v.donsFermes ? 'Historique' : suivant ? 'Encore ' + avNombre(Math.max(0, suivant[0] - v.travaux.total)) + ' points' : 'Atteint', part: suivant ? v.travaux.total / suivant[0] : 1 })
  v.ouvrages.forEach(o => { l.push({ cle: o.cle, nom: o.nom, icone: o.icone, sous: o.fini ? 'Bâtie' : o.attente ? 'En attente d’une place' : 'Étape ' + (o.etape + 1) + ' sur ' + o.etapes, part: o.fini ? 1 : o.total / o.seuils[o.etape] }) })
  // Acheté, pas encore posé ni pris : il reste ici, sinon le don au million prendrait sa place sous le pointeur
  v.noeuds.filter(n => n.obtenu ? (v.mairie ? !maProjet(v.mairie, n.cle) : !avFini(n)) : !v.donsFermes && !avFerme(n) && n.cout.length).sort((s, t) => (t.obtenu ? 2 : avPart(t)) - (s.obtenu ? 2 : avPart(s))).forEach(n => {
    l.push({ cle: n.cle, nom: n.nom, icone: n.icone, sous: n.effet, livre: avLivre(n), part: avPart(n), porte: avPorte(n), noeud: n })
  })
  return l
}
const avPageTravaux = (a, p) => {
  let v = avDebut(a, p, 'travaux'), A = $AvAppli
  if (!v) return
  let l = avListe(v), g = 200, x = a.x, H = 31, ici = l.filter(q => q.cle == avTravail)[0] || l.filter(q => q.cle == v.suivi)[0] || l[0], d = a.l - g - 9, dx = x + g + 9
  if (v.mairieFermee) {
    p.ecrire(0, 9.7, v.mairieFermee, dx + 14, a.y - 5, A.CRAIE)
  }
  avTravail = ici.cle
  a.bois(x, a.y, g, a.h, false)
  let ly = a.y + 6 - a.defiler('av_liste', x + 5, a.y + 6, g - 10, a.h - 12, l.length * H)
  l.forEach(q => {
    let la = q == ici, vise = a.zone('av_liste_' + q.cle, x + 5, ly, g - 10, H - 2, () => { avTravail = q.cle })
    if (la || vise) p.pave(x + 5, ly, g - 10, H - 2, 4, la ? A.PAPIER : A.BOIS_VISE)
    p.objet(A.objet(q.icone), x + 10, ly + 6, 17)
    if (q.porte) p.pave(x + 24, ly + 4, 5, 5, 2.5, A.LAITON) // on a de quoi donner sur soi
    let etat = !q.noeud ? '' : q.noeud.obtenu ? (q.noeud.objet || q.noeud.lot > 0 ? 'À prendre' : v.mairie && q.noeud.pose ? 'En place' : 'À poser') : q.livre ? 'À acheter' : 'Manque ' + avNombre(avReste(q.noeud))
    let espace = etat ? p.largeur(0, 9, etat) + 6 : 0
    p.ecrire(1, 9.7, p.court(1, 9.7, q.nom, g - 48 - espace), x + 34, ly + 11, la ? A.ENCRE : A.CRAIE)
    if (etat) p.droite(0, 9, etat, x + g - 14, ly + 11, la ? A.ENCRE_DOUCE : A.DOUX)
    p.ecrire(0, 9, p.court(0, 9, q.sous, g - 48), x + 34, ly + 21, la ? A.ENCRE_DOUCE : A.DOUX)
    if (q.part > 0) p.jauge(x + 34, ly + 24.5, g - 48, 2, Math.min(1, q.part), la ? A.VIDE : A.CREUX, la ? A.BRUN : A.LAITON)
    ly += H
  })
  a.finDefiler()
  let o = v.ouvrages.filter(q => q.cle == ici.cle)[0]
  if (ici.noeud) avTravailProjet(a, p, v, ici.noeud, dx, d)
  else if (o) avTravailOuvrage(a, p, v, o, dx, d)
  else avTravailMillion(a, p, v, dx, d)
}
function avTravailProjet(a, p, v, n, x, l) {
  let A = $AvAppli, X = x + 14, w = l - 28, geste = avGeste(v, n)
  let y = $AvT.detail(a, p, x, a.y, l, a.h, A.objet(n.icone), n.nom, n.obtenu ? (n.lot > 0 || n.objet ? 'C’est prêt. Votre part vous attend.' : v.mairie && n.pose ? n.gain : 'C’est acheté. Il reste à le poser en ville.') : n.lot > 0 ? n.apport + ' Lot complet : +' + avNombre(n.lot) + ' points pour les améliorations de la ville.' : 'Puis ' + avNombre(n.prix) + ' points pour l’acheter, la ville en a ' + avNombre(v.solde) + '. ' + AV_DONNER) + 4
  y = avMatieres(a, p, n, X, y, w) + 14
  avGens(a, p, n.gens || [], X, y, w, 'Objets donnés')
  p.aplat(X, y + 7, w, 0.7, A.FILET)
  y += 22
  if (n.recoit) { let k = 28 * avLot(a, p, n, X, y - 8) + 6; avPhrase(p, n.commun ? 'Une fois, pour la ville' : 'Pour chacun de vous', X + k, y + 7, w - k, 1) }
  else avPhrase(p, n.apport || n.gain, X, y, w, 2)
  avBoutons(a, 'av_don', x, a.y, l, a.h, [geste[0], geste[1] ? () => avAgir(geste[1]) : null], [v.suivi == n.cle ? 'Ne plus suivre' : 'Suivre à l’écran', () => avSuivre(v, n)])
}
/** Les étapes d'un ouvrage, puis ce que demande la prochaine. Rend la hauteur suivante. */
function avOuvrage(a, p, o, X, y, w) {
  let A = $AvAppli, k = (w - 4 * (o.etapes - 1)) / o.etapes
  for (let i = 0; i < o.etapes; i++) p.pave(X + i * (k + 4), y, k, 6, 3, i < o.etape ? A.BRUN_FONCE : i == o.etape ? A.LAITON : A.VIDE)
  p.ecrire(1, 9.7, o.fini ? 'Ouvrage terminé' : o.cours >= 0 ? 'L’étape ' + (o.etape + 1) + ' monte' : 'Étape ' + (o.etape + 1) + ' sur ' + o.etapes, X, y + 19, A.ENCRE)
  let plein = !o.fini && !o.attente && o.total >= o.seuils[o.etape]
  if (o.attente) p.droite(0, 9.7, 'En attente d’une place', X + w, y + 19, A.ENCRE_DOUCE)
  if (o.cours >= 0 || plein) p.droite(0, 9.7, o.cours >= 0 ? o.cours + ' %' : 'Monte quand vous êtes près', X + w, y + 19, A.ENCRE_DOUCE)
  y += 26
  if (o.fini) return y
  $AvT.apport(a, p, 'av_o', X, y, w, A.objet(o.icone), o.matiere, o.total, o.seuils[o.etape], o.sac, 0, o.source, null)
  y += $AvT.APPORT_H
  return o.attente ? avPhrase(p, o.attente + ' Vos dons restent comptés.', X, y + 6, w, 2) : y
}
function avTravailOuvrage(a, p, v, o, x, l, h) {
  h = h || a.h
  let A = $AvAppli, X = x + 14, w = l - 28, y = $AvT.detail(a, p, x, a.y, l, h, A.objet(o.icone), o.nom, o.gain) + 4
  y = avOuvrage(a, p, o, X, y, w) + 8
  avGens(a, p, o.gens, X, y, w, 'Objets donnés')
  let un = v.donsFermes || o.fini || !o.donner && o.total >= o.seuils[o.etape] ? null : !v.depot ? ['Me guider au tableau', v.tableau ? () => avAgir('repere tableau') : null] : o.donner ? ['Donner ' + avNombre(o.donner[1]) + ' · ' + avNom(o.donner[0]), () => avAgir('donner ' + o.donner[0])] : ['Rien à donner sur vous', null]
  avBoutons(a, 'av_ouv', x, a.y, l, h, un, o.ou ? [v.chantier ? 'Voir sa place' : 'Voir le chantier', () => avAgir('repere ' + o.cle)] : null)
}
function avTravailMillion(a, p, v, x, l) {
  let A = $AvAppli, T = $AvT, t = v.travaux, X = x + 14, w = l - 28
  let y = T.detail(a, p, x, a.y, l, a.h, A.objet('minecraft:barrel'), 'Le million de Port-Sec', v.donsFermes ? avNombre(t.total) + ' points donnés · historique' : avNombre(t.total) + ' points donnés, acheter n’en retire pas' + (t.denree && t.prime > 0 ? '. Compte triple aujourd’hui : ' + t.denree.toLowerCase() + ', encore ' + avNombre(t.prime) : '')) + 2
  if (!v.donsFermes) y = avPaliers(a, p, v, X, y, w, 2) + 10
  avGens(a, p, t.gens, X, y, w, 'Points donnés')
  y += 7
  if (v.mairie && v.tableau) avBoutons(a, 'av_guide', x, a.y, l, a.h, ['Me guider au tableau', () => avAgir('repere tableau')], null)
  if (v.donsFermes) { p.ecrire(0, 9.7, 'La mairie remplace les dons.', X, y + 14, A.ENCRE_DOUCE); return }
  // Ce qu'on donne : un objet choisi parmi ceux qu'on porte et que le tableau accepte
  let d = t.sac.filter(q => q.id == avDon)[0] || t.sac[0]
  t.sac.slice(0, 12).forEach((q, i) => {
    let gx = X + 28 * i
    T.vignette(a, p, 'av_v' + i, gx, y, 24, A.objet(q.id), q.n, () => { avDon = q.id })
    if (q == d) p.contour(gx - 1.5, y - 1.5, 27, 27, 5, 1.4, A.BRUN_FONCE)
  })
  if (!d) p.ecrire(0, 9.7, 'Rien à donner sur vous : bois, pierre, récoltes, minerais et terre comptent.', X, y + 14, A.ENCRE_DOUCE)
  let un = !v.depot ? ['Me guider au tableau', v.tableau ? () => avAgir('repere tableau') : null] : d ? ['Donner ' + avNombre(d.n) + ' · ' + avNom(d.id), () => avAgir('donner ' + d.id)] : null
  avBoutons(a, 'av_mil', x, a.y, l, a.h, un, v.tonneau ? ['Valider le tonneau', () => avAgir('tonneau')] : null)
}

// ---- L'arbre ----
function avRemplir(v) {
  let A = $AvAppli, T = $AvT
  avArbre.vider()
  AV_TRONCS.forEach(t => {
    let rang = n => { let i = t.ordre.indexOf(n.cle); return i < 0 ? 99 : i }
    avArbre.noeud(t.cle, t.x, 0, A.objet(t.icone), t.nom, T.FAIT)
    v.noeuds.filter(n => avTronc(n) == t).sort((a, b) => rang(a) - rang(b)).forEach((n, i) => {
      let e = avEtat(v, n), o = avArbre.noeud(n.cle, t.x + (n.apres.length ? 44 : 24), 31 * (i + 1), A.objet(n.icone), n.nom + (n.effet ? '\u00a0: ' + n.effet.charAt(0).toLowerCase() + n.effet.substring(1) : ''), e)
      if (e == T.EN_COURS) o.part(avPart(n))
    })
  })
  v.noeuds.forEach(n => { if (n.apres.length) n.apres.forEach(c => avArbre.lien(c, n.cle)); else avArbre.lien(avTronc(n).cle, n.cle) })
}
const avPageArbre = (a, p) => {
  let v = avDebut(a, p, 'arbre_ville'), A = $AvAppli
  if (!v) return
  if (!avArbre) { avArbre = new (Java.loadClass('fr.creux.ecrans.Arbre'))('av').aDroite(); avArbre.choisir(avChoixArbre || v.suivi || (v.buts.filter(b => avNoeudDe(v, b.cle))[0] || { cle: '' }).cle) }
  let vu = v.noeuds.map(n => avEtat(v, n) + ':' + avPart(n)).join()
  if (vu != avArbreVu) { avArbreVu = vu; avRemplir(v) }
  let d = 196, g = a.l - d - 9, x = a.x + g + 9
  a.bois(a.x, a.y, g, a.h, false)
  avArbre.dessiner(a, p, a.x + 1, a.y + 1, g - 2, a.h - 2)
  if (avArbreCadre != 1) { avArbreCadre = 1; avArbre.toutVoir() } // tout tient à l'écran : on commence par là
  let c = String(avArbre.choisi()), n = avNoeudDe(v, c)
  if (n) avFiche(a, p, v, n, x, d)
  else avRacine(a, p, v, AV_TRONCS.filter(t => t.cle == c)[0] || AV_TRONCS[0], x, d)
}
function avRacine(a, p, v, t, x, l) {
  let A = $AvAppli, X = x + 14, w = l - 28, tous = v.noeuds.filter(n => avTronc(n) == t)
  let y = $AvT.detail(a, p, x, a.y, l, a.h, A.objet(t.icone), t.nom, v.chantier ? t.court : t.dit) + 8
  let lignes = [['Faits', tous.filter(avFini).length], ['À faire', tous.filter(n => !avFini(n) && !avFerme(n)).length], ['Fermés', tous.filter(avFerme).length]]
  if (!v.chantier) lignes.push(['Points de la ville', avNombre(v.solde)])
  lignes.forEach(r => {
    p.ecrire(0, 9.7, r[0], X, y, A.ENCRE_DOUCE); p.droite(1, 9.7, String(r[1]), X + w, y, A.ENCRE); y += 16
  })
}
function avFiche(a, p, v, n, x, l) {
  if (v.chantier) return chFiche(a, p, v, n, x, l)
  let A = $AvAppli, X = x + 14, w = l - 28, e = avEtat(v, n), geste = avGeste(v, n)
  let y = $AvT.detail(a, p, x, a.y, l, a.h, A.objet(n.icone), n.nom, n.apport || n.gain) + 2
  if (!n.obtenu) {
    n.cout.forEach((c, i) => { $AvT.besoin(a, p, 'av_b' + i, X, y, w, A.objet(c.icone), c.nom, c.n, c.but, '', null); y += $AvT.BESOIN_H })
    y += 9
    p.ecrire(0, 9.7, n.lot > 0 ? 'Lot complet' : n.cout.length ? 'Puis acheter' : 'Prix', X, y, A.ENCRE_DOUCE)
    p.droite(1, 9.7, (n.lot > 0 ? '+' + avNombre(n.lot) : avNombre(n.prix)) + ' points', X + w, y, n.lot > 0 || v.solde >= n.prix ? A.ENCRE : A.BRUN_FONCE)
    p.lignes(0, 9, n.lot > 0 ? AV_ACHETER : 'Chaque don en rapporte. La ville en a ' + avNombre(v.solde) + '.', w, 2).forEach(s => { y += 11.5; p.ecrire(0, 9, s, X, y, A.ENCRE_DOUCE) })
    y += 8
  } else p.ecrire(1, 9.7, e == $AvT.FAIT ? (n.objet || n.lot > 0 ? 'Reçu' : n.pose ? 'En ville' : 'Acquis, objet rangé') : 'À vous de jouer', X, y + 8, AV_VERT)
  if (n.obtenu) y += 18
  if (n.recoit) avLot(a, p, n, X, y)
  if (e == $AvT.FERME) {
    let de = n.apres.filter(c => { let q = avNoeudDe(v, c); return q && !q.obtenu })[0]
    p.ecrire(1, 9.7, p.court(1, 9.7, n.verrou.replace('Poser ', 'Posez d’abord : '), w), X, a.y + a.h - 44, A.BRUN_FONCE)
    avBoutons(a, 'av_f', x, a.y, l, a.h, null, de ? ['Voir ' + avNoeudDe(v, de).nom, () => avArbre.choisir(de)] : null)
    return
  }
  // Tant qu'il reste à livrer, le détail (sur vous, à l'entrepôt, où trouver) est dans Grands travaux
  if (!v.donsFermes && !n.obtenu && (n.lot > 0 || !avLivre(n))) geste = ['Voir la livraison', () => { avTravail = n.cle; a.aller('travaux') }]
  // La commande à part : au clic, « geste » serait déjà le bouton, pas ce texte.
  else { let commande = geste[1]; geste = geste[0] ? [geste[0], commande ? () => avAgir(commande) : null] : null }
  avBoutons(a, 'av_f', x, a.y, l, a.h, geste, e != $AvT.FAIT ? [v.suivi == n.cle ? 'Ne plus suivre' : 'Suivre à l’écran', () => avSuivre(v, n)] : null)
}

// ---- La ville : ce qui bloque, les chantiers, l'état. Le reste est à l'hôtel de ville (creux_colonie). ----
function avRegler(a, p, l, X, y, w) {
  let A = $AvAppli, c = avHotel()
  l.forEach((r, i) => {
    let va = c && r.ou ? () => c.ecran(r.ou[0], r.ou[1], r.ou[2]) : null, vise = a.zone('av_v_r' + i, X - 4, y - 1, w + 8, 21, va)
    if (vise && va) p.pave(X - 4, y - 1, w + 8, 21, 4, A.CLAIR)
    p.pave(X, y + 6.5, 6, 6, r.grave ? 3 : 1, r.grave ? A.ALERTE : A.LAITON)
    let gras = r.grave ? 1 : 0, t = p.court(gras, 9.7, r.t + (!r.outil && r.id && r.n > 0 ? ' : ' + avCombien(r.id, r.n) : ''), w - 40)
    p.ecrire(gras, 9.7, t, X + 13, y + 13, A.ENCRE)
    // Un outil parmi d'autres : le mot saute s'il manque de place, l'image reste.
    let exemple = r.outil && r.id ? 'Convient : ' + avNom(r.id) : ''
    if (exemple && p.largeur(gras, 9.7, t) + p.largeur(0, 9.3, exemple) <= w - 49) p.droite(0, 9.3, exemple, X + w - 24, y + 13, A.ENCRE_DOUCE)
    if (r.id) p.objet(A.objet(r.id), X + w - 17, y + 1.5, 16)
    y += 21
  })
  return y
}
// Le jeu ne donne les noms qu'au singulier : « Champignon vénéneux × 8 »
function avCombien(id, n) { return avNom(id) + (n > 1 ? ' × ' + n : '') }
/** Ce qu'un habitant demande, puis le service qu'il rend. Un seul bouton par rangée ; le serveur décide. */
function avHabitants(a, p, gens, X, y, w) {
  let A = $AvAppli
  gens.forEach(h => {
    let pret = h.fait ? h.reste > 0 : h.sac > 0 // on peut donner à plusieurs, en plusieurs fois
    p.pave(X, y + 1.5, 24, 24, 4, A.CASE)
    p.objet(A.objet(h.fait ? h.icone : h.objet), X + 2, y + 3.5, 20)
    p.ecrire(1, 9.7, p.court(1, 9.7, h.nom ? h.nom + ', ' + String(h.metier).toLowerCase() : h.metier, w - 108), X + 32, y + 11, A.ENCRE)
    p.ecrire(0, 9.3, p.court(0, 9.3, h.fait && pret && !h.enVille ? 'En ville seulement' : h.fait ? (h.effet || h.service) + (h.reste ? '' : ', dans ' + h.minutes + ' min') : avCombien(h.objet, h.n - h.livre) + (h.terre ? ' · ' + h.terre : '') + (pret && !h.enVille ? ' · en ville' : ''), w - 108), X + 32, y + 22, A.ENCRE_DOUCE)
    a.bouton('av_v_h_' + h.cle, X + w - 70, y + 3, 70, 20, h.fait ? 'Prendre' : 'Donner', A.STYLE_PAPIER, null, pret && h.enVille, () => { avMot = ''; if (h.fait) hcPrendre(h.cle); else hcDonner(h.cle) })
    y += 27
  })
  return y
}
/** L'état en chiffres ; pendant une attaque, seulement ce qui sert à se défendre. */
function avEtatVille(p, v, x, y, l, doux, encre, alerte, attaque, place) {
  let c = v.ville, lignes = []
  if (v.danger.phase) lignes.push(['Attaque', v.danger.phase == 1 ? 'Ils arrivent' : v.danger.reste + ' ennemis', true, 'iron_sword'])
  if (c && !attaque) lignes.push(['Habitants', String(c.gens.n), false, 'player_head'], ['Places', String(c.gens.lits), c.gens.lits < c.gens.n, 'red_bed'])
  if (c) lignes.push(['Gardes', String(c.gens.gardes), !c.gens.gardes, 'shield'])
  if (c && !attaque) lignes.push(['Sans métier', String(c.gens.sansTravail), false, 'wooden_hoe'])
  lignes.push(['Attaques repoussées', String(v.danger.tenues), false, 'crossbow'])
  if (!attaque && !v.chantier) lignes.push(['Points de la ville', avNombre(v.solde), false, 'bell'])
  if (!attaque) lignes.push(['Bourse commune', avNombre(v.tresor.bourse) + ' méreaux', false, 'creux:mereau'], ['Insignes en réserve', String(v.tresor.insignes), false, 'danger_pottery_sherd'])
  let A = $AvAppli, icones = A.ILLUSTRE, d = icones ? 17 : 0, pas = place ? Math.min(17, place / (lignes.length - 1)) : 17
  lignes.forEach(r => {
    if (icones && pas >= 13) p.objet(A.objet(r[3].indexOf(':') >= 0 ? r[3] : 'minecraft:' + r[3]), x, y - 9.3, 12)
    p.ecrire(0, 9.7, r[0], x + d, y, doux); p.droite(1, 9.7, r[1], x + l, y, r[2] ? alerte : encre); y += pas
  })
}
/** Hauteur prise avant la première rangée de chantiers, depuis le haut du cadre qui défile. */
function avAvantChantiers(besoins, gens) { return 14 + (besoins ? 8 + besoins * 21 : 26) + (gens ? 11 + gens * 27 : 0) + 32 }
/** La liste s'arrête au bas d'une rangée, jamais au milieu : la hauteur à montrer dans « place ». 3 : le cadre déborde d'autant. */
function avCoupe(place, besoins, gens, chantiers) {
  let avant = avAvantChantiers(besoins, gens), haut = avant - 32, r = 0
  if (avant + Math.max(1, chantiers) * 29 <= place) return place
  let fin = y => { if (y - 3 <= place + 0.01) r = Math.max(r, y - 3) }
  for (let i = 1; i <= besoins; i++) fin(22 + 21 * i)
  for (let i = 0; i < gens; i++) fin(haut - 27 * i)
  fin(avant - 2) // le titre des chantiers seul : on sait qu'il y a une suite
  if (!chantiers) fin(avant + 27)
  for (let i = 1; i <= chantiers; i++) fin(avant + 29 * i)
  return r || place
}
function avHabitantsVus() { return typeof hcVue == 'function' ? hcVue() : [] }
/** Besoins, habitants et chantiers sur papier, avec son propre défilement. Partagé par les deux allures. */
function avColonneVille(a, p, v, c, hotel, x, haut, g, hh) {
  let A = $AvAppli, T = $AvT, X = x + 14, w = g - 28, y = haut + 22
  a.papier(x, haut, g, hh)
  {
    let gens = avHabitantsVus(), besoins = c.regler.slice(0, 5)
    let L = 29, debut = haut + 8, place = avCoupe(hh - 18, besoins.length, gens.length, c.chantiers.length)
    // Encombrement avant les chantiers, à partir de la première ligne de contenu.
    let avant = avAvantChantiers(besoins.length, gens.length)
    let ensemble = place + 3.01 - avant < Math.min(2, Math.max(1, c.chantiers.length)) * L
    if (ensemble) y -= a.defiler('av_v_', X, debut, w, place, avant + Math.max(1, c.chantiers.length) * L)
    p.ecrire(3, 13, 'À régler', X, y, A.ENCRE)
    if (besoins.length) y = avRegler(a, p, besoins, X, y + 8, w)
    else { p.ecrire(0, 9.7, 'Rien ne bloque.', X, y + 19, A.ENCRE_DOUCE); y += 26 }
    if (gens.length) { p.aplat(X, y + 5, w, 0.7, A.FILET); y = avHabitants(a, p, gens, X, y + 11, w) }
    p.aplat(X, y + 5, w, 0.7, A.FILET)
    y += 24
    p.ecrire(3, 13, v.chantier ? 'Bâtiments en cours' : 'Chantiers', X, y, A.ENCRE)
    if (hotel && typeof hotel.chantiers == 'function') a.bouton('av_v_file', X + w - 105, y - 14, 105, 19, 'Voir les chantiers', A.STYLE_PAPIER, null, true, () => hotel.chantiers())
    y += 8
    if (!c.chantiers.length) p.lignes(0, 9.7, c.conseil || (v.chantier ? 'Aucun bâtiment en cours.' : 'Aucun chantier.'), w, 2).forEach(s => { p.ecrire(0, 9.7, s, X, y + 11, A.ENCRE_DOUCE); y += 12 })
    else {
      if (!ensemble) y -= a.defiler('av_v_ch', X, y, w, place - avant, c.chantiers.length * L)
      c.chantiers.forEach((q, i) => {
        let suivi = avCarnet && q.ordre !== undefined && avCarnet.portSec()
        let va = hotel ? () => hotel.ecran(q.ou[0], q.ou[1], q.ou[2]) : null, vise = a.zone('av_v_ch' + i, X - 4, y, w + 8 - (suivi ? 53 : 0), L - 2, va)
        if (vise && va) p.pave(X - 4, y, w + 8, L - 2, 4, A.CLAIR)
        p.ecrire(1, 9.7, p.court(1, 9.7, q.nom, suivi ? w - 235 : w * 0.45), X, y + 11, A.ENCRE)
        p.ecrire(0, 9.3, 'Niveau ' + q.niveau, X, y + 22, A.ENCRE_DOUCE)
        let ox = X + w
        if (suivi) {
          a.bouton('av_v_ch_suivi_' + i, ox - 46, y + 3, 46, 21, 'Suivi', A.STYLE_PAPIER, null, true, () => avCarnet.ouvrirOrdre(q.ville, q.ordre, q.ou[0], q.ou[1], q.ou[2]))
          ox -= 53
        }
        if (!q.pris) p.droite(0, 9.7, 'Attend un bâtisseur', ox, y + 16.5, A.BRUN_FONCE)
        else if (q.actif === false) p.droite(0, 9.7, 'En attente de son tour', ox, y + 16.5, A.ENCRE_DOUCE)
        else if (!q.manque.length) p.droite(0, 9.7, 'En construction', ox, y + 16.5, AV_VERT)
        else {
          if (q.reste) { p.droite(0, 9.3, '+ ' + q.reste, ox, y + 16.5, A.ENCRE_DOUCE); ox -= 22 }
          q.manque.slice(0, 4).forEach((m, j) => { T.vignette(a, p, 'av_m' + i + '_' + j, ox - 24, y + 1.5, 24, A.objet(m.id), m.n, null); ox -= 27 })
          p.droite(0, 9.3, 'Manque', ox - 3, y + 16.5, A.BRUN_FONCE)
        }
        y += L
      })
    }
    if (ensemble || c.chantiers.length) a.finDefiler()
  }
}

/**
 * D-341, allure de la 26 : le dessin de la ville prend la place que la liste laisse libre.
 * Beaucoup à régler : la liste passe d'abord et le dessin se réduit à un bandeau. Rend la hauteur prise.
 */
function avDessinVille(a, p, c, x, l) {
  let A = $AvAppli, dessin = A.ILLUSTRE ? A.dessinObjectif('ville', 'ville') : null
  if (!dessin) return 0
  let nb = Math.min(5, c.regler.length), ng = avHabitantsVus().length, nc = c.chantiers.length
  let liste = 18 + avAvantChantiers(nb, ng) + Math.max(1, nc) * 29
  let H = Math.round(Math.max(56, Math.min(l / 2, a.h - A.GOUTTIERE - liste)))
  // Ce que la liste ne peut pas montrer en entier revient au dessin
  let place = a.h - A.GOUTTIERE - H - 18
  H += place - avCoupe(place, nb, ng, nc)
  // Image 3:1 : on coupe les côtés d'un cadre haut, le haut et le bas d'un bandeau ; jamais étirée.
  let u = Math.min(1, l / (3 * H)), t = Math.min(1, 3 * H / l)
  p.portrait(dessin, x, a.y, l, H, 5, (1 - u) / 2, (1 - t) / 2, (1 + u) / 2, (1 + t) / 2)
  return H + A.GOUTTIERE
}

const avPageVille = (a, p) => {
  let v = avDebut(a, p, 'gestion_ville'), A = $AvAppli
  if (!v) return
  let d = 196, g = a.l - d - 9, x = a.x, c = v.ville, hotel = avHotel()
  if (!c) { a.papier(x, a.y, g, a.h); p.centrer(2, 13, 'Pas encore de ville', x + g / 2, a.y + a.h / 2, A.ENCRE_DOUCE) }
  else { let pris = avDessinVille(a, p, c, x, g); avColonneVille(a, p, v, c, hotel, x, a.y + pris, g, a.h - pris) }
  // L'état, en chiffres
  let sx = x + g + 9, S = sx + 12, sw = d - 24, sy = a.y + 22
  a.bois(sx, a.y, d, a.h, false)
  p.ecrire(2, 11, p.court(2, 11, c ? c.nom : 'Port-Sec', sw), S, sy, A.CRAIE)
  sy += 18
  let by = a.y + a.h - 36
  if (hotel) { a.bouton('av_hotel', S, by, sw, 24, 'Ouvrir l’hôtel de ville', A.STYLE_LAITON, null, true, () => hotel.hotel()); by -= 27 }
  // Le volet Grands travaux est caché : l'ouvrage par étapes s'ouvre d'ici
  if (v.chantier) v.ouvrages.slice(0, 2).forEach(o => { a.bouton('ch_ouv_' + o.cle, S, by, sw, 22, o.nom, A.STYLE_SOMBRE, null, true, () => { avTravail = o.cle; chAller(a, 'ouvrage') }); by -= 25 })
  // En haut des boutons : la réponse du serveur s'écrit juste au-dessus, sans rien pousser
  let mots = 0
  if (v.tresor.insignes) {
    a.bouton('av_ins', S, by, sw, 22, 'Prendre les insignes', A.STYLE_SOMBRE, null, true, () => avAgir('insignes'))
    if (avMotIci(v)) {
      let l = []; p.lignes(1, 9.7, avMot, sw, 2).forEach(s => { l.push(s) })
      l.forEach((s, i) => p.ecrire(1, 9.7, s, S, by - 7 - 12 * (l.length - 1 - i), A.OR))
      mots = 12 * l.length + 1
    }
    by -= 25
  }
  // Attaque, ouvrages ou réponse : les lignes se serrent au-dessus des boutons
  avEtatVille(p, v, S, sy, sw, A.DOUX, A.CRAIE, 0xffff9a86 | 0, false, by + 19 - mots - sy)
}

if ($AvAppli) {
  $AvAppli.volet('ville', 'ville', 'Objectifs')
  $AvAppli.volet('ville', 'arbre_ville', 'Arbre')
  $AvAppli.volet('ville', 'gestion_ville', 'La ville')
  $AvAppli.page('ville', avPageObjectifs)
  $AvAppli.page('travaux', (a, p) => avVue && avVue.mairie ? maPage(a, p, avVue) : avPageTravaux(a, p))
  $AvAppli.page('arbre_ville', (a, p) => avVue && avVue.mairie ? avPageTravaux(a, p) : avPageArbre(a, p))
  $AvAppli.page('gestion_ville', avPageVille)
}
