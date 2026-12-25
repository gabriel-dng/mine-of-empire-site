// D-071 : les trois retours sur l'écran de mort, harmonisés dans la grammaire CREUX_UI.
// Le serveur dit ce qui est possible et décide seul de l'endroit. Tant qu'il n'a rien dit,
// l'écran garde le bouton d'origine sans rien ajouter.
const $EcranMort = Java.loadClass('net.minecraft.client.gui.screens.DeathScreen')
const $Bouton = Java.loadClass('net.minecraft.client.gui.components.Button')

const RETOURS = [
  { choix: 'lit', nom: 'À mon lit', icone: 'etoile', y: 162 },
  { choix: 'feu', nom: 'Au feu de camp', icone: 'flamme', y: 188 }
]
let etatRetours = null
let boutonJeu = null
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
    b.bouton.setMessage(Text.of(typeof CREUX_UI != 'undefined' ? '' : raison ? b.nom + ' · ' + raison : b.nom)) // CREUX_UI écrit le texte ; deux fois, il bave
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
  let liste = event.getListenersList(), texte = String(Text.translate('deathScreen.respawn').getString())
  boutonJeu = null
  ticksDepuisMiseEnPlace = 0
  for (let i = 0; i < liste.size(); i++) if (liste.get(i) instanceof $Bouton && String(liste.get(i).getMessage().getString()) == texte) boutonJeu = liste.get(i)
  boutonsRetour = RETOURS.map(r => {
    let bouton = $Bouton.builder(Text.of(r.nom), () => {
      if (typeof CREUX_UI != 'undefined') CREUX_UI.boutonClic('mort_' + r.choix, 'valider')
      attenteRetour = 20
      Client.player.sendData('creux_retour', { choix: r.choix })
      majBoutonsRetour()
    }).bounds((ecran.width / 2 - 100) | 0, r.y | 0, 200, 22).build()
    event.addListener(bouton)
    return { choix: r.choix, nom: r.nom, icone: r.icone, y: r.y, bouton: bouton }
  })
  majBoutonsRetour()
})

// Habillage animé des boutons ajoutés + discrète barre d'armement d'1 s (évite l'impression de bouton cassé).
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Post'), event => {
  let ecran = event.getScreen()
  if (!(ecran instanceof $EcranMort) || !etatRetours || typeof CREUX_UI == 'undefined') return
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
  if (!conseilMort || !(ecran instanceof $EcranMort) || typeof CREUX_UI == 'undefined') return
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
    if (!Client.player || !Client.player.isDeadOrDying()) { if (Date.now() - conseilMortA > 2000) conseilMort = ''; etatRetours = null; boutonsRetour = []; boutonJeu = null; ecranRetour = null }
    return
  }
  ouvertDepuis++
  ticksDepuisMiseEnPlace++
  if (attenteRetour > 0) attenteRetour--
  majBoutonsRetour()
})

NetworkEvents.dataReceived('creux_retours', event => {
  etatRetours = { lit: String(event.data.getString('lit')), feu: String(event.data.getString('feu')), ville: String(event.data.getString('ville')) }
  majBoutonsRetour()
})
NetworkEvents.dataReceived('creux_retour_pret', () => { if (Client.player && Client.player.isDeadOrDying()) Client.player.respawn() })
