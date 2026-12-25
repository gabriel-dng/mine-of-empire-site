// Le geste du déménagement (creux_78_deplacer.js), dit sobrement sur l'outil de construction.
// À couper avec DEPL_ACTIF.
ItemEvents.modifyTooltips(event => {
  event.add('structurize:sceptergold',
    Text.of('Déménager : ').gold().append(Text.of('accroupi, mains vides, un coup sur la hutte.').gray()))
})
