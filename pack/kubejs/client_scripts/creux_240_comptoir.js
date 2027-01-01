// Le comptoir de Port-Sec : trois onglets, confirmation selon le seuil transmis. Le serveur décide de tout (server_scripts/creux_240_comptoir.js).
// Avec creux_ecrans : « L'atelier », en surimpression (bas du fichier). Sans lui, ou s'il échoue : l'ancien dessin CREUX_UI, ci-dessous. Messages à garder : creux_comptoir_etat, _fermer, _acheter, _vendre, _livrer, _agrandir.
const CPC_L = 340, CPC_H = 200, CPC_ONGLETS = ['Acheter', 'Gagner', 'Comptoir']
const CPC_MOTS = {
  livre: 'C\'est à vous.', vendu: 'Vendu.', paye: 'Commande payée.', livraison: 'Déposé.', agrandi: 'Le comptoir est agrandi.',
  epuise: 'Épuisé.', reserve: 'La réserve de la ville est intouchable.', plein: 'Inventaire plein.', nouveau: 'Les offres ont changé.', quota: 'Plus de reprise avant le prochain arrivage.', absent: 'Rien à donner.', erreur: 'Achat annulé.',
  refuse: 'La commande est retirée.', commencee: 'La livraison a déjà commencé.',
  suspendu: 'Transaction à vérifier. Prévenez l’opérateur.'
}
const CPC_BONS = ['livre', 'vendu', 'paye', 'livraison', 'agrandi', 'refuse']
const CPC_PILES = {}, CPC_BARRE = 26, CPC_RETOUR = 24
const CPC_A = { BARRE: 0xff17100c | 0, LIGNE: 0xff6b4826 | 0, FOND: 0xf21d1410 | 0, TOUCHE: 0xff8a6a43 | 0 }
const $CpcTouche = Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyPressed$Pre')
let cpcEcran = null, cpcD = null, cpcOnglet = 0, cpcSur = '', cpcAttente = 0, cpcMot = '', cpcMotFin = 0, cpcClic = 0, cpcBon = false, cpcZones = []

function cpcPile(objet) { return CPC_PILES[objet] || (CPC_PILES[objet] = Item.of(objet)) }
function cpcFermer() { if (cpcEcran && Client.screen == cpcEcran) Client.setScreen(null); cpcEcran = null; cpcD = null; cpcSur = '' }
// Un pas en arrière : annuler le gros achat en cours, sinon fermer. Échap et le bouton font pareil.
function cpcRetour() { if (cpcSur) { cpcSur = ''; cpcMontrer() } else { CREUX_UI.son('fermer'); cpcFermer() } }
function cpcAller(i) { if (cpcOnglet == i) return; cpcOnglet = i; cpcSur = ''; cpcMot = ''; CREUX_UI.son('page'); cpcMontrer() }
function cpcMontrer() {
  if (cpaMontrer()) return
  cpcEcran = new $MarcheEcran(() => cpcRetour(), Text.of('Comptoir de Port-Sec'), Text.of(''))
  Client.setScreen(cpcEcran)
}
// Le second clic d'un double clic ne compte jamais : ni deuxième achat, ni confirmation d'un gros achat.
function cpcTropTot() { let t = Date.now(), tot = t - cpcClic < 450; if (!tot) cpcClic = t; return tot }
function cpcEnvoyer(nom, plus) {
  if (cpcAttente || !cpcD || !Client.player) return
  cpcAttente = 60
  let d = { jeton: cpcD.jeton }; Object.keys(plus || {}).forEach(k => { d[k] = plus[k] })
  Client.player.sendData('creux_comptoir_' + nom, d)
}
// Un gros achat demande un second clic au même endroit.
function cpcPayer(cle, prix, nom, plus) {
  if (cpcTropTot()) return
  let gros = prix >= cpcD.gros
  if (gros && cpcSur != cle) { cpcSur = cle; CREUX_UI.son('clic'); return }
  cpcSur = ''; plus.confirme = gros; cpcEnvoyer(nom, plus)
}
function cpcCommandeChamps(o) { return { place: o.place, objet: o.objet, ordre: o.ordre || 0 } }
function cpcPeutVendre(o) { return o.sac >= (o.n || 1) && cpcD.reprises > 0 }
function cpcRefuser(o) {
  if (!o.objet || o.livre || cpcTropTot()) return
  let cle = cpeRefus(o)
  if (cpcSur != cle) { cpcSur = cle; CREUX_UI.son('clic'); return }
  cpcSur = ''
  let d = cpcCommandeChamps(o)
  d.confirme = true
  cpcEnvoyer('refuser', d)
}
// Les zones cliquables de l'onglet : x, y, largeur, hauteur, nom, action.
function cpcOffresRepli() { return cpcD.rarete ? [cpcD.rarete].concat(cpcD.offres) : cpcD.offres }
function cpcFaireZones(x, y) {
  let z = CPC_ONGLETS.map((n, i) => ({ x: x + 14 + i * 76, y: 0, w: 76, h: CPC_BARRE, nom: n, sorte: 'onglet', i: i, f: () => cpcAller(i) }))
  z.push({ x: 8, y: cpcEcran.height - CPC_RETOUR, w: 88, h: 18, nom: 'Retour', sorte: 'retour', f: () => cpcRetour() })
  if (cpcOnglet == 0) {
    let offres = cpcOffresRepli(), court = cpcD.etal && offres.length > 8, h = court ? 36 : 55
    offres.forEach((o, i) => z.push({
      x: x + 10 + (i % 4) * 81, y: y + 50 + Math.floor(i / 4) * (h + 4), w: 77, h: h,
      nom: o.nom || (o.cle == 'carte' ? 'Carte : une cachette' : String(cpcPile(o.objet).getHoverName().getString())),
      sorte: 'offre', o: o, f: () => {
        let c = cpcOffresRepli().find(v => v.cle == o.cle)
        if (c && !c.refus) cpcPayer(c.cle, c.prix, 'acheter', { cle: c.cle, rotation: cpcD.rotation })
      }
    }))
  }
  if (cpcOnglet == 1) {
    cpcD.commandes.forEach((o, i) => {
      let Y = y + 50 + i * 41
      z.push({ x: x + 10, y: Y, w: 156, h: 27, nom: o.objet ? String(cpcPile(o.objet).getHoverName().getString()) : 'Commande à venir',
        sorte: 'commande', o: o, f: () => { if (o.objet && !cpcTropTot()) cpcEnvoyer('livrer', cpcCommandeChamps(o)) } })
      if (o.objet && !o.livre) z.push({ x: x + 103, y: Y + 27, w: 63, h: 13, nom: 'Refuser', sorte: 'refuser', o: o, f: () => cpcRefuser(o) })
    })
    cpcD.trouvailles.forEach((o, i) => z.push({ x: x + 174, y: y + 62 + i * 20, w: 156, h: 18, nom: o.nom, sorte: 'trouvaille', o: o,
      f: () => { let t = cpcD.trouvailles[i]; if (cpcPeutVendre(t) && !cpcTropTot()) cpcEnvoyer('vendre', { cle: t.cle }) } }))
  }
  if (cpcOnglet == 2 && !cpcD.niveau) z.push({ x: x + 90, y: y + 140, w: 160, h: 24, nom: 'Agrandir', sorte: 'agrandir', f: () => { if (cpcD.solde - cpcD.agrandir >= cpcD.reserve) cpcPayer('agrandir', cpcD.agrandir, 'agrandir', {}) } })
  return z
}
function cpcCoin(e) { return [Math.floor((e.width - CPC_L) / 2), Math.floor((e.height - CPC_H) / 2) - 20] }
NativeEvents.onEvent($MarcheInit, event => {
  if (cpaVif || !cpcEcran || event.getScreen() != cpcEcran || !cpcD) return
  let l = event.getListenersList(), anciens = []
  for (let i = 0; i < l.size(); i++) anciens.push(l.get(i))
  anciens.forEach(b => event.removeListener(b))
  let c = cpcCoin(cpcEcran)
  cpcZones = cpcFaireZones(c[0], c[1])
  cpcZones.forEach(z => { z.b = $MarcheBouton.builder(Text.of(z.nom), () => z.f()).bounds(z.x | 0, z.y | 0, z.w | 0, z.h | 0).build(); event.addListener(z.b) })
})

function cpcObjet(g, pile, x, y) { g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](pile, x | 0, y | 0) }
function cpcToucheDessin(g, x, y, t) { let l = Math.max(11, CREUX_UI.largeurTexte(t) + 6); CREUX_UI.contour(g, x, y, l, 12, CPC_A.TOUCHE); CREUX_UI.ecrire(g, t, x + Math.floor((l - CREUX_UI.largeurTexte(t) + 1) / 2), y + 2, CREUX_UI.C.CRAIE_DOUCE, false); return l }
function cpcCase(g, z, vif, ok, choisi) {
  let ui = CREUX_UI, C = ui.C
  ui.relief(g, z.x, z.y, z.w, z.h, !ok ? C.ETEINT : vif ? C.PAPIER_CLAIR : C.PAPIER_FEUILLE, vif ? C.OR_VIF : C.PAPIER_CLAIR, C.PAPIER_SOMBRE, choisi || vif ? C.LAITON : C.LAITON_SOMBRE)
}
// L'avant et l'après, pour ce que montre la souris.
function cpcAvantApres(g, x, y, apres) {
  let ui = CREUX_UI, C = ui.C, t = cpcD.solde + ' → ' + apres, w = ui.largeurTexte(t)
  ui.icone(g, 'mereau', x + CPC_L - 24 - w, y + CPC_H - 17, C.AMBRE)
  ui.ecrire(g, t, x + CPC_L - 14 - w, y + CPC_H - 18, apres < cpcD.solde ? C.AMBRE_SOMBRE : C.VERT, false)
}
function cpcRendre(g, x, y, mx, my) {
  let ui = CREUX_UI, C = ui.C, d = cpcD, pied = '', apres = null
  let W = cpcEcran.width, H = cpcEcran.height
  ui.remp(g, 0, 0, W, CPC_BARRE, CPC_A.BARRE); ui.remp(g, 0, CPC_BARRE, W, CPC_BARRE + 1, CPC_A.LIGNE)
  cpcToucheDessin(g, x, 7, 'A'); cpcToucheDessin(g, x + 14 + 3 * 76 + 2, 7, 'E')
  let glisse = ui.ongletEtat('comptoir_onglets', cpcOnglet).pos
  ui.remp(g, x + 24 + glisse * 76, CPC_BARRE - 2, x + 80 + glisse * 76, CPC_BARRE + 1, C.LAITON)
  let solde = ui.nombre('comptoir_solde', d.solde, 400), w = ui.largeurTexte(solde.texte)
  ui.icone(g, 'mereau', x + CPC_L - 11 - w, 10, C.LAITON_CLAIR)
  ui.ecrire(g, solde.texte, x + CPC_L - 1 - w, 9, ui.melanger(C.LAITON_CLAIR, C.OR_VIF, solde.eclat), false)
  ui.remp(g, x + 2, y + 46, x + CPC_L + 2, y + CPC_H + 2, 0x80000000 | 0)
  ui.remp(g, x, y + 44, x + CPC_L, y + CPC_H, C.PAPIER)
  if (cpcOnglet == 1) ui.ecrire(g, 'Nous reprenons encore ' + d.reprises, x + 176, y + 50, C.ENCRE_DOUCE, false)
  cpcZones.forEach(z => {
    let o = z.o, vif = !!z.b && (z.b.isMouseOver(mx, my) || z.b.isFocused()), cx = z.x + z.w / 2
    if (z.sorte == 'onglet') ui.centrer(g, z.nom, cx, 9, z.i == cpcOnglet ? C.LAITON_CLAIR : vif ? C.CRAIE : C.CRAIE_DOUCE, false)
    else if (z.sorte == 'retour') {
      if (vif) ui.remp(g, z.x, z.y, z.x + z.w, z.y + z.h, CPC_A.LIGNE)
      let l = cpcToucheDessin(g, z.x + 4, z.y + 3, 'Échap'); ui.ecrire(g, cpcSur ? 'Annuler' : 'Fermer', z.x + 9 + l, z.y + 5, C.CRAIE_DOUCE, false)
    } else if (z.sorte == 'offre') {
      o = cpcOffresRepli().find(q => q.cle == z.o.cle); if (!o) return
      let choisi = cpcSur == o.cle, ok = !o.refus
      cpcCase(g, z, vif && ok, ok, choisi)
      cpcObjet(g, cpcPile(o.objet), cx - 8, z.y + 6 - (vif && ok && !ui.estReduit() ? 1 : 0))
      if (o.n > 1) ui.ecrire(g, '×' + o.n, cx + 11, z.y + 13, C.ENCRE_DOUCE, false)
      for (let i = 0; i < o.reste; i++) ui.remp(g, z.x + z.w - 7 - i * 5, z.y + 4, z.x + z.w - 4 - i * 5, z.y + 7, C.LAITON_SOMBRE)
      let prixY = z.h < 55 ? 23 : 35
      if (choisi) { ui.remp(g, z.x + 3, z.y + prixY + 1, z.x + z.w - 3, z.y + Math.min(z.h - 1, prixY + 16), C.VERT); ui.centrer(g, 'Payer ' + o.prix, cx, z.y + prixY + 5, C.CRAIE, false) }
      else if (o.refus == 'epuise') ui.centrer(g, o.vendue ? 'Déjà vendue' : 'Épuisé', cx, z.y + prixY, C.ETEINT_TEXTE, false)
      else { let lp = ui.largeurTexte(String(o.prix)); ui.icone(g, 'mereau', cx - (lp + 10) / 2, z.y + prixY + 1, ok ? C.AMBRE : C.ROUGE); ui.ecrire(g, String(o.prix), cx - (lp + 10) / 2 + 10, z.y + prixY, ok ? C.AMBRE_SOMBRE : C.ROUGE, false) }
      if (vif) { pied = (o.n > 1 ? o.n + ' × ' : '') + z.nom; if (ok) apres = d.solde - o.prix; else if (o.refus == 'reserve') pied = 'La ville garde ' + d.reserve + ' méreaux.' }
    } else if (z.sorte == 'commande') {
      o = d.commandes[z.o.place]; cpcCase(g, z, vif && !!o.objet, !!o.objet, false)
      if (!o.objet) { ui.ecrire(g, 'Dans ' + (o.attente >= 90 ? Math.round(o.attente / 60) + ' h' : o.attente + ' min') + ' de jeu', z.x + 8, z.y + 13, C.ETEINT_TEXTE, false); return }
      cpcObjet(g, cpcPile(o.objet), z.x + 6, z.y + 6)
      ui.ecrire(g, ui.tronquer(z.nom, 92), z.x + 27, z.y + 7, C.ENCRE, false)
      ui.barre(g, 'comptoir_cmd' + o.place, z.x + 27, z.y + 19, 70, 5, o.livre / o.n, {})
      ui.ecrire(g, o.livre + '/' + o.n, z.x + 101, z.y + 17, C.ENCRE_DOUCE, false)
      ui.ecrire(g, '+' + o.paie, z.x + z.w - 7 - ui.largeurTexte('+' + o.paie), z.y + 7, C.VERT, false)
      if (vif) pied = 'Livrer ce que vous portez'
    } else if (z.sorte == 'refuser') {
      o = d.commandes[z.o.place]
      if (o.objet && !o.livre) ui.ecrire(g, cpcSur == cpeRefus(o) ? 'Confirmer' : 'Refuser', z.x + 3, z.y + 2, vif ? C.ROUGE : C.ENCRE_DOUCE, false)
    } else if (z.sorte == 'trouvaille') {
      o = d.trouvailles.filter(q => q.cle == z.o.cle)[0]; let ok = cpcPeutVendre(o)
      cpcCase(g, z, vif && ok, ok, false); cpcObjet(g, cpcPile(o.objet), z.x + 3, z.y + 1)
      ui.ecrire(g, ui.tronquer(o.nom, 100) , z.x + 23, z.y + 5, ok ? C.ENCRE : C.ETEINT_TEXTE, false)
      ui.ecrire(g, '+' + o.paie, z.x + z.w - 7 - ui.largeurTexte('+' + o.paie), z.y + 5, ok ? C.VERT : C.ETEINT_TEXTE, false)
      if (vif) { pied = d.reprises > 0 ? 'Lot de ' + (o.n || 1) + '. Vous en portez ' + o.sac + '.' : 'Le quota de reprises est atteint.'; if (ok) apres = d.solde + o.paie }
    } else if (z.sorte == 'agrandir') {
      let ok = d.solde - d.agrandir >= d.reserve
      ui.bouton(g, 'comptoir_agrandir', z.x, z.y, z.w, z.h, cpcSur == 'agrandir' ? 'Payer ' + d.agrandir + ' méreaux' : 'Agrandir · ' + d.agrandir + ' méreaux', { actif: ok, survol: vif, style: 'vert' })
      if (vif) { pied = ok ? 'Payé par la bourse commune' : 'Il en manque ' + (d.agrandir + d.reserve - d.solde); if (ok) apres = d.solde - d.agrandir }
    }
  })
  if (cpcOnglet == 2) {
    // Six offres, puis huit : on voit ce qu'on achète.
    ui.centrer(g, d.niveau ? 'Le comptoir est agrandi' : 'Agrandir le comptoir', x + CPC_L / 2, y + 56, C.ENCRE, false)
    for (let i = 0; i < 8; i++) { let u = x + 58 + i * 28, neuf = i >= 6; ui.relief(g, u, y + 74, 24, 24, neuf && !d.niveau ? C.ETEINT_CLAIR : C.PAPIER_FEUILLE, C.PAPIER_CLAIR, C.PAPIER_SOMBRE, neuf ? C.LAITON : C.PAPIER_BORD); if (neuf && !d.niveau) ui.centrer(g, '+', u + 12, y + 82, C.VERT, false); else if (d.offres[i]) cpcObjet(g, cpcPile(d.offres[i].objet), u + 4, y + 78) }
    ui.centrer(g, 'Deux offres de plus à chaque arrivage, et un auvent en ville.', x + CPC_L / 2, y + 112, C.ENCRE_DOUCE, false)
  }
  let bas = y + CPC_H - 18
  if (cpcMot && Date.now() < cpcMotFin) ui.ecrire(g, cpcMot, x + 12, bas, cpcBon ? C.VERT : C.ROUGE, false)
  else if (pied) ui.ecrire(g, ui.tronquer(pied, 220), x + 12, bas, C.ENCRE, false)
  else ui.ecrire(g, 'Prochain arrivage dans ' + (d.minutes >= 90 ? Math.round(d.minutes / 60) + ' h' : d.minutes + ' min') + ' de jeu', x + 12, bas, C.ENCRE_DOUCE, false)
  if (apres !== null) cpcAvantApres(g, x, y, apres)
}
NativeEvents.onEvent($MarcheRendu, event => {
  let e = event.getScreen(); if (cpaVif || !cpcEcran || e != cpcEcran || !cpcD) return
  event.setCanceled(true)
  let g = event.getGuiGraphics(), c = cpcCoin(e), mx = event.getMouseX(), my = event.getMouseY()
  g.fill(0, 0, e.width | 0, e.height | 0, CPC_A.FOND)
  CREUX_UI.avecPanneau(g, 'comptoir', c[0] + CPC_L / 2, c[1] + CPC_H / 2, e.width, e.height, () => cpcRendre(g, c[0], c[1], mx, my))
})
// A et E sur un clavier français, Q et E ailleurs : la position compte, pas la lettre.
NativeEvents.onEvent($CpcTouche, event => {
  if (cpaVif || !cpcEcran || event.getScreen() != cpcEcran) return
  let k = event.getKeyCode(), pas = k == 81 ? -1 : k == 69 ? 1 : 0; if (!pas) return
  event.setCanceled(true); cpcAller((cpcOnglet + pas + 3) % 3)
})
NetworkEvents.dataReceived('creux_comptoir_etat', event => {
  let n = event.data, jeton = String(n.getString('jeton')), ouvrir = n.getBoolean('ouvrir'), reponse = String(n.getString('reponse')), avant = cpcD
  if (!Client.player || !ouvrir && (!avant || jeton != avant.jeton || !cpaVif && Client.screen != cpcEcran)) return
  let d = { jeton: jeton }
  ;['solde', 'reserve', 'gros', 'rotation', 'minutes', 'niveau', 'agrandir', 'reprises'].forEach(k => { d[k] = n.getInt(k) })
  ;['offres', 'commandes', 'trouvailles'].forEach(k => { d[k] = JSON.parse(String(n.getString(k))) })
  if (n.getBoolean('etal')) {
    d.etal = true
    d.jour = n.getInt('jour')
    d.surplusReste = n.getInt('surplusReste')
    d.surplus = JSON.parse(String(n.getString('surplus')))
    let rarete = n.getString('rarete')
    if (rarete) d.rarete = JSON.parse(String(rarete))
    d.etalGrandit = n.getBoolean('etalGrandit')
  }
  if (avant && avant.rotation != d.rotation) cpcSur = '' // un arrivage annule le gros achat en cours
  cpcD = d
  if (cpcSur.indexOf('refus:') == 0 && !d.commandes.some(o => o.objet && !o.livre && cpcSur == cpeRefus(o))) cpcSur = ''
  if (reponse) {
    cpcAttente = 0; cpcMot = CPC_MOTS[reponse] || ''; cpcMotFin = Date.now() + 2500; cpcBon = CPC_BONS.indexOf(reponse) >= 0
    if (cpcMot) CREUX_UI.son(reponse == 'agrandi' ? 'victoire' : cpcBon ? 'valider' : 'refus')
  }
  if ((ouvrir && d.etal) || (avant && !!avant.etal != !!d.etal)) {
    cpcSur = ''; cpcMot = ''; cpaZones = []; cpaVise = ''
    cpeReinitialiser()
  } else if (d.etal) cpeActualiser(reponse, avant)
  if (ouvrir) { cpcOnglet = 0; cpcSur = ''; cpcAttente = 0; cpcMot = ''; CREUX_UI.panneauOuvrir('comptoir'); CREUX_UI.son('ouvrir'); cpcMontrer() }
  else if (avant.rotation != d.rotation || avant.offres.length != d.offres.length || !!avant.rarete != !!d.rarete || avant.niveau != d.niveau || avant.commandes.some((c, i) => c.objet != d.commandes[i].objet || !!c.livre != !!d.commandes[i].livre || c.ordre != d.commandes[i].ordre)) cpcMontrer()
})
NetworkEvents.dataReceived('creux_comptoir_fermer', event => { if (cpcD && cpcD.jeton == String(event.data.getString('jeton'))) cpcFermer() })
ClientEvents.tick(() => {
  if (cpcAttente > 0) cpcAttente--
  if (cpaTic()) return
  if (cpcEcran && Client.screen != cpcEcran) { cpcEcran = null; cpcD = null; cpcSur = '' }
})

// ---- « L'atelier » ----
// Un clic choisit, le seul bouton en laiton agit : un double clic sur une carte n'achète rien. La fiche de droite dit tout de ce qui est choisi.
// AlertScreen au titre vide : creux_ecrans le reconnaît comme un écran à nous et y ramène si un autre s'ouvre par-dessus.
const $CpaPeintre = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Peintre') : null
const $CpaAppli = $CpaPeintre ? Java.loadClass('fr.creux.ecrans.Appli') : null
const $CpaEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen')
const CPA = { fiche: 196, marge: 12, ecart: 8, barre: 0xff17100c | 0, ligne: 0xff6b4826 | 0, touche: 0xffe3cda4 | 0, cadre: 0xff8a6a43 | 0, vert: 0xff3a6130 | 0, rouge: 0xff9c2b22 | 0, encre: 0xff24170f | 0 }
const CPA_SENS = { 263: [-1, 0], 65: [-1, 0], 262: [1, 0], 68: [1, 0], 265: [0, -1], 87: [0, -1], 264: [0, 1], 83: [0, 1] } // flèches, ZQSD par leur place
let cpaVif = false, cpaPanne = false, cpaP = null, cpaEcran = null, cpaChoix = ['', '', ''], cpaZones = [], cpaVise = '', cpaClavier = false, cpaSouris = [0, 0], cpaTenue = false, cpaBulle = null

function cpaMontrer() {
  if (!$CpaPeintre || cpaPanne) return false
  if (cpaVif && cpcEcran) return true
  try {
    if (!cpaP) cpaP = new $CpaPeintre()
    cpaChoix = ['', '', '']; cpaNeuve()
    cpaP.placer('page', 0)
    cpcEcran = cpaEcran = new $CpaEcran(() => cpcRetour(), Text.of(''), Text.of(''), Text.of(''), true)
    cpaVif = true
    Client.setScreen(cpcEcran)
    return true
  } catch (err) { cpaVif = false; cpaPanne = true; console.error('[Comptoir] ouverture : ' + err); return false }
}
// Vrai tant que l'écran est à nous, même recouvert par un autre. Vide ou fermé par le serveur, il ne reste jamais affiché.
function cpaTic() {
  if (!cpaVif) return false
  let ecran = Client.screen
  if (cpaPanne) { cpaVif = false; cpaEcran = null; if (ecran == cpcEcran && cpcD) cpcMontrer(); return true } // l'ancien dessin prend la suite
  if (!cpcD || !ecran) { if (ecran && ecran != cpaEcran) return true; cpaVif = false; if (ecran) Client.setScreen(null); cpaEcran = cpcEcran = cpcD = null; cpcSur = '' }
  return true
}
function cpaIci(e) { return cpaVif && !cpaPanne && cpcD && e.getScreen() == cpaEcran }
function cpaFaire(nom, f) { try { f() } catch (err) { cpaPanne = true; console.error('[Comptoir] ' + nom + ' : ' + err) } }
function cpaMot(t) { return String(t).replace(/'/g, '’') }
function cpaDuree(m) { return (m >= 90 ? Math.round(m / 60) + ' h' : m + ' min') + ' de jeu' }
function cpaNom(o) { return cpaMot(o.nom || (o.cle == 'carte' ? 'Carte : une cachette' : cpcPile(o.objet).getHoverName().getString())) }

// ---- Ce qui est choisi, et ce que fait le bouton ----
// Rend { cle, objet, nom, sous, prix, gain, bouton, note, pret, agir }, ou rien.
function cpaFiche() {
  let d = cpcD, cle = cpaChoix[cpcOnglet], o
  if (cpcOnglet == 0) {
    o = d.offres.filter(q => q.cle == cle)[0] || d.offres.filter(q => !q.refus)[0] || d.offres[0]
    if (!o) return null
    let sur = cpcSur == o.cle, manque = o.prix + d.reserve - d.solde
    return { cle: o.cle, objet: o.objet, nom: cpaNom(o), sous: (o.n > 1 ? 'Lot de ' + o.n + ' · ' : '') + cpaReste(o), prix: o.prix, pret: !o.refus,
      bouton: o.refus == 'epuise' ? 'Épuisé' : o.refus ? cpaManque(manque) : sur ? 'Confirmer : payer ' + o.prix : 'Acheter',
      note: o.refus == 'epuise' ? 'De retour à un prochain arrivage.' : o.refus ? 'La ville garde toujours ' + d.reserve + ' méreaux.' : sur ? 'Cliquez encore pour payer.' : '',
      agir: () => cpcPayer(o.cle, o.prix, 'acheter', { cle: o.cle, rotation: d.rotation }) }
  }
  if (cpcOnglet == 1) {
    let c = d.commandes.filter(q => 'c' + q.place == cle && q.objet)[0], t = d.trouvailles.filter(q => 't' + q.cle == cle)[0]
    if (!c && !t) { c = d.commandes.filter(q => q.objet)[0]; if (!c) t = d.trouvailles.filter(q => q.sac > 0)[0] || d.trouvailles[0] }
    if (c) return { commande: c, cle: 'c' + c.place, objet: c.objet, nom: cpaNom(c), sous: 'Commande de la ville', livre: c.livre, n: c.n, gain: c.paie, quand: 'une fois complète', pret: true, bouton: 'Livrer ce que je porte', note: '', agir: () => { if (!cpcTropTot()) cpcEnvoyer('livrer', cpcCommandeChamps(c)) } }
    if (!t) return null
    let ok = cpcPeutVendre(t)
    return { cle: 't' + t.cle, objet: t.objet, nom: cpaNom(t), sous: t.sac ? t.sac + ' dans votre sac' : 'Aucun dans votre sac', gain: t.paie, quand: (t.n || 1) > 1 ? 'par lot' : 'par pièce', pret: ok, bouton: (t.n || 1) > 1 ? 'Vendre ' + t.n : 'En vendre un',
      note: d.reprises <= 0 ? 'Plus de reprise avant le prochain arrivage.' : ok ? '' : 'Il en faut ' + (t.n || 1) + ' pour vendre.', agir: () => { if (!cpcTropTot()) cpcEnvoyer('vendre', { cle: t.cle }) } }
  }
  let court = d.agrandir + d.reserve - d.solde
  if (d.niveau) return null
  return { cle: 'agrandir', objet: 'minecraft:lantern', nom: 'Agrandir le comptoir', sous: 'Payé par la bourse commune', prix: d.agrandir, pret: court <= 0,
    bouton: court > 0 ? cpaManque(court) : cpcSur == 'agrandir' ? 'Confirmer : payer ' + d.agrandir : 'Agrandir',
    note: court > 0 ? 'La ville garde toujours ' + d.reserve + ' méreaux.' : cpcSur == 'agrandir' ? 'Cliquez encore pour payer.' : '', agir: () => cpcPayer('agrandir', d.agrandir, 'agrandir', {}) }
}
function cpaManque(n) { return 'Il manque ' + n + (n > 1 ? ' méreaux' : ' méreau') }
function cpaReste(o) { return o.reste > 0 ? 'Reste ' + o.reste : 'Épuisé' }
function cpaChoisir(cle) {
  if (cpaChoix[cpcOnglet] != cle) cpcSur = ''
  cpaChoix[cpcOnglet] = cle
  cpcMot = ''
  if (cpaClavier) cpaVise = 'agir' // la suite du geste
  CREUX_UI.son('clic')
}

// ---- Clavier ----
// La zone la plus proche dans ce sens.
function cpaViser(dx, dy, depart) {
  let ici = cpaZones.filter(z => z.id == cpaVise)[0], mieux = null, score = 1e9
  if (!cpaClavier || !ici) cpaVise = cpaZones.some(z => z.id == depart) ? depart : 'agir'
  else {
    let x = ici.x + ici.l / 2, y = ici.y + ici.h / 2
    cpaZones.forEach(z => {
      let u = z.x + z.l / 2 - x, v = z.y + z.h / 2 - y, avant = u * dx + v * dy, cote = Math.abs(dx ? v : u)
      if (z != ici && avant > 4 && avant + cote * 2.5 < score) { score = avant + cote * 2.5; mieux = z }
    })
    if (mieux) cpaVise = mieux.id
  }
  cpaClavier = true
  CREUX_UI.son('survol')
}
function cpaTouche(k) {
  if (cpcD.etal) return cpeTouche(k)
  if (CPA_SENS[k]) { let f = cpaFiche(); cpaViser(CPA_SENS[k][0], CPA_SENS[k][1], f && f.cle) }
  else if (k == 81 || k == 69) { cpcAller((cpcOnglet + (k == 81 ? 2 : 1)) % 3); cpaVise = '' } // A et E en AZERTY : la place compte, pas la lettre
  else if (k == 258) cpaSuivante()
  else if (k == 256 || k == 259) cpcRetour()
  else if (k == 257 || k == 335 || k == 32) cpaValider()
  else return false
  return true
}
function cpaSuivante() {
  let i = -1
  cpaZones.forEach((z, n) => { if (cpaClavier && z.id == cpaVise) i = n })
  if (cpaZones.length) cpaVise = cpaZones[(i + 1) % cpaZones.length].id
  cpaClavier = true
}
function cpaValider() { // une touche tenue ne paie jamais
  if (cpaTenue) return
  cpaTenue = true
  let z = cpaClavier ? cpaZones.filter(q => q.id == cpaVise)[0] : null
  if (z) z.f(); else { cpaClavier = true; cpaVise = 'agir' }
}
function cpaBouger(p) { if (Math.abs(p.sx - cpaSouris[0]) + Math.abs(p.sy - cpaSouris[1]) > 0.5) { cpaClavier = false; cpaSouris = [p.sx, p.sy] } } // la souris reprend la main
/** La zone sous un clic du jeu, ou rien. */
function cpaSous(p, ecran, e) { let k = p.l / ecran.width, x = e.getMouseX() * k, y = e.getMouseY() * k; return cpaZones.filter(q => x >= q.x && y >= q.y && x < q.x + q.l && y < q.y + q.h)[0] }
function cpaNeuve() { cpaZones = []; cpaVise = ''; cpaClavier = false; cpaTenue = false }

// ---- Dessin ----
function cpaZone(p, id, x, y, l, h, f) {
  cpaZones.push({ id: id, x: x, y: y, l: l, h: h, f: f })
  if (cpaClavier) { if (cpaVise != id) return false; p.contour(x - 2, y - 2, l + 4, h + 4, 6, 1.2, $CpaAppli.OR); return true }
  return p.dans(x, y, l, h)
}
function cpaLignes(p, police, corps, t, l, n) { let r = p.lignes(police, corps, String(t), l, n), o = []; for (let i = 0; i < r.size(); i++) o.push(String(r.get(i))); return o } // une liste Java, en tableau
function cpaCle(p, t, x, cy) { let l = Math.max(12, p.largeur(1, 7.7, t) + 7); p.contour(x, cy - 6, l, 12, 2.5, 0.7, CPA.cadre); p.centrer(1, 7.7, t, x + l / 2, cy, CPA.touche); return x + l }
function cpaLettre(code) { return String($CpaCles.KEYSYM.getOrCreate(code).getDisplayName().getString()).toUpperCase() }
const $CpaCles = Java.loadClass('com.mojang.blaze3d.platform.InputConstants$Type')
// Une somme : le méreau, puis le nombre. Rend l'abscisse de fin.
function cpaSomme(p, t, x, base, corps, couleur) { p.objet($CpaAppli.objet('creux:mereau'), x, base - corps * 0.36 - 6.5, 13); return p.ecrire(1, corps, String(t), x + 16, base, couleur) }
function cpaSommeL(p, t, corps) { return p.largeur(1, corps, String(t)) + 16 }

function cpaCarte(p, id, x, y, l, h, choisi, eteint, f) {
  let A = $CpaAppli, P = $CpaPeintre, v = cpaZone(p, id, x, y, l, h, f || (() => cpaChoisir(id))), k = p.suivre('v' + id, choisi || v ? 1 : 0, 0.1)
  p.pave(x, y, l, h, 5, eteint ? P.meler(A.CASE, A.CLAIR, k * 0.5) : P.meler(A.PAPIER, A.CLAIR, k))
  if (choisi) p.contour(x - 1, y - 1, l + 2, h + 2, 6, 2, A.LAITON)
}
function cpaAcheter(p, x, y, l, h, f) {
  let A = $CpaAppli, P = $CpaPeintre, d = cpcD, n = d.offres.length, col = n > 6 ? 4 : 3, rang = Math.max(1, Math.ceil(n / col)), e = CPA.ecart
  let w = (l - (col - 1) * e) / col, ch = Math.min(132, (h - (rang - 1) * e) / rang)
  d.offres.forEach((o, i) => {
    let X = x + (i % col) * (w + e), Y = y + Math.floor(i / col) * (ch + e), epuise = o.refus == 'epuise', cx = X + w / 2
    cpaCarte(p, o.cle, X, Y, w, ch, f && f.cle == o.cle, epuise)
    p.objet(cpcPile(o.objet), cx - 22, Y + 12, 44)
    if (o.n > 1) { let t = '×' + o.n, q = p.largeur(1, 9, t) + 8; p.pave(cx + 13, Y + 45, q, 13, 3, A.CREUX); p.centrer(1, 9, t, cx + 13 + q / 2, Y + 51.5, A.CRAIE) }
    let noms = cpaLignes(p, 1, 9.7, cpaNom(o), w - 12, 2), b = Y + (noms.length > 1 ? 73 : 78)
    noms.forEach((s, j) => p.centrer(1, 9.7, s, cx, b + j * 11.5, epuise ? A.ENCRE_DOUCE : A.ENCRE))
    let bas = Y + ch - 10
    if (epuise) { p.pave(X, Y, w, 60, 5, P.alpha(f && f.cle == o.cle ? P.meler(A.CASE, A.CLAIR, 0.5) : A.CASE, 0.6)); p.centrer(1, 9.7, 'Épuisé', cx, bas - 3.5, A.ENCRE_DOUCE); return }
    cpaSomme(p, o.prix, X + 8, bas, 11.5, o.refus ? CPA.rouge : A.ENCRE)
    p.droite(0, 9, cpaReste(o), X + w - 9, bas - 0.4, A.ENCRE_DOUCE)
  })
}
function cpaGagner(p, x, y, l, h, f) {
  let A = $CpaAppli, d = cpcD, e = 12, w = (l - e) / 2, X = x + w + e
  p.ecrire(2, 10, 'Commandes', x + 2, y + 9, A.CRAIE)
  p.ecrire(2, 10, 'Reprises', X + 2, y + 9, A.CRAIE)
  p.droite(0, 9, d.reprises > 0 ? 'Encore ' + d.reprises : 'Au prochain arrivage', X + w - 2, y + 9, A.DOUX)
  y += 17; h -= 17
  let ch = (h - 2 * CPA.ecart) / 3
  d.commandes.forEach((o, i) => {
    let Y = y + i * (ch + CPA.ecart), id = 'c' + o.place
    if (!o.objet) { p.pave(x, Y, w, ch, 5, A.BOIS); p.contour(x, Y, w, ch, 5, 0.7, A.BORD); p.centrer(0, 9.7, 'Nouvelle commande', x + w / 2, Y + ch / 2 - 7, A.DOUX); p.centrer(0, 9.7, 'dans ' + cpaDuree(o.attente), x + w / 2, Y + ch / 2 + 6, A.DOUX); return }
    cpaCarte(p, id, x, Y, w, ch, f && f.cle == id, false)
    p.objet(cpcPile(o.objet), x + 9, Y + (ch - 36) / 2, 36)
    let gain = '+' + o.paie, g = cpaSommeL(p, gain, 10.5), noms = cpaLignes(p, 1, 9.7, cpaNom(o), w - 62 - g, 2)
    noms.forEach((s, j) => p.ecrire(1, 9.7, s, x + 53, Y + 21 + j * 11.5, A.ENCRE))
    cpaSomme(p, gain, x + w - 9 - g, Y + 21, 10.5, CPA.vert)
    p.jauge(x + 53, Y + ch - 22, w - 62, 5, o.livre / o.n, A.VIDE, A.BRUN)
    p.ecrire(0, 9, o.livre + ' sur ' + o.n, x + 53, Y + ch - 7.5, A.ENCRE_DOUCE)
  })
  ch = (h - 4 * 5) / 5
  d.trouvailles.forEach((o, i) => {
    let Y = y + i * (ch + 5), id = 't' + o.cle, ok = cpcPeutVendre(o), gain = '+' + o.paie, g = cpaSommeL(p, gain, 10.5), m = Y + ch / 2
    cpaCarte(p, id, X, Y, w, ch, f && f.cle == id, !ok)
    p.objet(cpcPile(o.objet), X + 8, m - 14, 28)
    p.ecrire(1, 9.7, p.court(1, 9.7, cpaNom(o), w - 58 - g), X + 43, m - 1.5, ok ? A.ENCRE : A.ENCRE_DOUCE)
    p.ecrire(0, 9, o.sac ? o.sac + ' sur vous' : 'Aucun sur vous', X + 43, m + 10.5, A.ENCRE_DOUCE)
    cpaSomme(p, gain, X + w - 9 - g, m + 4, 10.5, ok ? CPA.vert : A.ENCRE_DOUCE)
  })
}
// Six offres, puis huit : on voit ce qu'on achète.
function cpaComptoir(p, x, y, l, h) {
  let A = $CpaAppli, d = cpcD, c = Math.min(66, (l - 40 - 3 * 12) / 4), X = x + (l - 4 * c - 36) / 2, Y = y + 58
  p.ombre(x, y + 4, l, h, 5, 10, 0x70000000 | 0); p.pave(x, y, l, h, 5, A.PAPIER)
  p.centrer(3, 14, d.niveau ? 'Le comptoir est agrandi' : 'Deux offres de plus, et un auvent en ville', x + l / 2, y + 30, A.ENCRE)
  for (let i = 0; i < 8; i++) {
    let u = X + (i % 4) * (c + 12), v = Y + Math.floor(i / 4) * (c + 12), neuf = i >= 6
    p.pave(u, v, c, c, 5, neuf ? A.CLAIR : A.CASE)
    if (neuf) p.contour(u, v, c, c, 5, 1.6, A.LAITON)
    if (d.offres[i] && (!neuf || d.niveau)) p.objet(cpcPile(d.offres[i].objet), u + c / 2 - 20, v + c / 2 - 20, 40)
    else if (neuf) p.centrer(3, 26, '+', u + c / 2, v + c / 2, A.BRUN)
  }
  p.centrer(0, 9.7, d.niveau ? 'Huit offres à chaque arrivage, et un auvent en ville.' : 'À chaque arrivage, pour toujours.', x + l / 2, Y + 2 * c + 34, A.ENCRE_DOUCE)
}
function cpaDessinerFiche(p, x, y, l, h, f) {
  let A = $CpaAppli, P = $CpaPeintre, d = cpcD, cx = x + l / 2
  p.ombre(x, y + 4, l, h, 5, 10, 0x70000000 | 0); p.pave(x, y, l, h, 5, A.PAPIER)
  if (!f) { p.centrer(0, 9.7, 'Rien pour le moment.', cx, y + h / 2, A.ENCRE_DOUCE); return }
  p.lueur(cx, y + 45, 58, 42, P.alpha(A.LAITON, 0.3))
  p.objet(cpcPile(f.objet), cx - 28, y + 17, 56)
  if (!cpaClavier && f.prix && cpcOnglet == 0 && p.dans(cx - 28, y + 17, 56, 56)) cpaBulle = cpcPile(f.objet)
  let noms = cpaLignes(p, 3, 14, f.nom, l - 24, 2), b = y + 92
  noms.forEach((s, j) => p.centrer(3, 14, s, cx, b + j * 15.5, A.ENCRE))
  b += (noms.length - 1) * 15.5 + 17
  p.centrer(0, 9.7, f.sous, cx, b, A.ENCRE_DOUCE)
  b += 14; p.aplat(x + 14, b, l - 28, 0.7, A.FILET)
  let ligne = (nom, t, couleur, somme) => { b += 17; p.ecrire(0, 9.7, nom, x + 14, b, A.ENCRE_DOUCE); if (somme) cpaSomme(p, t, x + l - 14 - cpaSommeL(p, t, 10.5), b, 10.5, couleur); else p.droite(1, 10.5, t, x + l - 14, b, couleur) }
  if (f.n) ligne('Livré', f.livre + ' sur ' + f.n, A.ENCRE, false)
  if (f.prix) ligne('Prix', f.prix, A.ENCRE, true)
  if (f.gain) ligne(f.quand == 'par pièce' ? 'Gain par pièce' : 'Gain, ' + f.quand, '+' + f.gain, CPA.vert, true)
  let apres = f.prix ? d.solde - f.prix : f.n ? null : d.solde + f.gain
  ligne('Bourse', f.pret && apres !== null ? d.solde + ' → ' + apres : d.solde, f.pret && apres !== null ? (f.prix ? A.BRUN_FONCE : CPA.vert) : A.ENCRE, true)
  // Juste au-dessus du bouton : ce qui vient de se passer, sinon ce qu'il faut savoir.
  let dit = cpcMot && Date.now() < cpcMotFin, note = dit ? cpaMot(cpcMot) : f.note, by = y + h - 42
  let q = note ? cpaLignes(p, dit ? 1 : 0, 9.3, note, l - 24, 2) : []
  q.forEach((s, j) => p.centrer(dit ? 1 : 0, 9.3, s, cx, by - 10 - (q.length - 1 - j) * 11, dit ? (cpcBon ? CPA.vert : CPA.rouge) : A.ENCRE_DOUCE))
  if (f.commande && !f.commande.livre) {
    let t = cpcSur == cpeRefus(f.commande) ? 'Confirmer le refus' : 'Refuser la commande'
    cpaZone(p, 'refuser', x + 12, by + 30, l - 24, 12, () => cpcRefuser(f.commande))
    p.centrer(0, 8, t, cx, by + 37, CPA.rouge)
  }
  let pret = f.pret && !cpcAttente, v = cpaZone(p, 'agir', x + 12, by, l - 24, 30, () => { if (!f.pret) CREUX_UI.son('refus'); else if (!cpcAttente) f.agir() }) && pret
  p.pave(x + 12, by, l - 24, 30, 4, f.pret ? P.meler(A.LAITON, A.LAITON_VISE, p.suivre('agir', v ? 1 : 0, 0.1)) : A.CASE)
  if (f.pret && cpcSur) p.contour(x + 12, by, l - 24, 30, 4, 1.6, A.BRUN_FONCE)
  p.centrer(1, 10.5, p.court(1, 10.5, cpcAttente && f.pret ? 'Un instant…' : f.bouton, l - 32), cx, by + 15, f.pret ? CPA.encre : A.ENCRE_DOUCE)
}
function cpaPeindre(p) {
  let A = $CpaAppli, P = $CpaPeintre, d = cpcD
  cpaBouger(p)
  cpaZones = []; cpaBulle = null
  // Mêmes places que l'application : fond, barre, page, pied.
  let l = Math.min(p.l, 760) - 37.4, x = (p.l - l) / 2, h = Math.min(p.h - 92, 340), y = 49 + (p.h - 92 - h) / 2
  p.aplat(0, 0, p.l, p.h, A.FOND)
  p.lueur(p.l * 0.44, p.h * 0.47, 370, 260, P.alpha(A.LUEUR, 0.9))
  p.aplat(0, 0, p.l, 34.7, CPA.barre); p.aplat(0, 34.7, p.l, 0.7, CPA.ligne)
  let X = cpaCle(p, cpaLettre(81), x, 17.4) + 14
  CPC_ONGLETS.forEach((n, i) => {
    let w = p.largeur(2, 10, n), la = i == cpcOnglet, v = cpaZone(p, 'onglet' + i, X - 8, 2, w + 16, 31, () => cpcAller(i))
    p.ecrire(2, 10, n, X, 20.6, la ? 0xffffe9b5 | 0 : v ? A.CRAIE : A.ETEINT)
    if (la) p.pave(p.suivre('onglet', X, 0.14) - 3, 33.2, p.suivre('ongletl', w, 0.14) + 6, 2.4, 1.2, A.LAITON)
    X += w + 18
  })
  cpaCle(p, cpaLettre(69), X - 4, 17.4)
  let solde = String(Math.round(p.suivre('solde', d.solde, 0.3))), w = p.largeur(2, 10, solde)
  p.ecrire(2, 10, solde, x + l - w, 20.6, A.OR)
  p.objet(A.objet('creux:mereau'), x + l - w - 19, 9.5, 16)
  let k = p.suivre('page', 1, 0.16), f = cpaFiche(), fini = cpcOnglet == 2 && !!d.niveau, g = fini ? l : l - CPA.fiche - CPA.marge // agrandi : plus rien à acheter ici
  p.voile(0, (1 - k) * 9, k)
  if (cpcOnglet == 0) cpaAcheter(p, x, y, g, h, f); else if (cpcOnglet == 1) cpaGagner(p, x, y, g, h, f); else cpaComptoir(p, x, y, g, h)
  if (!fini) cpaDessinerFiche(p, x + g + CPA.marge, y, CPA.fiche, h, f)
  p.voile(0, 0, 1)
  // Le pied : sortir à gauche, le temps à droite.
  let cy = p.h - 16.5, t = cpcSur ? 'Annuler' : 'Fermer', e = Math.max(12, p.largeur(1, 7.7, 'Échap') + 7), fin = e + 5 + p.largeur(0, 9, t)
  if (cpaZone(p, 'fermer', x - 4, cy - 9, fin + 9, 18, () => cpcRetour())) p.contour(x - 4, cy - 9, fin + 9, 18, 4, 0.7, A.BORD)
  cpaCle(p, 'Échap', x, cy); p.ecrire(0, 9, t, x + e + 5, cy + 2.9, A.DOUX)
  p.droite(0, 9, 'Prochain arrivage dans ' + cpaDuree(d.minutes), x + l, cy + 2.9, A.DOUX)
}
NativeEvents.onEvent($MarcheInit, e => {
  if (cpaIci(e)) cpaFaire('ouverture', () => { cpaTenue = false; let l = [], q = e.getListenersList(); for (let i = 0; i < q.size(); i++) l.push(q.get(i)); l.forEach(w => e.removeListener(w)) })
})
NativeEvents.onEvent($MarcheRendu, e => {
  if (!cpaIci(e)) return
  e.setCanceled(true)
  cpaFaire('dessin', () => {
    let g = e.getGuiGraphics()
    cpaP.surimpression(g, p => { if (cpcD.etal) cpePeindre(p); else cpaPeindre(p) })
    if (cpaBulle) g['renderTooltip(net.minecraft.client.gui.Font,net.minecraft.world.item.ItemStack,int,int)'](Client.font, cpaBulle, e.getMouseX() | 0, e.getMouseY() | 0)
  })
})
NativeEvents.onEvent($CpcTouche, e => { if (cpaIci(e)) cpaFaire('touche', () => { if (cpaTouche(Number(e.getKeyCode()))) e.setCanceled(true) }) })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyReleased$Pre'), e => {
  let k = Number(e.getKeyCode())
  if ([257, 335, 32].indexOf(k) >= 0) cpaTenue = false
  if (k == 256 && cpcD && cpcD.etal) cpeEchap = false
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonPressed$Pre'), e => {
  if (!cpaIci(e) || e.getButton() != 0) return
  e.setCanceled(true)
  cpaFaire('clic', () => {
    let z = cpaSous(cpaP, cpcEcran, e)
    if (z) { cpaClavier = false; z.f() }
  })
})
