// Les quêtes suivies, à l'écran : trois au plus, sous la ligne de projet. Remplace l'incrustation de FTB Quests, épingles comprises (creux_236_quetes.js).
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
let $SqHud = null, sqPage = 0
try { $SqHud = Java.loadClass('fr.creux.hud.Hud') } catch (e) {}
function sqHauteur(liste) { return liste.reduce((h, q) => h + 21 + q.lignes.length * 11.5, 0) }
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
      let g = event.getGuiGraphics(), z = CREUX_UI.hud.zoneProjet(g.guiWidth(), g.guiHeight()), liste = sqLire()
      if ($SqHud) { let v = g.guiWidth() / (sqPage || 640); $SqHud.panneauHaut(liste.length ? sqHauteur(liste) * v + 27 : 0, liste.length ? SQ_LARGE * v : 0) }
      sqVis = CREUX_UI.lissage(sqVis, z.visible && liste.length ? 1 : 0, 50, CREUX_UI.dt('suivi'))
      if (sqVis < 0.03 || !liste.length) return
      if (!sqPinceau) sqPinceau = new (Java.loadClass('fr.creux.ecrans.Peintre'))()
      let projet = typeof projetVis != 'undefined' ? projetVis : 0
      sqPinceau.surimpression(g, p => {
        sqPage = p.l
        let k = p.l / g.guiWidth() // d'unités du jeu en unités de page
        p.voile(CREUX_UI.estReduit() ? 0 : (sqVis - 1) * 10, 0, sqVis)
        sqDessiner(p, z.x * k, (z.y + 27 * projet) * k, SQ_LARGE, liste)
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
