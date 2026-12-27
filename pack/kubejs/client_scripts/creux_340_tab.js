// La demande vient uniquement du rendu de la liste des joueurs. Pas de touche ni de boucle de plus.
const $TabCreux = Platform.isLoaded('creux_ecrans') ? Java.tryLoadClass('fr.creux.ecrans.Tab') : null
if ($TabCreux && Java.loadClass('fr.creux.ecrans.Appli').ILLUSTRE) {
  $TabCreux.brancher(() => { if (Client.player) Client.player.sendData('creux_tab_demande', {}) })
  ClientEvents.loggedOut(() => $TabCreux.oublier())
  NetworkEvents.dataReceived('creux_tab', e => {
    let liste = JSON.parse(String(e.data.getString('liste')))
    $TabCreux.debut()
    liste.forEach(q => $TabCreux.fiche(q.u, q.cle, q.voie, q.niveau, q.region))
  })
}
