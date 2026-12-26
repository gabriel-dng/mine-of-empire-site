// Port-Sec dans l'application (creux_ecrans), en quatre volets : Objectifs, Grands travaux, Arbre, La ville (D-230).
// Tout vient du serveur (creux_197_projets.js, creux_238_port_sec.js) ; les gestes repassent par /projets, qu'il vérifie.
// Aucun droit n'est calculé ici : un bouton faux ne donnerait rien.
const $AvAppli = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
const $AvT = $AvAppli ? Java.loadClass('fr.creux.ecrans.Atelier') : null
let avCarnet = null
try { if (Platform.isLoaded('creux_colonie')) avCarnet = Java.tryLoadClass('fr.creux.colonie.client.Carnet') } catch (e) {}
const AV_VERT = 0xff5d9148 | 0, AV_PALE = 0xffa08a6c | 0
// L'arbre : trois troncs, et l'ordre sous chacun. Un projet que ces listes ne connaissent pas se range à la suite.
const AV_TRONCS = [
  { cle: 'la_ville', nom: 'Améliorations', icone: 'minecraft:bell', x: 0, ordre: ['guet', 'ratelier', 'lanterne', 'lavage', 'carrier', 'billot', 'epouvantail', 'relais'], dit: 'Ce que la ville sait faire pour vous.' },
  { cle: 'pour_chacun', nom: 'Pour chacun', icone: 'minecraft:iron_chestplate', x: 148, ordre: ['lame', 'pic', 'arc', 'trouvailles', 'vivres'], dit: 'Une part pour chacun de vous. Un lot complet rapporte aussi des points.' },
  { cle: 'en_commun', nom: 'En commun', icone: 'minecraft:barrel', x: 265, ordre: ['gardes', 'grenier', 'atelier'], dit: 'Des objets à partager, une fois pour la ville, et des points.' }
]
function avTronc(n) { return AV_TRONCS[!(n.lot > 0) && !n.objet ? 0 : n.commun ? 2 : 1] }
let avVue = null, avVueA = 0, avDemandeA = 0, avMot = '', avMotA = 0
let avArbre = null, avArbreVu = '', avArbreCadre = 0, avTravail = '', avDon = '', avHotelA = 0, avHotelLa = null

// ---- Recevoir, demander ----
/** Une photographie du serveur. ouvrir : le joueur l'a demandé en jeu (panneau, commande). */
function avRecevoir(json, ouvrir) {
  let v = JSON.parse(json)
  if (!v.noeuds.length) return
  avVue = v; avVueA = Date.now()
  if (v.info) { avMot = String(v.info); avMotA = avVueA }
  // Sur l'accueil et en point rouge : seulement ce qui se règle d'un geste, tout de suite
  let b = (v.buts || [])[0], attend = !!b && !!b.geste && b.geste.indexOf('repere') != 0
  $AvAppli.attente('ville_pas', 'ville', attend ? $AvAppli.objet(b.icone) : null, attend ? b.titre : '', 'Port-Sec', null)
  $AvAppli.alerter('ville', attend)
  // La réponse à notre propre demande ne ramène personne de force sur l'onglet.
  if (!ouvrir || Date.now() - avDemandeA <= 4000) return
  if (v.page == 'travaux') { avTravail = 'million'; $AvAppli.ouvrir('travaux') } else $AvAppli.ouvrir('ville')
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
  if (Date.now() - avAgiA < 900) return
  avAgiA = Date.now()
  avEnvoyer(commande)
  // À faire en jeu, tout de suite : poser l'objet, suivre le repère
  if (commande.indexOf('poser ') == 0 || commande.indexOf('repere ') == 0) Java.loadClass('fr.creux.ecrans.Navigation').quitter()
}
/** Rien ne s'affiche à l'écran si la ligne de projet est éteinte dans Affichage : suivre l'allume. */
function avSuivre(v, n) {
  let deja = v.suivi == n.cle
  v.suivi = deja ? '' : n.cle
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
/** La vue, ou rien tant que le serveur n'a pas répondu. À droite des volets : ce qu'il vient de dire, sinon le prochain pas. */
function avDebut(a, p, ici) {
  let A = $AvAppli, v = avVue
  avActualiser()
  // Place libre à droite des volets. L'appel reste consultable après sa première annonce.
  if (ici == 'ville' && avCarnet && (!avMot || Date.now() - avMotA >= 5000)) {
    try { avCarnet.bouton(a, a.x + a.l - 159, a.y - 25, 159) }
    catch (e) { avCarnet = null; console.error('[Appels de chantier] ' + e) }
  }
  // Le serveur ne répond pas en créatif ni en spectateur (projetJoueur, creux_197_projets.js) : on le dit.
  if (!v || !v.buts) { p.centrer(2, 14, Client.player && (Client.player.isCreative() || Client.player.isSpectator()) ? 'En survie seulement' : 'Un instant', a.x + a.l / 2, a.y + a.h / 2, A.DOUX); return null }
  let cy = a.y - 15, droite = a.x + a.l, b = v.buts[0]
  if (avMot && Date.now() - avMotA < 5000) p.droite(1, 9.7, p.court(1, 9.7, avMot, 300), droite, cy + 3.4, A.OR)
  else if (b && ici != 'ville') {
    let t = p.court(1, 9.7, b.titre, 250), l = p.largeur(1, 9.7, t) + 34
    a.bouton('av_pas', droite - l, cy - 10, l, 20, t, A.STYLE_SOMBRE, A.objet(b.icone), true, () => a.aller('ville'))
  }
  return v
}
function avAller(a, v, b) {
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

// ---- Objectifs : le prochain pas en grand, la suite à droite ----
const avPageObjectifs = (a, p) => {
  let v = avDebut(a, p, 'ville'), A = $AvAppli
  if (!v) return
  let g = Math.round(a.l * 0.58), b = v.buts[0], x = a.x, X = x + 14, w = g - 28
  if (!b) { $AvT.detail(a, p, x, a.y, g, a.h, A.objet('minecraft:bell'), 'La ville est tranquille', 'Tout ce qui était prévu est fait.'); return }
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
  // La suite
  let sx = x + g + 9, sl = a.l - g - 9
  a.bois(sx, a.y, sl, a.h, false)
  p.ecrire(2, 11, 'Ensuite', sx + 12, a.y + 19, A.CRAIE)
  p.droite(1, 9.7, avNombre(v.solde) + ' points communs', sx + sl - 12, a.y + 18.5, A.OR)
  v.buts.slice(1).forEach((q, i) => {
    let ry = a.y + 29 + 36 * i, vise = a.zone('av_s_' + q.cle, sx + 5, ry, sl - 10, 34, () => avAller(a, v, q))
    if (ry + 36 > a.y + a.h - 30) return
    if (vise) p.pave(sx + 5, ry, sl - 10, 34, 4, A.BOIS_VISE)
    p.objet(A.objet(q.icone), sx + 12, ry + 8, 18)
    p.ecrire(1, 9.7, p.court(1, 9.7, q.titre, sl - 52), sx + 38, ry + 14.5, A.CRAIE)
    let m = avNoeudDe(v, q.cle), lt = p.largeur(1, 9.7, q.titre) + 7
    if (m && m.effet && q.sous != m.gain && lt + p.largeur(0, 9, m.effet) < sl - 50) p.ecrire(0, 9, m.effet, sx + 38 + lt, ry + 14.5, A.OR)
    p.ecrire(0, 9.3, p.court(0, 9.3, q.sous, sl - 52), sx + 38, ry + 26, A.DOUX)
  })
  p.aplat(sx + 12, a.y + a.h - 29, sl - 24, 0.7, A.CREUX)
  p.ecrire(0, 9, p.court(0, 9, AV_DONNER, sl - 24), sx + 12, a.y + a.h - 17, A.DOUX)
  p.ecrire(0, 9, p.court(0, 9, AV_ACHETER, sl - 24), sx + 12, a.y + a.h - 6, A.DOUX)
  if (v.buts.length < 2) p.ecrire(0, 9.7, 'Rien d’autre pour l’instant', sx + 12, a.y + 42, A.DOUX)
}

// ---- Grands travaux : la liste, puis un ouvrage en entier ----
function avListe(v) {
  let l = [], suivant = v.travaux.paliers[v.travaux.fait]
  l.push({ cle: 'million', nom: 'Le million', icone: 'minecraft:barrel', sous: suivant ? 'Encore ' + avNombre(Math.max(0, suivant[0] - v.travaux.total)) + ' points' : 'Atteint', part: suivant ? v.travaux.total / suivant[0] : 1 })
  v.ouvrages.forEach(o => { l.push({ cle: o.cle, nom: o.nom, icone: o.icone, sous: o.fini ? 'Bâtie' : o.attente ? 'En attente d’une place' : 'Étape ' + (o.etape + 1) + ' sur ' + o.etapes, part: o.fini ? 1 : o.total / o.seuils[o.etape] }) })
  // Acheté, pas encore posé ni pris : il reste ici, sinon le don au million prendrait sa place sous le pointeur
  v.noeuds.filter(n => n.obtenu ? !avFini(n) : !avFerme(n) && n.cout.length).sort((s, t) => (t.obtenu ? 2 : avPart(t)) - (s.obtenu ? 2 : avPart(s))).forEach(n => {
    l.push({ cle: n.cle, nom: n.nom, icone: n.icone, sous: n.effet, livre: avLivre(n), part: avPart(n), porte: avPorte(n), noeud: n })
  })
  return l
}
const avPageTravaux = (a, p) => {
  let v = avDebut(a, p, 'travaux'), A = $AvAppli
  if (!v) return
  let l = avListe(v), g = 200, x = a.x, H = 31, ici = l.filter(q => q.cle == avTravail)[0] || l.filter(q => q.cle == v.suivi)[0] || l[0], d = a.l - g - 9, dx = x + g + 9
  avTravail = ici.cle
  a.bois(x, a.y, g, a.h, false)
  let ly = a.y + 6 - a.defiler('av_liste', x + 5, a.y + 6, g - 10, a.h - 12, l.length * H)
  l.forEach(q => {
    let la = q == ici, vise = a.zone('av_liste_' + q.cle, x + 5, ly, g - 10, H - 2, () => { avTravail = q.cle })
    if (la || vise) p.pave(x + 5, ly, g - 10, H - 2, 4, la ? A.PAPIER : A.BOIS_VISE)
    p.objet(A.objet(q.icone), x + 10, ly + 6, 17)
    if (q.porte) p.pave(x + 24, ly + 4, 5, 5, 2.5, A.LAITON) // on a de quoi donner sur soi
    p.ecrire(1, 9.7, p.court(1, 9.7, q.nom, g - 48), x + 34, ly + 11, la ? A.ENCRE : A.CRAIE)
    if (q.noeud) p.droite(0, 9, q.noeud.obtenu ? (q.noeud.objet || q.noeud.lot > 0 ? 'À prendre' : 'À poser') : q.livre ? 'À acheter' : 'Manque ' + avNombre(avReste(q.noeud)), x + g - 14, ly + 11, la ? A.ENCRE_DOUCE : A.DOUX)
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
  let y = $AvT.detail(a, p, x, a.y, l, a.h, A.objet(n.icone), n.nom, n.obtenu ? (n.lot > 0 || n.objet ? 'C’est prêt. Votre part vous attend.' : 'C’est acheté. Il reste à le poser en ville.') : n.lot > 0 ? n.apport + ' Lot complet : +' + avNombre(n.lot) + ' points pour les améliorations de la ville.' : 'Puis ' + avNombre(n.prix) + ' points pour l’acheter, la ville en a ' + avNombre(v.solde) + '. ' + AV_DONNER) + 4
  y = avMatieres(a, p, n, X, y, w) + 8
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
function avTravailOuvrage(a, p, v, o, x, l) {
  let A = $AvAppli, X = x + 14, w = l - 28, y = $AvT.detail(a, p, x, a.y, l, a.h, A.objet(o.icone), o.nom, o.gain) + 4
  y = avOuvrage(a, p, o, X, y, w) + 8
  avGens(a, p, o.gens, X, y, w, 'Objets donnés')
  let un = o.fini || !o.donner && o.total >= o.seuils[o.etape] ? null : !v.depot ? ['Me guider au tableau', v.tableau ? () => avAgir('repere tableau') : null] : o.donner ? ['Donner ' + avNombre(o.donner[1]) + ' · ' + avNom(o.donner[0]), () => avAgir('donner ' + o.donner[0])] : ['Rien à donner sur vous', null]
  avBoutons(a, 'av_ouv', x, a.y, l, a.h, un, o.ou ? ['Voir le chantier', () => avAgir('repere ' + o.cle)] : null)
}
function avTravailMillion(a, p, v, x, l) {
  let A = $AvAppli, T = $AvT, t = v.travaux, X = x + 14, w = l - 28
  let y = T.detail(a, p, x, a.y, l, a.h, A.objet('minecraft:barrel'), 'Le million de Port-Sec', avNombre(t.total) + ' points donnés, acheter n’en retire pas' + (t.denree && t.prime > 0 ? '. Compte triple aujourd’hui : ' + t.denree.toLowerCase() + ', encore ' + avNombre(t.prime) : '')) + 2
  y = avPaliers(a, p, v, X, y, w, 2) + 10
  avGens(a, p, t.gens, X, y, w, 'Points donnés')
  y += 7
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
      let e = avEtat(v, n), o = avArbre.noeud(n.cle, t.x + (n.apres.length ? 44 : 24), 31 * (i + 1), A.objet(n.icone), n.nom + (n.effet ? ' : ' + n.effet.charAt(0).toLowerCase() + n.effet.substring(1) : ''), e)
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
  let y = $AvT.detail(a, p, x, a.y, l, a.h, A.objet(t.icone), t.nom, t.dit) + 8
  ;[['Faits', tous.filter(avFini).length], ['À faire', tous.filter(n => !avFini(n) && !avFerme(n)).length], ['Fermés', tous.filter(avFerme).length], ['Points de la ville', avNombre(v.solde)]].forEach(r => {
    p.ecrire(0, 9.7, r[0], X, y, A.ENCRE_DOUCE); p.droite(1, 9.7, String(r[1]), X + w, y, A.ENCRE); y += 16
  })
}
function avFiche(a, p, v, n, x, l) {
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
  if (!n.obtenu && (n.lot > 0 || !avLivre(n))) geste = ['Voir la livraison', () => { avTravail = n.cle; a.aller('travaux') }]
  // La commande à part : au clic, « geste » serait déjà le bouton, pas ce texte.
  else { let commande = geste[1]; geste = geste[0] ? [geste[0], commande ? () => avAgir(commande) : null] : null }
  avBoutons(a, 'av_f', x, a.y, l, a.h, geste, e != $AvT.FAIT ? [v.suivi == n.cle ? 'Ne plus suivre' : 'Suivre à l’écran', () => avSuivre(v, n)] : null)
}

// ---- La ville : ce qui bloque, les chantiers, l'état. Le reste est à l'hôtel de ville (creux_colonie). ----
function avRegler(a, p, l, X, y, w) {
  let A = $AvAppli, c = avHotel()
  l.forEach((r, i) => {
    let va = c && r.ou ? () => c.ecran(r.ou[0], r.ou[1], r.ou[2]) : null, vise = a.zone('av_r' + i, X - 4, y - 1, w + 8, 21, va)
    if (vise && va) p.pave(X - 4, y - 1, w + 8, 21, 4, A.CLAIR)
    p.pave(X, y + 6.5, 6, 6, r.grave ? 3 : 1, r.grave ? A.ALERTE : A.LAITON)
    p.ecrire(r.grave ? 1 : 0, 9.7, p.court(r.grave ? 1 : 0, 9.7, r.t + (r.id && r.n > 0 ? ' : ' + avCombien(r.id, r.n) : ''), w - 40), X + 13, y + 13, A.ENCRE)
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
    p.objet(A.objet(h.fait ? h.icone : h.objet), X, y + 4, 17)
    p.ecrire(1, 9.7, p.court(1, 9.7, h.nom ? h.nom + ', ' + String(h.metier).toLowerCase() : h.metier, w - 100), X + 24, y + 11, A.ENCRE)
    p.ecrire(0, 9.3, p.court(0, 9.3, h.fait ? (h.effet || h.service) + (h.reste ? '' : ', dans ' + h.minutes + ' min') : avCombien(h.objet, h.n - h.livre) + ' · ' + h.terre, w - 100), X + 24, y + 22, A.ENCRE_DOUCE)
    a.bouton('av_h_' + h.cle, X + w - 70, y + 3, 70, 20, h.fait ? 'Prendre' : 'Donner', A.STYLE_PAPIER, null, pret && h.enVille, () => { if (h.fait) hcPrendre(h.cle); else hcDonner(h.cle) })
    y += 27
  })
  return y
}
/** L'état en chiffres ; pendant une attaque, seulement ce qui sert à se défendre. */
function avEtatVille(p, v, x, y, l, doux, encre, alerte, attaque) {
  let c = v.ville, lignes = []
  if (v.danger.phase) lignes.push(['Attaque', v.danger.phase == 1 ? 'Ils arrivent' : v.danger.reste + ' ennemis', true])
  if (c && !attaque) lignes.push(['Habitants', String(c.gens.n)], ['Places', String(c.gens.lits), c.gens.lits < c.gens.n])
  if (c) lignes.push(['Gardes', String(c.gens.gardes), !c.gens.gardes])
  if (c && !attaque) lignes.push(['Sans métier', String(c.gens.sansTravail)])
  lignes.push(['Attaques repoussées', String(v.danger.tenues)])
  if (!attaque) lignes.push(['Points de la ville', avNombre(v.solde)], ['Bourse commune', avNombre(v.tresor.bourse) + ' méreaux'], ['Insignes en réserve', String(v.tresor.insignes)])
  lignes.forEach(r => { p.ecrire(0, 9.7, r[0], x, y, doux); p.droite(1, 9.7, r[1], x + l, y, r[2] ? alerte : encre); y += 17 })
}
const avPageVille = (a, p) => {
  let v = avDebut(a, p, 'gestion_ville'), A = $AvAppli, T = $AvT
  if (!v) return
  let d = 196, g = a.l - d - 9, x = a.x, X = x + 14, w = g - 28, c = v.ville, hotel = avHotel(), y = a.y + 22
  a.papier(x, a.y, g, a.h)
  if (!c) p.centrer(2, 13, 'Pas encore de ville', x + g / 2, a.y + a.h / 2, A.ENCRE_DOUCE)
  else {
    p.ecrire(3, 13, 'À régler', X, y, A.ENCRE)
    if (c.regler.length) y = avRegler(a, p, c.regler.slice(0, 5), X, y + 8, w)
    else { p.ecrire(0, 9.7, 'Rien ne bloque.', X, y + 19, A.ENCRE_DOUCE); y += 26 }
    let gens = typeof hcVue == 'function' ? hcVue() : [] // creux_250_habitants.js : vide, la section n'existe pas
    if (gens.length) { p.aplat(X, y + 5, w, 0.7, A.FILET); y = avHabitants(a, p, gens, X, y + 11, w) }
    p.aplat(X, y + 5, w, 0.7, A.FILET)
    y += 24
    p.ecrire(3, 13, 'Chantiers', X, y, A.ENCRE)
    y += 8
    let haut = a.y + a.h - 10 - y, L = 29, top = y
    if (!c.chantiers.length) p.ecrire(0, 9.7, c.conseil || 'Aucun chantier.', X, y + 11, A.ENCRE_DOUCE)
    else {
      y -= a.defiler('av_ch', X, top, w, haut, c.chantiers.length * L)
      c.chantiers.forEach((q, i) => {
        let suivi = avCarnet && q.ordre !== undefined && avCarnet.portSec()
        let va = hotel ? () => hotel.ecran(q.ou[0], q.ou[1], q.ou[2]) : null, vise = a.zone('av_ch' + i, X - 4, y, w + 8 - (suivi ? 53 : 0), L - 2, va)
        if (vise && va) p.pave(X - 4, y, w + 8, L - 2, 4, A.CLAIR)
        p.ecrire(1, 9.7, p.court(1, 9.7, q.nom, suivi ? w - 235 : w * 0.45), X, y + 11, A.ENCRE)
        p.ecrire(0, 9.3, 'Niveau ' + q.niveau, X, y + 22, A.ENCRE_DOUCE)
        let ox = X + w
        if (suivi) {
          a.bouton('av_suivi_' + i, ox - 46, y + 3, 46, 21, 'Suivi', A.STYLE_PAPIER, null, true, () => avCarnet.ouvrirOrdre(q.ville, q.ordre, q.ou[0], q.ou[1], q.ou[2]))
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
      a.finDefiler()
    }
  }
  // L'état, en chiffres
  let sx = x + g + 9, S = sx + 12, sw = d - 24, sy = a.y + 20
  a.bois(sx, a.y, d, a.h, false)
  p.ecrire(2, 11, p.court(2, 11, c ? c.nom : 'Port-Sec', sw), S, sy, A.CRAIE)
  sy += 18
  avEtatVille(p, v, S, sy, sw, A.DOUX, A.CRAIE, 0xffff9a86 | 0, false)
  let by = a.y + a.h - 34
  if (hotel) { a.bouton('av_hotel', S, by, sw, 24, 'Ouvrir l’hôtel de ville', A.STYLE_LAITON, null, true, () => hotel.hotel()); by -= 27 }
  if (v.tresor.insignes) a.bouton('av_ins', S, by, sw, 22, 'Prendre les insignes', A.STYLE_SOMBRE, null, true, () => avAgir('insignes'))
}

if ($AvAppli) {
  $AvAppli.volet('ville', 'ville', 'Objectifs')
  $AvAppli.volet('ville', 'arbre_ville', 'Arbre')
  $AvAppli.volet('ville', 'gestion_ville', 'La ville')
  $AvAppli.page('ville', avPageObjectifs)
  $AvAppli.page('travaux', avPageTravaux)
  $AvAppli.page('arbre_ville', avPageArbre)
  $AvAppli.page('gestion_ville', avPageVille)
}
