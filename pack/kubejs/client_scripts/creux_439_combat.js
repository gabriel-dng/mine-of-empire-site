// D-439. Le serveur annonce la prochaine munition et les charges. La touche se règle dans Contrôles.
let combat439Touche = null, combat439Fleche = '', combat439Charges = 0, combat439Max = 0
const $Combat439Texte = Java.loadClass('net.minecraft.network.chat.Component$Serializer')
NetworkEvents.dataReceived('creux_fleche_choisie', event => {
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
ClientEvents.loggedOut(() => { combat439Fleche = ''; combat439Charges = 0; combat439Max = 0 })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  let p = Client.player
  if (!p || !p.isAlive() || p.isSpectator() || Client.screen || Client.options.hideGui) return
  let main = p.mainHandItem, texte = combat439Fleche ? 'Prochaine munition : ' + combat439Fleche : ''
  if (combat439Max && (main.hasTag('creux:sceptres') || klBatonSoin(main)))
    texte = 'Charges de soin : ' + combat439Charges + '/' + combat439Max
  if (!texte) return
  let g = event.getGuiGraphics(), f = Client.font
  g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](f, texte,
    Math.floor((g.guiWidth() - f['width(java.lang.String)'](texte)) / 2), Math.floor(g.guiHeight() / 2) + 32, -1)
})
