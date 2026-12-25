// Menu unique « Port-Sec » (touche P) : accès direct en un clic aux écrans de la ville,
// compagnons, carte et réglages d'animations. Aucune règle du jeu modifiée.
const PS = { l: 324, h: 174 }
const $PsEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen')
const $PsKeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')

let psEcran = null
let psOnglet = 0
let psToucheVue = null
let psBoutons = []
let psNote = ''
let psNoteFin = 0
let psActionDifferee = null
let psErreurs = {}
let psChasse = { recu: false, attaques: 0, zones: [], boss: [] }

const PS_ONGLETS = ['La ville', 'Chasse', 'Amis & options']

NetworkEvents.dataReceived('creux_chasse', event => {
  psGarde('chasse', () => {
    let d = event.data
    let zones = [], nz = Math.max(0, Math.min(8, d.getInt('zones')))
    for (let i = 0; i < nz; i++) {
      let etat = d.getInt('ze' + i)
      zones.push({ etat: etat, nom: etat > 0 ? String(d.getString('zn' + i)) : '' })
    }
    let boss = [], nb = Math.max(0, Math.min(12, d.getInt('boss')))
    for (let i = 0; i < nb; i++) {
      let etat = d.getInt('be' + i)
      boss.push({
        etat: etat,
        nom: etat > 0 ? String(d.getString('bn' + i)) : '',
        fois: etat >= 2 ? Math.max(1, d.getInt('bf' + i)) : 0,
        ico: etat > 0 ? String(d.getString('bi' + i)) : ''
      })
    }
    psChasse = { recu: true, attaques: Math.max(0, d.getInt('attaques')), zones: zones, boss: boss }
  })
})

function psDemanderChasse() {
  if (Client.player) Client.player.sendData('creux_chasse_demande', {})
}

function psGarde(nom, fn) {
  try { return fn() } catch (err) { if (!psErreurs[nom]) { psErreurs[nom] = true; console.error('[Port-Sec] ' + nom + ' : ' + err) } }
}
function psTouche() {
  if (!psToucheVue) Client.options.keyMappings.forEach(k => { if (String(k.getName()) == 'key.kubejs.port_sec') psToucheVue = k })
  return psToucheVue
}
function psTrouverTouche(mots) {
  let trouve = null
  Client.options.keyMappings.forEach(k => {
    if (trouve) return
    let nom = String(k.getName()).toLowerCase()
    for (let i = 0; i < mots.length; i++) if (nom.indexOf(mots[i]) >= 0) { trouve = k; return }
  })
  return trouve
}
function psSimulerTouche(mots, secours) {
  let km = psTrouverTouche(mots)
  if (km && !km.isUnbound()) {
    $PsKeyMapping.click(km.getKey())
    return true
  }
  if (secours && Client.player) Client.player.displayClientMessage(Text.of(secours).gold(), true)
  return false
}
// Deux raccourcis tiennent aussi P d'origine : les interactions sociales du jeu et le glossaire des compétences.
// Tant qu'ils partagent notre touche, on les tait à l'appui ; les réglages du joueur restent intacts.
// Si le joueur a mis autre chose sur cette touche, c'est Port-Sec qui s'efface.
const PS_MUETS = ['key.socialInteractions', 'key.pmmo.openMenu']
NativeEvents.onEvent('highest', Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$Key'), e => {
  if (e.getAction() == 0 || !Client.player || Client.screen) return
  psGarde('partage', () => {
    let t = psTouche()
    if (!t || !t.isDown() || !t.matches(e.getKey(), e.getScanCode())) return
    let cede = false
    Client.options.keyMappings.forEach(k => {
      if (k == t || !k.isDown() || !k.matches(e.getKey(), e.getScanCode())) return
      if (PS_MUETS.indexOf(String(k.getName())) < 0) { cede = true; return }
      k.setDown(false)
      while (k.consumeClick()) {}
    })
    if (cede) while (t.consumeClick()) {}
  })
})
function psOuvert() { return !!psEcran && Client.screen == psEcran }
function psOuvrir() {
  if (Client.screen || !Client.player) return
  psNote = ''
  psDemanderChasse()
  psEcran = new $PsEcran(() => Client.setScreen(null), Text.of(''), Text.of(''), Text.of(''), true)
  if (typeof CREUX_UI != 'undefined') { CREUX_UI.panneauOuvrir('port_sec'); CREUX_UI.son('ouvrir') }
  Client.setScreen(psEcran)
}
function psFermer(suite) {
  if (!psOuvert()) { if (suite) psActionDifferee = suite; return }
  let finir = () => {
    if (psOuvert()) Client.setScreen(null)
    psEcran = null
    if (suite) psActionDifferee = suite
  }
  if (typeof CREUX_UI != 'undefined') {
    CREUX_UI.son('fermer')
    CREUX_UI.panneauFermer('port_sec', finir)
  } else {
    finir()
  }
}

function psGlossaire() {
  let Panneau = Java.loadClass('harmonised.pmmo.client.gui.glossary.components.panels.PlayerObjectPanelWidget')
  Client.setScreen(new (Java.loadClass('harmonised.pmmo.client.gui.glossary.GlossaryLoadingScreen'))(new Panneau(0x88394045 | 0, 400, Client.player)))
}

function psCartesOnglet(onglet) {
  let aChiens = Platform.isLoaded('creux_chiens')
  let aPmmo = Platform.isLoaded('pmmo')
  let aChevaux = Platform.isLoaded('icys_better_horses')
  let aCarte = Platform.isLoaded('journeymap')
  let aQuetes = Platform.isLoaded('ftbquests')
  let aConquete = typeof cqOuvrir == 'function' && typeof cqPays != 'undefined' && !!cqPays
  let reduit = typeof CREUX_UI != 'undefined' ? CREUX_UI.estReduit() : false

  if (onglet == 0) {
    return [
      {
        id: 'projets', nom: 'Projets', sous: 'Arbre commun', icone: 'marteau', ok: true,
        agir: () => psFermer(() => { if (Client.player && Client.player.connection) Client.player.connection.sendCommand('projets') })
      },
      {
        id: 'conquete', nom: 'Conquête', sous: aConquete ? 'Zones du pays' : 'Indisponible', icone: 'epee', ok: aConquete,
        agir: () => psFermer(() => { if (typeof cqOuvrir == 'function') cqOuvrir() })
      },
      {
        id: 'quetes', nom: 'Quêtes', sous: aQuetes ? 'Carnet commun' : 'Mod absent', icone: 'livre', ok: aQuetes,
        agir: () => psFermer(() => {
          try { Java.loadClass('dev.ftb.mods.ftbquests.client.ClientQuestFile').openBookToQuestObject(0) }
          catch (e) { psSimulerTouche(['ftbquests.quests', 'quests'], 'Ouvrez le carnet depuis l’inventaire.') }
        })
      },
      {
        id: 'carte', nom: 'Carte', sous: aCarte ? 'Pays et repères' : 'Mod absent', icone: 'carte', ok: aCarte,
        agir: () => psFermer(() => {
          try { Java.loadClass('journeymap.client.ui.UIManager').INSTANCE.getOrOpenFullscreenMap() }
          catch (e) { psSimulerTouche(['journeymap.map_toggle', 'journeymap.fullscreen'], 'Appuyez sur J pour ouvrir la carte.') }
        })
      },
      {
        id: 'marchand', nom: 'Marchand', sous: 'Où le trouver', icone: 'bourse', ok: true,
        agir: () => psFermer(() => {
          if (Client.player) Client.player.displayClientMessage(Text.of('L’étal du marchand vous attend près de l’hôtel de ville.').gold(), true)
        })
      },
      {
        id: 'dorade', nom: 'Dorade', sous: 'Et maintenant ?', icone: 'boussole', ok: true,
        agir: () => psFermer(() => { if (Client.player && Client.player.connection) Client.player.connection.sendCommand('dorade') })
      }
    ]
  }
  return [
    {
      id: 'chevaux', nom: 'Écurie', sous: aChevaux ? 'Vos chevaux' : 'Mod absent', icone: 'cheval', ok: aChevaux,
      agir: () => psFermer(() => psSimulerTouche(['icys-better-horses.manage'], 'Appuyez sur I pour l’écurie (sifflet : ;).'))
    },
    {
      id: 'chien', nom: 'Compagnon', sous: aChiens ? 'Fiche du chien' : 'À venir', icone: 'chien', ok: aChiens,
      agir: () => psFermer(() => psSimulerTouche(['creux_chiens.fiche'], 'Regardez votre chien et ouvrez sa fiche.'))
    },
    {
      id: 'competences', nom: 'Compétences', sous: aPmmo ? 'Vos niveaux' : 'À venir', icone: 'etoile', ok: aPmmo,
      agir: () => psFermer(psGlossaire)
    },
    {
      id: 'animations', nom: 'Animations', sous: reduit ? 'Réduites' : 'Complètes', icone: 'oeil', ok: typeof CREUX_UI != 'undefined',
      agir: () => {
        if (typeof CREUX_UI == 'undefined') return
        let r = CREUX_UI.basculerReduit()
        psNote = r ? 'Animations réduites activées.' : 'Animations complètes activées.'
        psNoteFin = Date.now() + 2600
      }
    },
    {
      id: 'bourse', nom: 'Bourse', sous: 'Solde commun', icone: 'mereau', ok: true,
      agir: () => psFermer(() => { if (Client.player && Client.player.connection) Client.player.connection.sendCommand('bourse') })
    },
    {
      id: 'fermer', nom: 'Fermer', sous: 'Ou Échap', icone: 'croix', ok: true,
      agir: () => psFermer(null)
    }
  ]
}

ClientEvents.tick(() => {
  if (!Client.player) { psEcran = null; psActionDifferee = null; return }
  if (psActionDifferee && !Client.screen) {
    let fn = psActionDifferee
    psActionDifferee = null
    psGarde('action', fn)
  }
  let touche = psTouche(), appui = false
  while (touche && touche.consumeClick()) appui = true
  if (appui) psGarde('ouvrir', psOuvrir)
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), e => {
  if (!psEcran || e.getScreen() != psEcran) return
  psGarde('init', () => { let l = []; e.getListenersList().forEach(w => { l.push(w) }); l.forEach(w => e.removeListener(w)) })
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyPressed$Pre'), e => {
  if (!psEcran || e.getScreen() != psEcran) return
  psGarde('touche', () => {
    let k = e.getKeyCode()
    if (psTouche() && psTouche().matches(k, e.getScanCode())) { psFermer(null); e.setCanceled(true) }
    else if (k == 263) { psOnglet = (psOnglet + PS_ONGLETS.length - 1) % PS_ONGLETS.length; if (psOnglet == 1) psDemanderChasse(); e.setCanceled(true) }
    else if (k == 262 || k == 258) { psOnglet = (psOnglet + 1) % PS_ONGLETS.length; if (psOnglet == 1) psDemanderChasse(); e.setCanceled(true) }
  })
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonPressed$Pre'), e => {
  if (!psEcran || e.getScreen() != psEcran || e.getButton() != 0) return
  psGarde('clic', () => {
    let mx = e.getMouseX(), my = e.getMouseY()
    let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
    for (let i = 0; i < psBoutons.length; i++) {
      let b = psBoutons[i]
      if (mx < b.x || my < b.y || mx >= b.x + b.w || my >= b.y + b.h) continue
      if (!b.ok) { if (ui) ui.son('refus'); return }
      if (ui && b.id) ui.boutonClic(b.id, b.son || 'clic')
      b.agir()
      return
    }
  })
})

function psDessinerChasse(g, x0, y0, mx, my, ui, a, st) {
  let dans = (x, y, w, h) => mx >= x && my >= y && mx < x + w && my < y + h
  let dx = x0 + 10 + st.dx, aCont = a * st.alpha
  let bulle = null

  // ---- Rangée haute : Attaques repoussées (gauche) + Zones reprises (droite) ----
  let ry = y0 + 54, rh = 38
  // Carte Attaques
  let ax = dx, aw = 148
  ui.relief(g, ax, ry, aw, rh, ui.alpha(0xFFF7ECD4 | 0, aCont), ui.alpha(ui.C.PAPIER_CLAIR, aCont), ui.alpha(ui.C.PAPIER_SOMBRE, aCont), ui.alpha(ui.C.LAITON_SOMBRE, aCont))
  ui.relief(g, ax + 6, ry + 6, 19, 19, ui.alpha(ui.C.BOIS_SOMBRE, aCont), ui.alpha(psChasse.attaques > 0 ? ui.C.LAITON : ui.C.PAPIER_BORD, aCont), ui.alpha(ui.C.NOIR, aCont), ui.alpha(ui.C.NOIR, aCont))
  ui.icone(g, 'bouclier', ax + 12, ry + 12, ui.alpha(psChasse.attaques > 0 ? ui.C.OR_VIF : ui.C.CRAIE_DOUCE, aCont))
  let nAtt = ui.nombre('ps_ch_att', psChasse.attaques, 200)
  ui.ecrire(g, 'Attaques', ax + 30, ry + 7, ui.alpha(ui.C.ENCRE, aCont), false)
  let cNb = ui.melanger(psChasse.attaques > 0 ? ui.C.AMBRE_SOMBRE : ui.C.ENCRE_DOUCE, ui.C.OR_VIF, nAtt.eclat * 0.6)
  // Le palier suivant à côté du compte : les pastilles s'expliquent d'elles-mêmes.
  let paliers = [1, 3, 5, 8, 12], suivant = paliers.filter(n => n > psChasse.attaques)[0]
  let txtNb = nAtt.valeur + (suivant ? '/' + suivant : '')
  ui.ecrire(g, txtNb, ax + aw - 8 - ui.largeurTexte(txtNb), ry + 7, ui.alpha(cNb, aCont), false)
  // 5 pastilles de paliers (1, 3, 5, 8, 12 attaques repoussées)
  for (let i = 0; i < paliers.length; i++) {
    let ok = psChasse.attaques >= paliers[i]
    let px = ax + 30 + i * 21, py = ry + 23
    ui.remp(g, px, py, px + 16, py + 6, ui.alpha(ui.C.NOIR, aCont))
    ui.remp(g, px + 1, py + 1, px + 15, py + 5, ui.alpha(ok ? ui.C.LAITON : ui.C.PAPIER_SOMBRE, aCont))
    if (ok) ui.remp(g, px + 1, py + 1, px + 15, py + 2, ui.alpha(ui.C.OR_VIF, aCont))
  }
  if (dans(ax, ry, aw, rh)) bulle = psChasse.attaques + (psChasse.attaques > 1 ? ' attaques repoussées' : ' attaque repoussée')

  // Carte Zones reprises
  let zx = dx + aw + 6, zw = 150
  let nbZ = psChasse.zones.length || 3
  let nbPris = 0
  for (let i = 0; i < psChasse.zones.length; i++) if (psChasse.zones[i].etat == 2) nbPris++
  ui.relief(g, zx, ry, zw, rh, ui.alpha(0xFFF7ECD4 | 0, aCont), ui.alpha(ui.C.PAPIER_CLAIR, aCont), ui.alpha(ui.C.PAPIER_SOMBRE, aCont), ui.alpha(ui.C.LAITON_SOMBRE, aCont))
  ui.ecrire(g, 'Zones', zx + 7, ry + 5, ui.alpha(ui.C.ENCRE, aCont), false)
  let zCount = nbPris + '/' + nbZ
  ui.ecrire(g, zCount, zx + zw - 7 - ui.largeurTexte(zCount), ry + 5, ui.alpha(nbPris == nbZ ? ui.C.VERT : ui.C.ENCRE_DOUCE, aCont), false)
  let bw = Math.floor((zw - 14 - (nbZ - 1) * 4) / Math.max(1, nbZ))
  for (let i = 0; i < nbZ; i++) {
    let zItem = psChasse.zones[i] || { etat: 0, nom: '' }
    let bx = zx + 7 + i * (bw + 4), by = ry + 16, bh = 16
    let surv = dans(bx, by, bw, bh)
    let fond = zItem.etat == 2 ? ui.C.ACIER : zItem.etat == 1 ? ui.C.AMBRE : ui.C.BOIS_TRES_SOMBRE
    let bord = surv ? ui.C.OR_VIF : zItem.etat == 2 ? ui.C.LAITON_CLAIR : zItem.etat == 1 ? ui.C.AMBRE_CLAIR : ui.C.LAITON_SOMBRE
    ui.relief(g, bx, by, bw, bh, ui.alpha(fond, aCont), ui.alpha(bord, aCont), ui.alpha(ui.C.NOIR, aCont), ui.alpha(ui.C.NOIR, aCont))
    let ico = zItem.etat == 2 ? 'coche' : zItem.etat == 1 ? 'epee' : 'inconnu'
    let col = zItem.etat == 2 ? ui.C.OR_VIF : zItem.etat == 1 ? ui.C.CRAIE : ui.C.CRAIE_DOUCE
    ui.icone(g, ico, bx + Math.floor((bw - 7) / 2), by + 4, ui.alpha(col, aCont))
    if (surv) {
      bulle = zItem.etat == 2 ? (zItem.nom + ' · Reprise') : zItem.etat == 1 ? (zItem.nom + ' · En cours') : 'Zone inconnue'
    }
  }

  // ---- Rangée basse : Boss vaincus / ombres « ? » ----
  let by = y0 + 98, bh = 54
  let boss = psChasse.boss
  let nBoss = boss.length
  if (!nBoss) {
    ui.relief(g, dx, by, 304, bh, ui.alpha(ui.C.PAPIER_FEUILLE, aCont), ui.alpha(ui.C.PAPIER_CLAIR, aCont), ui.alpha(ui.C.PAPIER_SOMBRE, aCont), ui.alpha(ui.C.LAITON_SOMBRE, aCont))
    ui.centrer(g, psChasse.recu ? 'Aucune piste relevée' : 'Chargement…', dx + 152, by + 23, ui.alpha(ui.C.ENCRE_DOUCE, aCont), false)
  } else if (nBoss > 4) {
    // Plus de quatre : cartes couchées, trois par rangée. En une seule rangée, les noms longs seraient coupés.
    for (let i = 0; i < nBoss && i < 6; i++) {
      let b = boss[i], cw = 97, ch = 25, vaincu = b.etat >= 2, connu = b.etat > 0
      let cx = dx + Math.floor((304 - 3 * cw - 12) / 2) + (i % 3) * (cw + 6), cy = by + Math.floor(i / 3) * (ch + 4)
      let surv = dans(cx, cy, cw, ch)
      if (vaincu && surv) ui.contour(g, cx - 1, cy - 1, cw + 2, ch + 2, ui.alpha(ui.C.OR_VIF, aCont * 0.85))
      ui.relief(g, cx, cy, cw, ch, ui.alpha(!connu ? ui.C.BOIS_TRES_SOMBRE : vaincu ? (surv ? ui.C.PAPIER_CLAIR : 0xFFF7ECD4 | 0) : ui.C.PAPIER_FEUILLE, aCont),
        ui.alpha(vaincu ? ui.C.OR_VIF : connu ? ui.C.PAPIER_CLAIR : surv ? ui.C.LAITON : ui.C.BOIS_CLAIR, aCont), ui.alpha(connu ? ui.C.PAPIER_SOMBRE : ui.C.NOIR, aCont), ui.alpha(vaincu ? ui.C.LAITON : connu ? ui.C.LAITON_SOMBRE : ui.C.NOIR, aCont))
      if (!connu) {
        ui.icone(g, 'inconnu', cx + Math.floor((cw - 14) / 2), cy + 6, ui.alpha(surv ? ui.C.LAITON_CLAIR : ui.C.CRAIE_DOUCE, aCont * 0.75), 2)
        if (surv) bulle = 'Inconnu'
        continue
      }
      ui.relief(g, cx + 4, cy + 4, 17, 17, ui.alpha(vaincu ? ui.C.BOIS_SOMBRE : ui.C.ETEINT_SOMBRE, aCont), ui.alpha(vaincu ? ui.C.OR_VIF : ui.C.LAITON_SOMBRE, aCont), ui.alpha(ui.C.NOIR, aCont), ui.alpha(ui.C.NOIR, aCont))
      ui.icone(g, b.ico || (vaincu ? 'trophee' : 'epee'), cx + 9, cy + 9, ui.alpha(vaincu ? ui.C.OR_VIF : ui.C.CRAIE_DOUCE, aCont))
      let lignes = ui.decouperLignes(b.nom, cw - 27, 2), ly = cy + (lignes.length > 1 ? 4 : 9)
      for (let k = 0; k < lignes.length; k++) ui.ecrire(g, lignes[k], cx + 25, ly + k * 9, ui.alpha(vaincu ? ui.C.ENCRE : ui.C.ENCRE_DOUCE, aCont), false)
      let tag = b.fois > 1 ? '×' + b.fois : '', tw = tag ? ui.largeurTexte(tag) + 4 : 0
      if (tag && 25 + ui.largeurTexte(lignes[0]) + tw + 5 <= cw) {
        ui.remp(g, cx + cw - tw - 3, cy + 3, cx + cw - 3, cy + 13, ui.alpha(ui.C.VERT, aCont))
        ui.ecrire(g, tag, cx + cw - tw - 1, cy + 4, ui.alpha(ui.C.CRAIE, aCont), false)
      }
      if (surv) bulle = b.nom + (vaincu ? (b.fois > 1 ? (' · Vaincu ' + b.fois + ' fois') : ' · Vaincu') : ' · Rencontré')
    }
  } else {
    let gap = 4
    let cw = Math.min(80, Math.floor((304 - (nBoss - 1) * gap) / nBoss))
    let totalW = nBoss * cw + (nBoss - 1) * gap
    let startX = dx + Math.floor((304 - totalW) / 2)
    for (let i = 0; i < nBoss; i++) {
      let b = boss[i]
      let cx = startX + i * (cw + gap), surv = dans(cx, by, cw, bh)
      if (b.etat == 0) {
        // Entrée non rencontrée : ombre + « ? » uniquement
        ui.relief(g, cx, by, cw, bh, ui.alpha(ui.C.BOIS_TRES_SOMBRE, aCont), ui.alpha(surv ? ui.C.LAITON : ui.C.BOIS_CLAIR, aCont), ui.alpha(ui.C.NOIR, aCont), ui.alpha(ui.C.NOIR, aCont))
        ui.contour(g, cx + 4, by + 4, cw - 8, bh - 8, ui.alpha(ui.C.LAITON_SOMBRE, aCont * 0.45))
        ui.icone(g, 'inconnu', cx + Math.floor((cw - 14) / 2), by + 20, ui.alpha(surv ? ui.C.LAITON_CLAIR : ui.C.CRAIE_DOUCE, aCont * 0.75), 2)
        if (surv) bulle = 'Inconnu'
      } else {
        let vaincu = b.etat >= 2
        let fond = vaincu ? (surv ? ui.C.PAPIER_CLAIR : 0xFFF7ECD4 | 0) : ui.C.PAPIER_FEUILLE
        let bord = vaincu ? (surv ? ui.C.OR_VIF : ui.C.LAITON) : ui.C.LAITON_SOMBRE
        if (vaincu && surv) ui.contour(g, cx - 1, by - 1, cw + 2, bh + 2, ui.alpha(ui.C.OR_VIF, aCont * 0.85))
        ui.relief(g, cx, by, cw, bh, ui.alpha(fond, aCont), ui.alpha(vaincu ? ui.C.OR_VIF : ui.C.PAPIER_CLAIR, aCont), ui.alpha(ui.C.PAPIER_SOMBRE, aCont), ui.alpha(bord, aCont))
        // Médaillon central
        let mw = 22, mh = 22, mx0 = cx + Math.floor((cw - mw) / 2), my0 = by + 5
        ui.relief(g, mx0, my0, mw, mh, ui.alpha(vaincu ? ui.C.BOIS_SOMBRE : ui.C.ETEINT_SOMBRE, aCont), ui.alpha(vaincu ? ui.C.OR_VIF : ui.C.LAITON_SOMBRE, aCont), ui.alpha(ui.C.NOIR, aCont), ui.alpha(ui.C.NOIR, aCont))
        ui.icone(g, b.ico || (vaincu ? 'trophee' : 'epee'), mx0 + 4, my0 + 4, ui.alpha(vaincu ? ui.C.OR_VIF : ui.C.CRAIE_DOUCE, aCont), 2)
        if (vaincu) {
          // Pastille verte / nombre de victoires en haut à droite de la carte
          if (b.fois > 1) {
            let tag = '×' + b.fois
            let tw = ui.largeurTexte(tag) + 4
            ui.remp(g, cx + cw - tw - 3, by + 3, cx + cw - 3, by + 13, ui.alpha(ui.C.VERT, aCont))
            ui.ecrire(g, tag, cx + cw - tw - 1, by + 4, ui.alpha(ui.C.CRAIE, aCont), false)
          } else {
            ui.remp(g, cx + cw - 12, by + 3, cx + cw - 3, by + 12, ui.alpha(ui.C.VERT, aCont))
            ui.icone(g, 'coche', cx + cw - 11, by + 4, ui.alpha(ui.C.CRAIE, aCont))
          }
        }
        let lignes = ui.decouperLignes(b.nom, cw - 6, 2)
        let ly0 = lignes.length > 1 ? by + 31 : by + 37
        for (let k = 0; k < lignes.length; k++) {
          ui.centrer(g, lignes[k], cx + cw / 2, ly0 + k * 9, ui.alpha(vaincu ? ui.C.ENCRE : ui.C.ENCRE_DOUCE, aCont), false, cw - 4)
        }
        if (surv) bulle = b.nom + (vaincu ? (b.fois > 1 ? (' · Vaincu ' + b.fois + ' fois') : ' · Vaincu') : ' · Rencontré')
      }
    }
  }
  return bulle
}

function psDessinerContenu(g, x0, y0, mx, my, ui, a) {
  psBoutons = []
  let dans = (x, y, w, h) => mx >= x && my >= y && mx < x + w && my < y + h
  let bulle = null

  if (ui) {
    ui.cadreMenu(g, x0, y0, PS.l, PS.h, { alpha: a, bandeau: true, titre: 'Port-Sec' })
    // Rappel discret de la touche dans le bandeau
    let rappel = 'Touche P · Onglets ← →'
    ui.ecrire(g, rappel, x0 + PS.l - 32 - ui.largeurTexte(rappel), y0 + 11, ui.alpha(ui.C.CRAIE_DOUCE, a), false)
    let bx = x0 + PS.l - 25, by = y0 + 8
    ui.bouton(g, 'ps_fermer', bx, by, 17, 15, '×', { survol: dans(bx, by, 17, 15), alpha: a, style: 'sombre' })
    psBoutons.push({ id: 'ps_fermer', x: bx, y: by, w: 17, h: 15, ok: true, son: 'fermer', agir: () => psFermer(null) })

    // Barre d'onglets animée (180 ms) : La ville | Chasse | Amis & options
    let tabRes = ui.onglets(g, 'ps_onglets', x0 + 8, y0 + 30, PS.l - 16, 18, PS_ONGLETS, psOnglet, mx, my, { alpha: a })
    tabRes.zones.forEach(z => psBoutons.push({
      id: 'ps_tab_' + z.index, x: z.x, y: z.y, w: z.w, h: z.h, ok: true, son: false,
      agir: () => { psOnglet = z.index; if (z.index == 1) psDemanderChasse() }
    }))

    let st = tabRes.etat
    if (psOnglet == 1) {
      bulle = psDessinerChasse(g, x0, y0, mx, my, ui, a, st)
    } else {
      // Grille 3 × 2 de cartes avec transition horizontale douce
      let cartes = psCartesOnglet(psOnglet == 0 ? 0 : 1)
      let cw = 97, ch = 46, gapX = 6, gapY = 6
      let debutX = x0 + 10 + st.dx, debutY = y0 + 55
      let aCont = a * st.alpha

      for (let i = 0; i < cartes.length; i++) {
        let c = cartes[i]
        let col = i % 3, lig = Math.floor(i / 3)
        let cx = debutX + col * (cw + gapX), cy = debutY + lig * (ch + gapY)
        let surv = c.ok && dans(cx, cy, cw, ch)
        let fond = !c.ok ? ui.C.ETEINT : surv ? ui.C.PAPIER_CLAIR : 0xFFF7ECD4 | 0
        let bord = !c.ok ? ui.C.PAPIER_BORD : surv ? ui.C.LAITON : ui.C.LAITON_SOMBRE
        if (surv) ui.contour(g, cx - 1, cy - 1, cw + 2, ch + 2, ui.alpha(ui.C.LAITON_CLAIR, aCont * 0.75))
        ui.relief(g, cx, cy, cw, ch, ui.alpha(fond, aCont), ui.alpha(surv ? ui.C.OR_VIF : ui.C.PAPIER_CLAIR, aCont), ui.alpha(ui.C.PAPIER_SOMBRE, aCont), ui.alpha(bord, aCont))

        // Médaillon bois sombre + icône laiton
        let mxIco = cx + 6, myIco = cy + 7
        ui.relief(g, mxIco, myIco, 17, 17, ui.alpha(c.ok ? ui.C.BOIS_SOMBRE : ui.C.ETEINT_SOMBRE, aCont), ui.alpha(c.ok ? ui.C.LAITON : ui.C.ETEINT_CLAIR, aCont), ui.alpha(ui.C.NOIR, aCont), ui.alpha(ui.C.NOIR, aCont))
        ui.icone(g, c.icone, mxIco + 5, myIco + 5, ui.alpha(c.ok ? (surv ? ui.C.OR_VIF : ui.C.LAITON_CLAIR) : ui.C.PAPIER, aCont))

        // Titre + sous-titre court
        ui.ecrire(g, ui.tronquer(c.nom, cw - 29), cx + 26, cy + 11, ui.alpha(c.ok ? ui.C.ENCRE : ui.C.ETEINT_TEXTE, aCont), false)
        ui.ecrire(g, ui.tronquer(c.sous, cw - 12), cx + 6, cy + 30, ui.alpha(c.ok ? ui.C.ENCRE_DOUCE : ui.C.ETEINT_TEXTE, aCont), false)

        psBoutons.push({ id: 'ps_card_' + c.id, x: cx, y: cy, w: cw, h: ch, ok: c.ok, agir: c.agir })
      }
    }

    if (psNote && Date.now() < psNoteFin) {
      ui.centrer(g, psNote, x0 + PS.l / 2, y0 + PS.h - 18, ui.alpha(ui.C.VERT, a), false)
    } else if (psOnglet == 1) {
      let nbV = 0
      for (let i = 0; i < psChasse.boss.length; i++) if (psChasse.boss[i].etat >= 2) nbV++
      let pied = nbV ? nbV + ' boss vaincu' + (nbV > 1 ? 's' : '') : 'Aucun boss vaincu' // attaques et zones ont déjà leur compte en haut
      ui.centrer(g, pied, x0 + PS.l / 2, y0 + PS.h - 18, ui.alpha(ui.C.ENCRE_DOUCE, a), false)
    } else {
      ui.centrer(g, 'Choisissez un accès · Échap pour fermer', x0 + PS.l / 2, y0 + PS.h - 18, ui.alpha(ui.C.ENCRE_DOUCE, a * 0.85), false)
    }
  } else {
    // Secours sans CREUX_UI : mêmes 3 onglets et mêmes cartes, en aplats.
    let bloc = (x, y, w, h, c) => g.fill(x | 0, y | 0, (x + w) | 0, (y + h) | 0, c | 0)
    let mot = (t, x, y, c) => g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'](Client.font, String(t), x | 0, y | 0, c | 0, false)
    bloc(x0, y0, PS.l, PS.h, 0xff422b1f)
    bloc(x0 + 4, y0 + 4, PS.l - 8, PS.h - 8, 0xfff1e5cb)
    mot('Port-Sec (Échap pour fermer)', x0 + 12, y0 + 12, 0xff291c15)
    let lo = Math.floor((PS.l - 20) / PS_ONGLETS.length)
    PS_ONGLETS.forEach((nom, i) => {
      let x = x0 + 10 + i * lo
      bloc(x, y0 + 30, lo, 18, i == psOnglet ? 0xff8f602e : 0xff422b1f)
      mot(nom, x + 6, y0 + 35, 0xfffaf3e0)
      psBoutons.push({ x: x, y: y0 + 30, w: lo, h: 18, ok: true, agir: () => { psOnglet = i; if (i == 1) psDemanderChasse() } })
    })
    if (psOnglet == 1) {
      mot('Attaques repoussées : ' + psChasse.attaques, x0 + 12, y0 + 58, 0xff291c15)
      let zTxt = psChasse.zones.map(z => z.etat == 2 ? z.nom : z.etat == 1 ? (z.nom + '…') : '?').join(' · ') || '?'
      mot('Zones : ' + zTxt, x0 + 12, y0 + 74, 0xff574532)
      let bTxt = psChasse.boss.map(b => b.etat >= 2 ? b.nom : b.etat == 1 ? (b.nom + ' (vu)') : '?').join(' · ') || '?'
      mot('Boss : ' + bTxt, x0 + 12, y0 + 94, 0xff291c15)
    } else {
      psCartesOnglet(psOnglet == 0 ? 0 : 1).forEach((c, i) => {
        let x = x0 + 10 + (i % 3) * 103, y = y0 + 55 + Math.floor(i / 3) * 52
        bloc(x, y, 97, 46, 0xff8f602e)
        bloc(x + 1, y + 1, 95, 44, !c.ok ? 0xffcfc2a6 : dans(x, y, 97, 46) ? 0xffe6c27b : 0xfffaf3e0)
        mot(c.nom, x + 7, y + 11, 0xff291c15)
        mot(c.sous, x + 7, y + 29, 0xff574532)
        psBoutons.push({ x: x, y: y, w: 97, h: 46, ok: c.ok, agir: c.agir })
      })
    }
  }
  return bulle
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Post'), e => {
  if (!psEcran || e.getScreen() != psEcran || !Client.player) return
  psGarde('dessin', () => {
    let g = e.getGuiGraphics(), mx = e.getMouseX(), my = e.getMouseY()
    let x0 = Math.floor((psEcran.width - PS.l) / 2), y0 = Math.floor((psEcran.height - PS.h) / 2)
    let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
    let bulle = null
    if (ui) {
      ui.avecPanneau(g, 'port_sec', x0 + PS.l / 2, y0 + PS.h / 2, psEcran.width, psEcran.height, st => {
        bulle = psDessinerContenu(g, x0, y0, mx, my, ui, st.alpha)
      })
    } else {
      bulle = psDessinerContenu(g, x0, y0, mx, my, null, 1)
    }
    if (bulle) g['renderTooltip(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int)'](Client.font, Text.of(bulle), mx | 0, my | 0)
  })
})
