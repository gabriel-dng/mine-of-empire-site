// Port-Sec dans l'application, quand le chantier est ouvert (D-351) : un seul chantier, un seul geste, plus de prix.
// Appelé par creux_237_arbre.js dès que la vue du serveur porte « chantier » (chtVue, creux_290_chantier.js). Fermé : rien d'ici ne sert.
// Mêmes mots et mêmes dessins que le tableau : noms, gains et unités viennent de data/creux/projets/chantier.json par le serveur.
// Le volet Chantier : le chantier, choisir, la prochaine fête, ce qui est à prendre, les anciens points. Échap ou « Retour » ramène à la première.
let chVue = '', chDemande = '', chPage = 0
let chOuvert = null, chGel = 0, chVu = '', chVuA = 0, chSur = '', chSurA = 0
const CH_FETE = 'Prochaine fête de la ville', CH_ROUGE = 0xffff9a86 | 0

function chMontrer(a, vue) { chVue = vue; chPage = 0; chSur = ''; chGel = Math.max(chGel, Date.now() + 400); a.voirSuite(!!vue) }
/** Un clic ne compte pas juste après un changement : ni le second d'un double clic, ni celui qui visait une carte qu'un ami vient de déplacer. */
function chSi(f) { return f && (() => { if (Date.now() >= chGel) f() }) }
/** Le chantier ouvre ou ferme pendant qu'on regarde : on repart de la première vue. */
function chBascule(a, v) {
  if (chOuvert !== null && chOuvert != !!v.chantier) { chMontrer(a, ''); chDemande = '' }
  chOuvert = !!v.chantier
}
function chSurveiller(v) {
  let c = v.chantier, t = Date.now(), vu = [c.choisi, c.affiches, c.echanges.map(e => e[0]), !!c.versable, chAttend(v).map(b => b.geste)].join('|')
  // Venu d'un ami : une seconde. De notre propre geste, déjà attendu : juste de quoi arrêter un double clic
  if (vu != chVu) { chSur = ''; if (chVu && t - chVuA < 1500) chGel = Math.max(chGel, t + (t - avAgiA < 3000 ? 400 : 1000)) }
  chVu = vu; chVuA = t
}
/** Une dépense commune et sans retour : le premier clic arme le bouton, le second dépense. */
function chArmer(cle, commande) {
  let t = Date.now()
  if (chSur != cle || t - chSurA > 5000) { chSur = cle; chSurA = t; chGel = t + 600 } else if (avAgir(commande)) chSur = ''
}
function chArme(cle) { return chSur == cle && Date.now() - chSurA <= 5000 }
/** Depuis un autre volet : la vue demandée s'ouvre au prochain dessin, une fois l'onglet changé. */
function chAller(a, vue) { chDemande = vue || 'chantier'; a.aller('ville') }
function chBut(a, v, b) {
  if (b.vue == 'arbre') { avChoixArbre = b.cle; if (avArbre) avArbre.choisir(b.cle); a.aller('arbre_ville') }
  else if (b.vue == 'ville' && b.cle != 'choisir') a.aller('gestion_ville')
  else {
    let ouvrage = v.ouvrages.some(o => o.cle == b.cle)
    if (ouvrage) avTravail = b.cle
    chAller(a, b.cle == 'million' ? 'fete' : ouvrage ? 'ouvrage' : '')
  }
}
/** Ce que le joueur doit prendre ou poser lui-même, sans limite de nombre ; ce qu'on vient de finir passe devant. */
function chAttend(v) {
  let f = v.chantier.fini, l = v.noeuds.filter(n => n.obtenu && (n.lot > 0 || n.objet ? !n.recu : !n.actif)).map(n => {
    let part = n.lot > 0 || n.objet
    return { cle: n.cle, geste: (part ? 'prendre ' : 'poser ') + n.cle, mot: !part ? 'Choisir l’endroit' : n.commun ? 'Prendre' : 'Prendre ma part' }
  })
  return l.filter(b => b.cle == f).concat(l.filter(b => b.cle != f))
}
function chAttaque(v) { let b = v.danger.phase ? v.buts.filter(q => q.cle == 'attaque')[0] : null; return b ? b.titre : '' }
function chPlace(n) { return n.place ? 'À poser ' + n.place : 'Prêt à poser' }
function chCompte(n, c) { return avNombre(n) + ' ' + c.mots[n > 1 ? 1 : 0] }
/** Ce qu'il faut encore apporter. */
function chReste(c) { return Math.max(0, c.but - c.n) }
/** Assez à l'entrepôt : dire quoi en faire. Sinon, où trouver la matière. */
function chOu(c) { let r = chReste(c), sac = Math.max(0, c.sac || 0); return r > sac && c.stock > 0 && sac + c.stock >= r ? 'À prendre là-bas, puis à déposer au tableau' : c.source || null }
function chDonneurs(gens) { return gens.length ? (gens.length == 1 ? 'Apports : ' : '') + gens.map(g => g.n + ' ' + avNombre(g.q)).join(' · ') : 'Aucun apport' }
/** Déposer, ou se faire guider : [mots, commande]. */
function chDeposer(v, n) {
  if (!v.depot) return ['Me guider au tableau', v.tableau ? 'repere tableau' : '']
  let l = n.cout.filter(c => chReste(c) && c.sac > 0)
  return !l.length ? ['Rien à déposer sur vous', ''] : ['Déposer ' + (l.length > 1 ? 'ce que j’ai' : chCompte(Math.min(l[0].sac, chReste(l[0])), l[0])), 'livrer ' + n.cle]
}

// ---- Pièces ----
/** Même dessin que sur le tableau, centré, réduit s'il sort de sa place. */
function chDessin(p, v, cle, x, y, taille) {
  let n = avNoeudDe(v, cle), l = v.chantier.dessins[cle] || [[n ? n.icone : 'minecraft:bell', 0, 0, 1]], grand = 1.15
  l.forEach(d => { grand = Math.max(grand, 2 * Math.abs(d[1]) + d[3], 2 * Math.abs(d[2]) + d[3]) })
  taille *= 1.15 / grand
  l.forEach(d => {
    let t = taille * d[3]
    p.objet($AvAppli.objet(d[0]), x + d[1] * taille - t / 2, y + d[2] * taille - t / 2, t)
  })
}
/** Bouton sombre : un filet montre son bord. Le menu le trace lui-même depuis creux_ecrans 0.17.6 ; ici, seulement pour l'allure de la 25. */
const CH_FILET = 0xffa98a5f | 0
function chBouton(a, p, id, x, y, l, h, mot, style, geste) {
  a.bouton(id, x, y, l, h, mot, style, null, !!geste, chSi(geste) || (() => {}))
  if (!$AvAppli.ILLUSTRE && geste && style == $AvAppli.STYLE_SOMBRE) p.contour(x, y, l, h, 4, 1, CH_FILET)
}
/** Boutons de même largeur sur la ligne du bas : [clé, mots, style, geste]. Un geste nul grise le bouton. Seul, il tient au milieu. */
function chBas(a, p, l) {
  let A = $AvAppli, g = A.GOUTTIERE, seul = l.length == 1, w = seul ? (a.l - 2 * g) / 3 : (a.l - g * (l.length - 1)) / l.length
  l.forEach((b, i) => chBouton(a, p, 'ch_' + b[0], a.x + (seul ? 1 : i) * (w + g), a.y + a.h - A.PRINCIPAL, w, A.PRINCIPAL, b[1], b[2], b[3]))
}
/** Petits boutons rangés à droite, sur une ligne. Rend le bord gauche. */
function chCoin(a, p, l, x, y) {
  let A = $AvAppli, gauche = x
  l.forEach(b => {
    let k = p.largeur(1, A.CORPS, b[1]) + 18
    gauche = x - k
    chBouton(a, p, 'ch_' + b[0], gauche, y, k, 20, b[1], A.STYLE_SOMBRE, b[2])
    x = gauche - A.INTERVALLE
  })
  return gauche
}
function chLiens(a, v, arbre) {
  let l = []
  if (arbre) l.push(['arbre', 'Tout l’arbre ›', () => a.aller('arbre_ville')])
  let n = chAttend(v).length + (v.chantier.reserve ? 1 : 0)
  if (n) l.push(['prendre', 'À prendre · ' + n + ' ›', () => chMontrer(a, 'prendre')])
  return l
}
/** Ce qu'une fête donne, en mots. Le fer et les diamants se partagent entre les présents, les méreaux vont à la ville. */
function chFeteGain(q) { return q[2] ? q[2] + ' lingots de fer' + (q[3] ? ' et ' + q[3] + (q[3] > 1 ? ' diamants' : ' diamant') : '') + ' à partager' : q[1] + ' méreaux pour la ville' }
/** En bas du volet : la prochaine fête, toujours au même endroit. Un clic ouvre sa page. */
function chLigneFete(a, p, v) {
  let A = $AvAppli, t = v.travaux, q = t.paliers[t.fait], y = a.y + a.h - 18, b = y + 12.5
  let vise = a.zone('ch_fete', a.x, y, a.l, 18, chSi(() => chMontrer(a, 'fete'))), k = vise ? A.CRAIE : A.OR
  let nom = q ? CH_FETE + ' : ' + chFeteGain(q) : CH_FETE, g = p.largeur(1, A.CORPS, nom) + 14, mot = q ? 'Chaque apport compte : ' + avNombre(t.total) + ' sur ' + avNombre(q[0]) + ' ›' : 'Toutes les fêtes ont eu lieu ›'
  p.ecrire(1, A.CORPS, nom, a.x, b, vise ? A.CRAIE : A.DOUX)
  p.droite(1, A.CORPS, mot, a.x + a.l, b, k)
  if (q) p.jauge(a.x + g, y + 7.5, a.l - g - p.largeur(1, A.CORPS, mot) - 14, 4, t.total / q[0], A.LIGNE, A.LAITON)
}
function chTitre(a, p, titre, sous, couleur, liens) {
  let A = $AvAppli
  p.ecrire(3, 18, titre, a.x, a.y + 15, A.CRAIE)
  p.ecrire(1, A.CORPS, p.court(1, A.CORPS, sous, a.l), a.x, a.y + 32, couleur)
  chCoin(a, p, liens, a.x + a.l, a.y)
}
/** Trois cartes égales par page : dessin, nom, gain, ce qu'il faut, un bouton. */
function chCartes(a, p, v, l, y, h) {
  let A = $AvAppli, g = A.GOUTTIERE, w = (a.l - 2 * g) / 3, ici = l.slice(chPage * 3, chPage * 3 + 3), x = a.x + (a.l - ici.length * w - (ici.length - 1) * g) / 2
  let bas = 114, H = h - bas, fond = A.dessinObjectif('ville', 'ville')
  ici.forEach((c, i) => {
    let X = x + A.MARGE, W = w - 2 * A.MARGE, Y = y + H, base = Y + 32
    a.bois(x, y, w, h, false)
    if (fond) { // chaque carte montre un autre coin de la ville
      let u = Math.min(0.6, w / 3 / H), t = u * 3 * H / w, u0 = i * (1 - u) / 2, v0 = Math.max(0, Math.min(1 - t, 0.62 - t / 2))
      p.portrait(fond, x + 1, y + 1, w - 2, (w - 2) * H / w, 4, u0, v0, u0 + u, v0 + t)
    }
    if (c.objet) p.objet(A.objet(c.objet), x + w / 2 - 20, y + H / 2 - 18, 40)
    else chDessin(p, v, c.cle, x + w / 2, y + H / 2 + 2, Math.min(52, H - 10))
    p.ecrire(3, 13, p.court(3, 13, c.nom, W), X, Y + 18, A.CRAIE)
    p.lignes(0, A.CORPS, c.gain, W, 2).forEach(s => { p.ecrire(0, A.CORPS, s, X, base, A.DOUX); base += 11.5 }) // liste Java : forEach ne donne pas de rang
    c.bas(X, Y + 50, W)
    chBouton(a, p, 'ch_carte_' + (c.id || c.cle), X, y + h - 22 - 10, W, 22, c.mot, c.fort ? A.STYLE_LAITON : A.STYLE_SOMBRE, c.agir)
    x += w + g
  })
}
function chSuite(l) { return l.length > 3 ? [['suite', 'Autres ›', () => { chPage = (chPage + 1) % Math.ceil(l.length / 3) }]] : [] }

// ---- Le volet Chantier ----
function chPageChantier(a, p, v) {
  let A = $AvAppli, c = v.chantier, n = avNoeudDe(v, c.choisi)
  chSurveiller(v)
  if (chDemande) { chMontrer(a, chDemande == 'chantier' ? '' : chDemande); chDemande = '' }
  let vue = a.enSuite() ? chVue : ''
  // Ce qu'on regardait n'existe plus : retour au chantier
  if (a.enSuite() && (!vue || vue == 'points' && !c.reserve || vue == 'prendre' && !c.reserve && !chAttend(v).length || vue == 'choisir' && (!c.affiches.length || !n) || vue == 'ouvrage' && !v.ouvrages.length)) { chMontrer(a, ''); vue = '' }
  let retour = vue ? [['retour', 'Retour', A.STYLE_SOMBRE, () => chMontrer(a, '')]] : []
  if (vue == 'points') return chPoints(a, p, v, retour)
  if (vue == 'prendre') return chPrendre(a, p, v, retour)
  if (vue == 'ouvrage') return chOuvrage(a, p, v, retour)
  if (vue == 'fete' || !vue && !n && !c.affiches.length) return chFete(a, p, v, retour)
  if (vue == 'choisir' || !n) return chChoisir(a, p, v, retour)
  chEnCours(a, p, v, n)
}
function chEnCours(a, p, v, n) {
  let A = $AvAppli, g = A.GOUTTIERE, m = A.MARGE, x = a.x, l = a.l, geste = chDeposer(v, n), autres = v.chantier.affiches.some(c => c != n.cle)
  let boutons = a.y + a.h - 18 - g - A.PRINCIPAL, ph = 90, py = boutons - g - ph, H = py - g - a.y
  // Le bandeau : ce qu'on bâtit et ce qu'on y gagne
  a.bois(x, a.y, l, H, false)
  let fond = A.dessinObjectif('ville', 'ville'), t = Math.min(1, 3 * H / l), u = Math.min(1, l / (3 * H)) // jamais étirée, même dans une fenêtre haute
  if (fond) p.image(fond, x, a.y, l, H, 5, (1 - u) * 0.6, (1 - t) * 0.6, (1 - u) * 0.6 + u, (1 - t) * 0.6 + t, 0.62)
  let place = l * 0.52, titre = 22, attaque = chAttaque(v)
  while (titre > 15 && p.largeur(3, titre, n.nom) > place) titre--
  let base = a.y + (H - (n.recoit ? 82 : 54)) / 2 + 10
  p.ecrire(1, A.CORPS, p.court(1, A.CORPS, attaque || 'Chantier de la ville' + (n.commun ? ' · une fois, à partager' : ''), place), x + m + 4, base, attaque ? CH_ROUGE : A.OR)
  p.ecrire(3, titre, n.nom, x + m + 4, base + 24, A.CRAIE)
  p.ecrire(1, 10.7, p.court(1, 10.7, n.gain + '.', place), x + m + 4, base + 42, A.CRAIE)
  if (n.recoit) avLot(a, p, n, x + m + 4, base + 49)
  let liens = chLiens(a, v, false), bord = chCoin(a, p, liens, x + l - 8, a.y + 8)
  chDessin(p, v, n.cle, liens.length ? Math.min(x + l * 0.8, bord - 46) : x + l * 0.8, a.y + H / 2, Math.min(80, H - 16))
  // Le papier : ce qui manque, avec les mots du tableau
  a.papier(x, py, l, ph)
  let X = x + m, w = l - 2 * m, k = n.cout.length, col = (w - (k - 1) * 2 * m) / k
  let encore = 'Encore ' + v.chantier.manque, tw = p.ecrire(3, 13, 'À apporter', X, py + 19, A.ENCRE) - X
  p.droite(1, 10.7, p.court(1, 10.7, encore, w - (tw || 0) - 20), X + w, py + 19, A.BRUN_FONCE)
  n.cout.forEach((c, i) => $AvT.apportDetail(a, p, 'ch_c' + i, X + i * (col + 2 * m), py + 25, col, A.objet(c.icone), c.nom, c.n, c.but, c.sac || 0, c.stock || 0, chOu(c)))
  let ou = !v.depot && v.tableau ? p.court(0, A.NOTE, 'Le tableau est ' + v.tableau, w * 0.45) : ''
  if (ou) p.droite(0, A.NOTE, ou, X + w, py + 81, A.ENCRE_DOUCE)
  p.ecrire(1, 9.3, p.court(1, 9.3, chDonneurs(n.gens || []), w - (ou ? p.largeur(0, A.NOTE, ou) + 12 : 0)), X, py + 81, A.ENCRE_DOUCE)
  // Trois boutons égaux, puis la fête
  let b = (l - 2 * g) / 3
  chBouton(a, p, 'ch_changer', x, boutons, b, A.PRINCIPAL, autres ? 'Changer de chantier' : 'Voir tout l’arbre', A.STYLE_SOMBRE, () => { if (autres) chMontrer(a, 'choisir'); else a.aller('arbre_ville') })
  chBouton(a, p, 'ch_suivre', x + b + g, boutons, b, A.PRINCIPAL, v.suivi == n.cle ? 'Ne plus suivre' : 'Suivre à l’écran', A.STYLE_SOMBRE, () => avSuivre(v, n))
  a.bouton('ch_deposer', x + 2 * (b + g), boutons, b, A.PRINCIPAL, geste[0], A.STYLE_LAITON, null, !!geste[1], chSi(() => { if (geste[1]) avAgir(geste[1]) }))
  chLigneFete(a, p, v)
}
function chChoisir(a, p, v, retour) {
  let A = $AvAppli, c = v.chantier, fini = avNoeudDe(v, c.fini), attend = chAttend(v)[0], poser = fini && attend && attend.geste == 'poser ' + fini.cle
  let attaque = chAttaque(v)
  chTitre(a, p, 'On prépare quoi ?', attaque ? attaque + '.' : fini && !retour.length ? (poser ? chPlace(fini) + ' : ' + fini.nom : (fini.objet || fini.lot > 0 ? 'C’est prêt ! ' : 'C’est bâti ! ') + fini.nom + ' : ' + fini.gain.charAt(0).toLowerCase() + fini.gain.substring(1) + '.') : 'On peut changer quand on veut : rien n’est perdu.', attaque ? CH_ROUGE : fini && !retour.length ? A.OR : A.DOUX, chLiens(a, v, true))
  chCartes(a, p, v, c.affiches.map(cle => {
    let n = avNoeudDe(v, cle), manque = n.cout.filter(q => chReste(q))
    return { cle: cle, nom: n.nom, gain: n.gain + '.', mot: cle == c.choisi ? 'En cours' : 'Choisir', fort: cle != c.choisi, agir: cle == c.choisi ? null : () => { if (avAgir('choisir ' + cle)) chMontrer(a, '') },
      bas: (x, y, w) => manque.forEach((q, i) => { let X = x + i * w / 2; p.objet(A.objet(q.icone), X, y, 16); p.ecrire(1, A.CORPS, p.court(1, A.CORPS, chCompte(chReste(q), q), (manque.length > 1 ? w / 2 : w) - 22), X + 20, y + 11.5, A.CRAIE) }) }
  }), a.y + 40, a.h - 40 - (retour.length ? A.PRINCIPAL : 18) - A.GOUTTIERE)
  if (retour.length) chBas(a, p, retour); else chLigneFete(a, p, v)
}
/** Tout ce qui attend une main : les parts, ce qu'on pose soi-même, les anciens points. */
function chPrendre(a, p, v, retour) {
  let A = $AvAppli, l = chAttend(v).map(b => {
    let n = avNoeudDe(v, b.cle), poser = b.geste.indexOf('poser ') == 0
    return { cle: n.cle, nom: n.nom, gain: n.gain + '.', dit: poser ? chPlace(n) : n.commun ? 'Une fois pour la ville' : 'Votre part', mot: b.mot, fort: true, agir: () => avAgir(b.geste) }
  })
  if (v.chantier.reserve) l.push({ cle: 'points', objet: 'minecraft:gold_nugget', nom: 'Anciens points', gain: 'Ils servent une dernière fois.', dit: avNombre(v.chantier.reserve) + ' points', mot: 'Voir', agir: () => chMontrer(a, 'points') })
  if (chPage * 3 >= l.length) chPage = 0
  l.forEach(q => { q.bas = (x, y, w) => p.ecrire(3, 12, p.court(3, 12, q.dit, w), x, y + 12, A.OR) })
  chTitre(a, p, 'À prendre', 'Rien ne presse : tout vous attend ici.', A.DOUX, chSuite(l))
  chCartes(a, p, v, l, a.y + 40, a.h - 40 - A.PRINCIPAL - A.GOUTTIERE)
  chBas(a, p, retour)
}
/** Une dernière fois : ce que la ville avait gagné avant la fin des points. */
function chPoints(a, p, v, retour) {
  let A = $AvAppli, c = v.chantier, l = c.echanges.map(e => {
    let n = avNoeudDe(v, e[0])
    return { cle: n.cle, nom: n.nom, gain: n.gain + '.', prix: e[1], mot: chArme(n.cle) ? 'Confirmer · ' + avNombre(e[1]) + ' points' : 'Échanger', fort: chArme(n.cle), agir: () => chArmer(n.cle, 'convertir ' + n.cle) }
  })
  if (c.versable) l.push({ id: 'avancer', cle: c.choisi, nom: 'Le chantier', gain: 'Un point pour un objet : ' + avNoeudDe(v, c.choisi).nom + '.', prix: c.versable, mot: chArme('avancer') ? 'Confirmer · ' + avNombre(c.versable) + (c.versable > 1 ? ' points' : ' point') : 'Avancer', fort: chArme('avancer'), agir: () => chArmer('avancer', 'verser ' + c.choisi) })
  if (chPage * 3 >= l.length) chPage = 0
  l.forEach(q => { q.bas = (x, y) => p.ecrire(3, 13, avNombre(q.prix) + (q.prix > 1 ? ' points' : ' point'), x, y + 12, A.OR) })
  chTitre(a, p, 'Les ' + avNombre(c.reserve) + ' anciens points de la ville', 'Une dernière fois, matières offertes. Rien ne presse : ces points restent là.', A.DOUX, chSuite(l))
  if (l.length) chCartes(a, p, v, l, a.y + 40, a.h - 40 - A.PRINCIPAL - A.GOUTTIERE)
  else p.centrer(1, 11, c.choisi ? 'Rien à échanger pour l’instant.' : 'Choisissez un chantier : ces points le feront avancer.', a.x + a.l / 2, a.y + a.h / 2, A.CRAIE)
  chBas(a, p, retour)
}
/** Chaque apport compte, au chantier ou ici. Ce qui ne sert pas au chantier se donne d'ici. */
function chFete(a, p, v, retour) {
  let A = $AvAppli, t = v.travaux, m = A.MARGE, X = a.x + m, w = a.l - 2 * m, y = a.y, reste = t.paliers.length - t.fait
  a.papier(a.x, y, a.l, a.h - A.PRINCIPAL - A.GOUTTIERE)
  p.ecrire(3, 15, reste ? CH_FETE : 'Toutes les fêtes ont eu lieu', X, y + 21, A.ENCRE)
  let attaque = chAttaque(v), attend = retour.length ? [] : chLiens(a, v, false).map(b => [b[0], b[1], A.STYLE_SOMBRE, b[2]])
  if (attaque) p.ecrire(1, A.CORPS, attaque + '.', X, y + 36, A.ALERTE)
  else p.ecrire(0, A.CORPS, p.court(0, A.CORPS, 'Chaque apport compte, ceux du chantier aussi.' + (t.denree && t.prime > 0 ? ' Compte triple aujourd’hui : ' + t.denree.toLowerCase() + ', encore ' + avNombre(t.prime) + '.' : ''), w), X, y + 36, A.ENCRE_DOUCE)
  y = avPaliers(a, p, v, X, y + 41, w, 3) + 11
  avGens(a, p, t.gens, X, y, w, 'Déjà déposé')
  p.aplat(X, y + 7, w, 0.7, A.FILET)
  y += 15
  let d = t.sac.filter(q => q.id == avDon)[0] || t.sac[0]
  t.sac.slice(0, 12).forEach((q, i) => {
    $AvT.vignette(a, p, 'ch_v' + i, X + 2 + 30 * i, y, 24, A.objet(q.id), q.n, () => { avDon = q.id })
    if (q == d) p.contour(X + 0.5 + 30 * i, y - 1.5, 27, 27, 5, 1.4, A.BRUN_FONCE)
  })
  if (!d) p.ecrire(0, A.CORPS, 'Rien à déposer sur vous : bois, pierre, récoltes, minerais et terre comptent.', X, y + 14, A.ENCRE_DOUCE)
  let un = !v.depot ? ['donner', 'Me guider au tableau', A.STYLE_LAITON, v.tableau ? () => avAgir('repere tableau') : null] : d ? ['donner', 'Déposer ' + avNombre(d.n) + ' · ' + avNom(d.id), A.STYLE_LAITON, () => avAgir('donner ' + d.id)] : ['donner', 'Rien à déposer sur vous', A.STYLE_LAITON, null]
  chBas(a, p, retour.concat(attend, v.tonneau ? [['tonneau', 'Vider le tonneau', A.STYLE_SOMBRE, () => avAgir('tonneau')]] : [], [un]))
}
function chOuvrage(a, p, v, retour) {
  let o = v.ouvrages.filter(q => q.cle == avTravail)[0] || v.ouvrages[0]
  avTravailOuvrage(a, p, v, o, a.x, a.l, a.h - $AvAppli.PRINCIPAL - $AvAppli.GOUTTIERE)
  chBas(a, p, retour)
}

// ---- L'arbre : tout ce qui se bâtit, sans prix ----
/** Le geste d'un projet : [mots, action]. Sans action, le bouton est grisé. */
function chGeste(a, v, n) {
  if (avFerme(n)) return null
  if (!n.obtenu) return v.chantier.choisi == n.cle ? ['Voir le chantier', () => chAller(a, '')] : n.cout.length ? ['Choisir ce chantier', () => avAgir('choisir ' + n.cle)] : null
  if (n.objet || n.lot > 0) return n.recu ? null : [n.commun ? 'Prendre' : 'Prendre ma part', () => avAgir('prendre ' + n.cle)]
  return [n.pose ? 'Déplacer' : 'Choisir l’endroit', () => avAgir('poser ' + n.cle)]
}
function chFiche(a, p, v, n, x, l) {
  let A = $AvAppli, X = x + 14, w = l - 28, un = chGeste(a, v, n), deux = null
  let y = $AvT.detail(a, p, x, a.y, l, a.h, A.objet(n.icone), n.nom, n.apport || n.gain) + 2
  if (!n.obtenu) {
    n.cout.forEach((c, i) => {
      let r = chReste(c), compte = avNombre(Math.min(c.n, c.but)) + ' / ' + avNombre(c.but)
      let ou = [c.sac > 0 && avNombre(c.sac) + ' sur vous', c.stock > 0 && avNombre(c.stock) + ' à l’entrepôt'].filter(q => q).join(', ') || c.source || ''
      if (a.zone('ch_m' + i, X, y, w, 24, null)) { p.pave(X - 3, y - 1, w + 6, 26, 4, A.CLAIR); a.infobulleAutour(A.objet(c.icone)) }
      p.objet(A.objet(c.icone), X, y + 2, 18)
      p.droite(1, A.CORPS, compte, X + w, y + 10.5, r ? A.BRUN_FONCE : A.ENCRE_DOUCE)
      p.ecrire(1, A.CORPS, p.court(1, A.CORPS, c.nom, w - 32 - p.largeur(1, A.CORPS, compte)), X + 24, y + 10.5, A.ENCRE)
      p.ecrire(0, A.NOTE, p.court(0, A.NOTE, r ? 'Encore ' + avNombre(r) + (ou ? ' · ' + ou : '') : 'Complet', w - 24), X + 24, y + 21, A.ENCRE_DOUCE)
      y += 26
    })
    if (n.gens && n.gens.length) { p.ecrire(1, A.NOTE, p.court(1, A.NOTE, chDonneurs(n.gens), w), X, y + 9, A.ENCRE_DOUCE); y += 14 }
    y += 2
  } else {
    p.ecrire(1, A.CORPS, n.objet || n.lot > 0 ? (n.recu ? 'Reçu' : 'Votre part vous attend') : n.pose ? 'En ville' : n.cherche ? 'Cherche sa place près du tableau' : n.actif ? 'Rangé' : chPlace(n), X, y + 8, AV_VERT)
    y += 18
  }
  if (n.recoit) avLot(a, p, n, X, y)
  if (avFerme(n)) {
    let de = n.apres.map(c => avNoeudDe(v, c)).filter(q => q && !q.obtenu)[0]
    p.ecrire(1, A.CORPS, p.court(1, A.CORPS, de ? 'Après : ' + de.nom : n.verrou, w), X, a.y + a.h - 44, A.BRUN_FONCE)
    if (de) deux = ['Voir : ' + de.nom, () => avArbre.choisir(de.cle)]
  } else if (n.obtenu) { if (n.pose && !n.lot && !n.objet) deux = ['Ranger', () => avAgir('ranger ' + n.cle)] }
  else deux = [v.suivi == n.cle ? 'Ne plus suivre' : 'Suivre à l’écran', () => avSuivre(v, n)]
  avBoutons(a, 'av_f', x, a.y, l, a.h, un, deux)
}

// Un autre monde ne doit rien garder d'ici.
if ($AvAppli) ClientEvents.loggedOut(() => {
  avVue = null; avVueA = 0; avMot = ''; avMotDe = ''; avArbre = null; avArbreVu = ''; avArbreCadre = 0; avChoixArbre = ''; avTravail = ''; avDon = ''
  chVue = ''; chDemande = ''; chPage = 0; chOuvert = null; chVu = ''; chSur = ''; chGel = 0
  $AvAppli.volet('ville', 'ville', 'Objectifs'); $AvAppli.montrer('travaux', true)
})
