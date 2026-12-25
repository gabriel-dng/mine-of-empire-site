// D-092 : de la faune d'Alex's Mobs, seuls ces objets restent dans la liste. Sans le mod, rien ne se passe.
const FAUNE_OBJETS = ['moose_ribs', 'cooked_moose_ribs', 'moose_antler', 'roadrunner_feather', 'rattlesnake_rattle'].map(n => 'alexsmobs:' + n)

RecipeViewerEvents.removeEntries('item', event => {
  if (!Platform.isLoaded('alexsmobs')) return
  event.remove(Ingredient.of('@alexsmobs').itemIds.toArray().filter(id => FAUNE_OBJETS.indexOf(String(id)) < 0))
  // Potions et livres enchantés du mod : ce sont des objets du jeu de base, ils échappent au filtre ci-dessus.
  event.remove(Ingredient.customPredicate(Ingredient.of(['minecraft:potion', 'minecraft:splash_potion', 'minecraft:lingering_potion', 'minecraft:tipped_arrow', 'minecraft:enchanted_book']),
    stack => String(stack.componentString).indexOf('alexsmobs:') >= 0))
})
