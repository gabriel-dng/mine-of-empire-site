// D-103 : l'écran de récompense à trois cartes, pour tous les boss. Aucun choix perdu si l'on ferme.
// Avec creux_ecrans : « L'atelier », en surimpression (bas du fichier). Sans lui, ou s'il échoue : l'ancien dessin CREUX_UI.
const $RecEcran = Java.loadClass('net.minecraft.client.gui.screens.ConfirmScreen')
const $RecBouton = Java.loadClass('net.minecraft.client.gui.components.Button')
const REC = { l: 300, h: 194, encre: 0xff291c15 | 0, brun: 0xff6b533b | 0 }
let recEcran = null, recOffre = null, recNote = '', recBoutons = [], recErreurs = {}
let recSuivante = null // offre reçue pendant qu'un écran est ouvert : elle attend sa fermeture
let recChoix = -1, recChoixA = 0, recEnvoi = false, recFermeture = false

function recGarde(nom, f) { // une erreur ici ne doit jamais fermer le jeu
  try { return f() } catch (err) { if (!recErreurs[nom]) { recErreurs[nom] = true; console.error('[Récompense] ' + nom + ' : ' + err) } }
}
function recFermerDirect() {
  Client.setScreen(null)
  recEcran = null
  recOffre = null
  recNote = ''
  recChoix = -1
  recEnvoi = false
  recFermeture = false
}
function recFermer() {
  if (recFermeture) return
  if (reaVif) { recFermeture = true; reaFinA = Date.now(); if (typeof CREUX_UI != 'undefined') CREUX_UI.son('fermer'); return } // reaTic ferme, le fondu fini
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  if (ui && recEcran && Client.screen == recEcran) {
    recFermeture = true
    ui.son('fermer')
    ui.panneauFermer('recompense', recFermerDirect)
  } else {
    recFermerDirect()
  }
}
function recOuvrir() {
  recChoix = -1
  recEnvoi = false
  recFermeture = false
  if (reaOuvrir()) return
  recEcran = new $RecEcran(() => recFermer(), Text.of('Récompense'), Text.of(''))
  if (typeof CREUX_UI != 'undefined' && recOffre) {
    CREUX_UI.panneauOuvrir('recompense')
    CREUX_UI.son('ouvrir')
    for (let i = 0; i < recOffre.cartes.length; i++) {
      CREUX_UI.carteLancer('rec_carte_' + i, 50 + i * 95)
    }
  }
  Client.setScreen(recEcran)
}
function recCadre(e) { return [Math.floor((e.width - REC.l) / 2), Math.floor((e.height - REC.h) / 2)] }
function recLargeur(t) { return Client.font['width(java.lang.String)'](String(t)) }
function recEcrire(g, t, x, y, couleur) { g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'](Client.font, String(t), Math.round(x) | 0, Math.round(y) | 0, couleur | 0, false) }
function recCentrer(g, t, x, y, couleur) { recEcrire(g, t, x - Math.floor(recLargeur(t) / 2), y, couleur) }
function recLignes(t, large, max) {
  let l = [''], mots = String(t).split(' ')
  mots.forEach(m => {
    let essai = l[l.length - 1] ? l[l.length - 1] + ' ' + m : m
    if (recLargeur(essai) <= large || !l[l.length - 1]) l[l.length - 1] = essai
    else l.push(m)
  })
  return l.slice(0, max)
}
function recRelief(g, x, y, w, h, fond) {
  g.fill(x | 0, y | 0, (x + w) | 0, (y + h) | 0, 0xff8f602e | 0)
  g.fill((x + 1) | 0, (y + 1) | 0, (x + w - 1) | 0, (y + h - 1) | 0, fond | 0)
  g.fill((x + 1) | 0, (y + 1) | 0, (x + w - 1) | 0, (y + 2) | 0, 0xffffe6ae | 0)
}
function recObjetGrand(g, pile, x, y) {
  let grand = !recErreurs.echelle && recGarde('echelle', () => {
    let p = g.pose()
    p.pushPose()
    try {
      p['translate(double,double,double)'](Number(x), Number(y), 0)
      p['scale(float,float,float)'](2, 2, 1)
      g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](pile, 0, 0)
    } finally { p.popPose() }
    return true
  })
  if (!grand) g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](pile, (x + 8) | 0, (y + 8) | 0)
}

function recCliquerCarte(i) {
  if (!recOffre || recEnvoi || recFermeture) return
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  if (recChoix !== i) {
    recChoix = i
    recChoixA = Date.now()
    recNote = ''
    if (ui) {
      ui.boutonClic('rec_btn_' + i, false)
      ui.recompenseLancer('rec_sel_' + i)
    }
    return
  }
  if (Date.now() - recChoixA < 400) return // un double clic choisit, il ne prend pas
  recEnvoi = true
  if (ui) ui.boutonClic('rec_btn_' + i, 'valider')
  if (Client.player) Client.player.sendData('creux_recompense_prendre', { combat: recOffre.combat, n: i + 1 })
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), event => {
  if (reaVif || !recEcran || event.getScreen() != recEcran || !recOffre) return
  recGarde('boutons', () => {
    let l = event.getListenersList(), anciens = []
    for (let i = 0; i < l.size(); i++) anciens.push(l.get(i))
    anciens.forEach(b => event.removeListener(b))
    recBoutons = []
    let pos = recCadre(recEcran), x = pos[0], y = pos[1]
    let ajouter = (u, v, w, h, texte, clic) => {
      let b = $RecBouton.builder(Text.of(texte), clic).bounds(u | 0, v | 0, w | 0, h | 0).build()
      event.addListener(b)
      recBoutons.push(b)
    }
    // Toute la carte est cliquable pour sélectionner, puis confirmer au second clic.
    recOffre.cartes.forEach((c, i) => ajouter(x + 12 + i * 94, y + 36, 88, 136, 'Choisir ' + c.nom, () => recCliquerCarte(i)))
    ajouter(x + REC.l - 25, y + 8, 17, 15, 'Plus tard', () => recFermer())
  })
})

function recDessinerSimple(g, e, x, y, mx, my) {
  let survole = b => b && (b.isMouseOver(mx, my) || b.isFocused())
  g.fill(0, 0, e.width | 0, e.height | 0, 0x990c0907 | 0)
  g.fill((x - 2) | 0, (y + 3) | 0, (x + REC.l + 4) | 0, (y + REC.h + 5) | 0, 0xff22170f | 0)
  g.fill(x | 0, y | 0, (x + REC.l) | 0, (y + REC.h) | 0, 0xff422b1f | 0)
  g.fill((x + 3) | 0, (y + 3) | 0, (x + REC.l - 3) | 0, (y + REC.h - 3) | 0, 0xffd3a152 | 0)
  g.fill((x + 5) | 0, (y + 5) | 0, (x + REC.l - 5) | 0, (y + REC.h - 5) | 0, 0xfff1e5cb | 0)
  recEcrire(g, 'Choisissez un lot', x + 12, y + 9, REC.encre)
  recEcrire(g, recOffre.titre, x + 12, y + 21, REC.brun)
  g.fill((x + 12) | 0, (y + 32) | 0, (x + REC.l - 12) | 0, (y + 33) | 0, 0xffc7ac7d | 0)
  recOffre.cartes.forEach((c, i) => {
    let u = x + 12 + i * 94, v = y + 36, b = recBoutons[i], sel = recChoix === i
    recRelief(g, u, v, 88, 136, sel ? 0xfffff1be : survole(b) ? 0xffffedc4 : 0xfffaf3e0)
    g.fill((u + 24) | 0, (v + 8) | 0, (u + 64) | 0, (v + 48) | 0, 0xffe7d4ae | 0)
    recObjetGrand(g, c.pile, u + 28, v + 12)
    recLignes(c.nom, 82, 2).forEach((t, k) => recCentrer(g, t, u + 44, v + 54 + k * 10, REC.encre))
    recLignes(c.effet, 82, 3).forEach((t, k) => recCentrer(g, t, u + 44, v + 77 + k * 9, REC.brun))
    recRelief(g, u + 6, v + 112, 76, 18, sel ? 0xff385f3b : survole(b) ? 0xffe6c27b : 0xffe7d4ae)
    recCentrer(g, sel ? (recEnvoi ? 'Un instant…' : 'Confirmer') : 'Choisir', u + 44, v + 117, sel ? (0xfff3efe6 | 0) : REC.encre)
  })
  let fermer = recBoutons[recOffre.cartes.length]
  recRelief(g, x + REC.l - 25, y + 8, 17, 15, survole(fermer) ? 0xffe6c27b : 0xfffaf3e0)
  recCentrer(g, '×', x + REC.l - 16, y + 12, REC.encre)
  let pied = recNote || (recChoix >= 0 ? 'Cliquez encore pour confirmer.' : 'Fermer garde votre récompense en attente.')
  recCentrer(g, pied, x + REC.l / 2, y + 175, recNote ? (0xff9c2b22 | 0) : REC.brun)
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre'), event => {
  let e = event.getScreen()
  if (reaVif || !recEcran || e != recEcran || !recOffre || recBoutons.length != recOffre.cartes.length + 1) return
  recGarde('dessin', () => {
    let g = event.getGuiGraphics(), pos = recCadre(e), x = pos[0], y = pos[1], mx = event.getMouseX(), my = event.getMouseY()
    let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
    if (!ui) {
      recDessinerSimple(g, e, x, y, mx, my)
      event.setCanceled(true)
      return
    }
    let survole = b => b && (b.isMouseOver(mx, my) || b.isFocused())
    let bulle = null
    ui.avecPanneau(g, 'recompense', x + REC.l / 2, y + REC.h / 2, e.width, e.height, st => {
      let a = st.alpha
      let titreBandeau = 'Choisissez un lot · ' + recOffre.titre
      ui.cadreMenu(g, x, y, REC.l, REC.h, { alpha: a, bandeau: true, titre: ui.tronquer(titreBandeau, REC.l - 44) })
      let fermer = recBoutons[recOffre.cartes.length]
      ui.bouton(g, 'rec_fermer', x + REC.l - 25, y + 8, 17, 15, '×', { survol: survole(fermer), alpha: a, style: 'sombre' })

      recOffre.cartes.forEach((c, i) => {
        let u = x + 12 + i * 94, v = y + 36, b = recBoutons[i]
        let sel = recChoix === i, ov = survole(b)
        let dessinerRecto = (cx, cy, cw, ch, af) => {
          let fond = sel ? ui.C.PAPIER_CLAIR : ov ? 0xFFFFF5DC | 0 : 0xFFF7ECD4 | 0
          let bord = sel ? ui.C.OR_VIF : ov ? ui.C.LAITON : ui.C.LAITON_SOMBRE
          if (sel || ov) ui.contour(g, cx - 1, cy - 1, cw + 2, ch + 2, ui.alpha(sel ? ui.C.OR_VIF : ui.C.LAITON_CLAIR, af * (sel ? 0.95 : 0.7)))
          ui.relief(g, cx, cy, cw, ch, ui.alpha(fond, af), ui.alpha(sel ? ui.C.OR_VIF : ui.C.PAPIER_CLAIR, af), ui.alpha(ui.C.PAPIER_SOMBRE, af), ui.alpha(bord, af))

          // Puits de l'objet agrandi 2× (avec pop discret lors de la sélection)
          let dessSlot = () => {
            ui.relief(g, cx + 24, cy + 8, 40, 40, ui.alpha(ui.C.PAPIER_FEUILLE, af), ui.alpha(sel ? ui.C.OR_VIF : ui.C.LAITON, af), ui.alpha(ui.C.PAPIER_BORD, af), ui.alpha(ui.C.NOIR, af))
            recObjetGrand(g, c.pile, cx + 28, cy + 12)
          }
          if (sel) ui.recompensePop(g, 'rec_sel_' + i, cx + 44, cy + 28, 22, dessSlot)
          else dessSlot()

          ui.decouperLignes(c.nom, 80, 2).forEach((t, k) => ui.centrer(g, t, cx + 44, cy + 54 + k * 10, ui.alpha(ui.C.ENCRE, af), false))
          ui.decouperLignes(c.effet, 80, 3).forEach((t, k) => ui.centrer(g, t, cx + 44, cy + 77 + k * 9, ui.alpha(ui.C.ENCRE_DOUCE, af), false))

          let lib = sel ? (recEnvoi ? 'Un instant…' : 'Confirmer') : 'Choisir'
          ui.bouton(g, 'rec_btn_' + i, cx + 6, cy + 112, 76, 18, lib, {
            actif: !recEnvoi,
            survol: ov,
            alpha: af,
            style: sel ? 'vert' : (ov ? 'laiton' : 'papier'),
            icone: sel && !recEnvoi ? 'coche' : null
          })
          if (mx >= cx + 24 && mx < cx + 64 && my >= cy + 8 && my < cy + 48) bulle = c.pile // l'objet seul : son nom est déjà sur la carte
        }
        ui.carteFlip(g, 'rec_carte_' + i, u, v, 88, 136, dessinerRecto, null, { alpha: a })
      })

      let pied = recNote || (recChoix >= 0 ? 'Cliquez encore pour confirmer.' : 'Fermer garde votre récompense en attente.')
      ui.centrer(g, pied, x + REC.l / 2, y + 175, ui.alpha(recNote ? ui.C.ROUGE : ui.C.ENCRE_DOUCE, a), false, REC.l - 24)
    })
    if (bulle) g['renderTooltip(net.minecraft.client.gui.Font,net.minecraft.world.item.ItemStack,int,int)'](Client.font, bulle, mx | 0, my | 0)
    event.setCanceled(true)
  })
})

NetworkEvents.dataReceived('creux_recompense', event => {
  recGarde('offre', () => {
    let d = event.data, cartes = []
    for (let i = 0; i < d.getInt('n'); i++) {
      let pile = Item.of(String(d.getString('id' + i)))
      cartes.push({ pile: pile, nom: String(d.getString('nom' + i) || pile.getHoverName().getString()), effet: String(d.getString('effet' + i)) })
    }
    let combat = String(d.getString('combat'))
    if (recOffre && recEcran && !recFermeture && !recEnvoi && recOffre.combat == combat) return // déjà à l'écran
    recSuivante = { combat: combat, titre: String(d.getString('titre')), cartes: cartes }
  })
})
NetworkEvents.dataReceived('creux_recompense_note', event => {
  recNote = String(event.data.getString('note'))
  recEnvoi = false
  if (typeof CREUX_UI != 'undefined') CREUX_UI.son('refus')
})
NetworkEvents.dataReceived('creux_recompense_fait', () => recFermer())

ClientEvents.tick(() => {
  if (reaVif && Client.player) { reaTic(); return }
  if (!Client.player) { reaVif = false; recSuivante = null; recEcran = null; recOffre = null; recChoix = -1; recEnvoi = false; recFermeture = false; return }
  if (recSuivante && !recEcran && !Client.screen) {
    recOffre = recSuivante
    recSuivante = null
    recNote = ''
    recOuvrir()
  } else if (recEcran && Client.screen != recEcran) { recEcran = null; recOffre = null; recChoix = -1; recEnvoi = false; recFermeture = false }
})

// ---- « L'atelier » ----
// Un clic choisit une carte, le seul bouton en laiton la prend : un double clic ne prend jamais rien.
// AlertScreen au titre vide : creux_ecrans le reconnaît comme un écran à nous et y ramène si un autre s'ouvre par-dessus.
const $ReaPeintre = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Peintre') : null
const $ReaAppli = $ReaPeintre ? Java.loadClass('fr.creux.ecrans.Appli') : null
const $ReaEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen')
const REA = { l: 152, h: 160, ecart: 14, voile: 0xc4120c08 | 0, note: 0xffff9a86 | 0, vert: 0xff47733a | 0, touche: 0xffe3cda4 | 0, cadre: 0xff8a6a43 | 0 }
let reaVif = false, reaP = null, reaOuvertA = 0, reaFinA = 0, reaVise = '', reaClavier = false, reaSouris = [0, 0], reaZones = [], reaPanne = false, reaTenue = false

function reaOuvrir() {
  if (!$ReaPeintre || reaPanne || !recOffre) return false
  return !!recGarde('atelier', () => {
    if (!reaP) reaP = new $ReaPeintre()
    recOffre.cartes.forEach((c, i) => { reaP.placer('carte' + i, 0); reaP.placer('choix' + i, 0); reaP.placer('vise' + i, 0) })
    reaP.placer('fond', 0)
    reaVise = ''; reaClavier = false; reaZones = []; reaTenue = false; reaOuvertA = Date.now(); reaFinA = 0
    recEcran = new $ReaEcran(() => recFermer(), Text.of(''), Text.of(''), Text.of(''), true)
    reaVif = true
    if (typeof CREUX_UI != 'undefined') CREUX_UI.son('ouvrir')
    Client.setScreen(recEcran)
    return true
  })
}
function reaTic() {
  if (reaPanne) { recSuivante = recSuivante || recOffre; reaVif = false; if (Client.screen == recEcran) recFermerDirect(); else recEcran = null; return } // l'ancien dessin prend la suite
  if (!Client.screen) { reaVif = false; recEcran = null; recOffre = null; recNote = ''; recChoix = -1; recEnvoi = false; recFermeture = false; return }
  if (recFermeture && Client.screen == recEcran && Date.now() - reaFinA >= 150) { reaVif = false; recFermerDirect() }
}
function reaIci(e) { return reaVif && !reaPanne && recOffre && e.getScreen() == recEcran }
function reaFaire(nom, f) { try { f() } catch (err) { reaPanne = true; console.error('[Récompense] ' + nom + ' : ' + err) } }

// ---- Gestes ----
function reaChoisir(i) {
  if (recEnvoi || recFermeture || !recOffre.cartes[i]) return
  recChoix = i
  recChoixA = Date.now()
  recNote = ''
  if (reaClavier) reaVise = 'prendre' // la suite du geste
  if (typeof CREUX_UI != 'undefined') CREUX_UI.son('clic')
}
function reaPrendre() {
  if (recEnvoi || recFermeture) return
  if (recChoix < 0) { if (typeof CREUX_UI != 'undefined') CREUX_UI.son('refus'); return }
  recEnvoi = true
  if (typeof CREUX_UI != 'undefined') CREUX_UI.son('valider')
  Client.player.sendData('creux_recompense_prendre', { combat: recOffre.combat, n: recChoix + 1 })
}
function reaAgir(id) { if (id == 'prendre') reaPrendre(); else if (id == 'fermer') recFermer(); else reaChoisir(Number(id)) }
// Les cartes sur un rang, puis le bouton, puis « Plus tard ».
function reaViser(dx, dy) {
  let n = recOffre.cartes.length, i = reaVise === '' || reaVise == 'prendre' || reaVise == 'fermer' ? -1 : Number(reaVise), la = recChoix >= 0 ? recChoix : 0
  if (!reaClavier || reaVise === '') reaVise = String(la)
  else if (i >= 0) reaVise = dy > 0 ? 'prendre' : dy < 0 ? reaVise : String(Math.max(0, Math.min(n - 1, i + dx)))
  else if (dx) { if (reaVise == 'prendre') reaVise = String(Math.max(0, Math.min(n - 1, la + dx))) }
  else reaVise = dy > 0 ? 'fermer' : reaVise == 'fermer' ? 'prendre' : String(la)
  reaClavier = true
  if (typeof CREUX_UI != 'undefined') CREUX_UI.son('survol')
}
const REA_SENS = { 263: [-1, 0], 65: [-1, 0], 262: [1, 0], 68: [1, 0], 265: [0, -1], 87: [0, -1], 264: [0, 1], 83: [0, 1], 258: [0, 1] } // flèches, ZQSD par leur place, Tab
const REA_VALIDE = { 257: true, 335: true, 32: true } // Entrée, Entrée du pavé, Espace
function reaTouche(k) {
  if (REA_SENS[k]) reaViser(REA_SENS[k][0], REA_SENS[k][1])
  else if (k == 256 || k == 259) recFermer()
  else if (REA_VALIDE[k]) { // une touche tenue ou frappée deux fois trop vite ne prend jamais le lot
    if (reaTenue) return true
    reaTenue = true
    if (reaClavier && reaVise !== '') { if (reaVise != 'prendre' || Date.now() - recChoixA >= 400) reaAgir(reaVise) }
    else { reaClavier = true; reaVise = recChoix >= 0 ? 'prendre' : '0' }
  }
  else if (k >= 49 && k < 49 + recOffre.cartes.length) { reaClavier = true; reaVise = String(k - 49); reaChoisir(k - 49) }
  else return false
  return true
}

// ---- Dessin ----
function reaZone(p, id, x, y, l, h) {
  reaZones.push({ id: id, x: x, y: y, l: l, h: h })
  if (reaClavier) { if (reaVise != id) return false; p.contour(x - 2, y - 2, l + 4, h + 4, 6, 1.2, $ReaAppli.OR); return true }
  return p.dans(x, y, l, h)
}
function reaLignes(p, police, corps, t, l, n) { let r = p.lignes(police, corps, String(t), l, n), o = []; for (let i = 0; i < r.size(); i++) o.push(String(r.get(i))); return o } // une liste Java, en tableau
function reaPeindre(p) {
  let A = $ReaAppli, P = $ReaPeintre, n = recOffre.cartes.length, t = Date.now() - reaOuvertA, bulle = null
  if (Math.abs(p.sx - reaSouris[0]) + Math.abs(p.sy - reaSouris[1]) > 0.5) { reaClavier = false; reaSouris = [p.sx, p.sy] }
  reaZones = []
  let k = p.suivre('fond', recFermeture ? 0 : 1, recFermeture ? 0.1 : 0.16)
  let l = Math.min(REA.l, (p.l - 40 - REA.ecart * (n - 1)) / n), cx = p.l / 2, y = p.h / 2 - 136, x0 = cx - (n * l + (n - 1) * REA.ecart) / 2, yc = y + 46
  p.voile(0, 0, k)
  p.aplat(0, 0, p.l, p.h, REA.voile)
  p.lueur(cx, yc + REA.h / 2, 340, 190, P.alpha(A.LUEUR, 0.75))
  p.centrer(3, 22, 'Choisissez un lot', cx, y + 10, A.CRAIE)
  p.centrer(1, 10.5, p.court(1, 10.5, recOffre.titre, p.l - 60), cx, y + 30, A.OR)
  recOffre.cartes.forEach((c, i) => {
    let x = x0 + i * (l + REA.ecart), sel = recChoix == i
    let ka = p.suivre('carte' + i, t > 60 + i * 80 ? 1 : 0, 0.2), v = reaZone(p, String(i), x, yc, l, REA.h)
    let ks = p.suivre('choix' + i, sel ? 1 : 0, 0.14), kv = p.suivre('vise' + i, v ? 1 : 0, 0.1)
    p.voile(0, (1 - ka) * 16 - ks * 5, k * ka)
    p.ombre(x, yc + 4, l, REA.h, 5, 10, 0x90000000 | 0)
    p.pave(x, yc, l, REA.h, 5, P.meler(A.PAPIER, A.CLAIR, Math.max(ks, kv)))
    if (ks > 0.02) p.contour(x - 1, yc - 1, l + 2, REA.h + 2, 6, 2, P.alpha(A.LAITON, ks))
    p.lueur(x + l / 2, yc + 50, 52, 44, P.alpha(A.LAITON, 0.16 + 0.24 * ks))
    p.objet(c.pile, x + l / 2 - 32, yc + 18, 64)
    p.centrer(1, 9, String(i + 1), x + 11, yc + 12, A.ENCRE_DOUCE)
    let noms = reaLignes(p, 3, 14, c.nom, l - 18, 2), b = yc + (noms.length > 1 ? 94 : 99)
    noms.forEach((s, j) => p.centrer(3, 14, s, x + l / 2, b + j * 14.5, A.ENCRE))
    b += (noms.length - 1) * 14.5 + 17
    reaLignes(p, 0, 10, c.effet, l - 20, 3).forEach((s, j) => p.centrer(0, 10, s, x + l / 2, b + j * 12, A.ENCRE_DOUCE))
    if (ks > 0.5) { // en haut à droite, face au numéro : jamais sur l'effet
      let X = x + l - 19, Y = yc + 11
      p.droite(1, 9, 'Choisi', X - 4, Y + 3.2, REA.vert)
      for (let q = 0; q < 3; q++) p.aplat(X + q, Y + q, 1.6, 1.8, REA.vert)
      for (let q = 0; q < 5; q++) p.aplat(X + 2 + q, Y + 2 - q, 1.6, 1.8, REA.vert)
    }
    if (!reaClavier && ka > 0.9 && p.dans(x + l / 2 - 32, yc + 18, 64, 64)) bulle = c.pile
  })
  p.voile(0, 0, k)
  let by = yc + REA.h + 15
  p.centrer(recNote ? 1 : 0, 9.7, p.court(1, 9.7, recNote || 'Fermer garde votre récompense en attente.', p.l - 40), cx, by, recNote ? REA.note : A.DOUX)
  let mot = recEnvoi ? 'Un instant…' : recChoix >= 0 ? 'Prendre ' + recOffre.cartes[recChoix].nom.replace(/^(Les?|La|L['’])(?=[\s\S])/, m => m.toLowerCase()) : 'Prendre', w = Math.min(p.l - 60, Math.max(180, p.largeur(1, 10.5, mot) + 30)), prete = recChoix >= 0 && !recEnvoi
  let vb = reaZone(p, 'prendre', cx - w / 2, by + 11, w, 25) && prete
  p.pave(cx - w / 2, by + 11, w, 25, 4, P.alpha(P.meler(A.LAITON, A.LAITON_VISE, p.suivre('bouton', vb ? 1 : 0, 0.1)), prete ? 1 : 0.4))
  p.centrer(1, 10.5, p.court(1, 10.5, mot, w - 14), cx, by + 23.5, prete ? 0xff24170f | 0 : A.DOUX)
  let e = p.largeur(1, 7.7, 'Échap') + 7, f = p.largeur(0, 9, 'Plus tard'), X = cx - (e + 5 + f) / 2, Y = by + 51
  if (reaZone(p, 'fermer', X - 5, Y - 9, e + f + 15, 18)) p.contour(X - 5, Y - 9, e + f + 15, 18, 4, 0.7, A.LAITON)
  p.contour(X, Y - 6, e, 12, 2.5, 0.7, REA.cadre)
  p.centrer(1, 7.7, 'Échap', X + e / 2, Y, REA.touche)
  p.ecrire(0, 9, 'Plus tard', X + e + 5, Y + 2.9, A.DOUX)
  p.voile(0, 0, 1)
  return recFermeture ? null : bulle
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), e => {
  if (!reaIci(e)) return
  reaFaire('ouverture', () => { reaTenue = false; let l = []; e.getListenersList().forEach(w => { l.push(w) }); l.forEach(w => e.removeListener(w)) })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre'), e => {
  if (!reaIci(e)) return
  e.setCanceled(true)
  reaFaire('dessin', () => {
    let g = e.getGuiGraphics(), bulle = null
    reaP.surimpression(g, p => { bulle = reaPeindre(p) })
    if (bulle) g['renderTooltip(net.minecraft.client.gui.Font,net.minecraft.world.item.ItemStack,int,int)'](Client.font, bulle, e.getMouseX() | 0, e.getMouseY() | 0)
  })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyPressed$Pre'), e => {
  if (reaIci(e)) reaFaire('touche', () => { if (reaTouche(Number(e.getKeyCode()))) e.setCanceled(true) })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyReleased$Pre'), e => {
  if (reaIci(e) && REA_VALIDE[Number(e.getKeyCode())]) reaTenue = false
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonPressed$Pre'), e => {
  if (!reaIci(e) || e.getButton() != 0) return
  e.setCanceled(true)
  reaFaire('clic', () => {
    let k = reaP.l / recEcran.width, x = e.getMouseX() * k, y = e.getMouseY() * k // du jeu en unités de page
    let z = reaZones.filter(q => x >= q.x && y >= q.y && x < q.x + q.l && y < q.y + q.h)[0]
    if (z) { reaClavier = false; reaAgir(z.id) }
  })
})
