// Deux pages de l'application de Port-Sec (creux_ecrans) : « Mon profil » et « Le groupe » (D-132, D-140).
// Tout vient du serveur (creux_239_fiches.js) ; ces pages ne calculent aucun niveau.
// Dessinées aussi hors du jeu par scripts/maquette_fiches.mjs : elles ne touchent au jeu que par FP_JEU.

// ---- Ce qui dépend du jeu ----
let FP_JEU = null, FP_PROFIL = null, fpErreurTete = false, fpWiki = null
if (typeof Platform != 'undefined' && Platform.isLoaded('creux_ecrans')) {
  FP_PROFIL = Java.loadClass('net.minecraft.core.component.DataComponents').PROFILE
  // Le wiki sait ouvrir une recette depuis la 0.5.10 ; avant, Rhino lève une erreur ici et la ligne « Votre équipement » se lit sans se cliquer.
  try {
    if (Platform.isLoaded('creux_wiki')) fpWiki = Java.loadClass('fr.creux.wiki.Wiki')
    if (fpWiki && typeof fpWiki['ouvrir(java.lang.String)'] != 'function') fpWiki = null
  } catch (err) { fpWiki = null; console.warn('[fiches] wiki : ' + err) }
  FP_JEU = {
    A: Java.loadClass('fr.creux.ecrans.Appli'),
    moi: () => Client.player,
    choisir: (type, valeur) => { if (Client.player) Client.player.sendData('creux_niveau_choix', { type: type, valeur: valeur }) },
    portrait: () => { let v = fpVisage(); if (Client.player) Client.player.sendData('creux_niveau_choix', { type: 'portrait', valeur: v.points, defaut: v.defaut }) },
    demander: () => { if (Client.player) Client.player.sendData('creux_fiches_demande', {}) },
    espece: id => String(Text.translate('entity.' + id.replace(':', '.')).getString()),
    // Noms, objets et nombre de compétences viennent de leur propre page : ici, rien à changer quand il s'en ajoute.
    pratiques: () => typeof CP_PRATIQUES == 'undefined' ? [] : CP_PRATIQUES.map((q, i) => ({ nom: q.nom, objet: q.objet, niveau: cpEtats[i] ? cpEtats[i].niveau : 0 })),
    coeurs: () => Client.player.getMaxHealth() / 2,
    wiki: () => !!fpWiki,
    lien: l => fpWiki['ouvrir(java.lang.String)'](l),
    forge: () => { Java.loadClass('fr.creux.ecrans.Navigation').quitter(); if (Client.player) Client.player.sendData('creux_conseil_forge', {}) },
    // Le jeu a cherché l'apparence et n'en a pas trouvé : on montre l'initiale. Pendant la recherche, la tête ordinaire.
    sansVisage: tete => {
      try { let r = tete.get(FP_PROFIL); return !!r && r.isResolved() && !r.gameProfile().getProperties().containsKey('textures') }
      catch (err) { if (!fpErreurTete) { fpErreurTete = true; console.error('[fiches] tête : ' + err) } return false }
    }
  }
}
let fpDonnees = null, fpDemandeA = 0, fpTri = { cle: 'nom', sens: 1 }, fpTetes = {}, fpOuverte = 0, fpNote = '', fpVueA = 0 // fpOuverte : niveau de la récompense dont on voit les choix

function fpCouleur(c) { return parseInt(c, 16) | 0xff000000 }
// Un ton assez sombre pour se lire sur le papier.
function fpSombre(c) { let v = parseInt(c, 16), k = d => Math.round((v >> d & 255) * 0.5) << d; return k(16) | k(8) | k(0) | 0xff000000 }
function fpNombre(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') }
function fpDuree(m) { return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60 < 10 ? '0' : '') + m % 60 : '') }
function fpLoin(m) { return m < 1000 ? m + ' m' : (m < 100000 ? (m / 1000).toFixed(1).replace('.', ',') : fpNombre(m / 1000)) + ' km' }
const FP_ACCIDENTS = { fall: 'Chute', drown: 'Noyade', lava: 'Lave', inFire: 'Feu', onFire: 'Feu', starve: 'Faim', outOfWorld: 'Vide' }
function fpCause(c) {
  if (!c) return ''
  if (c.g) return FP_ACCIDENTS[c.g] || ''
  if (c.t == 'minecraft:player') return 'Un ami'
  return c.t.indexOf('easy_npc:') == 0 ? 'Un soldat' : FP_JEU.espece(c.t)
}
// Une page ouverte se tient à jour ; le serveur ne répond pas plus d'une fois toutes les 2 s.
function fpActualiser() {
  let t = Date.now()
  if (t - fpDemandeA < (fpDonnees ? 5000 : 2200)) return
  fpDemandeA = t
  FP_JEU.demander()
}
function fpAttente(a, p) {
  fpActualiser()
  if (fpDonnees) return false
  p.centrer(2, 14, '…', a.x + a.l / 2, a.y + a.h / 2, FP_JEU.A.DOUX)
  return true
}

// ---- Mon profil ----
let fpTitresOuverts = false
const FP_SOURCES = { monstres: 'Monstre', boss: 'Boss', zones: 'Zone', attaques: 'Attaque repoussée', quetes: 'Quête', recolte: 'Récolte', construction: 'Construction', livraisons: 'Livraison', exploration: 'Découverte' }
const fpProfil = (a, p) => {
  // Une page rouverte repart des compétences, pas du dernier choix.
  let vue = Date.now()
  if (vue - fpVueA > 600) { fpOuverte = 0; fpNote = '' }
  fpVueA = vue
  if (fpAttente(a, p)) return
  let A = FP_JEU.A, m = fpDonnees.moi, x = a.x, y = a.y, g = 196, e = 9, X = x + g + e, l = a.l - g - e
  let h1 = Math.round(a.h * 0.35), h3 = Math.round(a.h * 0.29), h2 = a.h - h1 - h3 - 2 * e
  if (!m) { p.centrer(2, 14, 'Pas encore ouvert', x + a.l / 2, y + a.h / 2, A.DOUX); return }
  // Le personnage, avec ce qu'il porte
  a.bois(x, y, g, a.h, false)
  p.lueur(x + g / 2, y + a.h * 0.52, g * 0.48, a.h * 0.42, 0xff76502f | 0)
  p.ecrire(3, 17, p.court(3, 17, m.nom, g - 26), x + 13, y + 26, m.couleur ? fpCouleur(m.couleur) : A.CRAIE)
  let sous = [m.titre, m.voie].filter(t => t).join(' · ')
  if (sous) p.ecrire(0, 9.7, p.court(0, 9.7, sous, g - 26), x + 13, y + 40, A.DOUX)
  p.lueur(x + g / 2, y + a.h - 38, g * 0.3, 10, 0xb0000000 | 0)
  p.pose(FP_JEU.moi(), x + g / 2, y + a.h - 38, a.h * 0.285, 28, 8, x + 1, y + 44, g - 2, a.h - 72)
  if (m.equipement) fpEquipement(a, p, m.equipement, x + 8, y + 46, g - 16)
  let c = FP_JEU.coeurs(), titres = m.titres && m.titres.length
  if (titres) {
    a.bouton('fp_titres', x + 9, y + a.h - 22, g - 18, 18, fpTitresOuverts ? 'Fermer les titres' : 'Titres gagnés',
      A.STYLE_SOMBRE, null, true, () => { fpTitresOuverts = !fpTitresOuverts; fpOuverte = 0 })
  }
  p.centrer(1, 10.7, (c % 1 ? Math.floor(c) + ',5' : c) + ' cœurs', x + g / 2, y + a.h - (titres ? 30 : 15), A.OR)
  // Le niveau et sa barre
  a.papier(X, y, l, h1)
  // Sans gain récent, le bloc se centre dans sa carte.
  let recents = m.derniers.length > 0, dy = recents ? 0 : 13
  let fin = p.ecrire(3, 26, 'Niveau ' + m.niv, X + 15, y + 34 + dy, A.ENCRE)
  if (m.niv >= m.echelle) p.ecrire(0, 9.7, 'Au maximum', fin + 10, y + 33 + dy, A.ENCRE_DOUCE)
  else p.droite(0, 10.7, fpNombre(m.xp) + ' sur ' + fpNombre(m.besoin), X + l - 15, y + 33 + dy, A.ENCRE_DOUCE)
  p.jauge(X + 15, y + 46 + dy, l - 30, 7, p.suivre('fp_xp', m.niv >= m.echelle ? 1 : m.xp / m.besoin, 0.5), A.VIDE, A.BRUN)
  let gx = X + 15
  if (recents) gx = p.ecrire(1, 9.7, 'Derniers gains', gx, y + h1 - 13, A.ENCRE_DOUCE) + 14
  m.derniers.forEach(d => {
    let t = (FP_SOURCES[d[0]] || '') + ' ', w = p.largeur(0, 9.7, t) + p.largeur(1, 9.7, '+' + d[1]) + 16
    if (gx + w > X + l) return
    p.ecrire(1, 9.7, '+' + d[1], p.ecrire(0, 9.7, t, gx, y + h1 - 13, A.ENCRE_DOUCE), y + h1 - 13, A.BRUN_FONCE)
    gx += w
  })
  // Les récompenses, le long du chemin
  let y2 = y + h1 + e, r = m.recompenses, sx = X + 30, sl = l - 60, lieu = n => sx + sl * (n - 1) / (m.echelle - 1), ly = y2 + h2 * 0.62
  a.papier(X, y2, l, h2)
  let acquis = q => q.n <= (q.type ? Math.max(m.niv, m.profil_max || 0) : m.niv)
  let suivante = r.find(q => !acquis(q))
  p.ecrire(2, 10.7, 'Récompenses', X + 15, y2 + 20, A.ENCRE)
  if (fpNote) p.droite(0, 9.7, fpNote, X + l - 15, y2 + 20, A.BRUN_FONCE)
  else if (suivante) p.droite(0, 9.7, 'Prochaine : ' + suivante.nom + ', niveau ' + suivante.n, X + l - 15, y2 + 20, A.ENCRE_DOUCE)
  p.pave(sx, ly - 1.5, sl, 3, 1.5, A.VIDE)
  p.pave(sx, ly - 1.5, Math.max(3, lieu(m.niv + (m.niv < m.echelle ? m.xp / m.besoin : 0)) - sx), 3, 1.5, A.BRUN)
  r.forEach(q => {
    let eu = acquis(q), la = q == suivante, k = 9.5, qx = lieu(q.n)
    // Gagnée et à choisir : elle s'ouvre d'un clic.
    let vise = eu && q.type && a.zone('fp_rec' + q.n, qx - k, ly - k, 2 * k, 2 * k, () => { fpNote = ''; fpTitresOuverts = false; if (q.type == 'tenue') FP_JEU.choisir('tenue', ''); else fpOuverte = fpOuverte == q.n ? 0 : q.n })
    if (vise || eu && fpOuverte == q.n) p.contour(qx - k - 2.5, ly - k - 2.5, 2 * k + 5, 2 * k + 5, k + 2.5, 1.2, A.BRUN_FONCE)
    p.pave(qx - k, ly - k, 2 * k, 2 * k, k, eu ? A.BRUN : la ? A.CLAIR : A.CASE)
    p.contour(qx - k, ly - k, 2 * k, 2 * k, k, 1.2, eu || la ? A.BRUN : A.FILET)
    if (q.objet) p.objet(A.objet(q.objet), qx - 5.5, ly - 5.5, 11)
    else fpCoeur(p, qx, ly, eu ? A.CLAIR : la ? A.BRUN : A.FILET)
    p.centrer(1, 9, String(q.n), qx, ly + 17, eu || la ? A.ENCRE : A.ENCRE_DOUCE)
  })
  let y3 = y2 + h2 + e, ouverte = r.filter(q => q.n == fpOuverte && (q.choix || q.type == 'portrait'))[0]
  if (ouverte && ouverte.type == 'portrait') { fpPortrait(a, p, m, X, y3, l, h3); return }
  if (ouverte) { fpChoix(a, p, m, ouverte, X, y3, l, h3); return }
  if (fpTitresOuverts && m.titres && m.titres.length) { fpTitres(a, p, m, X, y3, l, h3); return }
  // Les compétences, en résumé
  let etats = FP_JEU.pratiques(), w = (l - (etats.length - 1) * 6) / etats.length, pas = Math.min(10.5, (w - 8) / 5)
  etats.forEach((q, i) => {
    let bx = X + i * (w + 6), v = a.zone('fp_pratique' + i, bx, y3, w, h3, () => a.aller('competences'))
    a.bois(bx, y3, w, h3, v)
    p.objet(A.objet(q.objet), bx + w / 2 - 12, y3 + 9, 24)
    p.centrer(2, Math.min(10, 10 * (w - 5) / p.largeur(2, 10, q.nom)), q.nom, bx + w / 2, y3 + h3 - 29, v ? A.OR : A.CRAIE)
    for (let j = 0; j < 5; j++) p.pave(bx + w / 2 - pas * 2.5 + j * pas + 0.75, y3 + h3 - 15, pas - 1.5, 4, 2, j < q.niveau ? A.LAITON : A.CREUX)
  })
}
// Titres gagnés aux Triomphes : le profil reçu confirme le titre porté.
function fpTitres(a, p, m, x, y, l, h) {
  let A = FP_JEU.A, pas = 22
  a.papier(x, y, l, h)
  let X = x + 10, L = l - 20, haut = y + 6
  let de = a.defiler('fp_titre_', X, haut, L, h - 12, m.titres.length * pas)
  m.titres.forEach((nom, i) => {
    let Y = haut + i * pas - de, porte = m.titre == nom, action = porte ? 'Retirer' : 'Porter'
    if (Y + 20 <= haut || Y >= y + h - 6) return
    p.ecrire(1, 10.7, p.court(1, 10.7, nom, L - 61), X, Y + 13, A.ENCRE)
    a.bouton('fp_titre_' + i, X + L - 54, Y, 54, 19, action,
      porte ? A.STYLE_LAITON : A.STYLE_PAPIER, null, true, () => FP_JEU.choisir('titre', porte ? '' : nom))
  })
}
// Les choix d'une récompense, à la place des compétences. Un clic sur ce qu'on porte le retire.
// Le conseil d'équipement du serveur (conseilProfil) : une icône, deux lignes, sous le nom et au-dessus de la tête.
function fpSuite(q) {
  if (q.clic == 'forge') return () => FP_JEU.forge()
  let sorte = q.clic == 'recette' ? 'recette:' : q.clic == 'trouver' ? 'ressource:' : ''
  return sorte && q.cible && FP_JEU.wiki() ? () => FP_JEU.lien(sorte + q.cible) : null
}
function fpEquipement(a, p, q, x, y, l) {
  let A = FP_JEU.A, suite = fpSuite(q)
  if (suite) {
    let vise = a.zone('fp_equipement', x, y, l, 29, suite)
    p.pave(x, y, l, 29, 4, vise ? A.BOIS_VISE : A.CREUX)
    p.contour(x, y, l, 29, 4, 0.7, vise ? A.LAITON : A.BORD)
  }
  if (q.objet) p.objet(A.objet(q.objet), x + 6, y + 6.5, 16)
  p.ecrire(2, 10.7, p.court(2, 10.7, q.titre || '', l - 34), x + 28, y + 12, A.CRAIE)
  p.ecrire(0, 9.7, p.court(0, 9.7, q.etape || '', l - 34), x + 28, y + 24, A.DOUX)
}
function fpChoix(a, p, m, q, X, y, l, h) {
  let A = FP_JEU.A, w = (l - (q.choix.length - 1) * 6) / q.choix.length
  q.choix.forEach((c, i) => {
    let couleur = q.type == 'couleur', nom = couleur ? c[0] : c, valeur = couleur ? c[1] : c, porte = m[q.type] == valeur, x = X + i * (w + 6)
    let v = a.zone('fp_choix' + i, x, y, w, h, () => { m[q.type] = porte ? '' : valeur; FP_JEU.choisir(q.type, m[q.type]) })
    a.bois(x, y, w, h, v)
    if (porte) p.contour(x, y, w, h, 5, 1.6, A.OR)
    p.centrer(couleur ? 3 : 2, couleur ? 13 : 10.7, p.court(couleur ? 3 : 2, couleur ? 13 : 10.7, couleur ? m.nom : nom, w - 8), x + w / 2, y + h / 2 - 7, couleur ? fpCouleur(valeur) : A.CRAIE)
    p.centrer(0, 9, porte ? 'Porté' : couleur ? nom : 'Porter', x + w / 2, y + h / 2 + 12, porte ? A.OR : A.DOUX)
  })
}
// Le portrait : seul le bouton agit, pour ne jamais effacer celui du mur d'un clic distrait.
function fpPortrait(a, p, m, x, y, l, h) {
  let A = FP_JEU.A, texte = m.portrait ? 'Reprendre mon portrait' : 'Recevoir mon portrait', w = p.largeur(2, 10.7, texte) + 40
  a.bois(x, y, l, h, false)
  p.centrer(0, 9.7, m.portrait ? 'L’ancien s’efface, même accroché.' : 'À accrocher où vous voulez.', x + l / 2, y + h * 0.27, A.DOUX)
  a.bouton('fp_portrait', x + (l - w) / 2, y + h * 0.46, w, 24, texte, A.STYLE_LAITON, A.objet('minecraft:painting'), true, () => { fpOuverte = 0; FP_JEU.portrait() })
}
// Le buste de face, lu dans l'apparence que le jeu affiche : 16 × 20 points, « ...... » pour un point vide. Rien ne sort du serveur de jeu.
function fpVisage() {
  let image = null
  try {
    let j = Client.player, peau = j.getSkin(), t = Client.getTextureManager().getTexture(peau.texture())
    Java.loadClass('com.mojang.blaze3d.systems.RenderSystem').bindTexture(t.getId())
    image = new (Java.loadClass('com.mojang.blaze3d.platform.NativeImage'))(64, 64, false)
    image.downloadTexture(0, false)
    let points = fpBuste((x, y) => image.getPixelRGBA(x, y), String(peau.model()).toLowerCase() == 'slim')
    return { points: points, defaut: !peau.textureUrl() && j.getGameProfile().getProperties().containsKey('textures') }
  } catch (err) { console.error('[fiches] visage : ' + err); return { points: '', defaut: true } }
  finally { if (image) image.close() }
}
// lire(x, y) rend un point rangé alpha, bleu, vert, rouge. Le corps d'abord, puis ce qui se porte par-dessus.
function fpBuste(lire, fin) {
  let o = [], b = fin ? 3 : 4, g = 4 - b
  ;[[20, 20, 8, 12, 4, 8], [44, 20, b, 12, g, 8], [36, 52, b, 12, 12, 8], [8, 8, 8, 8, 4, 0], [20, 36, 8, 12, 4, 8], [44, 36, b, 12, g, 8], [52, 52, b, 12, 12, 8], [40, 8, 8, 8, 4, 0]].forEach((r, k) => {
    for (let y = 0; y < r[3]; y++) for (let x = 0; x < r[2]; x++) {
      let c = lire(r[0] + x, r[1] + y), a = (c >>> 24) / 255, i = (r[5] + y) * 16 + r[4] + x, q = o[i]
      if (a < 0.1) continue
      if (k < 4 || !q) a = 1
      o[i] = [c & 255, c >> 8 & 255, c >> 16 & 255].map((v, n) => Math.round(q ? q[n] * (1 - a) + v * a : v))
    }
  })
  let s = ''
  for (let i = 0; i < 320; i++) s += o[i] ? o[i].map(v => ('0' + v.toString(16)).slice(-2)).join('') : '......'
  return s
}
// Un petit cœur, sans image : trois pavés par rangée suffisent à cette taille.
function fpCoeur(p, cx, cy, c) {
  ;[[-4, -3, 3], [1, -3, 3], [-5, -2, 10], [-5, -1, 10], [-4, 0, 8], [-3, 1, 6], [-2, 2, 4], [-1, 3, 2]].forEach(q => p.aplat(cx + q[0] * 0.95, cy + q[1] * 0.95 - 0.4, q[2] * 0.95, 0.98, c))
}

// ---- Le groupe ----
const FP_COLONNES = [
  { cle: 'nom', nom: 'Joueur' },
  { cle: 'niv', nom: 'Niveau', dit: f => f.niv ? String(f.niv) : '' },
  { cle: 'temps', nom: 'Temps', dit: f => fpDuree(f.temps) },
  { cle: 'morts', nom: 'Morts', dit: f => fpNombre(f.morts), sous: f => { let c = f.morts ? fpCause(f.cause) : ''; return c ? 'Surtout : ' + c.charAt(0).toLowerCase() + c.slice(1) : '' } },
  { cle: 'monstres', nom: 'Monstres', dit: f => fpNombre(f.monstres) },
  { cle: 'boss', nom: 'Boss', dit: f => fpNombre(f.boss) },
  { cle: 'zones', nom: 'Zones', dit: f => fpNombre(f.zones) },
  { cle: 'blocs', nom: 'Points livrés', dit: f => fpNombre(f.blocs) },
  { cle: 'm', nom: 'Distance', dit: f => fpLoin(f.m) }
]
// Ordre des noms d'abord : la page ne classe personne tant qu'on ne le lui demande pas.
function fpTrier(l) {
  let k = fpTri.cle, s = fpTri.sens
  return l.slice().sort((a, b) => {
    let u = k == 'nom' ? a.nom.toLowerCase() : a[k] || 0, v = k == 'nom' ? b.nom.toLowerCase() : b[k] || 0
    return u == v ? (a.nom < b.nom ? -1 : 1) : (u < v ? -1 : 1) * s
  })
}
// Les trois portraits suivent le tri. Au-delà, on peut feuilleter sans perdre le tableau.
let fpDebut = 0
function fpPortraits(a, p, joueurs) {
  let A = FP_JEU.A, pas = (a.l + A.GOUTTIERE) / 3, w = pas - A.GOUTTIERE
  let h = Math.min(109, a.h - 154), y = a.y, plusieurs = joueurs.length > 3
  if (plusieurs) {
    let fin = Math.floor((joueurs.length - 1) / 3) * 3
    fpDebut = Math.min(fpDebut, fin)
    a.bouton('fp_prec', a.x, y, 80, 20, 'Précédents', A.STYLE_SOMBRE, null, fpDebut > 0, () => { fpDebut -= 3 })
    a.bouton('fp_suiv', a.x + a.l - 80, y, 80, 20, 'Suivants', A.STYLE_SOMBRE, null, fpDebut < fin, () => { fpDebut += 3 })
    p.centrer(1, A.CORPS, (fpDebut + 1) + ' – ' + Math.min(fpDebut + 3, joueurs.length) + ' sur ' + joueurs.length, a.x + a.l/2, y + 10, A.DOUX)
    y += 24
  } else fpDebut = 0
  let vue = joueurs.slice(fpDebut, fpDebut + 3)
  vue.forEach((f, i) => {
    let x = a.x + ((3 - vue.length) / 2 + i) * pas, dx = x + 92, l = w - 102
    a.bois(x, y, w, h, false)
    p.lueur(x + 43, y + h/2, 45, h/2, 0xff76502f | 0)
    // Seules les entités reçues dans ce monde peuvent montrer une tenue fidèle.
    if (!f.ici || !p.tenue(f.u, x + 4, y + 4, 79, h - 8)) {
      if (FP_JEU.sansVisage && FP_JEU.sansVisage(fpTete(f))) p.centrer(3, 26, f.nom.charAt(0).toUpperCase(), x + 43, y + h/2, A.CRAIE)
      else p.objet(fpTete(f), x + 15, y + h/2 - 28, 56)
    }
    let voie = [f.voie, f.niv ? (f.voie ? '' : 'Niveau ') + f.niv : ''].filter(n => n).join(' · ')
    p.ecrire(3, 16, p.court(3, 16, f.nom, l), dx, y + 24, A.CRAIE)
    if (voie) p.ecrire(1, 10.7, p.court(1, 10.7, voie, l), dx, y + 42, A.OR)
    let metier = f.metier && typeof MET_LISTE != 'undefined' && MET_LISTE.filter(m => m[0] == f.metier)[0]
    let bas = metier ? metier[1] + ' · ' + f.rang : !f.ici ? 'Absent' : f.titre
    if (bas) {
      p.aplat(dx, y + 53, l, .7, 0xff8a6a43 | 0)
      if (metier) p.ecrire(0, A.CORPS, 'Meilleur métier', dx, y + 70, A.DOUX)
      p.ecrire(2, 11, p.court(2, 11, bas, l), dx, y + (metier ? 88 : 74), A.CRAIE)
    }
  })
  return y + h + A.GOUTTIERE
}
const fpGroupe = (a, p) => {
  if (fpAttente(a, p)) return
  let A = FP_JEU.A, x = a.x, y = a.y, marge = 12, haut = 30
  let l = fpTrier(fpDonnees.joueurs)
  if (A.ILLUSTRE && l.length) y = fpPortraits(a, p, l)
  let disponible = a.h - (y - a.y)
  let cols = FP_COLONNES.filter(c => c.cle != 'niv' || fpDonnees.joueurs.some(f => f.niv))
  // Chaque colonne à la largeur de son texte le plus long ; le même écart entre toutes.
  let larges = cols.map(c => c.cle == 'nom' ? 150 : fpDonnees.joueurs.reduce((v, f) => Math.max(v, p.largeur(1, 11, c.dit(f)), c.sous ? Math.min(90, p.largeur(0, 9, c.sous(f))) : 0), p.largeur(1, 9.7, c.nom)) + 6)
  let reste = a.l - 2 * marge - larges.reduce((v, w) => v + w, 0)
  if (reste < 0) {
    let pris = Math.min(46, -reste)
    larges[0] -= pris
    reste += pris
    // Garder tous les titres, même quand les compteurs ont beaucoup de chiffres.
    if (reste < 0) {
      let mini = cols.map((c, i) => i ? p.largeur(1, 9.7, c.nom) + 8 : larges[0])
      let budget = a.l - 2 * marge - mini.reduce((v, n) => v + n, 0)
      larges = larges.map((n, i) => mini[i] + Math.max(0, n - mini[i]) * budget / (budget - reste))
    }
  }
  let ecart = Math.max(0, reste / (cols.length - 1))
  larges = larges.map((w, i) => i ? w + ecart : w)
  let ligne = Math.max(38, Math.min(62, (disponible - haut - 8) / Math.max(1, l.length)))
  let vu = Math.min(disponible - haut - 8, ligne * l.length)
  a.papier(x, y, a.l, haut + vu + 8)
  // Les titres trient : un clic, puis l'autre sens.
  let cx = x + marge
  cols.forEach((c, n) => {
    let w = larges[n], tri = fpTri.cle == c.cle, nom = c.cle == 'nom'
    let v = a.zone('fp_tri_' + c.cle, cx - 2, y + 5, w - 2, 20, () => { fpDebut = 0; fpTri = { cle: c.cle, sens: tri ? -fpTri.sens : nom ? 1 : -1 } })
    if (nom) p.ecrire(1, 9.7, c.nom, cx + 2, y + 18.5, tri || v ? A.ENCRE : A.ENCRE_DOUCE)
    else p.droite(1, 9.7, c.nom, cx + w - 6, y + 18.5, tri || v ? A.ENCRE : A.ENCRE_DOUCE)
    if (tri) { let t = p.largeur(1, 9.7, c.nom); p.pave(nom ? cx + 2 : cx + w - 6 - t, y + 22.5, t, 2, 1, A.BRUN) }
    cx += w
  })
  let d = a.defiler('fp_liste', x, y + haut, a.l, vu, ligne * l.length)
  l.forEach((f, i) => {
    let ly = y + haut + i * ligne - d, my = ly + ligne / 2
    p.aplat(x + marge, ly, a.l - 2 * marge, 0.7, A.FILET)
    cx = x + marge
    cols.forEach((c, n) => {
      let w = larges[n]
      if (c.cle == 'nom') {
        if (FP_JEU.sansVisage && FP_JEU.sansVisage(fpTete(f))) {
          p.pave(cx + 3, my - 12, 24, 24, 6, A.BRUN)
          p.centrer(3, 14, f.nom.charAt(0).toUpperCase(), cx + 15, my, A.CLAIR)
        } else p.objet(fpTete(f), cx + 1, my - 14, 28)
        p.ecrire(3, 12.7, p.court(3, 12.7, f.nom, w - 44), cx + 38, my + (f.titre || f.voie || !f.ici ? 0 : 4.5), f.couleur ? fpSombre(f.couleur) : A.ENCRE)
        if (f.titre || f.voie || !f.ici) p.ecrire(0, 9, p.court(0, 9, [f.titre, f.voie, f.ici ? '' : 'Absent'].filter(t => t).join(' · '), w - 44), cx + 38, my + 12, A.ENCRE_DOUCE)
      } else {
        let sous = c.sous ? c.sous(f) : ''
        let police = c.cle == 'niv' ? 3 : 1, corps = c.cle == 'niv' ? 14 : 11, valeur = c.dit(f)
        if (p.largeur(police, corps, valeur) > w - 8) corps = 9
        p.droite(police, corps, p.court(police, corps, valeur, w - 8), cx + w - 6, my + (sous ? 0 : 4), c.cle == 'niv' ? A.BRUN_FONCE : A.ENCRE)
        if (sous) p.droite(0, 9, p.court(0, 9, sous, w - 8), cx + w - 6, my + 11, A.ENCRE_DOUCE)
      }
      cx += w
    })
  })
  a.finDefiler()
}
function fpTete(f) {
  if (!fpTetes[f.u]) fpTetes[f.u] = Item.of('minecraft:player_head[profile="' + f.nom + '"]')
  return fpTetes[f.u]
}

// ---- Branchement ----
if (FP_JEU) {
  NetworkEvents.dataReceived('creux_fiches', event => {
    try { fpDonnees = JSON.parse(String(event.data.getString('json'))); if (event.data.contains('note')) fpNote = String(event.data.getString('note')) } catch (err) { console.error('[fiches] ' + err) }
  })
  NetworkEvents.dataReceived('creux_fiches_etat', event => {
    fpDonnees = null; fpDemandeA = 0; fpOuverte = 0; fpTitresOuverts = false; fpNote = ''
    FP_JEU.A.montrer('profil', event.data.getBoolean('profil')); FP_JEU.A.montrer('groupe', event.data.getBoolean('page'))
  })
  FP_JEU.A.page('profil', fpProfil)
  FP_JEU.A.page('groupe', fpGroupe)
  // Fermé côté serveur : les deux onglets n'existent pas.
  FP_JEU.A.montrer('profil', false); FP_JEU.A.montrer('groupe', false)
  ClientEvents.loggedOut(() => { fpTitresOuverts = false; fpDebut = 0; fpTetes = {}; fpDonnees = null; fpDemandeA = 0; FP_JEU.A.montrer('profil', false); FP_JEU.A.montrer('groupe', false) })
}
