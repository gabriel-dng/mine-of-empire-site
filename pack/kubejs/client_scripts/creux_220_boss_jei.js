// JEI ne montre rien des mods de boss : leurs objets nomment les boss (secrets) et une partie est marine.
// Un objet de ces mods donné un jour en récompense devra être retiré de cette liste. Sans les mods, rien ne se passe.
const BOSS_CACHES = ['mowziesmobs', 'cataclysm', 'bosses_of_mass_destruction']
RecipeViewerEvents.removeEntries('item', event => {
  BOSS_CACHES.forEach(m => { if (Platform.isLoaded(m)) event.remove(Ingredient.of('@' + m).itemIds) })
})
