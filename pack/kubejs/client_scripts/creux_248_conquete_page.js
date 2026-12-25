// La page « Conquête » de l'application (creux_ecrans, D-220) : le pays et à qui il est, ce qu'il faut faire, dans l'ordre.
// Le serveur dit tout (server_scripts/creux_248_conquete_page.js) ; ici on dessine et on renvoie les clics.
// L'ancien écran (creux_197_conquete.js) reste pour qui n'a pas creux_ecrans.
const $CnAppli = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
const CN = {
  etats: [0xff8a5cc7 | 0, 0xffef992e | 0, 0xff388fe3 | 0], // bandes, affaiblie, à nous : jamais le rouge, il dit le danger
  encres: [0xff5f3a94 | 0, 0xff8a4a08 | 0, 0xff1f5f9e | 0], // les mêmes, lisibles sur le papier
  clairs: [0xffd9bcff | 0, 0xffffc477 | 0, 0xff9ccfff | 0], // les mêmes, lisibles sur la carte
  amis: [0xff7fd4ff | 0, 0xffffb3ec | 0, 0xffb6ff9e | 0, 0xffffd27f | 0],
  vert: 0xff47733a | 0, alerte: 0xff9c2b22 | 0, sombre: 0xff1c130e | 0,
  noms: ['gauche', 'bas', 'droite'],                       // où écrire le nom de chaque région, sans toucher ses voisines
  centre: [-930, -6330], hauteur: 7350,                    // la part du pays montrée, en blocs
  tuile: 12800, bord: [-25600, -10080]                     // fond de scripts/carte_pays.py, niveau 2
}
let cnVue = null, cnVueA = 0, cnDemandeA = 0, cnZone = -1, cnChoix = '', cnOuverte = -1, cnMot = '', cnMotA = 0, cnFormes = {}, cnImages = {}

function cnDemander(action) {
  cnDemandeA = Date.now()
  if (Client.player) Client.player.sendData('creux_conquete_page', { zone: cnZone, action: action || '' })
}
function cnRecevoir(json) {
  let v = JSON.parse(json)
  if (cnVue && cnVue.i != v.i) { cnChoix = ''; cnOuverte = -1 }
  cnVue = v; cnVueA = Date.now(); cnZone = v.i
  if (v.note) { cnMot = String(v.note); cnMotA = cnVueA }
}
function cnRegion(i) { if (i != cnZone) { cnZone = i; cnChoix = ''; cnOuverte = -1; cnDemander('') } }

// ---- Le pays ----
function cnCadre(x, y, l, h) {
  let k = h / CN.hauteur
  return { x: x, y: y, l: l, h: h, k: k, px: v => x + l / 2 + (v - CN.centre[0]) * k, pz: v => y + h / 2 + (v - CN.centre[1]) * k }
}
// Le contour et l'intérieur d'une région, calculés une fois par taille d'écran.
function cnForme(c, i) {
  let cle = i + ':' + Math.round(c.h * 10)
  if (cnFormes[cle]) return cnFormes[cle]
  let t = cnVue.regions[i].contour.map(v => [c.px(v[0]) - c.x, c.pz(v[1]) - c.y]), plein = [], bord = [], pas = 1
  let haut = Math.min.apply(null, t.map(v => v[1])), bas = Math.max.apply(null, t.map(v => v[1]))
  for (let y = Math.floor(haut); y < bas; y += pas) {
    let l = []
    for (let a = 0, b = t.length - 1; a < t.length; b = a++) {
      let u = t[a], v = t[b], h = y + pas / 2
      if ((u[1] > h) != (v[1] > h)) l.push((v[0] - u[0]) * (h - u[1]) / (v[1] - u[1]) + u[0])
    }
    l.sort((s, r) => s - r)
    for (let n = 0; n + 1 < l.length; n += 2) plein.push([l[n], y, l[n + 1] - l[n]])
  }
  for (let a = 0, b = t.length - 1; a < t.length; b = a++) {
    let d = Math.hypot(t[a][0] - t[b][0], t[a][1] - t[b][1]), n = Math.ceil(d / 0.5)
    for (let j = 0; j < n; j++) bord.push([t[b][0] + (t[a][0] - t[b][0]) * j / n, t[b][1] + (t[a][1] - t[b][1]) * j / n])
  }
  return cnFormes[cle] = { plein: plein, bord: bord, haut: haut, bas: bas }
}
function cnFond(p, c) {
  for (let i = 1; i <= 2; i++) {
    let x0 = CN.bord[0] + i * CN.tuile, z0 = CN.bord[1]
    let a = Math.max(c.x, c.px(x0)), b = Math.min(c.x + c.l, c.px(x0 + CN.tuile)), u = v => (v - c.px(x0)) / (CN.tuile * c.k), w = v => (v - c.pz(z0)) / (CN.tuile * c.k)
    if (b <= a) continue
    if (!cnImages[i]) cnImages[i] = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('creux:textures/gui/pays/2_' + i + '_0.png')
    p.image(cnImages[i], a, c.y, b - a + (i == 1 ? 0.5 : 0), c.h, 0, u(a), w(c.y), u(b), w(c.y + c.h), 0)
  }
}
function cnCarte(a, p, A, v, x, y, l, h) {
  let c = cnCadre(x, y, l, h)
  p.cadrer(x, y, l, h)
  p.aplat(x, y, l, h, 0xff24323a | 0)
  cnFond(p, c)
  p.aplat(x, y, l, h, 0x8c1c130e | 0) // le pays s'efface : ses couleurs disent le danger, pas le maître
  v.regions.forEach((r, i) => {
    let f = cnForme(c, i), ici = i == v.i, k = CN.etats[r.etat]
    let vise = a.zone('cn_pays_' + i, c.x + Math.min.apply(null, f.plein.map(s => s[0])), y + f.haut, Math.max.apply(null, f.plein.map(s => s[0] + s[2])) - Math.min.apply(null, f.plein.map(s => s[0])), f.bas - f.haut, () => cnRegion(i))
    let voile = ((ici ? 0xd8 : vise ? 0xb8 : 0x8c) << 24 | (k & 0xffffff)) | 0
    f.plein.forEach(s => p.aplat(x + s[0], y + s[1], s[2], 1, voile))
    let e = ici ? 1.6 : 0.9
    f.bord.forEach(s => p.aplat(x + s[0] - e / 2, y + s[1] - e / 2, e, e, ici ? 0xfffff3d6 | 0 : k))
  })
  // Port-Sec
  let vx = c.px(v.ville[0]), vz = c.pz(v.ville[1])
  p.pave(vx - 3, vz - 3, 6, 6, 1.5, CN.sombre); p.pave(vx - 2, vz - 2, 4, 4, 1, A.CRAIE)
  p.ecrire(1, 9.7, 'Port-Sec', vx + 13, vz + 3.2, A.CRAIE)
  // Chaque région : son nom, et à qui elle est
  v.regions.forEach((r, i) => {
    let f = cnForme(c, i), g = Infinity, d = 0, ou = CN.noms[i], w = Math.max(p.largeur(2, 10.7, r.nom), p.largeur(0, 9, r.dit))
    f.plein.forEach(s => { g = Math.min(g, s[0]); d = Math.max(d, s[0] + s[2]) })
    // À gauche : contre le haut de la région, là où finit vraiment son bord
    if (ou == 'gauche') { g = Infinity; f.plein.forEach(s => { if (s[1] < f.haut + 24) g = Math.min(g, s[0]) }) }
    let X = ou == 'gauche' ? x + g - w - 5 : ou == 'droite' ? x + d + 7 : x + (g + d - w) / 2, Y = ou == 'bas' ? y + f.bas + 13 : ou == 'gauche' ? y + f.haut + 9 : y + (f.haut + f.bas) / 2
    p.ecrire(2, 10.7, r.nom, X, Y, i == v.i ? A.OR : A.CRAIE)
    p.ecrire(1, 9, r.dit, ou == 'gauche' ? X + w - p.largeur(1, 9, r.dit) : X, Y + 11, CN.clairs[r.etat])
  })
  // Où aller : l'objectif choisi, puis les joueurs
  let b = cnBut(v)
  cnButs(v).forEach(q => { if (q.a && !q.fait && q != b) { let X = c.px(q.a[0]), Z = c.pz(q.a[1]); p.pave(X - 2.2, Z - 2.2, 4.4, 4.4, 1, CN.sombre); p.pave(X - 1.4, Z - 1.4, 2.8, 2.8, 0.6, A.OR) } })
  if (b && b.a) { let X = c.px(b.a[0]), Z = c.pz(b.a[1]); p.pave(X - 4, Z - 4, 8, 8, 4, CN.sombre); p.pave(X - 3, Z - 3, 6, 6, 3, A.OR) }
  v.groupe.forEach((q, i) => {
    if (q.x === undefined) return
    let X = Math.max(x + 4, Math.min(x + l - 4, c.px(q.x))), Z = Math.max(y + 4, Math.min(y + h - 4, c.pz(q.z)))
    p.pave(X - 3, Z - 3, 6, 6, 3, CN.sombre); p.pave(X - 2.2, Z - 2.2, 4.4, 4.4, 2.2, q.moi ? 0xffffffff | 0 : CN.amis[i % 4])
  })
  p.ecrire(1, 9, 'N', x + 7, y + 13, A.DOUX); p.aplat(x + 9.6, y + 15.5, 1, 6, A.DOUX)
  p.liberer()
  p.contour(x, y, l, h, 3, 0.8, A.BORD)
}

// ---- Qui fait quoi ----
function cnGroupe(p, A, v, x, y, l) {
  v.groupe.forEach((q, i) => {
    let Y = y + i * 15
    p.pave(x, Y - 6, 6, 6, 3, q.moi ? 0xffffffff | 0 : CN.amis[i % 4])
    let nom = q.moi ? 'Vous' : q.n, fin = p.ecrire(1, 9.7, p.court(1, 9.7, nom, 74), x + 11, Y, A.CRAIE)
    p.droite(0, 9.7, p.court(0, 9.7, q.fait, l - (fin - x) - 10), x + l, Y, A.DOUX)
  })
}

// ---- Les étapes ----
function cnButs(v) { let l = []; v.etapes.forEach(e => e.buts.forEach(b => l.push(b))); return l }
function cnBut(v) {
  let l = cnButs(v)
  return l.filter(b => b.cle == cnChoix)[0] || l.filter(b => b.cle == v.guide && !b.fait)[0] || l.filter(b => b.cle == v.prochain)[0] || null
}
function cnEtape(v, but) {
  let n = v.etapes.length
  if (cnOuverte >= 0 && cnOuverte < n) return cnOuverte
  for (let i = 0; i < n; i++) if (but && v.etapes[i].buts.indexOf(but) >= 0) return i
  return -1
}
function cnCoche(p, x, y, k) { // une coche de trois points de large, dessinée
  for (let i = 0; i < 3; i++) p.aplat(x + i, y + i, 1.6, 1.8, k)
  for (let i = 0; i < 5; i++) p.aplat(x + 2 + i, y + 2 - i, 1.6, 1.8, k)
}
function cnCadenas(p, cx, cy, k) { p.contour(cx - 2.2, cy - 4.4, 4.4, 6, 2.2, 1, k); p.pave(cx - 3.4, cy - 0.8, 6.8, 5, 1, k) }
function cnEtapes(a, p, A, v, but, x, y, l) {
  let ouverte = cnEtape(v, but), Y = y, R = 7
  v.etapes.forEach((e, i) => {
    let ici = i == ouverte, fini = e.etat == 'fait', cours = e.etat == 'cours', haut = Y, H = 20 + (ici ? e.buts.length * 20 + 2 : 0)
    let vise = a.zone('cn_etape_' + i, x, Y, l, 19, () => { cnOuverte = i; let q = e.buts.filter(b => !b.fait && !b.info)[0]; cnChoix = q ? q.cle : cnChoix })
    if (vise && !ici) p.pave(x - 4, Y, l + 8, 19, 4, A.CLAIR)
    if (i < v.etapes.length - 1) p.aplat(x + R - 0.6, haut + 10 + R, 1.2, H - 2 * R, fini ? CN.vert : A.FILET)
    p.pave(x, Y + 3, 2 * R, 2 * R, R, fini ? CN.vert : cours ? A.BRUN_FONCE : A.VIDE)
    if (fini) cnCoche(p, x + 3.6, Y + 10, A.PAPIER)
    else if (e.etat == 'attente') cnCadenas(p, x + R, Y + 10, A.ENCRE_DOUCE)
    else p.centrer(1, 9, String(i + 1), x + R, Y + 10, cours ? A.PAPIER : A.ENCRE_DOUCE)
    p.ecrire(2, 11, e.titre, x + 22, Y + 13.6, fini || e.etat == 'attente' ? A.ENCRE_DOUCE : A.ENCRE)
    p.droite(1, 9.7, e.compte, x + l, Y + 13.4, fini ? CN.vert : cours ? A.BRUN_FONCE : A.ENCRE)
    if (!fini && e.dit) p.droite(0, 9.7, e.dit, x + l - (e.compte ? 52 : 0), Y + 13.4, A.ENCRE_DOUCE)
    Y += 20
    if (!ici) return
    e.buts.forEach(b => { cnLigne(a, p, A, v, b, x + 22, Y, l - 22, b == but); Y += 20 })
    Y += 2
  })
  return Y
}
function cnLigne(a, p, A, v, b, x, y, l, choisi) {
  let vise = !b.info && a.zone('cn_but_' + b.cle, x, y, l, 19, () => { cnChoix = b.cle })
  if (choisi || vise) p.pave(x, y, l, 19, 4, choisi ? A.CASE : A.CLAIR)
  if (choisi) p.contour(x, y, l, 19, 4, 1.2, A.LAITON)
  p.objet(A.objet('minecraft:' + b.icone), x + 5, y + 1.5, 16)
  let fin = x + l - 7
  if (b.fait) { p.droite(1, 9.7, 'Fait', fin, y + 12.8, CN.vert); cnCoche(p, fin - p.largeur(1, 9.7, 'Fait') - 12, y + 9, CN.vert) }
  else p.droite(b.manque ? 1 : 0, 9.7, b.sous, fin, y + 12.8, b.manque ? CN.alerte : A.ENCRE_DOUCE)
  p.ecrire(choisi ? 1 : 0, 9.7, p.court(choisi ? 1 : 0, 9.7, b.texte, l - 36 - p.largeur(1, 9.7, b.fait ? 'Fait' : b.sous) - 14), x + 26, y + 12.8, b.fait ? A.ENCRE_DOUCE : A.ENCRE)
}

// ---- Ce qu'on y gagne ----
function cnGains(p, A, v, x, y, l) {
  p.aplat(x, y, l, 0.7, A.FILET)
  p.ecrire(2, 11, v.gains.every(q => q.eu) ? 'Gagné' : 'À gagner', x, y + 17, A.ENCRE)
  let X = x + 56, pas = (l - 56) / 2
  v.gains.forEach((q, i) => {
    let W = X + (i % 2) * pas, Y = y + 4 + Math.floor(i / 2) * 17
    p.objet(A.objet(q.icone.indexOf(':') < 0 ? 'minecraft:' + q.icone : q.icone), W, Y, 16)
    p.ecrire(0, 9.7, p.court(0, 9.7, q.texte, pas - 34), W + 21, Y + 11.6, A.ENCRE)
    if (q.eu) cnCoche(p, W + 25 + p.largeur(0, 9.7, q.texte), Y + 8, CN.vert)
  })
}

const cnPage = (a, p) => {
  let A = $CnAppli, t = Date.now()
  if (t - cnVueA > 900 && t - cnDemandeA > 900) cnDemander('')
  if (!cnVue) { p.centrer(2, 14, 'Un instant', a.x + a.l / 2, a.y + a.h / 2, A.DOUX); return }
  let v = cnVue, g = 226, x = a.x, y = a.y, dx = x + g + 9, dl = a.l - g - 9
  // À gauche : le pays, puis le groupe
  let hg = 15 * v.groupe.length + 13
  a.bois(x, y, g, a.h, false)
  cnCarte(a, p, A, v, x + 5, y + 5, g - 10, a.h - hg - 7)
  cnGroupe(p, A, v, x + 12, y + a.h - hg + 13, g - 24)
  // À droite : la région choisie
  let X = dx + 14, l = dl - 28, r = v.regions[v.i], but = cnBut(v)
  a.papier(dx, y, dl, a.h)
  p.ecrire(3, 18, r.nom, X, y + 25, A.ENCRE)
  let w = p.largeur(1, 9.7, r.dit) + 14
  p.pave(X + l - w, y + 11, w, 17, 4, CN.encres[r.etat]); p.centrer(1, 9.7, r.dit, X + l - w / 2, y + 19.5, A.PAPIER)
  // Le danger, puis ce qu'il faut porter
  // La réponse du serveur prend cette ligne quatre secondes : elle ne couvre rien
  let mot = t - cnMotA < 4000 ? cnMot : '', fin = X
  if (mot) p.ecrire(1, 9.7, p.court(1, 9.7, mot, l), X, y + 41.4, A.BRUN_FONCE)
  else {
    if (v.danger) {
      for (let i = 0; i < 3; i++) p.pave(X + i * 9, y + 34.5, 7, 7, 1.5, i < v.danger ? A.BRUN_FONCE : A.VIDE)
      fin = p.ecrire(0, 9.7, 'Danger ' + v.danger + ' sur 3', X + 31, y + 41.4, A.ENCRE_DOUCE) + 12
    }
    p.ecrire(1, 9.7, v.conseil || 'Vous êtes assez équipé', fin, y + 41.4, v.conseil ? CN.alerte : CN.vert)
  }
  cnEtapes(a, p, A, v, but, X, y + 47, l)
  let by = y + a.h - 34
  cnGains(p, A, v, X, by - 42, l)
  // Une seule grande action : agir si l'on y est, sinon y être guidé
  if (!but) { p.centrer(1, 9.7, 'La région est à vous', X + l / 2, by + 12, A.ENCRE_DOUCE); return }
  let agit = !!but.action && but.ok, suivi = v.guide == but.cle
  if (but.ferme) { p.pave(X, by, l, 24, 4, A.CASE); let m = 'Fermé tant que l’étape 1 n’est pas finie'; p.centrer(1, 9.7, m, X + l / 2 + 6, by + 12, A.ENCRE_DOUCE); cnCadenas(p, X + l / 2 - p.largeur(1, 9.7, m) / 2 - 5, by + 12, A.ENCRE_DOUCE) }
  else if (agit) a.bouton('cn_agir', X, by, l, 24, but.bouton, A.STYLE_LAITON, null, true, () => cnDemander(but.action))
  else if (but.a && !but.fait && but.sous != 'Ici' && !but.manque) a.bouton('cn_guider', X, by, l, 24, suivi ? 'Ne plus me guider' : 'Me guider', suivi ? A.STYLE_PAPIER : A.STYLE_LAITON, null, true, () => cnDemander(suivi ? 'guide:' : 'guide:' + but.cle))
  else { p.pave(X, by, l, 24, 4, A.CASE); p.centrer(1, 9.7, but.fait ? 'Déjà fait' : but.sous == 'Ici' ? 'Vous y êtes' : but.sous, X + l / 2, by + 12, A.ENCRE_DOUCE) }
}
// ---- Me guider : un seul repère, celui de l'objectif suivi. Rien n'est enregistré dans JourneyMap. ----
let cnRepere = '', cnPose = '', cnTour = 0, cnEntree = 0, cnFaute = false
function cnMarquer() {
  let api = Java.loadClass('journeymap.api.client.impl.ClientAPI').INSTANCE
  api.removeAllWaypoints('creux_guide')
  if (cnRepere) {
    let g = JSON.parse(cnRepere), Pos = Java.loadClass('net.minecraft.core.BlockPos')
    let w = Java.loadClass('journeymap.api.v2.common.waypoint.WaypointFactory')['createClientWaypoint(java.lang.String,net.minecraft.core.BlockPos,java.lang.String,java.lang.String,boolean)']('creux_guide', new Pos(g.x, g.y, g.z), g.nom, 'minecraft:overworld', false)
    w.setColor(0xf6d68c)
    w.setShowBeacon(true)
    api.addWaypoint('creux_guide', w)
  }
  cnPose = cnRepere
}
NetworkEvents.dataReceived('creux_conquete_guide', e => { cnRepere = String(e.data.getString('vue')) })
if (Platform.isLoaded('journeymap')) ClientEvents.tick(() => {
  if (!Client.player) { cnRepere = ''; cnPose = ''; cnEntree = 0; return }
  if (++cnTour % 10 || cnFaute) return
  if (!cnEntree) cnEntree = Date.now()
  if (cnRepere == cnPose || Date.now() - cnEntree < 12000) return // JourneyMap se prépare en entrant dans le monde
  try { cnMarquer() } catch (err) { cnFaute = true; console.error('[Conquête] repère : ' + err) }
})

if ($CnAppli) {
  $CnAppli.page('conquete', cnPage)
  NetworkEvents.dataReceived('creux_conquete_page', e => {
    try { cnRecevoir(String(e.data.getString('vue'))) } catch (err) { console.error('[Conquête] page : ' + err) }
  })
  NetworkEvents.dataReceived('creux_conquete_page_ferme', () => { if ($CnAppli.montre('conquete')) Java.loadClass('fr.creux.ecrans.Navigation').quitter() })
  ClientEvents.tick(() => { if (!Client.player && cnVue) { cnVue = null; cnZone = -1; cnChoix = ''; cnOuverte = -1 } })
}
