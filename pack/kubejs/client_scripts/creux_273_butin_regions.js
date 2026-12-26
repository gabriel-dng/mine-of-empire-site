// Le serveur décide de chaque ouverture en envoyant le registre des recettes.
const BUTIN_OBJETS = global.creuxButinObjets.map(id => ({
  id: id, cle: Java.loadClass('net.minecraft.resources.ResourceLocation').parse(id)
}))
let butinJei = null, butinJeiArret = false
// L'arc vient d'un JAR : absent, il ne doit pas arrêter le masquage de la pioche.
function butinExiste(o) { return Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').ITEM.containsKey(o.cle) }
function butinVisible(o) { return butinExiste(o) && !!Client.level && Client.level.getRecipeManager().byKey(o.cle).isPresent() }
RecipeViewerEvents.removeEntries('item', event => {
  BUTIN_OBJETS.forEach(o => { if (butinExiste(o) && !butinVisible(o)) { event.remove(o.id); o.indexe = false } })
})
RecipeViewerEvents.addEntries('item', event => {
  BUTIN_OBJETS.forEach(o => { o.indexe = butinVisible(o); if (o.indexe) event.add([o.id]) })
})

// Les ingrédients par étiquette peuvent manquer à l'index créatif. Indiquer aussi
// les piles directement à JEI, une fois à son démarrage et à chaque changement.
ClientEvents.loggedOut(() => { butinJei = null; BUTIN_OBJETS.forEach(o => { o.indexe = false }) })
ClientEvents.tick(() => {
  if (butinJeiArret || !Platform.isLoaded('jei') || !Client.player || Client.player.tickCount % 10) return
  try {
    let jei = Java.loadClass('mezz.jei.common.Internal').getOptionalJeiRuntime().orElse(null)
    if (!jei) return
    let nouveau = jei !== butinJei
    butinJei = jei
    BUTIN_OBJETS.forEach(o => {
      let visible = butinVisible(o)
      if (!nouveau && visible === o.visible) return
      o.visible = visible
      // Un ajout au démarrage ne vaut que pour la première synchronisation de cet index.
      let indexe = o.indexe
      o.indexe = false
      if (visible && indexe) return
      if (!butinExiste(o)) return
      let type = Java.loadClass('mezz.jei.api.constants.VanillaTypes').ITEM_STACK
      let Liste = Java.loadClass('java.util.ArrayList'), piles = new Liste()
      piles.add(Item.of(o.id))
      if (visible) jei.getIngredientManager().addIngredientsAtRuntime(type, piles)
      else jei.getIngredientManager().removeIngredientsAtRuntime(type, piles)
    })
  } catch (err) {
    butinJeiArret = true // Une version de JEI incompatible ne doit pas remplir le journal.
    console.error('[creux] visibilité du butin dans JEI : ' + err)
  }
})

// La marque distingue les piles sans modifier leur nom ni leurs composants.
const $ButinTypeClient = Java.loadClass('net.minecraft.core.component.DataComponents')
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  let d = event.getItemStack().get($ButinTypeClient.CUSTOM_DATA)
  if (d && d.copyTag().getBoolean('creux_region')) event.getToolTip().add(Text.of('Matière de région').gold())
})
