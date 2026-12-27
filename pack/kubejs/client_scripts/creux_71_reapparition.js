// D-071 : les trois retours sur l'écran de mort, harmonisés dans la grammaire CREUX_UI.
// Le serveur dit ce qui est possible et décide seul de l'endroit. Tant qu'il n'a rien dit,
// l'écran garde le bouton d'origine sans rien ajouter.
const $EcranMort = Java.loadClass('net.minecraft.client.gui.screens.DeathScreen')
const $Bouton = Java.loadClass('net.minecraft.client.gui.components.Button')

// Tout tient dans 240 unités, la plus petite hauteur du jeu : bouton du jeu 132 à 156, puis ceux-ci (22 de haut), « Menu principal » 212 à 232 (death_screen.txt).
const RETOURS = [
  { choix: 'lit', nom: 'À mon lit', icone: 'etoile', objet: 'minecraft:red_bed', y: 160 },
  { choix: 'feu', nom: 'Au feu de camp', icone: 'flamme', objet: 'minecraft:campfire', y: 185 }
]
let etatRetours = null
let boutonJeu = null, boutonTitre = null
let boutonsRetour = []
let ecranRetour = null
let attenteRetour = 0
let ouvertDepuis = 0
let ouvertTempsMs = 0
let ticksDepuisMiseEnPlace = 0

function majBoutonsRetour() {
  if (etatRetours && boutonJeu && ticksDepuisMiseEnPlace >= 2) boutonJeu.setMessage(Text.of(etatRetours.ville ? 'À la ville' : 'Au campement'))
  boutonsRetour.forEach(b => {
    b.bouton.visible = !!etatRetours
    let raison = etatRetours ? etatRetours[b.choix] : null
    b.bouton.setMessage(Text.of(typeof CREUX_UI != 'undefined' && !mortPlein ? '' : raison ? b.nom + ' · ' + raison : b.nom)) // CREUX_UI écrit le texte ; deux fois, il bave
    b.bouton.active = raison === '' && ouvertDepuis >= 20 && attenteRetour == 0
  })
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), event => {
  let ecran = event.getScreen()
  if (!(ecran instanceof $EcranMort)) return
  if (ecran != ecranRetour) {
    ecranRetour = ecran
    ouvertDepuis = 0
    attenteRetour = 0
    ouvertTempsMs = Date.now()
    if (typeof CREUX_UI != 'undefined') CREUX_UI.panneauOuvrir('mort_retours')
  }
  mortPlein = false; mortPositions = null; mortCause = null
  let liste = event.getListenersList(), texte = String(Text.translate('deathScreen.respawn').getString()), sortie = String(Text.translate('deathScreen.titleScreen').getString())
  boutonJeu = boutonTitre = null
  ticksDepuisMiseEnPlace = 0
  for (let i = 0; i < liste.size(); i++) if (liste.get(i) instanceof $Bouton && String(liste.get(i).getMessage().getString()) == texte) boutonJeu = liste.get(i)
    else if (liste.get(i) instanceof $Bouton && String(liste.get(i).getMessage().getString()) == sortie) boutonTitre = liste.get(i)
  boutonsRetour = RETOURS.map(r => {
    let bouton = $Bouton.builder(Text.of(r.nom), () => {
      if (typeof CREUX_UI != 'undefined') CREUX_UI.boutonClic('mort_' + r.choix, 'valider')
      attenteRetour = 20
      Client.player.sendData('creux_retour', { choix: r.choix })
      majBoutonsRetour()
    }).bounds((ecran.width / 2 - 100) | 0, r.y | 0, 200, 22).build()
    event.addListener(bouton)
    return { choix: r.choix, nom: r.nom, icone: r.icone, objet: r.objet, y: r.y, bouton: bouton }
  })
  majBoutonsRetour()
})

// Le monde reste à l'écran. Les mêmes quatre boutons reçoivent souris, clavier et narration.
let mortPlein = false, mortCause = null, mortPositions = null
// FancyMenu impose sa propre place aux deux boutons du jeu (death_screen.txt) : la sienne doit suivre, sinon setRectangle ne se voit pas.
function mortPlacer(b, l, h, x, y) {
  b.setRectangle(l, h, x, y)
  if (typeof b.setCustomXFancyMenu != 'function' || b.getCustomXFancyMenu() == null) return
  b.setCustomXFancyMenu(x); b.setCustomYFancyMenu(y); b.setCustomWidthFancyMenu(l); b.setCustomHeightFancyMenu(h)
}
function mortVue(a, p, k, A, P, mx, my) {
  let court = p.h < 320, x = Math.min(48, Math.floor(p.l * .075)), w = 220
  let y = court ? (p.h - 240) / 2 : (p.h - 360) / 2
  let place = Math.min(300, p.l - x - 12), corps = court ? 20 : 25
  p.assombrir(x + place)
  p.ecrire(3, corps, 'Relevez-vous.', x, y + (court ? 26 : 77), A.CRAIE)
  let lignes = p.lignes(0, 10.7, mortCause, place, 2)
  for (let i = 0; i < lignes.size(); i++) p.ecrire(0, 10.7, String(lignes.get(i)), x, y + (court ? 43 : 99) + 12 * i, A.CRAIE)
  p.ecrire(1, 10, 'Cherchez vos affaires dans votre tombe.', x, y + (court ? 70 : 116 + (lignes.size() > 1 ? 12 : 0)), A.OR)
  let haut = court ? 22 : 24, debut = y + (court ? 81 : 139), pas = court ? 26 : 29
  let poser = (b, i, nom, objet, raison) => {
    let by = debut + i * pas + (i == 3 ? (court ? 5 : 13) : 0)
    // Arrondir les bornes seulement, puis peindre aux coordonnées réelles du widget.
    let gx = Math.round(x / k), gy = Math.round(by / k)
    mortPlacer(b, Math.round((x + w) / k) - gx, Math.round((by + haut) / k) - gy, gx, gy)
    let X = b.getX() * k, Y = b.getY() * k, l = b.getWidth() * k, h = b.getHeight() * k
    let vise = b.active && (b.isMouseOver(mx, my) || b.isFocused()), or = i == 0
    let fond = !b.active ? A.CREUX : or ? (vise ? A.LAITON_VISE : A.LAITON) : vise ? A.BOIS_VISE : A.BOIS
    p.pave(X, Y, l, h, 4, fond)
    p.contour(X, Y, l, h, 4, .8, vise || or ? A.OR : b.active ? 0xff9f7e55 | 0 : A.BORD)
    if (b.isFocused()) p.contour(X - 1.5, Y - 1.5, l + 3, h + 3, 5, 1, A.OR)
    let encre = !b.active ? A.ETEINT : or ? A.ENCRE : A.CRAIE
    if (objet) {
      p.objet(A.objet(objet), X + 9, Y + h / 2 - 8, 16)
      if (!b.active) p.aplat(X + 8, Y + h / 2 - 9, 18, 18, 0x871c130e | 0)
      p.ecrire(1, 10, nom, X + 32, Y + h / 2 + 3.3, encre)
      if (raison) p.droite(0, 9.3, raison, X + l - 10, Y + h / 2 + 3.1, b.active ? A.OR : A.DOUX)
    } else p.centrer(1, or ? 11 : 10, nom, X + l / 2, Y + h / 2, encre)
    if (or && ouvertDepuis < 20) p.aplat(X + 6, Y + h - 4, (l - 12) * ouvertDepuis / 20, 1.4, A.LAITON)
  }
  poser(boutonJeu, 0, etatRetours.ville ? 'À la ville' : 'Au campement')
  boutonsRetour.forEach((b, i) => poser(b.bouton, i + 1, b.nom, b.objet,
    etatRetours[b.choix] || (b.choix == 'feu' && etatRetours.provision ? 'Retour déjà payé' : '')))
  poser(boutonTitre, 3, String(boutonTitre.getMessage().getString()))
  if (conseilMort) {
    let conseil = p.lignes(1, 9.7, conseilMort, place, 2)
    for (let i = 0; i < conseil.size(); i++) p.ecrire(1, 9.7, String(conseil.get(i)), x, y + (court ? 213 : 302) + i * 12, A.CRAIE)
  }
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre'), event => {
  let e = event.getScreen()
  if (!(e instanceof $EcranMort)) return
  mortPlein = false
  if (e == ecranRetour && boutonJeu && boutonTitre && etatRetours && typeof $AtAppli != 'undefined' && $AtAppli && $AtAppli.ILLUSTRE) {
    if (mortCause === null) {
      let cause = $AtPeintre.causeMort(e)
      mortCause = cause == null ? false : String(cause)
    }
    if (mortCause === false) return
    if (!mortPositions) mortPositions = [boutonJeu, boutonTitre].concat(boutonsRetour.map(b => b.bouton)).map(b => [b, b.getWidth(), b.getHeight(), b.getX(), b.getY()])
    mortPlein = atelierSur(event.getGuiGraphics(), 'mort_26', (p, k, A, P) => mortVue(e, p, k, A, P, event.getMouseX(), event.getMouseY()))
    if (mortPlein) { event.setCanceled(true); return }
  }
  if (mortPositions) { mortPositions.forEach(r => mortPlacer(r[0], r[1], r[2], r[3], r[4])); mortPositions = null }
})

// « L'atelier » : les vrais boutons restent dessous et font tout (clic, Tab, Entrée) ; ceci ne fait que les couvrir, à leur place exacte, sans attente ni fondu.
// Faux si creux_ecrans manque ou échoue : l'habillage CREUX_UI ci-dessous prend la suite dans la même image.
function mortAtelier(ecran, g, mx, my) {
  return typeof atelierSur == 'function' && atelierSur(g, 'mort', (p, k, A, P) => {
    let mx0 = (ecran.width / 2 - 170) * k, vus = boutonsRetour.filter(b => b.bouton.visible)
    let bas = boutonTitre ? boutonTitre.getY() + boutonTitre.getHeight() : 208
    p.aplat(mx0, 119 * k, 340 * k, (bas + 7 - 119) * k, A.FOND) // la suite du bandeau de FancyMenu (44 à 120, death_screen.txt), même couleur
    p.aplat(mx0, (bas + 6) * k, 340 * k, k, A.LAITON)
    let couvrir = (b, nom, raison, objet, or) => {
      let x = b.getX() * k, y = b.getY() * k, l = b.getWidth() * k, h = b.getHeight() * k, actif = b.active, vise = actif && (b.isMouseOver(mx, my) || b.isFocused())
      p.aplat(x, y, l, h, A.FOND)
      p.pave(x, y, l, h, 4 * k, or ? (vise ? A.LAITON_VISE : A.LAITON) : !actif ? A.CREUX : vise ? P.meler(A.BOIS, A.LAITON, 0.25) : A.BOIS)
      if (!or) p.contour(x, y, l, h, 4 * k, 0.8 * k, vise ? A.LAITON : A.BORD)
      if (b.isFocused()) p.contour(x - 2 * k, y - 2 * k, l + 4 * k, h + 4 * k, 5 * k, 1.2 * k, A.OR)
      let c = (or ? 11 : 9.7) * k, encre = or ? 0xff24170f | 0 : actif ? A.CRAIE : A.ETEINT
      if (!objet) { p.centrer(1, c, nom, x + l / 2, y + h / 2, encre); return }
      p.objet(A.objet(objet), x + 8 * k, y + h / 2 - 8 * k, 16 * k)
      p.ecrire(1, c, nom, x + 30 * k, y + h / 2 + c * 0.33, encre)
      if (raison) p.droite(0, 9 * k, raison, x + l - 9 * k, y + h / 2 + 3 * k, A.DOUX)
    }
    if (boutonJeu) couvrir(boutonJeu, String(boutonJeu.getMessage().getString()), '', '', true)
    vus.forEach(b => couvrir(b.bouton, b.nom, etatRetours[b.choix], b.objet, false))
    if (boutonTitre) couvrir(boutonTitre, String(boutonTitre.getMessage().getString()), '', '', false)
    let arme = Math.min(1, ouvertDepuis / 20) // une seconde : on ne se relève pas d'un clic parti trop tôt
    if (arme < 1 && boutonJeu) p.aplat((boutonJeu.getX() + 6) * k, (boutonJeu.getY() + boutonJeu.getHeight() - 4) * k, (boutonJeu.getWidth() - 12) * arme * k, 1.4 * k, A.BRUN_FONCE)
  })
}

// Habillage animé des boutons ajoutés + discrète barre d'armement d'1 s (évite l'impression de bouton cassé).
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Post'), event => {
  let ecran = event.getScreen()
  if (!(ecran instanceof $EcranMort)) return
  if (mortPlein) return
  if (mortAtelier(ecran, event.getGuiGraphics(), event.getMouseX(), event.getMouseY())) return
  if (!etatRetours || typeof CREUX_UI == 'undefined') return
  CREUX_UI.garde('mort_rendu', () => {
    let ui = CREUX_UI, g = event.getGuiGraphics(), mx = event.getMouseX(), my = event.getMouseY()
    let st = ui.panneauEtat('mort_retours')
    let bx = Math.floor(ecran.width / 2) - 100

    // Barre d'armement fine sous le bouton principal pendant la 1ère seconde de sécurité.
    let partArme = ui.borner((Date.now() - ouvertTempsMs) / 1000, 0, 1)
    if (partArme < 1) {
      ui.barre(g, 'mort_arme', bx, 157, 200, 2, partArme, {
        alpha: st.alpha * 0.85,
        clair: ui.C.LAITON_CLAIR,
        sombre: ui.C.LAITON_SOMBRE,
        fond: ui.C.BOIS_TRES_SOMBRE
      })
    }

    boutonsRetour.forEach(b => {
      if (!b.bouton.visible) return
      let raison = etatRetours ? etatRetours[b.choix] : ''
      let actif = b.bouton.active
      let surv = actif && (b.bouton.isMouseOver(mx, my) || b.bouton.isFocused())
      let lib = raison ? (b.nom + ' · ' + raison) : b.nom
      ui.bouton(g, 'mort_' + b.choix, bx, b.y, 200, 22, lib, {
        actif: actif,
        survol: surv,
        alpha: st.alpha,
        style: 'sombre',
        icone: actif ? b.icone : null
      })
    })
  })
})

// Face à un boss : ce qui l'a tué et comment l'éviter, au-dessus du panneau (server_scripts/creux_225_boss_lisibles.js). Le tchat est caché par cet écran.
let conseilMort = '', conseilMortA = 0
NetworkEvents.dataReceived('creux_mort_conseil', event => { conseilMort = String(event.data.getString('t')); conseilMortA = Date.now() })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Post'), event => {
  let ecran = event.getScreen()
  if (mortPlein || !conseilMort || !(ecran instanceof $EcranMort)) return
  if (typeof atelierSur == 'function' && atelierSur(event.getGuiGraphics(), 'conseil', (p, k, A) => {
    let q = p.lignes(1, 9.7 * k, conseilMort, 324 * k, 2), n = q.size(), h = (n * 12 + 9) * k, x = (ecran.width / 2 - 170) * k, y = 40 * k - h
    p.pave(x, y, 340 * k, h, 4 * k, A.CREUX); p.aplat(x + 8 * k, y + h - 1.4 * k, 324 * k, 1.4 * k, A.LAITON)
    for (let i = 0; i < n; i++) p.centrer(1, 9.7 * k, String(q.get(i)), x + 170 * k, y + (10 + i * 12) * k, A.OR)
  })) return
  if (typeof CREUX_UI == 'undefined') return
  CREUX_UI.garde('mort_conseil', () => {
    let ui = CREUX_UI, g = event.getGuiGraphics(), l = Client.font['width(java.lang.String)'](conseilMort), x = Math.floor((ecran.width - l) / 2)
    let a = ui.borner((Date.now() - conseilMortA) / 300, 0, 1)
    g['fill(int,int,int,int,int)'](x - 8, 20, x + l + 8, 36, ui.alpha(ui.C.BOIS_TRES_SOMBRE, a * 0.85))
    g['fill(int,int,int,int,int)'](x - 8, 35, x + l + 8, 36, ui.alpha(ui.C.LAITON_CLAIR, a))
    g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'](Client.font, conseilMort, x, 24, ui.alpha(ui.C.OR_VIF, a), true)
  })
})
ClientEvents.tick(event => {
  if (!(Client.screen instanceof $EcranMort)) {
    if (!Client.player || !Client.player.isDeadOrDying()) { if (Date.now() - conseilMortA > 2000) conseilMort = ''; etatRetours = null; boutonsRetour = []; boutonJeu = boutonTitre = null; ecranRetour = null }
    return
  }
  ouvertDepuis++
  ticksDepuisMiseEnPlace++
  if (attenteRetour > 0) attenteRetour--
  majBoutonsRetour()
})

NetworkEvents.dataReceived('creux_retours', event => {
  etatRetours = { provision: event.data.getBoolean('provision'), lit: String(event.data.getString('lit')), feu: String(event.data.getString('feu')), ville: String(event.data.getString('ville')) }
  majBoutonsRetour()
})
NetworkEvents.dataReceived('creux_retour_pret', () => { if (Client.player && Client.player.isDeadOrDying()) Client.player.respawn() })
// Double clic sur un retour : le second clic tomberait dans le jeu et frapperait ce qui est devant. Il est perdu.
let mortFinie = 0
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Closing'), event => { if (event.getScreen() instanceof $EcranMort) mortFinie = Date.now() })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$InteractionKeyMappingTriggered'), event => {
  if (Date.now() - mortFinie > 600) return
  event.setSwingHand(false)
  event.setCanceled(true)
})
