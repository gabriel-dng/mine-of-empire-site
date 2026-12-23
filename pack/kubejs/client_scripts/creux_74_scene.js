// D-072 : Dorade montre le premier chantier. Le serveur envoie « creux_scene » (server_scripts/creux_30_personnages.js) ;
// le mod client creux_ponder joue la scène. Sans ce mod, rien ne s'ouvre et rien ne casse : il reste la phrase de Dorade.
let sceneAttendue = 0 // tours pendant lesquels on attend encore que l'écran soit libre
let sceneErreurDite = false

function ouvrirSceneChantier() {
  if (!Platform.isLoaded('creux_ponder')) return
  try {
    Java.loadClass('fr.creux.ponder.Client').ouvrirChantier()
  } catch (err) {
    // La classe refusée à KubeJS : la commande locale du mod fait la même chose.
    if (!sceneErreurDite) { sceneErreurDite = true; console.warn('[creux] scène du chantier par la commande locale : ' + err) }
    try { Client.player.connection.sendCommand('dorade-chantier') } catch (err2) { console.warn('[creux] scène du chantier : ' + err2) }
  }
}

NetworkEvents.dataReceived('creux_scene', event => {
  if (String(event.data.getString('scene')) != 'chantier' || !Client.player) return
  // À la demande : tout de suite. Ouverte seule : jamais par-dessus une fenêtre, on attend qu'elle se ferme (une minute au plus).
  if (!event.data.getBoolean('seule') || !Client.screen) { sceneAttendue = 0; ouvrirSceneChantier() } else sceneAttendue = 1200
})

ClientEvents.tick(() => {
  if (sceneAttendue <= 0) return
  sceneAttendue--
  if (!Client.player || !Client.player.isAlive()) { sceneAttendue = 0; return }
  if (!Client.screen) { sceneAttendue = 0; ouvrirSceneChantier() }
})
