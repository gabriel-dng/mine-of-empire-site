// Suivi de projet personnel dans la grammaire commune (D-089, D-090).
// Au calme, se replie après quelques secondes sur son icône et son chiffre ;
// pendant un combat ou un menu ouvert, s'efface proprement pour garder l'écran dégagé.
let projetTexte = '', projetPropre = '', projetLong = '', projetCourt = '', projetPart = -1, projetPret = false
if (typeof CREUX_UI != 'undefined') CREUX_UI.ligneProjet = true // le menu montre alors son interrupteur
let projetRecuA = 0, projetChangeA = 0, projetVis = 0, projetDeplie = 1, projetErreur = false

function projetAnalyser(ligne) {
  let brut = String(ligne || '').trim()
  if (!brut) { projetPropre = ''; projetCourt = ''; projetPart = -1; projetPret = false; return }
  // Retire tout rappel de commande (« · /projets ») sans toucher au compte « 24/64 ».
  let propre = brut.replace(/(\s*·)?(^|\s+)\/[a-z_]+/gi, '').trim()
  // Un nombre groupé garde tous ses chiffres, y compris avec une espace insécable.
  let ratio = /(\d+(?:[ \u00a0\u202f]\d{3})*)\s*\/\s*(\d+(?:[ \u00a0\u202f]\d{3})*)/
  let m = propre.match(ratio)
  let part = -1, court = propre, pret = false
  if (m) {
    let a = Number(m[1].replace(/\s/g, '')), b = Math.max(1, Number(m[2].replace(/\s/g, '')))
    part = Math.max(0, Math.min(1, a / b))
    court = !pret && a < b && /il manque/.test(propre) ? 'Manque ' + (b - a) : a + '/' + b
    pret = a >= b
  } else if (/(^|\s)(à poser|à prendre|achat|lot|prêt)(\s|$)/i.test(propre)) {
    pret = true
    court = /poser/i.test(propre) ? 'À poser' : /prendre/i.test(propre) ? 'À prendre' : /achat/i.test(propre) ? 'Prêt' : 'Lot'
  } else {
    let morc = propre.split('·')
    court = morc[morc.length - 1].trim()
  }
  if (propre != projetPropre) projetChangeA = Date.now()
  projetPropre = propre
  // La barre montre déjà le compte final.
  let suffixe = m ? ' · ' + m[0] : ''
  projetLong = suffixe && /il manque/.test(propre) && propre.endsWith(suffixe) ? propre.slice(0, -suffixe.length) : propre
  projetCourt = court
  projetPart = part
  projetPret = pret
}

NetworkEvents.dataReceived('creux_projet', event => {
  let l = String(event.data.getString('ligne'))
  projetTexte = l
  projetAnalyser(l)
  projetRecuA = Date.now()
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  if (projetErreur || !Client.player || Client.options.hideGui) return
  try {
    let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
    let maintenant = ui ? ui.temps() : Date.now()
    let actif = !!projetPropre && (maintenant - projetRecuA <= 5200) && (!ui || ui.reglage('ligne_projet', 'non') == 'oui') // éteinte d'origine, page Affichage
    let g = event.getGuiGraphics()

    if (!ui) {
      if (!actif || Client.screen || (typeof attaque != 'undefined' && attaque)) return
      let l = Client.font['width(java.lang.String)'](projetPropre)
      g.fill(8, 36, 8 + l + 12, 52, 0xD01A130E | 0)
      g.renderOutline(8, 36, l + 12, 16, 0xFF8F602E | 0)
      g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](Client.font, projetPropre, 14, 40, 0xFFF6D68C | 0)
      return
    }

    let z = ui.hud.zoneProjet(g.guiWidth(), g.guiHeight())
    let attaqueActive = typeof attaqueVis != 'undefined' && attaqueVis > 0.03 && !(typeof attaqueErreur != 'undefined' && attaqueErreur)
    let cibleVis = (actif && z.visible && !attaqueActive) ? 1 : 0
    let dt = ui.dt('hud_projet')
    projetVis = ui.lissage(projetVis, cibleVis, cibleVis ? 55 : 42, dt)
    if (projetVis <= 0.02 || !projetPropre) return

    // Au repos (> 6,5 s sans changement), se replie sur icône + progression.
    let auRepos = (maintenant - projetChangeA) > 6500
    projetDeplie = ui.lissage(projetDeplie, auRepos ? 0 : 1, 65, dt)

    let a = ui.easeOutCubic(projetVis)
    let decalX = ui.estReduit() ? 0 : Math.round((1 - a) * -14)
    let texteLong = ui.tronquer(projetLong, z.maxL - 26)
    let wLong = Math.min(z.maxL, Math.max(88, ui.largeurTexte(texteLong) + 24))
    let wCourt = Math.max(46, ui.largeurTexte(projetCourt) + 22)
    let w = Math.round(ui.lerp(wCourt, wLong, projetDeplie))
    let aBarre = projetPart >= 0
    let h = aBarre ? 23 : 17
    let x = z.x + decalX, y = z.y
    let accent = projetPret ? ui.C.VERT_CLAIR : ui.C.LAITON

    ui.cadreHud(g, x, y, w, h, { alpha: a, accent: accent, fond: ui.C.HUD_FOND_DOUX })
    ui.icone(g, projetPret ? 'coche' : 'marteau', x + 7, y + 5, ui.alpha(projetPret ? ui.C.VERT_CLAIR : ui.C.LAITON_CLAIR, a))
    let affiche = projetDeplie > 0.45 ? ui.tronquer(projetLong, w - 22) : projetCourt
    ui.ecrire(g, affiche, x + 17, y + 4, ui.alpha(projetPret ? ui.C.OR_VIF : ui.C.CRAIE, a), true)

    if (aBarre) {
      ui.barre(g, 'hud_projet_bar', x + 7, y + 15, w - 13, 3, projetPart, {
        alpha: a,
        clair: projetPret ? ui.C.VERT_CLAIR : ui.C.LAITON_CLAIR,
        sombre: projetPret ? ui.C.VERT : ui.C.LAITON_SOMBRE,
        fond: ui.C.HUD_CREUX
      })
    }
  } catch (err) { projetErreur = true; console.error('[creux] ligne projet : ' + err) }
})

// L'écran ne calcule aucun droit. Les actions repassent par les commandes du serveur.
NetworkEvents.dataReceived('creux_arbre', event => {
  let d = event.data
  if (Platform.isLoaded('creux_ecrans')) avRecevoir(String(d.getString('json')), d.getBoolean('ouvrir')) // creux_237_arbre.js
  else if (JSON.parse(String(d.getString('json'))).mairie) {
    if (d.getBoolean('ouvrir')) Client.player.tell(Text.of('Le menu Mairie requiert le client à jour.').yellow())
  } else if (Platform.isLoaded('creux_arbre')) {
    Java.loadClass('creux.arbre.Arbre').afficher(String(d.getString('json')), d.getBoolean('ouvrir'))
  } else if (d.getBoolean('ouvrir')) {
    Client.player.tell(Text.of('Arbre absent du pack. Ouvrez le livre de quêtes ou le menu Port-Sec.').yellow())
  }
})
