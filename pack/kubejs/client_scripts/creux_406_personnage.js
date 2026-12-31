// Les lignes viennent du serveur qui fait le calcul. Rien ne reste après la sortie.
let stats43Objets={}
NetworkEvents.dataReceived('creux_objets43',e=>{
  stats43Objets={}
  let t=String(e.data.getString('table'))
  if (t) stats43Objets=JSON.parse(t)
})
ClientEvents.loggedOut(()=>{ stats43Objets={} })
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'),e=>{
  let ligne=stats43Objets[String(e.getItemStack().id)]
  if (ligne) e.getToolTip().add(Text.of(ligne).gold())
})
