// Touche du menu de conquête (D-083). Réglable dans Options, Contrôles. « m » est la touche à droite du « n » : la virgule d'un clavier français.
if (Platform.isClientEnvironment()) KeyBindEvents.registry(event => {
  event.register('marches').defaultKey('KEY_M').inGame().category('key.categories.creux')
})
