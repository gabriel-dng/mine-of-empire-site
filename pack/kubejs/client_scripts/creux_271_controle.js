// Le contrôle de la région (D-290) : le serveur dit quoi (creux_271_controle.js), creux_hud le dessine (Region.java), ici on dit quand.
// Il paraît en entrant, à chaque pas gagné et tant que la bande est au contact ou qu'un meneur est là ; puis il s'efface. L'attaque de la ville et la sortie passent devant.
const RG = { calme: 8000, gain: 2500 }
let rgVue = null, rgVueA = 0, rgVis = 0, rgGain = '', rgGainA = 0, rgPanne = false, $RgPanneau = null
try { if (Platform.isLoaded('creux_hud')) $RgPanneau = Java.loadClass('fr.creux.hud.Region') } catch (e) { console.warn('[Régions] creux_hud sans Region : pas de panneau') }

let rgNouveau = false
if ($RgPanneau) {
  try { rgNouveau = !!$RgPanneau.bastions() } catch (e) { /* HUD 0.6 et antérieurs */ }
}
function rgLecture(t, v) {
  if (rgNouveau) return t
  // Le HUD ancien ne connaît que le pourcentage régional. Ne jamais convertir la garnison en points.
  let ancien = {}
  for (let cle in v) ancien[cle] = v[cle]
  ancien.nom = v.nom || 'Région'
  ancien.niveau = Number(v.niveau) || 0
  ancien.pct = Number(v.pct) || 0
  ancien.seuils = v.seuils || '80'
  ancien.mot = v.consigne || v.mot || ''
  ancien.droite = v.droite || ''
  ancien.chef = v.chef || ''
  ancien.part = Number(v.part) || 0
  ancien.haut = !!v.haut
  ancien.vif = !!v.vif
  ancien.fleche = !!v.fleche
  ancien.faits = Number(v.faits) || 0
  if (v.genre == 'bastion' && v.garnison) {
    ancien.nom = 'Région'
    ancien.droite = v.garnison.reste ? 'Garnison ' + v.garnison.reste : ancien.droite
  }
  return JSON.stringify(ancien)
}
NetworkEvents.dataReceived('creux_controle', event => {
  let t = String(event.data.getString('vue')), v = null, a = rgVue, ms = Date.now()
  try { v = t ? JSON.parse(t) : null } catch (err) { console.error('[Régions] panneau : ' + err); return }
  if (v && $RgPanneau && !$RgPanneau.lire(rgLecture(t, v))) v = null
  let n = v && a && a.region == v.region ? Math.floor(v.pct) - Math.floor(a.pct) : 0
  if (!v || v.genre || !a || a.region != v.region) rgGain = ''
  else if (n > 0) { rgGain = '+' + n + ' %'; rgGainA = ms }
  // La distance et la vie du meneur changent sans cesse : elles ne le rappellent pas.
  if (v && (!a || a.region != v.region || a.genre != v.genre || a.nom != v.nom ||
      v.garnison && (!a.garnison || v.garnison.reste != a.garnison.reste) || a.consigne != v.consigne || a.pct != v.pct || a.faits != v.faits || a.mot != v.mot || v.combat || a.combat)) rgVueA = ms
  rgVue = v
})
if ($RgPanneau) NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  if (rgPanne || typeof CREUX_UI == 'undefined' || !Client.player) return
  try {
    let ui = CREUX_UI, ms = Date.now(), v = rgVue
    let cede = typeof attaque != 'undefined' && !!attaque || typeof attaqueVis != 'undefined' && attaqueVis > 0.02 || typeof exVue != 'undefined' && !!exVue
    if (typeof arMasquePanneau == 'function' && arMasquePanneau()) cede = true
    let actif = !!v && !cede && !Client.screen && (v.vif || v.combat || ms - rgVueA < RG.calme)
    ui.hud.region = actif || rgVis > 0.02 && !cede ? Number($RgPanneau.hauteur()) : 0
    // La ligne de projet s'efface d'abord.
    if (!actif || typeof projetVis == 'undefined' || projetVis < 0.03 || typeof projetErreur != 'undefined' && projetErreur) rgVis = cede ? 0 : ui.estReduit && ui.estReduit() ? (actif ? 1 : 0) : ui.lissage(rgVis, actif ? 1 : 0, actif ? 58 : 44, ui.dt('region'))
    if (actif && (v.vif || v.combat)) ui.hud.signalerCombat(true, ui.hud.region)
    if (rgVis < 0.03 || Client.options.hideGui) return
    let p = Client.player, angle = v && v.fleche ? Math.atan2(v.z - p.z, v.x - p.x) * 180 / Math.PI - 90 - p.yaw : 0
    $RgPanneau.dessiner(event.getGuiGraphics(), ms - rgGainA < RG.gain ? rgGain : '', angle, ui.easeOutCubic(rgVis))
  } catch (err) { rgPanne = true; CREUX_UI.hud.region = 0; console.error('[Régions] ' + err) }
})
ClientEvents.loggedOut(() => { rgVue = null; rgVis = 0; rgGain = ''; if (typeof CREUX_UI != 'undefined') CREUX_UI.hud.region = 0 })
