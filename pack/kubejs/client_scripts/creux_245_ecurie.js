// Les chevaux dans le menu (D-180) : relais entre le serveur (server_scripts/creux_245_ecurie.js) et la page Compagnons (creux_ecrans).
// Sans réponse du serveur, ou écurie fermée : rien ne change, les écrans du mod s'ouvrent.
const $EcVue = Platform.isLoaded('creux_ecrans') && Platform.isLoaded('icys_better_horses') ? Java.loadClass('fr.creux.ecrans.Ecurie') : null
let ecOuverte = false

// Dans ce bloc, « let f = function » et jamais « function f » : KubeJS y perd les fonctions déclarées (vu au vrai client).
if ($EcVue) {
  let $EcFiche = Java.loadClass('icy.betterhorses.net.network.HorseRosterEntry'), $EcApercu = Java.loadClass('icy.betterhorses.net.client.HorsePreviewCache')
  let $EcUUID = Java.loadClass('java.util.UUID'), $EcPos = Java.loadClass('net.minecraft.core.BlockPos')
  $EcVue.brancher(
    () => { if (Client.player) Client.player.sendData('creux_ecurie_demande', {}) },
    (id, geste, valeur) => { if (Client.player) Client.player.sendData('creux_ecurie_geste', { id: String(id), geste: String(geste), valeur: String(valeur) }) },
    // Le mod sait déjà fabriquer un cheval d'exposition de la bonne race et de la bonne robe.
    (id, type, race, genre, robe, marque, pelage, petit) => $EcApercu.getOrBuild(new $EcFiche($EcUUID.fromString(id), '', 'icys_better_horses:' + race, genre, false, 0, false, false, false,
      'minecraft:overworld', $EcPos.ZERO, type, robe, marque, petit, pelage, false)),
    e => e.bhCoatSet ? String(e.bhCoatSet().displayName(e.bhCoat()).getString()) : '')
  NetworkEvents.dataReceived('creux_ecurie', event => {
    psGarde('ecurie', () => { let t = String(event.data.getString('json')); $EcVue.recevoir(t); ecOuverte = JSON.parse(t).ouverte === true; if (ecOuverte) ecAffichage() })
  })
  // L'écurie et la fiche du mod, d'où qu'on les ouvre (touche, sifflet en selle) : notre page à la place, tant que l'écurie est ouverte dans le menu.
  // Par instanceof : getClass() est caché aux scripts.
  let $EcListe = Java.loadClass('icy.betterhorses.net.client.HorseRosterScreen'), $EcInfos = Java.loadClass('icy.betterhorses.net.client.HorseInfoScreen'), $EcRoue = Java.loadClass('icy.betterhorses.net.client.RadialMenuScreen')
  let $EcSac = Java.loadClass('net.minecraft.client.gui.screens.inventory.HorseInventoryScreen'), $EcChariot = Java.loadClass('icy.betterhorses.net.client.CartScreen')
  let EC_ORDRES_MOD = ['COMMAND_FOLLOW', 'COMMAND_STAY', 'COMMAND_WANDER', 'COMMAND_RETURN_HOME', 'COMMAND_SET_HOME']
  let $EcBarre = Java.loadClass('fr.creux.ecrans.Ordres'), $EcOrdre = Java.loadClass('icy.betterhorses.net.network.RadialCommandPayload'), $EcContenu = Java.loadClass('icy.betterhorses.net.registry.BhContent')
  let ecMontrer = false
  // Les deux écrans à cases du mod, dans notre style. Le menu et ses cases restent les siens ; on range et on lit, vingt fois par seconde.
  let $EcAffaires = Java.loadClass('fr.creux.ecrans.Affaires'), $EcCharrette = Java.loadClass('fr.creux.ecrans.Charrette')
  let $EcDonnees = Java.loadClass('icy.betterhorses.net.IHorseData'), $EcSaut = Java.loadClass('icy.betterhorses.net.BhJumpHeight'), $EcReglages = Java.loadClass('icy.betterhorses.net.BhConfig')
  let $EcAttributs = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes'), $EcVersCharrette = Java.loadClass('icy.betterhorses.net.network.CartMenuPayload')
  let $EcModele = Java.loadClass('icy.betterhorses.net.entity.CartType'), $EcChar = Java.loadClass('icy.betterhorses.net.entity.HorseCartEntity'), $EcCheval = Java.loadClass('net.minecraft.world.entity.animal.horse.Horse')
  let ecDire = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '')
  let $EcPoches = Java.loadClass('net.minecraft.world.entity.player.Inventory')
  /** Horseman ajoute une case pour la longe avant celles du joueur, et le mod des chevaux décale alors les mauvaises. On remet chacune à sa place. Rend le numéro de la longe, ou -1. */
  let ecRanger = function (menu, rangs) {
    menu.bh_refreshLayout()
    let bas = rangs > 0 ? rangs * 18 + 7 : 0, longe = -1, fin = Number(menu.bh_getGearStartIndex()), banniere = Number(menu.bh_getBannerSlotIndex()) >= 0
    for (let i = 2; i < fin; i++) {
      let q = menu.getSlot(i), n = Number(q.getContainerSlot())
      if (q.container instanceof $EcPoches) q.bh_setY(bas + (n < 9 ? 142 : 66 + Math.floor(n / 9) * 18))
      else if (i == 2 && Number(q.x) != 80) { longe = i; q.bh_setX(banniere ? 152 : 8); q.bh_setY(54) }
    }
    return longe
  }
  let ecAffaires = function (menu) {
    let c = menu.bh_mount(), rangs = menu.bh_hasChestStorageLayout() ? Number(menu.bh_getChestRows()) : 0
    return JSON.stringify({
      rangs: rangs, longe: ecRanger(menu, rangs), pieces: Number(menu.bh_getGearStartIndex()),
      banniere: Number(menu.bh_getBannerSlotIndex()), banniereFermee: !!menu.bh_isBannerSlotLocked(),
      selleFermee: !!menu.bh_isSaddleSlotLocked(), charretteFermee: !!menu.bh_isCartSlotLocked(),
      harnais: !!$EcReglages.stabilizerEnabled() && c instanceof $EcCheval, attele: !!$EcDonnees.of(c).bh_hasCartGear(),
      vitesse: ecDire(c.getAttributeValue($EcAttributs.MOVEMENT_SPEED) * 43.2), saut: ecDire($EcSaut.blocks(c.getAttributeValue($EcAttributs.JUMP_STRENGTH)))
    })
  }
  let ecCharrette = function (menu) {
    if (menu.needsLayout()) menu.layout()
    let c = menu.cart(), t = menu.type(), noms = []
    if (!c) throw 'charrette introuvable'
    for (let n = 0; n < 2; n++) {
      let m = $EcModele.byOrdinal(n), non = c.switchRefusal(m, menu.chest())
      noms.push({ nom: String(m.displayName().getString()), grande: !!m.isLarge(), places: Number(m.seats()), cases: Number(m.chestSlots()), centre: Number(m.bedCenterBehind()),
        refus: non ? String(non.label().getString()) : '', trait: !!non && String(non.name()) == 'DRAFT_ONLY' })
    }
    let pieces = [], i = 0, tire = c.boundHorse()
    t.parts().forEach(q => { pieces.push({ nom: String(q.label().getString()), la: !c.partHidden(i++) }) })
    return JSON.stringify({
      onglet: Number(menu.tab()), modele: Number(t.ordinal()), largeur: Number($EcMenuChar.width(t)), nom: String((c.hasCustomName() ? c.getCustomName() : t.displayName()).getString()),
      modeles: noms, pieces: pieces, coffre: !!c.hasChest(), vide: !!menu.chestEmpty(), prises: Number(c.pickup()), permis: !!$EcReglages.cartPickupEnabled(),
      bord: Number(c.cargoCount()), posee: !!c.isPlaced(), monte: !!tire && !!Client.player.getVehicle() && Client.player.getVehicle().getId() == tire.getId()
    })
  }
  let $EcMenuChar = Java.loadClass('icy.betterhorses.net.inventory.CartMenu')
  let ecExpo = null, ecExpoDe = '', ecExpoMonde = null // comparé tel quel : hashCode() est caché aux scripts, comme getClass()
  let ecExposer = function (menu, n) {
    let c = menu.cart(), t = $EcModele.byOrdinal(n), mien = c && t == menu.type(), cache = 0
    let cle = n + ' ' + (c && c.isPlaced())
    if (cle != ecExpoDe || ecExpoMonde != Client.level) { ecExpoMonde = Client.level; ecExpo = $EcChar.preview(Client.level, t, !!c && c.isPlaced()); ecExpoDe = cle }
    if (mien) for (let i = 0; i < t.parts().size(); i++) if (c.partHidden(i)) cache += 1 << i
    ecExpo.dressPreview(!!mien && c.hasChest(), !!mien && c.hasPlough(), cache)
    return ecExpo
  }
  let ecCases = function (e) {
    if (e instanceof $EcSac) return $EcAffaires.remplacer(e, m => ecAffaires(m), id => Client.player.connection.send(new $EcVersCharrette(id)))
    if (e instanceof $EcChariot) return $EcCharrette.remplacer(e, m => ecCharrette(m), (m, n) => ecExposer(m, n), (m, n) => m.setTab(n))
    return null
  }
  NativeEvents.onEvent('highest', Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Opening'), e => {
    if (!ecOuverte || !Client.player || !e.getNewScreen()) return
    if (e.getNewScreen() instanceof $EcRoue) {
      // La roue des ordres. Le serveur du mod vérifie comme avant : à moins de 12 blocs, à soi ou à un ami qui nous fait confiance.
      psGarde('ordres ecurie', () => {
        let ordres = $EcBarre.remplacer(e.getNewScreen(), (cheval, n) => Client.player.connection.send(new $EcOrdre(cheval, String($EcContenu[EC_ORDRES_MOD[n]].getKey().location()), '')))
        if (ordres) e.setNewScreen(ordres)
      })
      return
    }
    psGarde('cases ecurie', () => { let notre = ecCases(e.getNewScreen()); if (notre) e.setNewScreen(notre) })
    psGarde('ecran ecurie', () => { if (e.getNewScreen() instanceof $EcListe || e.getNewScreen() instanceof $EcInfos) { e.setCanceled(true); ecMontrer = true } })
  })
  // Les réglages d'écran du mod, dans la page Affichage. Le mod les garde lui-même. Posés à la première ouverture de l'écurie.
  let $EcAppli = Java.loadClass('fr.creux.ecrans.Appli'), $EcCote = Java.loadClass('icy.betterhorses.net.BhConfig$Side'), $EcCoin = Java.loadClass('icy.betterhorses.net.BhConfig$Spot')
  // 4 : celui du mod. À l'échelle d'interface 2, notre barre d'objets est plus large : il faut au moins 50 (calcul de feat/hud-rpg). 100 : le plus que le mod accepte.
  let EC_ECARTS = [0, 4, 24, 56, 100]
  let ecRegler = function (quoi, cote, ecart, bandeaux) {
    let c = $EcReglages.chargeMeter(), h = $EcReglages.harnessGauge(), neuf = v => new $EcCoin(cote == null ? v.side() : cote, ecart == null ? v.gap() : ecart)
    $EcReglages.applyHud(quoi == 'charge' ? neuf(c) : c, quoi == 'harnais' ? neuf(h) : h, $EcReglages.radialStyle(), bandeaux == null ? $EcReglages.abilityBanners() : bandeaux)
  }
  let ecRegles = false
  let ecAffichage = function () {
    if (ecRegles) return
    ecRegles = true
    let jauge = (id, nom, lire) => {
      $EcAppli.choix('cheval_' + id, nom, ['À gauche', 'À droite'], () => lire().side() == $EcCote.LEFT ? 0 : 1, n => psGarde('reglage cheval', () => ecRegler(id, n == 0 ? $EcCote.LEFT : $EcCote.RIGHT, null, null)))
      $EcAppli.choix('cheval_' + id + '_ecart', nom + ', écart', ['Collée', 'Près', 'Loin', 'Plus loin', 'Au plus loin'], () => EC_ECARTS.indexOf(Number(lire().gap())), n => psGarde('reglage cheval', () => ecRegler(id, null, EC_ECARTS[n], null)))
    }
    jauge('charge', 'Cheval : jauge de charge', () => $EcReglages.chargeMeter())
    jauge('harnais', 'Cheval : jauge du harnais', () => $EcReglages.harnessGauge())
    $EcAppli.interrupteur('cheval_dons', 'Cheval : annoncer ses dons', () => !!$EcReglages.abilityBanners(), oui => psGarde('reglage cheval', () => ecRegler('', null, null, !!oui)))
  }
  let ecArrivee = 0
  ClientEvents.tick(() => {
    if (!Client.player) { ecArrivee = 0; ecOuverte = ecMontrer = false; return }
    if (ecMontrer) { ecMontrer = false; psGarde('page ecurie', () => { psBrancher(); $EcVue.montrer() }) }
    if (++ecArrivee == 5 || ecArrivee == 60) psGarde('ecurie arrivee', () => Client.player.sendData('creux_ecurie_demande', {}))
  })
}
