// D-083 : le menu des zones à prendre. Leur place dans le pays est sur la grande carte (creux_234_carte.js), qui prête son fond à ce menu.
// Elles ne sont plus coloriées sur JourneyMap : le rouge s'y lisait comme un danger.
// Le serveur envoie tout (server_scripts/creux_197_conquete.js). Ici on dessine dans la grammaire CREUX_UI et on renvoie les clics.
const CQ = {
  l: 300, h: 190,
  carte: [12, 12, 88, 166],                    // x, y, largeur, hauteur, dans le cadre
  monde: [-2560, -9700, 700, -3050],           // la part du pays qu'elle montre
  zones: [0x7a4fb5, 0xd3a152, 0x388fe3],       // violet, laiton, bleu : jamais les couleurs du danger
  encres: [0xff5f3a94 | 0, 0xff8a5a12 | 0, 0xff1f5f9e | 0],
  noir: 0xff291c15 | 0, gris: 0xff6b533b | 0, vert: 0xff385f3b | 0
}
const $CqImage = Java.loadClass('net.minecraft.resources.ResourceLocation'), cqImages = {}
const $CqEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen')
const $CqTexture = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('creux:textures/gui/marches.png')
let cqEcran = null, cqVue = null, cqPays = null, cqEtats = '', cqDemandeA = 0, cqNote = '', cqNoteFin = 0, cqBoutons = [], cqPieces = {}, cqErreurs = {}

function cqGarde(nom, f) {
  try { return f() } catch (err) { if (!cqErreurs[nom]) { cqErreurs[nom] = true; console.error('[Conquête] ' + nom + ' : ' + err) } }
}
function cqDemander(zone, action) {
  if (!Client.player) return
  cqDemandeA = Date.now()
  Client.player.sendData('creux_conquete_demande', action && action != 'pays' ? { cle: cqVue.cle, action: action } : { zone: zone, action: action })
}

NetworkEvents.dataReceived('creux_conquete_pays', e => {
  cqPays = JSON.parse(String(e.data.getString('vue')))
  cqPieces = {}; cqVue = null; cqBoutons = []
  if (cqOuvert() && cqPays.noms.length) cqDemander(-1, '')
})
NetworkEvents.dataReceived('creux_conquete', e => {
  cqEtats = String(e.data.getString('etats'))
  if (!cqPays && Date.now() - cqDemandeA > 3000) cqDemander(0, 'pays')
})
NetworkEvents.dataReceived('creux_conquete_menu', e => {
  cqVue = JSON.parse(String(e.data.getString('vue')))
  if (cqVue.note) { cqNote = cqVue.note; cqNoteFin = Date.now() + 3500 }
})
NetworkEvents.dataReceived('creux_conquete_ferme', () => { if (cqOuvert()) cqFermer() })

// ---- Ouvrir, fermer ----
let cqToucheVue = null
function cqTouche() {
  if (!cqToucheVue) Client.options.keyMappings.forEach(k => { if (String(k.getName()) == 'key.kubejs.marches') cqToucheVue = k })
  return cqToucheVue
}
function cqOuvert() { return !!cqEcran && Client.screen == cqEcran }
function cqFermer() {
  if (!cqOuvert()) return
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  if (ui) {
    ui.son('fermer')
    ui.panneauFermer('conquete', () => { if (cqOuvert()) Client.setScreen(null) })
  } else {
    Client.setScreen(null)
  }
}
function cqOuvrir(zone, direct) { // sans zone : celle où l'on se trouve ; direct : depuis un autre écran, sans repasser par le jeu
  if ((!psLibre() && direct !== true) || !cqPays || !cqPays.noms.length) return false
  if (typeof $CnAppli != 'undefined' && $CnAppli && $CnAppli.visible('conquete')) { // la page a remplacé cet écran
    if (zone >= 0) cnRegion(zone)
    if (Client.screen instanceof $CnAppli) Client.screen.detour('conquete')
    else $CnAppli.ouvrir('conquete')
    return true
  }
  cqVue = null
  cqNote = ''
  cqEcran = new $CqEcran(() => Client.setScreen(null), Text.of(''), Text.of(''), Text.of(''), true)
  if (typeof CREUX_UI != 'undefined') { CREUX_UI.panneauOuvrir('conquete'); CREUX_UI.son('ouvrir') }
  Client.setScreen(cqEcran)
  cqDemander(zone >= 0 ? zone : -1, '')
  return true
}
ClientEvents.tick(() => {
  if (!Client.player) { cqPays = null; cqEtats = ''; return }
  if (typeof $CnAppli == 'undefined' || !$CnAppli) { // sinon la touche est lue par creux_ecrans, qui ouvre la page (creux_248)
    let touche = cqTouche(), appui = false
    while (touche && touche.consumeClick()) appui = true
    if (appui) cqGarde('menu', cqOuvrir)
  }
  if (cqOuvert() && cqVue && Date.now() - cqDemandeA > 900) cqDemander(cqVue.i, '')
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), e => {
  if (!cqEcran || e.getScreen() != cqEcran) return
  cqGarde('ouverture', () => { let l = []; e.getListenersList().forEach(w => { l.push(w) }); l.forEach(w => e.removeListener(w)) })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyPressed$Pre'), e => {
  if (!cqEcran || e.getScreen() != cqEcran) return
  cqGarde('touche', () => {
    let k = e.getKeyCode()
    if (cqTouche() && cqTouche().matches(k, e.getScanCode())) { cqFermer(); e.setCanceled(true) }
    else if ((k == 263 || k == 262) && cqVue) {
      if (typeof CREUX_UI != 'undefined') CREUX_UI.son('page')
      cqDemander((cqVue.i + (k == 262 ? 1 : cqPays.noms.length - 1)) % cqPays.noms.length, '')
      e.setCanceled(true)
    }
  })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonPressed$Pre'), e => {
  if (!cqEcran || e.getScreen() != cqEcran || e.getButton() != 0) return
  cqGarde('clic', () => {
    let x = e.getMouseX(), y = e.getMouseY()
    let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
    for (let i = 0; i < cqBoutons.length; i++) {
      let b = cqBoutons[i]
      if (x < b.x || y < b.y || x >= b.x + b.l || y >= b.y + b.h) continue
      if (b.fermer) { cqFermer(); return }
      if (!b.ok) { if (ui) ui.son('refus'); return }
      if (ui) ui.boutonClic(b.id || ('cq_' + i), b.action ? 'valider' : 'page')
      else Client.player.playSound('minecraft:ui.button.click', 0.4, 1)
      if (b.pays) { gcOuvrir(true); return }
      if (b.action) cqDemander(cqVue.i, b.action)
      else { cqNote = ''; cqDemander(b.zone, '') }
      return
    }
  })
})

// ---- Dessin ----
function cqEcrire(g, t, x, y, couleur) { g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'](Client.font, String(t), Math.round(x) | 0, Math.round(y) | 0, couleur | 0, false) }
function cqLarge(t) { return Client.font['width(java.lang.String)'](String(t)) }
function cqPoint(x, z) {
  let c = CQ.carte, m = CQ.monde, k = Math.min(c[2] / (m[2] - m[0]), (c[3] - 18) / (m[3] - m[1]))
  return [c[0] + c[2] / 2 + (x - (m[0] + m[2]) / 2) * k, c[1] + (c[3] - 16) / 2 + (z - (m[1] + m[3]) / 2) * k]
}
function cqRangees(i) {
  if (cqPieces[i]) return cqPieces[i]
  let p = cqPays.contours[i].map(v => cqPoint(v[0], v[1])), l = []
  for (let y = CQ.carte[1]; y < CQ.carte[1] + CQ.carte[3] - 14; y++) {
    let c = []
    for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
      let u = p[a], v = p[b], h = y + 0.5
      if ((u[1] > h) != (v[1] > h)) c.push((v[0] - u[0]) * (h - u[1]) / (v[1] - u[1]) + u[0])
    }
    c.sort((s, t) => s - t)
    for (let k = 0; k + 1 < c.length; k += 2) if (Math.round(c[k + 1]) > Math.round(c[k])) l.push([Math.round(c[k]), y, Math.round(c[k + 1])])
  }
  cqPieces[i] = l
  return l
}
function cqDansZone(i, x, y) { return cqRangees(i).some(r => y >= r[1] && y < r[1] + 1 && x >= r[0] && x < r[2]) }
function cqBoutonSecours(g, x, y, l, h, texte, ok, dessus) {
  let fond = !ok ? 0xffc9bc9f | 0 : dessus ? 0xfff6e3b4 | 0 : 0xffe3cd9e | 0
  g.fill(x | 0, y | 0, (x + l) | 0, (y + h) | 0, (ok ? 0xff1b1411 : 0xff9e9077) | 0)
  g.fill((x + 1) | 0, (y + 1) | 0, (x + l - 1) | 0, (y + h - 1) | 0, fond)
  cqEcrire(g, texte, x + (l - cqLarge(texte)) / 2, y + (h - 8) / 2, ok ? CQ.noir : 0xff6b5c47 | 0)
}

function cqTerrain(g, x0, y0, ui, a) {
  let c = CQ.carte, o = cqPoint(0, 0), k = cqPoint(1000, 0)[0] / 1000 - o[0] / 1000, bloc = CARTE_PAYS.cote / 4096, tuile = 1024 * bloc
  let x1 = (c[0] - o[0]) / k, z1 = (c[1] - o[1]) / k, x2 = x1 + c[2] / k, z2 = z1 + (c[3] - 15) / k
  let p = g.pose()
  p.pushPose()
  ui.poseTranslater(p, x0 + o[0], y0 + o[1], 0)
  ui.poseEchelle(p, k * bloc, k * bloc, 1) // ici, une unité = un point de l'image
  Java.loadClass('com.mojang.blaze3d.systems.RenderSystem').enableBlend()
  g.setColor(1, 1, 1, a)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    let X = CARTE_PAYS.x0 + i * tuile, Z = CARTE_PAYS.z0 + j * tuile
    let ax = Math.max(X, x1), bx = Math.min(X + tuile, x2), az = Math.max(Z, z1), bz = Math.min(Z + tuile, z2)
    if (ax >= bx || az >= bz) continue
    let im = cqImages[i + '_' + j] || (cqImages[i + '_' + j] = $CqImage.parse('creux:textures/gui/pays/2_' + i + '_' + j + '.png'))
    g['blit(net.minecraft.resources.ResourceLocation,int,int,float,float,int,int,int,int)'](im, Math.round(ax / bloc) | 0, Math.round(az / bloc) | 0, Math.round((ax - X) / bloc), Math.round((az - Z) / bloc), Math.round((bx - ax) / bloc) | 0, Math.round((bz - az) / bloc) | 0, 1024, 1024)
  }
  g.setColor(1, 1, 1, 1)
  p.popPose()
}

function cqDessinerCarte(g, x0, y0, sx, sy, survol, ui, a) {
  let vue = cqVue, c = CQ.carte
  // Le même terrain que la grande carte ; à défaut, le parchemin nu.
  if (typeof CARTE_PAYS != 'undefined' && ui) cqTerrain(g, x0, y0, ui, a)

  // Nord, en haut à gauche : seul coin sans zone
  let nx = x0 + c[0] + 4, ny = y0 + c[1] + 4
  cqEcrire(g, 'N', nx, ny, ui ? ui.alpha(ui.C.CRAIE, a) : CQ.gris)
  g.fill((nx + 2) | 0, (ny + 9) | 0, (nx + 3) | 0, (ny + 14) | 0, ui ? ui.alpha(ui.C.LAITON_SOMBRE, a) : CQ.gris)

  for (let i = 0; i < cqPays.contours.length; i++) {
    let col = CQ.zones[Number(cqEtats.charAt(i)) || 0], choisie = vue && vue.i == i, dessus = cqDansZone(i, sx - x0, sy - y0)
    let r = cqRangees(i)
    if (!r.length) continue
    let op = Math.round((choisie ? 0xc4 : dessus ? 0x94 : 0x56) * a)
    let fond = ((op << 24) | col) | 0
    let bord = ((Math.round(255 * a) << 24) | col) | 0
    r.forEach(k => {
      g.fill((x0 + k[0]) | 0, (y0 + k[1]) | 0, (x0 + k[2]) | 0, (y0 + k[1] + 1) | 0, fond)
      g.fill((x0 + k[0]) | 0, (y0 + k[1]) | 0, (x0 + k[0] + 1) | 0, (y0 + k[1] + 1) | 0, bord)
      g.fill((x0 + k[2] - 1) | 0, (y0 + k[1]) | 0, (x0 + k[2]) | 0, (y0 + k[1] + 1) | 0, bord)
    })
    let fa = r[0], fb = r[r.length - 1]
    g.fill((x0 + fa[0]) | 0, (y0 + fa[1]) | 0, (x0 + fa[2]) | 0, (y0 + fa[1] + 1) | 0, bord)
    g.fill((x0 + fb[0]) | 0, (y0 + fb[1]) | 0, (x0 + fb[2]) | 0, (y0 + fb[1] + 1) | 0, bord)
  }

  // Port-Sec : petite maison sombre
  let v = cqPoint(cqPays.ville[0], cqPays.ville[1]), vx = (x0 + Math.round(v[0])) | 0, vy = (y0 + Math.round(v[1])) | 0
  let cMaison = ui ? ui.alpha(ui.C.ENCRE, a) : CQ.noir
  g.fill(vx - 1, vy - 4, vx + 1, vy - 3, cMaison)
  g.fill(vx - 2, vy - 3, vx + 2, vy - 2, cMaison)
  g.fill(vx - 3, vy - 2, vx + 3, vy - 1, cMaison)
  g.fill(vx - 2, vy - 1, vx + 2, vy + 2, cMaison)

  // Objectifs de la zone choisie
  let tNow = ui ? ui.temps() : Date.now()
  if (vue) vue.lignes.concat(vue.bas ? [vue.bas] : []).forEach((l, j) => {
    if (!l.a) return
    let q = cqPoint(l.a[0], l.a[1]), x = (x0 + Math.round(q[0])) | 0, y = (y0 + Math.round(q[1])) | 0
    let actif = survol == j
    let t = actif ? 3 : 2
    if (actif && ui && !ui.estReduit()) {
      let pulse = 0.5 + 0.5 * Math.sin(tNow * 0.01)
      ui.contour(g, x - 5, y - 5, 10, 10, ui.alpha(ui.C.OR_VIF, a * pulse * 0.8))
    }
    g.fill(x - t, y - t, x + t, y + t, cMaison)
    g.fill(x - t + 1, y - t + 1, x + t - 1, y + t - 1, (actif ? 0xffffffff : 0xffffd76a) | 0)
  })

  // Position du joueur
  let p = Client.player, q = cqPoint(p.x, p.z)
  let px = (x0 + Math.round(Math.max(c[0] + 2, Math.min(c[0] + c[2] - 2, q[0])))) | 0
  let py = (y0 + Math.round(Math.max(c[1] + 2, Math.min(c[1] + c[3] - 18, q[1])))) | 0
  g.fill(px - 2, py - 1, px + 2, py + 1, 0xff000000 | 0)
  g.fill(px - 1, py - 2, px + 1, py + 2, 0xff000000 | 0)
  if ((tNow % 1000) < 650) g.fill(px - 1, py - 1, px + 1, py + 1, 0xffffffff | 0)

  // Légende en bas à droite, là où la carte est vide
  let leg = [[0, 'Bandes'], [1, 'Prête'], [2, 'À nous']]
  let lx = x0 + c[0] + 43
  if (ui) g.fill((lx - 2) | 0, (y0 + c[1] + c[3] - 36) | 0, (x0 + c[0] + c[2]) | 0, (y0 + c[1] + c[3]) | 0, ui.alpha(ui.C.PAPIER, a))
  for (let i = 0; i < 3; i++) {
    let ly = (y0 + c[1] + c[3] - 34 + i * 11) | 0
    let dot = ((Math.round(255 * a) << 24) | CQ.zones[leg[i][0]]) | 0
    g.fill(lx | 0, (ly + 1) | 0, (lx + 5) | 0, (ly + 6) | 0, cMaison)
    g.fill((lx + 1) | 0, (ly + 2) | 0, (lx + 4) | 0, (ly + 5) | 0, dot)
    cqEcrire(g, leg[i][1], lx + 8, ly, ui ? ui.alpha(ui.C.ENCRE_DOUCE, a) : CQ.gris)
  }
}

function cqDessinerContenu(g, x0, y0, sx, sy, ui, a) {
  let vue = cqVue
  g['blit(net.minecraft.resources.ResourceLocation,int,int,float,float,int,int,int,int)']($CqTexture, x0 | 0, y0 | 0, 0, 0, CQ.l, CQ.h, 320, 256)
  cqBoutons = []
  let dans = (x, y, l, h) => sx >= x && sy >= y && sx < x + l && sy < y + h
  let x = x0 + 116, l = 170, survol = -1

  // Bouton fermer discret en haut à droite
  let bxFermer = x0 + 272, byFermer = y0 + 14
  if (ui) ui.bouton(g, 'cq_fermer', bxFermer, byFermer, 14, 14, '×', { survol: dans(bxFermer, byFermer, 14, 14), alpha: a, style: 'sombre' })
  else cqBoutonSecours(g, bxFermer, byFermer, 14, 14, '×', true, dans(bxFermer, byFermer, 14, 14))
  cqBoutons.push({ id: 'cq_fermer', x: bxFermer, y: byFermer, l: 14, h: 14, ok: true, fermer: true })

  if (vue) {
    vue.lignes.forEach((t, j) => { if (dans(x, y0 + 46 + j * 27, l, 26)) survol = j })
    if (vue.bas && dans(x, y0 + 130, l, 34)) survol = vue.lignes.length
  }
  cqDessinerCarte(g, x0, y0, sx, sy, survol, ui, a)
  if (ui && typeof gcOuvrir == 'function') { // vers la grande carte
    let bx = x0 + 12, by = y0 + 163
    ui.bouton(g, 'cq_pays', bx, by, 38, 14, 'Pays', { survol: dans(bx, by, 38, 14), alpha: a, style: 'laiton' })
    cqBoutons.push({ id: 'cq_pays', x: bx, y: by, l: 38, h: 14, ok: true, pays: true })
  }
  for (let i = 0; i < cqPays.contours.length; i++) if (cqDansZone(i, sx - x0, sy - y0)) cqBoutons.push({ id: 'cq_carte_' + i, x: sx - 1, y: sy - 1, l: 3, h: 3, ok: true, zone: i })
  if (!vue) return

  // Transition douce au changement de zone (ongletEtat 180 ms)
  let dxZone = 0, aZone = a
  if (ui) {
    let stZ = ui.ongletEtat('cq_zone', vue.i)
    dxZone = stZ.dx
    aZone = a * stZ.alpha
  }

  let encre = CQ.encres[vue.etat]
  ;[['‹', x, cqPays.noms.length - 1, 'cq_prev'], ['›', x + l - 32, 1, 'cq_next']].forEach(f => {
    let ov = dans(f[1], y0 + 14, 14, 14)
    if (ui) ui.bouton(g, f[3], f[1], y0 + 14, 14, 14, f[0], { survol: ov, alpha: a, style: 'papier' })
    else cqBoutonSecours(g, f[1], y0 + 14, 14, 14, f[0], true, ov)
    cqBoutons.push({ id: f[3], x: f[1], y: y0 + 14, l: 14, h: 14, ok: true, zone: (vue.i + f[2]) % cqPays.noms.length })
  })
  let centreTitre = x + (l - 18) / 2 + dxZone
  cqEcrire(g, vue.nom, centreTitre - cqLarge(vue.nom) / 2, y0 + 14, ui ? ui.alpha(ui.C.ENCRE, aZone) : CQ.noir)
  cqEcrire(g, vue.dit, centreTitre - cqLarge(vue.dit) / 2, y0 + 27, ui ? ui.alpha(encre, aZone) : encre)

  // Lignes d'objectifs
  vue.lignes.forEach((t, j) => {
    let y = y0 + 46 + j * 27, fait = !!t.fait, lx = x + dxZone
    g.fill(lx | 0, (y + 2) | 0, (lx + 20) | 0, (y + 22) | 0, (fait ? 0xff385f3b : 0xff8a6f4c) | 0)
    g.fill((lx + 1) | 0, (y + 3) | 0, (lx + 19) | 0, (y + 21) | 0, (survol == j ? 0xffdfc496 : fait ? 0xffc6d6b4 : 0xffcbb082) | 0)
    let pile = Item.of(t.icone.indexOf(':') < 0 ? 'minecraft:' + t.icone : t.icone, t.nb)
    g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](pile, (lx + 2) | 0, (y + 4) | 0)
    if (t.nb > 1) g['renderItemDecorations(net.minecraft.client.gui.Font,net.minecraft.world.item.ItemStack,int,int)'](Client.font, pile, (lx + 2) | 0, (y + 4) | 0)

    let lib = ui ? ui.tronquer(t.texte, l - 26) : t.texte // le bouton passe sous le titre
    cqEcrire(g, lib, lx + 25, y + (t.sous || fait ? 3 : 8), ui ? ui.alpha(fait ? ui.C.ENCRE_DOUCE : ui.C.ENCRE, aZone) : (fait ? CQ.gris : CQ.noir))
    if (fait) {
      if (ui) ui.icone(g, 'coche', lx + 25, y + 14, ui.alpha(ui.C.VERT, aZone))
      cqEcrire(g, 'Fait', lx + (ui ? 35 : 25), y + 14, ui ? ui.alpha(ui.C.VERT, aZone) : CQ.vert)
    } else {
      cqEcrire(g, t.sous, lx + 25, y + 14, ui ? ui.alpha(ui.C.ENCRE_DOUCE, aZone) : CQ.gris)
    }
    if (t.bouton) {
      let b = { id: 'cq_act_' + j, x: x + l - 54, y: y + 12, l: 54, h: 14, ok: !!t.ok, action: t.action }
      if (ui) ui.bouton(g, b.id, b.x, b.y, b.l, b.h, t.bouton, { actif: b.ok, survol: dans(b.x, b.y, b.l, b.h), alpha: aZone, style: b.ok ? 'laiton' : 'papier' })
      else cqBoutonSecours(g, b.x, b.y, b.l, b.h, t.bouton, b.ok, dans(b.x, b.y, b.l, b.h))
      cqBoutons.push(b)
    }
  })

  let note = Date.now() < cqNoteFin ? cqNote : ''
  if (vue.bas) {
    let b = { id: 'cq_bas', x: x, y: y0 + 131, l: l, h: 19, ok: !!vue.bas.ok, action: vue.bas.action }
    let styleBas = !b.ok ? 'papier' : (vue.etat == 2 ? 'acier' : 'rouge')
    if (ui) ui.bouton(g, b.id, b.x, b.y, b.l, b.h, vue.bas.bouton, { actif: b.ok, survol: dans(b.x, b.y, b.l, b.h), alpha: aZone, style: styleBas })
    else cqBoutonSecours(g, b.x, b.y, b.l, b.h, vue.bas.bouton, b.ok, dans(b.x, b.y, b.l, b.h))
    cqBoutons.push(b)
    if(!note){
      let sous=vue.bas.sous
      while(sous.length>4 && cqLarge(sous)>l-4)sous=sous.slice(0,-2)+'…'
      cqEcrire(g,sous,x+(l-cqLarge(sous))/2,y0+154,ui?ui.alpha(ui.C.ENCRE_DOUCE,aZone):CQ.gris)
    }
  }
  if (note) cqEcrire(g, note, x + (l - cqLarge(note)) / 2, y0 + 154, CQ.encres[1])

  // Compteur de bourse défilant
  let nObj = ui ? ui.nombre('cq_bourse', vue.bourse, 220) : { texte: String(vue.bourse), eclat: 0 }
  let n = nObj.texte
  g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](Item.of('creux:mereau'), (x + l - 17) | 0, (y0 + 163) | 0)
  cqEcrire(g, n, x + l - 20 - cqLarge(n), y0 + 168, ui ? ui.alpha(ui.melanger(ui.C.ENCRE, ui.C.AMBRE, nObj.eclat), a) : CQ.noir)
}

function cqDessiner(g, sx, sy) {
  let x0 = Math.floor((cqEcran.width - CQ.l) / 2), y0 = Math.floor((cqEcran.height - CQ.h) / 2)
  let ui = typeof CREUX_UI != 'undefined' ? CREUX_UI : null
  if (ui) {
    ui.avecPanneau(g, 'conquete', x0 + CQ.l / 2, y0 + CQ.h / 2, cqEcran.width, cqEcran.height, st => {
      cqDessinerContenu(g, x0, y0, sx, sy, ui, st.alpha)
    })
  } else {
    cqDessinerContenu(g, x0, y0, sx, sy, null, 1)
  }
}

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Post'), e => {
  if (!cqEcran || e.getScreen() != cqEcran || !cqPays || !Client.player) return
  cqGarde('dessin', () => cqDessiner(e.getGuiGraphics(), e.getMouseX(), e.getMouseY()))
})
