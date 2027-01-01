// D-319. Le serveur décide de l’ouverture, du soin et du rangement.
// L'objet est hors de l'onglet créatif (260) : JEI ne le connaît que si on l'ajoute, une fois sa recette là.
const KL_SCEPTRE = 'creux:sceptre_orage'
function klSceptreVisible() { return !!Client.level && Client.level.getRecipeManager().byKey(Java.loadClass('net.minecraft.resources.ResourceLocation').parse(KL_SCEPTRE)).isPresent() }
RecipeViewerEvents.removeEntries('item', event => { if (!klSceptreVisible()) event.remove(KL_SCEPTRE) })
RecipeViewerEvents.addEntries('item', event => { if (klSceptreVisible()) event.add([KL_SCEPTRE]) })
function klBatonSoin(pile) {
  let q = KL.magicien
  return klEtat.ouvert && klEtat.classe == 'magicien' && q &&
    (q.batonSoin ? q.batonSoin.objets.includes(String(pile.id)) : q.sceptre && q.sceptre.soinAccroupi && String(pile.id) == 'creux:baton_lumiere')
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  let p = Client.player, pile = event.getItemStack(), q = KL.magicien
  if (!p || pile == p.offHandItem || !klEtat.ouvert) return
  if (klEtat.classe == 'archer' && KL.archer && KL.archer.styles && String(pile.id) == 'minecraft:crossbow') {
    let a = KL.archer.styles.find(style => style.cle == 'arbalete')
    if (a) {
      event.getToolTip().add(Text.of(a.resume + '.').color(0xFFD39B))
      a.lignes.slice(1).concat(KL.archer.bornesArbalete || []).forEach(l => event.getToolTip().add(Text.of(l).color(0xFFD39B)))
    }
  }
  if (!q || klEtat.classe != 'magicien') return
  let s = q.sceptre, bulle = event.getToolTip()
  if (s && String(pile.id) == KL_SCEPTRE) {
    if (s.boule) {
      bulle.add(Text.of(klTouches('{key.attack} : boule de feu. ' + s.foudre + '.')).color(0xFFD39B))
      bulle.add(Text.of(s.cout + '.').color(0xFFD39B))
      bulle.add(Text.of(klTouches('{key.use} : trait gratuit. ' + s.gratuit + '. Repos de ' + s.reposTrait + '.')).color(0xD5A5FF))
    } else bulle.add(Text.of(klTouches('Orage : {key.sneak} + {key.attack} ou {key.use}.')).color(0xD5A5FF))
    return
  }
  if (!klBatonSoin(pile)) return
  let b = q.batonSoin || { accroupi: s && s.soinAccroupi }
  let touches = b.accroupi && !p.offHandItem.isEmpty() ? '{key.sneak} + {key.use}' : '{key.use}'
  let action = b.bouclier ? 'Soignez ou protégez : ' : 'Soigner · '
  bulle.add(Text.of(klTouches(action + touches + (b.bouclier ? '.' : ''))).color(0x82D9BA))
  if (b.bouclier) bulle.add(Text.of(b.bouclier).color(0x82D9BA))
})
const KL_ENCLUMES = ['minecraft:anvil', 'minecraft:chipped_anvil', 'minecraft:damaged_anvil']
function klEnclumeVisee() {
  let hit = Client.hitResult
  return !!hit && String(hit.getType()) == 'BLOCK' && klBlocEnclume(Client.level, hit.getBlockPos())
}
function klBlocEnclume(level, pos) {
  return !!level && KL_ENCLUMES.includes(String(level.getBlockState(pos).block.id))
}
const $KlMain = Java.loadClass('net.minecraft.world.InteractionHand')
const $KlResultat = Java.loadClass('net.minecraft.world.InteractionResult')
// useItemOn envoie le paquet de bloc même quand la prédiction renvoie CONSUME.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock'), event => {
  let p = Client.player
  if (!p || p.isSpectator() || event.getEntity() != p || event.isCanceled() || event.getUseBlock().isFalse() ||
      String(event.getHand()) != 'MAIN_HAND' || !p.isShiftKeyDown() || !klBlocEnclume(Client.level, event.getPos())) return
  event.setCancellationResult($KlResultat.CONSUME)
  event.setCanceled(true)
})

// Le jeu traite les clics avant de transmettre l'accroupissement au serveur.
// Attendre la fin du même tour pour le geste à deux touches, même face à un bloc.
let klSoinDemande = null, klSceptreDemande = null, klEnclumeDemande = null
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.InputEvent$InteractionKeyMappingTriggered'), event => {
  if (event.isCanceled()) return
  let p = Client.player
  if (!p) return
  let use = event.isUseItem(), touche = Client.options.keyShift.isDown(), autre = String(event.getHand()) == 'OFF_HAND'
  if (use && klEnclumeVisee()) {
    if (touche != p.isShiftKeyDown()) {
      if (!autre) klEnclumeDemande = { joueur: p, hit: Client.hitResult }
      event.setSwingHand(false)
      event.setCanceled(true)
    }
    return
  }
  // Laisser le jeu essayer le bloc ou l’entité avant le geste d’item.
  if (use && Client.hitResult && String(Client.hitResult.getType()) != 'MISS') return
  if (!klEtat.ouvert || !KL.magicien) return
  let main = p.mainHandItem, s = KL.magicien.sceptre
  if (s && main.hasTag('creux:sceptres') && (klEtat.classe == 'magicien' || klRegles && klRegles.depannage) &&
      (event.isAttack() || use && !s.boule && (autre || touche || p.isShiftKeyDown()))) {
    if (!autre) klSceptreDemande = { joueur: p, attaque: event.isAttack() }
    event.setSwingHand(false)
    event.setCanceled(true)
    return
  }
  if (!use || !klBatonSoin(main)) return
  let b = KL.magicien.batonSoin || { accroupi: s && s.soinAccroupi }
  if (!b.accroupi) return
  // Touche à peine relâchée, le serveur nous croit encore accroupis ce tour-ci. Il soignerait
  // et refuserait le bouclier, levé à l'écran seulement. Retenir le clic jusqu'au tour suivant.
  if (klBatonSoin(main) && !p.offHandItem.isEmpty() && (touche || p.isShiftKeyDown())) {
    if (!autre && touche) klSoinDemande = { joueur: p, id: String(main.id) }
  } else return
  event.setSwingHand(false)
  event.setCanceled(true)
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ClientTickEvent$Post'), () => {
  let demande = klSoinDemande, p = Client.player
  let sceptre = klSceptreDemande, enclume = klEnclumeDemande
  klEnclumeDemande = null
  if (enclume && enclume.joueur == p && !Client.screen && Client.gameMode && p.isAlive() && !p.isSpectator())
    Client.gameMode.useItemOn(p, $KlMain.MAIN_HAND, enclume.hit)
  klSceptreDemande = klSoinDemande = null
  if (sceptre && sceptre.joueur == p && !Client.screen && p.isAlive() && !p.isSpectator() && String(p.mainHandItem.id) == KL_SCEPTRE)
    p.sendData('creux_sceptre_clic', { attaque: sceptre.attaque })
  if (!p || !klEtat.ouvert || !demande && !p.isUsingItem() || Client.screen || !Client.gameMode || !p.isShiftKeyDown() ||
      Client.hitResult && String(Client.hitResult.getType()) != 'MISS' || !KL.magicien || !(KL.magicien.batonSoin ? KL.magicien.batonSoin.accroupi : KL.magicien.sceptre && KL.magicien.sceptre.soinAccroupi) || !klBatonSoin(p.mainHandItem) || p.offHandItem.isEmpty() || !p.isAlive() || p.isSpectator()) return
  if (demande && (demande.joueur != p || demande.id != String(p.mainHandItem.id))) return
  if (p.isUsingItem()) {
    // Bouclier déjà levé : Minecraft absorbe les clics. Libérer la parade avant le soin.
    // Ne jamais interrompre un repas, un arc bandé ou une autre utilisation.
    if (!Client.options.keyUse.isDown() || String(p.getUsedItemHand()) != 'OFF_HAND' ||
        String(p.getUseItem().getUseAnimation()) != 'BLOCK') return
    Client.gameMode.releaseUsingItem(p)
  } else if (!demande) return
  Client.gameMode.useItem(p, $KlMain.MAIN_HAND)
})

// Deux cartes de présentation. L’arme tenue indique le style.
function klDeuxStyles(p, A, styles, x, y, l, tenue) {
  let w = (l - 8) / 2
  function carte(P, style, i, hauteur) {
    let b = x + i * (w + 8), actif = tenue(style, i)
    if (hauteur) {
      P.pave(b,y,w,hauteur,4,actif ? 0xffe6ce9a | 0 : 0xffecdfc3 | 0)
      if (actif) P.contour(b,y,w,hauteur,4,1,A.BRUN_FONCE)
    }
    P.objet(A.objet(style.image), b + 5, y + 4, 25)
    let yy = klTexte(P,3,11.6,style.titre,b+34,y+14,w-40,A.ENCRE)
    yy = klTexte(P,1,9,style.tenue,b+34,yy,w-40,A.BRUN_FONCE)
    yy = Math.max(y+40,yy+3)
    let lignes = [style.resume].concat(style.lignes)
    lignes.forEach((s,j) => {
      yy = klTexte(P,j == 3 ? 1 : 0,9,klMajuscule(klTouches(s)),b+7,yy,w-14,j == 3 ? A.BRUN_FONCE : A.ENCRE)
    })
    return yy-y-4
  }
  let mesure = klMesure(p)
  let hauteur = styles.reduce((m,s,i) => Math.max(m,carte(mesure,s,i,0)),0)
  styles.forEach((s,i) => carte(p,s,i,hauteur))
  return y + hauteur + 7
}
function klTroisPassifs(p, A, F, q, x, l, y, note) {
  y = klTexte(p,3,10.8,'Passifs',x,y+10,l,A.ENCRE) - 4
  q.passifs.forEach((v,i) => {
    let acquis = klEtat.niveau >= F.niveaux[i]
    y = klBande(p,A,v[0],'Niveau '+F.niveaux[i]+note(i),v[1],x,y,l,
      acquis ? A.ENCRE : A.ENCRE_DOUCE,v[2],acquis)
  })
  return y
}
function klStylesMage(p, A, F, q, x, y, l, mien) {
  let s = q.sceptre, tenu = mien && Client.player ? String(Client.player.mainHandItem.id) : ''
  y = klDeuxStyles(p,A,q.styles,x,y,l,(style,i) => i ? tenu == style.image : s.batons.indexOf(tenu) >= 0)
  if (s.recette) y = klTexte(p,0,9,s.recette,x,y+9,l,A.ENCRE)
  let soin = klTouches(s.soinAccroupi ? 'Si votre seconde main est occupée, accroupissez-vous pour lancer le soin ou le bouclier.' : '') + ' Changement en ' + s.attente + '.'
  y = klTexte(p,0,9,soin,x,y+9,l,A.ENCRE)
  y = klTroisPassifs(p,A,F,q,x,l,y,i => i == 2 ? ' · les deux' : ' · bâton')
  return klTexte(p,0,9,(q.etat ? q.etat.nom + ' · ' + klTouches('{key.kubejs.etat}') + '. ' : '') +
    'Détails des sorts et du soin dans le wiki.',x,y+9,l,A.ENCRE_DOUCE) - 8
}
function klStylesArcher(p, A, F, q, x, y, l, mien) {
  let arme = mien && Client.player ? Client.player.mainHandItem : null
  y = klDeuxStyles(p,A,q.styles,x,y,l,style => !!arme && (style.cle == 'arc' ? String(arme.id) == style.image : arme.hasTag('creux:pratique_arbalete')))
  y = klTexte(p,0,9,klTouches('Geste · ' + q.geste.nom + '. ' + q.geste.rappel) + '. ' + q.geste.repos + '.',x,y+9,l,A.ENCRE)
  if (q.note) y = klTexte(p,0,9,klTouches(q.note),x,y+9,l,A.ENCRE)
  y = klTroisPassifs(p,A,F,q,x,l,y,() => '')
  return klTexte(p,0,9,(q.etat ? q.etat.nom + ' · ' + klTouches('{key.kubejs.etat}') + '. ' : '') +
    'Tous les détails dans le wiki.',x,y+9,l,A.ENCRE_DOUCE) - 8
}
