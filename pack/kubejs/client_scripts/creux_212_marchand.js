// D-064 : petit étal de papier, bois sombre et laiton. Les icônes sont rendues par le jeu.
const ECRAN_MARCHAND_ACTIF = true
const $MarcheEcran = Java.loadClass('net.minecraft.client.gui.screens.ConfirmScreen')
const $MarcheBouton = Java.loadClass('net.minecraft.client.gui.components.Button')
const $MarcheInit = Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post')
const $MarcheRendu = Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre')
const MARCHE_CLIENT_TITRE = 'Marchand de Port-Sec'
const MARCHE_ENCRE = 0xff302217 | 0
const MARCHE_MOTIFS = {
  vendu: 'Épuisé', achete: 'Déjà servi', reserve: 'Réserve', plein: 'Inventaire plein',
  nouveau: 'Les offres ont changé.', livre: 'Lot remis.', erreur: 'Achat annulé.'
}
let marcheEcranClient = null
let marcheDonnees = null
let marcheChoixClient = -1
let marcheAttenteClient = 0
let marcheMessageClient = ''
let marcheBoutonsClient = []

function marcheQuitterEcran() {
  Client.setScreen(null)
  marcheEcranClient = null
  marcheDonnees = null
}
function marcheMontrerEcran(choix) {
  marcheChoixClient = choix
  marcheEcranClient = new $MarcheEcran(() => {
    if (marcheChoixClient < 0 || marcheAttenteClient) marcheQuitterEcran()
    else marcheMontrerEcran(-1)
  }, Text.of(MARCHE_CLIENT_TITRE), Text.of(''))
  Client.setScreen(marcheEcranClient)
}
function marcheCadreClient(e) { return [Math.floor((e.width - 246) / 2), Math.floor((e.height - 172) / 2)] }
function marcheCaseClient(x, y, i) { return [x + 12 + (i % 2) * 114, y + 38 + Math.floor(i / 2) * 53] }
function marcheNomClient(lot) { return lot.pile.getHoverName() }
function marchePayerClient() {
  let d = marcheDonnees, i = marcheChoixClient, lot = d.lots[i]
  if (!lot || lot.etat || marcheAttenteClient || !Client.player) return
  marcheAttenteClient = 100
  Client.player.sendData('creux_marche_acheter', { jeton: d.jeton, rotation: d.rotation, case: lot.case })
}
function marcheAjouterBouton(event, x, y, w, h, texte, clic) {
  let b = $MarcheBouton.builder(texte, clic).bounds(x, y, w, h).build()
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
  let [x, y] = marcheCadreClient(marcheEcranClient), choix = marcheChoixClient
  if (choix < 0) {
    marcheDonnees.lots.forEach((lot, i) => {
      let [u, v] = marcheCaseClient(x, y, i)
      let texte = marcheNomClient(lot).copy().append(Text.of(', ' + lot.n + ' pour ' + lot.prix + ' méreaux'))
      marcheAjouterBouton(event, u, v, 108, 48, texte, () => {
        let courant = marcheDonnees.lots[i]
        if (courant && !courant.etat && !marcheAttenteClient) marcheMontrerEcran(i)
      })
    })
    marcheAjouterBouton(event, x + 217, y + 9, 17, 16, Text.of('Fermer'), marcheQuitterEcran)
  } else {
    marcheAjouterBouton(event, x + 16, y + 125, 102, 24, Text.of('Retour'), () => marcheMontrerEcran(-1))
    marcheAjouterBouton(event, x + 128, y + 125, 102, 24, Text.of('Confirmer l’achat'), marchePayerClient)
  }
})

function marcheReliefClient(g, x, y, w, h, actif, survole) {
  let base = survole ? 0xffe6c27b : actif ? 0xfffaf3e0 : 0xffe3d5bb
  g.fill(x, y, x + w, y + h, 0xff8f602e | 0)
  g.fill(x + 1, y + 1, x + w - 1, y + h - 1, base | 0)
  g.fill(x + 1, y + 1, x + w - 1, y + 2, 0xffffe6ae | 0)
}
function marcheTraceClient(g, texte, x, y, couleur) {
  let font = Client.font
  if (typeof texte == 'string') g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'](font, texte, x, y, couleur, false)
  else g['drawString(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int,int,boolean)'](font, texte, x, y, couleur, false)
}
function marcheCentreeClient(g, texte, x, y, couleur) {
  let nom = typeof texte == 'string' ? texte : String(texte.getString())
  marcheTraceClient(g, texte, x - Math.floor(Client.font['width(java.lang.String)'](nom) / 2), y, couleur)
}
function marcheSurvoleClient(b, mx, my) { return b.active && (b.isMouseOver(mx, my) || b.isFocused()) }
function marchePrixClient(lot) { return lot.prix + (lot.prix == 1 ? ' méreau' : ' méreaux') }
function marcheEtiquetteClient(lot) {
  let nom = String(marcheNomClient(lot).getString()), font = Client.font
  return font['width(java.lang.String)'](nom) <= 73 ? nom : String(font.plainSubstrByWidth(nom, 67)) + '…'
}
function marcheRendreOffres(g, x, y, mx, my) {
  let bulle = null
  marcheDonnees.lots.forEach((lot, i) => {
    let b = marcheBoutonsClient[i], [u, v] = marcheCaseClient(x, y, i)
    if (!b) return
    b.active = !lot.etat && !marcheAttenteClient
    marcheReliefClient(g, u, v, 108, 48, b.active, marcheSurvoleClient(b, mx, my))
    g.fill(u + 6, v + 9, u + 28, v + 31, 0xffe7d4ae | 0)
    g.renderItem(lot.pile, u + 9, v + 12)
    marcheTraceClient(g, marcheEtiquetteClient(lot), u + 32, v + 11, MARCHE_ENCRE)
    marcheCentreeClient(g, '×' + lot.n, u + 17, v + 34, 0xff574532 | 0)
    marcheTraceClient(g, marchePrixClient(lot), u + 32, v + 23, 0xff6b421e | 0)
    if (lot.etat) marcheTraceClient(g, MARCHE_MOTIFS[lot.etat], u + 32, v + 35, 0xff574532 | 0)
    if (mx >= u && mx < u + 108 && my >= v && my < v + 48) bulle = marcheNomClient(lot)
  })
  let fermer = marcheBoutonsClient[marcheDonnees.lots.length]
  if (fermer) {
    marcheReliefClient(g, x + 217, y + 9, 17, 16, true, marcheSurvoleClient(fermer, mx, my))
    marcheCentreeClient(g, '×', x + 225, y + 13, MARCHE_ENCRE)
  }
  if (bulle) g['renderTooltip(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int)'](Client.font, bulle, mx, my)
}
function marcheRendreConfirmation(g, x, y, mx, my) {
  let lot = marcheDonnees.lots[marcheChoixClient], retour = marcheBoutonsClient[0], confirmer = marcheBoutonsClient[1]
  if (!lot || !retour || !confirmer) return
  confirmer.active = !marcheAttenteClient && !lot.etat
  g.fill(x + 107, y + 43, x + 139, y + 75, 0xffe7d4ae | 0)
  g.renderItem(lot.pile, x + 115, y + 51)
  marcheCentreeClient(g, Text.of(lot.n + ' × ').append(marcheNomClient(lot)), x + 123, y + 84, MARCHE_ENCRE)
  marcheCentreeClient(g, marchePrixClient(lot), x + 123, y + 98, 0xff6b421e | 0)
  if (lot.etat) marcheCentreeClient(g, MARCHE_MOTIFS[lot.etat], x + 123, y + 110, 0xff574532 | 0)
  marcheReliefClient(g, x + 16, y + 125, 102, 24, true, marcheSurvoleClient(retour, mx, my))
  marcheReliefClient(g, x + 128, y + 125, 102, 24, confirmer.active, marcheSurvoleClient(confirmer, mx, my))
  marcheCentreeClient(g, 'Retour', x + 67, y + 133, MARCHE_ENCRE)
  marcheCentreeClient(g, marcheAttenteClient ? 'Un instant…' : 'Confirmer l’achat', x + 179, y + 133, MARCHE_ENCRE)
}
NativeEvents.onEvent($MarcheRendu, event => {
  let e = event.getScreen()
  if (e != marcheEcranClient || !marcheDonnees) return
  let g = event.getGuiGraphics(), [x, y] = marcheCadreClient(e), mx = event.getMouseX(), my = event.getMouseY()
  event.setCanceled(true)
  g.fill(0, 0, e.width, e.height, 0x990c0907 | 0)
  g.fill(x - 2, y + 3, x + 250, y + 177, 0xff22170f | 0)
  g.fill(x, y, x + 246, y + 172, 0xff422b1f | 0)
  g.fill(x + 3, y + 3, x + 243, y + 169, 0xffd3a152 | 0)
  g.fill(x + 5, y + 5, x + 241, y + 167, 0xfff1e5cb | 0)
  marcheTraceClient(g, MARCHE_CLIENT_TITRE, x + 12, y + 12, MARCHE_ENCRE)
  marcheTraceClient(g, 'Bourse ' + marcheDonnees.solde + '    ·    Réserve ' + marcheDonnees.reserve, x + 12, y + 25, 0xff694923 | 0)
  g.fill(x + 12, y + 35, x + 234, y + 36, 0xffc7ac7d | 0)
  if (marcheMessageClient) marcheCentreeClient(g, marcheMessageClient, x + 123, y + 154, 0xff654124 | 0)
  if (marcheChoixClient < 0) marcheRendreOffres(g, x, y, mx, my)
  else marcheRendreConfirmation(g, x, y, mx, my)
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
    if (ouvrir || reponse == 'livre' || reponse == 'nouveau' || (avant && d.rotation != avant.rotation)) marcheMontrerEcran(-1)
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
