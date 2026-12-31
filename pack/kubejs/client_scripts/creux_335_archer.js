// D-335. LocalPlayer.aiStep lit ces valeurs avant de multiplier les deux axes par 0,2.
// Ne modifier que le côté. Le serveur reçoit le sens du pas, jamais la vitesse ni les dégâts.
let pas335Sens = 0
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.MovementInputUpdateEvent'), event => {
  let p = event.getEntity(), a = KL.archer, entree = event.getInput()
  if (p != Client.player || !klEtat.ouvert || klEtat.classe != 'archer' || !a || !a.lateral ||
      !p.isUsingItem() || String(p.getUseItem().id) != 'minecraft:bow' || !p.isAlive() || p.isSpectator() ||
      p.isPassenger() || p.isFallFlying() || Client.screen) { pas335Sens = 0; return }
  let sens = entree.leftImpulse > 0 ? 1 : entree.leftImpulse < 0 ? -1 : 0
  if (sens != pas335Sens || sens && p.getTicksUsingItem() <= 1) {
    p.sendData('creux_pas_arc', { sens: sens })
    pas335Sens = sens
  }
  // Le Faucon rend déjà la marche sur les deux axes. Le sens du pas reste annoncé.
  if (typeof faReste == 'undefined' || !faReste || faErreur) entree.leftImpulse *= a.lateral / 0.2
})
ClientEvents.loggedOut(() => { pas335Sens = 0 })
