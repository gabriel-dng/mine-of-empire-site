// Le Bâton de chêne est fermé (magicien.chene) : JEI ne le montre pas. Ligne à retirer le jour de l'ouverture.
RecipeViewerEvents.removeEntries('item', event => { event.remove('creux:baton_chene') })
