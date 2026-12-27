const $CapRecetteClient = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('creux:caparacon_senechal')

RecipeViewerEvents.removeEntries('item', event => {
  if (!Client.level || !Client.level.getRecipeManager().byKey($CapRecetteClient).isPresent()) event.remove('creux:caparacon_senechal')
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  if (String(event.getItemStack().id) == 'creux:caparacon_senechal')
    event.getToolTip().add(Text.of('Au coup fatal, votre cheval reste blessé et se repose.').gray())
})
