// Bannière animée pour les titres, victoires, conquêtes et paliers (grammaire CREUX_UI).
// Remplace les titres bruts au milieu du viseur par une bannière bois sombre & laiton en haut-centre,
// sous Jade, qui laisse toujours le viseur dégagé. Repli automatique sur le titre d'origine en cas d'erreur.
let annonce = null // { titre, sous, style, debut, duree, echelle }
let annonceErreur = false
let annonceDernierCle = ''

function annonceStyleAuto(titre, sous) {
  let tout = (String(titre || '') + ' ' + String(sous || '')).toLowerCase()
  if (/tenu|à nous|est revenue|est à vous|victoire|vaincu|libér/.test(tout)) return 'victoire'
  if (/méreaux|points|million|palier|charrette|porteurs|chariots|pesée|halles|greniers/.test(tout)) return 'palier'
  if (/aux armes|lune rouge|vague|assaut|arrive|sel se lève/.test(tout)) return 'danger'
  return 'lieu'
}

function annonceAfficher(titre, sous, style, dureeMs) {
  let t = String(titre || '').trim(), s = String(sous || '').trim()
  if (!t && !s) return
  if (!t) { t = s; s = '' }
  let st = style || annonceStyleAuto(t, s)
  let maintenant = typeof CREUX_UI != 'undefined' ? CREUX_UI.temps() : Date.now()
  annonce = { titre: t, sous: s, style: st, debut: maintenant, duree: Math.max(1800, dureeMs || 3400) }
  if (typeof CREUX_UI != 'undefined') {
    if (st == 'victoire') CREUX_UI.son('victoire')
    else if (st == 'palier') CREUX_UI.son('recompense')
    else if (st == 'danger') CREUX_UI.son('alerte')
  }
}

// Exposé sur CREUX_UI pour que d'autres scripts (territoires, lune rouge, boss, menu) l'appellent directement.
if (typeof CREUX_UI != 'undefined') CREUX_UI.annoncer = annonceAfficher

NetworkEvents.dataReceived('creux_annonce', event => {
  let d = event.data
  annonceAfficher(String(d.getString('titre')), String(d.getString('sous')), String(d.getString('style')), d.getInt('duree'))
})

// Les champs du titre sont fermés aux scripts : creux_arbre (1.3.0) les lit. Sans lui, le titre d'origine reste.
let $AnnonceArbre = null
try { $AnnonceArbre = Java.loadClass('creux.arbre.Arbre') } catch (e) {}

function annonceDessiner(g, ui, a, maintenant) {
  let ecoule = maintenant - a.debut
  if (ecoule >= a.duree) { annonce = null; ui.hud.banniereActive = false; return }
  ui.hud.banniereActive = true

  let entree = Math.max(1, ui.duree(ui.T.BANNIERE_ENTREE))
  let sortie = Math.max(1, ui.duree(ui.T.BANNIERE_SORTIE))
  let pIn = ui.easeOutCubic(ui.borner(ecoule / entree, 0, 1))
  let pOut = ecoule > a.duree - sortie ? (1 - ui.easeInCubic(ui.borner((ecoule - (a.duree - sortie)) / sortie, 0, 1))) : 1
  let vis = Math.min(pIn, pOut)
  if (vis <= 0.02) return

  let z = ui.hud.zoneBanniere(g.guiWidth(), g.guiHeight())
  let estVic = a.style == 'victoire', estPal = a.style == 'palier', estDan = a.style == 'danger'
  let accent = estVic ? ui.C.VERT_CLAIR : estPal ? ui.C.OR_VIF : estDan ? ui.C.ROUGE_CLAIR : ui.C.LAITON
  let cTitre = estDan ? ui.C.ROUGE_CLAIR : estPal ? ui.C.OR_VIF : ui.C.LAITON_CLAIR
  let ico = estVic ? 'couronne' : estPal ? 'trophee' : estDan ? 'epee' : 'boussole'

  let titre = ui.tronquer(a.titre, z.maxL - 36)
  let sous = a.sous ? ui.tronquer(a.sous, z.maxL - 28) : ''
  let wTexte = Math.max(ui.largeurTexte(titre) + 22, sous ? ui.largeurTexte(sous) + 16 : 0)
  let w = Math.min(z.maxL, Math.max(132, wTexte + 20))
  let h = (sous && !z.compact) ? 34 : 22
  let dy = ui.estReduit() ? 0 : Math.round((1 - pIn) * -7)
  let cx = z.x, x = Math.floor(cx - w / 2), y = z.y + dy

  // Fond bois sombre translucide + filet haut et bas qui s'ouvrent du centre vers les bords.
  ui.remp(g, x + 2, y + 2, x + w - 2, y + h - 2, ui.alpha(ui.C.HUD_FOND_DOUX, vis))
  let demiL = Math.round((w / 2) * pIn)
  ui.remp(g, cx - demiL, y, cx + demiL, y + 1, ui.alpha(accent, vis))
  ui.remp(g, cx - demiL, y + h - 1, cx + demiL, y + h, ui.alpha(ui.C.LAITON_SOMBRE, vis))
  // Extrémités en losange laiton
  if (demiL > 10) {
    ui.remp(g, cx - demiL - 1, y - 1, cx - demiL + 2, y + 2, ui.alpha(ui.C.LAITON_CLAIR, vis))
    ui.remp(g, cx + demiL - 2, y - 1, cx + demiL + 1, y + 2, ui.alpha(ui.C.LAITON_CLAIR, vis))
  }
  // Bref éclat doré à l'entrée pour les victoires et paliers
  if ((estVic || estPal) && !ui.estReduit() && ecoule < 360) {
    let e = (1 - ecoule / 360) * 0.28
    ui.remp(g, x + 3, y + 2, x + w - 3, y + h - 2, ui.alpha(ui.C.OR_VIF, e))
  }

  // Icône + titre centrés ensemble
  let lwTitre = ui.largeurTexte(titre)
  let gx = Math.round(cx - (lwTitre + 11) / 2)
  let ty = (sous && !z.compact) ? y + 6 : y + 7
  ui.icone(g, ico, gx, ty + 1, ui.alpha(accent, vis))
  ui.ecrire(g, titre, gx + 11, ty, ui.alpha(cTitre, vis), true)
  if (sous && !z.compact) {
    ui.centrer(g, sous, cx, y + 19, ui.alpha(ui.C.CRAIE, vis), true, w - 16)
  }
}

// Interception propre de la couche vanilla TITLE (repli automatique si indisponible).
let $LayerPre = null
try { $LayerPre = Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiLayerEvent$Pre') } catch (e) {}
if ($LayerPre) {
  NativeEvents.onEvent($LayerPre, event => {
    if (annonceErreur || !$AnnonceArbre || typeof CREUX_UI == 'undefined' || !Client.player || Client.options.hideGui) return
    if (String(event.getName()) != 'minecraft:title') return
    try {
      let lu = String($AnnonceArbre.titre())
      if (!lu) { annonceDernierCle = ''; return }
      let l = lu.split('\n'), tRestant = Number(l[0]), sT = l[1], sS = l[2]
      if (!sT && !sS) return
      let cle = sT + '|' + sS
      if (cle != annonceDernierCle) {
        annonceDernierCle = cle
        annonceAfficher(sT, sS, null, Math.max(2200, Math.min(5500, tRestant * 50)))
      }
      event.setCanceled(true)
    } catch (err) {
      annonceErreur = true
      console.error('[creux] interception titre : ' + err)
    }
  })
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  if (annonceErreur || !annonce || typeof CREUX_UI == 'undefined' || !Client.player || Client.options.hideGui) return
  try {
    annonceDessiner(event.getGuiGraphics(), CREUX_UI, annonce, CREUX_UI.temps())
  } catch (err) { annonceErreur = true; console.error('[creux] bannière annonce : ' + err) }
})
