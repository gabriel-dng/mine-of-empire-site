// D-441. Le numéro personnel est attribué au gain, jamais par le registre.
StartupEvents.registry('item', event => {
  ;['braise', 'bucher', 'ossuaire', 'veuve', 'contrecoup', 'tison', 'ligne_orage',
    'sabots_feu', 'brise_roche', 'grande_cognee', 'faux_or'].forEach(id =>
    event.create('creux:gemme_' + id).displayName('Gemme').texture('creux:item/gemme_' + id).maxStackSize(1))
  event.create('creux:gemme_ressac').displayName('Gemme').texture('creux:item/gemme_contrecoup').maxStackSize(1)
})
StartupEvents.modifyCreativeTab('kubejs:tab', event => event.remove('creux:gemme_ressac'))
