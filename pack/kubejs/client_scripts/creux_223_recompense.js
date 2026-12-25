// D-103 : l'écran de récompense à trois cartes dans la grammaire CREUX_UI.
// Cartes qui se retournent l'une après l'autre, objet agrandi, confirmation en deux clics,
// aucun choix perdu si l'on ferme (Échap ou ×). Repli simple si CREUX_UI manque.
const $RecEcran = Java.loadClass('net.minecraft.client.gui.screens.ConfirmScreen')
const $RecBouton = Java.loadClass('net.minecraft.client.gui.components.Button')
const REC = { l: 300, h: 194, encre: 0xff291c15 | 0, brun: 0xff6b533b | 0 }
let recEcran = null, recOffre = null, recNote = '', recBoutons = [], recErreurs = {}
let recSuivante = null // offre reçue pendant qu'un écran est ouvert : elle attend sa fermeture
let recChoix = -1, recEnvoi = false, recFermeture = false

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
    recNote = ''
    if (ui) {
      ui.boutonClic('rec_btn_' + i, false)
      ui.recompenseLancer('rec_sel_' + i)
    }
    return
  }
  recEnvoi = true
  if (ui) ui.boutonClic('rec_btn_' + i, 'valider')
  if (Client.player) Client.player.sendData('creux_recompense_prendre', { combat: recOffre.combat, n: i + 1 })
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), event => {
  if (!recEcran || event.getScreen() != recEcran || !recOffre) return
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
  if (!recEcran || e != recEcran || !recOffre || recBoutons.length != recOffre.cartes.length + 1) return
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
      cartes.push({ pile: pile, nom: String(pile.getHoverName().getString()), effet: String(d.getString('effet' + i)) })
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
  if (!Client.player) { recSuivante = null; recEcran = null; recOffre = null; recChoix = -1; recEnvoi = false; recFermeture = false; return }
  if (recSuivante && !recEcran && !Client.screen) {
    recOffre = recSuivante
    recSuivante = null
    recNote = ''
    recOuvrir()
  } else if (recEcran && Client.screen != recEcran) { recEcran = null; recOffre = null; recChoix = -1; recEnvoi = false; recFermeture = false }
})
