// Grande carte du pays (touche N ou menu P) : 40 territoires, leur danger, les amis en direct, les repères et les zones de conquête.
// Fond et données : scripts/carte_pays.py. Amis et états : server_scripts/creux_234_carte.js.
// Tout se dessine en vrais points d'écran (la pose annule l'échelle d'interface) : net à toutes les échelles.
const GC = {
  zoomDepart: 4, zoomMax: 7,             // 1 = tout le pays ; on ouvre de près, sur le joueur
  cheval: 9.5,                           // blocs par seconde, mesuré en jeu avec un cheval ordinaire (vitesse 0,225)
  mots: ['Facile', 'Équipé', 'Dur', 'Très dur'],
  couleurs: [0xff78be64 | 0, 0xfff0c850 | 0, 0xffec8034 | 0, 0xfff06a60 | 0],
  dits: ['Monstres ordinaires.', 'Monstres un peu plus forts. Venez équipés.', 'Monstres bien plus forts et plus nombreux.', 'Monstres deux fois plus résistants. Venez à plusieurs.'],
  vents: ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'],
  amis: [0xff7fd4ff | 0, 0xffffb3ec | 0, 0xffb6ff9e | 0, 0xffffd27f | 0],
  zones: [0xffc39bff | 0, 0xfffff3c4 | 0, 0xff7fc4ff | 0], // bandes, affaiblie, à nous : jamais les couleurs du danger
  etats: ['Aux mains des bandes', 'Affaiblie', 'À nous'],
  fond: 0xff1e130e | 0, encre: 0xff1e130e | 0, craie: 0xfffffaee | 0,
  ville: [-43, -8922], bandeau: 21, volet: 150
}
const $GcEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen')
const $GcImage = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $GcAxe = Java.loadClass('com.mojang.math.Axis')
const GC_ICONES = $GcImage.parse('creux:textures/gui/pays/icones.png')
const GC_BLIT = 'blit(net.minecraft.resources.ResourceLocation,int,int,float,float,int,int,int,int)'

let gcDuMenu = false // ouverte depuis le menu P : on y revient
let gcEcran = null, gcToucheVue = null, gcErreurs = {}
let gcVue = null, gcBut = null           // { x, z, zoom } : au centre de la carte ; gcBut est la cible de l'animation
let gcAmis = [], gcAmisVus = {}, gcNoms = {}, gcZones = '', gcDemandeA = 0
let gcChoix = -1, gcPrise = null, gcBoutons = [], gcZoneDessus = -1
let gcImages = {}, gcPlaces = null, gcReperes = [], gcReperesA = 0, gcHachures = {}, gcLoin = null, gcTextes = {}

function gcGarde(nom, f) {
  try { return f() } catch (err) { if (!gcErreurs[nom]) { gcErreurs[nom] = true; console.error('[Carte] ' + nom + ' : ' + err) } }
}

// ---- Données ----
function gcTerritoire(x, z) {
  let c = CARTE_PAYS, i = Math.floor((x - c.gx) / c.pas), j = Math.floor((z - c.gz) / c.pas)
  if (i < 0 || j < 0 || i >= c.nx || j >= c.nz) return -1
  let l = c.lignes[j], n = 0
  for (let k = 0; k < l.length; k += 2) { n += l[k]; if (i < n) return l[k + 1] }
  return -1
}
function gcNom(k) { return CARTE_PAYS.terres[k].nom || gcNoms[k] || 'Nom inconnu' }
function gcJoueur() { let p = Client.player; return p && String(p.level.dimension) == 'minecraft:overworld' ? p : null }
// Du joueur au bord le plus proche du territoire : [blocs, cap en degrés, 0 au nord].
function gcVers(p, k) {
  let t = CARTE_PAYS.terres[k].t, mieux = Infinity, mx = 0, mz = 0, px = Number(p.x), pz = Number(p.z)
  for (let i = 0, j = t.length - 1; i < t.length; j = i++) {
    let ax = t[j][0], az = t[j][1], dx = t[i][0] - ax, dz = t[i][1] - az
    let u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)))
    let ex = ax + u * dx - px, ez = az + u * dz - pz, d = ex * ex + ez * ez
    if (d < mieux) { mieux = d; mx = ex; mz = ez }
  }
  return [Math.sqrt(mieux), mx, mz]
}
function gcDistance(dx, dz) {
  let d = Math.hypot(dx, dz), n = d < 1000 ? Math.round(d / 10) * 10 : Math.round(d / 100) * 100
  let vent = GC.vents[((Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) % 8) + 8) % 8]
  let min = Math.round(d / GC.cheval / 60)
  return [CREUX_UI.formatNombre(n) + ' blocs, ' + vent, min < 1 ? 'Moins d’une minute à cheval' : 'Environ ' + min + ' min à cheval']
}

NetworkEvents.dataReceived('creux_carte', e => gcGarde('paquet', () => {
  let v = JSON.parse(String(e.data.getString('vue'))), t = Date.now(), neufs = {}
  gcAmis = v.amis
  gcAmis.forEach(a => {
    if (a.loin) return
    let o = gcAmisVus[a.n]
    // Entre deux envois, l'ami glisse vers sa dernière position connue.
    neufs[a.n] = o && Math.hypot(o.x - a.x, o.z - a.z) < 400 ? { x: o.x, z: o.z, vx: a.x, vz: a.z } : { x: a.x, z: a.z, vx: a.x, vz: a.z }
  })
  gcAmisVus = neufs
  gcZones = String(v.zones)
  if (JSON.stringify(v.noms) != JSON.stringify(gcNoms)) gcNoms = v.noms
}))
// Repères de JourneyMap : ceux que tous partagent, et les siens.
function gcLireReperes() {
  gcReperesA = Date.now()
  gcReperes = []
  if (!Platform.isLoaded('journeymap')) return
  gcGarde('repères', () => {
    let l = Java.loadClass('journeymap.common.waypoint.WaypointStore').getInstance()['getAll()'](), o = []
    l.forEach(w => {
      if (o.length >= 60 || !w.isEnabled() || String(w.getPrimaryDimension()) != 'minecraft:overworld') return
      let nom = String(w.getName()), mort = /^Mort\b/.test(nom)
      o.push({ nom: mort ? 'Mort' : CREUX_UI.tronquer(nom, 110), x: Number(w.getX()), z: Number(w.getZ()), c: mort ? CREUX_UI.C.ROUGE_CLAIR : (Number(w.getColor()) | 0xff000000) | 0, commun: !!w.isServerScoped(), mort: mort })
    })
    gcReperes = o
  })
}

// ---- Ouvrir, fermer ----
function gcTouche() {
  if (!gcToucheVue) Client.options.keyMappings.forEach(k => {
    let nom = String(k.getName())
    if (nom == 'key.kubejs.carte_pays') gcToucheVue = k
    // JourneyMap prend aussi N en plein jeu pour sa liste de repères. On la limite à ses propres écrans : N y marche toujours,
    // et les réglages du joueur ne changent pas.
    if (nom == 'key.journeymap.fullscreen_waypoints') gcGarde('touche', () => k.setKeyConflictContext(Java.loadClass('net.neoforged.neoforge.client.settings.KeyConflictContext').GUI))
  })
  return gcToucheVue
}
function gcOuvert() { return !!gcEcran && Client.screen == gcEcran }
// direct : depuis un autre écran, qu'elle remplace sans repasser par le jeu.
function gcOuvrir(direct, menu) {
  if ((Client.screen && direct !== true) || !Client.player || typeof CREUX_UI == 'undefined' || typeof CARTE_PAYS == 'undefined') return false
  let p = gcJoueur(), x = p ? Number(p.x) : GC.ville[0], z = p ? Number(p.z) : GC.ville[1]
  gcBut = gcSur(x, z, GC.zoomDepart)
  gcVue = { x: gcBut.x, z: gcBut.z, zoom: CREUX_UI.estReduit() ? GC.zoomDepart : GC.zoomDepart * 0.8 }
  gcDuMenu = menu === true && typeof psOuvrir == 'function'
  gcChoix = -1; gcPrise = null; gcPlaces = null; gcBoutons = []; gcZoneDessus = -1
  gcLireReperes()
  gcEcran = new $GcEcran(() => Client.setScreen(null), Text.of(''), Text.of(''), Text.of(''), true)
  Client.setScreen(gcEcran)
  CREUX_UI.son('ouvrir')
  gcDemander()
  return true
}
function gcFermer() {
  if (!gcOuvert()) return
  CREUX_UI.son('fermer')
  Client.setScreen(null)
}
// Un pas en arrière (Échap, bouton Retour). Avec le mod creux_ecrans, c'est lui qui ramène à l'écran d'avant et dessine le bouton.
const GC_MOD_RETOUR = Platform.isLoaded('creux_ecrans')
function gcRevenir() {
  let menu = gcDuMenu && !GC_MOD_RETOUR
  gcFermer()
  if (menu) psOuvrir()
}
// Le menu P ouvre la carte par CREUX_UI.entrees.carte().
if (typeof CREUX_UI != 'undefined') { CREUX_UI.entrees = CREUX_UI.entrees || {}; CREUX_UI.entrees.carte = () => gcOuvrir(true, true) }
function gcDemander() { gcDemandeA = Date.now(); Client.player.sendData('creux_carte_demande', {}) }
// Fermée, la carte rend la mémoire de ses images les plus fines.
function gcRanger() {
  gcEcran = null; gcPlaces = null; gcTextes = {}
  Object.keys(gcImages).forEach(cle => { if (cle.charAt(0) == '2') { gcGarde('ranger', () => Client.textureManager.release(gcImages[cle])); delete gcImages[cle] } })
}
ClientEvents.tick(() => {
  if (!Client.player) { gcEcran = null; gcAmis = []; gcAmisVus = {}; gcNoms = {}; gcCalquesFaits = ''; gcArrivee = 0; gcMiniLieu = null; return }
  if (!gcArrivee) gcArrivee = Date.now()
  gcCalques()
  gcMiniSuivre()
  let touche = gcTouche(), appui = false
  while (touche && touche.consumeClick()) appui = true
  if (appui) gcGarde('ouvrir', gcOuvrir)
  if (gcOuvert()) {
    if (Date.now() - gcDemandeA > 500) gcDemander()
    if (Date.now() - gcReperesA > 2000) gcLireReperes()
  } else if (gcEcran) gcRanger()
})

// Vue de près sur un point. Au bord du pays, il est décalé vers le bord de l'écran : l'espace sert au pays, pas au vide.
function gcSur(x, z, zoom) {
  let c = gcCadre(), cz = CARTE_PAYS.z0 + CARTE_PAYS.cote / 2, d = Math.hypot(x, z - cz) || 1
  let part = 0.27 * c.H / (c.base * zoom) * Math.min(1, d / 25000)
  return { x: x - x / d * part, z: z - (z - cz) / d * part, zoom: zoom }
}

// ---- Géométrie : points d'écran ----
function gcCadre() {
  let f = Client.window, L = Number(f.getWidth()), H = Number(f.getHeight()), ech = Number(f.getGuiScale())
  let u = Math.max(1, Math.min(ech, Math.floor(L / 560), Math.floor(H / 250)))
  let gauche = (GC.volet + 14) * u, haut = GC.bandeau * u
  // Tout le pays tient entre le volet et le bord ; les textes de la carte suivent la taille de la fenêtre.
  return { L: L, H: H, ech: ech, u: u, cx: (gauche + L) / 2, cz: (haut + H) / 2, base: Math.min(H - haut, L - gauche) * 0.985 / 50000, k: H < 600 ? 1 : Math.max(2, Math.round(H / 500)) }
}
function gcEchelle(c, v) { return c.base * v.zoom }
function gcX(c, e, x) { return c.cx + (x - gcVue.x) * e }
function gcZ(c, e, z) { return c.cz + (z - gcVue.z) * e }
function gcSouris(c) { let m = Client.mouseHandler, r = c.L / Math.max(1, Number(Client.window.getScreenWidth())); return [Number(m.xpos()) * r, Number(m.ypos()) * r] }
function gcBorner(b) {
  b.zoom = Math.max(1, Math.min(GC.zoomMax, b.zoom))
  let cz = CARTE_PAYS.z0 + CARTE_PAYS.cote / 2, d = Math.hypot(b.x, b.z - cz)
  // Au plus loin, le pays reste au milieu ; de près, on va jusqu'au bord.
  let libre = 25000 * Math.min(1, (b.zoom - 1) / 0.6)
  if (d > libre) { b.x *= libre / d; b.z = cz + (b.z - cz) * libre / d }
}
function gcSurVolet(c, m) { return m[1] < GC.bandeau * c.u || (m[0] < (GC.volet + 8) * c.u && gcBoutons.some(b => b.plein && m[1] >= b.y * c.u && m[1] < (b.y + b.h) * c.u)) }

// Une étiquette qui toucherait le bandeau, une fiche ou un bouton ne se dessine pas.
function gcCachee(c, x1, y1, x2, y2) {
  if (y1 < GC.bandeau * c.u) return true
  return gcBoutons.some(b => b.plein && x1 < (b.x + b.l + 2) * c.u && x2 > (b.x - 2) * c.u && y1 < (b.y + b.h + 2) * c.u && y2 > (b.y - 2) * c.u)
}

// ---- Dessin de base ----
function gcRemp(g, x1, y1, x2, y2, c) { g.fill(Math.round(x1) | 0, Math.round(y1) | 0, Math.round(x2) | 0, Math.round(y2) | 0, c | 0) }
function gcAvec(g, x, y, ech, f) {
  let p = g.pose()
  p.pushPose()
  try { CREUX_UI.poseTranslater(p, x, y, 0); CREUX_UI.poseEchelle(p, ech, ech, 1); f() } finally { p.popPose() }
}
function gcCouleur(g, c) { let n = c | 0; g.setColor(((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255, 1) }
// Une case de la planche d'icônes, centrée, agrandie k fois.
function gcIcone(g, u, v, l, h, x, y, k, couleur, cap) {
  let p = g.pose()
  p.pushPose()
  try {
    CREUX_UI.poseTranslater(p, Math.round(x), Math.round(y), 0)
    if (cap !== undefined) p.mulPose($GcAxe.ZP.rotationDegrees(Number(cap)))
    CREUX_UI.poseEchelle(p, k, k, 1)
    CREUX_UI.poseTranslater(p, -l / 2, -h / 2, 0)
    if (couleur !== undefined) gcCouleur(g, couleur)
    g[GC_BLIT](GC_ICONES, 0, 0, u, v, l | 0, h | 0, 128, 64)
    if (couleur !== undefined) g.setColor(1, 1, 1, 1)
  } finally { p.popPose() }
}
function gcCranes(g, d, x, y, k, couleur) { if (d) gcIcone(g, 0, 16 * (d - 1), 1 + 8 * d, 9, x, y, k, couleur); else gcIcone(g, 32, 0, 9, 9, x, y, k, couleur === undefined ? GC.couleurs[0] : couleur) }
// Texte clair cerné de sombre, lisible sur tous les fonds, en un seul appel du jeu.
function gcEcrire(g, t, x, y, k, couleur) {
  let s = gcTextes[t] || (gcTextes[t] = Text.of(t).getVisualOrderText())
  gcAvec(g, Math.round(x), Math.round(y), k, () => {
    Client.font.drawInBatch8xOutline(s, 0, 0, (couleur === undefined ? GC.craie : couleur) | 0, GC.encre, g.pose().last().pose(), g.bufferSource(), 15728880)
  })
}
function gcNommer(g, c, t, x, y, k, couleur) { if (!gcCachee(c, x, y, x + CREUX_UI.largeurTexte(t) * k, y + 9 * k)) gcEcrire(g, t, x, y, k, couleur) }
function gcTrait(g, x1, y1, x2, y2, ep, couleur, tiret) {
  let l = Math.hypot(x2 - x1, y2 - y1)
  if (l < 0.5) return
  let p = g.pose(), n = couleur | 0
  p.pushPose()
  CREUX_UI.poseTranslater(p, x1, y1, 0)
  p.mulPose($GcAxe.ZP.rotationDegrees(Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI))
  let a = Math.floor(ep / 2)
  if (!tiret) g.fill(-a | 0, -a | 0, Math.ceil(l + a) | 0, (ep - a) | 0, n)
  else for (let i = 0; i < l; i += tiret * 1.7) g.fill(i | 0, -a | 0, Math.min(l, i + tiret) | 0, (ep - a) | 0, n)
  p.popPose()
}
function gcTour(g, c, e, t, ep, couleur, tiret) {
  for (let i = 0, j = t.length - 1; i < t.length; j = i++) {
    let x1 = gcX(c, e, t[j][0]), y1 = gcZ(c, e, t[j][1]), x2 = gcX(c, e, t[i][0]), y2 = gcZ(c, e, t[i][1])
    if (Math.max(x1, x2) < 0 || Math.max(y1, y2) < 0 || Math.min(x1, x2) > c.L || Math.min(y1, y2) > c.H) continue
    gcTrait(g, x1, y1, x2, y2, ep, couleur, tiret)
  }
}

// ---- Le fond : une image par carreau, trois finesses. Au plus un chargement par image affichée, pour ne jamais figer. ----
let gcCharge = false
function gcImage(cle) {
  if (gcImages[cle]) return gcImages[cle]
  if (gcCharge) return null
  gcCharge = true
  return gcImages[cle] = $GcImage.parse('creux:textures/gui/pays/' + cle + '.png')
}
// (ox, oz) : place à l'écran du coin nord-ouest du pays ; e : points par bloc ; x1..y2 : la fenêtre visible.
function gcFond(g, niveau, ox, oz, e, x1, y1, x2, y2) {
  let n = 1 << niveau, cote = CARTE_PAYS.cote / n * e
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let x = ox + i * cote, y = oz + j * cote
    if (x > x2 || y > y2 || x + cote < x1 || y + cote < y1) continue
    let im = gcImage(niveau + '_' + i + '_' + j)
    if (im) gcAvec(g, x, y, cote / 1024, () => g[GC_BLIT](im, 0, 0, 0, 0, 1024, 1024, 1024, 1024))
  }
}

// ---- Les étiquettes s'écartent d'elles-mêmes ----
function gcDecoupes(nom) {
  let m = nom.split(' '), o = [[nom]]
  for (let i = 1; i < m.length; i++) o.push([m.slice(0, i).join(' '), m.slice(i).join(' ')])
  return o
}
// Places en points, relatives au bloc (0, 0) : se déplacer sur la carte ne change rien, seul le zoom les refait.
function gcPlacer(c, e) {
  let pris = [], o = { e: e, a: Date.now(), k: c.k + (gcVue.zoom >= 3 && (c.H < 600 || c.H > 900) ? 1 : 0), terres: [], joueurs: [], zones: [], reperes: [] }, k = o.k, M = CREUX_UI.largeurTexte
  let libre = (x1, y1, x2, y2) => { for (let i = 0; i < pris.length; i++) { let b = pris[i]; if (x1 < b[2] && x2 > b[0] && y1 < b[3] && y2 > b[1]) return false } return true }
  let autour = (x, y, r, l, h) => [[x - l / 2, y + r], [x - l / 2, y - r - h], [x + r, y - h / 2], [x - r - l, y - h / 2]]
  pris.push([GC.ville[0] * e - 6 * k, GC.ville[1] * e - 6 * k, GC.ville[0] * e + 6 * k, GC.ville[1] * e + 6 * k])
  let gens = [], p = gcJoueur()
  if (p) gens.push({ n: 'Vous', x: Number(p.x), z: Number(p.z) })
  gcAmis.forEach(a => { if (!a.loin && gcAmisVus[a.n]) gens.push({ n: a.n, x: gcAmisVus[a.n].x, z: gcAmisVus[a.n].z }) })
  gens.forEach(a => pris.push([a.x * e - 5 * k, a.z * e - 5 * k, a.x * e + 5 * k, a.z * e + 5 * k]))
  gens.forEach(a => {
    let l = M(a.n) * k, h = 9 * k, q = autour(a.x * e, a.z * e, 6 * k, l, h), ici = q.filter(v => libre(v[0], v[1], v[0] + l, v[1] + h))[0] || q[0]
    o.joueurs.push({ n: a.n, dx: ici[0] - a.x * e, dy: ici[1] - a.z * e })
    pris.push([ici[0] - k, ici[1], ici[0] + l + k, ici[1] + h])
  })
  if (gcVue.zoom >= 2 && typeof cqPays != 'undefined' && cqPays) cqPays.contours.forEach((t, i) => {
    let sx = 0, sz = 0
    t.forEach(v => { sx += v[0]; sz += v[1] })
    let nom = cqPays.noms[i], l = (M(nom) + 13) * k, h = 11 * k, X = sx / t.length * e, Y = sz / t.length * e, mieux = null
    for (let dy = 0; dy < 9 && !mieux; dy++) [0, 1, -1, 2, -2].forEach(dx => {
      let y = Y - h / 2 + (dy % 2 ? 1 : -1) * Math.ceil(dy / 2) * 6 * k, x = X - l / 2 + dx * 12 * k
      if (!mieux && libre(x, y, x + l, y + h)) mieux = [x, y]
    })
    if (!mieux) mieux = [X - l / 2, Y - h / 2]
    o.zones.push({ i: i, nom: nom, x: mieux[0], y: mieux[1], l: l, h: h })
    pris.push([mieux[0] - 2 * k, mieux[1] - k, mieux[0] + l + 2 * k, mieux[1] + h + k])
  })
  // Les petits territoires choisissent d'abord : ce sont ceux qui ont le moins de place.
  let ordre = CARTE_PAYS.terres.map((t, i) => i).sort((a, b) => CARTE_PAYS.terres[a].r - CARTE_PAYS.terres[b].r)
  ordre.forEach(i => {
    let t = CARTE_PAYS.terres[i], X = t.c[0] * e, Y = t.c[1] * e, R = t.r * e, mieux = null, cout = Infinity
    gcDecoupes(gcNom(i)).forEach(lignes => {
      let l = 0
      lignes.forEach(s => { l = Math.max(l, M(s) * k) })
      let h = (lignes.length * 9 + 9) * k
      for (let a = 0; a < 25; a++) {
        let dx = [0, 0.45, -0.45, 0.9, -0.9][a % 5] * R, dy = [0, 0.4, -0.4, 0.8, -0.8][Math.floor(a / 5)] * R
        let n = Math.hypot(dx, dy) * 0.9 + Math.max(0, l / 2 + Math.abs(dx) - R * 1.15) * 1.4 + Math.max(0, h / 2 + Math.abs(dy) - R * 1.1) * 1.4 + (lignes.length - 1) * 2 * k
        if (n >= cout) continue
        let x = X + dx - l / 2, y = Y + dy - h / 2
        if (libre(x - k, y, x + l + k, y + h)) { cout = n; mieux = { i: i, lignes: lignes, x: X + dx, y: y, l: l, h: h } }
      }
    })
    if (!mieux) { // plus de place : les crânes seuls, le nom vient au survol
      let l = 9 * Math.max(1, t.d) * k, h = 9 * k
      for (let a = 0; a < 25 && !mieux; a++) {
        let x = X + [0, 0.35, -0.35, 0.7, -0.7][a % 5] * R, y = Y - h / 2 + [0, 0.35, -0.35, 0.7, -0.7][Math.floor(a / 5)] * R
        if (libre(x - l / 2, y, x + l / 2, y + h)) mieux = { i: i, lignes: [], x: x, y: y, l: l, h: h }
      }
      if (!mieux) return
    }
    o.terres.push(mieux)
    pris.push([mieux.x - mieux.l / 2 - k, mieux.y, mieux.x + mieux.l / 2 + k, mieux.y + mieux.h])
  })
  gcReperes.forEach((r, i) => {
    let X = r.x * e, Y = r.z * e, l = M(r.nom) * k, h = 9 * k
    let ici = autour(X, Y, 5 * k, l, h).filter(v => libre(v[0], v[1], v[0] + l, v[1] + h))[0]
    if (!ici || (!r.commun && gcVue.zoom < 2.5)) return
    o.reperes.push({ i: i, dx: ici[0] - X, dy: ici[1] - Y })
    pris.push([ici[0], ici[1], ici[0] + l, ici[1] + h])
  })
  return o
}

// ---- Zones de conquête : hachures et drapeau ----
function gcHachurer(i, t, e) {
  let h = gcHachures[i]
  if (h && h.e == e) return h.l
  let r = Math.SQRT1_2, q = t.map(v => [(v[0] + v[1]) * e * r, (v[1] - v[0]) * e * r]), l = [], bas = Infinity, haut = -Infinity
  q.forEach(v => { bas = Math.min(bas, v[1]); haut = Math.max(haut, v[1]) })
  for (let y = Math.ceil(bas / 12) * 12; y < haut; y += 12) {
    let c = []
    for (let a = 0, b = q.length - 1; a < q.length; b = a++) if ((q[a][1] > y) != (q[b][1] > y)) c.push(q[a][0] + (y - q[a][1]) * (q[b][0] - q[a][0]) / (q[b][1] - q[a][1]))
    c.sort((s, u) => s - u)
    for (let k = 0; k + 1 < c.length; k += 2) l.push([Math.round(c[k]), y, Math.round(c[k + 1])])
  }
  gcHachures[i] = { e: e, l: l }
  return l
}
function gcDessinerZones(g, c, e) {
  if (typeof cqPays == 'undefined' || !cqPays || !gcZones || gcVue.zoom < 2) return
  let p = g.pose()
  cqPays.contours.forEach((t, i) => {
    let coul = GC.zones[Number(gcZones.charAt(i)) || 0], pale = CREUX_UI.alpha(coul, gcZoneDessus == i ? 0.95 : 0.7)
    p.pushPose()
    CREUX_UI.poseTranslater(p, gcX(c, e, 0), gcZ(c, e, 0), 0)
    p.mulPose($GcAxe.ZP.rotationDegrees(45))
    gcHachurer(i, t, e).forEach(h => g.fill(h[0] | 0, h[1] | 0, h[2] | 0, (h[1] + 2) | 0, pale))
    p.popPose()
    gcTour(g, c, e, t, c.k + 3, GC.encre)
    gcTour(g, c, e, t, c.k + 1, coul)
  })
}

// ---- La carte ----
function gcDessinerCarte(g, c, m) {
  let ui = CREUX_UI, dt = ui.dt('gc'), survol = !gcSurVolet(c, m)
  gcCharge = false
  if (gcPrise) {
    let e = gcEchelle(c, gcVue)
    if (Math.hypot(m[0] - gcPrise.x0, m[1] - gcPrise.y0) > 4) gcPrise.bouge = true
    if (gcPrise.bouge) { gcBut.x -= (m[0] - gcPrise.x) / e; gcBut.z -= (m[1] - gcPrise.y) / e; gcBorner(gcBut); gcVue.x = gcBut.x; gcVue.z = gcBut.z }
    gcPrise.x = m[0]; gcPrise.y = m[1]
  }
  // Le point sous la souris reste sous la souris pendant le zoom.
  let avant = gcVue.zoom, zoom = Math.exp(ui.lissage(Math.log(avant), Math.log(gcBut.zoom), 55, dt))
  if (Math.abs(zoom - gcBut.zoom) < 0.002) zoom = gcBut.zoom
  let part = Math.abs(gcBut.zoom - avant) > 1e-6 ? (1 / avant - 1 / zoom) / (1 / avant - 1 / gcBut.zoom) : -1
  gcVue.zoom = zoom
  ;['x', 'z'].forEach(a => { gcVue[a] = part >= 0 ? gcVue[a] + (gcBut[a] - gcVue[a]) * Math.min(1, part) : ui.lissage(gcVue[a], gcBut[a], 60, dt) })
  gcAmis.forEach(a => { let v = gcAmisVus[a.n]; if (v) { v.x = ui.lissage(v.x, v.vx, 220, dt); v.z = ui.lissage(v.z, v.vz, 220, dt) } })

  let e = gcEchelle(c, gcVue), ox = gcX(c, e, CARTE_PAYS.x0), oz = gcZ(c, e, CARTE_PAYS.z0), taille = CARTE_PAYS.cote * e
  gcRemp(g, 0, 0, c.L, c.H, GC.fond)
  let niveau = taille <= 1250 ? 0 : taille <= 2500 ? 1 : 2
  // La finesse d'en dessous reste dessous tant qu'un carreau manque.
  for (let n = 0; n <= niveau; n++) {
    let complet = true
    if (n < niveau) for (let i = 0; i < (1 << niveau) && complet; i++) for (let j = 0; j < (1 << niveau); j++) {
      let t = taille / (1 << niveau), x = ox + i * t, y = oz + j * t
      if (x < c.L && y < c.H && x + t > 0 && y + t > 0 && !gcImages[niveau + '_' + i + '_' + j]) { complet = false; break }
    }
    if (n == niveau || !complet) gcFond(g, n, ox, oz, e, 0, 0, c.L, c.H)
  }

  if (!gcPlaces || (gcPlaces.e != e && Date.now() - gcPlaces.a > 90) || Date.now() - gcPlaces.a > 700) gcPlaces = gcPlacer(c, e)
  let P = gcPlaces, k = P.k, r = e / P.e
  gcZoneDessus = -1
  // De (points relatifs au bloc 0,0) vers l'écran ; r suit un zoom en cours.
  let X = x => gcX(c, e, 0) + x * r, Y = y => gcZ(c, e, 0) + y * r
  if (survol && !(gcPrise && gcPrise.bouge)) P.zones.forEach(z => { let x = X(z.x), y = Y(z.y); if (m[0] >= x && m[1] >= y && m[0] < x + z.l && m[1] < y + z.h) gcZoneDessus = z.i })
  let dessus = survol && gcZoneDessus < 0 ? gcTerritoire(gcVue.x + (m[0] - c.cx) / e, gcVue.z + (m[1] - c.cz) / e) : -1
  gcDessinerZones(g, c, e)
  if (dessus >= 0 && dessus != gcChoix) gcTour(g, c, e, CARTE_PAYS.terres[dessus].t, c.k + 1, 0xb0fff6dc | 0)
  if (gcChoix >= 0) { gcTour(g, c, e, CARTE_PAYS.terres[gcChoix].t, c.k + 4, GC.encre); gcTour(g, c, e, CARTE_PAYS.terres[gcChoix].t, c.k + 2, 0xffffeba8 | 0) }

  P.terres.forEach(t => {
    let x = X(t.x), y = Y(t.y), d = CARTE_PAYS.terres[t.i].d
    if (x + t.l < 0 || x - t.l > c.L || y + t.h < 0 || y > c.H || gcCachee(c, x - t.l / 2, y, x + t.l / 2, y + t.h)) return
    t.lignes.forEach((s, i) => gcEcrire(g, s, x - CREUX_UI.largeurTexte(s) * k / 2, y + i * 9 * k, k, t.i == gcChoix || t.i == dessus ? 0xffffeba8 | 0 : undefined))
    gcCranes(g, d, x, y + (t.lignes.length * 9 + 4) * k, k)
  })
  P.zones.forEach(z => {
    let x = X(z.x), y = Y(z.y), coul = GC.zones[Number(gcZones.charAt(z.i)) || 0]
    if (gcCachee(c, x - 2 * k, y - k, x + z.l + 2 * k, y + z.h + k)) return
    gcRemp(g, x - 2 * k, y - k, x + z.l + 2 * k, y + z.h + k, gcZoneDessus == z.i ? 0xff39231b | 0 : 0xd81e130e | 0)
    gcRemp(g, x - 2 * k, y + z.h, x + z.l + 2 * k, y + z.h + k, coul)
    gcIcone(g, 80, 0, 11, 10, x + 5.5 * k, y + 5 * k, k, coul)
    gcEcrire(g, z.nom, x + 13 * k, y + 1.5 * k, k, coul)
  })
  gcReperes.forEach(w => { let x = gcX(c, e, w.x), y = gcZ(c, e, w.z); if (x > -20 && y > -20 && x < c.L + 20 && y < c.H + 20) gcIcone(g, 96, 0, 9, 9, x, y, w.commun ? k : Math.max(1, k - 1), w.c) })
  P.reperes.forEach(q => { let w = gcReperes[q.i]; if (w) gcNommer(g, c, w.nom, gcX(c, e, w.x) + q.dx, gcZ(c, e, w.z) + q.dy, k, w.mort ? w.c : undefined) })
  gcIcone(g, 48, 0, 11, 10, gcX(c, e, GC.ville[0]), gcZ(c, e, GC.ville[1]), k + 1, 0xffffeba8 | 0)
  let nomDe = {}
  P.joueurs.forEach(j => { nomDe[j.n] = j })
  gcAmis.forEach((a, i) => {
    let v = gcAmisVus[a.n]
    if (a.loin || !v) return
    let x = gcX(c, e, v.x), y = gcZ(c, e, v.z), coul = GC.amis[i % GC.amis.length], j = nomDe[a.n]
    gcIcone(g, 64, 0, 11, 11, x, y, k, coul, a.a + 180)
    if (j) gcNommer(g, c, a.n, x + j.dx, y + j.dy, k, coul)
  })
  let p = gcJoueur()
  if (p) {
    let x = gcX(c, e, Number(p.x)), y = gcZ(c, e, Number(p.z))
    gcIcone(g, 64, 0, 11, 11, x, y, k + 1, 0xffffffff | 0, Number(p.yaw) + 180)
    if (nomDe.Vous) gcNommer(g, c, 'Vous', x + nomDe.Vous.dx, y + nomDe.Vous.dy, k, 0xffffffff | 0)
  }
  return dessus
}

// ---- Bandeau et volet, en unités de c.u points ----
function gcBouton(g, m, id, x, y, l, h, texte, agir, style) {
  let sur = m[0] >= x && m[1] >= y && m[0] < x + l && m[1] < y + h
  CREUX_UI.bouton(g, id, x, y, l, h, texte, { survol: sur, alpha: 1, style: style || 'sombre' })
  gcBoutons.push({ id: id, x: x, y: y, l: l, h: h, agir: agir, plein: true })
}
function gcPanneau(g, x, y, l, h, accent) { CREUX_UI.cadreHud(g, x, y, l, h, { accent: accent, fond: 0xf01a130e | 0, lisere: false }); gcBoutons.push({ x: x, y: y, l: l, h: h, plein: true }) }
function gcDessinerHabillage(g, c, m0, dessus) {
  let ui = CREUX_UI, C = ui.C, L = c.L / c.u, H = c.H / c.u, m = [m0[0] / c.u, m0[1] / c.u], vol = GC.volet, p = gcJoueur()
  gcBoutons = []
  // Bandeau : titre, légende, fermer
  ui.relief(g, 0, 0, L + 1, GC.bandeau, C.BOIS, C.BOIS_CLAIR, C.BOIS_SOMBRE, C.NOIR)
  ui.ecrire(g, 'Le pays', 10, 7, C.PAPIER_CLAIR, true)
  let larg = 0
  for (let i = 0; i < 4; i++) larg += 34 + 8 * Math.max(1, i) + ui.largeurTexte(GC.mots[i])
  let x = Math.max(60, Math.min((vol + 14 + L - larg) / 2, L - 24 - larg))
  for (let i = 0; i < 4; i++) {
    ui.relief(g, x, 5, 14, 11, [0xff68a658 | 0, 0xffe8be46 | 0, 0xffdb7028 | 0, 0xff9e262c | 0][i], GC.couleurs[i], C.NOIR, C.NOIR)
    let n = 8 * Math.max(1, i)
    gcCranes(g, i, x + 18 + n / 2, 10, 1, i ? 0xffffffff | 0 : undefined)
    ui.ecrire(g, GC.mots[i], x + 22 + n, 7, C.CRAIE, true)
    x += 34 + n + ui.largeurTexte(GC.mots[i])
  }
  gcBouton(g, m, 'gc_fermer', L - 20, 3, 15, 15, '×', () => gcFermer())

  // Fiche : la zone ou le territoire survolé, sinon le choisi, sinon celui où l'on est
  let k = dessus >= 0 ? dessus : gcChoix >= 0 ? gcChoix : p ? gcTerritoire(Number(p.x), Number(p.z)) : -1, y = GC.bandeau + 7
  let lignes = [], accent = C.LAITON, titre = '', dit = -1
  let ajouter = (t, coul, saut) => ui.decouperLignes(t, vol - 18, 3).forEach((s, i) => lignes.push({ t: s, c: coul, s: i ? 0 : saut || 0 }))
  if (gcZoneDessus >= 0) {
    let etat = Number(gcZones.charAt(gcZoneDessus)) || 0
    titre = cqPays.noms[gcZoneDessus]; accent = GC.zones[etat]
    ajouter('Zone à prendre', C.CRAIE, 0); ajouter(GC.etats[etat], accent, 0); ajouter('Cliquez pour voir les objectifs.', C.CRAIE_DOUCE, 4)
  } else if (k >= 0) {
    let t = CARTE_PAYS.terres[k]
    titre = gcNom(k); accent = GC.couleurs[t.d]; dit = t.d
    if (p) {
      if (gcTerritoire(Number(p.x), Number(p.z)) == k) ajouter('Vous y êtes', C.CRAIE, 0)
      else {
        if (!gcLoin || gcLoin.k != k || Date.now() - gcLoin.a > 400) { let v = gcVers(p, k); gcLoin = { k: k, a: Date.now(), l: gcDistance(v[1], v[2]) } }
        ajouter(gcLoin.l[0], C.CRAIE, 0); ajouter(gcLoin.l[1], C.CRAIE_DOUCE, 0)
      }
    }
    ajouter(t.p || 'Personne n’en est revenu pour le raconter.', C.CRAIE, 4)
    ajouter(GC.dits[t.d], C.CRAIE_DOUCE, 4)
  } else { titre = 'Hors du pays'; ajouter('Votre position n’est pas sur cette carte.', C.CRAIE_DOUCE, 0) }
  let titres = ui.decouperLignes(titre, vol - 18, 2), h = 12 + titres.length * 10 + (dit >= 0 ? 13 : 2)
  lignes.forEach(l => { h += 10 + l.s })
  gcPanneau(g, 7, y, vol, h, accent)
  let ty = y + 8
  titres.forEach(s => { ui.ecrire(g, s, 16, ty, C.OR_VIF, true); ty += 10 })
  if (dit >= 0) {
    let n = 8 * Math.max(1, dit)
    gcCranes(g, dit, 16 + n / 2, ty + 4, 1, accent)
    ui.ecrire(g, GC.mots[dit], 21 + n, ty + 1, accent, true)
    ty += 13
  } else ty += 2
  lignes.forEach(l => { ty += l.s; ui.ecrire(g, l.t, 16, ty, l.c, false); ty += 10 })
  y += h + 6

  // Amis : un clic centre la carte sur eux
  if (gcAmis.length) {
    let nb = Math.min(gcAmis.length, 4)
    gcPanneau(g, 7, y, vol, 10 + nb * 13, C.LAITON)
    for (let i = 0; i < nb; i++) {
      let a = gcAmis[i], ly = y + 6 + i * 13, coul = GC.amis[i % GC.amis.length], sur = !a.loin && m[0] >= 10 && m[0] < vol + 4 && m[1] >= ly - 2 && m[1] < ly + 11
      if (sur) ui.remp(g, 10, ly - 2, vol + 4, ly + 11, 0x40ffeba8 | 0)
      gcIcone(g, 64, 0, 11, 11, 19, ly + 4, 1, coul, 0)
      let droite = a.loin ? 'ailleurs' : p ? ui.formatNombre(Math.round(Math.hypot(a.x - Number(p.x), a.z - Number(p.z)) / 10) * 10) + ' blocs' : ''
      ui.ecrire(g, ui.tronquer(a.n, vol - 34 - ui.largeurTexte(droite)), 28, ly, coul, true)
      ui.ecrire(g, droite, vol + 1 - ui.largeurTexte(droite), ly, C.CRAIE_DOUCE, false)
      if (!a.loin) gcBoutons.push({ id: 'gc_ami' + i, x: 10, y: ly - 2, l: vol - 6, h: 13, agir: () => { gcBut = gcSur(a.x, a.z, Math.max(gcBut.zoom, GC.zoomDepart)); gcBorner(gcBut) } })
    }
  }

  // Retour, au même endroit et du même dessin que celui de creux_ecrans (style « L'atelier ») ; U est son unité.
  let U = Math.min(c.L / 640, c.H / 360) / c.u, rx = 18 * U, rh = 18, ry = H - 30 * U + (20 * U - rh) / 2
  let mot = gcDuMenu ? 'Retour au menu' : 'Fermer', tl = ui.largeurTexte('Échap') + 8, rl = tl + ui.largeurTexte(mot) + 17
  let sur = m[0] >= rx && m[1] >= ry && m[0] < rx + rl && m[1] < ry + rh
  if (!GC_MOD_RETOUR) {
    ui.remp(g, rx, ry, rx + rl, ry + rh, sur ? 0xfff1e5cb | 0 : 0xf21c130e | 0)
    ui.contour(g, rx + 4, ry + 3, tl, rh - 6, sur ? 0xff6b4826 | 0 : 0xff8a6a43 | 0)
    ui.ecrire(g, 'Échap', rx + 8, ry + 5, sur ? 0xff291c15 | 0 : 0xffe3cda4 | 0, false)
    ui.ecrire(g, mot, rx + tl + 10, ry + 5, sur ? 0xff291c15 | 0 : 0xffd8c5a2 | 0, false)
  }
  gcBoutons.push({ id: 'gc_retour', x: rx, y: ry, l: rl, h: rh, agir: GC_MOD_RETOUR ? null : gcRevenir, plein: true })
  // Boutons, au-dessus du Retour
  let by = H - 34 * U - 18, tout = gcBut.zoom > 1.3
  let aJm = Platform.isLoaded('journeymap'), aCq = typeof cqOuvrir == 'function' && typeof cqPays != 'undefined' && !!cqPays
  if (aJm) { gcBouton(g, m, 'gc_jm', 7, by, vol, 18, 'Carte des lieux explorés', gcOuvrirExploree); by -= 22 }
  if (aCq) { gcBouton(g, m, 'gc_cq', 7, by, vol, 18, 'Zones à prendre', () => cqOuvrir(-1, true)); by -= 22 }
  gcBouton(g, m, 'gc_tout', 7, by, vol, 18, tout ? 'Voir tout le pays' : 'Revenir sur moi', gcBasculer, 'laiton')
}
function gcBasculer() {
  let p = gcJoueur(), tout = gcBut.zoom > 1.3
  gcBut = tout || !p ? { x: 0, z: CARTE_PAYS.z0 + CARTE_PAYS.cote / 2, zoom: tout ? 1 : GC.zoomDepart } : gcSur(Number(p.x), Number(p.z), GC.zoomDepart)
  gcBorner(gcBut)
}
// getOrOpenFullscreenMap refuse de s'ouvrir par-dessus un autre écran.
function gcOuvrirExploree() { Java.loadClass('journeymap.client.ui.UIManager').INSTANCE.open(Java.loadClass('journeymap.client.ui.fullscreen.Fullscreen')) }

function gcDessiner(g) {
  let c = gcCadre(), m = gcSouris(c), dessus = -1
  gcAvec(g, 0, 0, 1 / c.ech, () => {
    dessus = gcDessinerCarte(g, c, m)
    g.flush() // les textes cernés de la carte passent avant le volet
    gcAvec(g, 0, 0, c.u, () => gcDessinerHabillage(g, c, m, dessus))
  })
}

// ---- Souris et clavier ----
function gcSien(e) { return gcEcran && e.getScreen() == gcEcran }
function gcZoomer(facteur, m, c) {
  let avant = gcBut.zoom, e = c.base
  let z = Math.max(1, Math.min(GC.zoomMax, avant * facteur)), dx = m[0] - c.cx, dy = m[1] - c.cz
  gcBut = { x: gcBut.x + dx / (e * avant) - dx / (e * z), z: gcBut.z + dy / (e * avant) - dy / (e * z), zoom: z }
  gcBorner(gcBut)
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), e => {
  if (gcSien(e)) gcGarde('init', () => { let l = []; e.getListenersList().forEach(w => { l.push(w) }); l.forEach(w => e.removeListener(w)) })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre'), e => {
  if (!gcSien(e) || gcErreurs.dessin || !Client.player) return
  gcGarde('dessin', () => { gcDessiner(e.getGuiGraphics()); e.setCanceled(true) })
  if (gcErreurs.dessin) Client.setScreen(null) // jamais un écran vide : on rend le jeu
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyPressed$Pre'), e => {
  if (!gcSien(e)) return
  gcGarde('clavier', () => {
    let k = e.getKeyCode(), c = gcCadre()
    if (k == 256 && gcDuMenu && !GC_MOD_RETOUR) { gcRevenir(); e.setCanceled(true); return }
    if (gcTouche() && gcTouche().matches(k, e.getScanCode())) { gcFermer(); e.setCanceled(true); return }
    if (k == 32) { CREUX_UI.son('page'); gcBasculer(); e.setCanceled(true) }
    let f = { 263: [-1, 0], 262: [1, 0], 265: [0, -1], 264: [0, 1] }[k]
    if (f) { gcBut.x += f[0] * 160 / gcEchelle(c, gcBut); gcBut.z += f[1] * 160 / gcEchelle(c, gcBut); gcBorner(gcBut); e.setCanceled(true) }
  })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseScrolled$Pre'), e => {
  if (!gcSien(e)) return
  gcGarde('molette', () => { let c = gcCadre(); gcZoomer(Math.pow(1.35, Number(e.getScrollDeltaY())), gcSouris(c), c); e.setCanceled(true) })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonPressed$Pre'), e => {
  if (!gcSien(e) || e.getButton() != 0) return
  gcGarde('clic', () => {
    let c = gcCadre(), m = gcSouris(c), x = m[0] / c.u, y = m[1] / c.u
    e.setCanceled(true)
    // Les plus récents sont au-dessus : une ligne d'ami passe avant son cadre.
    for (let i = gcBoutons.length - 1; i >= 0; i--) {
      let b = gcBoutons[i]
      if (x < b.x || y < b.y || x >= b.x + b.l || y >= b.y + b.h) continue
      if (b.agir) { CREUX_UI.boutonClic(b.id, 'page'); b.agir() }
      return
    }
    if (y >= GC.bandeau) gcPrise = { x: m[0], y: m[1], x0: m[0], y0: m[1], bouge: false }
  })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonReleased$Pre'), e => {
  if (!gcSien(e) || e.getButton() != 0 || !gcPrise) return
  gcGarde('relâche', () => {
    let c = gcCadre(), m = gcSouris(c), glisse = gcPrise.bouge
    gcPrise = null
    if (glisse) return
    if (gcZoneDessus >= 0) { cqOuvrir(gcZoneDessus, true); return }
    let e2 = gcEchelle(c, gcVue), k = gcTerritoire(gcVue.x + (m[0] - c.cx) / e2, gcVue.z + (m[1] - c.cz) / e2)
    gcChoix = k == gcChoix ? -1 : k
    CREUX_UI.son('clic')
  })
})

// ---- JourneyMap : les mêmes territoires et les zones de conquête, sur sa grande carte (J) et sur la mini-carte ----
// Sur la mini-carte : contour net et teinte du danger, sans nom. Celui de la région est écrit dessous (creux_79_minicarte.js).
let gcCalquesFaits = '', gcArrivee = 0, gcMiniLieu = null
// JourneyMap 6.0.11 garde la mini-carte à l'endroit de sa dernière mise à jour : au-delà de 512 blocs, il croit nos contours hors de vue
// et ne les dessine plus, jusqu'à ce qu'on ouvre J. On lui rend sa position par le même chemin : inactive, puis active.
function gcMiniSuivre() {
  if (gcErreurs.miniSuivre || !gcCalquesFaits || !Platform.isLoaded('journeymap')) return
  let x = Client.player.x, z = Client.player.z, monde = String(Client.player.level.dimension), m = gcMiniLieu
  if (m && m[2] == monde && m[3] == gcCalquesFaits && Math.abs(m[0] - x) < 128 && Math.abs(m[1] - z) < 128) return
  gcMiniLieu = [x, z, monde, gcCalquesFaits]
  gcGarde('miniSuivre', () => {
    let Mini = Java.loadClass('journeymap.client.ui.minimap.MiniMap')
    Mini.updateUIState(false)
    Mini.updateUIState(true)
  })
}
function gcCalques() {
  if (gcErreurs.calques || !Platform.isLoaded('journeymap') || typeof CARTE_PAYS == 'undefined') return
  // Deux passages : à l'arrivée, puis quand JourneyMap a fini d'ouvrir le monde. Ensuite, seulement si un nom ou une zone change.
  let zones = typeof cqPays != 'undefined' && cqPays ? cqPays.contours : [], etats = zones.length ? String(cqEtats) : ''
  let voulu = (Date.now() - gcArrivee > 12000 ? 2 : 1) + etats + JSON.stringify(gcNoms)
  if (gcCalquesFaits == voulu) return
  if (!gcCalquesFaits) Client.player.sendData('creux_carte_demande', {}) // les noms déjà découverts
  gcCalquesFaits = voulu
  gcGarde('calques', () => {
    let D = 'journeymap.api.v2.client.', api = Java.loadClass('journeymap.api.client.impl.ClientAPI').INSTANCE
    let Forme = Java.loadClass(D + 'model.ShapeProperties'), Polygone = Java.loadClass(D + 'model.MapPolygon'), Calque = Java.loadClass(D + 'display.PolygonOverlay')
    let Texte = Java.loadClass(D + 'model.TextProperties'), Ou = Java.loadClass(D + 'display.Context$UI'), Pos = Java.loadClass('net.minecraft.core.BlockPos'), Liste = Java.loadClass('java.util.ArrayList')
    let monde = Java.loadClass('net.minecraft.world.level.Level').OVERWORLD, Dedans = Java.loadClass(D + 'model.ShapeProperties$StrokePosition').INSIDE
    let trait = Math.max(2, Math.round(CREUX_UI.pointsEcran(Number(Client.window.getScreenHeight())) * 1.5))
    let poser = (contour, coul, fond, epais, ou, nom, rang) => {
      let points = new Liste()
      contour.forEach(v => points.add(new Pos(v[0], 80, v[1])))
      let o = new Calque('kubejs', monde, new Forme().setFillColor(coul).setFillOpacity(fond).setStrokeColor(coul).setStrokeOpacity(0.9).setStrokeWidth(epais).setStrokePosition(Dedans), new Polygone['(java.util.List)'](points))
      o.setActiveUIs(ou)
      o.setDisplayOrder(rang)
      if (nom) o.setLabel(nom).setTextProperties(new Texte().setColor(coul).setBackgroundColor(0x1e130e).setBackgroundOpacity(0.75).setOpacity(1).setScale(1).setFontShadow(true))
      api.show(o)
    }
    api['removeAll(java.lang.String)']('kubejs')
    CARTE_PAYS.terres.forEach((t, k) => {
      let coul = GC.couleurs[t.d] & 0xffffff
      poser(t.t, coul, 0.07, 2, Ou.Fullscreen, gcNom(k) + ' ' + t.d + '/3', 1)
      poser(t.t, coul, 0.10, trait, Ou.Minimap, '', 1)
    })
    zones.forEach((c, i) => {
      let coul = GC.zones[Number(etats.charAt(i)) || 0] & 0xffffff
      poser(c, coul, 0.12, 2, Ou.Fullscreen, '', 2)
      poser(c, coul, 0.16, trait, Ou.Minimap, '', 2)
    })
  })
}
