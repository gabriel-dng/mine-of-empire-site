// Assis au feu (server_scripts/creux_244_halte.js) : la vue se resserre un peu, en douceur. Suit l'option « Effets de champ de vision ».
let haltAssisClient = false, haltPart = 0, haltVu = 0
NetworkEvents.dataReceived('creux_halte', event => { haltAssisClient = event.data.getBoolean('assis') })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ViewportEvent$ComputeFov'), event => {
  let t = Date.now(), pas = Math.min(0.1, (t - haltVu) / 2000)
  haltVu = t
  if (haltAssisClient && (!Client.player || !Client.player.isPassenger())) haltPart = Math.max(0, haltPart - pas)
  else haltPart = haltAssisClient ? Math.min(1, haltPart + pas) : Math.max(0, haltPart - pas)
  if (haltPart <= 0 || !event.usedConfiguredFov()) return
  let doux = haltPart * haltPart * (3 - 2 * haltPart)
  event.setFOV(event.getFOV() * (1 - 0.1 * doux * Client.options.fovEffectScale().get()))
})
ClientEvents.loggedOut(() => { haltAssisClient = false; haltPart = 0 })
