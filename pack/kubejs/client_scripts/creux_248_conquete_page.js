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

let cnVoulue = '', cnVoulueA = 0 // la région demandée depuis une carte et l'heure du clic ; au-delà de CN_VOULOIR ms, on prend ce que le serveur montre
const CN_VOULOIR = 1800
let cnVeillee = false
let cnZoom = 0, cnRelief = null, cnDemandee = '', cnDirect = '', cnGain = '', cnCadrer = false
function cnBastion(v) {
  let b = v.bastion
  if (!b) return ''
  if (b.cle) return b.cle
  // i est l'indice du pays entier. La liste visible peut avoir des trous.
  let nom = typeof cqPays != 'undefined' && cqPays && cqPays.noms[b.i]
  let ligne = v.region.bastions.find(q => q.nom == nom) || v.region.bastions.find(q => q.cle == cnDemandee)
  if (!ligne && !nom && !cnDemandee) ligne = v.region.bastions[b.i]
  return ligne ? ligne.cle : ''
}
function cnVisiter(cle, bastion, action, gain) {
  if (!cnVue || !cnVue.region || cnVue.region.cle != cle || bastion) cnVeillee = false
  cnGain = gain || ''
  cnDirect = ''
  cnDemandee = bastion
  cnDemandeA = Date.now()
  if (Client.player) Client.player.sendData('creux_conquete_page', { cle: cle, bastion: bastion, action: action })
}
function cnRetour() {
  if (!cnVue || !cnVue.region || !cnVue.bastion) return false
  cnVisiter(cnVue.region.cle, '', '')
  return true
}
function cnDemander(action, vue) {
  let v = vue || cnVue
  if (action && !v) return
  if (v && v.region) return cnVisiter(v.region.cle, cnBastion(v), action)
  cnDemandeA = Date.now()
  if (cnVoulue && cnDemandeA - cnVoulueA >= CN_VOULOIR) cnVoulue = ''
  if (!action && cnVoulue) return cnVouloir()
  if (Client.player) Client.player.sendData('creux_conquete_page', action ? { cle: v.regions[v.i].cle, action: action } : { zone: cnZone, action: '' })
}
function cnVouloir() { if (Client.player) Client.player.sendData('creux_conquete_page', { zone: cnZone, cle: cnVoulue, bastion: '', action: '' }) }
function cnRecevoir(json) {
  let v = JSON.parse(json)
  // Une réponse partie avant le clic montrerait la région où l'on se tient.
  if (cnVoulue && Date.now() - cnVoulueA < CN_VOULOIR && (v.region || v.regions[v.i] || {}).cle != cnVoulue) return
  cnVoulue = ''
  let precedent = cnVue && cnVue.region
  let attendu = cnDemandee
  if (v.region && v.bastion) {
    v.bastion.cle = cnBastion(v)
    if (!v.region.bastions.some(b => b.cle == v.bastion.cle)) v.bastion = null
    else v.bastion.guide = v.guide
  }
  // Un rafraîchissement parti avant le clic ne remplace pas la fiche attendue. Le prochain, 900 ms plus tard, passe toujours.
  if (attendu && precedent && !v.note && v.region && v.region.cle == precedent.cle && (!v.bastion || v.bastion.cle != attendu)) return
  if (!cnVue || cnVue.i != v.i || !!precedent != !!v.region || v.region && (precedent.cle != v.region.cle || cnBastion(cnVue) != cnBastion(v))) {
    cnChoix = ''; cnOuverte = -1
    if (!precedent || !v.region || precedent.cle != v.region.cle) cnZoom = 0
  }
  // Sur un premier accès depuis la grande carte, le serveur peut commencer par la région.
  if (!v.region || v.bastion || !v.region.bastions.some(b => b.nom == cnDirect)) cnDirect = ''
  if (cnGain && v.bastion && v.bastion.cle == cnDemandee) {
    let cle = cnGain == 'voyage' ? 'partir' : 'suite'
    let index = v.bastion.etapes.findIndex(e => e.buts.some(b => b.cle == cle) || cle == 'suite' && e.titre == 'Ramener un artisan')
    if (index >= 0) { cnOuverte = index; cnChoix = cle; cnCadrer = true }
    cnGain = ''
  }
  cnDemandee = ''
  if (!v.region || !v.region.veillee || v.bastion || !precedent || precedent.cle != v.region.cle) cnVeillee = false
  cnVue = v; cnVueA = Date.now(); cnZone = typeof v.i == 'number' ? v.i : -1
  if (v.note) { cnMot = String(v.note); cnMotA = cnVueA }
}
// « cle » vient d'une carte de « Ce soir » : la région voulue, même si l'on se tient dans une autre.
function cnRegion(i, cle) {
  cnVoulue = ''
  if (cle) {
    cnVue = null; cnZone = i; cnChoix = ''; cnOuverte = -1; cnDirect = ''; cnDemandee = ''; cnGain = ''
    cnVoulue = cle; cnVoulueA = cnDemandeA = Date.now()
    return cnVouloir()
  }
  let nom = typeof cqPays != 'undefined' && cqPays ? cqPays.noms[i] : ''
  if (cnVue && cnVue.region) {
    let b = cnVue.region.bastions.find(q => q.nom == nom)
    if (b) return cnVisiter(cnVue.region.cle, b.cle, '')
    cnVue = null
  } else if (i == cnZone) return
  cnDirect = nom
  cnZone = typeof i == 'number' ? i : -1; cnChoix = ''; cnOuverte = -1
  cnDemander('')
}

// ---- Le pays ----
function cnCadre(x, y, l, h) {
  let k = h / CN.hauteur
  return { x: x, y: y, l: l, h: h, k: k, px: v => x + l / 2 + (v - CN.centre[0]) * k, pz: v => y + h / 2 + (v - CN.centre[1]) * k }
}
// Le contour et l'intérieur d'une région, calculés une fois par taille d'écran.
function cnForme(c, i) {
  let cle = cnVue.regions[i].position + ':' + Math.round(c.h * 10)
  if (cnFormes[cle]) return cnFormes[cle]
  return cnFormes[cle] = cnTracer(c, cnVue.regions[i].contour)
}
function cnTracer(c, contour) {
  let t = contour.map(v => [c.px(v[0]) - c.x, c.pz(v[1]) - c.y]), plein = [], bord = [], pas = 1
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
  return { plein: plein, bord: bord, haut: haut, bas: bas }
}
function cnFond(p, c) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    let x0 = CN.bord[0] + i * CN.tuile, z0 = CN.bord[1] + j * CN.tuile
    let a = Math.max(c.x, c.px(x0)), b = Math.min(c.x + c.l, c.px(x0 + CN.tuile)), u = v => (v - c.px(x0)) / (CN.tuile * c.k), w = v => (v - c.pz(z0)) / (CN.tuile * c.k)
    let haut = Math.max(c.y, c.pz(z0)), bas = Math.min(c.y + c.h, c.pz(z0 + CN.tuile)), id = i + '_' + j
    if (b <= a || bas <= haut) continue
    if (!cnImages[id]) cnImages[id] = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('creux:textures/gui/pays/2_' + id + '.png')
    p.image(cnImages[id], a, haut, b - a + .5, bas - haut + .5, 0, u(a), w(haut), u(b), w(bas), 0)
  }
}
function cnCarte(a, p, A, v, x, y, l, h) {
  let c = cnCadre(x, y, l, h)
  p.cadrer(x, y, l, h)
  p.aplat(x, y, l, h, 0xff24323a | 0)
  cnFond(p, c)
  p.aplat(x, y, l, h, 0x8c1c130e | 0) // le pays s'efface : ses couleurs disent le danger, pas le maître
  v.regions.forEach((r, i) => {
    if (!r.contour.length || r.position >= CN.noms.length) return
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
    if (!r.contour.length || r.position >= CN.noms.length) return
    let f = cnForme(c, i), g = Infinity, d = 0, ou = CN.noms[r.position], w = Math.max(p.largeur(2, 10.7, r.nom), p.largeur(0, 9, r.dit))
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
  return l.filter(b => b.cle == cnChoix)[0] || l.filter(b => b.cle == v.guide && !b.fait)[0] || l.filter(b => b.cle == v.prochain)[0] || (v.prochain && v.prochain.texte ? v.prochain : null)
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
    let vise = a.zone('cn_serie_etape_' + i, x, Y, l, 19, () => { cnOuverte = i; let q = e.buts.filter(b => !b.fait && !b.info)[0]; cnChoix = q ? q.cle : cnChoix })
    if (vise && !ici) p.pave(x - 4, Y, l + 8, 19, 4, A.CLAIR)
    if (i < v.etapes.length - 1) p.aplat(x + R - 0.6, haut + 10 + R, 1.2, H - 2 * R, fini ? CN.vert : A.FILET)
    p.pave(x, Y + 3, 2 * R, 2 * R, R, fini ? CN.vert : cours ? A.BRUN_FONCE : A.VIDE)
    if (fini) cnCoche(p, x + 3.6, Y + 10, A.PAPIER)
    else if (e.etat == 'attente') cnCadenas(p, x + R, Y + 10, A.ENCRE_DOUCE)
    else p.centrer(1, 9, String(i + 1), x + R, Y + 10, cours ? A.PAPIER : A.ENCRE_DOUCE)
    let fin = x + l - (e.compte ? p.largeur(1, 9.7, e.compte) + 6 : 0)
    let titre = p.court(2, 11, e.titre, fin - x - 25)
    p.ecrire(2, 11, titre, x + 22, Y + 13.6, fini || e.etat == 'attente' ? A.ENCRE_DOUCE : A.ENCRE)
    p.droite(1, 9.7, e.compte || '', x + l, Y + 13.4, fini ? CN.vert : cours ? A.BRUN_FONCE : A.ENCRE)
    if (!fini && e.dit) p.droite(0, 9.7, p.court(0, 9.7, e.dit, Math.max(0, fin - x - 28 - p.largeur(2, 11, titre))), fin, Y + 13.4, A.ENCRE_DOUCE)
    Y += 20
    if (!ici) return
    e.buts.forEach(b => { cnLigne(a, p, A, v, b, x + 22, Y, l - 22, b == but); Y += 20 })
    Y += 2
  })
  return Y
}
function cnLigne(a, p, A, v, b, x, y, l, choisi) {
  let vise = !b.info && a.zone('cn_serie_but_' + b.cle, x, y, l, 19, () => { cnChoix = b.cle })
  if (choisi || vise) p.pave(x, y, l, 19, 4, choisi ? A.CASE : A.CLAIR)
  if (choisi) p.contour(x, y, l, 19, 4, 1.2, A.LAITON)
  p.objet(A.objet(b.icone.indexOf(':') < 0 ? 'minecraft:' + b.icone : b.icone), x + 5, y + 1.5, 16)
  let fin = x + l - 7, sous = p.court(b.manque ? 1 : 0, 9.7, b.sous || '', l * .46)
  if (b.fait) { p.droite(1, 9.7, 'Fait', fin, y + 12.8, CN.vert); cnCoche(p, fin - p.largeur(1, 9.7, 'Fait') - 12, y + 9, CN.vert) }
  else p.droite(b.manque ? 1 : 0, 9.7, sous, fin, y + 12.8, b.manque ? CN.alerte : A.ENCRE_DOUCE)
  p.ecrire(choisi ? 1 : 0, 9.7, p.court(choisi ? 1 : 0, 9.7, b.texte, l - 36 - p.largeur(1, 9.7, b.fait ? 'Fait' : sous) - 14), x + 26, y + 12.8, b.fait ? A.ENCRE_DOUCE : A.ENCRE)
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
  if (cnDirect && cnVue && cnVue.region && t - cnDemandeA > 150) {
    let b = cnVue.region.bastions.find(q => q.nom == cnDirect)
    if (b) cnVisiter(cnVue.region.cle, b.cle, '')
  }
  if (t - cnVueA > 900 && t - cnDemandeA > 900) cnDemander('')
  if (!cnVue) { p.centrer(2, 14, 'Un instant', a.x + a.l / 2, a.y + a.h / 2, A.DOUX); return }
  let v = cnVue, g = 226, x = a.x, y = a.y, dx = x + g + 9, dl = a.l - g - 9
  if (v.region) return cnTerritoire(a, p, A, v)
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
  cnAction(a, p, A, v, but, X, by, l)
}
function cnAction(a, p, A, v, but, X, by, l) {
  if (!but) { p.centrer(1, 9.7, 'Cet endroit est à vous', X + l / 2, by + 12, A.ENCRE_DOUCE); return }
  let source = cnVue
  let envoyer = action => { if (cnVue && source == cnVue) cnDemander(action, v) }
  let agit = !!but.action && but.ok && !(but.sous == 'Ici' && but.action.indexOf('guide:') == 0), suivi = !!v.guide && v.guide == but.cle
  if (but.ferme) { p.pave(X, by, l, 24, 4, A.CASE); let m = p.court(1, 9.7, but.refus || 'Finir l’étape précédente', l - 24); p.centrer(1, 9.7, m, X + l / 2 + 6, by + 12, A.ENCRE_DOUCE); cnCadenas(p, X + l / 2 - p.largeur(1, 9.7, m) / 2 - 5, by + 12, A.ENCRE_DOUCE) }
  else if (agit && !(suivi && but.action.indexOf('guide:') == 0)) a.bouton('cn_agir', X, by, l, 24, p.court(1, 9.7, but.bouton || 'Agir', l - 10), A.STYLE_LAITON, null, true, () => envoyer(but.action))
  else if (but.a && !(but.action && but.action.indexOf('guide:') == 0 && !but.ok) && !but.fait && but.sous != 'Ici' && !but.manque) a.bouton('cn_guider', X, by, l, 24, suivi ? 'Ne plus me guider' : 'Me guider', suivi ? A.STYLE_PAPIER : A.STYLE_LAITON, null, true, () => envoyer(suivi ? 'guide:' : 'guide:' + but.cle))
  else { p.pave(X, by, l, 24, 4, A.CASE); p.centrer(1, 9.7, but.fait ? 'Déjà fait' : but.sous == 'Ici' ? 'Vous y êtes' : but.sous, X + l / 2, by + 12, A.ENCRE_DOUCE) }
}
// ---- Me guider : un seul repère, celui de l'objectif suivi. Rien n'est enregistré dans JourneyMap. ----
let cnRepere = '', cnPose = '', cnTour = 0, cnEntree = 0, cnFaute = false, cnNettoyage = false
function cnAnnulerRepere() {
  cnNettoyage = cnNettoyage || !!cnPose
  cnRepere = ''
}
function cnMarquer(api) {
  let g = JSON.parse(cnRepere), Pos = Java.loadClass('net.minecraft.core.BlockPos')
  let w = Java.loadClass('journeymap.api.v2.common.waypoint.WaypointFactory')['createClientWaypoint(java.lang.String,net.minecraft.core.BlockPos,java.lang.String,java.lang.String,boolean)']('creux_guide', new Pos(g.x, g.y, g.z), g.nom, 'minecraft:overworld', false)
  w.setColor(0xf6d68c)
  w.setShowBeacon(true)
  api.addWaypoint('creux_guide', w)
  cnPose = cnRepere
}
NetworkEvents.dataReceived('creux_conquete_guide', e => {
  let vue = String(e.data.getString('vue'))
  if (vue) cnRepere = vue
  else cnAnnulerRepere()
})
if (Platform.isLoaded('journeymap')) {
  ClientEvents.loggedOut(() => { cnAnnulerRepere(); cnEntree = 0 })
  ClientEvents.tick(() => {
    if (!Client.player) { cnAnnulerRepere(); cnEntree = 0; return }
    if (++cnTour % 10) return
    if (!cnEntree) cnEntree = Date.now()
    let poser = cnRepere && (cnRepere != cnPose || cnNettoyage) && Date.now() - cnEntree >= 12000
    if (!cnNettoyage && !poser) return
    try {
      let api = Java.loadClass('journeymap.api.client.impl.ClientAPI').INSTANCE
      api.removeAllWaypoints('creux_guide')
      cnPose = ''
      cnNettoyage = false
      if (poser) cnMarquer(api)
      cnFaute = false
    } catch (err) {
      if (!cnFaute) console.error('[Conquête] repère : ' + err)
      cnFaute = true
    }
  })
}

function cnVider() {
  cnVue = null; cnVoulue = ''; cnDirect = ''; cnDemandee = ''; cnGain = ''; cnCadrer = false; cnMot = ''; cnZone = -1
  cnVeillee = false
  cnChoix = ''; cnOuverte = -1; cnFormes = {}; cnRelief = null; cnZoom = 0
  cnVueA = 0; cnMotA = 0; cnDemandeA = 0
}
function cnActive() { return Client.player && Client.player.isAlive() && $CnAppli.montre('conquete') }
if ($CnAppli) {
  let inscrit = false
  if (Platform.isLoaded('creux_hud')) {
    try { Java.loadClass('fr.creux.hud.PageConquete').inscrire(cnPage, cnRetour); inscrit = true }
    catch (err) { console.info('[Conquête] Retour par le titre de la fiche') }
  }
  if (!inscrit) $CnAppli.page('conquete', cnPage)
  NetworkEvents.dataReceived('creux_conquete_pays', () => cnVider())
  NetworkEvents.dataReceived('creux_conquete_page', e => {
    if (!cnActive()) return
    try { cnRecevoir(String(e.data.getString('vue'))) } catch (err) { console.error('[Conquête] page : ' + err) }
  })
  NetworkEvents.dataReceived('creux_conquete_page_ferme', () => {
    cnVider()
    if ($CnAppli.montre('conquete')) Java.loadClass('fr.creux.ecrans.Navigation').quitter()
  })
  ClientEvents.tick(() => { if ((cnVue || cnDemandeA) && !cnActive()) cnVider() })
  ClientEvents.loggedOut(() => cnVider())
}

// D-307. Le relief et le danger sont publics. Seul le paquet donne les noms et les lieux.
function cnFanion(p, x, y, e, pris) {
  p.pave(x - e, y - e, 3.5 * e, 19 * e, e, CN.sombre)
  p.aplat(x, y, 1.6 * e, 17 * e, 0xffffdb8d | 0)
  p.pave(x + e, y, 16 * e, 13 * e, e, CN.sombre)
  p.aplat(x + 2 * e, y + e, 14 * e, 11 * e, pris ? CN.etats[2] : 0xff885319 | 0)
  if (pris) cnCoche(p, x + 5 * e, y + 6 * e, -1)
  else for (let i = -3; i <= 3; i++) p.aplat(x + (5 + Math.abs(i)) * e, y + (6 + i) * e, (8 - 2 * Math.abs(i)) * e, e, 0xffffe7ae | 0)
}
function cnZoomCarte(r, x, y, l, h) {
  let t = CARTE_PAYS.terres.find(q => q.nom == r.territoire) || CARTE_PAYS.terres[r.territoire]
  if (!t) return null
  let val = t == CARTE_PAYS.terres[0], k = Math.min(l / (val ? 13950 : 6 * t.r), h / (val ? 7600 : 4 * t.r)) * Math.pow(1.45, cnZoom)
  let cx = val ? -325 : t.c[0], cz = val ? -6538 - cnZoom * 530 : t.c[1]
  let c = { x: x, y: y, l: l, h: h, k: k, px: u => x + l / 2 + (u - cx) * k, pz: v => y + h / 2 + (v - cz) * k }
  if (!cnRelief || cnRelief.t != t || cnRelief.k != k || cnRelief.h != h || cnRelief.l != l) cnRelief = { t: t, k: k, h: h, l: l, f: cnTracer(c, t.t) }
  return c
}
function cnPlan(a, p, A, v, x, y, l, h, but) {
  let r = v.region, c = cnZoomCarte(r, x, y, l, h)
  if (!c) return
  let X = c.px, Y = c.pz, f = cnRelief.f
  p.cadrer(x, y, l, h)
  p.aplat(x, y, l, h, 0xff24323a | 0)
  cnFond(p, c)
  p.aplat(x, y, l, h, 0x601c130e)
  f.plein.forEach(s => {
    let debut = Math.max(0, s[0]), fin = Math.min(l, s[0] + s[2])
    if (s[1] >= 0 && s[1] < h && fin > debut) p.aplat(x + debut, y + s[1], fin - debut, 1, r.etat == 'prise' ? 0x89388fe3 | 0 : 0x5078be64)
  })
  f.bord.forEach(s => {
    if (s[0] >= 0 && s[0] <= l && s[1] >= 0 && s[1] <= h) p.aplat(x + s[0] - .7, y + s[1] - .7, 1.4, 1.4, 0xfffff3d6 | 0)
  })
  let reserve = [], libre = (u, w, L, H) => u >= x + 2 && u + L < x + l - 2 && w >= y + 22 && w + H < y + h - 2 &&
    !reserve.some(b => u < b[2] && u + L > b[0] && w < b[3] && w + H > b[1])
  let prendre = (u, w, L, H) => reserve.push([u, w, u + L, w + H])
  let marquer = (u, w, s, couleur) => {
    let L = p.largeur(2, 10.5, s) + 6
    for (let d of [0, 13, -13, 26, -26, 39, -39]) for (let U of [u + 7, u - L - 7]) {
      let W = w - 7 + d
      if (!libre(U, W, L, 13)) continue
      prendre(U, W, L, 13)
      p.pave(U, W, L, 13, 2, 0xb01c130e | 0)
      p.ecrire(2, 10.5, s, U + 3, W + 10, couleur)
      return
    }
  }
  let point = (u, w, rayon, couleur) => {
    prendre(u - rayon, w - rayon, 2 * rayon, 2 * rayon)
    p.pave(u - rayon - 1, w - rayon - 1, 2 * rayon + 2, 2 * rayon + 2, rayon + 1, CN.sombre)
    p.pave(u - rayon, w - rayon, 2 * rayon, 2 * rayon, rayon, couleur)
  }
  p.aplat(x, y, l, 22, 0xb01c130e | 0)
  p.centrer(1, 9.4, 'N', x + 11, y + 11, A.CRAIE)
  // Flèche du nord, pointe en haut et base échancrée.
  for (let i = 0; i < 7; i++) {
    let rayon = (i + 1) / 3
    p.aplat(x + 11 - rayon, y + 17 + i, 2 * rayon, 1, A.CRAIE)
  }
  for (let sens of [-1, 1]) {
    p.aplat(x + 10 + sens * 1.7, y + 24, 2, 1, A.CRAIE)
    p.aplat(x + 10.5 + sens * 2.5, y + 25, 1, 1, A.CRAIE)
  }
  let milieu = x + l / 2, d = r.danger || 0
  p.centrer(3, 12, r.nom, milieu, y + 13, A.OR)
  let danger = (d, u, w, taille) => p.pixels(GC_ICONES, u, w, taille || 11, d ? 0 : 32, d ? (d - 1) * 16 : 0, d ? 1 + d * 8 : 9, 9, 128, 64, d ? -1 : 0xff78be64 | 0)
  danger(d, milieu - p.largeur(3, 12, r.nom) / 2 - 15, y + 13)
  let index = v.regions.findIndex(q => q.cle == r.cle)
  for (let sens of [-1, 1]) {
    let pas = sens // Rhino : au clic, « sens » vaudrait toujours 1
    let U = x + l - 21, W = y + (sens < 0 ? 5 : 24)
    let vise = a.zone('cn_zoom' + sens, U, W, 16, 16, () => { cnZoom = Math.max(-1, Math.min(2, cnZoom + pas)) })
    p.pave(U, W, 16, 16, 3, vise ? A.BOIS_VISE : CN.sombre)
    p.centrer(1, 12, sens < 0 ? '−' : '+', U + 8, W + 8, A.CRAIE)
    prendre(U, W, 16, 16)
    if (v.regions.length > 1) {
      let autre = v.regions[(index + sens + v.regions.length) % v.regions.length]
      a.bouton('cn_autre' + sens, milieu + sens * (l / 2 - 35) - 8, y + 5, 16, 16, sens < 0 ? '<' : '>', A.STYLE_SOMBRE, null, true, () => cnVisiter(autre.cle, '', ''))
    }
  }
  let lieux = []
  if (v.ville) {
    let u = X(v.ville[0]), w = Y(v.ville[1])
    p.pave(u - 3, w - 3, 6, 6, 1, CN.sombre); p.aplat(u - 2, w - 2, 4, 4, A.CRAIE)
    prendre(u - 3, w - 3, 6, 6)
    lieux.push([u, w, 'Port-Sec', A.CRAIE])
  }
  if (r.chef.a) {
    let u = X(r.chef.a[0]), w = Y(r.chef.a[1])
    prendre(u - 6, w - 7, 12, 14)
    p.pave(u - 6, w - 7, 12, 14, 2, CN.sombre)
    if (r.chef.etat == 'verrou') cnCadenas(p, u, w, A.CRAIE)
    else if (r.chef.etat == 'vaincu') cnCoche(p, u - 3.5, w, A.OR)
    else p.centrer(1, 11, '!', u, w, A.OR)
  }
  r.bastions.forEach(b => {
    if (!b.a) return
    let u = X(b.a[0]), w = Y(b.a[1]), pris = b.etat == 'pris'
    if (u < x + 8 || u > x + l - 10 || w < y + 22 || w > y + h - 2) return
    if (v.ville && Math.abs(u - X(v.ville[0])) < 16 && Math.abs(w - Y(v.ville[1])) < 16) u = X(v.ville[0]) - 16
    prendre(u - 5, w - 13, 15, 14)
    if (a.zone('cn_lieu_' + b.cle, u - 5, w - 13, 15, 14, () => cnVisiter(r.cle, b.cle, ''))) p.contour(u - 6, w - 14, 17, 16, 2, 1, A.OR)
    cnFanion(p, u - 4, w - 12, .75, pris)
    lieux.push([u, w, b.nom, pris ? CN.clairs[2] : A.OR])
  })
  if (v.bastion) cnButs(v.bastion).forEach(b => { if (!b.fait && b.a && b != but) point(X(b.a[0]), Y(b.a[1]), 1.6, A.OR) })
  if (but && but.a) {
    let u = X(but.a[0]), w = Y(but.a[1])
    if (!libre(u - 4, w - 4, 8, 8)) w += 11
    point(u, w, 3.3, A.OR)
  }
  v.groupe.forEach((q, i) => {
    if (q.x === undefined) return
    let u = Math.max(x + 5, Math.min(x + l - 5, X(q.x))), w = Math.max(y + 26, Math.min(y + h - 5, Y(q.z)))
    for (let off of [0, 7, -7, 14, -14, 21, -21]) if (libre(u + off - 3, w - 3, 6, 6)) { u += off; break }
    point(u, w, 2.3, q.moi ? -1 : CN.amis[i % 4])
  })
  lieux.forEach(q => marquer(q[0], q[1], q[2], q[3]))
  CARTE_PAYS.terres.forEach(t => {
    let u = X(t.c[0]), w = Y(t.c[1])
    if (t != cnRelief.t && libre(u - 16, w - 6, 32, 12)) { danger(t.d, u, w); prendre(u - 16, w - 6, 32, 12) }
  })
  p.liberer()
  p.contour(x, y, l, h, 3, .8, A.BORD)
  let u = x + 6, w = y + h + 12
  ;['Facile', 'Équipé', 'Dur', 'Très dur', 'À nous'].forEach((s, i) => {
    if (i == 4) cnFanion(p, u, w - 6, .7, true)
    let largeur = [9, 9, 17, 25, 13][i]
    if (i < 4) {
      p.aplat(u, w - 4, 8, 8, GC.fonds[i])
      u += 10
      danger(i, u + largeur / 2, w, 9)
    }
    u = p.ecrire(0, 9.3, s, u + largeur + 3, w + 3, A.CRAIE) + 8
  })
}

function cnEtatBastion(b) { return b.etat == 'pris' ? 'Pris' : b.etat == 'perdu' ? 'Perdu' : b.etat == 'cours' ? 'En cours' : 'À prendre' }
function cnListe(a, p, A, v, x, y, l, h, note) {
  let r = v.region, n = r.bastions.length, pris = r.bastions.filter(b => b.etat == 'pris').length
  p.ecrire(3, 17, p.court(3, 17, r.nom, l - 62), x, y + 23, A.ENCRE)
  p.droite(3, 17, r.pct + ' %', x + l, y + 23, A.BRUN_FONCE)
  p.jauge(x, y + 30, l, 5, r.pct / 100, A.VIDE, r.pct == 100 ? CN.etats[2] : 0xffb46a18 | 0)
  r.pas.forEach(q => p.aplat(x + l * q / 100 - .5, y + 29, 1, 7, A.ENCRE_DOUCE))
  if (note) p.ecrire(1, 9.7, p.court(1, 9.7, note, l), x, y + 48, A.BRUN_FONCE)
  else {
    p.ecrire(1, 9.7, 'Niveau ' + r.niveau, x, y + 48, A.ENCRE_DOUCE)
    p.droite(1, 9.7, p.court(1, 9.7, r.conseil || 'Vous êtes assez équipé', l - 60), x + l, y + 48, r.conseil ? CN.alerte : CN.vert)
  }
  p.ecrire(2, 11, n < (r.etapes ? r.etapes[1].total : r.pas.length) ? 'Avant-postes repérés' : 'Avant-postes', x, y + 64, A.ENCRE)
  let total=r.etapes?r.etapes[1].total:n
  p.droite(1,9.7,total?pris+'/'+total:'À découvrir',x+l,y+64,A.BRUN_FONCE)
  // La molette et le clavier font défiler les bastions seuls. Le chef et les gains restent lisibles.
  let place = h - 130 - 21 - 18 - Math.ceil(r.gains.length / 2) * 15
  let Y = y + 69 - a.defiler('cn_ligne_', x, y + 69, l, place, 27 * n)
  try {
    r.bastions.forEach(b => {
      let vise = a.zone('cn_ligne_' + b.cle, x, Y, l, 24, () => cnVisiter(r.cle, b.cle, ''))
      p.pave(x, Y, l, 24, 4, vise || b.etat != 'pris' ? A.CLAIR : A.CASE)
      if (vise || b.etat == 'cours') p.contour(x, Y, l, 24, 4, 1.15, A.LAITON)
      cnFanion(p, x + 7, Y + 5, .84, b.etat == 'pris')
      p.ecrire(2, 11.4, p.court(2, 11.4, b.nom, l - 150), x + 28, Y + 16, A.ENCRE)
      p.droite(1, 9.7, cnEtatBastion(b), x + l - 65, Y + 15, b.etat == 'pris' ? CN.encres[2] : b.etat == 'perdu' ? CN.alerte : A.BRUN_FONCE)
      p.aplat(x + l - 54, Y + 5, .65, 14, A.FILET)
      p.ecrire(1, 9.7, 'Détails  >', x + l - 46, Y + 15, A.BRUN_FONCE)
      Y += 27
    })
  } finally { a.finDefiler() }
  Y = y + 69 + Math.min(27 * n, place)
  let chef = r.chef, verrou = chef.etat == 'verrou', couleur = verrou ? A.ENCRE_DOUCE : A.ENCRE
  let chasse=r.etapes && r.etapes[0], acces=r.chasseAcces
  let suite=chasse && chasse.faits<chasse.total?'Chasse '+chasse.faits+'/'+chasse.total+(chasse.faits<acces?' · accès à '+acces:''):chef.dit
  if (verrou) cnCadenas(p, x + 13, Y + 9, couleur)
  else if (chef.etat == 'vaincu') cnCoche(p, x + 9, Y + 9, CN.vert)
  else p.centrer(1, 12, '!', x + 13, Y + 9, A.BRUN_FONCE)
  let fin = p.ecrire(2, 11, p.court(2, 11, chef.nom, l * .46), x + 28, Y + 13, couleur)
  p.droite(0, 9.7, p.court(0, 9.7, chef.etat == 'pret' ? 'Le chef vous attend' : suite, x + l - fin - 15), x + l - 8, Y + 13, couleur)
  cnLots(p, A, r.gains, x, Y + 21, l, false, a, r)
}
function cnLots(p, A, gains, x, y, l, compact, a, r) {
  p.aplat(x, y, l, .65, A.FILET)
  // Le registre du butin peut rester fermé après la victoire.
  let gagne = gains.every(g => g.eu || r && r.pct == 100 && g.cle == 'butin')
  if (!compact) p.ecrire(2, 11, gagne ? 'Gagné' : 'À gagner', x, y + 14, A.ENCRE)
  gains.forEach((g, i) => {
    let u = x + i % 2 * l / 2, w = y + (compact ? 3 : 18) + 15 * Math.floor(i / 2)
    // Dans le Val, la scierie des Abords accueille l’artisan et permet les deux trajets.
    let cible = r && g.eu && (g.cle == 'artisan' || g.cle == 'voyage') &&
      r.bastions.find(b => b.etat == 'pris' && b.cle == (g.bastion || (r.cle == 'val' ? 'abords' : '')))
    let texte = cible && g.cle == 'artisan' ? 'Artisan en ville' : g.texte
    if (gagne && !g.eu && g.cle == 'butin') texte = 'Butin non reçu'
    if (cible && a.zone('cn_gain_' + g.cle, u, w - 1, l / 2 - 3, 14, () => cnVisiter(r.cle, cible.cle, '', g.cle)))
      p.pave(u, w - 1, l / 2 - 3, 14, 3, A.CLAIR)
    p.objet(A.objet(g.icone.indexOf(':') < 0 ? 'minecraft:' + g.icone : g.icone), u, w, 12)
    let fin = p.ecrire(1, 9.7, p.court(1, 9.7, texte, l / 2 - (g.eu ? 33 : 20)), u + 17, w + 10, cible ? A.BRUN_FONCE : A.ENCRE)
    if (cible) p.aplat(u + 17, w + 12, fin - u - 17, .65, A.LAITON)
    if (g.eu) cnCoche(p, fin + 4, w + 6, CN.vert)
  })
}
function cnFiche(a, p, A, v, x, y, l, h, but, note) {
  let r = v.region, b = v.bastion, ligne = r.bastions.find(q => q.cle == cnBastion(v))
  if (typeof a.retourInterne == 'function') a.retourInterne('Retour à la région', () => cnRetour()) // le bas de page dit où mène Échap
  if (a.zone('cn_retour', x, y, l, 22, cnRetour)) p.pave(x, y + 2, l, 20, 3, A.CLAIR)
  p.ecrire(1, 10, '<   ' + r.nom, x, y + 17, A.BRUN_FONCE)
  p.droite(1, 10, r.pct + ' %', x + l, y + 17, A.BRUN_FONCE)
  if (!ligne) return
  p.ecrire(3, 17, p.court(3, 17, ligne.nom, l - 70), x, y + 40, A.ENCRE)
  p.droite(1, 10, cnEtatBastion(ligne), x + l, y + 40, ligne.etat == 'pris' ? CN.encres[2] : A.BRUN_FONCE)
  let g = b.garnison, debut = 46
  if (g && g.total && ligne.etat != 'pris') {
    p.ecrire(1, 10, 'Garnison', x, y + 56, A.ENCRE_DOUCE)
    p.jauge(x + 49, y + 51, l - 49, 5, g.reste / g.total, A.VIDE, A.BRUN_FONCE)
    debut = 64
  }
  let etape = b.etapes[cnEtape(b, but)]
  let total = 20 * b.etapes.length + (etape ? 20 * etape.buts.length + 2 : 0)
  let place = h - debut - 63 - 7 - Math.ceil(b.gains.length / 2) * 15
  place = 20 * Math.floor((place - 2) / 20) + 2
  if (cnCadrer) {
    // Ouvrir directement sur l'étape du gain, même si la liste a déjà défilé.
    let haut = Math.max(0, Math.min(20 * cnOuverte, total - place))
    p.placer('dcn_serie_', haut)
    p.placer('ecn_serie_', haut)
    cnCadrer = false
  }
  let Y = y + debut - a.defiler('cn_serie_', x, y + debut, l, place, total)
  try { cnEtapes(a, p, A, b, but, x, Y, l) } finally { a.finDefiler() }
  if (note) p.ecrire(1, 9.7, p.court(1, 9.7, note, l), x, y + debut + place + 16, A.BRUN_FONCE)
  else cnLots(p, A, b.gains, x, y + debut + place + 4, l, true)
}
function cnPreparatifs(a, p, A, v, x, y, l, h, note) {
  let liste = v.region.veillee, dons = liste.some(q => q.matieres.length)
  let debut = dons ? 46 : 34, haut = y + debut, place = h - 64 - debut, largeurBouton = 62
  let total = 0
  liste.forEach(q => { total += 35 + (q.geste ? 19 : q.matieres.length * 43) })
  p.ecrire(3, 17, 'Veillée d’armes', x, y + 23, A.ENCRE)
  if (note) p.droite(1, 9.7, p.court(1, 9.7, note, l - 160), x + l, y + 23, A.BRUN_FONCE)
  if (dons) p.droite(0, 9.7, 'Inachevé à la victoire : dons rendus', x + l, y + 38, A.ENCRE_DOUCE)
  let Y = haut - a.defiler('cn_veillee_don_', x, haut, l, place, total)
  try {
    liste.forEach(q => {
      p.aplat(x, Y, l, .65, A.FILET)
      p.objet(A.objet(q.icone), x, Y + 6, 16)
      p.ecrire(2, 11, p.court(2, 11, q.nom, l - 38), x + 23, Y + 14, A.ENCRE)
      if (q.fait) cnCoche(p, x + l - 10, Y + 10, CN.vert)
      p.ecrire(0, 9.7, p.court(0, 9.7, q.effet, l - 23), x + 23, Y + 27, A.ENCRE_DOUCE)
      Y += 35
      if (q.geste) {
        p.ecrire(1, 9.7, p.court(1, 9.7, q.geste, l - 23), x + 23, Y + 11, A.ENCRE)
        Y += 19
      }
      q.matieres.forEach(m => {
        let id = q.cle + ':' + m.cle
        let nom = m.nom.charAt(0).toUpperCase() + m.nom.slice(1)
        let compte = ' ' + m.donne + ' / ' + m.but, manque = 'il en manque ' + m.manque
        let ligne = nom + compte + (m.manque ? ' · ' + manque : '')
        let tient = p.largeur(1, 9.7, ligne) <= l - 23
        if (!tient) ligne = p.court(1, 9.7, nom, l - 23 - p.largeur(1, 9.7, compte)) + compte
        p.ecrire(1, 9.7, ligne, x + 23, Y + 11, A.ENCRE)
        if (!tient && m.manque) p.ecrire(0, 9.7, manque, x + 23, Y + 23, A.ENCRE_DOUCE)
        p.ecrire(0, 9.7, 'Dans le sac : ' + m.sac, x + 23, Y + (!tient && m.manque ? 35 : 24), A.ENCRE_DOUCE)
        if (m.manque) a.bouton('cn_veillee_don_' + id, x + l - largeurBouton, Y + 13, largeurBouton, 24, 'Donner', A.STYLE_LAITON, null, m.ok, () => {
          if (cnVeillee && cnVue && cnVue.region && !cnVue.bastion && cnVue.region.cle == v.region.cle)
            cnVisiter(v.region.cle, '', 'veillee:' + id)
        })
        Y += 43
      })
    })
  } finally { a.finDefiler() }
}
function cnTerritoire(a, p, A, v) {
  let x = a.x, y = a.y, h = a.h, g = 313, l = a.l - g - 35, X = x + g + 22
  let local = v.bastion && cnBut(v.bastion), but = local || v.region.prochain
  a.bois(x, y, g, h, false)
  let carte = h - 37 - 15 * v.groupe.length
  cnPlan(a, p, A, v, x + 6, y + 6, g - 12, carte, but)
  p.aplat(x + 10, y + carte + 29, g - 20, .6, A.BORD)
  cnGroupe(p, A, v, x + 12, y + carte + 44, g - 24)
  a.papier(X - 13, y, l + 26, h)
  let bas = y + h, note = Date.now() - cnMotA < 4000 ? cnMot : ''
  if (v.bastion) cnFiche(a, p, A, v, X, y, l, h, but, note)
  else if (cnVeillee && v.region.veillee) {
    if (typeof a.retourInterne == 'function') a.retourInterne('Retour à la région', () => { cnVeillee = false; return true })
    cnPreparatifs(a, p, A, v, X, y, l, h, note)
  }
  else cnListe(a, p, A, v, X, y, l, h, note)
  p.aplat(X, bas - 59, l, .65, A.FILET)
  let sous = p.court(1, 10, but.sous || '', l * .4)
  p.ecrire(1, 11, p.court(1, 11, but.texte, l - p.largeur(1, 10, sous) - 6), X, bas - 42, A.ENCRE)
  p.droite(1, 10, sous, X + l, bas - 42, A.BRUN_FONCE)
  let volet = !v.bastion && v.region.veillee, w = 115
  if (volet) {
    let n = volet.filter(q => q.fait).length
    a.bouton('cn_veillee', X + l - w, bas - 34, w, 24, cnVeillee ? 'Retour à la région' : 'Veillée  ' + n + ' / ' + volet.length,
      A.STYLE_PAPIER, null, true, () => { cnVeillee = !cnVeillee })
  }
  cnAction(a, p, A, local ? v : { region: v.region, guide: v.guide }, but, X, bas - 34, volet ? l - w - 6 : l)
}
