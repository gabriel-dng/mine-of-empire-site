// Le pack joueur ne reçoit pas les données du serveur. Même liste de clés à fermer
// des deux côtés, y compris si une recette disparaît des réglages.
global.creuxButinObjets = ['creux:pioche_ferrailleur', 'creux:arc_erable', 'creux:baton_brume', 'creux:caparacon_senechal']

// D-307. Le constructeur de pioche reprend les propriétés du fer, y compris sa réparation.
StartupEvents.registry('item', event => {
  event.create('creux:pioche_ferrailleur', 'pickaxe')
    .tier('iron').modifyTier(t => { t.uses = 500 }).rarity('rare')
    .displayName('Pioche du Ferrailleur').parentModel('minecraft:item/handheld').texture('creux:item/pioche_ferrailleur')
})

// Hors de la recherche créative. La visionneuse la remet dans son index à réception de la recette.
StartupEvents.modifyCreativeTab('kubejs:tab', event => event.remove('creux:pioche_ferrailleur'))
