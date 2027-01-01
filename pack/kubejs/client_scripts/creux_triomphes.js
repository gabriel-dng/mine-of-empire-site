// Triomphes : le serveur tient les comptes et confirme les prises (docs/technical/triomphes.md).
let trGemmes = false
let trAppli = null, trBareme = null, trVue = null, trVolet = '', trLigne = '', trDeplies = {}
let trEnvoi = null, trPause = 0, trNote = '', trNoteFin = 0, trAvisLu = false, trPasseDit = false
let trVolets = [{ id: 'mine', nom: 'Mine' }, { id: 'nature', nom: 'Nature' }, { id: 'combat', nom: 'Combat' },
  { id: 'aventure', nom: 'Aventure' }, { id: 'ville', nom: 'Ville' }]

function trNombre(n) { return String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1 ') }
function trRecompenses(n) { return trNombre(n) + (n == 1 ? ' récompense à prendre' : ' récompenses à prendre') }

function trPaliers(ligne, compteur, total, pris, lots, noms, verse) {
  let prochain = null, anciens = 0
  let lignes = ligne[compteur].map(q => {
    let seuil = q[0], cle = typeof q[2] == 'number' ? 'moi/empreinte/' + q[2]
      : compteur + '/' + ligne.id + '/' + seuil + (q[2] ? '/empreinte' : '')
    let gain = lots[cle] || q[1]
    let atteint = total >= seuil, recu = pris.indexOf(q[2] ? cle : seuil) >= 0
    if (!atteint && !prochain) prochain = seuil
    let texte = ''
    if (gain == 'empreinte') texte = 'Empreinte fermée'
    else if (gain.empreinte === true) texte = 'Empreinte à découvrir'
    else if (gain.empreinte) texte = 'Empreinte · ' + gain.empreinte + (gain.formes > 1 ? ' ' + gain.forme + '/' + gain.formes : '') +
      (gain.objet ? '\nEnclume · ' + gain.objet.replace(' ou ', ', ') : '')
    else if (verse) {
      if (gain == 'titre') texte = 'Titre « ' + ligne.titre + ' »'
      else if (!Array.isArray(gain)) throw new Error('Lot illisible')
      else if (gain.length == 0) texte = 'Déjà reçu'
      else texte = gain.map(r => trNombre(r[1]) + ' ' + (noms[r[0]] || [r[0], r[0]])[r[1] > 1 ? 1 : 0]).join(', ')
    }
    if (recu) anciens++
    return { cle: cle, seuil: trNombre(seuil), texte: texte, empreinte: !!gain.empreinte, ajout: !!q[2], recu: recu, atteint: atteint,
      prendre: verse && atteint && !recu && gain != 'empreinte' }
  })
  let aCacher = Math.max(0, anciens - 1), reste = aCacher
  let courts = aCacher > 1 ? lignes.filter(q => {
    if (!q.recu || reste == 0) return true
    reste--
    return false
  }) : lignes
  return { total: trNombre(total), prochain: prochain, lignes: lignes, courts: courts, caches: lignes.length - courts.length }
}

function trConstruire(bareme, etat) {
  if (!Array.isArray(bareme.lignes) || !etat.l || typeof etat.l != 'object' || Array.isArray(etat.l)) throw new Error('Vue illisible')
  let pages = {}, lignes = {}, droits = {}, nombre = 0, formes = 0
  bareme.lignes.forEach(q => {
    if (!trVolets.some(v => v.id == q.page)) return
    let v = etat.l[q.id]
    if (!v || typeof v.n != 'number' || !Array.isArray(v.parts) || !Array.isArray(v.pm) || !Array.isArray(v.pt)) throw new Error('Compteurs illisibles')
    let total = v.parts.reduce((n, r) => n + r[1], 0), lots = v.lots || {}
    let moi = trPaliers(q, 'moi', v.n, v.pm, lots, bareme.noms, true)
    let trois = trPaliers(q, 'trois', total, v.pt, lots, bareme.noms, bareme.partsATrois !== false)
    let attend = false, empreinte = false
    moi.lignes.concat(trois.lignes).forEach(p => {
      if (p.prendre) { droits[p.cle] = true; nombre++; if (p.empreinte) { formes++; empreinte = true }; attend = true }
    })
    let compteur = q.partage ? trois : moi, n = q.partage ? total : v.n
    let l = { partage: !!q.partage, compteur: compteur, id: q.id, nom: q.nom, objet: trAppli.objet(q.objet), metier: q.metier, moi: moi, trois: trois, attend: attend, empreinte: empreinte,
      prochain: compteur.prochain ? 'prochain : ' + trNombre(compteur.prochain) : 'Tous les paliers atteints',
      part: compteur.prochain ? n / compteur.prochain : 1 }
    lignes[q.id] = l
    if (!pages[q.page]) pages[q.page] = []
    pages[q.page].push(l)
  })
  return { pages: pages, lignes: lignes, droits: droits, nombre: nombre, formes: formes, gel: bareme.gel === true, dette: etat.dette === true,
    gemmes: etat.gemmes || [],
    volets: trVolets.filter(v => pages[v.id]) }
}

function trSignaler() {
  let ouvert = !!(trVue && trVue.volets.length)
  trAppli.montrer('triomphes', ouvert)
  // Les anciens JAR ignorent Appli.page et Appli.montrer pour un onglet inconnu.
  let n = ouvert && trAppli.visible('triomphes') ? trVue.nombre : 0
  trAppli.alerter('triomphes', n > 0)
  trAppli.attente('triomphes', 'triomphes', n ? trAppli.objet('minecraft:chest') : null, n ? trRecompenses(n) + (trVue.formes ? ' · ' + trVue.formes + ' Empreinte' + (trVue.formes > 1 ? 's' : '') : '') : '', 'Triomphes', null)
}

function trFermer() {
  trVue = null
  trVolet = ''; trLigne = ''; trDeplies = {}
  trEnvoi = null; trPause = 0; trNote = ''; trNoteFin = 0; trPasseDit = false
  trSignaler()
}

function trRecevoir(bareme, etat) {
  try {
    if (bareme) {
      trBareme = null
      trBareme = JSON.parse(bareme)
      if (!trBareme || !Array.isArray(trBareme.lignes)) throw new Error('Barème illisible')
    }
    if (!etat || !trBareme) { trFermer(); return }
    let vue = trConstruire(trBareme, JSON.parse(etat))
    if (trEnvoi && trEnvoi.cles.some(cle => !vue.droits[cle])) trEnvoi = null
    trVue = vue
    if (!vue.pages[trVolet]) trVolet = vue.volets.length ? vue.volets[0].id : ''
    if (trVolet && !vue.pages[trVolet].some(q => q.id == trLigne)) trLigne = vue.pages[trVolet][0].id
    trSignaler()
  } catch (err) {
    trFermer()
  }
}

function trAttend() {
  let maintenant = Date.now()
  if (trEnvoi && maintenant >= trEnvoi.fin) trEnvoi = null
  return !!trEnvoi || maintenant < trPause
}

function trPrendre(cle) {
  if (!trVue || trAttend() || !Client.player || (cle ? !trVue.droits[cle] : !trVue.nombre)) return
  let maintenant = Date.now()
  trEnvoi = { cles: cle ? [cle] : Object.keys(trVue.droits), fin: maintenant + 5000 }
  trPause = maintenant + 300
  trNote = ''
  Client.player.sendData('creux_triomphe_prendre', cle ? { cle: cle } : { tout: true })
}

function trRecevoirNote(texte) {
  if (!trVue) return
  // La note peut précéder d'une seconde le nouvel état. La prise reste indisponible jusque-là.
  if (trEnvoi) trEnvoi.fin = Math.min(trEnvoi.fin, Date.now() + 1200)
  trNote = texte
  trNoteFin = Date.now() + 4500
}

function trAnnoncer(d) {
  if (!trVue || !trAppli.visible('triomphes') || typeof CREUX_UI == 'undefined' || !CREUX_UI.annoncer) return
  let passe = d.getInt('passe')
  if (passe > 0) {
    if (trPasseDit) return
    trPasseDit = true
    CREUX_UI.annoncer(trRecompenses(passe), 'Triomphes', 'fete', 2800, 'minecraft:chest')
    return
  }
  let id = String(d.getString('l')), c = String(d.getString('c')), seuil = d.getInt('s')
  let ligne = trBareme.lignes.find(q => q.id == id)
  if (!ligne || (c != 'moi' && c != 'trois')) return
  let palier = ligne[c].find(q => q[0] == seuil)
  if (!palier) return
  let empreinte = d.contains('empreinte') ? d.getBoolean('empreinte') : palier[1] == 'empreinte'
  let sous = empreinte ? 'Empreinte · ouvrez Triomphes'
    : c == 'trois' && trBareme.partsATrois === false ? 'Palier atteint' : 'Récompense à prendre'
  CREUX_UI.annoncer(ligne.nom + (c == 'trois' ? ' à trois' : '') + ' · ' + trNombre(seuil), sous, 'fete', 2800, ligne.objet)
}

function trCorpsCarte(p, police, corps, texte, place) {
  let mesure = p.largeur(police, corps, texte)
  return mesure <= place ? corps : corps * (place - 1) / mesure
}

function trCarte(a, p, q, x, y, l, h) {
  let A = trAppli, ici = q.id == trLigne
  let vise = a.zone('tr_cartes_' + trVolet + '_' + q.id, x, y, l, h, () => { trLigne = q.id })
  a.bois(x, y, l, h, vise)
  if (ici) p.contour(x, y, l, h, 5, 1, A.LAITON)
  let grande = h >= 130, marge = Math.min(22, 8 + (h - 51) * .14)
  let droite = x + l - marge, trois = q.partage ? 'Commun' : 'à trois : ' + q.trois.total
  let cote = grande ? Math.min(l * .40, h * .34) : Math.min(l * .23, h * .40)
  let debut = grande ? x + marge : x + marge + cote + 7, place = droite - debut
  let maxTitre = grande ? Math.min(25, h * .128) : 25
  let nom = trCorpsCarte(p, 3, Math.min(maxTitre, 11.6 + (h - 51) * .14), q.nom, place)
  let total = trCorpsCarte(p, 1, Math.min(maxTitre, 10.7 + (h - 51) * .15), q.compteur.total, place)
  let sous = Math.min(14, grande ? h * .088 : 14, 9.4 + (h - 51) * .06)
  // Même corps et même disposition sur toutes les cartes du volet.
  let long = 0, large = 0
  trVue.pages[trVolet].forEach(o => {
    let m = p.largeur(0, 10, o.prochain), n = p.largeur(0, 10, 'à trois : ' + o.trois.total)
    long = Math.max(long, m + n)
    large = Math.max(large, m, n)
  })
  let uneLigne = 10 * (place - 11) / long, deuxLignes = h >= 59 && uneLigne < 9.4
  let corps = Math.min(sous, deuxLignes ? 10 * (place - 1) / large : uneLigne)
  if (grande) {
    let cx = x + l / 2
    p.objet(q.objet, cx - cote / 2, y + h * .075, cote)
    p.centrer(3, nom, q.nom, cx, y + h * .515, A.CRAIE)
    p.centrer(1, total, q.compteur.total, cx, y + h * .64, A.LAITON)
  } else {
    p.objet(q.objet, x + marge, y + h * .12, cote)
    let separes = p.largeur(3, nom, q.nom) + p.largeur(1, total, q.compteur.total) + 8 > place
    p.ecrire(3, nom, q.nom, debut, y + h * (separes ? .24 : .34), A.CRAIE)
    p.droite(1, total, q.compteur.total, droite, y + h * (separes ? .45 : .34), A.LAITON)
  }
  if (q.attend) {
    let point = Math.min(6, Math.max(4, h * .05))
    p.pave(x + marge, y + h * (grande ? .12 : .73), point, point, q.empreinte ? 1 : point / 2,
      q.empreinte ? A.LAITON : A.ALERTE)
  }
  p.jauge(debut, y + h * (grande ? .75 : .53), place, Math.min(9, h * (grande ? .05 : .085)), q.part, A.CREUX, A.LAITON)
  if (deuxLignes) {
    p.ecrire(0, corps, q.prochain, debut, y + h * (grande ? .87 : .765), A.DOUX)
    p.ecrire(0, corps, trois, debut, y + h * (grande ? .955 : .94), A.DOUX)
  } else {
    p.ecrire(0, corps, q.prochain, debut, y + h * (grande ? .895 : .80), A.DOUX)
    p.droite(0, corps, trois, droite, y + h * (grande ? .895 : .80), A.DOUX)
  }
}

function trNiveaux(lignes) {
  if (typeof metNiveau != 'function') return ''
  let deja = {}, noms = []
  lignes.forEach(q => {
    if (!q.metier || deja[q.metier]) return
    deja[q.metier] = true
    let niveau = metNiveau(q.metier)
    if (niveau && niveau.nom && typeof niveau.niveau == 'number') noms.push(niveau.nom + ' · Niveau ' + trNombre(niveau.niveau))
  })
  return noms.join('   /   ')
}

function trDetail(a, p, q, x, y, l, h) {
  let A = trAppli
  a.papier(x, y, l, h)
  let X = x + 12, L = l - 24
  p.objet(q.objet, X, y + 10, 21)
  p.ecrire(3, 17, p.court(3, 17, q.nom, L - 29), X + 29, y + 26, A.ENCRE)
  let blocs = [{ nom: 'Moi', id: 'moi', liste: q.moi }, { nom: 'À trois', id: 'trois', liste: q.trois }]
  if (q.partage) {
    let b = blocs[1]
    b.cle = 'tr_detail_' + q.id + '_trois'
    b.lignes = trDeplies[b.cle] ? b.liste.lignes : b.liste.courts
    b.total = b.lignes.length * 22
    trListe(a, p, b, X, y + 36, L, Math.max(0, h - 58))
    return
  }
  if (!q.trois.lignes.length) {
    let b = blocs[0]
    b.cle = 'tr_detail_' + q.id + '_moi'
    b.lignes = trDeplies[b.cle] ? b.liste.lignes : b.liste.courts
    b.total = b.lignes.length * 22
    trListe(a, p, b, X, y + 36, L, Math.max(0, h - 58))
    p.droite(1, 9.7, 'À trois · ' + q.trois.total, X + L, y + 65 + Math.max(0, h - 76), A.BRUN_FONCE)
    return
  }
  let place = h - 82, hauteurs = blocs.map(b => {
    b.cle = 'tr_detail_' + q.id + '_' + b.id
    b.lignes = trDeplies[b.cle] ? b.liste.lignes : b.liste.courts
    b.total = b.lignes.length * 22
    return b.total
  })
  let haute = Math.min(hauteurs[0], Math.floor(Math.max(place - hauteurs[1], place * .6) / 22) * 22)
  let commune = Math.min(hauteurs[1], Math.floor((place - haute) / 22) * 22)
  trListe(a, p, blocs[0], X, y + 36, L, haute)
  trListe(a, p, blocs[1], X, y + 58 + haute, L, commune)
}

function trListe(a, p, b, x, y, l, h) {
  let A = trAppli
  p.ecrire(1, 10.7, b.nom + ' : ' + b.liste.total, x, y + 9, A.BRUN_FONCE)
  if (b.liste.caches) {
    let texte = trDeplies[b.cle] ? 'Replier' : 'Paliers pris (' + trNombre(b.liste.caches) + ')'
    let w = p.largeur(1, 9.7, texte)
    let v = a.zone(b.cle + '_anciens', x + l - w - 3, y - 2, w + 6, 14, () => { trDeplies[b.cle] = !trDeplies[b.cle] })
    p.droite(1, 9.7, texte, x + l, y + 9, v ? A.BRUN_FONCE : A.ENCRE_DOUCE)
  }
  y += 14
  let de = a.defiler(b.cle, x, y, l, h, b.total), Y = y - de
  b.lignes.forEach(q => {
    if (Y + 22 > y && Y < y + h) trPalier(a, p, q, b.cle, x, Y, l)
    Y += 22
  })
  a.finDefiler()
}

function trPalier(a, p, q, id, x, y, l) {
  let A = trAppli, v = q.prendre && !trAttend() && a.zone(id + '_' + q.cle, x, y, l, 22, () => trPrendre(q.cle))
  p.aplat(x, y, l, .5, A.FILET)
  if (q.prendre) p.pave(x - 3, y + 1, l + 6, 20, 3, v ? A.LAITON : 0xffe6c992 | 0)
  if (q.recu || q.atteint && !q.prendre) p.pave(x, y + 7, 8, 8, 4, A.BRUN)
  else p.contour(x, y + 7, 8, 8, 4, .9, A.BRUN)
  p.ecrire(1, 10, q.seuil, x + 13, y + 14, A.ENCRE)
  let X = x + 53, largeur = l - 53 - (q.prendre ? 39 : 0)
  if (q.texte) {
    let lignes = q.empreinte ? q.texte.split('\n') : p.lignes(0, 9.7, q.texte, largeur, 2)
    lignes.forEach((s, i) => p.ecrire(0, q.empreinte && i ? 9 : 9.7, p.court(0, q.empreinte && i ? 9 : 9.7, s, largeur), X, y + (lignes.length > 1 ? 9 + i * 10 : 14), A.ENCRE))
  }
  if (q.prendre) p.droite(1, 9.7, 'Prendre', x + l, y + 14, A.BRUN_FONCE)
}

function trDessiner(a, p) {
  if (!trVue || !trVolet) return
  let A = trAppli, x = a.x, y = a.y, ouvert = trVue.volets
  let titreFin = p.ecrire(3, 18, 'Triomphes', x, y + 19, A.CRAIE)
  let texteTout = trVue.nombre ? 'Tout prendre (' + trNombre(trVue.nombre) + ')' : ''
  let wTout = texteTout ? p.largeur(1, 9.7, texteTout) + 20 : 0
  let wVolets = ouvert.reduce((n, v) => n + p.largeur(1, 10.7, v.nom) + 22, 0)
  let deuxRangs = titreFin + 13 + wVolets > x + a.l - wTout
  let X = deuxRangs ? x : titreFin + 13, Y = y + (deuxRangs ? 29 : 3)
  ouvert.forEach(v => {
    let ici = v.id == trVolet, w = p.largeur(1, 10.7, v.nom) + 18
    let vise = a.zone('tr_volet_' + v.id, X, Y, w, 22, () => { trVolet = v.id; trLigne = trVue.pages[v.id][0].id })
    if (ici || vise) p.pave(X, Y, w, 22, 4, ici ? A.LAITON : A.BOIS_VISE)
    p.centrer(1, 10.7, v.nom, X + w / 2, Y + 11, ici ? A.ENCRE : A.DOUX)
    X += w + 4
  })
  if (texteTout) a.bouton('tr_tout', x + a.l - wTout, y + 3, wTout, 22, texteTout, A.STYLE_LAITON, null, !trAttend(), () => trPrendre(null))
  let note = trNote && Date.now() < trNoteFin ? trNote : ''
  let avis = !trAvisLu && (typeof CREUX_UI == 'undefined' || !CREUX_UI.reglage || CREUX_UI.reglage('triomphes_recoltes_lu', 'non') != 'oui')
  let avisH = avis ? (trVue.gel ? 32 : 20) : 0, pied = avisH + (trVue.dette ? 16 : 0)
  if (trVue.dette) p.ecrire(1, 9.7, 'Un lot des Récoltes attend de la place dans votre sac.', x, y + a.h - pied + 11, A.OR)
  if (avis) {
    let bas = y + a.h - avisH
    p.ecrire(0, 9.7, 'Vos Récoltes continuent ici. Ce que vous avez reçu reste à vous.', x, bas + 11, A.DOUX)
    if (trVue.gel) p.ecrire(0, 9.7, 'Les méreaux restants viendront avec les grands paliers à trois.', x, bas + 23, A.DOUX)
    a.bouton('tr_masquer_avis', x + a.l - 52, bas, 52, 18, 'Masquer', A.STYLE_SOMBRE, null, true, () => {
      trAvisLu = true
      if (typeof CREUX_UI != 'undefined' && CREUX_UI.definirReglage) CREUX_UI.definirReglage('triomphes_recoltes_lu', 'oui')
    })
  }
  if (trVue.gemmes.length) {
    let bas = y + a.h - pied - 19
    a.bouton('tr_gemmes', x, bas, 103, 18, 'Mes gemmes (' + trVue.gemmes.length + ')',
      A.STYLE_SOMBRE, null, true, () => { trGemmes = !trGemmes })
    pied += 21
    if (trGemmes) {
      let haut = Y + 29
      let de = a.defiler('tr_liste_gemmes', x, haut, a.l, bas - haut - 4, trVue.gemmes.length * 19 + 40)
      trVue.gemmes.forEach((g, i) => {
        let yy = haut + 13 + i * 19 - de
        p.ecrire(1, 11, g.nom + ' · ' + g.forme, x + 5, yy, A.OR)
        p.ecrire(0, 11, p.court(0, 11, g.lieu, a.l - 154), x + 148, yy, A.CRAIE)
      })
      let fin = haut + 14 + trVue.gemmes.length * 19 - de
      p.ecrire(0, 10, 'Enclume : outil en main, gemme en seconde main. Videz cette main pour la retirer.', x + 5, fin, A.DOUX)
      p.ecrire(0, 10, 'Pour rappeler les absentes, gardez seulement un silex en seconde main.', x + 5, fin + 14, A.DOUX)
      a.finDefiler()
      return
    }
  }
  let lignes = trVue.pages[trVolet], niveau = trNiveaux(lignes)
  let grille = Math.round(a.l * .644), fiche = x + grille + 12, fl = a.l - grille - 12
  let margeHaut = deuxRangs ? 60 : 34
  let haut = y + margeHaut, h = a.h - margeHaut - pied - (pied ? 6 : 0)
  if (niveau) p.ecrire(0, 9.7, p.court(0, 9.7, niveau, grille), x, haut + 10, A.DOUX)
  let gy = haut + (niveau ? 16 : 0), gh = h - (gy - haut), w = (grille - 7) / 2
  let rangees = Math.ceil(lignes.length / 2), ecart = 7
  let hauteurCarte = Math.max(51, (gh - ecart * (rangees - 1)) / rangees)
  let pas = hauteurCarte + ecart, totalCartes = pas * rangees - ecart
  let de = a.defiler('tr_cartes_' + trVolet, x, gy, grille, gh, totalCartes)
  lignes.forEach((q, i) => {
    let cy = gy + Math.floor(i / 2) * pas - de
    if (cy + hauteurCarte > gy && cy < gy + gh) trCarte(a, p, q, x + (i % 2) * (w + 7), cy, w, hauteurCarte)
  })
  a.finDefiler()
  if (note) {
    let lignesNote = p.lignes(1, 9.7, note, fl - 12, 2)
    h -= 6 + lignesNote.length * 11
    lignesNote.forEach((s, i) => p.ecrire(1, 9.7, p.court(1, 9.7, s, fl - 12), fiche + 6, haut + h + 13 + 11 * i, A.OR))
  }
  trDetail(a, p, trVue.lignes[trLigne], fiche, haut, fl, h)
}

if (typeof Platform != 'undefined' && Platform.isLoaded('creux_ecrans')) {
  trAppli = Java.loadClass('fr.creux.ecrans.Appli')
  trAppli.montrer('triomphes', false)
  trAppli.page('triomphes', trDessiner)
  NetworkEvents.dataReceived('creux_triomphes', event => trRecevoir(String(event.data.getString('bareme')), String(event.data.getString('etat'))))
  NetworkEvents.dataReceived('creux_triomphe_moment', event => trAnnoncer(event.data))
  NetworkEvents.dataReceived('creux_triomphe_note', event => trRecevoirNote(String(event.data.getString('texte'))))
  ClientEvents.loggedOut(() => { trBareme = null; trAvisLu = false; trFermer() })
}
