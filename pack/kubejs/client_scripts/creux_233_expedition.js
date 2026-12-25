// Le grondement : même emplacement que l'assaut, qui interrompt la sortie.
let exVue = null, exVis = 0
NetworkEvents.dataReceived('creux_sortie', ev => {
  let d = ev.data, ligne = String(d.getString('ligne'))
  exVue = ligne ? { ligne: ligne, prime: String(d.getString('prime')), part: d.getDouble('part'), alerte: d.getBoolean('alerte'), fin: Date.now() + 2500 } : null
  if (!exVue) { exVis = 0; exChoix = null }
  if (typeof CREUX_UI != 'undefined') CREUX_UI.hud.signalerCombat(!!exVue, 48)
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), ev => {
  if (!exVue) return
  let ui = typeof CREUX_UI == 'undefined' ? null : CREUX_UI
  if (!Client.player || Date.now() > exVue.fin) {
    exVue = null; exVis = 0
    if (ui) ui.hud.signalerCombat(false)
    return
  }
  if (Client.options.hideGui) return
  let g = ev.getGuiGraphics(), v = exVue
  if (!ui) {
    g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](Client.font, v.ligne, 8, 36, -1)
    g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](Client.font, v.prime, 8, 48, -1)
    return
  }
  exVis = ui.lissage(exVis, 1, 58, ui.dt('hud_sortie'))
  let z = ui.hud.zoneAttaque(g.guiWidth(), g.guiHeight())
  // « L'atelier » : même fond que le panneau d'attaque (creux_193).
  if (typeof atelierSur == 'function' && atelierSur(g, 'sortie', (p, k, A) => {
    let x = z.x * k, y = z.y * k, l = z.l * k, c = 9.7 * k
    p.voile(ui.estReduit() ? 0 : (exVis - 1) * 18 * k, 0, exVis)
    p.pave(x, y, l, 48 * k, 4 * k, 0xc017100c | 0)
    p.pave(x, y + 5 * k, 2 * k, 38 * k, k, v.alerte ? A.ALERTE : A.LAITON)
    p.ecrire(1, c, p.court(1, c, v.ligne, l - 17 * k), x + 9 * k, y + 14.5 * k, v.alerte ? 0xffffa090 | 0 : A.OR)
    p.jauge(x + 9 * k, y + 21 * k, l - 17 * k, 6 * k, p.suivre('sortie', v.part, 0.18), A.BOIS, v.alerte ? A.ALERTE : A.LAITON)
    p.ecrire(0, c, p.court(0, c, v.prime, l - 17 * k), x + 9 * k, y + 40 * k, A.CRAIE)
  })) return
  let accent = v.alerte ? ui.C.ROUGE_CLAIR : ui.C.LAITON_CLAIR
  let x = z.x + (ui.estReduit() ? 0 : Math.round((1 - exVis) * -18)), y = z.y
  ui.cadreHud(g, x, y, z.l, 48, { alpha: exVis, accent: accent })
  ui.ecrire(g, ui.tronquer(v.ligne, z.l - 16), x + 8, y + 7, ui.alpha(accent, exVis), true)
  ui.barre(g, 'sortie', x + 8, y + 21, z.l - 16, 6, v.part, { alpha: exVis, clair: v.alerte ? ui.C.ROUGE_CLAIR : ui.C.OR_VIF, sombre: v.alerte ? ui.C.ROUGE_SOMBRE : ui.C.AMBRE, fond: ui.C.HUD_CREUX })
  ui.ecrire(g, ui.tronquer(v.prime, z.l - 16), x + 8, y + 33, ui.alpha(ui.C.CRAIE, exVis), true)
})
// Le choix : une ligne encadrée sous le viseur, à l'écart du tchat.
let exChoix = null
NetworkEvents.dataReceived('creux_choix', ev => {
  let t = String(ev.data.getString('texte'))
  exChoix = t ? { texte: t, etat: ev.data.getInt('etat'), fin: Date.now() + 2600 } : null
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), ev => {
  if (!exChoix) return
  if (Date.now() > exChoix.fin) { exChoix = null; return }
  if (Client.options.hideGui || Client.screen) return
  let g = ev.getGuiGraphics(), l = Client.font['width(java.lang.String)'](exChoix.texte), x = Math.floor((g.guiWidth() - l) / 2), y = Math.floor(g.guiHeight() / 2) + 24
  if (typeof CREUX_UI == 'undefined') { g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](Client.font, exChoix.texte, x, y + 6, -1); return }
  x = Math.max(14, Math.min(x, g.guiWidth() - CREUX_UI.hud.zoneGroupe(g.guiWidth(), g.guiHeight()).largeur - 15 - l)) // fenêtre étroite : à gauche des vignettes du groupe
  if (typeof atelierSur == 'function' && atelierSur(g, 'choix', (p, k, A) => {
    let c = 9.7 * k, w = p.largeur(1, c, exChoix.texte), h = 20 * k, X = Math.max(8 * k, Math.min((p.l - w) / 2 - 9 * k, (g.guiWidth() - CREUX_UI.hud.zoneGroupe(g.guiWidth(), g.guiHeight()).largeur - 6) * k - w - 18 * k))
    p.pave(X, y * k, w + 18 * k, h, 4 * k, 0xc017100c | 0)
    p.contour(X, y * k, w + 18 * k, h, 4 * k, 0.8 * k, exChoix.etat == 1 ? 0xff8fc46f | 0 : A.LAITON)
    p.centrer(1, c, exChoix.texte, X + 9 * k + w / 2, y * k + h / 2, [A.CRAIE, 0xffb5e08f | 0, A.OR][exChoix.etat])
  })) return
  let ui = CREUX_UI, c = [ui.C.LAITON_CLAIR, ui.C.VERT_CLAIR, ui.C.OR_VIF][exChoix.etat]
  ui.cadreHud(g, x - 9, y, l + 18, 20, { alpha: 1, accent: c })
  ui.ecrire(g, exChoix.texte, x, y + 6, c, true)
})
// Coups portés au filon : des pastilles sous le viseur, une par coup.
let exCoups = null
NetworkEvents.dataReceived('creux_filon', ev => { exCoups = { n: ev.data.getInt('n'), sur: ev.data.getInt('sur'), fin: Date.now() + 1400 } })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), ev => {
  if (!exCoups) return
  if (Date.now() > exCoups.fin) { exCoups = null; return }
  if (Client.options.hideGui || Client.screen) return
  let g = ev.getGuiGraphics(), x = Math.floor(g.guiWidth() / 2) - Math.floor((exCoups.sur * 9 - 2) / 2), y = Math.floor(g.guiHeight() / 2) + 14
  for (let k = 0; k < exCoups.sur; k++) {
    g['fill(int,int,int,int,int)'](x + k * 9 - 1, y - 1, x + k * 9 + 8, y + 5, 0xC0140E0A | 0)
    g['fill(int,int,int,int,int)'](x + k * 9, y, x + k * 9 + 7, y + 4, (k < exCoups.n ? 0xFFF2C14E : 0xFF4A3B2E) | 0)
  }
})
// Clic maintenu sur un filon : le jeu ne répète pas les coups sur une entité, on le fait à sa place toutes les demi-secondes.
// Un appui commencé sur un filon n'entame jamais la roche : le clic est relâché dès que le viseur tombe sur un bloc.
let exAppui = 0, exSurFilon = false
ClientEvents.tick(() => {
  if (!exVue || !Client.player || Client.screen || !Client.options.keyAttack.isDown()) { exAppui = 0; exSurFilon = false; return }
  let vise = Client.hitResult, quoi = vise ? String(vise.getType()) : '', e = quoi == 'ENTITY' ? vise.getEntity() : null
  if (exSurFilon && quoi == 'BLOCK') { Client.options.keyAttack.setDown(false); return }
  let filon = !!e && String(e.type) == 'minecraft:interaction'
  if (filon) exSurFilon = true
  if (++exAppui % 10 || !filon) return
  Client.gameMode.attack(Client.player, e)
  Client.player.swing('main_hand')
})
