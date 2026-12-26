// La touche de l'état de sa classe (D-293), C d'origine, réglable. Rien ne se passe tant que le serveur ne l'a pas ouvert.
let etTouche = null, etEtat = { classe: '' }
const $EtTouche = Java.loadClass('net.minecraft.client.KeyMapping'), $EtCle = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
// Sur C aussi, en jeu : le pouvoir d'un casque de boss, et vider son sac dans le coffre visé. Déplacés seulement s'ils y sont encore d'origine.
const ET_AILLEURS = { 'key.cataclysm.helmet_ability': 'key.keyboard.f6', 'key.sophisticatedbackpacks.inventory_interaction': 'key.keyboard.0' }
const ET_MARQUE = 'config/creux_etat_touches.json' // une seule fois par jeu installé : ensuite, le choix du joueur ne bouge plus
function etRanger() {
  let deja = false
  try { deja = !!JsonIO.read(ET_MARQUE) } catch (err) {}
  let toutes = Client.options.keyMappings, change = false
  toutes.forEach(k => { if (String(k.getName()) == 'key.kubejs.etat') etTouche = k })
  if (!etTouche || deja) return
  toutes.forEach(k => {
    let vers = ET_AILLEURS[String(k.getName())]
    if (!vers || !k.isDefault() || !k.getKey().equals(etTouche.getKey())) return
    k.setKey($EtCle.getKey(vers)); change = true
  })
  if (change) { $EtTouche.resetMapping(); Client.options.save() }
  JsonIO.write(ET_MARQUE, { range: true })
}
NetworkEvents.dataReceived('creux_etat', event => {
  let d = event.data, avant = etEtat.classe
  etEtat = { classe: String(d.getString('classe')), dure: d.getInt('dure'), repos: d.getInt('repos'), dure_max: d.getInt('dure_max'), repos_max: d.getInt('repos_max'), depuis: Date.now() }
  if (etEtat.classe && !avant) try { etRanger() } catch (err) { console.error('[creux] état, touches : ' + err) }
})
ClientEvents.tick(event => {
  if (!etTouche || !etEtat.classe) return
  let appui = false
  while (etTouche.consumeClick()) appui = true
  if (appui && Client.player && !Client.screen) Client.player.sendData('creux_etat_demande', {})
})
ClientEvents.loggedOut(() => { etEtat = { classe: '' } })
