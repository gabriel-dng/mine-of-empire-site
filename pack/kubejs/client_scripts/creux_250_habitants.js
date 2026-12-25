// Habitants connus (D-250) : ce que le serveur dit, pour la page Port-Sec et la fiche de l'habitant. Aucun dessin ici, aucun droit.
// hcVue() : 0 à 3 lignes { cle, id, nom, metier, phrase, objet, n, livre, sac, terre, service, effet, icone, fait, reste, max, minutes, enVille }.
// Vide : rien à montrer, la section n'existe pas. hcDonner(cle), hcPrendre(cle) : le serveur vérifie tout.
const $HcFiche = Platform.isLoaded('creux_colonie') ? Java.tryLoadClass('fr.creux.colonie.client.Demandes') : null
let hcLignesVues = []
function hcVue() { return hcLignesVues }
function hcEnvoyer(geste, cle) { if (Client.player && Client.player.connection) Client.player.connection.sendCommand('habitants ' + geste + ' ' + cle) }
function hcDonner(cle) { hcEnvoyer('donner', cle) }
function hcPrendre(cle) { hcEnvoyer('prendre', cle) }
function hcRecevoir(json) {
  try { hcLignesVues = JSON.parse(json) } catch (err) { hcLignesVues = []; json = '[]' }
  if ($HcFiche) $HcFiche.poser(json)
}
NetworkEvents.dataReceived('creux_habitants', event => hcRecevoir(String(event.data.getString('lignes'))))
ClientEvents.loggedOut(() => hcRecevoir('[]')) // un autre monde ne doit rien garder d'ici
// Donner en main propre : sans ceci, la fenêtre de MineColonies s'ouvrirait par-dessus. Le serveur a déjà reçu le clic, il décide.
ItemEvents.entityInteracted(event => {
  let e = event.target
  if (!hcLignesVues.length || String(e.type) != 'minecolonies:citizen') return
  let tenu = String(event.player.getMainHandItem().id)
  if (hcLignesVues.some(h => !h.fait && h.enVille && h.objet == tenu && Number(h.id) == e.getCivilianID())) event.cancel()
})
