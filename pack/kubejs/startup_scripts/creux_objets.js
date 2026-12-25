// Objets propres à la campagne (chapitre 1).
// Le méreau est l'unique monnaie (D-041). Un clic droit le verse à la bourse commune.
StartupEvents.registry('item', event => {
  event.create('creux:mereau')
    .displayName('Méreau')
    .texture('creux:item/mereau')
    .maxStackSize(64)
  // Un second retour au feu de camp (server_scripts/creux_244_halte.js). Inutile tant que ce palier est fermé.
  event.create('creux:provision')
    .displayName('Provision de camp')
    .texture('creux:item/provision')
    .maxStackSize(4)
  // Objets Uniques (D-165). Le vrai nom vient du serveur, à la remise : rien ne se lit avant.
  ;['mue', 'cocon', 'antenne'].forEach(n => event.create('creux:' + n).displayName('Relique').texture('creux:item/' + n).maxStackSize(1).fireResistant())
  // Matériau de la région des Abords, pour la forge de la ville (creux_236, creux_237).
  event.create('creux:coeur_de_chene')
    .displayName('Cœur de chêne')
    .texture('creux:item/coeur_de_chene')
    .maxStackSize(64)
})
