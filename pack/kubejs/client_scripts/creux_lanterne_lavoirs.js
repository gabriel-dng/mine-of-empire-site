// Secret d'histoire : JEI ne montre pas la récompense des Lavoirs.
RecipeViewerEvents.removeEntries('item', event => { event.remove('creux:lanterne_lavoirs') })
