// D-334. La Taverne envoie `creux_chantiers {cles: '["halle"]', ecran: true}` à la connexion et à chaque
// changement. `ecran` dit que l'écran des projets de Gaspard est ouvert. Absent ou fermé, liste illisible
// ou départ du serveur : aucun renvoi, donc aucun nom de projet.
const $BatonProjets = Platform.isLoaded('creux_colonie') ? Java.tryLoadClass('fr.creux.colonie.client.ProjetsTaverne') : null
if ($BatonProjets) {
  NetworkEvents.dataReceived('creux_chantiers', e => {
    let cles = []
    try {
      if (e.data.getBoolean('ecran')) {
        let lues = JSON.parse(String(e.data.getString('cles')))
        if (Array.isArray(lues)) cles = lues
      }
    } catch (err) {}
    $BatonProjets.reveler(cles.indexOf('halle') >= 0, cles.indexOf('tour') >= 0)
  })
  let oublier = () => $BatonProjets.reveler(false, false)
  ClientEvents.loggedOut(oublier)
  ClientEvents.loggedIn(oublier)
}
