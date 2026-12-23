// Le geste du déménagement (creux_78_deplacer.js), dit une fois sur l'outil qui sert à le finir.
// À couper avec DEPL_ACTIF.
ItemEvents.modifyTooltips(event => {
  event.add('structurize:sceptergold', Text.of('Déménager : accroupi, mains vides, un coup sur sa hutte.').gray())
})
