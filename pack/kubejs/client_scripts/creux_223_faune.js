// D-092 : de la faune d'Alex's Mobs, seuls ces objets restent dans la liste. Sans le mod, rien ne se passe.
const FAUNE_OBJETS = ['moose_ribs', 'cooked_moose_ribs', 'moose_antler', 'roadrunner_feather', 'rattlesnake_rattle'].map(n => 'alexsmobs:' + n)
const FAUNE_CONTENANTS = ['potion', 'splash_potion', 'lingering_potion', 'tipped_arrow', 'enchanted_book'].map(n => 'minecraft:' + n)

RecipeViewerEvents.removeEntries('item', event => {
  if (!Platform.isLoaded('alexsmobs')) return
  event.remove(Ingredient.of('@alexsmobs').itemIds.toArray().filter(id => FAUNE_OBJETS.indexOf(String(id)) < 0))
  // Potions et livres enchantés du mod : ce sont des objets du jeu de base, ils échappent au filtre ci-dessus.
  // componentsPatch, pas getComponentString : ce dernier ne dit pas l'enchantement d'un livre.
  event.remove(pile => FAUNE_CONTENANTS.indexOf(String(pile.id)) >= 0 && String(pile.componentsPatch).indexOf('alexsmobs:') >= 0)
})
