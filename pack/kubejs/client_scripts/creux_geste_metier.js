// priority: -315
// D-338. Une pression, un geste. Le serveur lit l'outil au moment d'agir.
let gmTouche = null, gmEtat = '', gmHud = null, gmAncien = false
function gmChercher() {
  if (!gmTouche) Client.options.keyMappings.forEach(k => {
    if (String(k.getName()) == 'key.kubejs.geste_metier') gmTouche = k
  })
  return gmTouche
}
// Toujours le nom de la touche réglée par le joueur, même avant le premier pouvoir équipé.
function gmLettre() {
  return gmChercher() ? String(gmTouche.getTranslatedKeyMessage().getString()) : '?'
}
function gmAfficher(valeur) {
  let image = '', repos = 0
  if (valeur) {
    let v = valeur.split('/'), i = MET_LISTE.findIndex(m => m[0]==v[0]), j = (Number(v[1])-20)/10
    if (v.length!=3 || i<0 || !MET_POUVOIRS[i] || !MET_POUVOIRS[i][j] || !/^[0-9]+$/.test(v[2])) return
    repos = Math.min(72000,Number(v[2]))
    // Dessin du pouvoir s'il existe, sinon l'emblème du métier.
    let nom = MET_POUVOIRS[i][j][1]
    if (typeof $CpIllustrations != 'undefined' && $CpIllustrations && !$CpIllustrations.competence(nom)) nom = MET_LISTE[i][0]
    image = 'creux:textures/gui/competences/'+nom+'.png'
  }
  gmEtat = valeur
  if (gmAncien || !Platform.isLoaded('creux_hud')) return
  if (!gmHud) {
    try {
      gmHud = Java.loadClass('fr.creux.hud.Classes')
      if (typeof gmHud.metier != 'function') throw 'méthode manquante'
    } catch (err) {
      gmAncien = true
      console.info('[creux] HUD sans seconde case, touche de métier conservée.')
      return
    }
  }
  try { gmHud.metier(image,gmLettre(),repos) }
  catch (err) { console.warn('[creux] Affichage du geste de métier : '+err) }
}
// La glissade ne prend la main que pendant les douze tours autorisés par le serveur.
let gmCorps = null, gmPose = null, gmDuree = 0
function gmRelever() {
  if (gmCorps && gmCorps.getForcedPose()==gmPose) gmCorps.setForcedPose(null)
  gmCorps = null; gmDuree = 0
}
NetworkEvents.dataReceived('creux_metier_glissade', () => {
  let p=Client.player
  if (!p || p.getForcedPose()!=null || !metVueActive()) return
  gmPose=Java.loadClass('net.minecraft.world.entity.Pose').SWIMMING
  gmDuree=12;gmCorps=p;p.setForcedPose(gmPose)
})
NetworkEvents.dataReceived('creux_metier_touche', e => {
  gmChercher()
  if (gmTouche && !gmEtat) while (gmTouche.consumeClick()) {}
  gmAfficher(String(e.data.getString('valeur')))
})
// Le complément client observe les appuis et répétitions du clavier avant la bascule de Minecraft.
let gmCourse = null
if (Platform.isLoaded('creux_pratiques')) {
  try { gmCourse = Java.loadClass('creux.pratiques.CourseMetier') }
  catch (err) { console.info('[creux] Pratiques sans suivi de la touche de course.') }
}
ClientEvents.tick(() => {
  if (gmCorps && (--gmDuree<=0 || Client.player!=gmCorps || !gmCorps.isAlive() || !metVueActive()
      || gmCorps.isInWater() || !gmCorps.onGround() || gmCorps.isPassenger())) gmRelever()
  if (!gmTouche) return
  if (gmCourse) gmCourse.raccourci(gmEtat && metVueActive() && !Client.screen ? gmTouche : null)
  let appui = false
  while (gmTouche.consumeClick()) appui = true
  if (!Client.player) return
  if (appui && !Client.screen) {
    if (gmEtat && metVueActive()) Client.player.sendData('creux_metier_utiliser',{metier:'auto',niveau:0})
  }
})
ClientEvents.loggedOut(() => { gmRelever(); if (gmEtat) gmAfficher(''); if (gmCourse) gmCourse.raccourci(null); gmTouche = null })
