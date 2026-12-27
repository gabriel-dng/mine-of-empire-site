// « Votre équipement » : le wiki sait montrer la forge. Le serveur la cherche et pose le repère (creux_276, côté serveur).
const $ConseilWiki = Platform.isLoaded('creux_wiki') ? Java.loadClass('fr.creux.wiki.Wiki') : null
// Quitter vraiment : fermer l'écran rouvrirait celui d'avant.
const $ConseilPile = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Navigation') : null
if ($ConseilWiki) $ConseilWiki.action('forge', () => {
  if ($ConseilPile) $ConseilPile.quitter()
  else Client.setScreen(null)
  if (Client.player) Client.player.sendData('creux_conseil_forge', {})
})
