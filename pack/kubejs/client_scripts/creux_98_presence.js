// D-065, 146. Le serveur a déjà envoyé l’annonce à la connexion.
// Traduire les messages d’origine conserve le pseudo cliquable et évite un doublon.
ClientEvents.lang('fr_fr', event => {
  event.add('minecraft', 'multiplayer.player.joined', '%s rejoint le Creux.')
  event.add('minecraft', 'multiplayer.player.joined.renamed', '%s rejoint le Creux sous un nouveau nom (anciennement %s).')
  event.add('minecraft', 'multiplayer.player.left', '%s quitte le Creux.')
})
