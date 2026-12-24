// Une ligne personnelle, sans occuper la barre d'action ni le panneau d'attaque.
let projetTexte = '', projetRecuA = 0, projetErreur = false
NetworkEvents.dataReceived('creux_projet', event => {
  projetTexte = String(event.data.getString('ligne'))
  projetRecuA = Date.now()
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  if (!projetTexte || projetErreur || !Client.player || Client.options.hideGui || Date.now() - projetRecuA > 5000) return
  try {
    let g = event.getGuiGraphics(), l = Client.font['width(java.lang.String)'](projetTexte)
    let y = typeof attaque != 'undefined' && attaque ? 102 : 36
    let pose = g.pose(), k = Math.min(1, (g.guiWidth() - 24) / (l + 12))
    pose.pushPose()
    try {
      pose.translate(8, y, 0)
      pose.scale(k, k, 1)
      g.fill(0, 0, l + 12, 16, 0xD0140E0A | 0)
      g.renderOutline(0, 0, l + 12, 16, 0xFF8A5A2C | 0)
      g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](Client.font, projetTexte, 6, 4, 0xFFFFDB82 | 0)
    } finally { pose.popPose() }
  } catch (err) { projetErreur = true; console.error('[creux] ligne projet : ' + err) }
})

// L'écran ne calcule aucun droit. Les actions repassent par les commandes du serveur.
NetworkEvents.dataReceived('creux_arbre', event => {
  let d = event.data
  if (Platform.isLoaded('creux_arbre')) {
    Java.loadClass('creux.arbre.Arbre').afficher(String(d.getString('json')), d.getBoolean('ouvrir'))
  } else if (d.getBoolean('ouvrir')) {
    Client.player.tell(Text.of('Arbre absent du pack. Livre · Projets ou /projets suivre.').yellow())
  }
})
