// « La ville gagne du terrain. » : MineColonies l'envoie deux fois quand un bâtiment arrive tout construit (hôtel dressé, déménagement).
// La seconde, dans les cinq secondes, ne s'affiche pas.
const VILLE_GRANDIT = 'com.minecolonies.coremod.colonysizechange'
let villeGranditA = 0
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ClientChatReceivedEvent$System'), event => {
  if (event.isOverlay() || String(event.getMessage().getString()) != String(Text.translatable(VILLE_GRANDIT).getString())) return
  let t = Date.now()
  if (t - villeGranditA < 5000) event.setCanceled(true)
  else villeGranditA = t
})
