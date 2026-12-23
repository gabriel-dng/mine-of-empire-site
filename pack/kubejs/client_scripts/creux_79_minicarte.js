// Mini-carte : les personnages n'y sont qu'un point. Leur nom reste sur la grande carte ; celui des joueurs, partout.
// JourneyMap affiche toujours le nom d'une créature nommée : aucun réglage ne l'ôte.
if (Platform.isLoaded('journeymap')) {
  Java.loadClass('journeymap.api.v2.common.event.ClientEventRegistry').ENTITY_RADAR_UPDATE_EVENT.subscribe('kubejs', e => {
    if (String(e.getType()) != 'MOB' || String(e.getActiveUiState().ui) != 'Minimap') return
    let nom = e.getWrappedEntity()
    if (nom.getCustomName()) nom['setCustomName(net.minecraft.network.chat.Component)'](null)
  })
}
