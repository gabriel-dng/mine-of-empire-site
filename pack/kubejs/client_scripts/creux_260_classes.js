// Sous le viseur. Bâton en main, les lueurs : un soin prêt par lueur, celle qui revient se remplit. Autres classes : le repos du geste.
let clReserve = { max: 0 }, clDepuis = 0
NetworkEvents.dataReceived('creux_classe', event => {
  let d = event.data
  clReserve = { max: d.getInt('max'), lueurs: d.getInt('lueurs'), reste: d.getInt('reste'), duree: d.getInt('duree'), geste: d.getBoolean('geste') }; clDepuis = Date.now()
})
function clDessiner(g) {
  if (clReserve.geste) { // la barre d'un geste se remplit, brille un instant, puis s'en va
    let passe = (Date.now() - clDepuis) / 50
    if (passe > clReserve.duree + 12) { clReserve = { max: 0 }; return }
    if (passe >= clReserve.duree) clReserve.lueurs = 1
  }
  let n = clReserve.max, x = Math.floor(g.guiWidth() / 2) - n * 8 + 1, y = Math.floor(g.guiHeight() / 2) + 14
  for (let i = 0; i < n; i++) {
    let pleine = i < clReserve.lueurs, part = !pleine && i == clReserve.lueurs && clReserve.duree ? Math.max(0, Math.min(1, 1 - (clReserve.reste - (Date.now() - clDepuis) / 50) / clReserve.duree)) : 0
    let a = x + i * 16
    g.fill(a, y, a + 14, y + 6, 0xFF17100A | 0)
    if (pleine) { g.fill(a + 1, y + 1, a + 13, y + 5, 0xFFFFD45A | 0); g.fill(a + 1, y + 1, a + 13, y + 2, 0xFFFFF6CF | 0) }
    else if (part > 0) g.fill(a + 1, y + 1, a + 1 + Math.round(12 * part), y + 5, 0xFF7A6242 | 0)
  }
}
let clErreur = false
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiLayerEvent$Post'), event => {
  if (clErreur || !clReserve.max || String(event.getName()) != 'minecraft:hotbar' || !Client.player || Client.options.hideGui) return
  try { clDessiner(event.getGuiGraphics()) } catch (err) { clErreur = true; console.error('[creux] lueurs : ' + err) }
})
ClientEvents.loggedOut(() => { clReserve = { max: 0 } })

// D-440. Laisser la priorité aux raccourcis installés, y compris ceux propres au joueur.
let clTenue = null
ClientEvents.tick(() => {
  if (!Client.player) return
  if (!clTenue) {
    Client.options.keyMappings.forEach(k => { if (String(k.getName()) == 'key.kubejs.tenue') clTenue = k })
    if (!clTenue) return
    if (clTenue.isDefault()) Client.options.keyMappings.forEach(k => {
      if (k != clTenue && !clTenue.isUnbound() && k.getKey().equals(clTenue.getKey())) {
        clTenue.setKey(Java.loadClass('com.mojang.blaze3d.platform.InputConstants').UNKNOWN)
        Java.loadClass('net.minecraft.client.KeyMapping').resetMapping()
        Client.options.save()
        Client.player.tell('Inser est déjà utilisée. Choisissez une touche de tenue dans les contrôles.')
      }
    })
  }
  let appui = false
  while (clTenue.consumeClick()) appui = true
  if (appui && !clTenue.isUnbound() && !Client.screen) Client.player.sendData('creux_tenue', {})
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$InteractionKeyMappingTriggered'), e => {
  if (Client.player && e.isUseItem() && String(e.getHand()) == 'OFF_HAND' &&
      String(Client.player.mainHandItem.id) == 'minecraft:mace') {
    e.setSwingHand(false)
    e.setCanceled(true)
  }
})
