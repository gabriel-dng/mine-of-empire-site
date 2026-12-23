// D-071 : les trois retours sur l'écran de mort.
// Le serveur dit ce qui est possible et décide seul de l'endroit. Tant qu'il n'a rien dit (serveur sans
// creux_71), l'écran reste celui du jeu : bouton du jeu au libellé d'origine, aucun bouton en plus.
const $EcranMort = Java.loadClass('net.minecraft.client.gui.screens.DeathScreen')
const $Bouton = Java.loadClass('net.minecraft.client.gui.components.Button')

const RETOURS = [{ choix: 'lit', nom: 'À mon lit', y: 164 }, { choix: 'feu', nom: 'Au feu de camp', y: 188 }]
let etatRetours = null  // { lit: '' ou raison, feu: '' ou raison, ville: 'oui' ou '' }
let boutonJeu = null    // le bouton de retour du jeu
let boutonsRetour = []  // ceux de l'écran ouvert
let ecranRetour = null
let attenteRetour = 0   // un clic par seconde au plus
let ouvertDepuis = 0
let ticksDepuisMiseEnPlace = 0 // repart à chaque mise en place (ouverture, taille de fenêtre)

function majBoutonsRetour() {
  // Le bouton du jeu prend le nom du village. FancyMenu garde seul sa place et sa taille (death_screen.txt) :
  // il le reconnaît à son libellé d'origine, qu'on ne change donc qu'une fois l'écran mis en place.
  if (etatRetours && boutonJeu && ticksDepuisMiseEnPlace >= 2) boutonJeu.setMessage(Text.of(etatRetours.ville ? 'À la ville' : 'Au campement'))
  boutonsRetour.forEach(b => {
    b.bouton.visible = !!etatRetours
    let raison = etatRetours ? etatRetours[b.choix] : null
    b.bouton.setMessage(Text.of(raison ? b.nom + ' : ' + raison : b.nom))
    // Comme le bouton du jeu : une seconde avant de répondre, pour éviter le clic parti tout seul.
    b.bouton.active = raison === '' && ouvertDepuis >= 20 && attenteRetour == 0
  })
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), event => {
  let ecran = event.getScreen()
  if (!(ecran instanceof $EcranMort)) return
  if (ecran != ecranRetour) { ecranRetour = ecran; ouvertDepuis = 0; attenteRetour = 0 }
  let liste = event.getListenersList(), texte = String(Text.translate('deathScreen.respawn').getString())
  boutonJeu = null
  ticksDepuisMiseEnPlace = 0
  for (let i = 0; i < liste.size(); i++) if (liste.get(i) instanceof $Bouton && String(liste.get(i).getMessage().getString()) == texte) boutonJeu = liste.get(i)
  boutonsRetour = RETOURS.map(r => {
    let bouton = $Bouton.builder(Text.of(r.nom), () => {
      attenteRetour = 20
      Client.player.sendData('creux_retour', { choix: r.choix })
      majBoutonsRetour()
    }).bounds(ecran.width / 2 - 100, r.y, 200, 20).build()
    event.addListener(bouton)
    return { choix: r.choix, nom: r.nom, bouton: bouton }
  })
  majBoutonsRetour()
})

ClientEvents.tick(event => {
  if (!(Client.screen instanceof $EcranMort)) {
    // L'écran de confirmation de « Menu principal » revient sur la mort : on ne vide qu'une fois le joueur vivant.
    // Joueur vivant, ou parti du serveur : le prochain serveur n'aura peut-être pas ces retours.
    if (!Client.player || !Client.player.isDeadOrDying()) { etatRetours = null; boutonsRetour = []; boutonJeu = null; ecranRetour = null }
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
// Le serveur a retenu le choix : on réapparaît par la voie normale du jeu.
NetworkEvents.dataReceived('creux_retour_pret', () => { if (Client.player && Client.player.isDeadOrDying()) Client.player.respawn() })
