// Infobulles en bois sombre et laiton, branchées sur la grammaire commune CREUX_UI (D-064).
// Le jeu trace leur cadre par du code : NeoForge permet d'en unifier les couleurs partout, y compris pour Equipment Compare.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderTooltipEvent$Color'), event => {
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  let fond = ui ? ((0xF2000000 | (ui.C.BOIS_TRES_SOMBRE & 0x00FFFFFF)) | 0) : (0xF2241915 | 0)
  let haut = ui ? ui.C.LAITON : (0xFFD3A152 | 0)
  let bas = ui ? ui.C.LAITON_SOMBRE : (0xFF8F602E | 0)
  event.setBackground(fond)
  event.setBorderStart(haut)
  event.setBorderEnd(bas)
})
