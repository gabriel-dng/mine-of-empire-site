// Affichage du groupe en combat : deux vignettes discrètes (visage, vie, distance, direction)
// placées sur le bord droit du plan HUD (CREUX_UI.hud.zoneGroupe), sans gêner attaque, effets,
// mini-carte ni tchat. Apparaissent en combat ou blessure, s'effacent doucement au calme.
const GROUPE_HUD = {
  silence: 4200, // ms sans mise à jour avant effacement doux
  critique: 0.30
}

let groupeDonnees = []
let groupeDernier = []
let groupeRecuA = 0
let groupeCombat = false
let groupeVis = 0
let groupeErreur = {}
let $GrpFaceRenderer = null
let $GrpUUID = null
try { $GrpFaceRenderer = Java.loadClass('net.minecraft.client.gui.components.PlayerFaceRenderer') } catch (e) {}
try { $GrpUUID = Java.loadClass('java.util.UUID') } catch (e) {}
// creux_hud dessine alors les vignettes, du même trait que le reste ; ce fichier ne fait que lui passer les données.
let $GrpHud = null
if (Platform.isLoaded('creux_hud')) try { $GrpHud = Java.loadClass('fr.creux.hud.Groupe') } catch (e) {}

function grpGarde(nom, fn) {
  try { return fn() } catch (err) { if (!groupeErreur[nom]) { groupeErreur[nom] = true; console.error('[Groupe] ' + nom + ' : ' + err) } }
}

NetworkEvents.dataReceived('creux_groupe', event => {
  grpGarde('paquet', () => {
    let d = event.data, n = Math.min(2, Math.max(0, d.getInt('n')))
    groupeCombat = !!d.getBoolean('combat')
    let liste = []
    for (let i = 0; i < n; i++) {
      liste.push({
        uuid: String(d.getString('u' + i)),
        nom: String(d.getString('nom' + i)),
        vie: Number(d.getDouble('vie' + i)),
        max: Math.max(1, Number(d.getDouble('max' + i))),
        abs: Math.max(0, Number(d.getDouble('abs' + i))),
        dist: d.getInt('dist' + i),
        x: Number(d.getDouble('x' + i)),
        z: Number(d.getDouble('z' + i)),
        tombe: !!d.getBoolean('tombe' + i)
      })
    }
    if ($GrpHud) {
      $GrpHud.debut()
      liste.forEach(c => $GrpHud.membre(c.uuid, c.nom, c.vie, c.max, c.abs, c.dist, c.x, c.z, c.tombe))
      $GrpHud.fin()
      return
    }
    groupeDonnees = liste
    if (liste.length) {
      groupeDernier = liste
      groupeRecuA = typeof CREUX_UI != 'undefined' ? CREUX_UI.temps() : Date.now()
    }
  })
})

// Couleur chaude et stable par pseudo pour le portrait de secours si le skin n'est pas chargé.
const GRP_TEINTES = [0xFF7C5038 | 0, 0xFF426077 | 0, 0xFF385F3B | 0, 0xFF8A4E12 | 0]
function grpTeinte(nom) {
  let h = 0
  for (let i = 0; i < nom.length; i++) h = (h * 31 + nom.charCodeAt(i)) & 0x7FFFFFFF
  return GRP_TEINTES[h % GRP_TEINTES.length]
}

// Position temps réel si le compagnon est chargé sur le client : flèche fluide à chaque image.
function grpPositionLive(c) {
  if (c.tombe || !Client.level) return null
  let trouve = null
  grpGarde('live', () => {
    let liste = Client.level.players // KubeJS en fait une propriété ; hors jeu, une fonction
    if (typeof liste == 'function') liste = Client.level.players()
    if (!liste) return
    for (let i = 0; i < liste.size(); i++) {
      let q = liste.get(i)
      if (String(q.getStringUUID ? q.getStringUUID() : q.uuid) == c.uuid) {
        trouve = { x: Number(q.x), z: Number(q.z), entite: q }
        return
      }
    }
  })
  return trouve
}

function grpDessinerVisage(g, c, x, y, taille, a, ui) {
  let dessine = false
  if ($GrpFaceRenderer && !groupeErreur.visage && a > 0.75) {
    dessine = !!grpGarde('visage', () => {
      let conn = Client.connection
      if (!conn || !$GrpUUID) return false
      let info = conn.getPlayerInfo($GrpUUID.fromString(c.uuid))
      if (!info) return false
      let skin = info.getSkin()
      if (!skin) return false
      if (typeof $GrpFaceRenderer['draw(net.minecraft.client.gui.GuiGraphics,net.minecraft.client.resources.PlayerSkin,int,int,int)'] == 'function') {
        $GrpFaceRenderer['draw(net.minecraft.client.gui.GuiGraphics,net.minecraft.client.resources.PlayerSkin,int,int,int)'](g, skin, x | 0, y | 0, taille | 0)
        return true
      }
      let tex = skin.texture ? skin.texture() : null
      if (tex) {
        $GrpFaceRenderer['draw(net.minecraft.client.gui.GuiGraphics,net.minecraft.resources.ResourceLocation,int,int,int)'](g, tex, x | 0, y | 0, taille | 0)
        return true
      }
      return false
    })
  }
  if (!dessine) {
    let fond = c.tombe ? (ui ? ui.C.ROUGE_SOMBRE : 0xFF6E1E16 | 0) : grpTeinte(c.nom)
    if (ui) {
      ui.remp(g, x, y, x + taille, y + taille, ui.alpha(fond, a))
      let init = c.tombe ? '' : (c.nom || '?').charAt(0).toUpperCase() // tombé : la croix seule
      if (init) ui.centrer(g, init, x + taille / 2, y + Math.floor((taille - 8) / 2), ui.alpha(ui.C.CRAIE, a), true)
    } else {
      g.fill(x | 0, y | 0, (x + taille) | 0, (y + taille) | 0, fond | 0)
    }
  }
  if (c.tombe && ui) {
    ui.remp(g, x, y, x + taille, y + taille, ui.alpha(0x9938100C | 0, a))
    ui.icone(g, 'croix', x + Math.floor((taille - 7) / 2), y + Math.floor((taille - 7) / 2), ui.alpha(ui.C.ROUGE_CLAIR, a))
  }
}

function grpDessinerSecours(g, liste) {
  let w = g.guiWidth(), l = 112, h = 24, x = w - l - 8, y = 132
  for (let i = 0; i < liste.length; i++) {
    let c = liste[i], cy = y + i * (h + 4)
    g.fill(x | 0, cy | 0, (x + l) | 0, (cy + h) | 0, 0xD01A130E | 0)
    g.renderOutline(x | 0, cy | 0, l | 0, h | 0, (c.tombe ? 0xFFE05746 : 0xFF8F602E) | 0)
    let lib = c.tombe ? (c.nom + ' · Tombé') : (c.nom + ' ' + Math.max(0, c.dist) + 'm')
    g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](Client.font, lib, (x + 6) | 0, (cy + 5) | 0, 0xFFF3EFE6 | 0)
    if (!c.tombe) {
      let part = Math.max(0, Math.min(1, c.vie / c.max))
      g.fill((x + 6) | 0, (cy + 16) | 0, (x + l - 6) | 0, (cy + 20) | 0, 0xFF2B2018 | 0)
      g.fill((x + 6) | 0, (cy + 16) | 0, (x + 6 + Math.round((l - 12) * part)) | 0, (cy + 20) | 0, (part <= 0.3 ? 0xFFE05746 : 0xFF77B362) | 0)
    }
  }
}

function dessinerGroupe(g) {
  let p = Client.player
  if (!p || Client.options.hideGui) return
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  let maintenant = ui ? ui.temps() : Date.now()
  let actif = groupeDonnees.length > 0 && (maintenant - groupeRecuA <= GROUPE_HUD.silence)
  if (!actif && groupeDonnees.length) groupeDonnees = []

  if (!ui) {
    if (actif && !Client.screen) grpDessinerSecours(g, groupeDonnees)
    return
  }

  let z = ui.hud.zoneGroupe(g.guiWidth(), g.guiHeight())
  if (actif) {
    groupeDernier = groupeDonnees
  }
  let montrer = actif && z.visible
  let dt = ui.dt('hud_groupe')
  groupeVis = ui.lissage(groupeVis, montrer ? 1 : 0, montrer ? 62 : 52, dt)
  if (groupeVis <= 0.02 || !groupeDernier.length) {
    if (!montrer) groupeDernier = []
    return
  }

  let liste = groupeDernier
  let vis = ui.easeOutCubic(groupeVis)
  let decalX = ui.estReduit() ? 0 : Math.round((1 - vis) * 14)
  let pose = g.pose()
  pose.pushPose()
  try {
    ui.poseTranslater(pose, z.x, z.y, 0)
    ui.poseEchelle(pose, z.e, z.e, 1)
    grpVignettes(g, ui, z, liste, vis, decalX, dt, maintenant, p)
  } finally { pose.popPose() }
}

// Dessine depuis le coin haut droit de la zone. Au calme, une vignette se réduit : visage, mètres, flèche et vie.
let groupePlein = {}
function grpVignettes(g, ui, z, liste, vis, decalX, dt, maintenant, p) {
  let cy = 0
  for (let i = 0; i < liste.length; i++) {
    let c = liste[i]
    let danger = groupeCombat || c.tombe || c.vie / c.max <= GROUPE_HUD.critique
    let plein = groupePlein[c.uuid]
    plein = plein === undefined || ui.estReduit() ? (danger ? 1 : 0) : ui.lissage(plein, danger ? 1 : 0, 55, dt)
    if (Math.abs(plein - (danger ? 1 : 0)) < 0.01) plein = danger ? 1 : 0
    groupePlein[c.uuid] = plein
    let l = Math.round(ui.lerp(66, z.l, plein)), h = Math.round(ui.lerp(17, z.h, plein))
    let baseX = decalX - l
    let tailleFace = Math.round(ui.lerp(9, 16, plein))
    let ratio = c.tombe ? 0 : ui.borner(c.vie / c.max, 0, 1)
    let critique = c.tombe || ratio <= GROUPE_HUD.critique
    // Pulsation douce pour signaler un compagnon presque mort ou tombé (statique en mode réduit)
    let bat = (!ui.estReduit() && critique) ? (0.5 + 0.5 * Math.sin(maintenant * (c.tombe ? 0.005 : 0.009) + i)) : 0
    let accent = c.tombe
      ? ui.melanger(ui.C.ROUGE, ui.C.ROUGE_CLAIR, 0.35 + bat * 0.55)
      : critique
        ? ui.melanger(ui.C.ROUGE_CLAIR, ui.C.OR_VIF, bat * 0.55)
        : ratio < 0.65 ? ui.C.AMBRE_CLAIR : ui.C.VERT_CLAIR

    // Halo extérieur discret en état critique
    if (critique) {
      ui.contour(g, baseX - 1, cy - 1, l + 2, h + 2, ui.alpha(ui.C.ROUGE_CLAIR, vis * (ui.estReduit() ? 0.65 : (0.3 + bat * 0.6))))
    }
    ui.cadreHud(g, baseX, cy, l, h, { alpha: vis, accent: accent, fond: c.tombe ? (0xDC22110F | 0) : ui.C.HUD_FOND })

    // Cadre et visage du compagnon
    let fx = baseX + 6, fy = cy + Math.floor((h - tailleFace) / 2)
    ui.contour(g, fx - 1, fy - 1, tailleFace + 2, tailleFace + 2, ui.alpha(critique ? accent : ui.C.LAITON_SOMBRE, vis))
    grpDessinerVisage(g, c, fx, fy, tailleFace, vis, ui)

    // Colonne droite : nom + distance + flèche en haut, barre de vie fluide (ou « Tombé ») en bas
    let tx = fx + tailleFace + (plein > 0.5 ? 5 : 4)
    let colonne = c.tombe ? 0 : 14 // la flèche a sa colonne, sur toute la hauteur
    let tw = baseX + l - tx - 5 - colonne
    let live = grpPositionLive(c)
    let px = live ? live.x : c.x, pz = live ? live.z : c.z
    let dist = c.tombe ? -1 : (live ? Math.round(Math.hypot(px - p.x, pz - p.z)) : c.dist)

    if (c.tombe) {
      ui.ecrire(g, ui.tronquer(c.nom, tw), tx, cy + 4, ui.alpha(ui.C.CRAIE, vis), true)
      let cEtat = ui.melanger(ui.C.ROUGE_CLAIR, ui.C.OR_VIF, bat * 0.35)
      ui.ecrire(g, 'Tombé', tx, cy + h - 10, ui.alpha(cEtat, vis), true)
    } else {
      let distTxt = dist >= 0 ? (dist + ' m') : ''
      let distW = distTxt ? ui.largeurTexte(distTxt) : 0
      let maxNom = tw - distW - 3, visNom = vis * ui.borner(plein * 3 - 2, 0, 1)
      if (visNom > 0.05) ui.ecrire(g, ui.tronquer(c.nom, maxNom), tx, cy + 4, ui.alpha(critique ? ui.C.OR_VIF : ui.C.CRAIE, visNom), true)
      if (distTxt) {
        ui.ecrire(g, distTxt, Math.round(ui.lerp(tx, tx + tw - distW, plein)), cy + Math.round(ui.lerp(3, 4, plein)), ui.alpha(plein > 0.5 ? ui.C.CRAIE_DOUCE : ui.C.CRAIE, vis), false)
      }
      if (dist >= 3) {
        let angle = Math.atan2(pz - p.z, px - p.x) * 180 / Math.PI - 90 - p.yaw
        ui.fleche(g, baseX + l - 12, cy + h / 2, angle, ui.lerp(4, 5.5, plein), ui.alpha(critique ? ui.C.ROUGE_CLAIR : ui.C.LAITON_CLAIR, vis))
      }

      // Barre de vie fluide (avec traînée dorée de CREUX_UI.barre)
      let cClair = critique ? ui.melanger(ui.C.ROUGE_CLAIR, ui.C.OR_VIF, bat * 0.4) : ratio < 0.65 ? ui.C.AMBRE_CLAIR : ui.C.VERT_CLAIR
      let cSombre = critique ? ui.C.ROUGE_SOMBRE : ratio < 0.65 ? ui.C.AMBRE_SOMBRE : ui.C.VERT
      let hBarre = plein > 0.5 ? 4 : 2, yBarre = cy + h - Math.round(ui.lerp(5, 9, plein))
      ui.barre(g, 'grp_hp_' + c.uuid, tx, yBarre, tw, hBarre, ratio, {
        alpha: vis, clair: cClair, sombre: cSombre, fond: ui.C.HUD_CREUX
      })
      if (c.abs > 0.2) {
        let partAbs = ui.borner(c.abs / c.max, 0, 1)
        ui.remp(g, tx, yBarre, tx + Math.round(tw * partAbs), yBarre + 1, ui.alpha(ui.C.OR_VIF, vis * 0.9))
      }
    }
    cy += h + z.ecart
  }
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiLayerEvent$Post'), event => {
  if ($GrpHud || String(event.getName()) != 'minecraft:hotbar' || !Client.player) return
  grpGarde('rendu', () => dessinerGroupe(event.getGuiGraphics()))
})

ClientEvents.tick(() => {
  if (!Client.player) {
    groupeDonnees = []
    groupeDernier = []
    groupeVis = 0
    groupePlein = {}
    groupeCombat = false
  }
})
