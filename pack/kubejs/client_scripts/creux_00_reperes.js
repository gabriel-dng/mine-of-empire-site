// D-437. Tous les repères de ce circuit sont personnels. Un identifiant JourneyMap par but.
let reperesAttendus = {}, reperesAffiches = {}, reperesReprises = {}, repereTours = 0, repereDimension = ''

if (Platform.isLoaded('journeymap')) {
  NetworkEvents.dataReceived('creux_repere_but', event => {
    let but = String(event.data.getString('but'))
    if (!but) {
      // Au rechargement du serveur, retirer les buts de l'ancienne session de scripts.
      reperesAttendus = {}
      Object.keys(reperesAffiches).forEach(id => { reperesAttendus[id] = '' })
      return
    }
    if (/^[a-z][a-z0-9_]{0,47}$/.test(but) && but != 'constructor') reperesAttendus[but] = String(event.data.getString('vue'))
  })

  ClientEvents.tick(() => {
    // JourneyMap prépare sa carte de façon asynchrone à la connexion.
    if (!Client.player) return
    let dim = String(Client.player.level.dimension().location())
    if (repereDimension != dim) {
      // JourneyMap efface les repères non persistants lors d'un changement de dimension.
      repereDimension = dim
      reperesAffiches = {}
      reperesReprises = {}
      repereTours = 0
    }
    if (++repereTours < 240 || repereTours % 10) return
    Object.keys(reperesAttendus).forEach(but => {
      let vue = reperesAttendus[but]
      if (reperesAffiches[but] === vue || reperesReprises[but] > repereTours) return
      try {
        repereJourneyMap(but, vue)
        delete reperesReprises[but]
        if (vue) reperesAffiches[but] = vue
        else { delete reperesAffiches[but]; delete reperesAttendus[but] }
      } catch (err) {
        if (!reperesReprises[but]) console.error('[repères] ' + err)
        reperesReprises[but] = repereTours + 100
      }
    })
  })

  ClientEvents.loggedOut(() => {
    Object.keys(reperesAffiches).forEach(but => {
      try { repereJourneyMap(but, '') }
      catch (err) { console.error('[repères] retrait : ' + err) }
    })
    reperesAttendus = {}
    reperesAffiches = {}
    reperesReprises = {}
    repereTours = 0
    repereDimension = ''
  })
}

function repereJourneyMap(but, vue) {
  let api = Java.loadClass('journeymap.api.client.impl.ClientAPI').INSTANCE
  let id = 'creux_but_' + but
  api.removeAllWaypoints(id)
  if (!vue) return
  let r = JSON.parse(vue)
  let fabrique = Java.loadClass('journeymap.api.v2.common.waypoint.WaypointFactory')
  let pos = Java.loadClass('net.minecraft.core.BlockPos')
  let repere = fabrique['createClientWaypoint(java.lang.String,net.minecraft.core.BlockPos,java.lang.String,java.lang.String,boolean)'](
    id, new pos(r.x, r.y, r.z), r.nom, r.dim, false
  )
  repere.setColor(0xe4b34d)
  repere.setShowBeacon(true)
  api.addWaypoint(id, repere)
}
