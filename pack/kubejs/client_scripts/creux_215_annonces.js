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

// Image d'un passage de niveau : donnée par l'appelant, sinon reconnue au nom de la compétence (« Épée · niveau 3 »).
const ANNONCE_OBJETS = { 'Épée': 'minecraft:iron_sword', 'Arc': 'minecraft:bow', 'Minage': 'minecraft:iron_pickaxe', 'Chasse': 'minecraft:beef', 'Endurance': 'minecraft:leather_boots' }
let annonceSuite = [], annoncePiles = {} // annonces en attente, chacune avec ses lignes
const ANNONCE_ENSEMBLE = 1000, ANNONCE_LIGNES = 4, ANNONCE_ATTENTE = 3
function annonceObjet(titre) {
  let m = titre.match(/^(.+) · niveau \d+$/)
  return m && ANNONCE_OBJETS[m[1]] || ''
}
function annonceTemps() { return typeof CREUX_UI != 'undefined' ? CREUX_UI.temps() : Date.now() }

// Vrai si le gain a rejoint cette annonce : même style, arrivé dans la seconde, et encore de la place.
function annonceJoindre(a, ligne, maintenant) {
  if (!a || a.style != 'palier' || a.genre || maintenant - a.recu > ANNONCE_ENSEMBLE) return false
  if (a.lignes.some(q => q.titre == ligne.titre && q.sous == ligne.sous)) return true
  if (a.lignes.length >= ANNONCE_LIGNES) return false
  a.lignes.push(ligne)
  a.duree = Math.min(8000, a.duree + 900) // le temps de lire une ligne de plus
  return true
}

function annonceMontrer(a) {
  a.debut = annonceTemps()
  annonce = a
  if (typeof CREUX_UI == 'undefined') return
  if (a.style == 'victoire') CREUX_UI.son('victoire')
  else if (a.style == 'palier') CREUX_UI.son('recompense')
  else if (a.style == 'danger') CREUX_UI.son('alerte')
}

// Les gains (style « palier » : compétence, niveau, palier, argent) reçus dans la même seconde font une seule annonce, avec un seul son.
// Un gain attend la fin de ce qui est affiché. Danger, victoire et lieu passent tout de suite, comme avant.
function annonceAfficher(titre, sous, style, dureeMs, objet) {
  let t = String(titre || '').trim(), s = String(sous || '').trim()
  if (!t && !s) return
  if (!t) { t = s; s = '' }
  let st = style || annonceStyleAuto(t, s), maintenant = annonceTemps(), image = objet || annonceObjet(t)
  let ligne = { titre: t, sous: s, objet: image }
  let a = { titre: t, sous: s, style: st, recu: maintenant, debut: maintenant, duree: Math.max(1800, dureeMs || 3400), objet: image, lignes: [ligne] }
  let enCours = annonce && maintenant - annonce.debut < annonce.duree
  if (st == 'fete') {
    if (typeof feteAjouter == 'function') { feteAjouter(t, s, 0); return }
    st = a.style = 'palier'
  }
  if (st == 'palier') {
    if (enCours && annonceJoindre(annonce, ligne, maintenant)) return
    if (annonceJoindre(annonceSuite[annonceSuite.length - 1], ligne, maintenant)) return
    if (enCours) { if (annonceSuite.length < ANNONCE_ATTENTE) annonceSuite.push(a); return }
  } else if (enCours && (annonce.style == 'palier' || annonce.style == 'fete') && maintenant - annonce.debut < 1500) annonceSuite.unshift(annonce) // pas eu le temps d'être lue
  annonceMontrer(a)
}

function annonceSuivante() {
  annonce = null
  if (typeof CREUX_UI != 'undefined') CREUX_UI.hud.banniereActive = false
  let n = annonceSuite.shift()
  if (n) annonceMontrer(n)
}

// Exposé sur CREUX_UI pour que d'autres scripts (territoires, lune rouge, boss, menu) l'appellent directement.
if (typeof CREUX_UI != 'undefined') CREUX_UI.annoncer = annonceAfficher

NetworkEvents.dataReceived('creux_annonce', event => {
  let d = event.data, genre = String(d.getString('genre')), terre = String(d.getString('terre')), nom = String(d.getString('titre'))
  annonceAfficher(nom, String(d.getString('sous')), String(d.getString('style')), d.getInt('duree'))
  if (terre && typeof gcNoms != 'undefined') gcNoms[terre] = nom // un nom scellé se dévoile aussitôt, sous la mini-carte aussi
  if (!annonce || annonce.titre != nom.trim() || (genre != 'premiere' && genre != 'risque' && genre != 'avant')) return
  annonce.genre = genre
  annonce.manque = String(d.getString('manque'))
  let t = genre == 'premiere' && !annonce.manque && typeof CARTE_PAYS != 'undefined' ? CARTE_PAYS.terres[Number(terre)] : null
  annonce.phrase = t ? t.p : annonce.manque ? 'Soyez bien préparé, ou reculez.' : ''
  if (typeof CREUX_UI != 'undefined') CREUX_UI.son(annonce.manque ? 'alerte' : 'decouverte')
})

// Territoire : grand titre à la première visite ; en rouge, avec ce qui manque, quand l'équipement ne suffit pas (creux_235_pret.js).
function annonceTerritoire(g, ui, a, maintenant) {
  let ecoule = maintenant - a.debut
  if (ecoule >= a.duree) { annonceSuivante(); return }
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

// Passage d'un niveau : l'image à gauche, le nom, puis ce qu'on gagne. Le gain reste lisible même en petite fenêtre.
function annonceNiveau(g, ui, a, z, vis, pIn, accent, cTitre, maintenant) {
  let texte = Math.max(ui.largeurTexte(a.titre), a.sous ? ui.largeurTexte(a.sous) : 0)
  let w = Math.min(z.maxL, texte + 42), h = 28
  let x = Math.floor(z.x - w / 2), y = z.y + (ui.estReduit() ? 0 : Math.round((1 - pIn) * -7))
  ui.cadreHud(g, x, y, w, h, { alpha: vis, accent: accent })
  if (!annoncePiles[a.objet]) annoncePiles[a.objet] = Item.of(a.objet)
  if (vis > 0.5) g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](annoncePiles[a.objet], (x + 9) | 0, (y + 6) | 0)
  let ecoule = maintenant - a.debut
  if (!ui.estReduit() && ecoule < 360) ui.remp(g, x + 3, y + 2, x + w - 3, y + h - 2, ui.alpha(ui.C.OR_VIF, (1 - ecoule / 360) * 0.28))
  ui.ecrire(g, ui.tronquer(a.titre, w - 38), x + 31, a.sous ? y + 5 : y + 10, ui.alpha(cTitre, vis), true)
  if (a.sous) ui.ecrire(g, ui.tronquer(a.sous, w - 38), x + 31, y + 16, ui.alpha(ui.C.CRAIE, vis), true)
}

// En combat et en fenêtre étroite la bannière est en bas : seules les lignes qui tiennent dans `haut` passent, les autres font l'annonce suivante.
function annonceCouper(a, haut) {
  let place = haut ? Math.max(1, Math.floor((haut - 8) / 18)) : ANNONCE_LIGNES
  if (a.lignes.length <= place) return
  let reste = a.lignes.splice(place), n = annonceSuite[0]
  a.duree = Math.max(1800, a.duree - 900 * reste.length)
  if (n && n.reste == a.recu) { reste.forEach(q => { n.lignes.push(q) }); n.duree = Math.min(8000, n.duree + 900 * reste.length); return }
  let q = reste[0]
  annonceSuite.unshift({ titre: q.titre, sous: q.sous, style: a.style, recu: a.recu, reste: a.recu, debut: 0, duree: 2500 + 900 * reste.length, objet: q.objet, lignes: reste })
}

// Plusieurs gains ensemble : une ligne chacun, image, nom, puis ce qu'on gagne.
function annonceGroupe(g, ui, a, z, vis, pIn, accent, cTitre, maintenant) {
  let n = a.lignes.length, pas = 18, h = n * pas + 8, texte = 0
  let gauche = 0
  a.lignes.forEach(q => { gauche = Math.max(gauche, ui.largeurTexte(q.titre)) })
  a.lignes.forEach(q => { texte = Math.max(texte, q.sous ? gauche + 10 + ui.largeurTexte(q.sous) : gauche) })
  let w = Math.min(z.maxL, texte + 42), x = Math.floor(z.x - w / 2), y = z.y + (ui.estReduit() ? 0 : Math.round((1 - pIn) * -7))
  ui.cadreHud(g, x, y, w, h, { alpha: vis, accent: accent })
  let ecoule = maintenant - a.debut
  if (!ui.estReduit() && ecoule < 360) ui.remp(g, x + 3, y + 2, x + w - 3, y + h - 2, ui.alpha(ui.C.OR_VIF, (1 - ecoule / 360) * 0.28))
  a.lignes.forEach((q, i) => {
    let ly = y + 4 + i * pas, reste = w - 42
    if (q.objet) {
      if (!annoncePiles[q.objet]) annoncePiles[q.objet] = Item.of(q.objet)
      if (vis > 0.5) g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](annoncePiles[q.objet], (x + 9) | 0, (ly + 1) | 0)
    } else ui.icone(g, 'trophee', x + 14, ly + 5, ui.alpha(accent, vis))
    let titre = ui.tronquer(q.titre, reste), fin = ui.largeurTexte(titre)
    ui.ecrire(g, titre, x + 31, ly + 5, ui.alpha(cTitre, vis), true)
    let col = Math.min(gauche, Math.max(fin, reste * 0.5)) + 10
    if (q.sous && reste - col > 24) ui.ecrire(g, ui.tronquer(q.sous, reste - col), x + 31 + col, ly + 5, ui.alpha(ui.C.CRAIE, vis), true)
  })
}

// Un gain dans notre direction artistique : seul le dessin change. Sans creux_hud, ou s'il échoue, le cadre d'avant revient.
let $AnnonceHud = null
try { $AnnonceHud = Java.loadClass('fr.creux.hud.Hud') } catch (e) {}
function annonceAtelier(g, ui, a, z, vis, pIn, maintenant) {
  if (!$AnnonceHud) return false
  try {
    $AnnonceHud.gainDebut()
    a.lignes.forEach(q => {
      let o = q.objet || 'minecraft:air'
      if (!annoncePiles[o]) annoncePiles[o] = Item.of(o)
      $AnnonceHud.gain(q.titre, q.sous, annoncePiles[o])
    })
    let ecoule = maintenant - a.debut, calme = ui.estReduit()
    $AnnonceHud.gains(g, z.x, z.y + (calme ? 0 : (1 - pIn) * -7), z.maxL, vis, calme ? 1 : pIn, calme ? 0 : Math.max(0, 1 - ecoule / 700))
    return true
  } catch (e) { $AnnonceHud = null; console.error('[creux] annonce d’un gain, retour au cadre d’avant : ' + e); return false }
}

function annonceDessiner(g, ui, a, maintenant) {
  let ecoule = maintenant - a.debut
  if (ecoule >= a.duree) { annonceSuivante(); return }
  ui.hud.banniereActive = true

  if (a.style == 'fete') {
    if (typeof feteDessiner == 'function' && ui.garde('fete_dessin', () => feteDessiner(g, ui, a, ecoule))) return
    a.style = 'palier'
  }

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
  annonceCouper(a, z.haut)
  if (estPal && annonceAtelier(g, ui, a, z, vis, pIn, maintenant)) return
  if (a.lignes.length > 1) { annonceGroupe(g, ui, a, z, vis, pIn, accent, cTitre, maintenant); return }
  if (a.objet) { annonceNiveau(g, ui, a, z, vis, pIn, accent, cTitre, maintenant); return }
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
