// La page de l'étal utilise le Peintre et les gestes de L'atelier.
const CPE_MOTS = {
  livre: 'À vous.', vendu: 'Vendu.', paye: 'Commande payée.', livraison: 'Déposé.', agrandi: 'Comptoir agrandi.',
  epuise: 'Épuisé.', reserve: 'Réserve de la ville.', plein: 'Inventaire plein.', nouveau: 'L’étal a changé.',
  quota: 'Quota atteint.', absent: 'Il vous en manque.', erreur: 'Opération annulée.', suspendu: CPC_MOTS.suspendu,
  confirmer: 'Confirmez.', refuse: 'Commande refusée.', commencee: 'Livraison commencée.', rien: 'Déjà fait.'
}
let cpeChoix = '', cpeEchap = false, cpeEnCours = null, cpeRetour = null

function cpeReinitialiser() {
  cpeChoix = ''; cpeEchap = false; cpeEnCours = null; cpeRetour = null
}

function cpeCommande(d, demande) {
  return d.commandes.some(o => o.place == demande.place && o.objet == demande.objet && (o.ordre || 0) == demande.ordre && !o.livre)
}

function cpeActualiser(reponse, avant) {
  cpaZones = [] // les anciennes cibles pouvaient changer de place ou d'objet
  if (avant.rotation != cpcD.rotation) cpeChoix = ''
  if (cpcSur == 'agrandir' && cpcD.niveau) cpcSur = ''
  if (cpcSur && cpcSur == cpeChoix && !cpcOffresRepli().some(o => o.cle == cpeChoix && !o.refus)) cpcSur = ''
  if (cpcSur && cpcSur.indexOf('refus:') == 0 &&
      !cpcD.commandes.some(o => o.objet && !o.livre && cpcSur == cpeRefus(o))) cpcSur = ''
  if (!reponse || !cpeEnCours) return
  let demande = cpeEnCours
  cpeEnCours = null
  if (reponse == 'confirmer' && demande.nom == 'refuser' && cpeCommande(cpcD, demande.plus))
    cpcSur = cpeRefus(demande.plus)
  if (reponse == 'confirmer' && demande.nom == 'acheter' && avant.rotation == cpcD.rotation) cpcSur = demande.plus.cle
  let mot = reponse == 'jour' ? (cpcD.surplusReste <= 0 ? 'Revenez demain.' : 'Un nouveau jour commence.') : CPE_MOTS[reponse]
  if (mot) {
    cpeRetour = { section: demande.section, mot: mot, bon: cpcBon || reponse == 'refuse', fin: Date.now() + (reponse == 'suspendu' ? 10000 : 2500) }
    if (!cpcMot) CREUX_UI.son(reponse == 'confirmer' ? 'clic' : reponse == 'refuse' ? 'valider' : 'refus')
  }
}

function cpeRefus(o) { return 'refus:' + o.place + ':' + o.objet + ':' + (o.ordre || 0) }

function cpeAction(section, nom, plus, confirmation) {
  if (cpcAttente || cpcTropTot()) return
  cpeRetour = null
  if (confirmation && cpcSur != confirmation) { cpcSur = confirmation; CREUX_UI.son('clic'); return }
  cpcSur = ''
  if (confirmation) plus.confirme = true
  cpeEnCours = { section: section, nom: nom, plus: plus }
  cpcEnvoyer(nom, plus)
}

function cpeTouche(k) {
  let sens = CPA_SENS[k] || (k == 81 ? [-1, 0] : k == 90 ? [0, -1] : null)
  if (sens) cpaViser(sens[0], sens[1], cpeChoix ? 'offre:' + cpeChoix : cpaZones.length ? cpaZones[0].id : '')
  else if (k == 258) cpaSuivante()
  else if (k == 257 || k == 335 || k == 32) cpaValider()
  else if (k == 256) { if (!cpeEchap) { cpeEchap = true; cpeFermer() } }
  else return false
  return true
}

function cpeFermer() {
  cpeRetour = null
  cpcRetour()
}

function cpeDuree(m) {
  if (m < 60) return m + ' min'
  return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + ('0' + m % 60).slice(-2) : '')
}

function cpeEtat(p, section, x, base, largeur, clair, corps) {
  let r = cpeRetour, A = $CpaAppli
  if (r && r.section == section && Date.now() < r.fin) {
    let c = Math.min(corps, corps * largeur / p.largeur(1, corps, r.mot))
    p.ecrire(1, c, r.mot, x, base, clair ? r.bon ? CPA.vert : CPA.rouge : r.bon ? A.OR : A.ALERTE)
  }
}

function cpeBouton(p, id, x, y, l, h, texte, actif, f, mereau) {
  let A = $CpaAppli, v = cpaZone(p, id, x, y, l, h, () => { if (actif) f() })
  p.pave(x, y, l, h, 3, actif ? v ? A.LAITON_VISE : A.LAITON : A.CASE)
  let corps = h < 17 ? 7.8 : 9.3, lg = p.largeur(1, corps, texte)
  let ic = mereau && lg + 17 <= l ? 13 : 0
  p.centrer(1, corps, texte, x + (l - ic) / 2, y + h / 2, actif ? A.ENCRE : A.ENCRE_DOUCE)
  if (ic) p.objet(A.objet('creux:mereau'), x + (l - ic + lg) / 2 + 3, y + (h - 10) / 2, 10)
}

function cpeVentes(p, x, y, l, h, s) {
  let A = $CpaAppli, d = cpcD, r = l - 16, X = x + 8, D = X + r
  p.pave(x, y, l, h, 5, A.PAPIER)
  p.ecrire(3, 11.5, 'Vos surplus', X, y + 15 * s, A.ENCRE)
  for (let i = 0; i < 5; i++) p.pave(D - 9 - (4 - i) * 11, y + 10 * s, 9, 3.5, 1.75, i < 5 - d.surplusReste ? A.BRUN : A.VIDE)
  let quota = d.surplusReste ? 'Encore ' + d.surplusReste + (d.surplusReste == 1 ? ' méreau' : ' méreaux') + ' aujourd’hui' : 'Revenez demain'
  p.ecrire(0, 8.6, quota, X, y + 28 * s, A.ENCRE_DOUCE)
  let rh = 20 * s, bouton = 38
  d.surplus.forEach((o, i) => {
    let Y = y + 33 * s + i * rh, ok = d.surplusReste > 0 && o.sac >= o.n
    p.aplat(X, Y, r, 0.6, A.FILET)
    p.objet(cpcPile(o.objet), X, Y + 2, rh - 4)
    let titre = o.nom + ' ×' + o.n, ax = X + rh + 1
    let gain = '+' + o.gain, de = D - bouton - 6, gw = cpaSommeL(p, gain, 8) - 5
    p.ecrire(1, 8.3, p.court(1, 8.3, titre, de - gw - ax - 8), ax, Y + 7.5 * s, A.ENCRE)
    p.ecrire(0, 7.5, o.sac + ' sur vous', ax, Y + 16 * s, A.ENCRE_DOUCE)
    p.objet(A.objet('creux:mereau'), de - gw, Y + rh / 2 - 5, 10)
    p.droite(1, 8, gain, de, Y + rh / 2 + 3, ok ? CPA.vert : A.ENCRE_DOUCE)
    cpeBouton(p, 'surplus:' + o.cle, D - bouton, Y + 1, bouton, rh - 2, 'Vendre', ok,
      () => cpeAction('ventes', 'surplus', { cle: o.cle, jour: d.jour }))
  })
  let b = y + 104 * s, th = 25 * s, tw = (r - Math.max(0, d.trouvailles.length - 1) * 4) / Math.max(1, d.trouvailles.length), nom = ''
  p.ecrire(1, 8.7, d.reprises > 0 ? 'Vos trouvailles : encore ' + d.reprises + (d.reprises > 1 ? ' ventes' : ' vente') : 'Vos trouvailles : reprise au prochain arrivage', X, b, A.ENCRE)
  d.trouvailles.forEach((o, i) => {
    let u = X + i * (tw + 4), v = b + 4, ok = cpcPeutVendre(o), id = 'trouvaille:' + o.cle
    let sur = cpaZone(p, id, u, v, tw, th, () => { if (ok) cpeAction('ventes', 'vendre', { cle: o.cle }) })
    p.pave(u, v, tw, th, 3, ok ? sur ? A.LAITON_VISE : A.CLAIR : A.CASE)
    let ic = Math.min(15, tw - 4, th - 9)
    let titre = (o.n || 1) > 1 ? o.nom + ' × ' + o.n : o.nom
    p.objet(cpcPile(o.objet), u + 2, v + 1, ic)
    p.ecrire(1, 7.5, p.court(1, 7.5, titre, tw - ic - 6), u + ic + 4, v + 8, ok ? A.ENCRE : A.ENCRE_DOUCE)
    p.centrer(1, 7.5, '+' + o.paie + ' · ' + ((o.n || 1) > 1 ? o.sac + '/' + o.n : o.sac), u + tw / 2, v + th - 5, ok ? A.ENCRE : A.ENCRE_DOUCE)
    if (sur) nom = cpaNom(o) + ((o.n || 1) > 1 ? ' (lot de ' + o.n + ')' : '')
  })
  let bas = y + h - 4
  let retour = cpeRetour && cpeRetour.section == 'ventes' && Date.now() < cpeRetour.fin
  if (retour) cpeEtat(p, 'ventes', X, bas, r, true, 8)
  if (nom) {
    let place = retour ? p.largeur(1, 8, cpeRetour.mot) + 6 : 0
    p.ecrire(0, 8, p.court(0, 8, nom, r - place), X + place, bas, A.ENCRE_DOUCE)
  }
}

function cpeCommandes(p, x, y, l, h, s) {
  let A = $CpaAppli, X = x + 8, r = l - 16, D = X + r, d = cpcD
  p.pave(x, y, l, h, 5, A.PAPIER)
  let compact = (h - 35 * s) / 3 < 25
  p.ecrire(3, 11.5, 'Ses commandes', X, y + (compact ? 13 : 15) * s, A.ENCRE)
  let debut = y + (compact ? 20 : 22) * s, rh = (h - (compact ? 32 : 35) * s) / 3
  ;[0, 1, 2].forEach(i => {
    let o = d.commandes[i], Y = debut + i * rh
    p.aplat(X, Y, r, 0.6, A.FILET)
    if (!o || !o.objet) {
      let t = o && o.attente > 0 ? 'Nouvelle commande dans ' + cpeDuree(o.attente) : 'Commande à venir'
      p.ecrire(0, 8.1, p.court(0, 8.1, t, r), X, Y + rh / 2 + 3, A.ENCRE_DOUCE)
      return
    }
    let place = o.place, objet = o.objet, refus = cpeRefus(o), confirme = cpcSur == refus
    let al = 38, bloc = compact ? rh : rh - 9, bh = Math.min(19, bloc - 3)
    let ile = Math.min(19, bloc - 3), nx = X + ile + 3, milieu = Y + bloc / 2
    let gain = '+' + o.paie, gw = cpaSommeL(p, gain, 8), gx = D - al - 5 - gw
    let corps = compact ? 7.8 : 9.1, titre = milieu + (compact ? -1 : -2), tb = titre + (compact ? 7.5 : 9)
    p.objet(cpcPile(objet), X, milieu - ile / 2, ile)
    p.ecrire(1, corps, p.court(1, corps, cpaNom(o), gx - nx - 3), nx, titre, A.ENCRE)
    cpaSomme(p, gain, gx, milieu + 3, 8, CPA.vert)
    let progression = o.livre + ' sur ' + o.n
    if (!compact || o.livre) p.ecrire(0, 8, p.court(0, 8, progression, gx - nx - 3), nx, tb, A.ENCRE_DOUCE)
    if (!o.livre) {
      let t = confirme ? 'Vraiment ?' : 'Refuser'
      let u = compact ? nx : nx + p.largeur(0, 8, progression) + 5, w = p.largeur(1, 7.8, t)
      let v = cpaZone(p, refus, u - 1, tb - 7.5, w + 2, 9, () =>
        cpeAction('commandes', 'refuser', { place: place, objet: objet, ordre: o.ordre || 0, confirme: cpcSur == refus }))
      p.ecrire(1, 7.8, t, u, tb, v || confirme ? CPA.rouge : A.ENCRE_DOUCE)
      p.aplat(u, tb + 1, w, 0.6, v || confirme ? CPA.rouge : A.ENCRE_DOUCE)
    }
    cpeBouton(p, 'livrer:' + place, D - al, milieu - bh / 2, al, bh, 'Livrer', true,
      () => cpeAction('commandes', 'livrer', cpcCommandeChamps(o)))
    if (!compact) p.jauge(X, Y + rh - 7, r, 3, o.n ? o.livre / o.n : 0, A.VIDE, A.BRUN)
  })
  cpeEtat(p, 'commandes', X, y + h - 4, r, true, 8)
}

function cpeChoisir(o) {
  if (cpeChoix != o.cle) cpcSur = ''
  cpeChoix = o.cle
  cpeRetour = null
  if (cpaClavier) cpaVise = 'agir'
  CREUX_UI.son('clic')
}
function cpeAcheter(p, x, y, l, h) {
  let A = $CpaAppli, d = cpcD, f = cpcOffresRepli().find(o => o.cle == cpeChoix) || d.rarete || d.offres.find(o => !o.refus) || d.offres[0]
  let arrive = 'Nouvel arrivage dans ' + cpeDuree(d.minutes) + ' de jeu'
  p.ecrire(3, 12, 'À vendre', x, y + 11, A.CRAIE)
  let etroit = l < p.largeur(0, 8.5, arrive) + p.largeur(3, 12, 'À vendre') + 8
  if (etroit) p.ecrire(0, 8.5, arrive, x, y + 23, A.DOUX)
  else p.droite(0, 8.5, arrive, x + l, y + 11, A.DOUX)
  let compact = l < 200, Y = y + (etroit ? 27 : 18), bande = compact ? (d.rarete ? 52 : 47) : 64
  p.pave(x, Y, l, bande, 5, A.BOIS_VISE)
  p.contour(x, Y, l, bande, 5, 1, A.LAITON)
  if (f) {
    let rare = f == d.rarete, cote = compact ? 24 : 44, bx = x + 8, tx = bx + cote + 7
    let bw = compact ? 74 : 98, bh = compact ? 16 : 19, by = Y + (compact ? bande - 20 : (bande - bh) / 2), ax = x + l - bw - 8
    let texteL = (compact ? x + l - 6 : ax - 6) - tx, sur = cpcSur == f.cle
    cpeChoix = f.cle
    let iy = Y + ((compact ? 34 : bande) - cote) / 2
    p.objet(cpcPile(f.objet), bx, iy, cote)
    if (p.dans(bx, iy, cote, cote)) cpaBulle = cpcPile(f.objet)
    if (d.rarete) {
      let titre = 'La rareté du moment', ry = Y + (compact ? 9 : 13)
      let tw = p.largeur(1, 8, titre)
      let vise = cpaZone(p, 'offre:' + d.rarete.cle, tx - 2, ry - 8, Math.min(texteL + 4, tw + 4), 10,
        () => cpeChoisir(d.rarete))
      p.ecrire(1, 8, p.court(1, 8, titre, texteL), tx, ry, vise || rare ? A.OR : A.DOUX)
      if (!rare) p.aplat(tx, ry + 1, Math.min(texteL, tw), 0.6, vise ? A.OR : A.DOUX)
    }
    let titre = f.nom || cpaNom(f), ty = Y + (compact ? d.rarete ? 19 : 13 : d.rarete ? 30 : 22)
    let corps = Math.min(11.5, 11.5 * texteL / Math.max(1, p.largeur(3, 11.5, titre)))
    p.ecrire(3, Math.max(6, corps), p.court(3, Math.max(6, corps), titre, texteL), tx, ty, A.CRAIE)
    let detail = rare ? f.vendue ? 'Déjà vendue' : 'Une seule en vente' : (f.n > 1 ? 'Lot de ' + f.n + ' · ' : '') + cpaReste(f)
    p.ecrire(0, 8, p.court(0, 8, detail, texteL), tx, ty + (compact ? 10 : 13), A.DOUX)
    if (!rare) {
      let bourse = (compact ? '' : 'Bourse ') + d.solde + (f.refus ? '' : ' → ' + (d.solde - f.prix))
      p.ecrire(0, 8.5, p.court(0, 8.5, bourse, compact ? ax - bx - 4 : texteL), compact ? bx : tx,
        Y + (compact ? bande - 9 : d.rarete ? 55 : 47), A.DOUX)
    }
    let t = f.vendue ? 'Déjà vendue' : f.refus == 'epuise' ? 'Épuisé' : f.refus ? 'Trop cher' : sur ? 'Confirmer' : 'Acheter · ' + f.prix
    if (sur && !f.refus) t += ' · ' + f.prix
    cpeBouton(p, 'agir', ax, by, bw, bh, t, !f.refus, () =>
      cpeAction('achats', 'acheter', { cle: f.cle, rotation: d.rotation, confirme: false }, f.prix >= d.gros || sur ? f.cle : ''), !f.refus)
  } else p.centrer(0, 9.7, 'Aucune offre', x + l / 2, Y + bande / 2, A.DOUX)
  let n = d.offres.length, cols = n > 6 ? 4 : 3, tw = (l - 4 * (cols - 1)) / cols
  let rangs = Math.max(2, Math.ceil(n / cols)), gy = Y + bande + 6
  let btn = d.niveau ? 0 : 21, info = d.etalGrandit ? (compact ? 20 : 16) : 0
  let grat = y + h - 12 - btn, basGrille = grat - info, th = (basGrille - gy - 4 * (rangs - 1)) / rangs
  d.offres.forEach((o, i) => {
    let u = x + (i % cols) * (tw + 4), v = gy + Math.floor(i / cols) * (th + 4), cx = u + tw / 2
    let vise = cpaZone(p, 'offre:' + o.cle, u, v, tw, th, () => cpeChoisir(o))
    let choisi = o == f, court = th < 43 || tw < 43, cote = court ? Math.min(20, tw - 6, th - 11) : Math.min(tw - 5, th - 29, 42)
    p.pave(u, v, tw, th, 4, vise ? A.BOIS_VISE : A.BOIS)
    p.contour(u, v, tw, th, 4, choisi ? 1.25 : 0.65, choisi ? A.LAITON : A.BORD)
    p.objet(cpcPile(o.objet), cx - cote / 2, v + (court ? 1 : Math.max(1, (th - 27 - cote) / 2)), cote)
    if (!cpaClavier && vise) cpaBulle = cpcPile(o.objet)
    let nom = cpaNom(o), corps = tw < 56 ? 7.8 : 9
    if (!court) {
      let texte = Math.min(corps, corps * (tw - 6) / Math.max(1, p.largeur(1, corps, nom)))
      if (texte >= 7) p.centrer(1, texte, nom, cx, v + th - 19, A.CRAIE)
    }
    let base = v + th - (court ? 3 : 8)
    if (!court && o.n > 1) p.ecrire(0, corps, '×' + o.n, u + 4, base, A.DOUX)
    if (o.refus == 'epuise') p.droite(0, corps, p.court(0, corps, 'Épuisé', tw - 5), u + tw - 3, base, A.DOUX)
    else {
      let prix = String(o.prix), bord = u + tw - 4, prixL = p.largeur(1, corps, prix)
      if (!court) p.objet(A.objet('creux:mereau'), bord - prixL - 11, base - 8, 9)
      p.droite(1, corps, prix, bord, base, o.refus ? A.ALERTE : A.OR)
    }
  })
  if (d.etalGrandit) {
    if (compact) {
      p.ecrire(0, 8, 'Quand la ville grandit,', x, basGrille + 8, A.DOUX)
      p.ecrire(0, 8, 'son étal aussi.', x, basGrille + 17, A.DOUX)
    } else p.ecrire(0, 8.5, 'Quand la ville grandit, son étal aussi.', x, basGrille + 12, A.DOUX)
  }
  if (!d.niveau) {
    let t = cpcSur == 'agrandir' ? 'Confirmer · ' + d.agrandir : 'Agrandir le comptoir · ' + d.agrandir
    cpeBouton(p, 'agrandir', x, grat + 2, Math.min(155, l), 18, t, d.solde - d.agrandir >= d.reserve,
      () => cpeAction('achats', 'agrandir', {}, 'agrandir'))
  }
  cpeEtat(p, 'achats', x, y + h - 2, l, false, 8.6)
}

function cpePeindre(p) {
  let A = $CpaAppli, P = $CpaPeintre, d = cpcD
  cpaBouger(p)
  cpaZones = []; cpaBulle = null
  let l = Math.min(p.l - 22, 900), x = (p.l - l) / 2, y = p.h < 285 ? 31 : 42, h = p.h - y - 27
  let e = 10, r = Math.max(148, l * 0.335), gauche = l - r - e, rx = x + gauche + e, D = x + l
  let s = Math.min(1, h / 255), vh = 148 * s
  p.aplat(0, 0, p.l, p.h, A.FOND)
  p.lueur(p.l * 0.47, p.h * 0.55, p.l * 0.55, p.h * 0.55, P.alpha(A.LUEUR, 0.6))
  let base = p.h < 285 ? 19 : 25
  p.ecrire(3, p.h < 285 ? 15 : 18, 'Le marchand', x, base, A.CRAIE)
  let solde = String(d.solde), sw = cpaSommeL(p, solde, 13)
  cpaSomme(p, solde, D - sw, base, 13, A.OR)
  p.droite(0, 9.3, 'Réserve minimale : ' + d.reserve + ' méreaux', D - sw - 9, base - 1, A.DOUX)
  cpeAcheter(p, x, y, gauche, h)
  cpeVentes(p, rx, y, r, vh, s)
  cpeCommandes(p, rx, y + vh + 7, r, h - vh - 7, s)
  let cy = p.h - 12, t = cpcSur ? 'Annuler' : 'Fermer'
  cpaZone(p, 'fermer', x - 2, cy - 8, 77, 16, () => cpeFermer())
  let fin = cpaCle(p, 'Échap', x, cy)
  p.ecrire(0, 9, t, fin + 5, cy + 3, A.DOUX)
  if (cpaClavier && !cpaZones.some(z => z.id == cpaVise)) cpaVise = cpaZones[0].id
}
