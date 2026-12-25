// Le bâton du magicien (D-139). L'objet existe toujours, même classes fermées ou Spell Engine absent : il est alors inerte.
StartupEvents.registry('item', event => {
  event.create('creux:baton_lumiere').displayName('Bâton de lumière').maxStackSize(1).parentModel('minecraft:item/handheld').texture('creux:item/baton_lumiere')
})
