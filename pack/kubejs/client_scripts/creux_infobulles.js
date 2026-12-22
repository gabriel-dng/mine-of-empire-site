// Infobulles en bois sombre et laiton. Le jeu trace leur cadre par du code, sans image : NeoForge permet d'en changer les couleurs.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderTooltipEvent$Color'), event => {
  event.setBackground(0xF0241915 | 0)
  event.setBorderStart(0xFFD3A152 | 0)
  event.setBorderEnd(0xFF8F602E | 0)
})
