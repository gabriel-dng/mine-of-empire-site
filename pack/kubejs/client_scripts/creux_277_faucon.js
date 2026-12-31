// Œil de faucon : marcher normalement arc tendu. Le ralenti est calculé ici, chez le joueur, juste après cet événement.
// Le serveur envoie un signe de vie toutes les demi-secondes ; sans lui, l'effet s'éteint seul en une seconde.
// Le ralenti est mesuré au premier tour, jamais supposé : si un mod l'enlevait déjà, le rendre deux fois ferait courir.
let faReste = 0, faPart = 1, faMesure = null, faErreur = false
function faArreter() { faReste = 0; faPart = 1; faMesure = null }
NetworkEvents.dataReceived('creux_faucon', event => {
  let n = 0, continu = false
  try { n = Math.max(0, Math.min(20, event.data.getInt('reste'))); continu = event.data.getBoolean('continu') } catch (err) {}
  if (n && !faReste && !continu && typeof $EfxMod != 'undefined' && $EfxMod && efxPossede($EfxMod, 'faucon')) {
    try { $EfxMod.faucon() } catch (err) { console.warn('[creux] geste du faucon : ' + err) }
  }
  if (n) faReste = n; else faArreter()
})
function faTend(p) {
  if (!p.isAlive() || !p.isUsingItem() || String(p.getUsedItemHand()) != 'MAIN_HAND' || p.isPassenger() || p.isSwimming() || p.isFallFlying()) return false
  return /^(BOW|CROSSBOW)$/.test(String(p.getUseItem().getItem().getUseAnimation(p.getUseItem())))
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.MovementInputUpdateEvent'), event => {
  if (!faReste || faErreur) return
  try {
    let p = event.getEntity(), i = event.getInput()
    if (p != Client.player) return
    if (!faTend(p)) { faPart = 1; faMesure = null; return }
    if (faPart < 1) {
      if (p.isSprinting()) p.setSprinting(false) // la marche, pas la course
      i.leftImpulse = i.leftImpulse / faPart; i.forwardImpulse = i.forwardImpulse / faPart
    }
    faMesure = { i: i, x: i.leftImpulse, z: i.forwardImpulse }
  } catch (err) { faErreur = true; faArreter(); console.error('[creux] Œil de faucon, marche : ' + err) }
})
ClientEvents.tick(event => {
  if (faReste > 0 && --faReste == 0) faArreter()
  if (!faMesure) return
  let m = faMesure, avant = Math.abs(m.x) > Math.abs(m.z) ? m.x : m.z, apres = Math.abs(m.x) > Math.abs(m.z) ? m.i.leftImpulse : m.i.forwardImpulse
  faMesure = null
  if (!avant) return
  let part = apres / avant
  faPart = part >= 0.1 && part < 0.99 ? part : 1
})
ClientEvents.loggedOut(() => faArreter())
