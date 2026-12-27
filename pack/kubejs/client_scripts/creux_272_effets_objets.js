// Un ancien JAR garde le circuit des classes et ignore celui-ci.
let objClient = null
if (Platform.isLoaded('creux_effets')) try { objClient = Java.loadClass('fr.creux.effets.Objets') } catch (err) {}
let objVersionAnnoncee = -1
function objDire() {
  if (!objClient || !Client.player) return
  let v = objClient.enPanne() ? 0 : objClient.VERSION
  Client.player.sendData('creux_objets_pret', { v: v })
  objVersionAnnoncee = v
}
NetworkEvents.dataReceived('creux_objets_qui', () => objDire())
NetworkEvents.dataReceived('creux_objets', event => { if (objClient) objClient.recevoir(event.data) })
ClientEvents.loggedIn(() => { objVersionAnnoncee = -1; objDire() })
ClientEvents.tick(() => {
  if (objClient && (objVersionAnnoncee < 0 || objVersionAnnoncee > 0 && objClient.enPanne())) objDire()
})
