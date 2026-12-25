// D-190. Deux interrupteurs dans la page Affichage (creux_ecrans, feat/menus-refonte). Sans cette page, tout reste allumé.
function recolteAffichage() {
  const recolteVoulu = { arbres: true, filons: true }
  const $RecolteAppli = Java.loadClass('fr.creux.ecrans.Appli')
  NetworkEvents.dataReceived('creux_recolte', event => {
    recolteVoulu.arbres = event.data.getBoolean('arbres')
    recolteVoulu.filons = event.data.getBoolean('filons')
  })
  // Ne pas montrer ici le choix fait sur un autre serveur ; le nôtre renvoie le vrai à chaque connexion.
  ClientEvents.loggedOut(() => { recolteVoulu.arbres = recolteVoulu.filons = true })
  ;[['arbres', 'Abattre l’arbre entier'], ['filons', 'Miner le filon entier']].forEach(r => {
    $RecolteAppli.interrupteur('recolte_' + r[0], r[1], () => recolteVoulu[r[0]], oui => {
      recolteVoulu[r[0]] = !!oui
      Client.player.sendData('creux_recolte', { quoi: r[0], oui: !!oui })
    })
  })
}
if (Platform.isLoaded('creux_ecrans')) recolteAffichage()
