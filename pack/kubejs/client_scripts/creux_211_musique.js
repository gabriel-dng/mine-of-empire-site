// Les musiques du pays et celles de Minecraft, tour à tour, avec de vrais silences entre elles.
// Reactive Music joue nos morceaux selon le lieu, mais coupe ceux de Minecraft et enchaîne toutes les 45 secondes :
// il n'a ici la parole qu'à son tour. Un boss ou le menu passent toujours aussitôt.
const MUSIQUE = {
  silence: [150, 330],   // secondes de calme entre deux morceaux
  entree: [20, 60],      // avant le premier, en arrivant dans le monde
  minecraft: 0.5,        // part des tours donnés à Minecraft
  attente: 90            // au-delà, si notre morceau n'a pas commencé, on passe
}
const $RM = Platform.isLoaded('reactivemusic') ? Java.loadClass('circuitlord.reactivemusic.ReactiveMusic') : null
const $RMFil = $RM ? Java.loadClass('circuitlord.reactivemusic.PlayerThread') : null, $RMChoix = $RM ? Java.loadClass('circuitlord.reactivemusic.SongPicker') : null
const $RMSignal = $RM ? Java.loadClass('circuitlord.reactivemusic.SongpackEventType') : null
const $SonMusique = Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance')
let mus = { tour: 'silence', fin: 0, monde: false, vu: false, son: null, suite: 0, titre: '', fini: 0, debut: 0, tours: 0, erreur: false }

function musHasard(b) { return Date.now() + 1000 * (b[0] + Math.random() * (b[1] - b[0])) }
function musDonner(oui, dim) { // la parole à Reactive Music, ou non, dans cette dimension
  let l = $RM.config.blacklistedDimensions, la = l.contains(dim)
  if (oui && la) l.remove(dim)
  if (!oui && !la) l.add(dim)
}
function musTaire() { mus.tour = 'silence'; mus.fin = musHasard(MUSIQUE.silence); mus.son = null }
function musVeiller(mc) {
  let dim = String(mc.level.dimension), titre = $RMFil.currentSong ? String($RMFil.currentSong) : ''
  // Le mod garde le titre d'un morceau fini : seule la durée dit s'il joue encore.
  if (titre != mus.titre) { mus.titre = titre; mus.fini = Date.now() + 1000 * ((MUS_DUREES[titre] || 240) + 2) }
  let joue = titre && Date.now() < mus.fini
  if (!mus.monde) { mus.monde = true; mus.tour = 'silence'; mus.fin = musHasard(MUSIQUE.entree); mus.son = null }
  if ($RMChoix.songpackEventMap.get($RMSignal.BOSS)) { // le combat d'abord
    if (mus.son) { mc.soundManager.stop(mus.son); mus.son = null }
    mus.tour = 'pays'; mus.vu = true; mus.debut = Date.now(); musDonner(true, dim)
    return
  }
  if (mus.tour == 'pays') {
    musDonner(true, dim)
    if (joue) mus.vu = true
    else if (mus.vu || Date.now() - mus.debut > MUSIQUE.attente * 1000) musTaire()
    return
  }
  musDonner(false, dim)
  if (mus.tour == 'minecraft') { if (!mus.son || !mc.soundManager.isActive(mus.son)) musTaire(); return }
  if (Date.now() < mus.fin || joue) return
  // Jamais plus de deux fois de suite le même genre.
  let minecraft = mus.suite >= 2 ? false : mus.suite <= -2 ? true : Math.random() < MUSIQUE.minecraft
  mus.suite = minecraft ? Math.max(1, mus.suite + 1) : Math.min(-1, mus.suite - 1)
  if (minecraft) {
    mus.son = $SonMusique.forMusic(mc.getSituationalMusic().getEvent().value())
    mc.soundManager.play(mus.son)
    mus.tour = 'minecraft'
  } else { mus.tour = 'pays'; mus.vu = false; mus.debut = Date.now() }
  console.info('[creux] musique : ' + mus.tour)
}
if ($RM) ClientEvents.tick(event => {
  let mc = Client
  if (mc.player && mc.level) { if (++mus.tours % 20 == 3) try { musVeiller(mc) } catch (e) { if (!mus.erreur) { mus.erreur = true; console.error('[creux] musique : ' + e) } } }
  else mus.monde = false
})
