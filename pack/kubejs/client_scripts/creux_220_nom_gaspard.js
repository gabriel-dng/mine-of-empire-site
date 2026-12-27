// Dégage le nom de Gaspard quand un visiteur apparaît juste derrière lui.
let nomGaspard = null, nomGaspardMonde = null, nomGaspardTic = 0
const $NomGaspardFaux = Java.loadClass('net.neoforged.neoforge.common.util.TriState').FALSE
const $NomGaspardVisiteur = Platform.isLoaded('minecolonies') ? Java.loadClass('com.minecolonies.core.entity.visitor.VisitorCitizen') : null
// Le nom de Gaspard couvre environ 1 bloc de chaque côté de lui (mesuré sur une capture), celui du visiteur en ajoute un peu.
const NOM_GASPARD_ECART = 1.3
if ($NomGaspardVisiteur && Platform.isLoaded('easy_npc')) {
  ClientEvents.tick(() => {
    let l = Client.level, p = Client.player
    if (l != nomGaspardMonde) { nomGaspardMonde = l; nomGaspard = null; nomGaspardTic = 0 }
    if (!l || !p || nomGaspardTic++ % 10 || nomGaspard && nomGaspard.isAlive()) return
    nomGaspard = null
    l.entitiesForRendering().forEach(e => {
      // Les étiquettes de commande du serveur ne sont pas synchronisées au client.
      if (String(e.type) != 'easy_npc:humanoid' || !e.isAlive()) return
      let nom = e.getCustomName()
      if (nom && String(nom.getString()) == 'Gaspard · Recruteur') nomGaspard = e
    })
  })
  // NeoForge consulte canRender avant l'appel à RenderBipedCitizen.renderNameTag.
  NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderNameTagEvent'), e => {
    if (!nomGaspard) return
    let v = e.getEntity(), p = Client.player
    if (!(v instanceof $NomGaspardVisiteur) || !p || !nomGaspard.isAlive() || p.distanceToSqr(nomGaspard) > 25) return
    let gx = nomGaspard.x - p.x, gz = nomGaspard.z - p.z, vx = v.x - p.x, vz = v.z - p.z
    let avance = gx * vx + gz * vz, g2 = gx * gx + gz * gz, travers = gx * vz - gz * vx
    // Écart vu du joueur, ramené à la distance de Gaspard.
    if (avance > g2 && travers * travers * g2 <= avance * avance * NOM_GASPARD_ECART * NOM_GASPARD_ECART) {
      e.setCanRender($NomGaspardFaux)
    }
  })
}
