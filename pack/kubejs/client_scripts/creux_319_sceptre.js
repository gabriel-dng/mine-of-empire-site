// D-319. Le serveur décide de l’ouverture, du soin et du rangement.
// L'objet est hors de l'onglet créatif (260) : JEI ne le connaît que si on l'ajoute, une fois sa recette là.
const KL_SCEPTRE = 'creux:sceptre_orage'
function klSceptreVisible() { return !!Client.level && Client.level.getRecipeManager().byKey(Java.loadClass('net.minecraft.resources.ResourceLocation').parse(KL_SCEPTRE)).isPresent() }
RecipeViewerEvents.removeEntries('item', event => { if (!klSceptreVisible()) event.remove(KL_SCEPTRE) })
RecipeViewerEvents.addEntries('item', event => { if (klSceptreVisible()) event.add([KL_SCEPTRE]) })
function klBatonSoin(pile) {
  let s = KL.magicien && KL.magicien.sceptre
  return klEtat.ouvert && klEtat.classe == 'magicien' && s && s.soinAccroupi && s.batons.indexOf(String(pile.id)) >= 0
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  let p = Client.player
  if (!p || !klBatonSoin(event.getItemStack()) || event.getItemStack() == p.offHandItem) return
  let touches = p.offHandItem.isEmpty() ? '{key.use}' : '{key.sneak} + {key.use}'
  event.getToolTip().add(Text.of('Soigner · ' + klTouches(touches)).color(0x82D9BA))
})

// Le jeu traite les clics avant de transmettre l'accroupissement au serveur.
// Attendre la fin du même tour pour le geste à deux touches, même face à un bloc.
let klSoinDemande = null
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$InteractionKeyMappingTriggered'), event => {
  if (!event.isUseItem() || event.isCanceled()) return
  let p = Client.player
  if (!p || !klEtat.ouvert || !KL.magicien || !KL.magicien.sceptre) return
  let main = p.mainHandItem, autre = String(event.getHand()) == 'OFF_HAND'
  let touche = Client.options.keyShift.isDown()
  // Touche à peine relâchée, le serveur nous croit encore accroupis ce tour-ci. Il soignerait
  // et refuserait le bouclier, levé à l'écran seulement. Retenir le clic jusqu'au tour suivant.
  if (klBatonSoin(main) && !p.offHandItem.isEmpty() && (touche || p.isShiftKeyDown())) {
    if (!autre && touche) klSoinDemande = { joueur: p, id: String(main.id) }
  } else if (!autre || !main.hasTag('creux:sceptres') || !(klEtat.classe == 'magicien' || klRegles && klRegles.depannage)) return
  event.setSwingHand(false)
  event.setCanceled(true)
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ClientTickEvent$Post'), () => {
  let demande = klSoinDemande, p = Client.player
  klSoinDemande = null
  if (!p || !klEtat.ouvert || !demande && !p.isUsingItem() || Client.screen || !Client.gameMode || !p.isShiftKeyDown() ||
      !klBatonSoin(p.mainHandItem) || p.offHandItem.isEmpty() || !p.isAlive() || p.isSpectator()) return
  if (demande && (demande.joueur != p || demande.id != String(p.mainHandItem.id))) return
  if (p.isUsingItem()) {
    // Bouclier déjà levé : Minecraft absorbe les clics. Libérer la parade avant le soin.
    // Ne jamais interrompre un repas, un arc bandé ou une autre utilisation.
    if (!Client.options.keyUse.isDown() || String(p.getUsedItemHand()) != 'OFF_HAND' ||
        String(p.getUseItem().getUseAnimation()) != 'BLOCK') return
    Client.gameMode.releaseUsingItem(p)
  } else if (!demande) return
  Client.gameMode.useItem(p, Java.loadClass('net.minecraft.world.InteractionHand').MAIN_HAND)
})

// Deux cartes de même taille. L’arme tenue indique le style, aucun choix à acheter.
function klDeuxStyles(p, A, styles, x, y, l, h, tenue) {
  let w = (l - 8) / 2
  styles.forEach((style, i) => {
    let v = [style.titre, style.tenue, style.resume].concat(style.lignes)
    let b = x + i * (w + 8), actif = tenue(style, i)
    p.pave(b, y, w, h, 4, actif ? 0xffe6ce9a | 0 : 0xffecdfc3 | 0)
    if (actif) p.contour(b, y, w, h, 4, 1, A.BRUN_FONCE)
    p.objet(A.objet(style.image), b + 5, y + 4, 25)
    p.ecrire(3, 11.6, v[0], b + 34, y + 14, A.ENCRE)
    p.ecrire(1, 8.6, v[1], b + 34, y + 25, A.BRUN_FONCE)
    for (let j = 2; j < v.length; j++) {
      let texte = klMajuscule(klTouches(v[j])), f = j == 5 ? 1 : 0
      p.ecrire(f, Math.min(8.9, 8.9 * (w - 14) / p.largeur(f, 8.9, texte)), texte, b + 7, y + 40 + (j - 2) * 11.5, j == 5 ? A.BRUN_FONCE : A.ENCRE)
    }
  })
}
function klTroisPassifs(p, A, F, q, x, l, z, note) {
  q.passifs.forEach((v, i) => {
    let b = x + i * l / 3, acquis = klEtat.niveau >= F.niveaux[i]
    let r = klVignette(p, v[2], b, z - 42, 22, acquis)
    p.ecrire(1, 8.7, v[0], b + r, z - 33, acquis ? A.ENCRE : A.ENCRE_DOUCE)
    p.ecrire(0, 8.2, 'Niv. ' + F.niveaux[i] + note(i), b + r, z - 22, A.BRUN_FONCE)
  })
}
function klStylesMage(p, A, F, q, x, y, l, z, mien) {
  let s = q.sceptre, tenu = mien && Client.player ? String(Client.player.mainHandItem.id) : ''
  klDeuxStyles(p, A, q.styles, x, y, l, z - y - 64, (style, i) => i ? tenu == style.image : s.batons.indexOf(tenu) >= 0)
  let soin = klMajuscule(klTouches(s.soinAccroupi ? '{key.use} pour soigner si la seconde main est libre.' : '{key.use} pour soigner.')) + ' Changement en ' + s.attente + '.'
  p.ecrire(0, 8.6, soin, x, z - 51, A.ENCRE)
  klTroisPassifs(p, A, F, q, x, l, z, i => i == 2 ? ' · les deux' : ' · bâton')
  p.ecrire(0, 8.4, (q.etat ? q.etat.nom + ' · ' + klTouches('{key.kubejs.etat}') + '. ' : '') + 'Détails des sorts et du soin dans le wiki.', x, z - 12, A.ENCRE_DOUCE)
}
function klStylesArcher(p, A, F, q, x, y, l, z, mien) {
  let arme = mien && Client.player ? Client.player.mainHandItem : null
  klDeuxStyles(p, A, q.styles, x, y, l, z - y - 64, style => !!arme && (style.cle == 'arc' ? String(arme.id) == style.image : arme.hasTag('creux:pratique_arbalete')))
  p.ecrire(0, 8.6, klTouches('Geste · ' + q.geste.nom + '. ' + q.geste.rappel) + '. ' + q.geste.repos + '.', x, z - 51, A.ENCRE)
  klTroisPassifs(p, A, F, q, x, l, z, () => '')
  p.ecrire(0, 8.4, (q.etat ? q.etat.nom + ' · ' + klTouches('{key.kubejs.etat}') + '. ' : '') + 'Tous les détails dans le wiki.', x, z - 12, A.ENCRE_DOUCE)
}
