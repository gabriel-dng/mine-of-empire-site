// Wiki en jeu : relie le mod creux_wiki au serveur et aux autres menus. Sans le mod, ce script ne fait rien.
// Attention : un nom déclaré ici est commun à tous les scripts du client.
const $WkWiki = Platform.isLoaded('creux_wiki') ? Java.loadClass('fr.creux.wiki.Wiki') : null // à la racine : KubeJS perd un const déclaré dans un bloc
if ($WkWiki) {
  NetworkEvents.dataReceived('creux_wiki', event => {
    $WkWiki.recevoir(String(event.data.getString('choses')))
    try { $WkWiki.recrutement(event.data.getBoolean('recrutement')) } catch (err) {} // avant la 0.5.15
    try { $WkWiki.chevaux(String(event.data.getString('chevaux'))) } catch (err) {} // premier lecteur, avant la page Chevaux
    try { $WkWiki.classes(String(event.data.getString('classes'))) } catch (err) {} // creux_wiki d'avant 0.2.0 : pas de page Classes
    try { $WkWiki.equipement(String(event.data.getString('equipement'))) } catch (err) {} // creux_wiki d'avant 0.1.2 : équipement ordinaire seul
  })
  $WkWiki.demande(() => { if (Client.player) Client.player.sendData('creux_wiki_demande', {}) })
  // Une action dont le menu manque n'est pas donnée : le wiki ne montre alors pas de bouton.
  ClientEvents.loggedIn(() => {
    if (Platform.isLoaded('ftbquests') && typeof psQuetes == 'function') $WkWiki.action('quetes', () => psQuetes())
    if (typeof psProjets == 'function') $WkWiki.action('ville', () => psProjets())
    if (typeof CREUX_UI != 'undefined' && CREUX_UI.entrees && CREUX_UI.entrees.carte) $WkWiki.action('carte', () => CREUX_UI.entrees.carte())
  })
}
