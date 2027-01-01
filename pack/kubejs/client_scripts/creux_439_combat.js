// D-439. Le serveur annonce la prochaine munition et les charges. La touche se règle dans Contrôles.
let combat439Touche = null, combat439Fleche = '', combat439Charges = 0, combat439Max = 0
let carquois446 = null
const $PileCarquois446 = Java.loadClass('net.minecraft.world.item.ItemStack')
const $Charge446 = Java.loadClass('net.minecraft.core.component.DataComponents').CHARGED_PROJECTILES
const $Combat439Texte = Java.loadClass('net.minecraft.network.chat.Component$Serializer')
function combat439Arme(pile) {
  let id = String(pile.id)
  return id == 'minecraft:bow' || id == 'creux:arc_erable' || pile.hasTag('creux:pratique_arbalete')
}
NetworkEvents.dataReceived('creux_fleche_choisie', event => {
  carquois446 = event.data.getBoolean('carquois') ? {
    icone: Client.level && event.data.contains('icone', 10) ?
      $PileCarquois446.parseOptional(Client.level.registryAccess(), event.data.getCompound('icone')) : null,
    arme: String(event.data.getString('arme')), chargee: event.data.getBoolean('chargee'), nombre: event.data.getInt('nombre')
  } : null
  let json = String(event.data.getString('nom'))
  let texte = json && Client.level && $Combat439Texte['fromJson(java.lang.String,net.minecraft.core.HolderLookup$Provider)'](json, Client.level.registryAccess())
  combat439Fleche = texte ? String(texte.getString()) : ''
})
NetworkEvents.dataReceived('creux_charges_soin', event => {
  combat439Charges = event.data.getInt('nombre')
  combat439Max = event.data.getInt('max')
})
ClientEvents.tick(() => {
  if (!combat439Touche) Client.options.keyMappings.forEach(k => {
    if (String(k.getName()) == 'key.kubejs.choix_fleche') combat439Touche = k
  })
  let appui = false
  while (combat439Touche && combat439Touche.consumeClick()) appui = true
  if (appui && Client.player && !Client.screen) Client.player.sendData('creux_fleche_suivante', {})
})
ClientEvents.loggedOut(() => { carquois446 = null; combat439Fleche = ''; combat439Charges = 0; combat439Max = 0 })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  let p = Client.player
  if (!p || !p.isAlive() || p.isSpectator() || Client.screen || Client.options.hideGui) return
  let main = p.mainHandItem, texte = combat439Fleche ? 'Prochaine munition : ' + combat439Fleche : ''
  if (combat439Max && (main.hasTag('creux:sceptres') || klBatonSoin(main)))
    texte = 'Charges de soin : ' + combat439Charges + '/' + combat439Max
  else if (carquois446) {
    let arme = p.isUsingItem() ? p.getUseItem() : combat439Arme(main) ? main : p.offHandItem
    if (String(arme.id) != carquois446.arme) return
    let charge = arme.get($Charge446), chargee = !!charge && !charge.isEmpty()
    if (chargee != carquois446.chargee || (!chargee && !p.isUsingItem())) return
    let g = event.getGuiGraphics(), f = Client.font
    let suffixe = ' ×' + carquois446.nombre
    let largeur = Math.min(148, Math.floor(g.guiWidth() / 2) - 46) - f['width(java.lang.String)'](suffixe)
    let nom = combat439Fleche
    if (f['width(java.lang.String)'](nom) > largeur)
      nom = f['plainSubstrByWidth(java.lang.String,int)'](nom, largeur - 7) + '…'
    let ligne = nom + suffixe, w = f['width(java.lang.String)'](ligne)
    // À droite du viseur : la barre du geste et l’indicateur d’attaque gardent le centre, les messages le bas.
    let x = Math.floor(g.guiWidth() / 2) + 41, y = Math.floor(g.guiHeight() / 2) + 7
    g['fill(int,int,int,int,int)'](x - 21, y - 5, x + w + 4, y + 13, 0x9921150d | 0)
    if (carquois446.icone) g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](carquois446.icone, x - 19, y - 4)
    g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](f, ligne, x, y, 0xffffe7b5 | 0)
    return
  }
  if (!texte) return
  let g = event.getGuiGraphics(), f = Client.font
  g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](f, texte,
    Math.floor((g.guiWidth() - f['width(java.lang.String)'](texte)) / 2), Math.floor(g.guiHeight() / 2) + 32, -1)
})
