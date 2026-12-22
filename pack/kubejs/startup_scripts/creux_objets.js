// Objets propres à la campagne (chapitre 1).
// Le méreau est l'unique monnaie (D-041). Un clic droit le verse à la bourse commune.
StartupEvents.registry('item', event => {
  event.create('creux:mereau')
    .displayName('Méreau')
    .texture('creux:item/mereau')
    .maxStackSize(64)
})
