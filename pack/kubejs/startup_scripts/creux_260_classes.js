// Le bâton du magicien (D-139). L'objet existe toujours, même classes fermées ou Spell Engine absent : il est alors inerte.
StartupEvents.registry('item', event => {
  event.create('creux:baton_lumiere').displayName('Bâton de lumière').maxStackSize(1).parentModel('minecraft:item/handheld').texture('creux:item/baton_lumiere')
  // Fermé par le réglage magicien.chene : inerte, sans recette et caché de JEI.
  event.create('creux:baton_chene').displayName('Bâton de chêne').maxStackSize(1).parentModel('minecraft:item/handheld').texture('creux:item/baton_chene')
  event.create('creux:baton_brume').displayName('Bâton de Brume').maxStackSize(1).rarity('rare').parentModel('minecraft:item/handheld').texture('creux:item/baton_brume')
  // D-319. La recette et les sorts exigent armes315.orage.ouvert et le mana.
  event.create('creux:sceptre_orage').displayName('Sceptre d’orage').maxStackSize(1).parentModel('minecraft:item/handheld').texture('creux:item/sceptre_orage')
})
StartupEvents.modifyCreativeTab('kubejs:tab', event => event.remove('creux:baton_brume'))
StartupEvents.modifyCreativeTab('kubejs:tab', event => event.remove('creux:sceptre_orage'))
StartupEvents.modifyCreativeTab('kubejs:tab', event => event.remove('creux:baton_chene'))
