// La marque n'altère ni le nom vanilla ni un nom d'enclume.
const $BraiseTypeClient = Java.loadClass('net.minecraft.core.component.DataComponents')
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  let d = event.getItemStack().get($BraiseTypeClient.CUSTOM_DATA)
  if (!d || !d.contains('creux_braise')) return
  let m = d.copyTag().getCompound('creux_braise')
  if (m.getString('id') == 'braise' && m.getString('pose')) event.getToolTip().add(Math.min(1, event.getToolTip().size()), Text.of(typeof gemLibelle == 'function' ? gemLibelle(m, false) : 'Braise').gray())
})
