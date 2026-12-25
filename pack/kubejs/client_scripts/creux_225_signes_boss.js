// Signes au sol des boss (server_scripts/creux_225_boss_lisibles.js) : une marque pleine, nette, qui épouse le sol.
// Rouge : le front avance ; quand il touche le bord, le coup tombe. Doré : le boss est à découvert, le disque se vide avec le temps qui reste.
// Dessiné après l'image des ombres : même couleur avec ou sans elles. En cas d'erreur, le serveur revient aux grains de poudre.
const SIG = {
  pas: 0.25, bord: 0.3, vue: 56,
  rouge: [1, 0.16, 0.05], or: [1, 0.74, 0.16],
  fond: 0.2, trait: 0.85, front: 0.42,  // opacités
  eclat: 160                            // ms de l'éclair, quand le coup tombe
}
const $SigEtage = Java.loadClass('net.neoforged.neoforge.client.event.RenderLevelStageEvent$Stage')
const $SigRendu = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem')
const $SigJeu = Java.loadClass('net.minecraft.client.renderer.GameRenderer')
const $SigTess = Java.loadClass('com.mojang.blaze3d.vertex.Tesselator')
const $SigFormat = Java.loadClass('com.mojang.blaze3d.vertex.DefaultVertexFormat')
const $SigMode = Java.loadClass('com.mojang.blaze3d.vertex.VertexFormat$Mode')
const $SigEnvoi = Java.loadClass('com.mojang.blaze3d.vertex.BufferUploader')
const $SigTampon = Java.loadClass('com.mojang.blaze3d.vertex.VertexBuffer')
const $SigUsage = Java.loadClass('com.mojang.blaze3d.vertex.VertexBuffer$Usage')
const $SigMatrice = Java.loadClass('org.joml.Matrix4f')
const $SigBloc = Java.loadClass('net.minecraft.core.BlockPos')
const $SigAxe = Java.loadClass('net.minecraft.core.Direction$Axis')
let sigActifs = [], sigErreur = false, sigPret = false, sigMs = 0

function sigDire(ok) { if (Client.player) Client.player.sendData('creux_signe_pret', { ok: ok }) }
function sigJeter(s) { if (s.tampon) { s.tampon.close(); s.tampon = null } }
function sigVider() { sigActifs.forEach(sigJeter); sigActifs = [] }

// Hauteur du dessus du sol : la surface la plus proche de celle du boss, en montée comme en descente ; null dans un mur ou le vide.
function sigSol(level, x, z, y) {
  let lire = h => level.getBlockState(new $SigBloc(x, h, z)), dur = e => e.blocksMotion() || !e.getFluidState().isEmpty(), pied = Math.floor(y + 0.01) - 1
  for (let d = 0; d <= 8; d++) for (let h of d ? [pied + d, pied - d] : [pied]) {
    let e = lire(h)
    if (!dur(e) || dur(lire(h + 1))) continue
    if (!e.getFluidState().isEmpty()) return h + 0.95
    let haut = e.getCollisionShape(level, new $SigBloc(x, h, z)).max($SigAxe.Y)
    return h + (haut > 0 && haut <= 1 ? haut : 1)
  }
  return null
}
// Une case est-elle dans le signe ? 0 dehors, 1 dedans, 2 sur le trait.
function sigCase(s, dx, dz) {
  let av = dx * s.cx + dz * s.cz, co = Math.abs(dz * s.cx - dx * s.cz)
  if (s.long) return av < 0.5 || av > s.long || co > s.large ? 0 : co > s.large - SIG.bord || av > s.long - SIG.bord ? 2 : 1
  let d = Math.sqrt(dx * dx + dz * dz)
  if (d > s.rayon) return 0
  if (s.angle >= 360) return d > s.rayon - SIG.bord ? 2 : 1
  let demi = s.angle / 2 * Math.PI / 180
  if (Math.atan2(co, av) > demi) return 0
  return d > s.rayon - SIG.bord || d * Math.sin(Math.min(demi - Math.atan2(co, av), 1.57)) < SIG.bord ? 2 : 1
}
// Bandes d'une même hauteur, rangée par rangée, et contremarches : calculées une seule fois par signe.
function sigTailler(s, level) {
  let p = SIG.pas, r = s.long || s.rayon, sols = {}, bandes = [], murs = []
  let sol = (x, z) => { let k = x + ',' + z; if (sols[k] === undefined) sols[k] = sigSol(level, x, z, s.y); return sols[k] }
  let x0 = Math.floor((s.x - r) / p), x1 = Math.ceil((s.x + r) / p), z0 = Math.floor((s.z - r) / p), z1 = Math.ceil((s.z + r) / p), n = Math.round(1 / p)
  let mod = v => ((v % n) + n) % n
  for (let j = z0; j < z1; j++) {
    let z = (j + 0.5) * p, bz = Math.floor(z), cours = null
    for (let i = x0; i <= x1; i++) {
      let x = (i + 0.5) * p, t = i < x1 ? sigCase(s, x - s.x, z - s.z) : 0, h = t ? sol(Math.floor(x), bz) : null
      if (h === null) t = 0
      if (cours && (cours.t != t || cours.h !== h)) { cours.b = i * p; bandes.push(cours); cours = null }
      if (!t) continue
      if (!cours) cours = { t: t, h: h, a: i * p, b: 0, z: j * p }
      // contremarche : la case voisine, de l'autre côté du bloc, est plus basse
      ;[[1, 0, n - 1, mod(i)], [-1, 0, 0, mod(i)], [0, 1, n - 1, mod(j)], [0, -1, 0, mod(j)]].forEach(v => {
        if (v[2] != v[3]) return
        let bas = sol(Math.floor(x) + v[0], bz + v[1])
        if (bas === null || bas >= h || h - bas > 3) return
        let q = 0.02
        if (v[0]) { let X = v[0] > 0 ? (i + 1) * p + q : i * p - q; murs.push([t, X, bas, j * p, X, h, (j + 1) * p]) }
        else { let Z = v[1] > 0 ? (j + 1) * p + q : j * p - q; murs.push([t, i * p, bas, Z, (i + 1) * p, h, Z]) }
      })
    }
  }
  s.bandes = bandes; s.murs = murs
}
function sigCouleur(c, a) { return ((Math.round(Math.min(1, a) * 255) << 24) | (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255)) | 0 }
function sigSommet(b, m, x, y, z, c) { b['addVertex(org.joml.Matrix4f,float,float,float)'](m, x, y, z)['setColor(int)'](c) }
function sigPlat(b, m, x0, z0, x1, z1, y, c) { sigSommet(b, m, x0, y, z0, c); sigSommet(b, m, x0, y, z1, c); sigSommet(b, m, x1, y, z1, c); sigSommet(b, m, x1, y, z0, c) }
function sigDebut() { return $SigTess.getInstance().begin($SigMode.QUADS, $SigFormat.POSITION_COLOR) }
// Le fond et le trait ne changent plus : ils restent dans la carte graphique, repérés par rapport au centre du signe.
function sigGraver(s) {
  let b = sigDebut(), m = new $SigMatrice(), c = s.or ? SIG.or : SIG.rouge, fond = sigCouleur(c, SIG.fond), trait = sigCouleur(c, SIG.trait), teinte = t => t == 2 ? trait : fond
  s.bandes.forEach(q => sigPlat(b, m, q.a - s.x, q.z - s.z, q.b - s.x, q.z + SIG.pas - s.z, q.h - s.y + 0.03, teinte(q.t)))
  s.murs.forEach(q => {
    let k = teinte(q[0]), a = q[1] - s.x, d = q[4] - s.x, z = q[3] - s.z, w = q[6] - s.z, y = q[2] - s.y, h = q[5] - s.y + 0.03
    sigSommet(b, m, a, y, z, k); sigSommet(b, m, d, y, w, k); sigSommet(b, m, d, h, w, k); sigSommet(b, m, a, h, z, k)
  })
  let maille = b.build()
  if (!maille) return
  s.tampon = new $SigTampon($SigUsage.STATIC)
  s.tampon.bind(); s.tampon.upload(maille); $SigTampon.unbind()
}
// Ce que le front a déjà couvert : un intervalle par bande.
function sigFront(s, b, m, part, c) {
  let f = part * (s.long || s.rayon)
  s.bandes.forEach(q => {
    let dz = q.z + SIG.pas / 2 - s.z, a = q.a, e = q.b
    if (s.long) {
      let bout = f - dz * s.cz
      if (Math.abs(s.cx) < 0.001) { if (bout < 0) return }
      else if (s.cx > 0) e = Math.min(e, s.x + bout / s.cx)
      else a = Math.max(a, s.x + bout / s.cx)
    } else {
      let l = f * f - dz * dz
      if (l <= 0) return
      l = Math.sqrt(l); a = Math.max(a, s.x - l); e = Math.min(e, s.x + l)
    }
    if (e - a > 0.01) sigPlat(b, m, a - s.x, q.z - s.z, e - s.x, q.z + SIG.pas - s.z, q.h - s.y + 0.04, c)
  })
}
function sigDessiner(e) {
  let t = Date.now(), cam = e.getCamera().getPosition(), level = Client.level
  sigActifs = sigActifs.filter(s => {
    let b = level.getEntity(s.boss), vit = t < s.fin + s.reste + SIG.eclat && !s.coupe && b && b.isAlive()
    if (!vit) sigJeter(s)
    return vit
  })
  if (!sigActifs.length) return
  $SigRendu.enableBlend(); $SigRendu.defaultBlendFunc(); $SigRendu.enableDepthTest(); $SigRendu.depthMask(false); $SigRendu.disableCull()
  $SigRendu['setShader(java.util.function.Supplier)'](() => $SigJeu.getPositionColorShader())
  sigActifs.forEach(s => {
    if (Math.hypot(s.x - cam.x(), s.z - cam.z()) > SIG.vue) return
    if (!s.bandes) { sigTailler(s, level); sigGraver(s) }
    if (!s.tampon) return
    let part = Math.min(1, (t - s.debut) / (s.fin - s.debut)), apres = t - s.fin - s.reste, fondu = apres > 0 ? 1 - apres / SIG.eclat : Math.min(1, (t - s.debut) / 80)
    let m = new $SigMatrice(e.getModelViewMatrix()).translate(s.x - cam.x(), s.y - cam.y(), s.z - cam.z()), c = s.or ? SIG.or : SIG.rouge
    $SigRendu.setShaderColor(1, 1, 1, fondu)
    s.tampon.bind(); s.tampon.drawWithShader(m, $SigRendu.getProjectionMatrix(), $SigJeu.getPositionColorShader()); $SigTampon.unbind()
    let b = sigDebut()
    sigFront(s, b, m, s.or ? 1 - part : part, sigCouleur(c, apres > 0 && !s.or ? 0.6 : SIG.front))
    let maille = b.build()
    if (maille) $SigEnvoi.drawWithShader(maille)
  })
  $SigRendu.setShaderColor(1, 1, 1, 1); $SigRendu.enableCull(); $SigRendu.depthMask(true); $SigRendu.disableBlend()
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderLevelStageEvent'), e => {
  if (!sigActifs.length || sigErreur || e.getStage() != $SigEtage.AFTER_LEVEL) return
  try { sigDessiner(e) } catch (x) { sigErreur = true; sigVider(); sigDire(false); console.error('[Signes] ' + x) }
})
NetworkEvents.dataReceived('creux_signe', e => {
  if (sigErreur) return
  let d = e.data, n = k => Number(d.getDouble(k)), t = Date.now(), rad = (n('cap') + 90) * Math.PI / 180, boss = Number(d.getInt('boss'))
  sigActifs.forEach(s => { if (s.boss == boss) s.coupe = true }) // un seul signe par boss
  sigActifs.push({ boss: boss, x: n('x'), y: n('y'), z: n('z'), cx: Math.cos(rad), cz: Math.sin(rad), rayon: n('rayon'), angle: n('angle'), long: n('long'), large: n('large'), or: !!d.getBoolean('or'), debut: t, fin: t + n('duree') * 50, reste: n('reste') * 50 })
})
NetworkEvents.dataReceived('creux_signe_fin', e => { let boss = Number(e.data.getInt('boss')); sigActifs.forEach(s => { if (s.boss == boss) s.coupe = true }) })
ClientEvents.tick(() => {
  if (!Client.player) { sigPret = false; if (sigActifs.length) sigVider(); return }
  if (!sigPret && !sigErreur) { sigPret = true; sigDire(true) }
})
