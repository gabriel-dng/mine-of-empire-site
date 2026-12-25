// Phrases de MineColonies qui n'apprennent rien (D-160) : coupées du tchat, reconnues à leur clé et non à leur texte.
// L'entrée en ville reste : « Vous entrez à Port-Sec. »
const VILLE_SILENCE = /key='com\.minecolonies\.coremod\.(leavingcolony|enteringcolonynotify|leavingcolonynotify|entity\.citizen\.sleep)'/
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ClientChatReceivedEvent$System'), event => {
  if (VILLE_SILENCE.test(String(event.getMessage()))) event.setCanceled(true)
})
