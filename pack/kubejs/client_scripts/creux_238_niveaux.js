// priority: 900
// Les niveaux chez le client (D-132, D-140). Les autres scripts demandent à CREUX_NIVEAUX et ne lisent aucun message.
// Contrat : docs/technical/contrat-niveaux.md. Rien n'est dessiné ici.
const CREUX_NIVEAUX = (() => {
  let ouvert = false, max = 50, joueurs = {}, ennemis = {}, barre = null, montees = [], gains = [], monde = ''
  const appeler = (l, o) => l.forEach(f => { try { f(o) } catch (err) { console.error('[niveaux] ' + err) } })
  const vider = () => { ouvert = false; joueurs = {}; ennemis = {}; barre = null }
  // Un numéro d'entité ne vaut que dans son monde.
  const trier = () => { let m = Client.level ? String(Client.level.dimension) : ''; if (m != monde) { monde = m; ennemis = {} } }
  NetworkEvents.dataReceived('creux_niveau_joueurs', event => {
    let d = event.data
    if (!d.getBoolean('actif')) { vider(); return }
    ouvert = true; max = d.getInt('echelle')
    for (let i = 0; i < d.getInt('n'); i++) joueurs[String(d.getString('u' + i))] = { niveau: d.getInt('niv' + i), part: d.getInt('part' + i) / 1000, titre: String(d.getString('titre' + i)), couleur: d.getString('couleur' + i) ? (parseInt(String(d.getString('couleur' + i)), 16) | 0xff000000) : 0 }
  })
  NetworkEvents.dataReceived('creux_niveau_moi', event => {
    let d = event.data
    barre = { niveau: d.getInt('niveau'), xp: d.getInt('xp'), besoin: d.getInt('besoin') }
    barre.part = barre.besoin ? barre.xp / barre.besoin : 1
    if (d.getInt('gain')) appeler(gains, { gain: d.getInt('gain'), source: String(d.getString('source')) })
  })
  NetworkEvents.dataReceived('creux_niveau_monte', event => appeler(montees, { niveau: event.data.getInt('niveau'), vie: event.data.getInt('vie'), grand: event.data.getBoolean('grand'), details: String(event.data.getString('details')) }))
  NetworkEvents.dataReceived('creux_niveau_ennemis', event => {
    trier()
    let e = event.data.getIntArray('e')
    for (let i = 0; i + 3 < e.length; i += 4) ennemis[e[i]] = { niveau: e[i + 1], danger: e[i + 2], rang: e[i + 3] }
  })
  ClientEvents.loggedOut(vider)
  return {
    actif: () => ouvert,
    echelle: () => max,
    joueur: uuid => ouvert && joueurs[String(uuid)] || null,
    moi: () => ouvert && barre || null,
    ennemi: e => { trier(); return ouvert && ennemis[e.getId()] || null },
    montee: f => { montees.push(f) },
    gain: f => { gains.push(f) }
  }
})()
