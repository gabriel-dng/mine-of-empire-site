// Touches du pack (D-083, menu unique Port-Sec). Réglables dans Options, Contrôles.
// « m » est la virgule d'un clavier français ; « p » ouvre le menu unique de Port-Sec ; « n », la grande carte.
// JourneyMap a aussi un « n » (liste des repères) : creux_234_carte.js le limite à ses propres écrans.
if (Platform.isClientEnvironment()) KeyBindEvents.registry(event => {
  event.register('marches').defaultKey('KEY_M').inGame().category('key.categories.creux')
  event.register('carte_pays').defaultKey('KEY_N').inGame().category('key.categories.creux')
  event.register('port_sec').defaultKey('KEY_P').inGame().category('key.categories.creux')
})
