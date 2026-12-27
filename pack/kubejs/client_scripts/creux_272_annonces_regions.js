// D-307. Le serveur décide de l'entrée (notamment autour de Port-Sec) et des gains.
// Une alerte survenue depuis l'envoi peut encore annuler une entrée ou suspendre une victoire.
const AR = { or: 0xffffe7ae | 0, creme: 0xfffff6e0 | 0, sable: 0xffe3cf9f | 0, trait: 0xffba8644 | 0, fond: 0xf221140e | 0 }
let arFile = [], arVue = null, arEntrees = {}, arPeintre = null, arAtlas = null, arContour = null, arSimple = !Platform.isLoaded('creux_ecrans')
function arOccupe() {
  return Client.screen || Client.player && !Client.player.isAlive() || Client.options.hideGui || typeof attaque != 'undefined' && !!attaque ||
    typeof attaqueVis != 'undefined' && attaqueVis > .02 || typeof exVue != 'undefined' && !!exVue ||
    typeof rgVue != 'undefined' && rgVue && (rgVue.combat || rgVue.vif) ||
    typeof annonce != 'undefined' && !!annonce || CREUX_UI.hud.banniereActive || CREUX_UI.hud.enCombat()
}
function arPanneauLocal(v) {
  return v.genre == 'entree_bastion' && typeof rgVue != 'undefined' && rgVue &&
    rgVue.genre == 'bastion' && rgVue.nom == v.nom && $RgPanneau && !rgPanne
}
function arMasquePanneau() {
  // Le panneau est dessiné avant nous. Réserver la place dès la réception du paquet.
  let q = arVue || arFile[0]
  return !!q && !arPanneauLocal(q.v) && !arOccupe()
}
function arRecevoir(v) {
  if (!v || !v.nom || !['entree_region', 'entree_bastion', 'bastion_pris', 'chef_pret', 'region_prise', 'faits'].includes(v.genre)) return
  v.region = v.region || v.nom
  v.gains = Array.isArray(v.gains) ? v.gains.filter(g => g && g.texte) : []
  v.suite = v.suite || ''
  if (v.genre == 'bastion_pris' && v.suite) {
    let suite = v.suite.trim().toLowerCase()
    v.gains = v.gains.filter(g => {
      let gain = g.texte.trim().toLowerCase()
      return gain != suite && !(gain == 'halte' && suite == 'halte ouverte')
    })
  }
  v.niveau = v.niveau == null ? '?' : v.niveau
  v.pct = Number(v.pct) || 0
  v.total = Math.min(4, Number(v.total) || 0)
  let entree = v.genre == 'entree_region' || v.genre == 'entree_bastion', ms = Date.now()
  if (entree) {
    let cle = v.genre + '/' + v.region + '/' + v.nom
    if (arOccupe() || arVue || arFile.length || arEntrees[cle] > ms) return
    arEntrees[cle] = ms + 600000
  } else {
    if (arVue && arVue.entree) arVue = null
    arFile = arFile.filter(q => !q.entree)
  }
  let duree = v.genre == 'region_prise' ? 4000 : v.genre == 'faits' ? 6000 : 2000
  arFile.push({ v: v, entree: entree, duree: duree, reste: duree, debut: null, panneau: false })
}
function arChoisir(ms) {
  if (arVue && arVue.debut != null) {
    arVue.reste -= Math.max(0, ms - arVue.debut)
    if (arVue.reste <= 0) arVue = null
  }
  if (arOccupe()) {
    if (arVue && arVue.entree) arVue = null
    if (arVue) arVue.debut = null
    if (arFile.length && arFile[0].entree) arFile.shift()
    return null
  }
  if (!arVue && arFile.length) arVue = arFile.shift()
  if (arVue) arVue.debut = ms
  return arVue
}

// Le compteur et les annonces partagent le peintre et la planche : le premier venu crée les deux.
function arOutils() {
  if (arPeintre) return arPeintre
  if (!arAtlas && Platform.isLoaded('creux_hud')) arAtlas = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('creux_hud:textures/planche.png')
  arPeintre = new (Java.loadClass('fr.creux.ecrans.Peintre'))()
  return arPeintre
}
// Même planche que le panneau de jeu. Les anciens clients gardent les filets et le texte.
function arSigne(p, x, y, l, u, v, w, h) {
  if (!arAtlas) return
  let haut = l * h / w
  p.image(arAtlas, x - l / 2, y - haut / 2, l, haut, 0, u / 2048, v / 804, (u + w) / 2048, (v + h) / 804, 0)
}
function arPlaque(p, x, y, l, h) {
  p.aplat(x, y, l, h, AR.fond)
  p.aplat(x, y, l, .8, AR.or)
  p.aplat(x, y + h - .8, l, .8, AR.trait)
  for (let u of [x, x + l]) arSigne(p, u, y + .5, 10, 1468, 716, 56, 56)
}
function arEntree(p, v, cx, y) {
  let x = cx - 109
  arPlaque(p, x, y, 218, 41)
  arSigne(p, x + 23, y + 20, 39, 1308, 4, 200, 200)
  p.centrer(3, 13, String(v.niveau), x + 23, y + 20, AR.or)
  p.ecrire(3, 15, p.court(3, 15, v.nom, 115), x + 44, y + 20, AR.creme)
  p.droite(3, 15, v.pct + ' %', x + 205, y + 20, AR.or)
  p.jauge(x + 44, y + 27, 161, 4, v.pct / 100, 0xff684720 | 0, AR.or)
  for (let i = 1; i <= v.total; i++) {
    let u = x + 44 + 161 * (v.pas ? v.pas[i - 1] : Math.round(80 * i / v.total)) / 100
    if (i <= v.faits) {
      p.pave(u - 5, y + 24, 10, 10, 5, CN.etats[2])
      cnCoche(p, u - 3.5, y + 29, AR.creme)
    } else if (arAtlas) arSigne(p, u, y + 29, 10, 1468, 716, 56, 56)
    else p.aplat(u, y + 26, 1, 6, AR.trait)
  }
}
function arTerre(p, nom, x, y, prise) {
  let t = CARTE_PAYS.terres.find(q => q.nom == nom)
  if (t) {
    if (!arContour || arContour.t != t) {
      // Le rayon de la carte mesure le cœur, pas l’étendue des terres allongées.
      let xs = t.t.map(q => q[0]), zs = t.t.map(q => q[1])
      let x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs)
      let z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs)
      let k = Math.min(49 / (x1 - x0), 33 / (z1 - z0))
      arContour = { t: t, f: cnTracer({ x: 0, y: 0, px: u => (u - (x0 + x1) / 2) * k, pz: w => (w - (z0 + z1) / 2) * k }, t.t) }
    }
    let couleur = prise ? CN.etats[2] : GC.fonds[t.d]
    arContour.f.plein.forEach(s => p.aplat(x + s[0], y + s[1], s[2], 1, couleur))
    arContour.f.bord.forEach(s => p.aplat(x + s[0], y + s[1], .8, .8, prise ? CN.clairs[2] : AR.creme))
  }
  if (prise || !t) cnFanion(p, x - 7, y - 7, .9, prise)
}
function arVictoire(p, v, cx, y) {
  let x = cx - 177, gains = v.gains || [], n = gains.length
  arPlaque(p, x, y, 354, v.suite ? 102 : 89)
  if (v.suite) p.centrer(1, 10, p.court(1, 10, v.suite, 332), cx, y + 93, AR.sable)
  arSigne(p, cx - 53, y + 13, 20, 444, 620, 88, 80)
  p.centrer(3, 12, 'Région conquise', cx + 7, y + 13, AR.or)
  for (let sens of [-1, 1]) {
    p.aplat(cx + (sens < 0 ? -162 : 65), y + 13, 97, .7, AR.trait)
    arSigne(p, cx + sens * 64, y + 13, 9, 1468, 716, 56, 56)
  }
  arTerre(p, v.nom, x + 36, y + 42, false)
  p.centrer(3, 17, '→', x + 72, y + 41, AR.or)
  arTerre(p, v.nom, x + 109, y + 42, true)
  p.ecrire(3, 17, p.court(3, 17, v.nom, 146), x + 145, y + 48, AR.creme)
  p.droite(3, 17, v.pct + ' %', x + 343, y + 48, AR.or)
  p.aplat(x + 11, y + 63, 332, .7, AR.trait)
  gains.forEach((g, i) => {
    let l = 334 / n, u = x + 10 + i * l, c = n > 4 ? 9 : 9.7
    if (g.icone) p.objet($CnAppli.objet(g.icone.indexOf(':') < 0 ? 'minecraft:' + g.icone : g.icone), u, y + 69, 13)
    p.ecrire(1, c, p.court(1, c, g.texte, l - 18), u + 16, y + 79, AR.creme)
  })
}
// Quatre lignes finissent au-dessus du viseur. Le compte a toute la largeur : jusqu'à quatre faits par joueur.
function arFaits(p, v, cx, y) {
  let x = cx - 160, l = Array.isArray(v.equipe) ? v.equipe : []
  arPlaque(p, x, y, 320, 20 + 22 * l.length)
  p.centrer(3, 12, 'Faits d’armes', cx, y + 10, AR.or)
  l.forEach((f, i) => {
    let h = y + 18 + 22 * i
    p.aplat(x + 11, h, 298, .7, AR.trait)
    p.ecrire(3, 12, p.court(3, 12, f.nom, 130), x + 14, h + 10, AR.creme)
    if (f.titre) p.droite(3, 12, p.court(3, 12, f.titre, 155), x + 306, h + 10, AR.or)
    p.droite(1, 9.7, p.court(1, 9.7, f.faits, 292), x + 306, h + 20, AR.sable)
  })
}
// Le compte des ennemis abattus : discret à chaque coup, grand aux paliers.
let arCompte = null
NetworkEvents.dataReceived('creux_compte', e => { arCompte = { n: e.data.getInt('n'), fort: e.data.getBoolean('fort'), t: Date.now() } })
function arCompter(g) {
  let c = arCompte, age = c ? Date.now() - c.t : 0, vie = c && c.fort ? 1300 : 1800
  if (!c || age > vie) { arCompte = null; return }
  if (Client.screen || Client.options.hideGui || arSimple) return
  let elan = CREUX_UI.estReduit() ? 0 : Math.max(0, 1 - age / 180), a = Math.min(1, (vie - age) / 300)
  CREUX_UI.hud.basMiniCarte(g.guiHeight()) // relit la place de la carte, deux fois par seconde au plus
  arOutils().surimpression(g, p => {
    let corps = (c.fort ? 44 : 24) * (1 + .35 * elan), x = p.l - 120, y = p.h * .5, z = CREUX_UI.hud.carteTexte // entre le viseur et les vignettes des compagnons
    // Petite fenêtre : la mini-carte et ses coordonnées descendent jusqu'ici, le compteur se range à leur gauche.
    if (z && z.bas < .85 && z.centre > .5 && z.bas * p.h > y - (c.fort ? 44 : 24)) x = Math.max(p.l / 2 + 90, Math.min(x, (z.centre - z.demi) * p.l - 14))
    p.voile(0, 0, a)
    let mot = c.n > 1 ? 'abattus' : 'abattu', ombre = 0xa0000000 | 0 // lisible sur l'herbe claire
    p.droite(3, corps, String(c.n), x + 1, y + 1, ombre)
    p.droite(1, 10, mot, x + 1, y + 14, ombre)
    p.droite(3, corps, String(c.n), x, y, c.fort ? AR.or : AR.creme)
    p.droite(1, 10, mot, x, y + 13, AR.sable)
  })
}
function arTitre(v) {
  if (v.genre == 'faits') return 'Faits d’armes'
  if (v.genre == 'chef_pret') return 'Le chef vous attend'
  if (v.genre == 'bastion_pris') return v.nom + (/^Les /i.test(v.nom) ? ' sont à nous !' : ' est à nous !')
  if (v.genre == 'region_prise') return v.nom + ' · ' + v.pct + ' %'
  return v.nom
}
function arDessiner(p, q, g) {
  let v = q.v, cx = p.l / 2, y = 24
  if (g) {
    let z = CREUX_UI.hud.zoneBanniere(g.guiWidth(), g.guiHeight())
    y = z.y * p.l / g.guiWidth()
  }
  let a = CREUX_UI.estReduit() ? 1 : Math.min(1, (q.duree - q.reste) / 160, q.reste / 200)
  p.voile(0, (a - 1) * 4, a)
  if (v.genre == 'region_prise') return arVictoire(p, v, cx, y)
  if (v.genre == 'faits') return arFaits(p, v, cx, y)
  if (v.genre == 'entree_region') return arEntree(p, v, cx, y)
  if (v.genre == 'entree_bastion') {
    arPlaque(p, 9, 9, 144, 25)
    cnFanion(p, 16, 15, .8, false)
    p.ecrire(3, 12, p.court(3, 12, v.nom, 112), 35, 25, AR.creme)
    return
  }
  let chef = v.genre == 'chef_pret', x = cx - 148
  let gains = v.gains.map(g => g.texte).join(' · '), deux = !!v.suite && !!gains
  let h = deux ? 57 : 46
  arPlaque(p, x, y, 296, h)
  if (chef) arSigne(p, x + 18, y + h / 2, 23, 444, 620, 88, 80)
  else cnFanion(p, x + 10, y + h / 2 - 9, 1.1, true)
  p.ecrire(3, 12, p.court(3, 12, arTitre(v), 162), x + 34, y + 19, AR.or)
  p.ecrire(1, 9.7, p.court(1, 9.7, v.suite || gains, 162), x + 34, y + 33, AR.creme)
  if (deux) p.ecrire(1, 9.7, p.court(1, 9.7, gains, 162), x + 34, y + 46, AR.sable)
  p.aplat(x + 201, y + 7, .7, h - 14, AR.trait)
  p.centrer(1, 9.7, p.court(1, 9.7, v.region, 86), x + 249, y + h / 2 - 9, AR.creme)
  let avant = v.avant != null && v.avant < v.pct ? v.avant + ' → ' : ''
  p.centrer(3, 12, avant + v.pct + ' %', x + 249, y + h / 2 + 8, AR.or)
}
function arRepli(g, v) {
  let ui = CREUX_UI, cx = Math.floor(g.guiWidth() / 2), l = Math.min(260, g.guiWidth() - 24)
  let sous = v.genre == 'entree_region' ? 'Niveau ' + v.niveau + ' · ' + v.pct + ' %' : v.suite || ''
  let gains = (v.gains || []).map(q => q.texte).join(' · ')
  if (v.genre == 'faits') { let l = v.equipe || []; sous = l.map(f => f.nom + ' ' + f.titre).join(' · '); gains = '' }
  let y = ui.hud.zoneBanniere(g.guiWidth(), g.guiHeight()).y
  ui.remp(g, cx - l / 2, y, cx + l / 2, y + 19 + (sous ? 12 : 0) + (gains ? 12 : 0), AR.fond)
  ui.centrer(g, arTitre(v), cx, y + 6, AR.or, true, l - 10)
  if (sous) ui.centrer(g, sous, cx, y + 18, AR.creme, true, l - 10)
  if (gains) ui.centrer(g, gains, cx, y + (sous ? 30 : 18), AR.sable, true, l - 10)
}

NetworkEvents.dataReceived('creux_annonce_region', e => {
  let t = String(e.data.getString('vue'))
  if (t && Client.player && typeof CREUX_UI != 'undefined') {
    try { arRecevoir(JSON.parse(t)) } catch (err) { console.warn('[Régions] annonce illisible : ' + err) }
  }
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), e => {
  if (!Client.player || typeof CREUX_UI == 'undefined') return
  if (arCompte) try { arCompter(e.getGuiGraphics()) } catch (err) { arCompte = null; console.warn('[Régions] compte : ' + err) }
  if (!arVue && !arFile.length) return
  let ms = Date.now(), q = arChoisir(ms)
  if (!q) return
  if (arPanneauLocal(q.v)) {
    // Réutiliser le panneau déplaçable. Une progression ultérieure le réveille normalement.
    if (!q.panneau) { rgVueA = ms + q.reste - RG.calme; q.panneau = true }
    return
  }
  let g = e.getGuiGraphics()
  if (!arSimple && !q.simple) {
    try {
      arOutils().surimpression(g, p => arDessiner(p, q, g))
      return
    } catch (err) { q.simple = true; console.warn('[Régions] annonce simplifiée : ' + err) }
  }
  arRepli(g, q.v)
})
ClientEvents.loggedOut(() => { arCompte = null; arVue = null; arFile = []; arEntrees = {}; arContour = null })
