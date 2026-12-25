// D-092 : Immersive Armors, côté joueur. Sans le mod, rien ne se passe.
// Tenues sans recette, donc absentes de la liste d'objets. Même liste que server_scripts/creux_221_armures.js.
const ARMURES_CACHEES = ['bone', 'wither', 'prismarine']

RecipeViewerEvents.removeEntries('item', event => {
  if (!Platform.isLoaded('immersive_armors')) return
  ARMURES_CACHEES.forEach(t => ['helmet', 'chestplate', 'leggings', 'boots'].forEach(p => event.remove('immersive_armors:' + t + '_' + p)))
})

// L'infobulle du guerrier : les bonus permanents du mod n'existent plus, voici ce qu'il fait ici.
ClientEvents.loggedIn(() => {
  if (Platform.isLoaded('immersive_armors')) Java.loadClass('immersive_armors.Items').WARRIOR_ARMOR.getEffects().clear()
})
ItemEvents.modifyTooltips(event => {
  if (!Platform.isLoaded('immersive_armors')) return
  ;['helmet', 'chestplate', 'leggings', 'boots'].forEach(p => {
    event.add('immersive_armors:warrior_' + p, Text.of('Tenue complète, presque à terre : 10 secondes de rage.').gold())
  })
})
