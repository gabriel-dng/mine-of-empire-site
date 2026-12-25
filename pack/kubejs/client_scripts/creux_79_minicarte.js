// Mini-carte : les personnages n'y sont qu'un point. Leur nom reste sur la grande carte ; celui des joueurs, partout.
// JourneyMap affiche toujours le nom d'une créature nommée : aucun réglage ne l'ôte.
if (Platform.isLoaded('journeymap')) {
  Java.loadClass('journeymap.api.v2.common.event.ClientEventRegistry').ENTITY_RADAR_UPDATE_EVENT.subscribe('kubejs', e => {
    if (String(e.getType()) != 'MOB' || String(e.getActiveUiState().ui) != 'Minimap') return
    let nom = e.getWrappedEntity()
    if (nom.getCustomName()) nom['setCustomName(net.minecraft.network.chat.Component)'](null)
  })
}
// Sous la mini-carte, certains lieux ont leur vrai nom : JourneyMap n'y connaît que le paysage de la surface (« Pâturage » au fond de la mine).
const MC_LIEUX = [ // nom, puis boîte x y z, x y z
  ['La Carrière', 320, 80, -9395, 338, 104, -9319]
]
if (Platform.isLoaded('journeymap')) {
  try {
    let Source = Java.loadClass('journeymap.client.ui.theme.ThemeLabelSource'), Case = Java.loadClass('journeymap.client.ui.theme.ThemeLabelSource$InfoSlot')
    let cle = String(Source.Biome.getKey()), origine = Source.Biome
    Source.values.put(cle, new Case['(java.lang.String,long,long,java.util.function.Supplier)'](cle, 1000, 1, () => {
      let p = Client.player, l = p && String(p.level.dimension) == 'minecraft:overworld' ? MC_LIEUX.find(q => p.x >= q[1] && p.x < q[4] && p.y >= q[2] && p.y < q[5] && p.z >= q[3] && p.z < q[6]) : null
      return l ? Text.of(l[0]) : origine.getLabelText(Date.now())
    }))
  } catch (x) { console.error('[Mini-carte] ' + x) }
}
