// Les camps des bandes, en repères JourneyMap : mini-carte, grande carte, et une icône au loin, au-dessus des arbres.
// La liste vient du serveur (server_scripts/creux_237_camps.js). Rien n'est enregistré : un camp pris disparaît partout.
const RVC_REPERE = { mod: 'creux_camps', nom: 'Camp', couleur: 0xc8502e }
let rvcListe = '[]', rvcPosee = '[]', rvcEntree = 0, rvcTour = 0, rvcFaute = false

NetworkEvents.dataReceived('creux_camps', e => { rvcListe = String(e.data.getString('vue')) })
function rvcMarquer() {
  let api = Java.loadClass('journeymap.api.client.impl.ClientAPI').INSTANCE
  let Fabrique = Java.loadClass('journeymap.api.v2.common.waypoint.WaypointFactory'), Pos = Java.loadClass('net.minecraft.core.BlockPos')
  api.removeAllWaypoints(RVC_REPERE.mod)
  JSON.parse(rvcListe).forEach(a => {
    // Vingt blocs plus haut que le feu : l'icône dépasse les arbres.
    let w = Fabrique['createClientWaypoint(java.lang.String,net.minecraft.core.BlockPos,java.lang.String,java.lang.String,boolean)'](RVC_REPERE.mod, new Pos(a[0], a[1] + 20, a[2]), RVC_REPERE.nom, 'minecraft:overworld', false)
    w.setColor(RVC_REPERE.couleur)
    w.setShowBeacon(false)
    api.addWaypoint(RVC_REPERE.mod, w)
  })
  rvcPosee = rvcListe
}
if (Platform.isLoaded('journeymap')) ClientEvents.tick(() => {
  if (!Client.player) { rvcListe = '[]'; rvcPosee = '[]'; rvcEntree = 0; return }
  if (++rvcTour % 20 || rvcFaute) return
  if (!rvcEntree) rvcEntree = Date.now()
  if (rvcListe == rvcPosee || Date.now() - rvcEntree < 12000) return // JourneyMap se prépare en entrant dans le monde
  try { rvcMarquer() } catch (err) { rvcFaute = true; console.error('[Camps] ' + err) }
})
