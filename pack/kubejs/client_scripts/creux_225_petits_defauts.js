// Un petit défaut d'un autre mod, corrigé chez le joueur. Il se tait seul si le mod change ou manque.

// Stardew Fishing écrit son nom et sa version en bas à gauche de l'écran de pêche.
let defautPeche = null
if (Platform.isLoaded('stardew_fishing')) try { defautPeche = Java.loadClass('com.bonker.stardewfishing.StardewFishing') } catch (e) { console.warn('[creux] écran de pêche : ' + e) }

let defautTour = 0
ClientEvents.tick(() => {
  if (++defautTour % 10 || !Client.player) return
  if (defautPeche) { try { defautPeche.MOD_NAME = '' } catch (e) { console.warn('[creux] écran de pêche : ' + e) } defautPeche = null }
})
