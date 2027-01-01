// Le registre est identique côté client et serveur. La recette et le soin sont pilotés côté serveur.
StartupEvents.registry('item', event => {
  event.create('creux:chair_sechee').displayName('Chair séchée').texture('minecraft:item/rotten_flesh')
})
