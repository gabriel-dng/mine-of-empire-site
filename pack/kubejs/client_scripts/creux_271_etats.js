// La touche de l'état de sa classe (D-293), C d'origine, réglable. Rien ne se passe tant que le serveur ne l'a pas ouvert.
let etTouche = null, etClasse = '', $EtHud = null
if (Platform.isLoaded('creux_hud')) try { $EtHud = Java.loadClass('fr.creux.hud.Classes') } catch (err) {}
const $EtTouche = Java.loadClass('net.minecraft.client.KeyMapping'), $EtCle = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
// Sur C aussi, en jeu : le pouvoir d'un casque de boss, et vider son sac dans le coffre visé. Déplacés seulement s'ils y sont encore d'origine.
const ET_AILLEURS = { 'key.cataclysm.helmet_ability': 'key.keyboard.f6', 'key.sophisticatedbackpacks.inventory_interaction': 'key.keyboard.0' }
const ET_MARQUE = 'config/creux_etat_touches.json' // une seule fois par jeu installé : ensuite, le choix du joueur ne bouge plus
function etRanger() {
  let deja = false
  try { deja = !!JsonIO.read(ET_MARQUE) } catch (err) {}
  let toutes = Client.options.keyMappings, change = false
  toutes.forEach(k => { if (String(k.getName()) == 'key.kubejs.etat') etTouche = k })
  // Un appui fait pendant que l'état était fermé ne doit pas partir seul à l'ouverture.
  while (etTouche && etTouche.consumeClick()) {}
  if (!etTouche || deja) return
  toutes.forEach(k => {
    let vers = ET_AILLEURS[String(k.getName())]
    if (!vers || !k.isDefault() || !k.getKey().equals(etTouche.getKey())) return
    k.setKey($EtCle.getKey(vers)); change = true
  })
  if (change) { $EtTouche.resetMapping(); Client.options.save() }
  JsonIO.write(ET_MARQUE, { range: true })
}
// Un HUD plus ancien ignore les deux indications. Les durées sont décomptées localement.
NetworkEvents.dataReceived('creux_mana', event => {
  if (!$EtHud) return
  let n = -1
  try { if (event.data.contains('points', 99)) n = event.data.getInt('points') } catch (err) {}
  try {
    if ('manaReserve' in $EtHud) $EtHud.manaReserve(n, event.data.getInt('reserve') || 100)
    else $EtHud.mana(n)
  } catch (err) {}
})
NetworkEvents.dataReceived('creux_etat', event => {
  let avant = etClasse, dure = 0, repos = 0
  etClasse = ''
  try {
    let d = event.data, nom = String(d.getString('classe'))
    if (nom == 'guerrier' || nom == 'magicien' || nom == 'tank' || nom == 'archer') {
      dure = d.getInt('dure'); repos = d.getInt('repos'); etClasse = nom
    }
  } catch (err) {}
  if ($EtHud) try { $EtHud.etat(etClasse, dure, repos) } catch (err) {}
  if (etClasse && !avant) try { etRanger() } catch (err) { console.error('[creux] état, touches : ' + err) }
})
ClientEvents.tick(event => {
  if (!etTouche || !etClasse) return
  let appui = false
  while (etTouche.consumeClick()) appui = true
  if (appui && Client.player && !Client.screen) Client.player.sendData('creux_etat_demande', {})
})
ClientEvents.loggedOut(() => { etClasse = ''; etTouche = null })
