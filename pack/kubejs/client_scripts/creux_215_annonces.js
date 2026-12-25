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
  let d = event.data, genre = String(d.getString('genre')), terre = String(d.getString('terre')), nom = String(d.getString('titre'))
  annonceAfficher(nom, String(d.getString('sous')), String(d.getString('style')), d.getInt('duree'))
  if (terre && typeof gcNoms != 'undefined') gcNoms[terre] = nom // un nom scellé se dévoile aussitôt, sous la mini-carte aussi
  if (!annonce || (genre != 'premiere' && genre != 'risque' && genre != 'avant')) return
  annonce.genre = genre
  annonce.manque = String(d.getString('manque'))
  let t = genre == 'premiere' && !annonce.manque && typeof CARTE_PAYS != 'undefined' ? CARTE_PAYS.terres[Number(terre)] : null
  annonce.phrase = t ? t.p : annonce.manque ? 'Soyez bien préparé, ou reculez.' : ''
  if (typeof CREUX_UI != 'undefined') CREUX_UI.son(annonce.manque ? 'alerte' : 'decouverte')
})

// Territoire : grand titre à la première visite ; en rouge, avec ce qui manque, quand l'équipement ne suffit pas (creux_235_pret.js).
function annonceTerritoire(g, ui, a, maintenant) {
  let ecoule = maintenant - a.debut
  if (ecoule >= a.duree) { annonce = null; ui.hud.banniereActive = false; return }
  ui.hud.banniereActive = true
  let grand = a.genre == 'premiere', C = ui.C, z = ui.hud.zoneBanniere(g.guiWidth(), g.guiHeight())
  let entree = Math.max(1, ui.duree(grand ? 700 : ui.T.BANNIERE_ENTREE)), sortie = Math.max(1, ui.duree(grand ? 700 : ui.T.BANNIERE_SORTIE))
  let pIn = ui.easeOutCubic(ui.borner(ecoule / entree, 0, 1))
  let vis = Math.min(pIn, ecoule > a.duree - sortie ? 1 - ui.easeInCubic(ui.borner((ecoule - a.duree + sortie) / sortie, 0, 1)) : 1)
  if (vis <= 0.03) return

  let danger = Number(a.style.charAt(10)) || 0
  let accent = [C.VERT_CLAIR, 0xFFF0C850 | 0, 0xFFEC8034 | 0, 0xFFF06A60 | 0][danger], rouge = 0xFFFF7468 | 0
  let maxL = Math.min(g.guiWidth() - 24, 300), cx = z.x
  // Le titre tient toujours : il rétrécit plutôt que d'être coupé.
  let k = Math.min(grand ? (z.compact ? 1.5 : 2.25) : 1.25, (maxL - 24) / ui.largeurTexte(a.titre))
  let bas = a.manque ? ui.decouperLignes(a.manque, maxL - 24, 2) : []
  let dit = a.phrase && !(z.compact && a.manque) ? ui.decouperLignes(a.phrase, maxL - 24, 2) : []
  let hT = Math.ceil(8 * k), h = 8 + hT + 6 + 10 + (bas.length ? 3 + bas.length * 10 : 0) + (dit.length ? 2 + dit.length * 10 : 0) + 5
  let l = ui.largeurTexte(a.titre) * k
  bas.concat(dit).forEach(t => { l = Math.max(l, ui.largeurTexte(t)) })
  l = Math.min(maxL, Math.max(150, ui.largeurTexte(a.sous) + 12 + 8 * danger, l) + 24)
  let y = Math.round(z.y + (ui.estReduit() ? 0 : (1 - pIn) * -8)), x = Math.round(cx - l / 2), demi = Math.round(l / 2 * pIn), trait = a.manque ? rouge : accent

  // Un voile sombre qui se perd sur les côtés, entre deux filets qui s'ouvrent du centre.
  for (let i = 0; i < 6; i++) ui.remp(g, x - 18 + i * 3, y + 1, x + l + 18 - i * 3, y + h - 1, ui.alpha(C.NOIR, vis * 0.16))
  ui.remp(g, cx - demi, y, cx + demi, y + 1, ui.alpha(trait, vis))
  ui.remp(g, cx - demi, y + h - 1, cx + demi, y + h, ui.alpha(a.manque ? rouge : C.LAITON_SOMBRE, vis))

  let ty = y + 8, p = g.pose()
  p.pushPose()
  ui.poseTranslater(p, cx, ty, 0)
  ui.poseEchelle(p, k, k, 1)
  ui.centrer(g, a.titre, 0, 0, ui.alpha(a.genre == 'avant' ? rouge : C.LAITON_CLAIR, vis), true)
  p.popPose()
  ty += hT + 6
  let nb = Math.max(1, danger), gx = Math.round(cx - (ui.largeurTexte(a.sous) + 3 + 8 * nb) / 2)
  for (let i = 0; i < nb; i++) ui.icone(g, danger ? 'crane' : 'boussole', gx + 8 * i, ty + 1, ui.alpha(accent, vis))
  ui.ecrire(g, a.sous, gx + 3 + 8 * nb, ty, ui.alpha(accent, vis), true)
  ty += 10
  if (bas.length) { ty += 3; bas.forEach(t => { ui.centrer(g, t, cx, ty, ui.alpha(rouge, vis), true); ty += 10 }) }
  if (dit.length) { ty += 2; dit.forEach(t => { ui.centrer(g, t, cx, ty, ui.alpha(C.CRAIE, vis), true); ty += 10 }) }
}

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
  // Territoire : la couleur du danger, et autant de crânes que son chiffre (jamais la couleur seule).
  let danger = a.style.indexOf('territoire') == 0 ? Number(a.style.charAt(10)) : -1
  if (danger >= 0) accent = [ui.C.VERT_CLAIR, 0xFFF0C850 | 0, 0xFFEC8034 | 0, 0xFFF06A60 | 0][danger]
  let cTitre = estDan ? ui.C.ROUGE_CLAIR : estPal ? ui.C.OR_VIF : ui.C.LAITON_CLAIR
  let ico = estVic ? 'couronne' : estPal ? 'trophee' : estDan ? 'epee' : danger > 0 ? 'crane' : 'boussole', nIco = Math.max(1, danger)

  let titre = ui.tronquer(a.titre, z.maxL - 28 - 8 * nIco)
  let sous = a.sous ? ui.tronquer(a.sous, z.maxL - 28) : ''
  let wTexte = Math.max(ui.largeurTexte(titre) + 14 + 8 * nIco, sous ? ui.largeurTexte(sous) + 16 : 0)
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
  let gx = Math.round(cx - (lwTitre + 3 + 8 * nIco) / 2)
  let ty = (sous && !z.compact) ? y + 6 : y + 7
  for (let i = 0; i < nIco; i++) ui.icone(g, ico, gx + 8 * i, ty + 1, ui.alpha(accent, vis))
  ui.ecrire(g, titre, gx + 3 + 8 * nIco, ty, ui.alpha(cTitre, vis), true)
  if (sous && !z.compact) {
    ui.centrer(g, sous, cx, y + 19, ui.alpha(danger >= 0 ? accent : ui.C.CRAIE, vis), true, w - 16)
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
    ;(annonce.genre ? annonceTerritoire : annonceDessiner)(event.getGuiGraphics(), CREUX_UI, annonce, CREUX_UI.temps())
  } catch (err) { annonceErreur = true; console.error('[creux] bannière annonce : ' + err) }
})
