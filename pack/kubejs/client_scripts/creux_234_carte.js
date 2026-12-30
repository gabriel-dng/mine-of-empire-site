// Grande carte du pays (touche N ou menu P) : 40 territoires, leur danger, les amis en direct, les repères et les zones de conquête.
// Fond et données : scripts/carte_pays.py. Amis et états : server_scripts/creux_234_carte.js.
// Le pays se dessine en vrais points d'écran (la pose annule l'échelle d'interface) : net à toutes les échelles.
// C'est un onglet de l'application (creux_ecrans, docs/technical/ecrans.md) : barre, pied, panneaux et boutons sont les siens.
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
  ville: [-43, -8922], bandeau: 35.4, pied: 33, volet: 178, bande: 38, // en unités de l'application
  fonds: [0xff5d9148 | 0, 0xffe8be46 | 0, 0xffdb7028 | 0, 0xff9e262c | 0] // pastille du danger, sur le papier
}
const $GcAppli = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
const $GcImage = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $GcAxe = Java.loadClass('com.mojang.math.Axis')
const GC_ICONES = $GcImage.parse('creux:textures/gui/pays/icones.png')
const GC_BLIT = 'blit(net.minecraft.resources.ResourceLocation,int,int,float,float,int,int,int,int)'

let gcVivante = false, gcDessus = -1, gcClavier = null // gcClavier : la souris au moment où l'on est passé au clavier ; on vise alors le centre
let gcToucheVue = null, gcErreurs = {}
let gcPoint = null, gcFige = null       // le point qu'une autre page a demandé ; la souris à ce moment : tant qu'elle ne bouge pas, elle ne vise rien
let gcVue = null, gcBut = null           // { x, z, zoom } : au centre de la carte ; gcBut est la cible de l'animation
let gcAmis = [], gcAmisVus = {}, gcNoms = {}, gcZones = '', gcDemandeA = 0
let gcChoix = -1, gcPrise = null, gcBoutons = [], gcZoneDessus = -1
let gcImages = {}, gcPlaces = null, gcReperes = [], gcReperesA = 0, gcHachures = {}, gcLoin = null, gcTextes = {}

function gcGarde(nom, f) {
  try { return f() } catch (err) { if (!gcErreurs[nom]) { gcErreurs[nom] = true; console.error('[Carte] ' + nom + ' : ' + err) } }
}

// ---- Données ----
function gcPortSec() { return typeof cqPays != 'undefined' && cqPays ? cqPays.portSec || [] : [] }
function gcDansPortSec(x,z) {
  return gcPortSec().some(b=>x>=b[0] && z>=b[1] && x<b[2] && z<b[3])
}
function gcContourPortSec() {
  let a=gcPortSec()[0], b=gcPortSec()[1]
  return a && b ? [[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[b[2],b[1]],[b[2],a[1]],
    [a[2],a[1]],[a[2],a[3]],[a[0],a[3]]] : []
}
function gcTerritoire(x, z) {
  if (gcDansPortSec(x,z)) return -1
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
function gcOuvert() { return !!$GcAppli && $GcAppli.montre('carte') }
// direct : depuis un autre écran, d'où l'on revient dans l'application.
function gcOuvrir(direct) {
  if (!$GcAppli || (Client.screen && direct !== true) || !Client.player) return false
  $GcAppli.ouvrir('carte')
  return true
}
// À chaque arrivée sur l'onglet : de près, sur le joueur.
function gcArriver() {
  let p = gcJoueur(), x = p ? Number(p.x) : GC.ville[0], z = p ? Number(p.z) : GC.ville[1]
  gcBut = gcSur(x, z, GC.zoomDepart)
  gcVue = { x: gcBut.x, z: gcBut.z, zoom: CREUX_UI.estReduit() ? GC.zoomDepart : GC.zoomDepart * 0.8 }
  gcVivante = true; gcClavier = null; gcPoint = null; gcFige = null
  gcChoix = -1; gcPrise = null; gcPlaces = null; gcBoutons = []; gcZoneDessus = -1; gcDessus = -1
  gcLireReperes()
  gcDemander()
}
function gcDemander() { gcDemandeA = Date.now(); Client.player.sendData('creux_carte_demande', {}) }
// Quittée, la carte rend la mémoire de ses images les plus fines.
function gcRanger() {
  gcVivante = false; gcPlaces = null; gcTextes = {}
  Object.keys(gcImages).forEach(cle => { if (cle.charAt(0) == '2') { gcGarde('ranger', () => Client.textureManager.release(gcImages[cle])); delete gcImages[cle] } })
}
ClientEvents.tick(() => {
  if (!Client.player) { gcVivante = false; gcAmis = []; gcAmisVus = {}; gcNoms = {}; gcCalquesFaits = ''; gcArrivee = 0; gcMiniLieu = null; return }
  if (!gcArrivee) gcArrivee = Date.now()
  gcCalques()
  gcMiniSuivre()
  gcTouche() // N ouvre par creux_ecrans ; ici, on écarte seulement JourneyMap
  if (gcOuvert()) {
    gcVivante = true
    if (Date.now() - gcDemandeA > 500) gcDemander()
    if (Date.now() - gcReperesA > 2000) gcLireReperes()
  } else if (gcVivante) gcRanger()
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
  let u = Math.max(1, Math.min(L / 640, H / 360)) // l'unité de l'application
  let gauche = Math.max(0, (L / u - 760) / 2) * u + (GC.volet + 28) * u, haut = GC.bandeau * u, bas = H - GC.pied * u
  // Tout le pays tient entre le volet et le bord ; les textes de la carte suivent la taille de la fenêtre.
  return { L: L, H: H, ech: ech, u: u, cx: (gauche + L) / 2, cz: (haut + bas) / 2, base: Math.min(bas - haut, L - gauche) * 0.985 / 50000, k: H < 600 ? 1 : Math.max(2, Math.round(H / 500)) }
}
function gcEchelle(c, v) { return c.base * v.zoom }
function gcX(c, e, x) { return c.cx + (x - gcVue.x) * e }
function gcZ(c, e, z) { return c.cz + (z - gcVue.z) * e }
function gcPointeur(c) { let m = Client.mouseHandler, r = c.L / Math.max(1, Number(Client.window.getScreenWidth())); return [Number(m.xpos()) * r, Number(m.ypos()) * r] }
// Au clavier, on vise le centre de la carte, jusqu'à ce que la souris bouge.
function gcSouris(c) {
  let m = gcPointeur(c)
  if (gcClavier && Math.abs(m[0] - gcClavier[0]) + Math.abs(m[1] - gcClavier[1]) > 2 * c.u) gcClavier = null
  return gcClavier ? [c.cx, c.cz] : m
}
/** Pour les autres pages, la carte ouverte : va sur ce point, le marque et montre la fiche de sa terre. */
function gcMontrer(x, z) {
  gcBut = gcSur(x, z, GC.zoomDepart); gcChoix = gcTerritoire(x, z)
  gcPoint = { x: x, z: z }; gcFige = gcPointeur(gcCadre())
}
function gcImmobile(c) {
  if (!gcFige) return false
  let m = gcPointeur(c)
  if (gcClavier || Math.abs(m[0] - gcFige[0]) + Math.abs(m[1] - gcFige[1]) > 2 * c.u) gcFige = null
  return !!gcFige
}
function gcBorner(b) {
  b.zoom = Math.max(1, Math.min(GC.zoomMax, b.zoom))
  let cz = CARTE_PAYS.z0 + CARTE_PAYS.cote / 2, d = Math.hypot(b.x, b.z - cz)
  // Au plus loin, le pays reste au milieu ; de près, on va jusqu'au bord.
  let libre = 25000 * Math.min(1, (b.zoom - 1) / 0.6)
  if (d > libre) { b.x *= libre / d; b.z = cz + (b.z - cz) * libre / d }
}
function gcSurVolet(c, m) { return m[1] < GC.bandeau * c.u || m[1] > c.H - GC.pied * c.u || gcBoutons.some(b => m[0] >= b.x * c.u && m[0] < (b.x + b.l) * c.u && m[1] >= b.y * c.u && m[1] < (b.y + b.h) * c.u) }

// Une étiquette qui toucherait le bandeau, une fiche ou un bouton ne se dessine pas.
function gcCachee(c, x1, y1, x2, y2) {
  if (y1 < GC.bandeau * c.u || y2 > c.H - GC.pied * c.u) return true
  return gcBoutons.some(b => x1 < (b.x + b.l + 2) * c.u && x2 > (b.x - 2) * c.u && y1 < (b.y + b.h + 2) * c.u && y2 > (b.y - 2) * c.u)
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
  let libre = (x1, y1, x2, y2) => { for (let i = 0; i < pris.length; i++) { let b = pris[i]; if (x1 < b[2] + 2 * k && x2 > b[0] - 2 * k && y1 < b[3] + k && y2 > b[1] - k) return false } return true }
  let autour = (x, y, r, l, h) => [[x - l / 2, y + r], [x - l / 2, y - r - h], [x + r, y - h / 2], [x - r - l, y - h / 2], [x + r, y + r], [x - r - l, y + r], [x + r, y - r - h], [x - r - l, y - r - h]]
  pris.push([GC.ville[0] * e - 6 * k, GC.ville[1] * e - 6 * k, GC.ville[0] * e + 6 * k, GC.ville[1] * e + 6 * k])
  let gens = [], p = gcJoueur()
  if (p) gens.push({ n: 'Vous', x: Number(p.x), z: Number(p.z), r: 5.5 * (k + 1) }) // r : la demi-flèche, telle qu'elle est dessinée
  gcAmis.forEach(a => { if (!a.loin && gcAmisVus[a.n]) gens.push({ n: a.n, x: gcAmisVus[a.n].x, z: gcAmisVus[a.n].z, r: 5.5 * k }) })
  gens.forEach(a => pris.push([a.x * e - a.r, a.z * e - a.r, a.x * e + a.r, a.z * e + a.r]))
  gcReperes.forEach(r => { if (r.commun || gcVue.zoom >= 2.5) pris.push([r.x * e - 4.5 * k, r.z * e - 4.5 * k, r.x * e + 4.5 * k, r.z * e + 4.5 * k]) })
  gens.forEach(a => {
    let l = M(a.n) * k, h = 9 * k, q = [1, 10, 19].reduce((t, n) => t.concat(autour(a.x * e, a.z * e, a.r + n * k, l, h)), []), ici = q.filter(v => libre(v[0], v[1], v[0] + l, v[1] + h))[0] || q[0]
    o.joueurs.push({ n: a.n, dx: ici[0] - a.x * e, dy: ici[1] - a.z * e })
    pris.push([ici[0] - k, ici[1], ici[0] + l + k, ici[1] + h])
  })
  if (gcVue.zoom >= 2 && typeof cqPays != 'undefined' && cqPays) cqPays.contours.forEach((t, i) => {
    if (!t.length) return
    let sx = 0, sz = 0
    t.forEach(v => { sx += v[0]; sz += v[1] })
    let nom = cqPays.noms[i], l = (M(nom) + 13) * k, h = 11 * k, X = sx / t.length * e, Y = sz / t.length * e, mieux = null
    for (let dy = 0; dy < 17 && !mieux; dy++) [0, 1, -1, 2, -2, 4, -4].forEach(dx => {
      let y = Y - h / 2 + (dy % 2 ? 1 : -1) * Math.ceil(dy / 2) * 6 * k, x = X - l / 2 + dx * 12 * k
      if (!mieux && libre(x - 2 * k, y - k, x + l + 2 * k, y + h + k)) mieux = [x, y]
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
    let ici = autour(X, Y, 6.5 * k, l, h).filter(v => libre(v[0], v[1], v[0] + l, v[1] + h))[0]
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
function gcZonesVisibles() { return typeof cqPays != 'undefined' && !!cqPays && !!gcZones && gcVue.zoom >= 2 }
/** La zone de conquête dont la surface contient ce point du monde, ou -1. */
function gcZoneEn(x, z) {
  if (!gcZonesVisibles()) return -1
  for (let i = 0; i < cqPays.contours.length; i++) {
    let t = cqPays.contours[i], dans = false
    for (let a = 0, b = t.length - 1; a < t.length; b = a++) if ((t[a][1] > z) != (t[b][1] > z) && x < t[a][0] + (z - t[a][1]) * (t[b][0] - t[a][0]) / (t[b][1] - t[a][1])) dans = !dans
    if (dans) return i
  }
  return -1
}
function gcDessinerZones(g, c, e) {
  if (!gcZonesVisibles()) return
  let p = g.pose()
  cqPays.contours.forEach((t, i) => {
    if (!t.length) return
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
  let ui = CREUX_UI, dt = ui.dt('gc'), survol = !gcImmobile(c) && !gcSurVolet(c, m)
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
  // Toute la surface hachurée répond, pas seulement l'étiquette.
  if (survol && gcZoneDessus < 0 && !(gcPrise && gcPrise.bouge)) gcZoneDessus = gcZoneEn(gcVue.x + (m[0] - c.cx) / e, gcVue.z + (m[1] - c.cz) / e)
  let dessus = survol && gcZoneDessus < 0 ? gcTerritoire(gcVue.x + (m[0] - c.cx) / e, gcVue.z + (m[1] - c.cz) / e) : -1
  gcDessinerZones(g, c, e)
  if (gcVue.zoom >= 2 && gcPortSec().length == 2) {
    let a=gcPortSec()[0], b=gcPortSec()[1], fond=0x66433429 | 0
    gcRemp(g,gcX(c,e,a[0]),gcZ(c,e,a[1]),gcX(c,e,a[2]),gcZ(c,e,a[3]),fond)
    gcRemp(g,gcX(c,e,b[0]),gcZ(c,e,b[1]),gcX(c,e,b[2]),gcZ(c,e,a[1]),fond)
    gcTour(g,c,e,gcContourPortSec(),c.k,0xff433429 | 0)
  }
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
  if (gcPoint) gcIcone(g, 96, 0, 9, 9, gcX(c, e, gcPoint.x), gcZ(c, e, gcPoint.z), k + 1 + Math.round((1 + Math.sin(Date.now() / 260)) / 2 * k) / 2, 0xffffc83c | 0)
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

// ---- Volet, légende et boutons : la page de l'application, en unités ----
function gcPlein(x, y, l, h) { gcBoutons.push({ x: x, y: y, l: l, h: h }) } // rien de la carte ne se vise ni ne s'écrit dessous
// Des crânes, ou l'écu vert des terres faciles. x : bord gauche ; rend la largeur prise.
function gcDanger(p, d, x, cy) {
  let l = d ? 1 + 8 * d : 9
  p.pixels(GC_ICONES, x + l / 2, cy, 9, d ? 0 : 32, d ? 16 * (d - 1) : 0, l, 9, 128, 64, d ? -1 : GC.couleurs[0])
  return l
}
const gcPage = (a, p) => {
  let A = $GcAppli, vol = GC.volet, x = a.x, l = vol - 24, j = gcJoueur()
  gcBoutons = []
  // Légende, dans le pied : elle ne cache rien du pays
  let larg = 10
  GC.mots.forEach((t, i) => { larg += (i ? 1 + 8 * i : 9) + p.largeur(0, 9, t) + 24 })
  let gy = p.h - GC.pied / 2, gx = a.x + a.l * 0.44 - larg / 2 + 10
  GC.mots.forEach((t, i) => {
    p.pave(gx, gy - 4, 8, 8, 2, GC.fonds[i])
    gx += 11 + gcDanger(p, i, gx + 11, gy) + 3
    gx = p.ecrire(0, 9, t, gx, gy + 2.9, A.CRAIE) + 10
  })

  // Fiche : la zone ou le territoire visé, sinon le choisi, sinon celui où l'on est
  let k = gcDessus >= 0 ? gcDessus : gcChoix >= 0 ? gcChoix : j ? gcTerritoire(Number(j.x), Number(j.z)) : -1
  let titre = '', dit = -1, etat = -1, lignes = []
  let ajouter = (police, t, coul, saut) => { let n = 0; p.lignes(police, 9.7, t, l, 3).forEach(s => { lignes.push({ f: police, t: s, c: coul, s: n++ ? 0 : saut }) }) }
  if (gcZoneDessus >= 0) {
    etat = Number(gcZones.charAt(gcZoneDessus)) || 0
    titre = cqPays.noms[gcZoneDessus]
    ajouter(1, 'Zone à prendre', A.ENCRE, 0)
    ajouter(0, gcClavier ? 'Entrée pour voir les objectifs.' : 'Cliquez pour voir les objectifs.', A.ENCRE_DOUCE, 0)
  } else if (k >= 0) {
    let t = CARTE_PAYS.terres[k]
    titre = gcNom(k); dit = t.d
    if (j) {
      if (gcTerritoire(Number(j.x), Number(j.z)) == k) ajouter(1, 'Vous y êtes', A.ENCRE, 0)
      else {
        if (!gcLoin || gcLoin.k != k || Date.now() - gcLoin.a > 400) { let v = gcVers(j, k); gcLoin = { k: k, a: Date.now(), l: gcDistance(v[1], v[2]) } }
        ajouter(1, gcLoin.l[0], A.ENCRE, 0); ajouter(0, gcLoin.l[1], A.ENCRE_DOUCE, 0)
      }
    }
    ajouter(0, t.p || 'Personne n’en est revenu pour le raconter.', A.ENCRE, 5)
    ajouter(0, GC.dits[t.d], A.ENCRE_DOUCE, 5)
  } else if (j && gcDansPortSec(Number(j.x), Number(j.z))) { titre = 'Port-Sec' }
  else { titre = 'Hors du pays'; ajouter(0, 'Votre position n’est pas sur cette carte.', A.ENCRE_DOUCE, 0) }
  let titres = []
  p.lignes(3, 15, titre, l, 2).forEach(s => { titres.push(s) })
  let pastille = dit >= 0 || etat >= 0, h = 21 + titres.length * 17 + (pastille ? 21 : 0)
  lignes.forEach(q => { h += 12 + q.s })
  let y = a.y, ty = y + 21
  // D-341 : le nom sur le dessin de la région, si elle est racontée et si tous les amis gardent leur ligne dessous.
  let bande = GC.bande + titres.length * 17, plus = GC.bande - 1
  let dessin = A.ILLUSTRE && dit >= 0 && CARTE_PAYS.terres[k].p ? A.dessinObjectif('regions/' + k, 'region') : null
  if (dessin && h + plus + 8 + (gcAmis.length ? 16 + Math.min(gcAmis.length, 4) * 18 : 0) > a.h - A.BOUTON - A.INTERVALLE - A.PRINCIPAL) dessin = null
  if (dessin) h += plus
  a.papier(x, y, vol, h)
  gcPlein(x, y, vol, h)
  if (dessin) {
    // Image 3:1 : on coupe les côtés, ou le haut et le bas ; jamais étirée. Un voile garde le nom lisible.
    let u = Math.min(1, vol / (3 * bande)), t = Math.min(1, 3 * bande / vol)
    p.portrait(dessin, x, y, vol, bande, 5, (1 - u) / 2, (1 - t) / 2, (1 + u) / 2, (1 + t) / 2)
    p.pave(x, y, vol, bande, 5, 0x9017100c | 0)
    ty = y + bande - 12 - (titres.length - 1) * 17
  }
  titres.forEach(s => { p.ecrire(3, 15, s, x + 12, ty, dessin ? A.CRAIE : A.ENCRE); ty += 17 })
  if (dessin) ty = y + bande + 20
  if (pastille) {
    let mot = dit >= 0 ? GC.mots[dit] : GC.etats[etat], n = dit >= 0 ? (dit ? 1 + 8 * dit : 9) + 5 : 0, py = ty - 10
    p.pave(x + 12, py, 14 + n + p.largeur(1, 9.7, mot), 16, 4, dit >= 0 ? GC.fonds[dit] : GC.zones[etat])
    if (dit >= 0) gcDanger(p, dit, x + 19, py + 8)
    p.ecrire(1, 9.7, mot, x + 19 + n, py + 11.3, dit == 0 || dit == 3 ? A.CLAIR : 0xff24170f | 0)
    ty += 21
  }
  lignes.forEach(q => { ty += q.s; p.ecrire(q.f, 9.7, q.t, x + 12, ty, q.c); ty += 12 })
  y += h + 8

  // Boutons, en bas. Leur touche est écrite dessus.
  let aJm = Platform.isLoaded('journeymap'), aCq = typeof cqOuvrir == 'function' && typeof cqPays != 'undefined' && !!cqPays
  // Grammaire commune : 22 pour les commandes, 24 pour la principale, 4 entre deux commandes.
  let B = A.BOUTON, P = A.PRINCIPAL, I = A.INTERVALLE
  let by = a.y + a.h - B, moitie = (vol - I) / 2, tout = gcBut.zoom > 1.3
  let sombre = (id, bx, l, mot, agir) => { a.bouton(id, bx, by, l, B, mot, A.STYLE_SOMBRE, null, true, agir); if (!A.ILLUSTRE) p.contour(bx, by, l, B, 4, 0.7, A.BORD); gcPlein(bx, by, l, B) }
  if (aCq) sombre('gc_cq', x, aJm ? moitie : vol, 'Zones à prendre', () => cqOuvrir(-1, true))
  if (aJm) sombre('gc_jm', aCq ? x + moitie + I : x, aCq ? moitie : vol, 'Lieux explorés', gcOuvrirExploree)
  by -= P + (aCq || aJm ? I : 0) - (aCq || aJm ? 0 : B)
  a.bouton('gc_tout', x, by, vol, P, tout ? 'Voir tout le pays' : 'Revenir sur moi', A.STYLE_LAITON, null, true, gcBasculer)
  gcPlein(x, by, vol, P)
  let te = p.largeur(1, 7.7, 'Espace') + 7
  p.contour(x + vol - te - 6, by + (P - 12) / 2, te, 12, 2.5, 0.7, A.BRUN_FONCE)
  p.centrer(1, 7.7, 'Espace', x + vol - te / 2 - 6, by + P / 2, 0xff24170f | 0)

  // Amis : un clic centre la carte sur eux
  let nb = Math.min(gcAmis.length, 4, Math.floor((by - 8 - y - 8) / 18))
  if (nb > 0) {
    a.bois(x, y, vol, 8 + nb * 18, false)
    gcPlein(x, y, vol, 8 + nb * 18)
    for (let i = 0; i < nb; i++) gcAmi(a, p, A, gcAmis[i], i, x, y + 4 + i * 18, vol, j)
  }
  // Au clavier, ce qui est visé est au centre de la carte.
  if (gcClavier) { let c = gcCadre(), vx = c.cx / c.u, vy = c.cz / c.u; p.contour(vx - 7, vy - 7, 14, 14, 7, 2.4, GC.encre); p.contour(vx - 6.4, vy - 6.4, 12.8, 12.8, 6.4, 1.2, A.CLAIR) }
}
function gcAmi(a, p, A, ami, i, x, y, l, j) {
  let coul = GC.amis[i % GC.amis.length], droite = ami.loin ? 'Ailleurs' : j ? CREUX_UI.formatNombre(Math.round(Math.hypot(ami.x - Number(j.x), ami.z - Number(j.z)) / 10) * 10) + ' blocs' : ''
  if (!ami.loin && a.zone('gc_ami' + i, x + 4, y, l - 8, 18, () => { gcBut = gcSur(ami.x, ami.z, Math.max(gcBut.zoom, GC.zoomDepart)); gcBorner(gcBut) })) p.pave(x + 4, y, l - 8, 18, 3, A.BOIS_VISE)
  p.pixels(GC_ICONES, x + 16, y + 9, 11, 64, 0, 11, 11, 128, 64, coul)
  p.ecrire(1, 9.7, p.court(1, 9.7, ami.n, l - 46 - p.largeur(0, 9, droite)), x + 26, y + 12.2, coul)
  p.droite(0, 9, droite, x + l - 11, y + 12.2, A.DOUX)
}
function gcBasculer() {
  let p = gcJoueur(), tout = gcBut.zoom > 1.3
  gcBut = tout || !p ? { x: 0, z: CARTE_PAYS.z0 + CARTE_PAYS.cote / 2, zoom: tout ? 1 : GC.zoomDepart } : gcSur(Number(p.x), Number(p.z), GC.zoomDepart)
  gcBorner(gcBut)
}
// getOrOpenFullscreenMap refuse de s'ouvrir par-dessus un autre écran.
function gcOuvrirExploree() { Java.loadClass('journeymap.client.ui.UIManager').INSTANCE.open(Java.loadClass('journeymap.client.ui.fullscreen.Fullscreen')) }

// Le pays, sur tout l'écran, derrière la barre et la page.
function gcFondEcran(g) {
  if (!gcVue || typeof CARTE_PAYS == 'undefined') return
  let c = gcCadre(), m = gcSouris(c)
  gcAvec(g, 0, 0, 1 / c.ech, () => { gcDessus = gcDessinerCarte(g, c, m); g.flush() })
}

// ---- Souris et clavier, hors des boutons ----
function gcZoomer(facteur, m, c) {
  let avant = gcBut.zoom, e = c.base
  let z = Math.max(1, Math.min(GC.zoomMax, avant * facteur)), dx = m[0] - c.cx, dy = m[1] - c.cz
  gcBut = { x: gcBut.x + dx / (e * avant) - dx / (e * z), z: gcBut.z + dy / (e * avant) - dy / (e * z), zoom: z }
  gcBorner(gcBut)
}
// Un clic, ou Entrée au clavier : une zone s'ouvre, un territoire se choisit.
function gcChoisir(c, m) {
  if (gcZoneDessus >= 0) { cqOuvrir(gcZoneDessus, true); return }
  let e = gcEchelle(c, gcVue), k = gcTerritoire(gcVue.x + (m[0] - c.cx) / e, gcVue.z + (m[1] - c.cz) / e)
  gcChoix = k == gcChoix ? -1 : k
  CREUX_UI.son('clic')
}
const GC_FLECHES = { 263: [-1, 0], 262: [1, 0], 265: [0, -1], 264: [0, 1] }
const GC_ZOOMS = { 266: 1.35, 334: 1.35, 267: 1 / 1.35, 333: 1 / 1.35 } // page haut et bas, + et - du pavé numérique
function gcTouchee(k, position) {
  let c = gcCadre(), f = GC_FLECHES[k], n = gcTouche()
  if (n && n.matches(k, position)) { CREUX_UI.son('fermer'); Java.loadClass('fr.creux.ecrans.Navigation').quitter(); return true }
  if (k == 32) { CREUX_UI.son('page'); gcBasculer(); return true }
  if (GC_ZOOMS[k]) { gcZoomer(GC_ZOOMS[k], [c.cx, c.cz], c); return true }
  if (k == 257 || k == 335) { if (!gcClavier) return false; gcChoisir(c, [c.cx, c.cz]); return true }
  if (!f) return false
  if (!gcClavier) gcClavier = gcPointeur(c)
  let pas = 45 * c.u / gcEchelle(c, gcBut)
  gcBut.x += f[0] * pas; gcBut.z += f[1] * pas; gcBorner(gcBut)
  return true
}
function gcGeste(quoi, a, b) {
  if (quoi == 'ouvrir') { gcArriver(); return true }
  if (!gcVue) return false
  let c = gcCadre(), m = gcSouris(c)
  if (quoi == 'touche') return gcTouchee(a, b)
  if (quoi == 'molette') { gcZoomer(Math.pow(1.35, a), m, c); return true }
  if (quoi == 'appui') { gcClavier = null; m = gcPointeur(c); if (!gcSurVolet(c, m)) gcPrise = { x: m[0], y: m[1], x0: m[0], y0: m[1], bouge: false }; return true }
  if (quoi == 'relache' && gcPrise) { let glisse = gcPrise.bouge; gcPrise = null; if (!glisse) gcChoisir(c, m); return true }
  return false
}
// Au premier instant en jeu, pas au chargement : creux_234_carte_donnees.js se charge après ce fichier.
let gcPosee = false
ClientEvents.tick(() => {
  if (gcPosee || !$GcAppli || typeof CREUX_UI == 'undefined' || typeof CARTE_PAYS == 'undefined') return
  gcPosee = true
  $GcAppli.page('carte', gcPage)
  $GcAppli.fond('carte', (a, g) => gcFondEcran(g), (quoi, a, b) => gcGarde('geste', () => gcGeste(String(quoi), Number(a), Number(b))) === true)
})

// ---- JourneyMap : les mêmes territoires et les zones de conquête, sur sa grande carte (J) et sur la mini-carte ----
// Sur la mini-carte : contour net et teinte du danger, sans nom. Celui de la région est écrit dessous (creux_79_minicarte.js).
let gcCalquesFaits = '', gcArrivee = 0, gcMiniLieu = null
NetworkEvents.dataReceived('creux_conquete_pays', () => {
  gcPlaces = null; gcHachures = {}; gcZoneDessus = -1; gcCalquesFaits = ''
})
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
    let poly = contour => {
      let points = new Liste()
      contour.forEach(v => points.add(new Pos(v[0], 80, v[1])))
      return new Polygone['(java.util.List)'](points)
    }
    let trous = new Liste(), port = gcContourPortSec()
    if (port.length) trous.add(poly(port))
    let poser = (contour, coul, fond, epais, ou, nom, rang, trou) => {
      let o = new Calque('kubejs', monde, new Forme().setFillColor(coul).setFillOpacity(fond).setStrokeColor(coul).setStrokeOpacity(0.9).setStrokeWidth(epais).setStrokePosition(Dedans), poly(contour))
      if (trou && !trous.isEmpty()) o['setHoles(java.util.List)'](trous)
      o.setActiveUIs(ou)
      o.setDisplayOrder(rang)
      if (nom) o.setLabel(nom).setTextProperties(new Texte().setColor(coul).setBackgroundColor(0x1e130e).setBackgroundOpacity(0.75).setOpacity(1).setScale(1).setFontShadow(true))
      api.show(o)
    }
    api['removeAll(java.lang.String)']('kubejs')
    CARTE_PAYS.terres.forEach((t, k) => {
      let coul = GC.couleurs[t.d] & 0xffffff
      poser(t.t, coul, 0.07, 2, Ou.Fullscreen, gcNom(k) + ' ' + t.d + '/3', 1, k == 0)
      poser(t.t, coul, 0.10, trait, Ou.Minimap, '', 1, k == 0)
    })
    zones.forEach((c, i) => {
      if (!c.length) return
      let coul = GC.zones[Number(etats.charAt(i)) || 0] & 0xffffff
      poser(c, coul, 0.12, 2, Ou.Fullscreen, '', 2)
      poser(c, coul, 0.16, trait, Ou.Minimap, '', 2)
    })
  })
}
