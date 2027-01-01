// Le panneau d'attaque (D-082) : vague, ennemis restants, direction et chef de bande.
// Coordonné au plan HUD (CREUX_UI.hud) : pendant un combat, les éléments secondaires s'effacent.
const ATTAQUE = { silence: 3000 }
let attaque = null, attaqueDerniere = null, attaqueRecue = 0, attaqueVis = 0, attaqueErreur = false

NetworkEvents.dataReceived('creux_assaut', event => {
  let d = event.data
  if (!d.getInt('phase')) {
    attaque = null
    if (typeof CREUX_UI != 'undefined') CREUX_UI.hud.signalerCombat(false)
    return
  }
  let chef = String(d.getString('chef'))
  if (chef.length > 80) chef = chef.slice(0, 80).replace(/[\uD800-\uDBFF]$/, '') + '…'
  let nouvelle = {
    groupe: d.getInt('groupe'), phase: d.getInt('phase'),
    vague: d.getInt('vague'), vagues: d.getInt('vagues'),
    attente: d.getInt('attente'), attenteSuivante: d.getInt('attenteSuivante'), preavis: d.getInt('preavis'),
    reste: d.getInt('reste'), taille: Math.max(1, d.getInt('taille')),
    x: d.getDouble('x'), z: d.getDouble('z'),
    chef: chef,
    chefPart: d.getDouble('chefVie') / Math.max(1, d.getDouble('chefMax'))
  }
  if (!attaque && typeof CREUX_UI != 'undefined') CREUX_UI.son('alerte')
  attaque = nouvelle
  attaqueDerniere = nouvelle
  attaqueRecue = Date.now()
  if (typeof CREUX_UI != 'undefined') CREUX_UI.hud.signalerCombat(true, nouvelle.chef ? 62 : 42)
})

function dessinerAttaqueSecours(g, a) {
  let x = 8, y = 36, l = 172 + (a.groupe ? 20 : 0), h = a.chef ? 60 : 40
  g.fill(x, y, x + l, y + h, 0xD81A130E | 0)
  g.renderOutline(x, y, l, h, 0xFF8F602E | 0)
  let titre = a.phase == 1 ? 'Ils arrivent' : a.attenteSuivante ? 'Renforts dans ' + a.attenteSuivante + ' s' : 'Vague ' + a.vague + ' sur ' + a.vagues
  g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](Client.font, titre, x + 8, y + 8, 0xFFF6D68C | 0)
}

// « L'atelier », sur le fond sombre des quêtes suivies (creux_238). Même place et mêmes hauteurs que l'ancien cadre : l'éditeur de l'écran de jeu n'y voit pas de différence.
function attaqueAtelier(p, k, A, zx, zy, l0, h0, a, vis, ui, chef) {
  let x = zx * k, y = zy * k, l = l0 * k, h = h0 * k, arrive = a.phase == 1, c = 9.7 * k
  p.voile(ui.estReduit() ? 0 : Math.max(-x, (vis - 1) * 18 * k), 0, vis)
  p.pave(x, y, l, h, 4 * k, 0xc017100c | 0)
  p.pave(x, y + 5 * k, 2 * k, h - 10 * k, k, arrive ? A.LAITON : A.ALERTE)
  p.objet(A.objet(arrive ? 'minecraft:bell' : 'minecraft:iron_sword'), x + 8 * k, y + 6 * k, 14 * k)
  let titre = arrive ? 'Ils arrivent' : a.attenteSuivante ? 'Renforts' : 'Vague ' + a.vague + ' sur ' + a.vagues, n = arrive ? a.attente : a.attenteSuivante || a.reste
  let fin = p.ecrire(1, c, titre, x + 26 * k, y + 16.4 * k, A.OR)
  if (a.groupe && !arrive) for (let i = 0; i < 2; i++) p.pave(fin + (5 + i * 7) * k, y + 10.5 * k, 5 * k, 5 * k, 2.5 * k, i < a.groupe ? A.OR : A.BORD)
  let droite = arrive || a.attenteSuivante ? n + ' s' : n + (n > 1 ? ' ennemis' : ' ennemi'), libre = x + l - 25 * k - fin - (a.groupe && !arrive ? 20 : 6) * k
  if (p.largeur(1, c, droite) > libre) droite = '' + n // panneau étroit : le nombre seul
  p.droite(1, c, droite, x + l - 23 * k, y + 16.4 * k, A.CRAIE)
  let part = arrive ? a.attente / Math.max(1, a.preavis) : a.reste / Math.max(a.taille, a.reste)
  p.jauge(x + 9 * k, y + 26 * k, l - 17 * k, 6 * k, p.suivre('attaque', part, 0.18), A.BOIS, arrive ? A.LAITON : A.ALERTE)
  if (!a.chef) return
  p.objet(A.objet('minecraft:golden_helmet'), x + 8 * k, y + 36 * k, 12 * k)
  p.ecrire(1, c, chef, x + 26 * k, y + 45.6 * k, A.CRAIE)
  p.jauge(x + 9 * k, y + 52 * k, l - 17 * k, 5 * k, p.suivre('chef', a.chefPart, 0.18), A.BOIS, A.LAITON)
}

function dessinerAttaque(g) {
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  let p = Client.player
  let maintenant = ui ? ui.temps() : Date.now()
  let actif = !!attaque && (maintenant - attaqueRecue <= ATTAQUE.silence)
  if (!actif && attaque) {
    attaque = null
    if (ui) ui.hud.signalerCombat(false)
  }

  if (!ui) {
    if (actif) dessinerAttaqueSecours(g, attaque)
    return
  }

  let dt = ui.dt('hud_attaque')
  // Attend la fin du fondu de la ligne de projet pour éviter tout chevauchement au relais.
  let placeLibre = (typeof projetErreur != 'undefined' && projetErreur) || (typeof projetVis == 'undefined') || projetVis < 0.03
  if (!actif || placeLibre) attaqueVis = ui.lissage(attaqueVis, actif ? 1 : 0, actif ? 58 : 44, dt)
  if (attaqueVis <= 0.02 || !attaqueDerniere) {
    if (!actif) attaqueDerniere = null
    return
  }

  let a = actif ? attaque : attaqueDerniere
  let vis = ui.easeOutCubic(attaqueVis)
  let z = ui.hud.zoneAttaque(g.guiWidth(), g.guiHeight())
  let h = a.chef ? 62 : 42
  if (actif) ui.hud.signalerCombat(true, h)

  let l = z.l + (a.groupe && !z.compact ? 18 : 0)
  let decalX = ui.estReduit() ? 0 : Math.round((1 - vis) * -18)
  // Panneau rangé à droite (creux_hud) : ce qui s'ajoute à la largeur s'étend vers la gauche, sinon il sort de l'écran.
  let zx = z.x + z.l - 98 > g.guiWidth() / 2 ? z.x + z.l - l : z.x
  let x = zx + decalX, y = z.y
  let largeurEcran = g.guiWidth()
  // Conserver le bord choisi. Un nom exceptionnel peut utiliser toute la fenêtre, marges déduites.
  let ajusterChef = largeur => {
    let ajuste = Math.min(largeurEcran - 16, Math.max(l, Math.ceil(largeur)))
    if (zx + l / 2 > largeurEcran / 2) zx -= ajuste - l
    l = ajuste
    zx = Math.max(8, Math.min(zx, largeurEcran - 8 - l))
    x = Math.max(0, zx + decalX)
  }
  let arrive = a.phase == 1

  // Pulsation très douce du liseré en préavis imminent ou face à un chef.
  let bat = (!ui.estReduit() && (a.chef || (arrive && a.attente <= 10))) ? (0.5 + 0.5 * Math.sin(maintenant * 0.008)) : 0
  let accent = arrive
    ? ui.melanger(ui.C.AMBRE_CLAIR, ui.C.OR_VIF, bat * 0.6)
    : ui.melanger(ui.C.ROUGE_CLAIR, ui.C.OR_VIF, a.chef ? bat * 0.45 : 0)

  let versEux = Math.atan2(a.z - p.z, a.x - p.x) * 180 / Math.PI - 90 - p.yaw
  if (typeof atelierSur == 'function' && atelierSur(g, 'attaque', (q, k, A) => {
    let chef = a.chef
    if (chef) {
      let texte = q.largeur(1, 9.7 * k, chef) / k
      ajusterChef(texte + 34)
      if (texte > l - 34) chef = q.court(1, 9.7 * k, chef, (l - 34) * k)
    }
    attaqueAtelier(q, k, A, zx, y, l, h, a, vis, ui, chef)
  })) {
    ui.fleche(g, x + l - 13, y + 13, versEux, 4.5, ui.alpha(arrive ? ui.C.AMBRE_CLAIR : ui.C.ROUGE_CLAIR, vis))
    return
  }
  let chef = a.chef
  if (chef) {
    let texte = ui.largeurTexte(chef)
    ajusterChef(texte + 28)
    if (texte > l - 28) chef = ui.tronquer(chef, l - 28)
  }
  ui.cadreHud(g, x, y, l, h, { alpha: vis, accent: accent })

  // Icône + titre de la vague (groupe montré par deux pastilles discrètes, sans abréviation obscure)
  ui.icone(g, arrive ? 'bouclier' : 'epee', x + 8, y + 8, ui.alpha(accent, vis))
  let titre = arrive ? 'Ils arrivent' : a.attenteSuivante ? 'Renforts' : ('Vague ' + a.vague + '/' + a.vagues)
  ui.ecrire(g, titre, x + 19, y + 8, ui.alpha(ui.C.LAITON_CLAIR, vis), true)
  if (a.groupe && !arrive) {
    let gx = x + 22 + ui.largeurTexte(titre)
    for (let k = 0; k < 2; k++) {
      let actifG = k < a.groupe
      let px = gx + k * 6, py = y + 10
      ui.remp(g, px, py, px + 4, py + 4, ui.alpha(ui.C.NOIR, vis))
      ui.remp(g, px + 1, py + 1, px + 3, py + 3, ui.alpha(actifG ? ui.C.OR_VIF : ui.C.HUD_CREUX, vis))
    }
  }

  // Compteur défilant + flèche vectorielle nette vers les assaillants
  let nAnim = ui.nombre('assaut_nb', arrive ? a.attente : a.attenteSuivante || a.reste, 180)
  let droite = arrive || a.attenteSuivante ? (nAnim.valeur + ' s') : (nAnim.valeur + (nAnim.valeur > 1 ? ' ennemis' : ' ennemi'))
  // Panneau étroit : le nombre seul plutôt qu'un texte collé au titre.
  let finTitre = 19 + ui.largeurTexte(titre) + (a.groupe && !arrive ? 15 : 0)
  if (!arrive && finTitre + 6 > l - 24 - ui.largeurTexte(droite)) droite = '' + nAnim.valeur
  let cDroite = ui.melanger(ui.C.CRAIE, ui.C.OR_VIF, nAnim.eclat * 0.7)
  ui.ecrire(g, droite, x + l - 24 - ui.largeurTexte(droite), y + 8, ui.alpha(cDroite, vis), true)

  ui.fleche(g, x + l - 13, y + 12, versEux, 4.5, ui.alpha(arrive ? ui.C.AMBRE_CLAIR : ui.C.ROUGE_CLAIR, vis))

  // Barre principale (préavis ou progression de la vague)
  let part = arrive ? a.attente / Math.max(1, a.preavis) : a.reste / Math.max(a.taille, a.reste)
  ui.barre(g, 'assaut_vague', x + 8, y + 24, l - 16, 7, part, {
    alpha: vis,
    clair: arrive ? ui.C.AMBRE_CLAIR : ui.C.ROUGE_CLAIR,
    sombre: arrive ? ui.C.AMBRE_SOMBRE : ui.C.ROUGE_SOMBRE,
    fond: ui.C.HUD_CREUX
  })

  // Barre du chef de bande
  if (a.chef) {
    ui.icone(g, 'couronne', x + 8, y + 38, ui.alpha(ui.C.OR_VIF, vis))
    ui.ecrire(g, chef, x + 19, y + 38, ui.alpha(ui.C.OR_VIF, vis), true)
    ui.barre(g, 'assaut_chef', x + 8, y + 50, l - 16, 5, a.chefPart, {
      alpha: vis,
      clair: ui.C.OR_VIF,
      sombre: ui.C.AMBRE,
      fond: ui.C.HUD_CREUX
    })
  }
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  if (attaqueErreur || !Client.player || Client.options.hideGui) return
  if (!attaque && attaqueVis <= 0.02) return
  try {
    dessinerAttaque(event.getGuiGraphics())
  } catch (err) { attaqueErreur = true; console.error('[creux] panneau d\'attaque : ' + err) }
})
