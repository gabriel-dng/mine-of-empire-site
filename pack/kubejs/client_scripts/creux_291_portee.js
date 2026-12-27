// Le tableau du chantier (D-351) : jamais un clic sans réponse. Le jeu ne clique une boîte qu'à trois blocs, un bloc à quatre et demi.
// Entre les deux, et un peu au-delà, le clic est signalé au serveur : il agit, ou répond « Approchez-vous ». Chantier fermé : rien ne change.
const PO_LOIN = 8, $PoBoite = Java.loadClass('net.minecraft.world.phys.AABB')
let poPlace = null, poTenue = false
function poRecevoir(t) { poPlace = t ? t.split(',').map(x => parseInt(x)) : null }
// Le jeu répète le clic tant que la touche reste enfoncée : au tableau, un appui vaut un seul geste. Seul le client sait qu'elle n'a pas été relâchée.
ClientEvents.tick(() => { poTenue = !!poPlace && Client.options.keyUse.isDown() })
// Relâchée puis réenfoncée entre deux tours : un vrai appui (1, jamais la répétition du clavier) compte toujours.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$MouseButton$Post'), event => {
  if (poTenue && event.getAction() == 1 && Client.options.keyUse.matchesMouse(event.getButton())) poTenue = false
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$Key'), event => {
  if (poTenue && event.getAction() == 1 && Client.options.keyUse.matches(event.getKey(), event.getScanCode())) poTenue = false
})
// Sa hauteur se lit dans son cadre : getBbHeight() rend zéro pour une boîte « interaction » (vu au client).
function poBoite(e) { return String(e.type) == 'minecraft:interaction' && Math.abs(e.getBoundingBox().getYsize() - 2.5) < 0.01 }
/** La partie du tableau visée, si rien ne la cache : { id, loin } */
function poVise(mc) {
  let p = mc.player, oeil = p.getEyePosition(), bout = oeil.add(p.getViewVector(1).scale(PO_LOIN)), r = null
  let boite = new $PoBoite(poPlace[0] - 3, poPlace[1] - 1, poPlace[2] - 3, poPlace[0] + 4, poPlace[1] + 4, poPlace[2] + 4)
  mc.level.getEntities(p, boite).forEach(e => {
    if (!poBoite(e)) return
    let c = e.getBoundingBox().clip(oeil, bout)
    if (!c.isPresent()) return
    let d = c.get().distanceTo(oeil)
    if (!r || d < r.loin) r = { id: e.getId(), loin: d }
  })
  if (!r) return null
  let mur = p.pick(PO_LOIN, 1, false) // un mur, l'herbe devant : le clic est pour eux
  return String(mur.getType()) == 'BLOCK' && mur.getLocation().distanceTo(oeil) < r.loin ? null : r
}
/** Arc, arbalète, trident, bouclier : au-delà de trois blocs, ils gardent leur geste, surtout pendant une attaque. */
function poArme(o) { return !o.isEmpty() && ['BOW', 'CROSSBOW', 'SPEAR', 'BLOCK'].indexOf(String(o.getUseAnimation()).toUpperCase()) >= 0 }
/** Le bouclier à gauche ne se lève qu'avec une arme ou rien à droite : une bûche, un seau, un lit se poseraient devant le tableau. */
function poSert(p) {
  let o = p.getMainHandItem()
  return poArme(o) || (o.isEmpty() || o.hasTag('minecraft:enchantable/weapon')) && poArme(p.getOffhandItem())
}
NetworkEvents.dataReceived('creux_tableau', event => poRecevoir(String(event.data.getString('place'))))
ClientEvents.loggedOut(() => { poPlace = null })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$InteractionKeyMappingTriggered'), event => {
  if (!poPlace || !event.isUseItem() || String(event.getHand()) != 'MAIN_HAND') return
  let mc = Client, p = mc.player
  if (!p || p.isSpectator()) return
  if (mc.hitResult && String(mc.hitResult.getType()) == 'ENTITY') { // assez près : le jeu s'en charge, une fois par appui
    let e = mc.hitResult.getEntity()
    if (poTenue && poBoite(e) && Math.abs(e.getX() - poPlace[0]) < 5 && Math.abs(e.getZ() - poPlace[2]) < 5) { event.setSwingHand(false); event.setCanceled(true) }
    return
  }
  if (poSert(p)) return
  let v = poVise(mc)
  if (!v) return
  // À portée normale, le clic est pour le tableau : la bûche en main ne se pose pas dans l'herbe derrière.
  if (v.loin <= p.blockInteractionRange()) event.setCanceled(true)
  if (poTenue) { event.setSwingHand(false); return }
  p.sendData('creux_tableau_clic', { id: v.id })
})
