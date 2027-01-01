// priority: -268
// D-289. Atelier sur le modèle de la forge. Le serveur seul connaît les façons à découvrir.
const $TaEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen')
const $TaBouton = Java.loadClass('net.minecraft.client.gui.components.Button')
const $TaComposants = Java.loadClass('net.minecraft.core.component.DataComponents')
const $TaHabitant = Platform.isLoaded('minecolonies') ? Java.loadClass('com.minecolonies.api.entity.citizen.AbstractEntityCitizen') : null
const TA = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
const $TaPeintre = TA ? Java.loadClass('fr.creux.ecrans.Peintre') : null
function taLarge(d) { return d.liste.length > 4 || d.solveig }
let taMetier = '', taColonie = 0, taApprises = [], taVue = null, taDossier = null, taBoutons = [], taPeintre = null

function taFermer() {
  if (taVue && Client.screen == taVue) Client.setScreen(null)
  taVue = null; taDossier = null; taBoutons = []
}
ClientEvents.loggedOut(() => { taMetier = ''; taApprises = []; taFermer() })
NetworkEvents.dataReceived('creux_tailleur', event => {
  if (event.data.contains('metier')) {
    taMetier = TA ? String(event.data.getString('metier')) : ''
    taColonie = event.data.getInt('colonie')
  }
  taApprises = TA && event.data.contains('liste') ? JSON.parse(String(event.data.getString('liste'))) : []
  if ((!taMetier && !(taDossier && taDossier.solveig)) || event.data.getBoolean('recharger')) taFermer()
})
function taAccepte(q) {
  return q && !q.isEmpty() && q.getCount() == 1 && /^minecraft:(iron|diamond)_(helmet|chestplate|leggings|boots)$/.test(String(q.id))
}
function taMarque(q) {
  if (!taAccepte(q)) return ''
  let d = q.get($TaComposants.CUSTOM_DATA)
  if (!d) return ''
  if (!d.contains('creux_facon')) return d.contains('creux_tailleur_nom') || d.contains('creux_facon_allure') ? null : ''
  return String(d.copyTag().getString('creux_facon')) || null
}
// Laisser partir le clic serveur, retenir seulement la fenêtre locale de l'habitant.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract'), event => {
  if (!taMetier || !$TaHabitant || !event.getLevel().isClientSide() || String(event.getHand()) != 'MAIN_HAND') return
  let e = event.getTarget(), p = event.getEntity()
  if (!(e instanceof $TaHabitant) || p.isShiftKeyDown() || p.isSpectator() || !taAccepte(p.getMainHandItem())) return
  let v = e.getCitizenDataView(), k = taMarque(p.getMainHandItem())
  if (k === null || !v || v.getColonyId() != taColonie || String(v.getJob()) != 'com.minecolonies.job.' + taMetier || (k && !taApprises.some(f => f && f.cle == k))) return
  event.setCancellationResult('success')
  event.setCanceled(true)
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  if (!taApprises.length || !Client.player) return
  let q = event.getItemStack(), k = taMarque(q)
  if (!k) return
  let f = taApprises.find(a => a && a.cle == k)
  if (!f) return
  let complet = ['head', 'chest', 'legs', 'feet'].every(slot => taMarque(Client.player.getItemBySlot(slot)) == k)
  let allure = q.get($TaComposants.CUSTOM_DATA).contains('creux_facon_allure')
  event.getToolTip().add(Text.of((allure ? 'Effet · ' + f.nom + ' · ' : '') + f.effet + (complet ? '' : ' · 4 pièces')).gold())
})

function taSon(nom) { if (typeof CREUX_UI != 'undefined') CREUX_UI.son(nom) }
function taCadre() {
  let large = taLarge(taDossier), l = large ? 466 : 394, h = large ? 184 : 176
  let f = Client.getWindow(), u = Math.max(1, Math.min(f.getWidth() / 640, f.getHeight() / 360))
  return { x: (f.getWidth() / u - l) / 2, y: (f.getHeight() / u - h) / 2, k: u / f.getGuiScale(), l: l, h: h }
}
NetworkEvents.dataReceived('creux_tailleur_ouvrir', event => {
  if (!TA || !Client.player || (!taMetier && !event.data.getBoolean('solveig'))) return
  let n = event.data, liste = JSON.parse(String(n.getString('liste'))), actuelle = String(n.getString('actuelle'))
  let cout = JSON.parse(String(n.getString('cout')))
  let solveig = n.getBoolean('solveig'), allure = String(n.getString('allure')) || actuelle
  cout.forEach(l => { l.objet = TA.objet(l.id); l.nom = String(l.objet.getHoverName().getString()) })
  taDossier = { jeton: String(n.getString('jeton')), liste: liste, actuelle: actuelle, allure: allure, solveig: solveig, cout: cout, manque: cout.some(l => l.sac < l.n),
    choix: liste.find(f => f && (!actuelle || f.cle == (solveig ? allure : actuelle))), attente: false, refus: '', piece: Client.player.getMainHandItem().copy() }
  if (!taPeintre) taPeintre = new $TaPeintre()
  taPeintre.placer('ouvert', 0)
  taVue = new $TaEcran(taFermer, Text.of(''), Text.of(''), Text.of(''), true)
  Client.setScreen(taVue)
  taSon('ouvrir')
})
NetworkEvents.dataReceived('creux_tailleur_fini', event => {
  if (!taDossier || taDossier.jeton != String(event.data.getString('jeton'))) return
  taDossier.refus = String(event.data.getString('refus'))
  if (taDossier.refus) { taSon('refus'); taActualiser() }
  else { taSon('valider'); taFermer() }
})
function taAction(d) {
  if (d.refus || !d.choix || d.attente) return ''
  if (d.solveig) return !d.manque && d.choix.cle != d.allure ? 'Changer l’allure' : ''
  if (d.choix.cle == d.actuelle) return 'Retirer'
  return d.manque ? '' : d.actuelle ? 'Changer' : 'Façonner'
}
function taEnvoyer() {
  let d = taDossier, action = d && taAction(d)
  if (!action || Client.screen != taVue) return
  d.attente = true
  taActualiser()
  Client.player.sendData('creux_tailleur_faire', { jeton: d.jeton, choix: action == 'Retirer' ? 'retirer' : d.choix.cle })
}
// Le même découpage pour les boutons natifs et leur dessin, y compris avec une ancienne liste.
function taPas(d) { return (taCadre().l - 18) / d.liste.length }
function taActualiser() {
  let d = taDossier
  taBoutons.forEach((b, i) => {
    if (i < d.liste.length) b.active = !!d.liste[i] && !d.attente && !d.refus
    if (i == d.liste.length) { b.active = !!taAction(d); b.setMessage(Text.of(taAction(d))) }
  })
}
// Boutons du jeu pour le clavier (Tab, Entrée, Espace), dessinés par le Peintre.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), event => {
  if (!taVue || event.getScreen() != taVue) return
  let l = event.getListenersList(), anciens = [], c = taCadre(), d = taDossier
  for (let i = 0; i < l.size(); i++) anciens.push(l.get(i))
  anciens.forEach(b => event.removeListener(b))
  taBoutons = []
  let bouton = (x, y, w, h, texte, clic) => {
    let b = $TaBouton.builder(Text.of(texte), clic).bounds(Math.floor((c.x + x) * c.k), Math.floor((c.y + y) * c.k), Math.ceil(w * c.k), Math.ceil(h * c.k)).build()
    taBoutons.push(b); event.addListener(b)
  }
  d.liste.forEach((f, i) => bouton(12 + i * taPas(d), 62, taPas(d) - 6, 22, f ? f.nom : taLarge(d) ? 'Inconnue' : '?', () => {
    if (f && !d.attente && !d.refus) { d.choix = f; taActualiser(); taSon('clic') }
  }))
  bouton(12, 142, c.l - 24, 22, '', taEnvoyer)
  bouton(c.l - 24, 8, 16, 16, 'Fermer', taFermer)
  taActualiser()
})
function taDessiner(p, d) {
  let c = taCadre(), x = c.x, y = c.y, zone = c.l - 24, k = p.suivre('ouvert', 1, 0.16)
  p.aplat(0, 0, p.l, p.h, Math.round(k * 90) << 24)
  p.voile(0, 0, k)
  p.ombre(x, y + 4, c.l, c.h, 5, 10, 0x70000000)
  p.pave(x, y, c.l, c.h, 5, TA.PAPIER)
  p.pave(x + 12, y + 12, 40, 40, 4, TA.CASE)
  p.objet(d.piece, x + 16, y + 16, 32)
  p.ecrire(1, 9.7, d.solveig ? 'Solveig' : 'Tailleur', x + 62, y + 23, TA.ENCRE_DOUCE)
  p.ecrire(3, 13, p.court(3, 13, String(d.piece.getHoverName().getString()), c.l - 93), x + 62, y + 42, TA.ENCRE)
  let touche = (i, a, b, w, h, mot, or, choisi) => {
    let q = taBoutons[i], vise = q.active && (q.isFocused() || p.dans(a, b, w, h))
    p.pave(a, b, w, h, 4, or ? (vise ? TA.LAITON_VISE : TA.LAITON) : (vise || choisi ? TA.CLAIR : TA.CASE))
    if (choisi) p.contour(a, b, w, h, 4, 1, TA.BRUN)
    if (q.active && q.isFocused()) p.contour(a - 2, b - 2, w + 4, h + 4, 6, 1, TA.BRUN)
    p.centrer(1, 10, p.court(1, 10, mot, w - 4), a + w / 2, b + h / 2, q.active ? TA.ENCRE : TA.ENCRE_DOUCE)
  }
  touche(d.liste.length + 1, x + c.l - 24, y + 8, 16, 16, '×', false, false)
  d.liste.forEach((f, i) => touche(i, x + 12 + i * taPas(d), y + 62, taPas(d) - 6, 22, f ? f.nom : taLarge(d) ? 'Inconnue' : '?', false, !!f && f == d.choix))
  let retrait = !d.solveig && d.choix && d.choix.cle == d.actuelle
  let effet = d.solveig && d.liste.find(f => f && f.cle == d.actuelle)
  if (effet || d.choix) p.centrer(1, 9.7, p.court(1, 9.7, effet ? 'Effet conservé · ' + effet.nom + ' · ' + effet.effet : d.choix.effet + ' · 4 pièces', zone), x + c.l / 2, y + 99, TA.BRUN_FONCE)
  if (retrait) p.centrer(0, 9.7, 'Le retrait est gratuit. Aucun matériau n’est rendu.', x + c.l / 2, y + 123, TA.ENCRE_DOUCE)
  else if (d.choix) d.cout.forEach((l, i) => {
    let a = x + 12 + i * (zone / 2 + 2)
    p.objet(l.objet, a, y + 114, 16)
    p.ecrire(1, 9.7, p.court(1, 9.7, l.nom + '  ' + l.sac + '/' + l.n, zone / 2 - 24), a + 20, y + 126, l.sac < l.n ? 0xffa5382a | 0 : TA.ENCRE)
  })
  let action = taAction(d)
  if (action) touche(d.liste.length, x + 12, y + 142, zone, 22, action, true, false)
  else p.centrer(1, 9.7, d.refus || (d.attente ? 'Un instant…' : d.solveig && d.choix && d.choix.cle == d.allure ? 'Allure actuelle' : d.choix ? 'Il manque des matériaux.' : 'Aucune façon apprise.'), x + c.l / 2, y + 153, TA.ENCRE_DOUCE)
  p.voile(0, 0, 1)
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre'), event => {
  if (!taVue || event.getScreen() != taVue || !taDossier) return
  event.setCanceled(true)
  try { taPeintre.surimpression(event.getGuiGraphics(), p => taDessiner(p, taDossier)) }
  catch (err) { taFermer(); console.error('[tailleur] écran fermé : ' + err) }
})
ClientEvents.tick(() => {
  if (taVue && Client.screen != taVue) taFermer()
})
