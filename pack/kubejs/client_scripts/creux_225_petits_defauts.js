// Deux petits défauts d'autres mods, corrigés chez le joueur. Chacun se tait seul si le mod change ou manque.

// Auto HUD cache la vie quand elle est pleine, et avec elle les cœurs jaunes d'un repas ou d'une pomme d'or.
let defautCoeurs = null
if (Platform.isLoaded('autohud')) try { defautCoeurs = Java.loadClass('mod.crend.autohud.component.Components') } catch (e) { console.warn('[creux] cœurs jaunes : ' + e) }
// Stardew Fishing écrit son nom et sa version en bas à gauche de l'écran de pêche.
let defautPeche = null
if (Platform.isLoaded('stardew_fishing')) try { defautPeche = Java.loadClass('com.bonker.stardewfishing.StardewFishing') } catch (e) { console.warn('[creux] écran de pêche : ' + e) }

let defautTour = 0
ClientEvents.tick(() => {
  if (++defautTour % 10 || !Client.player) return
  if (defautPeche) { try { defautPeche.MOD_NAME = '' } catch (e) { console.warn('[creux] écran de pêche : ' + e) } defautPeche = null }
  if (defautCoeurs && Client.player.getAbsorptionAmount() > 0) {
    try { defautCoeurs.Health.revealCombined() } catch (e) { defautCoeurs = null; console.warn('[creux] cœurs jaunes : ' + e) }
  }
})
