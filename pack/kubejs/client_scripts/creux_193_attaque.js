// Le panneau d'attaque (D-082) : vague, ennemis restants, d'où ils viennent, chef de bande.
// Le serveur envoie « creux_assaut » chaque seconde (server_scripts/creux_193_defense.js). Sans nouvelle depuis trois secondes, le panneau se ferme.
const ATTAQUE = { x: 8, y: 36, l: 172, // sous les icônes d'effets, qui occupent le coin
  silence: 3000 }
let attaque = null, attaqueRecue = 0, attaqueBarre = 1, attaqueErreur = false

NetworkEvents.dataReceived('creux_assaut', event => {
  let d = event.data
  if (!d.getInt('phase')) { attaque = null; return }
  if (!attaque || attaque.vague != d.getInt('vague')) attaqueBarre = 1
  attaque = { groupe: d.getInt('groupe'), phase: d.getInt('phase'), vague: d.getInt('vague'), vagues: d.getInt('vagues'), attente: d.getInt('attente'), preavis: d.getInt('preavis'), reste: d.getInt('reste'),
    taille: Math.max(1, d.getInt('taille')), x: d.getDouble('x'), z: d.getDouble('z'), chef: String(d.getString('chef')), chefPart: d.getDouble('chefVie') / Math.max(1, d.getDouble('chefMax')) }
  attaqueRecue = Date.now()
})
// La flèche tourne avec le regard : elle montre où aller, pas le nord.
const $AxeAttaque = Java.loadClass('com.mojang.math.Axis')
function flecheAttaque(g, p, x, y) {
  let a = Math.atan2(attaque.z - p.z, attaque.x - p.x) * 180 / Math.PI - 90 - p.yaw, pile = g.pose()
  pile.pushPose()
  pile.translate(x, y, 0)
  pile.mulPose($AxeAttaque.ZP.rotationDegrees(a))
  ecrireAttaque(g, '↑', -2, -4, 0xFFFF7A5A | 0)
  pile.popPose()
}
function barreAttaque(g, x, y, l, h, part, clair, sombre) {
  g.fill(x - 1, y - 1, x + l + 1, y + h + 1, 0xFF1A120C | 0)
  g.fill(x, y, x + l, y + h, 0xFF3A2C20 | 0)
  let n = Math.round(l * Math.max(0, Math.min(1, part)))
  if (n > 0) { g.fill(x, y, x + n, y + h, sombre); g.fill(x, y, x + n, y + Math.ceil(h / 2), clair) }
}
function ecrireAttaque(g, t, x, y, couleur) { g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int)'](Client.font, t, x, y, couleur) }
function dessinerAttaque(g) {
  let p = Client.player, a = attaque, x = ATTAQUE.x, y = ATTAQUE.y, l = ATTAQUE.l + (a.groupe ? 20 : 0), h = a.chef ? 60 : 40
  // Cadre : fond sombre, filet de cuivre, coins pleins.
  g.fill(x, y, x + l, y + h, 0xD0140E0A | 0)
  g.renderOutline(x, y, l, h, 0xFF8A5A2C | 0)
  g.renderOutline(x + 2, y + 2, l - 4, h - 4, 0x60C98A4B | 0)
  ;[[x - 1, y - 1], [x + l - 2, y - 1], [x - 1, y + h - 2], [x + l - 2, y + h - 2]].forEach(c => g.fill(c[0], c[1], c[0] + 3, c[1] + 3, 0xFFE0A860 | 0))
  let arrive = a.phase == 1
  let titre = arrive ? 'Ils arrivent' : 'Vague ' + a.vague + ' sur ' + a.vagues, droite = arrive ? a.attente + ' s' : a.reste + (a.reste > 1 ? ' ennemis' : ' ennemi')
  if (a.groupe) titre = 'V' + a.vague + '/' + a.vagues + ' · Groupe ' + a.groupe + '/2'
  ecrireAttaque(g, titre, x + 8, y + 8, 0xFFF0C878 | 0)
  flecheAttaque(g, p, x + l - 13, y + 12)
  ecrireAttaque(g, droite, x + l - 22 - Client.font['width(java.lang.String)'](droite), y + 8, 0xFFFFFFFF | 0)
  let part = arrive ? a.attente / Math.max(1, a.preavis) : a.reste / Math.max(a.taille, a.reste)
  attaqueBarre += (part - attaqueBarre) * 0.12
  if (arrive) barreAttaque(g, x + 8, y + 24, l - 16, 7, attaqueBarre, 0xFFE8B048 | 0, 0xFFB07820 | 0)
  else barreAttaque(g, x + 8, y + 24, l - 16, 7, attaqueBarre, 0xFFD84838 | 0, 0xFF982418 | 0)
  if (a.chef) {
    ecrireAttaque(g, a.chef, x + 8, y + 37, 0xFFFFD080 | 0)
    barreAttaque(g, x + 8, y + 49, l - 16, 4, a.chefPart, 0xFFF0C040 | 0, 0xFFB08020 | 0)
  }
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
  if (!attaque || attaqueErreur) return
  try {
    if (Date.now() - attaqueRecue > ATTAQUE.silence) { attaque = null; return }
    if (!Client.player || Client.options.hideGui) return
    dessinerAttaque(event.getGuiGraphics())
  } catch (err) { attaqueErreur = true; console.error('[creux] panneau d\'attaque : ' + err) } // une erreur ici ne doit jamais fermer le jeu
})
