// Effets des classes : passe les messages du serveur au mod creux_effets. Sans le mod, ce fichier ne fait rien.
// Tout est à la racine : dans un bloc, Rhino refuse un const et perd une fonction.
const $EfxMod = Platform.isLoaded('creux_effets') ? Java.loadClass('fr.creux.effets.Effets') : null
const $EfxAppli = $EfxMod && Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
// Rhino lève une erreur, même sous typeof, si le JAR n'a pas la méthode : le savoir une fois pour toutes.
function efxPossede(classe, nom) { try { return typeof classe[nom] == 'function' } catch (err) { return false } }
const EFX_REMPART = !!$EfxMod && efxPossede($EfxMod, 'rempartActif'), EFX_MONDE = !!$EfxMod && efxPossede($EfxMod, 'nouveauMonde')
const EFX_CHOIX = ['complets', 'reduits', 'aucun']
// Même mesure que creux_00_interface. Aucun lien du JAR vers JourneyMap ou le HUD.
let efxProchaineMesure = 0
function efxReserves() {
  let t = Date.now()
  if (t < efxProchaineMesure || !$EfxMod.rempartActif()) return
  efxProchaineMesure = t + 250
  let x = -1, y = 0, l = 0, h = 0, px = 0, py = 0, hp = 0
  try {
    if (Platform.isLoaded('creux_hud')) {
      let blocs = Java.loadClass('fr.creux.hud.Hud')
      px = Number(blocs.panneauX(Math.min(220, Client.window.getGuiScaledWidth() * .42)))
      py = Number(blocs.panneauY())
      // Hauteur réellement affichée : quêtes suivies, sinon attaque ou projet, sinon rien.
      if (typeof sqVis != 'undefined' && sqVis > .03 && sqVue.length)
        hp = sqHauteur(sqVue) * Client.window.getGuiScaledWidth() / (sqPage || 640) + 27
      if (typeof attaqueVis != 'undefined' && attaqueVis > .03) hp = Math.max(hp, 62)
      if (typeof projetVis != 'undefined' && projetVis > .03) hp = Math.max(hp, 27)
    }
  } catch (err) { hp = 0 } // Le panneau illisible n'empêche pas de lire la carte.
  try {
    if (Platform.isLoaded('journeymap')) {
      let ui = Java.loadClass('journeymap.client.ui.UIManager').INSTANCE
      let d = ui.isMiniMapEnabled() && ui.getMiniMap().getDisplayVars()
      if (d) {
        let w = Math.max(1, Client.window.getScreenWidth()), b = Math.max(1, Client.window.getScreenHeight())
        let texte = Java.loadClass('journeymap.client.JourneymapClient').getInstance().getActiveMiniMapProperties().infoSlotFontScale.get()
        x = Number(d.textureX) / w
        y = Number(d.textureY) / b
        l = Number(d.minimapWidth) / w
        h = (Number(d.minimapHeight) + 10 + 24 * Number(texte)) / b
      }
    }
  } catch (err) { x = -1 } // Repli sur la marge de la fiche.
  $EfxMod.reserves(x,y,l,h,px,py,hp)
}
let efxErreur = false, efxAnnonce = false
// En panne ici : le serveur le sait, et tout le monde retrouve les effets simples jusqu'à la prochaine connexion.
function efxDire() {
  if (!$EfxMod) return
  efxAnnonce = !Client.player || ($EfxMod.VERSION >= 2 && !$EfxMod.disponible())
  if (!efxAnnonce) Client.player.sendData('creux_effets_pret', { v: efxErreur ? 0 : $EfxMod.VERSION })
}
NetworkEvents.dataReceived('creux_effets', event => {
  if (!$EfxMod || efxErreur || $EfxMod.VERSION < 2) return
  // Entre deux mondes : redemander les états en cours quand le joueur sera là.
  if (!$EfxMod.disponible()) { efxAnnonce = true; return }
  let bon = false
  try { bon = $EfxMod.recevoir(event.data) } catch (err) { console.error('[creux] effets des classes : ' + err) }
  if (!bon) { efxErreur = true; efxDire() }
})
NetworkEvents.dataReceived('creux_effets_qui', () => efxDire())
ClientEvents.loggedIn(() => {
  efxErreur = false
  if (EFX_MONDE) $EfxMod.nouveauMonde() // Ce monde est annoncé ici : pas de deuxième annonce au tic suivant.
  efxDire()
})
ClientEvents.tick(() => {
  if (!$EfxMod) return
  if (!efxErreur && $EfxMod.VERSION >= 2 && $EfxMod.enPanne()) { efxErreur = true; efxAnnonce = true }
  // Réapparition ou changement de dimension : le jeu a oublié les états en cours, les redemander.
  if (EFX_MONDE && $EfxMod.nouveauMonde()) efxAnnonce = true
  if (efxAnnonce) efxDire()
  if (!efxErreur && EFX_REMPART) efxReserves()
})
if ($EfxAppli && typeof CREUX_UI != 'undefined') try {
  $EfxAppli.choix('effets', 'Effets des classes', ['Complets', 'Réduits', 'Aucun'], () => Math.max(0, EFX_CHOIX.indexOf(String(CREUX_UI.reglage('effets', 'complets')))), i => CREUX_UI.definirReglage('effets', EFX_CHOIX[i]))
  $EfxAppli.interrupteur('effets_secousse', 'Secousse de l’écran', () => CREUX_UI.reglage('effets_secousse', 'oui') == 'oui', oui => CREUX_UI.definirReglage('effets_secousse', oui ? 'oui' : 'non'))
} catch (err) { console.error('[creux] réglages des effets : ' + err) }
