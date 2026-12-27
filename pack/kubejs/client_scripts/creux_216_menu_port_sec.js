// Menu « Port-Sec » (touche P). L'application est dans le mod creux_ecrans ; ce script dit ce que mène chaque onglet
// et transmet ce que le serveur envoie. Aucune règle du jeu modifiée.
// Un autre script prend un onglet en posant sa fonction : CREUX_UI.entrees.carte ou CREUX_UI.entrees.competences.
const $PsAppli = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null // sans lui : pas de menu, mais psGarde sert à d'autres
const $PsKeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')

let psToucheVue = null
let psErreurs = {}
let psChasse = { recu: false, attaques: 0, zones: [], boss: [] }

function psGarde(nom, fn) {
  try { return fn() } catch (err) { if (!psErreurs[nom]) { psErreurs[nom] = true; console.error('[Port-Sec] ' + nom + ' : ' + err) } }
}
/** Aucun écran, ou seulement notre application : un script peut ouvrir le sien. */
function psLibre() { return !Client.screen || !!$PsAppli && Client.screen instanceof $PsAppli }

// ---- Ce que le serveur envoie ----
NetworkEvents.dataReceived('creux_chasse', event => {
  psGarde('chasse', () => {
    let d = event.data
    let zones = [], nz = Math.max(0, Math.min(8, d.getInt('zones')))
    for (let i = 0; i < nz; i++) {
      let etat = d.getInt('ze' + i)
      zones.push({ etat: etat, nom: etat > 0 ? String(d.getString('zn' + i)) : '' })
    }
    let boss = [], nb = Math.max(0, Math.min(12, d.getInt('boss')))
    for (let i = 0; i < nb; i++) {
      let etat = d.getInt('be' + i)
      if (!etat) { boss.push({ etat: 0 }); continue }
      let cle = String(d.getString('bp' + i))
      boss.push({ cle: /^[a-z0-9_-]+$/.test(cle) ? cle : '', choix: d.getBoolean('bc' + i), gain: String(d.getString('bg' + i)), etat: etat, nom: etat > 0 ? String(d.getString('bn' + i)) : '', fois: etat >= 2 ? Math.max(1, d.getInt('bf' + i)) : 0, ico: etat > 0 ? String(d.getString('bi' + i)) : '' })
    }
    psChasse = { recu: true, courbe: d.getBoolean('courbe'), cran: d.getInt('cran'), serie: d.getInt('serie'), attaques: Math.max(0, d.getInt('attaques')), zones: zones, boss: boss }
  })
})
NetworkEvents.dataReceived('creux_maintenant', event => {
  if ($PsAppli) psGarde('maintenant', () => {
    let d = event.data
    $PsAppli.maintenant(String(d.getString('texte')), String(d.getString('genre')), d.getInt('bourse'))
    if ('reserve' in $PsAppli) $PsAppli.reserve(d.getInt('reserve'))
  })
})
function psDemander() {
  if (!$PsAppli || !Client.player) return
  Client.player.sendData('creux_chasse_demande', {})
  Client.player.sendData('creux_maintenant_demande', {})
}

// ---- La touche ----
function psTrouverTouche(mots) {
  let trouve = null
  Client.options.keyMappings.forEach(k => {
    if (trouve) return
    let nom = String(k.getName()).toLowerCase()
    for (let i = 0; i < mots.length; i++) if (nom.indexOf(mots[i]) >= 0) { trouve = k; return }
  })
  return trouve
}
function psTouche() {
  if (!psToucheVue) Client.options.keyMappings.forEach(k => { if (String(k.getName()) == 'key.kubejs.port_sec') psToucheVue = k })
  return psToucheVue
}
// Les interactions sociales du jeu tiennent aussi P d'origine.
// Tant qu'elles partagent notre touche, on les tait à l'appui ; les réglages du joueur restent intacts.
// Si le joueur a mis autre chose sur cette touche, c'est Port-Sec qui s'efface.
const PS_MUETS = ['key.socialInteractions', 'key.pmmo.openMenu']
NativeEvents.onEvent('highest', Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$Key'), e => {
  if (!$PsAppli || e.getAction() == 0 || !Client.player || Client.screen) return
  psGarde('partage', () => {
    let t = psTouche()
    if (!t || !t.isDown() || !t.matches(e.getKey(), e.getScanCode())) return
    let cede = false
    Client.options.keyMappings.forEach(k => {
      if (k == t || !k.isDown() || !k.matches(e.getKey(), e.getScanCode())) return
      if (PS_MUETS.indexOf(String(k.getName())) < 0) { cede = true; return }
      k.setDown(false)
      while (k.consumeClick()) {}
    })
    if (cede) while (t.consumeClick()) {}
  })
})
let psArrivee = 0
ClientEvents.tick(() => {
  if (!Client.player) { psArrivee = 0; return }
  // Demandé une fois à l'arrivée : la première ouverture a déjà sa phrase et sa bourse.
  psArrivee++
  // Avant le premier appui : creux_ecrans écoute lui-même les touches des pages, et n'ouvre que celles qu'il connaît.
  if (psArrivee == 1) psGarde('brancher', psBrancher)
  if (psArrivee == 60) psGarde('arrivee', psDemander)
})
function psOuvrir() {
  if (!$PsAppli) return
  psBrancher()
  $PsAppli.ouvrir()
}

// ---- Où mène chaque onglet ----
function psQuetes() { Java.loadClass('dev.ftb.mods.ftbquests.client.ClientQuestFile').openBookToQuestObject(0) }
// getOrOpenFullscreenMap refuse de s'ouvrir par-dessus un autre écran.
function psCarteDuPays() { Java.loadClass('journeymap.client.ui.UIManager').INSTANCE.open(Java.loadClass('journeymap.client.ui.fullscreen.Fullscreen')) }
function psProjets() { if (Client.player && Client.player.connection) Client.player.connection.sendCommand('projets') }
// L'écurie du mod ne s'ouvre que par sa touche, et seulement depuis le jeu.
function psEcurie() {
  let km = psTrouverTouche(['icys-better-horses.manage'])
  if (!km || km.isUnbound()) return
  $PsKeyMapping.click(km.getKey())
}

let psBranche = false
function psBrancher() {
  if (!$PsAppli) return
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null, e = ui ? ui.entrees : {}
  $PsAppli.entree('carte', e.carte || (Platform.isLoaded('journeymap') ? psCarteDuPays : null))
  if (e.competences) $PsAppli.entree('competences', e.competences)
  if (ui) $PsAppli.affichage(ui.taille(), n => ui.definirTaille(n), oui => ui.definirReduit(oui, true))
  if (psBranche) return
  // creux_pratiques retire les touches de Project MMO : son glossaire complet ne s'ouvre plus que d'ici.
  if (Platform.isLoaded('pmmo')) $PsAppli.action('glossaire', 'Expérience, dans le détail', 'Ouvrir', () => psGarde('glossaire', () => Client.setScreen(new (Java.loadClass('harmonised.pmmo.client.gui.glossary.GlossaryLoadingScreen'))(null))))
  // Montré seulement si un script dessine cette ligne et l'a dit : CREUX_UI.ligneProjet = true.
  if (ui && ui.ligneProjet) $PsAppli.interrupteur('ligne_projet', 'Ligne de projet', () => ui.reglage('ligne_projet', 'non') == 'oui', oui => ui.definirReglage('ligne_projet', oui ? 'oui' : 'non'))
  psBranche = true
  $PsAppli.demande(() => { psBrancher(); psDemander() })
  if (Platform.isLoaded('ftbquests')) $PsAppli.entree('quetes', psQuetes)
  $PsAppli.entree('ville', psProjets)
  $PsAppli.page('combats', psPageCombats)
  if (Platform.isLoaded('icys_better_horses')) $PsAppli.ecurie(psEcurie)
}

// ---- La page des combats ----
/** Une icône de sept points de CREUX_UI, dans l'application. */
function psIcone(p, nom, x, y, couleur, pas) {
  pas = pas || 1.34
  let grille = typeof CREUX_UI != 'undefined' && CREUX_UI.ICONES[nom]
  if (grille) grille.forEach((ligne, j) => { for (let i = 0; i < ligne.length; i++) if (ligne.charAt(i) == '#') p.aplat(x + i * pas, y + j * pas, pas, pas, couleur) })
}
// Silhouette unique, sans requête d'image, même si un paquet erroné contenait une clé.
function psInconnu(a, p, x, y, l, h) {
  let A = $PsAppli, cx = x + l / 2, cy = y + h / 2, k = Math.min(2.45, h / 34)
  a.bois(x, y, l, h, false)
  let bande = (n, demi, haut) => p.aplat(cx - demi * k, cy + n * k, 2 * demi * k, haut * k, A.CREUX)
  bande(-10, 2, 1); bande(-9, 3, 1); bande(-8, 4, 4); bande(-4, 3, 1)
  bande(-3, 4, 1); bande(-2, 5, 1); bande(-1, 6, 1); bande(0, 7, 2)
  p.centrer(3, 8.5 * k, '?', cx, cy - 4 * k, A.DOUX)
  p.centrer(1, A.CORPS, 'À découvrir', cx, cy + 2 * k + 9, A.DOUX)
}
function psChef(a, p, b, x, y, l, h) {
  let A = $PsAppli
  if (!b.etat) { psInconnu(a, p, x, y, l, h); return }
  a.papier(x, y, l, h)
  let portrait = b.cle ? A.portraitChasse(b.cle) : null
  let etat = b.etat < 2 ? 'Rencontré' : b.fois > 1 ? 'Vaincu ×' + b.fois : 'Vaincu'
  let grand = h >= 110 && l >= 140, marge = grand ? A.MARGE : 6
  let X = x + marge, w = l - marge * 2, bas = y + h
  if (grand) {
    let haut = h - 80
    if (portrait) {
      // Photos des grands chefs en 16:9. Recadrer au centre sans étirer le corps.
      let r = l / haut * 9 / 16, u = Math.max(0, (1 - r) / 2), v = Math.max(0, (1 - 1/r) / 2)
      p.portrait(portrait, x, y, l, haut, 5, u, v, 1-u, 1-v)
    } else {
      p.pave(x + 4, y + 4, l - 8, haut - 4, 4, A.BOIS)
      psIcone(p, b.ico, x + l / 2 - 15, y + haut / 2 - 13, A.OR, 4.3)
    }
    let largeur = p.largeur(1, 10, etat)
    let separe = p.largeur(3, 15, b.nom) + largeur + 20 > w
    p.ecrire(3, 15, p.court(3, 15, b.nom, w), X, bas - (separe ? 63 : 58), A.ENCRE)
    let droite = x + l - marge, ligne = bas - (separe ? 50 : 59)
    psIcone(p, b.ico, droite - largeur - 13, ligne - 8, A.BRUN_FONCE)
    p.droite(1, 10, etat, droite, ligne, A.BRUN_FONCE)
    p.aplat(X, bas - 45, w, .7, A.FILET)
    if (b.choix) p.ecrire(1, 10, 'Un choix par joueur', X, bas - 32, A.ENCRE)
    if (b.gain) {
      let gain = p.lignes(0, A.CORPS, b.gain, w, 2)
      for (let j = 0; j < gain.size(); j++) p.ecrire(0, A.CORPS, gain.get(j), X, bas - 19 + 11 * j, A.ENCRE_DOUCE)
    }
    return
  }
  // Lots de 5 à 12 grands chefs. La ligne d'état et l'icône ont toujours leur place.
  let cote = portrait && w >= 114 ? Math.min(h - 12, 42) : 0
  if (cote) { p.imageRonde(portrait, X, y + (h - cote * 9 / 16) / 2, cote, cote * 9 / 16, 3); X += cote + 4; w -= cote + 4 }
  let lignes = p.lignes(2, 10.7, b.nom, w, 2)
  for (let j = 0; j < lignes.size(); j++) p.ecrire(2, 10.7, lignes.get(j), X, y + h/2 - 4 + (j - (lignes.size()-1)/2) * 12, A.ENCRE)
  psIcone(p, b.ico, X, bas - 18, A.BRUN_FONCE)
  p.ecrire(1, A.NOTE, p.court(1, A.NOTE, etat, w - 13), X + 13, bas - 10, A.BRUN_FONCE)
}
const PS_PALIERS = [1, 3, 5, 8, 12]
const psPageCombats = (a, p) => {
  let A = $PsAppli, l = a.l, x = a.x, y = a.y, c = psChasse
  let marge = A.MARGE, ecart = A.GOUTTIERE, w = (l - ecart) / 2, utile = w - 2 * marge
  // Attaques repoussées
  a.papier(x, y, w, 92)
  p.ecrire(2, 10.7, 'Attaques repoussées', x + marge, y + 22, A.ENCRE)
  p.ecrire(3, 32, String(c.attaques), x + marge, y + 56, A.BRUN_FONCE)
  let suivant = PS_PALIERS.filter(n => n > c.attaques)[0]
  if (c.courbe) {
    p.droite(1, 10, 'Cran ' + c.cran, x + w - marge, y + 42, A.BRUN_FONCE)
    p.droite(0, 9.3, 'Série parfaite · ' + c.serie, x + w - marge, y + 56, A.ENCRE_DOUCE)
  } else if (suivant) p.droite(0, 9.3, 'Prochain palier : ' + suivant, x + w - marge, y + 54, A.ENCRE_DOUCE)
  let seuils = c.courbe ? [1, 2, 3, 4] : PS_PALIERS, valeur = c.courbe ? c.serie : c.attaques
  let k = (utile - (seuils.length - 1) * A.INTERVALLE) / seuils.length
  seuils.forEach((n, i) => p.pave(x + marge + i * (k + A.INTERVALLE), y + 71, k, 6, 3, valeur >= n ? A.BRUN : A.VIDE))
  // Zones
  let zx = x + w + ecart, nz = c.zones.length || 3, zl = (utile - (nz - 1) * A.INTERVALLE) / nz
  a.papier(zx, y, w, 92)
  p.ecrire(2, 10.7, 'Zones reprises', zx + marge, y + 22, A.ENCRE)
  p.droite(1, 10.7, c.zones.filter(z => z.etat == 2).length + ' sur ' + nz, zx + w - marge, y + 22, A.BRUN_FONCE)
  for (let i = 0; i < nz; i++) {
    let z = c.zones[i] || { etat: 0, nom: '' }, bx = zx + marge + i * (zl + A.INTERVALLE)
    p.pave(bx, y + 34, zl, 43, 4, z.etat == 2 ? A.BRUN_FONCE : z.etat == 1 ? A.BOIS : A.CASE)
    if (!z.etat) p.contour(bx, y + 34, zl, 43, 4, 1, A.ENCRE_DOUCE)
    let lignes = p.lignes(1, 9, z.nom || (typeof cqPays != 'undefined' && cqPays && cqPays.noms[i]) || '?', zl - 8, 2) // la carte les nomme déjà : rien à cacher
    for (let j = 0; j < lignes.size(); j++) p.centrer(1, 9, lignes.get(j), bx + zl / 2, y + 55.5 + (j - (lignes.size() - 1) / 2) * 11, z.etat ? A.CRAIE : A.ENCRE_DOUCE)
  }
  // Boss
  // Le volet « Zones à prendre » est juste à côté : le bouton ne sert que sans lui.
  let bouton = !A.visible('conquete') && typeof cqOuvrir == 'function' && typeof cqPays != 'undefined' && !!cqPays
  let by = y + 92 + ecart, bh = a.h - 92 - ecart - (bouton ? A.PRINCIPAL + ecart : 0), n = c.boss.length, col = n > 4 ? Math.ceil(n / 2) : Math.max(1, n), rangs = n > 4 ? 2 : 1
  let bw = (l - (col - 1) * ecart) / col, hh = (bh - (rangs - 1) * ecart) / rangs
  if (!n) p.centrer(0, 10.7, c.recu ? 'Aucune piste pour l’instant' : '…', x + l / 2, by + bh / 2, A.DOUX)
  c.boss.forEach((b, i) => {
    let rang = Math.floor(i / col), manque = Math.max(0, (rang + 1) * col - n)
    let X = x + (i % col + manque / 2) * (bw + ecart), Y = by + rang * (hh + ecart)
    if (A.ILLUSTRE) { psChef(a, p, b, X, Y, bw, hh); return }
    a.bois(X, Y, bw, hh, b.etat >= 2)
    if (b.etat == 0) { p.centrer(3, 24, '?', X + bw / 2, Y + hh / 2 - 6, A.ETEINT); p.centrer(0, 10, 'À découvrir', X + bw / 2, Y + hh / 2 + 16, $PsAppli.DOUX); return }
    let lignes = p.lignes(2, 10.7, b.nom, bw - 14, 2)
    for (let j = 0; j < lignes.size(); j++) p.centrer(2, 10.7, lignes.get(j), X + bw / 2, Y + hh / 2 - 8 + (j - (lignes.size() - 1) / 2) * 13, b.etat >= 2 ? A.OR : A.CRAIE)
    let mot = b.etat < 2 ? 'Rencontré' : b.fois > 1 ? 'Vaincu ' + b.fois + ' fois' : 'Vaincu'
    if (b.etat >= 2 && b.fois > 1 && p.largeur(0, A.NOTE, mot) > bw - 21) mot = 'Vaincu ×' + b.fois
    mot = p.court(0, A.NOTE, mot, bw - 21)
    let mx = X + (bw - p.largeur(0, A.NOTE, mot) + 13) / 2
    psIcone(p, b.ico, mx - 13, Y + hh - 18.7, b.etat >= 2 ? A.OR : A.DOUX)
    p.ecrire(0, 9, mot, mx, Y + hh - 11.3, A.DOUX)
  })
  if (bouton) a.bouton('conquete', x + (l - 160) / 2, y + a.h - A.PRINCIPAL, 160, A.PRINCIPAL, 'Reprendre le pays', A.STYLE_LAITON, null, true, () => cqOuvrir())
}
