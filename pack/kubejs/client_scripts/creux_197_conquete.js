// D-083 : le menu des zones à prendre et leurs couleurs sur la carte JourneyMap.
// Le serveur envoie tout (server_scripts/creux_197_conquete.js). Ici on dessine et on renvoie les clics.
// Papier, bois et laiton (D-064). Cadre : scripts/interface.py marches.
const CQ = {
  l: 300, h: 190,
  carte: [12, 12, 88, 166],                    // x, y, largeur, hauteur, dans le cadre
  monde: [-2560, -9700, 700, -3050],           // la part du pays qu'elle montre
  zones: [0xcb4038, 0xef992e, 0x388fe3],       // rouge, orange, bleu
  encres: [0xff9c2b22 | 0, 0xffa85a08 | 0, 0xff1f5f9e | 0],
  noir: 0xff3a2a1c | 0, gris: 0xff85735b | 0, vert: 0xff2e7d32 | 0
}
const $CqEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen')
const $CqTexture = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('creux:textures/gui/marches.png')
let cqEcran = null, cqVue = null, cqPays = null, cqEtats = '', cqDemandeA = 0, cqNote = '', cqNoteFin = 0, cqBoutons = [], cqPieces = {}, cqErreurs = {}

function cqGarde(nom, f) { // une erreur ici ne doit jamais fermer le jeu
  try { return f() } catch (err) { if (!cqErreurs[nom]) { cqErreurs[nom] = true; console.error('[Conquête] ' + nom + ' : ' + err) } }
}
function cqDemander(zone, action) {
  if (!Client.player) return
  cqDemandeA = Date.now()
  Client.player.sendData('creux_conquete_demande', { zone: zone, action: action })
}

// ---- JourneyMap ----
let cqCalques = [], cqSignature = '', cqArrivee = 0
function cqColorier() {
  // Montrés dès l'arrivée, les calques manquent à la minicarte : on les redonne une fois, douze secondes plus tard.
  let signature = cqPays && cqEtats ? cqEtats + (Date.now() - cqArrivee > 12000) : ''
  if (!signature || signature == cqSignature || cqErreurs['carte'] || !Platform.isLoaded('journeymap') || !Client.player) return
  cqGarde('carte', () => {
    let api = Java.loadClass('journeymap.api.client.impl.ClientAPI').INSTANCE
    let Forme = Java.loadClass('journeymap.api.v2.client.model.ShapeProperties'), Polygone = Java.loadClass('journeymap.api.v2.client.model.MapPolygon')
    let Calque = Java.loadClass('journeymap.api.v2.client.display.PolygonOverlay'), Pos = Java.loadClass('net.minecraft.core.BlockPos')
    let monde = Java.loadClass('net.minecraft.world.level.Level').OVERWORLD
    api['removeAll(java.lang.String)']('kubejs')
    cqCalques = []
    cqPays.contours.forEach((zone, i) => {
      let points = new (Java.loadClass('java.util.ArrayList'))(), couleur = CQ.zones[Number(cqEtats.charAt(i))]
      zone.forEach(v => points.add(new Pos(v[0], 80, v[1])))
      let style = new Forme().setFillColor(couleur).setFillOpacity(0.19).setStrokeColor(couleur).setStrokeOpacity(0.8).setStrokeWidth(2)
      let o = new Calque('kubejs', monde, style, new Polygone['(java.util.List)'](points))
      o.setTitle(cqPays.noms[i])
      api.show(o)
      cqCalques.push(o)
    })
    cqSignature = signature
  })
}
NetworkEvents.dataReceived('creux_conquete_pays', e => {
  if (!cqPays) cqArrivee = Date.now()
  cqPays = JSON.parse(String(e.data.getString('vue')))
  cqPieces = {}
  cqSignature = ''
})
NetworkEvents.dataReceived('creux_conquete', e => {
  cqEtats = String(e.data.getString('etats'))
  if (!cqPays) { if (Date.now() - cqDemandeA > 3000) cqDemander(0, 'pays'); return }
  cqColorier()
})
NetworkEvents.dataReceived('creux_conquete_menu', e => {
  cqVue = JSON.parse(String(e.data.getString('vue')))
  if (cqVue.note) { cqNote = cqVue.note; cqNoteFin = Date.now() + 3500 }
})
NetworkEvents.dataReceived('creux_conquete_ferme', () => { if (cqOuvert()) Client.setScreen(null) })

// ---- Ouvrir, fermer ----
let cqToucheVue = null
function cqTouche() {
  if (!cqToucheVue) Client.options.keyMappings.forEach(k => { if (String(k.getName()) == 'key.kubejs.marches') cqToucheVue = k })
  return cqToucheVue
}
function cqOuvert() { return !!cqEcran && Client.screen == cqEcran }
function cqOuvrir() {
  if (Client.screen || !cqPays) return
  cqVue = null
  cqNote = ''
  cqEcran = new $CqEcran(() => Client.setScreen(null), Text.of(''), Text.of(''), Text.of(''), true)
  Client.setScreen(cqEcran)
  cqDemander(-1, '')
}
ClientEvents.tick(() => {
  if (!Client.player) { cqPays = null; cqEtats = ''; cqSignature = ''; cqCalques = []; return } // au prochain serveur, tout est redemandé
  let touche = cqTouche(), appui = false
  while (touche && touche.consumeClick()) appui = true
  if (appui) cqGarde('menu', cqOuvrir)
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
    if (cqTouche() && cqTouche().matches(k, e.getScanCode())) { Client.setScreen(null); e.setCanceled(true) }
    else if ((k == 263 || k == 262) && cqVue) { cqDemander((cqVue.i + (k == 262 ? 1 : 2)) % 3, ''); e.setCanceled(true) } // flèches gauche et droite
  })
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonPressed$Pre'), e => {
  if (!cqEcran || e.getScreen() != cqEcran || e.getButton() != 0) return
  cqGarde('clic', () => {
    let x = e.getMouseX(), y = e.getMouseY()
    for (let i = 0; i < cqBoutons.length; i++) {
      let b = cqBoutons[i]
      if (x < b.x || y < b.y || x >= b.x + b.l || y >= b.y + b.h) continue
      if (!b.ok) return
      Client.player.playSound('minecraft:ui.button.click', 0.4, 1)
      if (b.action) cqDemander(cqVue.i, b.action); else { cqNote = ''; cqDemander(b.zone, '') }
      return
    }
  })
})

// ---- Dessin ----
function cqEcrire(g, t, x, y, couleur) { g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'](Client.font, String(t), Math.round(x), Math.round(y), couleur, false) }
function cqLarge(t) { return Client.font['width(java.lang.String)'](String(t)) }
function cqPoint(x, z) { // du monde au cadre
  let c = CQ.carte, m = CQ.monde, k = Math.min(c[2] / (m[2] - m[0]), c[3] / (m[3] - m[1]))
  return [c[0] + c[2] / 2 + (x - (m[0] + m[2]) / 2) * k, c[1] + c[3] / 2 + (z - (m[1] + m[3]) / 2) * k]
}
// Une zone en rangées d'un pixel, calculées une fois.
function cqRangees(i) {
  if (cqPieces[i]) return cqPieces[i]
  let p = cqPays.contours[i].map(v => cqPoint(v[0], v[1])), l = []
  for (let y = CQ.carte[1]; y < CQ.carte[1] + CQ.carte[3]; y++) {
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
function cqBouton(g, x, y, l, h, texte, ok, dessus) {
  let fond = !ok ? 0xffd8c9a8 | 0 : dessus ? 0xfff6e3b4 | 0 : 0xffe3cd9e | 0
  g.fill(x, y, x + l, y + h, (ok ? 0xff1b1411 : 0xffb09a76) | 0)
  g.fill(x + 1, y + 1, x + l - 1, y + h - 1, fond)
  if (ok) {
    g.fill(x + 1, y + h - 2, x + l - 1, y + h - 1, 0xffb18f5c | 0)
    ;[x + 2, x + l - 4].forEach(u => g.fill(u, y + 2, u + 2, y + h - 3, 0xffd3a152 | 0))
  }
  cqEcrire(g, texte, x + (l - cqLarge(texte)) / 2, y + (h - 8) / 2, ok ? CQ.noir : 0xff8a7656 | 0)
}
function cqDessinerCarte(g, x0, y0, sx, sy, survol) {
  let vue = cqVue
  for (let i = 0; i < 3; i++) {
    let c = CQ.zones[Number(cqEtats.charAt(i)) || 0], choisie = vue && vue.i == i, dessus = cqDansZone(i, sx - x0, sy - y0)
    let r = cqRangees(i), fond = ((choisie ? 0xc0 : dessus ? 0x90 : 0x58) << 24 | c) | 0, bord = (0xff000000 | c) | 0
    r.forEach(k => {
      g.fill(x0 + k[0], y0 + k[1], x0 + k[2], y0 + k[1] + 1, fond)
      g.fill(x0 + k[0], y0 + k[1], x0 + k[0] + 1, y0 + k[1] + 1, bord)
      g.fill(x0 + k[2] - 1, y0 + k[1], x0 + k[2], y0 + k[1] + 1, bord)
    })
    let a = r[0], b = r[r.length - 1]
    g.fill(x0 + a[0], y0 + a[1], x0 + a[2], y0 + a[1] + 1, bord)
    g.fill(x0 + b[0], y0 + b[1], x0 + b[2], y0 + b[1] + 1, bord)
  }
  // Port-Sec : une petite maison.
  let v = cqPoint(cqPays.ville[0], cqPays.ville[1]), vx = x0 + Math.round(v[0]), vy = y0 + Math.round(v[1])
  g.fill(vx - 1, vy - 4, vx + 1, vy - 3, CQ.noir)
  g.fill(vx - 2, vy - 3, vx + 2, vy - 2, CQ.noir)
  g.fill(vx - 3, vy - 2, vx + 3, vy - 1, CQ.noir)
  g.fill(vx - 2, vy - 1, vx + 2, vy + 2, CQ.noir)
  // Les buts de la zone choisie, puis le joueur.
  if (vue) vue.lignes.concat(vue.bas ? [vue.bas] : []).forEach((l, j) => {
    if (!l.a) return
    let q = cqPoint(l.a[0], l.a[1]), x = x0 + Math.round(q[0]), y = y0 + Math.round(q[1]), t = survol == j ? 3 : 2
    g.fill(x - t, y - t, x + t, y + t, CQ.noir)
    g.fill(x - t + 1, y - t + 1, x + t - 1, y + t - 1, survol == j ? 0xffffffff | 0 : 0xffffd76a | 0)
  })
  let p = Client.player, q = cqPoint(p.x, p.z), c = CQ.carte
  let px = x0 + Math.round(Math.max(c[0] + 2, Math.min(c[0] + c[2] - 2, q[0]))), py = y0 + Math.round(Math.max(c[1] + 2, Math.min(c[1] + c[3] - 2, q[1])))
  g.fill(px - 2, py - 1, px + 2, py + 1, 0xff000000 | 0)
  g.fill(px - 1, py - 2, px + 1, py + 2, 0xff000000 | 0)
  if (Date.now() % 1000 < 650) g.fill(px - 1, py - 1, px + 1, py + 1, 0xffffffff | 0)
}
function cqDessiner(g, sx, sy) {
  let x0 = Math.floor((cqEcran.width - CQ.l) / 2), y0 = Math.floor((cqEcran.height - CQ.h) / 2), vue = cqVue
  g['blit(net.minecraft.resources.ResourceLocation,int,int,float,float,int,int,int,int)']($CqTexture, x0, y0, 0, 0, CQ.l, CQ.h, 320, 256)
  cqBoutons = []
  let survol = -1, dans = (x, y, l, h) => sx >= x && sy >= y && sx < x + l && sy < y + h
  let x = x0 + 116, l = 170
  if (vue) {
    vue.lignes.forEach((t, j) => { if (dans(x, y0 + 46 + j * 27, l, 26)) survol = j })
    if (vue.bas && dans(x, y0 + 130, l, 34)) survol = vue.lignes.length
  }
  cqDessinerCarte(g, x0, y0, sx, sy, survol)
  for (let i = 0; i < 3; i++) if (cqDansZone(i, sx - x0, sy - y0)) cqBoutons.push({ x: sx - 1, y: sy - 1, l: 3, h: 3, ok: true, zone: i })
  if (!vue) return
  // Titre et couleur de la zone.
  let encre = CQ.encres[vue.etat]
  ;[['‹', x, 2], ['›', x + l - 12, 1]].forEach(f => {
    cqBouton(g, f[1], y0 + 14, 12, 14, f[0], true, dans(f[1], y0 + 14, 12, 14))
    cqBoutons.push({ x: f[1], y: y0 + 14, l: 12, h: 14, ok: true, zone: (vue.i + f[2]) % 3 })
  })
  cqEcrire(g, vue.nom, x + (l - cqLarge(vue.nom)) / 2, y0 + 14, CQ.noir)
  cqEcrire(g, vue.dit, x + (l - cqLarge(vue.dit)) / 2, y0 + 27, encre)
  // Les lignes : l'objet, ce qu'il faut faire, où, et le bouton.
  vue.lignes.forEach((t, j) => {
    let y = y0 + 46 + j * 27, fait = !!t.fait
    g.fill(x, y + 2, x + 20, y + 22, 0xff8a6f4c | 0)
    g.fill(x + 1, y + 3, x + 19, y + 21, (survol == j ? 0xffd2b88e : 0xffb79b70) | 0)
    let pile = Item.of('minecraft:' + t.icone, t.nb)
    g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](pile, x + 2, y + 4)
    if (t.nb > 1) g['renderItemDecorations(net.minecraft.client.gui.Font,net.minecraft.world.item.ItemStack,int,int)'](Client.font, pile, x + 2, y + 4)
    cqEcrire(g, t.texte, x + 25, y + (t.sous || fait ? 3 : 8), fait ? CQ.gris : CQ.noir)
    cqEcrire(g, fait ? '✔ Fait' : t.sous, x + 25, y + 14, fait ? CQ.vert : CQ.gris)
    if (t.bouton) {
      let b = { x: x + l - 54, y: y + 11, l: 54, h: 13, ok: !!t.ok, action: t.action }
      cqBouton(g, b.x, b.y, b.l, b.h, t.bouton, b.ok, dans(b.x, b.y, b.l, b.h))
      cqBoutons.push(b)
    }
  })
  let note = Date.now() < cqNoteFin ? cqNote : ''
  if (vue.bas) {
    let b = { x: x, y: y0 + 131, l: l, h: 18, ok: !!vue.bas.ok, action: vue.bas.action }
    cqBouton(g, b.x, b.y, b.l, b.h, vue.bas.bouton, b.ok, dans(b.x, b.y, b.l, b.h))
    cqBoutons.push(b)
    if (!note) cqEcrire(g, vue.bas.sous, x + (l - cqLarge(vue.bas.sous)) / 2, y0 + 153, CQ.gris)
  }
  if (note) cqEcrire(g, note, x + (l - cqLarge(note)) / 2, y0 + 153, CQ.encres[1])
  // La bourse.
  let n = String(vue.bourse)
  g['renderItem(net.minecraft.world.item.ItemStack,int,int)'](Item.of('creux:mereau'), x + l - 17, y0 + 163)
  cqEcrire(g, n, x + l - 20 - cqLarge(n), y0 + 168, CQ.noir)
}
// Le fond d'abord, avant les boutons d'autres mods.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Post'), e => {
  if (!cqEcran || e.getScreen() != cqEcran || !cqPays || !Client.player) return
  cqGarde('dessin', () => cqDessiner(e.getGuiGraphics(), e.getMouseX(), e.getMouseY()))
})
