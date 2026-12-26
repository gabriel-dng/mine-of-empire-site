// Trois places en tout : Grand travail, chantier et quêtes. Les épingles hors cadre restent enregistrées.
// Même épingle que dans le livre du mod, gardée par le serveur. Une panne ici rend l'incrustation d'origine.
let sqVue = [], sqA = 0, sqVis = 0, sqPinceau = null, sqPanne = false, sqReglee = false, sqPretA = 0
const SQ_LARGE = 168, SQ_AUTO = 1 // l'épingle spéciale du mod : « suivre ce qui peut être fait »

/** L'incrustation du mod est cachée pour cette partie seulement : son réglage enregistré ne bouge pas. */
function sqOrigine(cacher) {
  qtGarde('incrustation', () => {
    let V = Java.loadClass('dev.ftb.mods.ftbquests.client.PinnedTrackerVisibility')
    Java.loadClass('dev.ftb.mods.ftbquests.client.FTBQuestsClientConfig').PINNED_VISIBILITY.set(cacher ? V.HIDDEN : V.ALL)
    Java.loadClass('dev.ftb.mods.ftbquests.client.PinnedQuestsTracker').INSTANCE.refresh()
  })
}
function sqLire() {
  if (Date.now() - sqA < 1000) return sqVue
  sqA = Date.now()
  let s = qtDonnees()
  if (!s) return sqVue = []
  let d = s.d, choisies = [], auto = []
  let tout = d.isQuestPinned(Client.player, SQ_AUTO)
  qtListe(s.f.getVisibleChapters(d)).forEach(c => qtListe(c.getQuests()).forEach(q => {
    if (d.isCompleted(q) || !q.isVisible(d)) return // cachée : pas de nom, même épinglée autrefois
    if (d.isQuestPinned(Client.player, q.getId())) choisies.push(q)
    else if (tout && !q.isOptional() && qtOuverte(d, q)) auto.push(q)
  }))
  return sqVue = choisies.concat(auto).slice(0, 3).map(q => {
    let lignes = [], fermee = !qtOuverte(d, q)
    if (fermee) lignes.push({ t: 'Fermée pour l’instant', n: '' })
    else qtListe(q.getTasks()).filter(t => !d.isCompleted(t)).slice(0, q.getRequireSequentialTasks() ? 1 : 2).forEach(t => {
      let but = Number(t.getMaxProgress()), n = Number(d.getProgress(t))
      let compte = t instanceof QT.objet ? Math.max(n, Math.min(but, qtPossede(t))) + ' / ' + but : qtCompte(t, d, n)
      lignes.push({ t: qtNu(t.getTitle().getString()), n: but > 1 && !t.hideProgressNumbers() ? compte : '' })
    })
    return { nom: qtNu(q.getTitle().getString()), objet: qtObjet(q), lignes: lignes }
  })
}
// L'écran de jeu (creux_hud) garde la place de la liste : rien d'autre ne s'y pose.
let $SqHud = null, sqCarnet = null, sqRetour = null
try { if (Platform.isLoaded('creux_colonie')) sqCarnet = Java.tryLoadClass('fr.creux.colonie.client.Carnet') } catch (e) {}
try { if (Platform.isLoaded('creux_colonie')) sqRetour = Java.tryLoadClass('fr.creux.colonie.client.RetourVille') } catch (e) {}
try { $SqHud = Java.loadClass('fr.creux.hud.Hud') } catch (e) {}
function sqHauteur(liste) { return liste.reduce((h, q) => h + 21 + q.lignes.length * 11.5, 0) }
function sqPlaces(liste, projet, chantier, hauteur) {
  let r = liste.slice(0, 3 - (projet ? 1 : 0) - (chantier ? 1 : 0))
  while (r.length && sqHauteur(r) > hauteur) r.pop()
  return r
}
function sqErreurChantier(e) { sqCarnet = null; console.error('[Chantier suivi] ' + e) }
/** En unités de page ; x et y : coin haut gauche. Rend le bas. */
function sqDessiner(p, x, y, l, liste, alpha) {
  let A = QT.A
  liste.forEach(q => {
    let h = 17 + q.lignes.length * 11.5
    p.pave(x, y, l, h, 4, 0x9017100c | 0)
    if (q.objet) p.objet(q.objet, x + 4, y + 3.5, 12)
    p.ecrire(1, 9.7, p.court(1, 9.7, q.nom, l - 26), x + 20, y + 12.3, A.OR)
    q.lignes.forEach((s, i) => {
      let w = s.n ? p.largeur(1, 9, s.n) : 0, b = y + 23.3 + i * 11.5
      p.ecrire(0, 9, p.court(0, 9, s.t, l - 26 - (w ? w + 5 : 0)), x + 20, b, A.CRAIE)
      if (w) p.droite(1, 9, s.n, x + l - 6, b, A.CRAIE)
    })
    y += h + 4
  })
  return y
}
if (QT.A) {
  NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.RenderGuiEvent$Post'), event => {
    if (sqPanne || !Client.player || Client.options.hideGui) return
    try {
      let g = event.getGuiGraphics(), hud = CREUX_UI.hud, z = hud.zoneProjet(g.guiWidth(), g.guiHeight())
      let combat = hud.enCombat() || (typeof attaqueVis != 'undefined' && attaqueVis > 0.03)
      let projet = typeof projetVis != 'undefined' ? projetVis : 0, region = hud.region || 0, chantier = 0
      let visible = z.quetes === undefined ? z.visible : z.quetes, compact = combat
      if (sqCarnet) try {
        compact = combat || sqCarnet.duel()
        if (visible && !compact && !Client.screen) sqCarnet.annonces()
        chantier = Number(sqCarnet.hauteur(compact))
      } catch (e) { sqErreurChantier(e) }
      let retour = 0
      if (sqRetour && visible && !compact && !Client.screen) try {
        retour = Number(sqRetour.hauteur())
      } catch (e) { sqRetour = null; console.error('[Retour en ville] ' + e) }
      sqVis = CREUX_UI.lissage(sqVis, visible ? 1 : 0, 50, CREUX_UI.dt('suivi'))
      let quetes = sqLire()
      if (!chantier && !retour && !quetes.length) { if ($SqHud) $SqHud.panneauHaut(0, 0); return }
      if (!sqPinceau) sqPinceau = new (Java.loadClass('fr.creux.ecrans.Peintre'))()
      sqPinceau.surimpression(g, p => {
        let k = p.l / g.guiWidth() // d'unités du jeu en unités de page
        let place = Math.min(g.guiHeight() * 0.48, g.guiHeight() - z.y - 2) * k
        let dessus = Math.max(27 * projet, combat ? (hud.combatHauteur || 48) + 3 : 0, region ? region + 3 : 0) * k
        // D-302 : le délai de la carte de retour ne passe que lorsque son dessin tient sous le chantier.
        let bas = $SqHud ? $SqHud.basGauche() * k : p.h
        if (z.y * k + dessus + chantier + retour > Math.min(bas, p.h - 12)) retour = 0
        let liste = combat || retour ? [] : sqPlaces(quetes, projet > 0.02, chantier, place - dessus - chantier)
        let hauteur = dessus + chantier + retour + sqHauteur(liste)
        if ($SqHud) $SqHud.panneauHaut(hauteur / k, SQ_LARGE / k)
        if (Client.screen || (!combat && sqVis < 0.03)) return
        if (!combat) p.voile(CREUX_UI.estReduit() ? 0 : (sqVis - 1) * 10, 0, sqVis)
        let x = ($SqHud ? $SqHud.panneauX(SQ_LARGE / k) : z.x) * k, y = z.y * k + dessus
        // Si l'attaque remplit le panneau réservé, la ligne reste dessous tant qu'elle tient dans l'écran.
        if (chantier && y + chantier <= p.h) try { sqCarnet.dessinerSuivi(p, x, y, compact) } catch (e) { sqErreurChantier(e) }
        if (retour) try { sqRetour.dessiner(p, x, y + chantier) } catch (e) { sqRetour = null; console.error('[Retour en ville] ' + e) }
        if (!combat) sqDessiner(p, x, y + chantier, SQ_LARGE, liste)
      })
    } catch (err) { sqPanne = true; console.error('[Quêtes suivies] ' + err); sqOrigine(false) }
  })
  ClientEvents.tick(() => {
    if (!Client.player) { sqReglee = false; return }
    if (sqReglee || sqPanne || !qtDonnees()) return
    sqReglee = true
    sqOrigine(true)
    QT.A.interrupteur('quetes_auto', 'Suivre l’histoire à l’écran', () => { let s = qtDonnees(); return !!s && s.d.isQuestPinned(Client.player, SQ_AUTO) }, () => { if (qtUneFois('auto')) { qtEnvoyer(new QT.epingle(SQ_AUTO)); sqA = 0 } })
  })
  ClientEvents.loggedOut(() => { sqVue = []; sqA = 0; sqVis = 0; sqReglee = false })
}
