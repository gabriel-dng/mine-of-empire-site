StartupEvents.registry('item', event => {
  event.create('creux:lanterne_lavoirs').displayName('Lanterne des Lavoirs').texture('creux:item/lanterne_lavoirs').maxStackSize(1).fireResistant()
})
// Récompense de fin des Lavoirs, tue avant d'être gagnée : ni onglet créatif, ni JEI (creux_lanterne_lavoirs.js des joueurs).
StartupEvents.modifyCreativeTab('kubejs:tab', event => event.remove('creux:lanterne_lavoirs'))
