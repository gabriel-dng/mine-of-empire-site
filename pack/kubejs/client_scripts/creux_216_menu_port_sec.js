// Menu « Port-Sec » (touche P). L'application est dans le mod creux_ecrans ; ce script dit ce que mène chaque onglet
// et transmet ce que le serveur envoie. Aucune règle du jeu modifiée.
// Un autre script prend un onglet en posant sa fonction : CREUX_UI.entrees.carte ou CREUX_UI.entrees.competences.
const $PsAppli = Java.loadClass('fr.creux.ecrans.Appli')
const $PsKeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')

let psToucheVue = null
let psErreurs = {}
let psChasse = { recu: false, attaques: 0, zones: [], boss: [] }

function psGarde(nom, fn) {
  try { return fn() } catch (err) { if (!psErreurs[nom]) { psErreurs[nom] = true; console.error('[Port-Sec] ' + nom + ' : ' + err) } }
}
/** Aucun écran, ou seulement notre application : un script peut ouvrir le sien. */
function psLibre() { return !Client.screen || Client.screen instanceof $PsAppli }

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
      boss.push({ etat: etat, nom: etat > 0 ? String(d.getString('bn' + i)) : '', fois: etat >= 2 ? Math.max(1, d.getInt('bf' + i)) : 0 })
    }
    psChasse = { recu: true, attaques: Math.max(0, d.getInt('attaques')), zones: zones, boss: boss }
  })
})
NetworkEvents.dataReceived('creux_maintenant', event => {
  psGarde('maintenant', () => {
    let d = event.data
    $PsAppli.maintenant(String(d.getString('texte')), String(d.getString('genre')), d.getInt('bourse'))
  })
})
function psDemander() {
  if (!Client.player) return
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
  if (e.getAction() == 0 || !Client.player || Client.screen) return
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
  if (++psArrivee == 60) psGarde('arrivee', psDemander)
  let touche = psTouche(), appui = false
  while (touche && touche.consumeClick()) appui = true
  if (appui && !Client.screen) psGarde('ouvrir', psOuvrir)
})
function psOuvrir() {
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
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null, e = ui ? ui.entrees : {}
  $PsAppli.entree('carte', e.carte || (Platform.isLoaded('journeymap') ? psCarteDuPays : null))
  if (e.competences) $PsAppli.entree('competences', e.competences)
  if (ui) $PsAppli.affichage(ui.taille(), n => ui.definirTaille(n), oui => ui.definirReduit(oui, true))
  if (psBranche) return
  // Montré seulement si un script dessine cette ligne et l'a dit : CREUX_UI.ligneProjet = true.
  if (ui && ui.ligneProjet) $PsAppli.interrupteur('ligne_projet', 'Ligne de projet', () => ui.reglage('ligne_projet', 'non') == 'oui', oui => ui.definirReglage('ligne_projet', oui ? 'oui' : 'non'))
  psBranche = true
  $PsAppli.demande(psDemander)
  if (Platform.isLoaded('ftbquests')) $PsAppli.entree('quetes', psQuetes)
  $PsAppli.entree('ville', psProjets)
  $PsAppli.page('combats', psPageCombats)
  if (Platform.isLoaded('icys_better_horses')) $PsAppli.ecurie(psEcurie)
}

// ---- La page des combats ----
const PS_PALIERS = [1, 3, 5, 8, 12]
const psPageCombats = (a, p) => {
  let A = $PsAppli, l = a.l, x = a.x, y = a.y, w = (l - 9.3) / 2, c = psChasse
  // Attaques repoussées
  a.papier(x, y, w, 92)
  p.ecrire(2, 10.7, 'Attaques repoussées', x + 15, y + 22, A.ENCRE)
  p.ecrire(3, 32, String(c.attaques), x + 15, y + 56, A.BRUN_FONCE)
  let suivant = PS_PALIERS.filter(n => n > c.attaques)[0]
  if (suivant) p.droite(0, 9.3, 'Prochain palier : ' + suivant, x + w - 15, y + 54, A.ENCRE_DOUCE)
  let k = (w - 30 - 4 * 5) / 5
  PS_PALIERS.forEach((n, i) => p.pave(x + 15 + i * (k + 5), y + 69, k, 6, 3, c.attaques >= n ? A.BRUN : A.VIDE))
  // Zones
  let zx = x + w + 9.3, nz = c.zones.length || 3, zl = (w - 30 - (nz - 1) * 5) / nz
  a.papier(zx, y, w, 92)
  p.ecrire(2, 10.7, 'Zones reprises', zx + 15, y + 22, A.ENCRE)
  p.droite(1, 10.7, c.zones.filter(z => z.etat == 2).length + ' sur ' + nz, zx + w - 15, y + 22, A.BRUN_FONCE)
  for (let i = 0; i < nz; i++) {
    let z = c.zones[i] || { etat: 0, nom: '' }, bx = zx + 15 + i * (zl + 5)
    p.pave(bx, y + 34, zl, 43, 4, z.etat == 2 ? A.BRUN : z.etat == 1 ? A.BOIS : A.CASE)
    let lignes = p.lignes(1, 9, z.etat ? z.nom : '?', zl - 8, 2)
    for (let j = 0; j < lignes.size(); j++) p.centrer(1, 9, lignes.get(j), bx + zl / 2, y + 55.5 + (j - (lignes.size() - 1) / 2) * 11, z.etat ? A.CRAIE : A.ENCRE_DOUCE)
  }
  // Boss
  let by = y + 101.3, bh = a.h - 101.3 - 37, n = c.boss.length, col = n > 4 ? Math.ceil(n / 2) : Math.max(1, n), rangs = n > 4 ? 2 : 1
  let bw = (l - (col - 1) * 6) / col, hh = (bh - (rangs - 1) * 6) / rangs
  if (!n) p.centrer(0, 10.7, c.recu ? 'Aucune piste pour l’instant' : '…', x + l / 2, by + bh / 2, A.DOUX)
  c.boss.forEach((b, i) => {
    let X = x + (i % col) * (bw + 6), Y = by + Math.floor(i / col) * (hh + 6)
    a.bois(X, Y, bw, hh, b.etat >= 2)
    if (b.etat == 0) { p.centrer(3, 24, '?', X + bw / 2, Y + hh / 2, 0xff7d6a52 | 0); return }
    let lignes = p.lignes(2, 10.7, b.nom, bw - 14, 2)
    for (let j = 0; j < lignes.size(); j++) p.centrer(2, 10.7, lignes.get(j), X + bw / 2, Y + hh / 2 - 8 + (j - (lignes.size() - 1) / 2) * 13, b.etat >= 2 ? A.OR : A.CRAIE)
    p.centrer(0, 9, b.etat < 2 ? 'Rencontré' : b.fois > 1 ? 'Vaincu ' + b.fois + ' fois' : 'Vaincu', X + bw / 2, Y + hh - 14, A.DOUX)
  })
  if (typeof cqOuvrir == 'function' && typeof cqPays != 'undefined' && cqPays) a.bouton('conquete', x + (l - 160) / 2, y + a.h - 26, 160, 26, 'Reprendre le pays', A.STYLE_LAITON, null, true, () => cqOuvrir())
}
