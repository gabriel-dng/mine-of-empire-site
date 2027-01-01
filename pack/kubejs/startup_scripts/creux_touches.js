// Touches du pack (D-083, menu unique Port-Sec). Réglables dans Options, Contrôles.
// « m » est la virgule d'un clavier français ; « p » ouvre l'accueil de l'application ; « n », la carte.
// Les autres pages ont leur touche dans creux_ecrans (Touches.java). Aucun autre script n'en déclare.
// JourneyMap a aussi un « n » (liste des repères) : creux_234_carte.js le limite à ses propres écrans.
if (Platform.isClientEnvironment()) KeyBindEvents.registry(event => {
  event.register('marches').defaultKey('KEY_M').inGame().category('key.categories.creux')
  event.register('relique').inGame().category('key.categories.creux') // secours des objets Uniques : aucune touche au départ, un geste suffit
  event.register('geste_metier').defaultKey('KEY_G').modifier('CONTROL').inGame().category('key.categories.creux')
  event.register('etat').defaultKey('KEY_C').inGame().category('key.categories.creux') // l'état de sa classe (D-293), sans effet tant qu'il est fermé
  event.register('choix_fleche').defaultKey('KEY_V').inGame().category('key.categories.creux')
  event.register('carte_pays').defaultKey('KEY_N').inGame().category('key.categories.creux')
  event.register('tenue').defaultKey('KEY_INSERT').inGame().category('key.categories.creux')
  event.register('port_sec').defaultKey('KEY_P').inGame().category('key.categories.creux')
})
