// D-165. La touche des objets Uniques : le serveur décide de tout, le client ne fait que la transmettre.
let uniTouche = null
ClientEvents.tick(() => {
  if (!Client.player) return
  if (!uniTouche) Client.options.keyMappings.forEach(k => { if (String(k.getName()) == 'key.kubejs.relique') uniTouche = k })
  let appui = false
  while (uniTouche && uniTouche.consumeClick()) appui = true
  if (appui && !Client.screen) Client.player.sendData('creux_relique', {})
})
