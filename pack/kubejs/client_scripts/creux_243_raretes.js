// D-165. Classes d'équipement : infobulle, cadre dans le sac, éclat au sol. Rien ne s'affiche tant que le serveur n'a rien envoyé.
// Le client ne connaît que ce que le groupe a découvert (server_scripts/creux_243_raretes.js).
const RAR = {
  sol: { rang: 2, vue: 24, son: 10, hauteurs: [0, 0, 0.9, 1.5, 2.1] }, // rang : 2 = Épique
  corps: { casque: 'head', plastron: 'chest', jambieres: 'legs', bottes: 'feet' },
  mots: { armure: 'Protection', robustesse: 'Robustesse', recul: 'Recul évité', degats: 'Dégâts', vitesse: 'Coups par seconde', minage: 'Minage', marche: 'Marche', usure: 'Solidité' },
  noms: { casque: 'casque', plastron: 'plastron', jambieres: 'jambières', bottes: 'bottes' }
}
const RAR_ATTR = { 'minecraft:generic.armor': 'armure', 'minecraft:generic.armor_toughness': 'robustesse', 'minecraft:generic.knockback_resistance': 'recul',
  'minecraft:generic.attack_damage': 'degats', 'minecraft:generic.attack_speed': 'vitesse', 'minecraft:generic.movement_speed': 'marche' }
const $RarPile = Java.loadClass('net.minecraft.world.item.ItemStack')
const $RarBlocs = Java.loadClass('net.minecraft.world.level.block.Blocks')
const $RarRendu = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem')
const $RarJeu = Java.loadClass('net.minecraft.client.renderer.GameRenderer')
const $RarTess = Java.loadClass('com.mojang.blaze3d.vertex.Tesselator')
const $RarFormat = Java.loadClass('com.mojang.blaze3d.vertex.DefaultVertexFormat')
const $RarMode = Java.loadClass('com.mojang.blaze3d.vertex.VertexFormat$Mode')
const $RarEnvoi = Java.loadClass('com.mojang.blaze3d.vertex.BufferUploader')
const $RarEtage = Java.loadClass('net.neoforged.neoforge.client.event.RenderLevelStageEvent$Stage')
const $RarTraduit = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')
const $RarDonnees = Java.loadClass('net.minecraft.core.component.DataComponents')
let rarVue = null, rarDemande = false, rarPannes = {}, rarSol = [], rarVus = {}, rarCases = { ecran: null, t: 0, l: [] }

// Une panne éteint sa partie, sans toucher au reste ni remplir le journal.
function rarGarde(nom, fn) {
  if (rarPannes[nom]) return
  try { fn() } catch (x) { rarPannes[nom] = true; console.error('[raretes] ' + nom + ' : ' + x) }
}
function rarDe(pile) {
  if (!rarVue || !pile || pile.isEmpty()) return null
  let id = String(pile.id), n = rarVue.noms[id], cle = n ? n[String(pile.getHoverName().getString())] : null
  return rarVue.objets[cle || id] || null
}
function rarCouleur(rang) { return rarVue.couleurs[rang] }

// ---- Comparer ----
// Les vraies valeurs de la pile. Les pourcentages sont ramenés à 100.
function rarForce(pile, famille) {
  let f = {}, autres = false
  pile.getAttributeModifiers().modifiers().forEach(e => {
    let m = e.modifier(), nom = RAR_ATTR[String(e.attribute().getRegisteredName())], ajout = String(m.operation().getSerializedName()) == 'add_value'
    if (!nom || ajout == (nom == 'marche')) { autres = true; return }
    f[nom] = (f[nom] || 0) + Number(m.amount()) * (nom == 'recul' || nom == 'marche' ? 100 : 1)
  })
  if (f.degats !== undefined) f.degats += 1
  // Forge ouverte : le palier ajoute ses dégâts d'arme. Il agit au moment du coup, donc le jeu ne le montre pas dans les attributs.
  if (f.degats && rarVue && rarVue.forge) {
    let d = pile.get($RarDonnees.CUSTOM_DATA), n = typeof forgePalierVu == 'function' ? forgePalierVu(pile) : d ? d.copyTag().getInt('creux_forge') : 0 // creux_240_forge.js
    if (n > 0) f.degats *= 1 + rarVue.forge * Math.min(5, n)
  }
  if (f.vitesse !== undefined) f.vitesse += 4
  if (typeof klForce25 == 'function') klForce25(pile, f)
  let bloc = { pioche: $RarBlocs.STONE, pelle: $RarBlocs.DIRT, hache: $RarBlocs.OAK_LOG }[famille]
  if (bloc) f.minage = Number(pile.getDestroySpeed(bloc.defaultBlockState()))
  if (famille == 'pioche' || famille == 'pelle' || famille == 'houe') { delete f.degats; delete f.vitesse }
  if (pile.getMaxDamage() > 0) f.usure = Number(pile.getMaxDamage())
  Object.keys(f).forEach(k => { f[k] = Math.round(f[k] * 10) / 10; if (!f[k]) delete f[k] })
  return { f: f, autres: autres }
}
// 1 mieux, -1 moins bien, 0 pareil, 2 au joueur de voir. La solidité ne tranche qu'à force égale.
function rarVerdict(a, b, effetA, effetB) {
  let plus = false, moins = false
  Object.keys(RAR.mots).forEach(k => {
    if (k == 'usure') return
    let d = (a[k] || 0) - (b[k] || 0)
    if (d > 0) plus = true
    if (d < 0) moins = true
  })
  if (a.degats && b.degats && plus && moins) { // une arme lente et lourde contre une rapide : la formule des classes tranche
    let coup = f => 0.7 * f.degats * Math.min(2, f.vitesse || 4) + 0.3 * f.degats, d = coup(a) - coup(b)
    plus = d > 0.05; moins = d < -0.05
  }
  if (!plus && !moins && effetA == effetB) { let d = (a.usure || 0) - (b.usure || 0); plus = d > 0; moins = d < 0 }
  if (plus && moins || effetA != effetB && (effetA && !plus || effetB && !moins)) return 2
  return plus ? 1 : moins ? -1 : 0
}
// Ce qu'on porte de la même famille : la pièce sur soi, sinon l'objet en main, sinon le meilleur de la barre.
function rarPorte(p, famille) {
  let slot = RAR.corps[famille]
  if (slot) return p.getItemBySlot(slot)
  if (famille == 'accessoire') return null // un collier ne se compare pas au tuba de la barre
  let meilleur = null
  for (let i of ['mainhand', 'offhand']) { let q = p.getItemBySlot(i), r = rarDe(q); if (r && r[1] == famille) return q }
  for (let i = 0; i < 9; i++) {
    let q = p.getInventory().getItem(i), r = rarDe(q)
    if (r && r[1] == famille && (!meilleur || r[0] > rarDe(meilleur)[0])) meilleur = q
  }
  return meilleur
}
function rarNombre(k, v) { return String(v).replace('.', ',') + (k == 'recul' || k == 'marche' ? ' %' : '') }
function rarLignes(pile, r, joueur) {
  let l = [Text.of(rarVue.classes[r[0]][1]).color(rarCouleur(r[0])).append(Text.of(' ' + rarVue.classes[r[0]][0]).color(0xF1E5CB))]
  let effet = (o, q) => q && (typeof klEffet25 != 'function' || klEffet25(o)) ? q[2] : ''
  let visible = effet(pile, r)
  if (visible) l.push(Text.of(visible).color(0xF6D68C))
  let a = rarForce(pile, r[1]), porte = joueur ? rarPorte(joueur, r[1]) : null, rp = porte ? rarDe(porte) : null
  // Une pièce portée que le fichier ne connaît pas se compare quand même ; rien de porté : pas de comparaison.
  let compare = !!porte && !porte.isEmpty() && !$RarPile.matches(porte, pile), b = compare ? rarForce(porte, r[1]).f : {}
  Object.keys(RAR.mots).forEach(k => {
    if (a.f[k] === undefined && b[k] === undefined) return
    let v = a.f[k] || 0, d = Math.round((v - (b[k] || 0)) * 10) / 10
    let t = Text.of(RAR.mots[k] + ' ').color(0xC8BCA8).append(Text.of(rarNombre(k, v)).color(0xF1E5CB))
    if (compare && d) t.append(Text.of(d > 0 ? '  ▲ +' + rarNombre(k, d) : '  ▼ −' + rarNombre(k, -d)).color(d > 0 ? 0x8FCF78 : 0xFF8B7A))
    l.push(t)
  })
  if (compare) {
    let v = rarVerdict(a.f, b, visible, effet(porte, rp)), nom = String(porte.getHoverName().getString())
    let mots = { '1': ['▲ Mieux que : ', 0x8FCF78], '-1': ['▼ Moins bien que : ', 0xFF8B7A], '0': ['= Pareil que : ', 0xC8BCA8], '2': ['◆ À vous de voir, face à : ', 0xF6D68C] }[String(v)]
    l.push(Text.of(mots[0]).color(mots[1]).append(Text.of(nom).color(0xF1E5CB)))
  }
  return { l: l, tout: !a.autres }
}
function rarRedite(t) {
  let c = t.getContents()
  return c instanceof $RarTraduit && /^artifacts\.tooltip\.ability\.(?!.*keymapping)|^item\.immersive_armors\..*\.description$/.test(String(c.getKey()))
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  if (!rarVue) return
  rarGarde('infobulle', () => {
    let pile = event.getItemStack(), r = rarDe(pile), l = event.getToolTip()
    if (!r || l.isEmpty()) return
    // Notre phrase dit déjà l'effet : celle du mod s'en va si elle est seule. À plusieurs, rien n'est retiré.
    let redites = r[2] ? l.toArray().filter(t => rarRedite(t)) : []
    if (redites.length == 1) l.remove(redites[0])
    l.set(0, l.get(0).copy().withColor(rarCouleur(r[0])))
    rarLignes(pile, r, Client.player).l.forEach((t, i) => l.add(1 + i, t))
  })
})
// Nos lignes disent déjà les attributs : ceux du jeu ne sont cachés que si rien ne se perd.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.GatherSkippedAttributeTooltipsEvent'), event => {
  if (!rarVue || rarPannes.infobulle) return
  rarGarde('attributs', () => {
    let pile = event.getStack(), r = rarDe(pile)
    if (r && !rarForce(pile, r[1]).autres) event.setSkipAll(true)
  })
})

// ---- Dans le sac ----
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ContainerScreenEvent$Render$Foreground'), event => {
  if (!rarVue) return
  rarGarde('sac', () => {
    let ecran = event.getContainerScreen(), g = event.getGuiGraphics(), t = Date.now()
    if (rarCases.ecran != ecran || t - rarCases.t > 150) { // relire les cases six fois par seconde suffit
      let l = []
      ecran.getMenu().slots.forEach(c => {
        if (!c.isActive() || !c.hasItem()) return
        let r = rarDe(c.getItem())
        if (r) l.push([Number(c.x), Number(c.y), r[0]])
      })
      rarCases = { ecran: ecran, t: t, l: l }
    }
    let plein = (x1, y1, x2, y2, k) => g['fill(int,int,int,int,int,int)'](x1, y1, x2, y2, 190, k)
    rarCases.l.forEach(c => {
      let [x, y, rang] = c, k = rarCouleur(rang), trait = ((rang ? 0xB0 : 0x50) << 24 | k) | 0, point = (0xFF000000 | k) | 0
      plein(x, y, x + 16, y + 1, trait); plein(x, y + 15, x + 16, y + 16, trait)
      plein(x, y + 1, x + 1, y + 15, trait); plein(x + 15, y + 1, x + 16, y + 15, trait)
      // Autant de points que le rang, en haut à gauche : ni sur le nombre, ni sur la barre d'usure.
      for (let i = 0; i <= rang; i++) plein(x + 1 + i * 3, y + 1, x + 3 + i * 3, y + 3, point)
    })
  })
})

// ---- Au sol ----
function rarChercher() {
  let p = Client.player, l = []
  rarSol = []
  Client.level.entitiesForRendering().forEach(e => { if (String(e.type) == 'minecraft:item') l.push(e) })
  l.forEach(e => {
    let r = rarDe(e.getItem())
    if (!r || r[0] < RAR.sol.rang) return
    let d = Math.sqrt(p.distanceToSqr(e))
    if (d > RAR.sol.vue) return
    rarSol.push({ e: e, rang: r[0] })
    let id = Number(e.getId())
    if (!rarVus[id] && d < RAR.sol.son) { rarVus[id] = true; p.playSound('minecraft:block.amethyst_block.chime', 0.6, [1, 1, 1, 0.8, 0.6][r[0]]) }
  })
}
function rarEclats(event) {
  let cam = event.getCamera().getPosition(), mat = event.getModelViewMatrix(), part = event.getPartialTick().getGameTimeDeltaPartialTick(true)
  let b = $RarTess.getInstance().begin($RarMode.QUADS, $RarFormat.POSITION_COLOR), n = 0
  rarSol.forEach(o => {
    if (!o.e.isAlive()) return
    let v = o.e.getPosition(part), x = v.x() - cam.x(), y = v.y() - cam.y() + 0.03, z = v.z() - cam.z()
    let k = rarCouleur(o.rang), r = (k >> 16 & 255) / 255, g = (k >> 8 & 255) / 255, bl = (k & 255) / 255, h = RAR.sol.hauteurs[o.rang]
    let point = (dx, dy, dz, a) => b['addVertex(org.joml.Matrix4f,float,float,float)'](mat, x + dx, y + dy, z + dz)['setColor(float,float,float,float)'](r, g, bl, a)
    ;[[0.05, 0], [0, 0.05]].forEach(c => { point(-c[0], 0, -c[1], 0.7); point(c[0], 0, c[1], 0.7); point(c[0], h, c[1], 0); point(-c[0], h, -c[1], 0) })
    // Halo : huit quartiers plats, pleins au centre, éteints au bord.
    for (let i = 0; i < 8; i++) {
      let a1 = i * Math.PI / 4, a2 = a1 + Math.PI / 8, a3 = a1 + Math.PI / 4
      point(0, 0, 0, 0.4)
      ;[a3, a2, a1].forEach(a => point(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45, 0))
    }
    n++
  })
  let maille = b.build()
  if (!n || !maille) return
  $RarRendu.enableBlend(); $RarRendu.defaultBlendFunc(); $RarRendu.enableDepthTest(); $RarRendu.depthMask(false); $RarRendu.disableCull()
  $RarRendu['setShader(java.util.function.Supplier)'](() => $RarJeu.getPositionColorShader())
  $RarEnvoi.drawWithShader(maille)
  $RarRendu.enableCull(); $RarRendu.depthMask(true); $RarRendu.disableBlend()
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderLevelStageEvent'), event => {
  if (!rarSol.length || event.getStage() != $RarEtage.AFTER_LEVEL) return
  rarGarde('sol', () => rarEclats(event))
})

NetworkEvents.dataReceived('creux_raretes', event => {
  let t = String(event.data.getString('vue'))
  rarVue = t ? JSON.parse(t) : null
  if (rarVue) rarVue.couleurs = rarVue.classes.map(c => parseInt(c[2].substring(1), 16))
  rarCases.t = 0; rarSol = []
})
ClientEvents.tick(() => {
  if (!Client.player) { rarVue = null; rarDemande = false; rarSol = []; rarVus = {}; return }
  if (!rarDemande) { rarDemande = true; Client.player.sendData('creux_raretes_demande', {}) }
  if (rarVue && Client.player.tickCount % 5 == 0) rarGarde('sol', rarChercher)
})
