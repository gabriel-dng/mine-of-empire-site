// Repère de chasse temporaire, indépendant des camps et des repères personnels.
let clCarteVue = null, clCartePosee = '', clCarteTour = 0, clCarteErreur = false
NetworkEvents.dataReceived('creux_chasse_lune', e => { clCarteVue = String(e.data.getString('vue')) })
if (Platform.isLoaded('journeymap')) ClientEvents.tick(() => {
  if (!Client.player) { clCartePosee = ''; clCarteVue = null; clCarteTour = 0; clCarteErreur = false; return }
  if (clCarteErreur || ++clCarteTour < 240 || clCarteTour%20 || !clCarteVue || clCarteVue == clCartePosee) return
  try {
    let api = Java.loadClass('journeymap.api.client.impl.ClientAPI').INSTANCE
    let id = 'creux_chasse_lune', v = JSON.parse(clCarteVue)
    api.removeAllWaypoints(id)
    if (v) {
      let F = Java.loadClass('journeymap.api.v2.common.waypoint.WaypointFactory'), P = Java.loadClass('net.minecraft.core.BlockPos')
      let w = F['createClientWaypoint(java.lang.String,net.minecraft.core.BlockPos,java.lang.String,java.lang.String,boolean)'](
        id,new P(v.x,v.y+12,v.z),v.nom,'minecraft:overworld',false)
      w.setColor(0xe63c35)
      w.setShowBeacon(true)
      api.addWaypoint(id,w)
    }
    clCartePosee = clCarteVue
  } catch (err) {
    if (!clCarteErreur) console.error('[chasse lune] carte : '+err)
    clCarteErreur = true
  }
})
