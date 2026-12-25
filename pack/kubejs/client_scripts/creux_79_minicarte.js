// Mini-carte : les personnages n'y sont qu'un point. Leur nom reste sur la grande carte ; celui des joueurs, partout.
// JourneyMap affiche toujours le nom d'une créature nommée : aucun réglage ne l'ôte.
if (Platform.isLoaded('journeymap')) {
  Java.loadClass('journeymap.api.v2.common.event.ClientEventRegistry').ENTITY_RADAR_UPDATE_EVENT.subscribe('kubejs', e => {
    if (String(e.getType()) != 'MOB' || String(e.getActiveUiState().ui) != 'Minimap') return
    let nom = e.getWrappedEntity()
    if (nom.getCustomName()) nom['setCustomName(net.minecraft.network.chat.Component)'](null)
  })
}
// Sous la mini-carte, certains lieux ont leur vrai nom : JourneyMap n'y connaît que le paysage de la surface (« Pâturage » au fond de la mine).
const MC_LIEUX = [ // nom, puis boîte x y z, x y z
  ['La Carrière', 320, 80, -9395, 338, 104, -9319]
]
if (Platform.isLoaded('journeymap')) {
  try {
    let Source = Java.loadClass('journeymap.client.ui.theme.ThemeLabelSource'), Case = Java.loadClass('journeymap.client.ui.theme.ThemeLabelSource$InfoSlot')
    let cle = String(Source.Biome.getKey()), origine = Source.Biome
    Source.values.put(cle, new Case['(java.lang.String,long,long,java.util.function.Supplier)'](cle, 1000, 1, () => {
      let p = Client.player, l = p && String(p.level.dimension) == 'minecraft:overworld' ? MC_LIEUX.find(q => p.x >= q[1] && p.x < q[4] && p.y >= q[2] && p.y < q[5] && p.z >= q[3] && p.z < q[6]) : null
      if (l) return Text.of(l[0])
      // Ailleurs dans le pays : le territoire, comme sur la grande carte (creux_234_carte.js).
      let k = typeof CARTE_PAYS != 'undefined' && gcJoueur() ? gcTerritoire(Number(p.x), Number(p.z)) : -1
      return k >= 0 ? Text.of(gcNom(k)) : origine.getLabelText(Date.now())
    }))
  } catch (x) { console.error('[Mini-carte] ' + x) }
}

// Taille du texte de la mini-carte (heure, coordonnées, lieu, points cardinaux, noms des joueurs).
// JourneyMap l'écrit en points d'écran, sans suivre la définition : illisible sur un grand écran.
// Réglé en direct, sans toucher à son fichier : la mise à jour n'efface donc ni repère ni réglage du joueur.
// Une taille choisie par le joueur dans JourneyMap est gardée : on ne change que celle d'origine (1) ou la dernière posée ici.
const MC_CHAMPS = ['infoSlotFontScale', 'compassFontScale', 'fontScale']
const MC_LARGEUR = 150 // points de dessin de la plus longue ligne : « x: -1234, z: -9395, y: 80 (5) »
let mcTour = 0, mcFautes = 0
function mcAjuster() {
  // JourneyMap relit ses réglages en entrant dans un monde, mais la carte dessinée garde l'ancien exemplaire : on règle les deux.
  let montre = Java.loadClass('journeymap.client.ui.UIManager').INSTANCE.getMiniMap().getCurrentMinimapProperties()
  let garde = Java.loadClass('journeymap.client.JourneymapClient').getInstance().getActiveMiniMapProperties()
  let haut = Number(Client.window.getScreenHeight()) // JourneyMap compte en points de fenêtre
  let texte = Math.max(1.25, CREUX_UI.pointsEcran(haut))
  // La ligne ne dépasse pas la carte de plus d'une petite marge, sinon elle sortirait de l'écran.
  let place = (Number(montre.getSize()) + haut * 0.03) / MC_LARGEUR
  if (texte > place) texte = Math.max(1, Math.floor(place * 4) / 4)
  let petit = Math.max(1, texte * 0.75), voulu = [texte, Math.min(4, petit), petit]
  MC_CHAMPS.forEach((nom, i) => {
    let cle = 'carte_' + garde.getId() + '_' + nom, pose = Number(CREUX_UI.reglage(cle, '1')), change = false
    ;[garde, montre].forEach(reglages => {
      let champ = reglages[nom], actuel = Number(champ.get())
      if (Math.abs(actuel - 1) > 0.01 && Math.abs(actuel - pose) > 0.01) return // choix du joueur
      if (Math.abs(actuel - voulu[i]) < 0.01) return
      champ.put('value', voulu[i].toFixed(2)) // JourneyMap relit lui-même ce texte en nombre
      change = true
    })
    if (change) CREUX_UI.definirReglage(cle, voulu[i].toFixed(2))
  })
}
if (Platform.isLoaded('journeymap') && typeof CREUX_UI != 'undefined') {
  ClientEvents.tick(() => {
    if (++mcTour % 10 || !Client.player || mcFautes > 2) return
    if (Client.screen && String(Client.screen).startsWith('journeymap')) return // le joueur est dans ses réglages
    try { mcAjuster() } catch (x) { if (++mcFautes == 3) console.error('[Mini-carte] taille du texte : ' + x) }
  })
}
