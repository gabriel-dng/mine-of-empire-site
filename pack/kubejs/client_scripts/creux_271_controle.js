// Le contrôle de la région (D-290) : le serveur dit quoi (creux_271_controle.js), creux_hud le dessine (Region.java), ici on dit quand.
// La vue reste affichée dans la région. L’attaque de la ville et l’expédition prennent la place du panneau.
const RG_GAIN_MS = 2500
let rgVue = null, rgVis = 0, rgGain = '', rgGainA = 0, rgPanne = false, $RgPanneau = null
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
  try {
    if (v && $RgPanneau && !$RgPanneau.lire(rgLecture(t, v))) v = null
    if (!v && $RgPanneau && typeof $RgPanneau.vider == 'function') $RgPanneau.vider()
  } catch (err) {
    console.error('[Régions] lecture : ' + err)
    v = null
  }
  let n = v && a && a.region == v.region ? Math.floor(v.pct) - Math.floor(a.pct) : 0
  if (!v || v.genre || !a || a.region != v.region) rgGain = ''
  else if (n > 0) { rgGain = '+' + n + ' %'; rgGainA = ms }
  if (!v || !a || a.region != v.region) rgVis = 0
  rgPanne = false
  rgVue = v
})
if ($RgPanneau) NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  if (typeof CREUX_UI == 'undefined') return
  try {
    let ui = CREUX_UI, ms = Date.now(), v = rgVue
    let cede = typeof attaque != 'undefined' && !!attaque || typeof attaqueVis != 'undefined' && attaqueVis > 0.02 || typeof exVue != 'undefined' && !!exVue
    let combat = v && (v.vif || v.combat)
    if (!combat && v && v.etape && (ui.hud.banniereActive || typeof annonce != 'undefined' && !!annonce)) cede = true
    if (typeof arMasquePanneau == 'function' && arMasquePanneau()) cede = true
    let p = Client.player
    if (rgPanne || !v || !p || cede || Client.screen || Client.options.hideGui || !p.isAlive() || p.isSpectator() || String(p.level.dimension) != 'minecraft:overworld') {
      rgVis = 0
      ui.hud.region = 0
      return
    }
    ui.hud.region = Number($RgPanneau.hauteur())
    if (combat) ui.hud.signalerCombat(true, ui.hud.region)
    // En temps calme, laisser à la ligne de projet le temps de s’effacer.
    if (combat || typeof projetVis == 'undefined' || projetVis < 0.03 || typeof projetErreur != 'undefined' && projetErreur)
      rgVis = ui.estReduit && ui.estReduit() ? 1 : ui.lissage(rgVis, 1, 58, ui.dt('region'))
    if (rgVis < 0.03) return
    let angle = v.fleche ? Math.atan2(v.z - p.z, v.x - p.x) * 180 / Math.PI - 90 - p.yaw : 0
    $RgPanneau.dessiner(event.getGuiGraphics(), ms - rgGainA < RG_GAIN_MS ? rgGain : '', angle, ui.easeOutCubic(rgVis))
  } catch (err) { rgPanne = true; CREUX_UI.hud.region = 0; console.error('[Régions] ' + err) }
})
ClientEvents.loggedOut(() => { rgVue = null; rgVis = 0; rgGain = ''; rgPanne = false; if (typeof CREUX_UI != 'undefined') CREUX_UI.hud.region = 0 })
