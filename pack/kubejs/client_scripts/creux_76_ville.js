// Messages de la ville, silence des alertes IPN en combat et bref résumé au retour à Port-Sec.
const VILLE_GRANDIT = 'com.minecolonies.coremod.colonysizechange'
const VILLE_REFUS = 'com.minecolonies.coremod.permission.no'
const VILLE_CENTRE_X = 0, VILLE_CENTRE_Z = -9000
let villeGranditA = 0
let villeAvis = null // { titre, detail, debut, fin, icone, accent }
let villeVis = 0
let villeErreur = false

// Suivi de sortie hors de la ville (purement client, aucune règle modifiée).
let sortie = { dehors: false, debut: 0, distMax: 0, objetsDepart: 0, xpDepart: 0 }

function villeCompterObjets(player) {
  let inv = player.getInventory(), total = 0
  for (let i = 0; i < 36; i++) {
    let pile = inv.getItem(i)
    if (pile && !pile.isEmpty()) total += pile.count
  }
  return total
}

function villeNotifier(titre, detail, icone, dureeMs) {
  let maintenant = typeof CREUX_UI != 'undefined' ? CREUX_UI.temps() : Date.now()
  villeAvis = {
    titre: String(titre),
    detail: String(detail || ''),
    icone: icone || 'etoile',
    debut: maintenant,
    fin: maintenant + (dureeMs || 4500)
  }
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ClientChatReceivedEvent$System'), event => {
  let msg = String(event.getMessage().getString())
  // Supprime les avertissements de durabilité d'Inventory Profiles Next (gênants en plein combat, 20-combat.png).
  if (/^\s*IPN\s*[-–:]/i.test(msg) || /Durabilité de\s*«.*»\s*:\s*\d+/i.test(msg)) {
    event.setCanceled(true)
    return
  }
  if (event.isOverlay()) return
  // Un clic refusé par la ville répond au-dessus de la barre, pas dans le tchat.
  if (msg == String(Text.translatable(VILLE_REFUS).getString())) {
    event.setCanceled(true)
    Client.gui.setOverlayMessage(Text.translatable(VILLE_REFUS).yellow(), false)
    return
  }
  if (msg == String(Text.translatable(VILLE_GRANDIT).getString())) {
    let t = Date.now()
    if (t - villeGranditA < 5000) { event.setCanceled(true); return }
    villeGranditA = t
    villeNotifier('Port-Sec s’agrandit', 'La ville gagne du terrain.', 'marteau', 3800)
  }
})

// Résumé discret au retour en ville après une expédition (> 220 blocs, >= 45 s).
let villeTick = 0
ClientEvents.tick(() => {
  if (++villeTick % 20 != 5) return
  if (!Client.player || !Client.level) { sortie.dehors = false; villeAvis = null; return }
  let dim = String(Client.level.dimension)
  if (dim != 'minecraft:overworld') return
  let p = Client.player
  let dx = p.x - VILLE_CENTRE_X, dz = p.z - VILLE_CENTRE_Z
  let dist = Math.sqrt(dx * dx + dz * dz)
  let maintenant = Date.now()

  if (!sortie.dehors && dist > 220) {
    sortie.dehors = true
    sortie.debut = maintenant
    sortie.distMax = dist
    sortie.objetsDepart = villeCompterObjets(p)
    sortie.xpDepart = p.totalExperience || 0
  } else if (sortie.dehors) {
    if (dist > sortie.distMax) sortie.distMax = dist
    if (dist <= 120) {
      let dureeSec = Math.round((maintenant - sortie.debut) / 1000)
      let gainObj = Math.max(0, villeCompterObjets(p) - sortie.objetsDepart)
      let gainXp = Math.max(0, (p.totalExperience || 0) - sortie.xpDepart)
      let distM = Math.round(sortie.distMax)
      sortie.dehors = false
      if (dureeSec >= 45) {
        let morceaux = []
        if (gainObj > 0) morceaux.push('+' + gainObj + (gainObj > 1 ? ' objets' : ' objet'))
        if (gainXp > 0) morceaux.push('+' + gainXp + ' XP')
        morceaux.push(distM >= 1000 ? (distM / 1000).toFixed(1).replace('.', ',') + ' km' : distM + ' m')
        villeNotifier('Retour à Port-Sec', morceaux.join(' · '), 'boussole', 4600)
        if (typeof CREUX_UI != 'undefined') CREUX_UI.son('page')
      }
    }
  }
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  if (villeErreur || !Client.player || Client.options.hideGui || typeof CREUX_UI == 'undefined') return
  if (!villeAvis && villeVis <= 0.02) return
  try {
    let ui = CREUX_UI, g = event.getGuiGraphics(), maintenant = ui.temps()
    let z = ui.hud.zoneToastVille(g.guiWidth(), g.guiHeight())
    let actif = !!villeAvis && maintenant < villeAvis.fin && z.visible
    villeVis = ui.lissage(villeVis, actif ? 1 : 0, actif ? 58 : 42, ui.dt('ville_toast'))
    if (villeVis <= 0.02) { if (!actif) villeAvis = null; return }

    let a = ui.easeOutCubic(villeVis)
    let av = villeAvis
    if (!av) return
    if (ui.hud.blocs()) { ui.hud.blocs().avisVille(g, String(av.titre), String(av.detail || ''), a); return }
    let wTitre = ui.largeurTexte(av.titre)
    let wDetail = av.detail ? ui.largeurTexte(av.detail) : 0
    let w = Math.min(z.maxL, Math.max(118, Math.max(wTitre, wDetail) + 28))
    let h = av.detail ? 29 : 19
    let decalX = ui.estReduit() ? 0 : Math.round((1 - a) * -16)
    let x = z.x + decalX, y = z.y - h

    ui.cadreHud(g, x, y, w, h, { alpha: a, accent: ui.C.LAITON, fond: ui.C.HUD_FOND })
    ui.icone(g, av.icone, x + 8, y + (av.detail ? 7 : 6), ui.alpha(ui.C.LAITON_CLAIR, a))
    ui.ecrire(g, ui.tronquer(av.titre, w - 24), x + 19, y + 5, ui.alpha(ui.C.LAITON_CLAIR, a), true)
    if (av.detail) {
      ui.ecrire(g, ui.tronquer(av.detail, w - 24), x + 19, y + 16, ui.alpha(ui.C.CRAIE, a), true)
    }
  } catch (err) { villeErreur = true; console.error('[creux] avis ville : ' + err) }
})
