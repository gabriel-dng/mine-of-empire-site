const $EmpTypes = Java.loadClass('net.minecraft.core.component.DataComponents')
const EMP_NOMS = { bucher: 'Bûcher', ossuaire: 'Ossuaire', veuve: 'Veuve', contrecoup: 'Contrecoup',
  tison: 'Tison', ligne_orage: 'Ligne d’orage', sabots_feu: 'Sabots de feu', brise_roche: 'Brise-Roche', grande_cognee: 'Grande Cognée', faux_or: 'Faux d’or' }
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  let d = event.getItemStack().get($EmpTypes.CUSTOM_DATA)
  if (!d || !d.contains('creux_empreinte')) return
  let m = d.copyTag().getCompound('creux_empreinte'), nom = EMP_NOMS[String(m.getString('id'))]
  if (nom && m.getString('pose')) event.getToolTip().add(Math.min(1, event.getToolTip().size()), Text.of(nom).gray())
})
if (Platform.isLoaded('creux_effets') && Platform.isLoaded('creux_pratiques')) {
  try {
    let aspect = Java.loadClass('fr.creux.effets.AspectBraise'), vitesse = Java.loadClass('creux.pratiques.Empreintes')
    let ulti = Platform.isLoaded('ftbultimine') ? Java.loadClass('dev.ftb.mods.ftbultimine.client.FTBUltimineClient') : null
    if ('formeBrise' in aspect && 'accelerer' in vitesse)
      NativeEvents.onEvent('lowest', Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$BreakSpeed'), event => {
        let p = Client.player
        if (!p || event.getEntity() != p || !p.level.isClientSide() ||
            ulti && (!ulti.keyBindUltimine || ulti.keyBindUltimine.isDown())) return
        let forme = aspect.formeBrise()
        if (forme) vitesse.accelerer(event, forme)
      })
  } catch (err) { console.info('[creux] Aperçu de Brise-Roche indisponible : ' + err) }
}
