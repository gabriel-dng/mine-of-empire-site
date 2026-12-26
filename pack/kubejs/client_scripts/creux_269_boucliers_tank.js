// Les trois boucliers de Port-Sec n'étaient dans aucun onglet, donc introuvables dans JEI : on les y ajoute. Leur recette est à la table de forge.
const BT_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const BT_BOUCLIERS = ['creux_veilleurs:ecu_de_fer', 'creux_veilleurs:pavois_de_diamant', 'creux_veilleurs:bouclier_des_orgues']
if (Platform.isLoaded('creux_veilleurs')) RecipeViewerEvents.addEntries('item', event => {
  // Boucliers fermés côté serveur (« actif ») : aucune recette n'arrive, donc rien à montrer.
  let l = Client.level ? BT_BOUCLIERS.filter(id => Client.level.getRecipeManager().byKey(BT_RL.parse('creux:boucliers/' + id.split(':')[1])).isPresent()) : []
  if (l.length) event.add(l)
})
// Même refus que le serveur (creux_269_boucliers_tank.js), pour que le bras ne se lève pas à l'écran.
let btErreur = false
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingEntityUseItemEvent$Start'), event => {
  if (btErreur || !klEtat.ouvert || typeof klRegles != 'undefined' && klRegles && klRegles.depannage) return
  try { if (event.getEntity() == Client.player && event.getItem().hasTag('creux:classes/bouclier') && !klTank()) event.setCanceled(true) } catch (err) { btErreur = true; console.error('[creux] boucliers du tank : ' + err) }
})
function klTank() { if (klEtat.unique || typeof klRegles != 'undefined' && klRegles && klRegles.unique) return klEtat.classe == 'guerrier'; return klEtat.classe == 'tank' || klEtat.sous == 'tank' && klEtat.niveau >= klEtat.sous_niveau }
