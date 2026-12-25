// D-064 / D-086 : étal du marchand de Port-Sec dans la grammaire commune (bois sombre, papier, laiton et animations).
const ECRAN_MARCHAND_ACTIF = true
const $MarcheEcran = Java.loadClass('net.minecraft.client.gui.screens.ConfirmScreen')
const $MarcheBouton = Java.loadClass('net.minecraft.client.gui.components.Button')
const $MarcheInit = Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post')
const $MarcheRendu = Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre')
const MARCHE_CLIENT_TITRE = 'Marchand de Port-Sec'
const MARCHE_L = 274, MARCHE_H = 174
const MARCHE_ENCRE = 0xff291c15 | 0
const MARCHE_MOTIFS = {
  vendu: 'Épuisé', achete: 'Déjà servi', reserve: 'Réserve atteinte', plein: 'Inventaire plein',
  nouveau: 'Les offres ont changé.', livre: 'Lot remis.', erreur: 'Achat annulé.'
}
let marcheEcranClient = null
let marcheDonnees = null
let marcheChoixClient = -1
let marcheAttenteClient = 0
let marcheMessageClient = ''
let marcheMessageFin = 0
let marcheBoutonsClient = []
let marcheDernierLot = null

function marcheQuitterEcran() {
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  if (ui && marcheEcranClient && Client.screen == marcheEcranClient) {
    ui.son('fermer')
    ui.panneauFermer('marchand', () => {
      if (Client.screen == marcheEcranClient) Client.setScreen(null)
      marcheEcranClient = null
      marcheDonnees = null
    })
  } else {
    Client.setScreen(null)
    marcheEcranClient = null
    marcheDonnees = null
  }
}
function marcheMontrerEcran(choix, animOuvrir) {
  marcheChoixClient = choix
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  if (ui && animOuvrir) { ui.panneauOuvrir('marchand'); ui.son('ouvrir') }
  else if (ui) ui.son('page')
  marcheEcranClient = new $MarcheEcran(() => {
    if (marcheChoixClient < 0 || marcheAttenteClient) marcheQuitterEcran()
    else marcheMontrerEcran(-1, false)
  }, Text.of(MARCHE_CLIENT_TITRE), Text.of(''))
  Client.setScreen(marcheEcranClient)
}
function marcheCadreClient(e) { return [Math.floor((e.width - MARCHE_L) / 2), Math.floor((e.height - MARCHE_H) / 2)] }
function marcheCaseClient(x, y, i) { return [x + 12 + (i % 2) * 127, y + 48 + Math.floor(i / 2) * 53] }
function marcheNomClient(lot) { return lot.pile.getHoverName() }
function marchePayerClient() {
  let d = marcheDonnees, i = marcheChoixClient, lot = d ? d.lots[i] : null
  if (!lot || lot.etat || marcheAttenteClient || !Client.player) return
  marcheDernierLot = lot.pile
  if (typeof CREUX_UI != 'undefined') CREUX_UI.boutonClic('marche_confirmer', 'valider')
  marcheAttenteClient = 100
  Client.player.sendData('creux_marche_acheter', { jeton: d.jeton, rotation: d.rotation, case: lot.case })
}
function marcheAjouterBouton(event, x, y, w, h, texte, clic) {
  let b = $MarcheBouton.builder(texte, clic).bounds(x | 0, y | 0, w | 0, h | 0).build()
  event.addListener(b)
  marcheBoutonsClient.push(b)
  return b
}
NativeEvents.onEvent($MarcheInit, event => {
  if (event.getScreen() != marcheEcranClient || !marcheDonnees) return
  let l = event.getListenersList(), anciens = []
  for (let i = 0; i < l.size(); i++) anciens.push(l.get(i))
  anciens.forEach(b => event.removeListener(b))
  marcheBoutonsClient = []
  let pos = marcheCadreClient(marcheEcranClient), x = pos[0], y = pos[1], choix = marcheChoixClient
  if (choix < 0) {
    marcheDonnees.lots.forEach((lot, i) => {
      let c = marcheCaseClient(x, y, i)
      let texte = marcheNomClient(lot).copy().append(Text.of(', ' + lot.n + ' pour ' + lot.prix + ' méreaux'))
      marcheAjouterBouton(event, c[0], c[1], 123, 48, texte, () => {
        let courant = marcheDonnees ? marcheDonnees.lots[i] : null
        if (courant && !courant.etat && !marcheAttenteClient) {
          if (typeof CREUX_UI != 'undefined') CREUX_UI.boutonClic('marche_lot_' + i, 'clic')
          marcheMontrerEcran(i, false)
        }
      })
    })
    marcheAjouterBouton(event, x + MARCHE_L - 25, y + 8, 17, 15, Text.of('Fermer'), marcheQuitterEcran)
  } else {
    marcheAjouterBouton(event, x + 18, y + 132, 114, 22, Text.of('Retour'), () => {
      if (typeof CREUX_UI != 'undefined') CREUX_UI.boutonClic('marche_retour', 'page')
      marcheMontrerEcran(-1, false)
    })
    marcheAjouterBouton(event, x + 142, y + 132, 114, 22, Text.of('Confirmer l’achat'), marchePayerClient)
  }
})

function marcheTraceClient(g, texte, x, y, couleur) {
  let font = Client.font
  if (typeof texte == 'string') g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'](font, texte, x | 0, y | 0, couleur | 0, false)
  else g['drawString(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int,int,boolean)'](font, texte, x | 0, y | 0, couleur | 0, false)
}
function marcheCentreeClient(g, texte, x, y, couleur) {
  let nom = typeof texte == 'string' ? texte : String(texte.getString())
  marcheTraceClient(g, texte, x - Math.floor(Client.font['width(java.lang.String)'](nom) / 2), y, couleur)
}
function marcheSurvoleClient(b, mx, my) { return b && b.active && (b.isMouseOver(mx, my) || b.isFocused()) }
function marchePrixClient(lot) { return lot.prix + (lot.prix == 1 ? ' méreau' : ' méreaux') }
function marcheEtiquetteClient(lot, max) {
  let nom = String(marcheNomClient(lot).getString()), font = Client.font
  return font['width(java.lang.String)'](nom) <= max ? nom : String(font.plainSubstrByWidth(nom, max - 6)) + '…'
}

function marcheRendreOffres(g, x, y, mx, my, ui, a, dx) {
  let bulle = null
  marcheDonnees.lots.forEach((lot, i) => {
    let b = marcheBoutonsClient[i], c = marcheCaseClient(x, y, i)
    if (!b) return
    let u = c[0] + dx, v = c[1]
    b.active = !lot.etat && !marcheAttenteClient
    let surv = marcheSurvoleClient(b, mx, my)
    if (ui) {
      let fond = !b.active ? ui.C.ETEINT : surv ? ui.C.PAPIER_CLAIR : 0xFFF7ECD4 | 0
      let clair = surv ? ui.C.OR_VIF : ui.C.PAPIER_CLAIR
      let bord = surv ? ui.C.LAITON : ui.C.LAITON_SOMBRE
      if (surv) ui.contour(g, u - 1, v - 1, 125, 50, ui.alpha(ui.C.LAITON_CLAIR, a * 0.7))
      ui.relief(g, u, v, 123, 48, ui.alpha(fond, a), ui.alpha(clair, a), ui.alpha(ui.C.PAPIER_SOMBRE, a), ui.alpha(bord, a))
      // Puits de l'objet
      ui.relief(g, u + 6, v + 7, 24, 24, ui.alpha(ui.C.PAPIER_FEUILLE, a), ui.alpha(ui.C.PAPIER_SOMBRE, a), ui.alpha(ui.C.PAPIER_CLAIR, a), ui.alpha(ui.C.PAPIER_BORD, a))
    } else {
      g.fill(u | 0, v | 0, (u + 123) | 0, (v + 48) | 0, 0xff8f602e | 0)
      g.fill((u + 1) | 0, (v + 1) | 0, (u + 122) | 0, (v + 47) | 0, (surv ? 0xffe6c27b : 0xfffaf3e0) | 0)
    }
    g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](lot.pile, (u + 10) | 0, (v + 11) | 0)
    // Un nom long tient sur deux lignes au lieu d'être coupé.
    let lignes = ui ? ui.decouperLignes(String(marcheNomClient(lot).getString()), 85, 2) : [marcheEtiquetteClient(lot, 84)]
    let deux = lignes.length > 1, bas = deux ? 3 : 0
    lignes.forEach((t, k) => marcheTraceClient(g, ui ? ui.tronquer(t, 86) : t, u + 34, v + (deux ? 5 : 10) + k * 9, ui ? ui.alpha(ui.C.ENCRE, a) : MARCHE_ENCRE))
    marcheCentreeClient(g, '×' + lot.n, u + 18, v + 35, ui ? ui.alpha(ui.C.ENCRE_DOUCE, a) : (0xff574532 | 0))
    if (ui) ui.icone(g, 'mereau', u + 34, v + 23 + bas, ui.alpha(ui.C.AMBRE, a))
    marcheTraceClient(g, marchePrixClient(lot), u + (ui ? 44 : 34), v + 22 + bas, ui ? ui.alpha(ui.C.AMBRE_SOMBRE, a) : (0xff6b421e | 0))
    if (lot.etat) {
      let cEtat = lot.etat == 'vendu' || lot.etat == 'reserve' ? (ui ? ui.C.ROUGE : 0xff9c2f22) : (ui ? ui.C.ENCRE_DOUCE : 0xff574532)
      marcheTraceClient(g, MARCHE_MOTIFS[lot.etat] || lot.etat, u + 34, v + 34 + (deux ? 2 : 0), ui ? ui.alpha(cEtat, a) : cEtat)
    }
    // Bulle seulement si le nom a été coupé : elle masquait sinon le prix et l'état du lot.
    if (lignes.some(t => (ui ? ui.tronquer(t, 86) : t).indexOf('…') >= 0) && mx >= u && mx < u + 123 && my >= v && my < v + 48) bulle = marcheNomClient(lot)
  })
  // Éclat discret en cas d'achat réussi
  if (ui && marcheDernierLot && marcheMessageClient == MARCHE_MOTIFS.livre && Date.now() < marcheMessageFin) {
    ui.recompensePop(g, 'marche_achat', x + MARCHE_L / 2, y + 157, 14, () => {})
  }
  if (bulle) g['renderTooltip(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int)'](Client.font, bulle, mx | 0, my | 0)
}

function marcheRendreConfirmation(g, x, y, mx, my, ui, a, dx) {
  let lot = marcheDonnees.lots[marcheChoixClient], retour = marcheBoutonsClient[0], confirmer = marcheBoutonsClient[1]
  if (!lot || !retour || !confirmer) return
  confirmer.active = !marcheAttenteClient && !lot.etat
  let cx = x + Math.floor(MARCHE_L / 2) + dx
  if (ui) ui.relief(g, cx - 18, y + 50, 36, 36, ui.alpha(ui.C.PAPIER_FEUILLE, a), ui.alpha(ui.C.LAITON, a), ui.alpha(ui.C.PAPIER_BORD, a), ui.alpha(ui.C.NOIR, a))
  else g.fill((cx - 16) | 0, (y + 52) | 0, (cx + 16) | 0, (y + 84) | 0, 0xffe7d4ae | 0)
  g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](lot.pile, (cx - 8) | 0, (y + 60) | 0)
  marcheCentreeClient(g, Text.of(lot.n + ' × ').append(marcheNomClient(lot)), cx, y + 92, ui ? ui.alpha(ui.C.ENCRE, a) : MARCHE_ENCRE)
  marcheCentreeClient(g, marchePrixClient(lot), cx, y + 106, ui ? ui.alpha(ui.C.AMBRE_SOMBRE, a) : (0xff6b421e | 0))
  if (lot.etat) marcheCentreeClient(g, MARCHE_MOTIFS[lot.etat] || lot.etat, cx, y + 118, ui ? ui.alpha(ui.C.ROUGE, a) : (0xff9c2f22 | 0))
  if (ui) {
    ui.bouton(g, 'marche_retour', x + 18, y + 132, 114, 22, 'Retour', { survol: marcheSurvoleClient(retour, mx, my), alpha: a, style: 'papier' })
    ui.bouton(g, 'marche_confirmer', x + 142, y + 132, 114, 22, marcheAttenteClient ? 'Un instant…' : 'Confirmer l’achat', {
      actif: confirmer.active, survol: marcheSurvoleClient(confirmer, mx, my), alpha: a, style: 'vert'
    })
  } else {
    g.fill((x + 18) | 0, (y + 132) | 0, (x + 132) | 0, (y + 154) | 0, 0xffd3a152 | 0)
    g.fill((x + 142) | 0, (y + 132) | 0, (x + 256) | 0, (y + 154) | 0, 0xff385f3b | 0)
    marcheCentreeClient(g, 'Retour', x + 75, y + 139, MARCHE_ENCRE)
    marcheCentreeClient(g, 'Confirmer', x + 199, y + 139, 0xfff3efe6 | 0)
  }
}

NativeEvents.onEvent($MarcheRendu, event => {
  let e = event.getScreen()
  if (e != marcheEcranClient || !marcheDonnees) return
  let g = event.getGuiGraphics(), pos = marcheCadreClient(e), x = pos[0], y = pos[1], mx = event.getMouseX(), my = event.getMouseY()
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  event.setCanceled(true)

  let dessiner = (a) => {
    if (ui) {
      ui.cadreMenu(g, x, y, MARCHE_L, MARCHE_H, { alpha: a, bandeau: true, titre: MARCHE_CLIENT_TITRE })
      // Bourse défilante dans le bandeau
      let solde = ui.nombre('marche_solde', marcheDonnees.solde, 220)
      let txtSolde = solde.texte + ' · réserve ' + marcheDonnees.reserve
      let sxTxt = x + MARCHE_L - 32 - ui.largeurTexte(txtSolde)
      ui.icone(g, 'mereau', sxTxt - 10, y + 12, ui.alpha(ui.C.LAITON_CLAIR, a))
      ui.ecrire(g, txtSolde, sxTxt, y + 11, ui.alpha(ui.melanger(ui.C.LAITON_CLAIR, ui.C.OR_VIF, solde.eclat), a), false)
      // Bouton fermer dans le bandeau (vue vitrine)
      if (marcheChoixClient < 0) {
        let fermer = marcheBoutonsClient[marcheDonnees.lots.length]
        ui.bouton(g, 'marche_fermer', x + MARCHE_L - 25, y + 8, 17, 15, '×', { survol: marcheSurvoleClient(fermer, mx, my), alpha: a, style: 'sombre' })
      }
      // Sous-titre discret
      let sous = marcheChoixClient < 0 ? 'Un lot par joueur et par renouvellement' : 'Confirmez votre achat sur la bourse commune'
      ui.ecrire(g, sous, x + 13, y + 34, ui.alpha(ui.C.ENCRE_DOUCE, a), false)
      g.fill((x + 12) | 0, (y + 44) | 0, (x + MARCHE_L - 12) | 0, (y + 45) | 0, ui.alpha(ui.C.PAPIER_SOMBRE, a))

      let stVue = ui.ongletEtat('marche_vue', marcheChoixClient < 0 ? 0 : 1)
      if (marcheChoixClient < 0) marcheRendreOffres(g, x, y, mx, my, ui, a * stVue.alpha, stVue.dx)
      else marcheRendreConfirmation(g, x, y, mx, my, ui, a * stVue.alpha, stVue.dx)

      if (marcheMessageClient && Date.now() < marcheMessageFin) {
        let ok = marcheMessageClient == MARCHE_MOTIFS.livre
        ui.centrer(g, marcheMessageClient, x + MARCHE_L / 2, y + 155, ui.alpha(ok ? ui.C.VERT : ui.C.AMBRE_SOMBRE, a), false)
      }
    } else {
      g.fill(0, 0, e.width | 0, e.height | 0, 0x990c0907 | 0)
      g.fill(x | 0, y | 0, (x + MARCHE_L) | 0, (y + MARCHE_H) | 0, 0xff422b1f | 0)
      g.fill((x + 4) | 0, (y + 4) | 0, (x + MARCHE_L - 4) | 0, (y + MARCHE_H - 4) | 0, 0xfff1e5cb | 0)
      marcheTraceClient(g, MARCHE_CLIENT_TITRE, x + 12, y + 12, MARCHE_ENCRE)
      if (marcheChoixClient < 0) marcheRendreOffres(g, x, y, mx, my, null, 1, 0)
      else marcheRendreConfirmation(g, x, y, mx, my, null, 1, 0)
    }
  }

  if (ui) ui.avecPanneau(g, 'marchand', x + MARCHE_L / 2, y + MARCHE_H / 2, e.width, e.height, st => dessiner(st.alpha))
  else dessiner(1)
})

NetworkEvents.dataReceived('creux_marche_etat', event => {
  if (!ECRAN_MARCHAND_ACTIF || !Client.player) return
  let nbt = event.data, ouvrir = nbt.getBoolean('ouvrir'), jeton = String(nbt.getString('jeton'))
  if (!ouvrir && (!marcheDonnees || jeton != marcheDonnees.jeton || Client.screen != marcheEcranClient)) return
  let d = { jeton: jeton, rotation: nbt.getInt('rotation'), solde: nbt.getInt('solde'), reserve: nbt.getInt('reserve'), lots: [] }
  for (let i = 0; i < 4; i++) {
    let id = String(nbt.getString('id' + i))
    if (id) d.lots.push({ case: i, pile: Item.of(id), n: nbt.getInt('n' + i), prix: nbt.getInt('prix' + i), etat: String(nbt.getString('etat' + i)) })
  }
  let reponse = String(nbt.getString('reponse')), avant = marcheDonnees
  marcheDonnees = d
  if (ouvrir || reponse || (avant && d.rotation != avant.rotation)) {
    marcheAttenteClient = 0
    marcheMessageClient = MARCHE_MOTIFS[reponse] || (avant && d.rotation != avant.rotation && !ouvrir ? MARCHE_MOTIFS.nouveau : '')
    marcheMessageFin = marcheMessageClient ? Date.now() + 4000 : 0
    if (reponse == 'livre' && typeof CREUX_UI != 'undefined') CREUX_UI.recompenseLancer('marche_achat')
    if (ouvrir || reponse == 'livre' || reponse == 'nouveau' || (avant && d.rotation != avant.rotation)) marcheMontrerEcran(-1, ouvrir)
  }
})
NetworkEvents.dataReceived('creux_marche_fermer', event => {
  if (marcheDonnees && marcheDonnees.jeton == String(event.data.getString('jeton')) && Client.screen == marcheEcranClient) marcheQuitterEcran()
})
ClientEvents.tick(() => {
  if (marcheEcranClient && Client.screen != marcheEcranClient) {
    marcheEcranClient = null
    marcheDonnees = null
  }
  if (marcheAttenteClient > 0) marcheAttenteClient--
})
