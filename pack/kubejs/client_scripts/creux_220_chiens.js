// Chiens (D-084) : seuls les objets utiles restent visibles. Sans le mod, rien ne se passe.
const CHIENS_GARDES = ['training_treat', 'whistle', 'food_bowl', 'dog_bed', 'bandaid', 'canine_tracker', 'radio_collar', 'wool_collar', 'throw_bone']

RecipeViewerEvents.removeEntries('item', event => {
  if (!Platform.isLoaded('doggytalents')) return
  event.remove(Ingredient.of('@doggytalents').itemIds.toArray().filter(id => CHIENS_GARDES.indexOf(String(id).split(':')[1]) < 0))
})
