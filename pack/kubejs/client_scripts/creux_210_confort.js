// Confort (D-080) : seuls les objets retenus d'Artifacts restent visibles. Sans les mods, rien ne se passe.
// Hors du gestionnaire : Rhino refuse ce `const` dans le bloc (« redeclaration of var »).
const CONFORT_GARDES = ['running_shoes', 'universal_attractor', 'cowboy_hat', 'anglers_hat', 'night_vision_goggles', 'onion_ring', 'kitty_slippers', 'lucky_scarf',
  'snowshoes', 'strider_shoes', 'whoopee_cushion'] // les trois derniers : l'arbre de la ville (D-105)

RecipeViewerEvents.removeEntries('item', event => {
  if (Platform.isLoaded('artifacts')) {
    event.remove(Ingredient.of('@artifacts').itemIds.toArray().filter(id => CONFORT_GARDES.indexOf(String(id).split(':')[1]) < 0))
  }
  if (Platform.isLoaded('enchantinginfuser')) event.remove('enchantinginfuser:advanced_enchanting_infuser')
})
