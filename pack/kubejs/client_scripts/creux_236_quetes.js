// L'onglet Quêtes de l'application (creux_ecrans, docs/technical/ecrans.md) : chapitres, arbre, fiche. Parité avec l'écran du mod : docs/technical/quetes-parite.md.
// Tout est lu chez FTB Quests, déjà reçu par le client ; prendre, remettre et suivre passent par ses propres messages, que le serveur vérifie.
// Rien de caché n'est montré : l'arbre, les liens, les comptes et la recherche ne partent que des quêtes que le mod dit visibles.
const QT = {}
if (Platform.isLoaded('ftbquests') && Platform.isLoaded('creux_ecrans')) {
  let FTBQ = 'dev.ftb.mods.ftbquests.'
  QT.A = Java.loadClass('fr.creux.ecrans.Appli')
  QT.T = Java.loadClass('fr.creux.ecrans.Atelier')
  QT.arbre = new (Java.loadClass('fr.creux.ecrans.Arbre'))('qt_arbre')
  QT.livre = Java.loadClass(FTBQ + 'client.ClientQuestFile')
  QT.icone = Java.loadClass('dev.ftb.mods.ftblibrary.icon.ItemIcon')
  QT.reseau = Java.loadClass('dev.architectury.networking.NetworkManager')
  QT.prise = Java.loadClass(FTBQ + 'net.ClaimRewardMessage')
  QT.don = Java.loadClass(FTBQ + 'quest.reward.ItemReward')
  QT.remise = Java.loadClass(FTBQ + 'net.SubmitTaskMessage')
  QT.epingle = Java.loadClass(FTBQ + 'net.TogglePinnedMessage')
  QT.objet = Java.loadClass(FTBQ + 'quest.task.ItemTask')
  QT.stat = Java.loadClass(FTBQ + 'quest.task.StatTask')
  QT.case = Java.loadClass(FTBQ + 'quest.task.CheckmarkTask')
  QT.choix = Java.loadClass(FTBQ + 'quest.reward.ChoiceReward')
}
// Un identifiant FTB tient sur 64 bits, un nombre JavaScript sur 53 : on compare des codes, et getId() part tel quel, sans calcul.
let qtEnvois = {}, qtChapitre = '', qtQuete = '', qtVue = null, qtVueA = 0, qtErreurs = {}, qtMot = '', qtMontree = '', qtDefile = 0

function qtGarde(nom, f) { try { return f() } catch (err) { if (!qtErreurs[nom]) { qtErreurs[nom] = true; console.error('[Quêtes] ' + nom + ' : ' + err) } } }
function qtNu(t) { return String(t).replace(/&#[0-9a-fA-F]{6}|[&§][0-9a-fk-orA-FK-OR]/g, '').trim() }
function qtObjet(o) { let i = o.getIcon(); return i instanceof QT.icone ? i.getStack() : null }
function qtListe(l) { let o = []; l.forEach(x => { o.push(x) }); return o }
function qtCode(o) { return String(o.getCodeString()) }
const QT_SANS = { à: 'a', â: 'a', ä: 'a', ç: 'c', é: 'e', è: 'e', ê: 'e', ë: 'e', î: 'i', ï: 'i', ô: 'o', ö: 'o', ù: 'u', û: 'u', ü: 'u', œ: 'oe', '’': "'" }
function qtSimple(t) { return String(t).toLowerCase().replace(/[àâäçéèêëîïôöùûüœ’]/g, c => QT_SANS[c]) }

/** Les données du joueur, ou rien tant que le serveur ne les a pas envoyées. */
function qtDonnees() {
  if (!QT.livre || !Client.player || !QT.livre.exists()) return null
  let f = QT.livre.getInstance(), d = f.selfTeamData
  return d && !d.isLocked() ? { f: f, d: d, moi: Client.player.uuid } : null
}
/** Le mod laisse avancer une quête avant les précédentes (mode souple) : « ouverte » veut dire ici que rien ne la précède plus. */
function qtVisible(q, d) { return q.isVisible(d) && !(typeof mqRelaisMasque == 'function' && mqRelaisMasque(q, d)) }
function qtOuverte(d, q) { return d.canStartTasks(q) && d.areDependenciesComplete(q) }
function qtLireQuete(q, d, moi) {
  let T = QT.T, v = { id: qtCode(q), o: q, nom: qtNu(q.getTitle().getString()), objet: qtObjet(q) || QT.A.objet('minecraft:paper'), fini: d.isCompleted(q), ouvert: qtOuverte(d, q), prendre: d.hasUnclaimedRewards(moi, q), part: d.getRelativeProgress(q) / 100, facultatif: q.isOptional() }
  if (typeof mqAvance == 'function') v.part = mqAvance(q, v.fini, v.part)
  if (v.fini && typeof qmLot == 'function') v.coffre = qmLotHistoire(q)
  v.etat = v.prendre || v.coffre ? T.PRET : v.fini ? T.FAIT : !v.ouvert ? T.FERME : v.part > 0 ? T.EN_COURS : T.LIBRE
  return v
}
/** À regarder d'abord : ce qui est à prendre, puis l'histoire, puis le facultatif. */
function qtRang(v) { return v.prendre ? 0 : v.fini ? 9 : !v.ouvert ? 5 : (v.part > 0 ? 1 : 2) + (v.facultatif ? 2 : 0) }
function qtPremiere(l) { let m = null; l.forEach(v => { if (!m || qtRang(v) < qtRang(m)) m = v }); return m }

/** Une photographie du livre, refaite deux fois par seconde : la page ne redemande rien à chaque image. */
function qtLire() {
  if (qtVue && Date.now() - qtVueA < 500) return qtVue
  qtVueA = Date.now()
  let s = qtDonnees()
  if (!s) return qtVue = null
  let d = s.d, moi = s.moi, prises = 0
  let chapitres = qtListe(s.f.getVisibleChapters(d)).map(c => {
    // Le pourcentage du mod compte aussi les quêtes cachées : il les trahirait. On compte celles qu'on voit.
    let quetes = qtListe(c.getQuests()).filter(q => qtVisible(q, d)), g = c.getGroup()
    let v = { id: qtCode(c), o: c, nom: qtNu(c.getTitle().getString()), groupe: g.isDefaultGroup() ? '' : qtNu(g.getTitle().getString()), quetes: quetes, faites: 0, prendre: 0 }
    quetes.forEach(q => { if (d.isCompleted(q)) v.faites++; if (d.hasUnclaimedRewards(moi, q)) v.prendre++ })
    if (typeof qmLot == 'function' && qsMenuActif()) v.coffre = quetes.some(q => d.isCompleted(q) && !!qmLotHistoire(q))
    prises += v.prendre
    return v
  }).filter(c => c.quetes.length)
  let c = chapitres.filter(v => v.id == qtChapitre)[0] || chapitres.filter(v => v.prendre)[0] || chapitres.filter(v => v.faites < v.quetes.length)[0] || chapitres[0]
  if (!c) return qtVue = null
  qtChapitre = c.id
  let quetes = c.quetes.map(q => qtLireQuete(q, d, moi))
  let q = quetes.find(v => v.id == qtQuete)
  if (!q) {
    if (qtQuete && typeof mqActive == 'function' && mqActive() && qtQuete.slice(-6).toUpperCase() == MQ_RELAIS) qtMontree = ''
    q = qtPremiere(quetes)
  }
  qtQuete = q ? q.id : ''
  let sous = qtListe(c.o.getRawSubtitle()).map(t => qtNu(t)).filter(t => t).join(' ')
  qtVue = { chapitres: chapitres, quetes: quetes, chapitre: c, sous: sous, prises: prises, quete: q ? qtDetailler(q, c, d, moi) : null }
  qtArbre(qtVue, d)
  return qtVue
}

// ---- L'arbre ----
/**
 * Les places de l'auteur, resserrées : seules les lignes et colonnes qui portent une quête visible comptent, et aucun écart ne dépasse un pas.
 * Une quête cachée ne laisse donc pas de trou.
 */
function qtSerrer(valeurs, pas) {
  let tri = valeurs.slice().sort((a, b) => a - b), place = {}, o = 0
  tri.forEach((v, i) => { if (i) o += Math.min(2, v - tri[i - 1]) / 2 * pas; place[v] = o })
  return place
}
const QT_PAS_X = 92, QT_PAS_Y = 66
function qtArbre(vue, d) {
  let r = QT.arbre, l = vue.quetes, X = qtSerrer(l.map(v => Number(v.o.getX())), QT_PAS_X), Y = qtSerrer(l.map(v => Number(v.o.getY())), QT_PAS_Y), bas = {}
  r.vider()
  l.slice().sort((a, b) => Number(a.o.getY()) - Number(b.o.getY())).forEach(v => {
    let x = X[Number(v.o.getX())], y = Y[Number(v.o.getY())]
    if (bas[x] !== undefined) y = Math.max(y, bas[x] + QT_PAS_Y - 4) // un nom sur deux lignes ne touche pas la quête du dessous
    bas[x] = y; v.x = x; v.y = y
  })
  l.forEach(v => {
    let n = r.noeud(v.id, v.x, v.y, v.objet, v.nom, v.etat)
    if (v.etat == QT.T.EN_COURS) n.part(v.part)
    if (Number(v.o.getSize()) > 1.2) n.grand()
  })
  l.forEach(v => { if (!v.o.shouldHideDependencyLines()) qtListe(v.o.streamDependencies().toList()).forEach(q => { if (qtVisible(q, d)) r.lien(qtCode(q), v.id) }) })
  if (qtMontree != vue.chapitre.id) { qtMontree = vue.chapitre.id; r.choisir(qtQuete); r.recadrer() }
}

// ---- Le détail ----
/** « Tour 41, −9100 · scierie −457, −8538 » : chaque point, avec le mot qui le précède. */
function qtLieux(nom) {
  let l = [], n = t => Number(t.replace('−', '-'))
  nom.split(' · ').forEach(s => {
    let m = s.match(/([−-]?\d{2,5}), ([−-]?\d{2,5})(?!\d)/)
    if (m) { let mot = s.substring(0, m.index).trim().split(' ').pop(); l.push({ x: n(m[1]), z: n(m[2]), mot: mot ? mot.charAt(0).toUpperCase() + mot.substring(1) : '' }) }
  })
  return l
}
/** Une quête voisine, si le joueur a le droit de la voir. */
function qtVoisine(o, d) { let q = o.getRelatedQuest(); return q && qtVisible(q, d) ? { id: qtCode(q), chapitre: qtCode(q.getChapter()), nom: qtNu(q.getTitle().getString()), fini: d.isCompleted(q) } : null }
/** Le jeu mesure en centimètres et en vingtièmes de cœur : on écrit des pas et des cœurs, comme le titre de la tâche. */
let qtMesures = {}
function qtMesure(t) {
  let c = qtCode(t)
  if (qtMesures[c] === undefined) {
    qtMesures[c] = 1
    if (t instanceof QT.stat) qtGarde('mesure', () => {
      let n = new (Java.loadClass('net.minecraft.nbt.CompoundTag'))()
      t.writeData(n, Client.level.registryAccess())
      let s = String(n.getString('stat'))
      qtMesures[c] = /_one_cm$/.test(s) ? 100 : /:damage_/.test(s) ? 20 : 1
    })
  }
  return qtMesures[c]
}
function qtCompte(t, d, n) {
  let m = qtMesure(t)
  return m > 1 ? Math.floor(n / m) + ' / ' + Math.round(Number(t.getMaxProgress()) / m) : t.formatProgress(d, n) + ' / ' + t.formatMaxProgress()
}
function qtDetailler(v, c, d, moi) {
  let q = v.o, cache = q.hideDetailsUntilStartable() && !v.ouvert, tu = cache || q.getHideTextUntilComplete().get(c.o.isHideTextUntilComplete()) && !v.fini
  v.textes = []; v.taches = []; v.dons = []; v.projets = false; v.livre = !!String(q.getGuidePage())
  v.suivie = d.isQuestPinned(Client.player, q.getId())
  v.avant = v.ouvert || v.fini ? [] : qtListe(q.streamDependencies().toList()).map(o => qtVoisine(o, d)).filter(o => o && !o.fini)
  v.apres = qtListe(q.getDependants()).map(o => qtVoisine(o, d)).filter(o => o)
  v.mot = v.prendre ? 'Récompense à prendre' : v.fini ? q.canBeRepeated() ? 'Faite, peut se refaire' : 'Faite' : !v.ouvert ? v.avant.length ? 'Fermée' : qtNu(d.getCannotStartReason(q).getString()) : v.part > 0 ? 'En cours' : 'À faire'
  if (v.facultatif && !v.fini) v.mot += ', facultative'
  let sous = tu ? '' : qtNu(q.getSubtitle().getString())
  if (sous) v.textes.push({ t: sous, agir: false })
  qtListe(q.getRawDescription()).forEach(t => {
    let s = String(t)
    if (s.indexOf('/projets') >= 0) { v.projets = true; return }
    if (tu || !qtNu(s)) return
    if (/^[{\[]/.test(s)) v.livre = true // image, lien ou texte à cliquer : le livre du mod sait le montrer
    else v.textes.push({ t: qtNu(s), agir: /^&7/.test(s) }) // en gris dans le livre : ce qu'il faut faire
  })
  let suite = q.getRequireSequentialTasks(), arret = false
  if (!cache) qtListe(q.getTasks()).forEach(t => {
    if (arret) return
    let but = Number(t.getMaxProgress()), n = Number(d.getProgress(t)), fini = d.isCompleted(t), objet = t instanceof QT.objet
    if (suite && !fini) arret = true
    let e = { o: t, nom: qtNu(t.getTitle().getString()), objet: qtObjet(t), fini: fini, but: but, n: n, part: but ? Math.min(1, n / but) : 0, estObjet: objet, lieux: [],
      compte: fini || but <= 1 || t.hideProgressNumbers() ? '' : qtCompte(t, d, n), remettre: !fini && v.ouvert && (t.consumesResources() || t instanceof QT.case) }
    if (objet) { e.nom = e.nom.replace(/^\d+x /, ''); e.a = fini ? but : Math.max(n, qtPossede(t)) }
    if (!fini) e.lieux = qtLieux(e.nom)
    v.taches.push(e)
  })
  qtListe(q.getRewards()).forEach(r => {
    if (String(r.getAutoClaimType()) == 'INVISIBLE') return
    let e = d.getClaimType(moi, r), bloque = d.isRewardBlocked(r)
    v.dons.push({ o: r, nom: qtNu(r.getTitle().getString()), objet: qtObjet(r), prendre: e.canClaim() && !bloque, recu: e.isClaimed(), bloque: bloque, choix: r instanceof QT.choix, equipe: r.isTeamReward() })
  })
  if (typeof mqFiche == 'function') mqFiche(v, tu)
  if (!tu && typeof qsConsigneMairie == 'function') {
    let mairie = qsConsigneMairie(qtCode(q).slice(-6).toUpperCase(), false, v.fini)
    if (mairie) {
      v.textes = [{ t: mairie, agir: true }]
      v.mairieLien = !v.fini
      if (v.fini) { v.taches = []; v.livre = false }
    }
  }
  if (typeof qsFiche == 'function') qsFiche(v, tu)
  return v
}
/** Ce que le joueur porte et que la tâche accepte, d'après la règle du mod (étiquettes comprises). */
function qtPossede(t) {
  let sac = Client.player.inventory, n = 0
  for (let i = 0; i < sac.getContainerSize(); i++) { let s = sac.getItem(i); if (!s.isEmpty() && t.test(s)) n += s.getCount() }
  return n
}

// ---- Les gestes. Un double clic n'envoie qu'une fois ; le serveur, lui, vérifie de toute façon. ----
function qtUneFois(cle) { let t = Date.now(); if (t - (qtEnvois[cle] || 0) < 1000) return false; qtEnvois[cle] = t; qtVueA = 0; return true }
function qtEnvoyer(m) { QT.reseau.sendToServer(m) }
// false : pas d’avis du mod (« Récompense de commande récupérée ») par-dessus la bourse ; la fiche dit « Reçu ».
function qtPrendre(v) {
  if (!qtUneFois('p' + v.id)) return
  let choix = null
  v.dons.forEach(r => { if (r.prendre && r.choix) choix = r; else if (r.prendre) qtEnvoyer(new QT.prise(r.o.getId(), false)) })
  if (choix) new (Java.loadClass('dev.ftb.mods.ftbquests.client.gui.SelectChoiceRewardScreen'))(choix.o).openGui()
}
function qtRemettre(v) { if (qtUneFois('r' + v.id)) v.taches.forEach(t => { if (t.remettre) qtEnvoyer(new QT.remise(t.o.getId())) }) }
// Le « tout prendre » du mod annonce aussi chaque versement à la bourse. Mêmes règles, mais seuls les objets s'annoncent.
function qtToutPrendre() {
  let s = qtDonnees()
  if (!s || !qtUneFois('tout')) return
  qtListe(s.f.getVisibleChapters(s.d)).forEach(c => qtListe(c.getQuests()).forEach(q => {
    if (!qtVisible(q, s.d) || !s.d.isCompleted(q)) return
    qtListe(q.getRewards()).forEach(r => {
      if (!r.getExcludeFromClaimAll() && !s.d.isRewardBlocked(r) && s.d.getClaimType(s.moi, r).canClaim()) qtEnvoyer(new QT.prise(r.getId(), r instanceof QT.don))
    })
  }))
}
function qtSuivre(v) {
  if (!qtUneFois('s' + v.id)) return
  qtEnvoyer(new QT.epingle(v.o.getId()))
  if (typeof qsChoisir == 'function') qsChoisir(v.o, v.suivie) // sa piste devient celle de « Ce soir »
}
function qtAller(chapitre, quete) { qtChapitre = chapitre; qtQuete = quete; qtVueA = 0; qtMontree = '' }
/** Pour les autres pages : la quête de ce code sera choisie à l'ouverture de l'onglet. Rend faux si le joueur ne la voit pas. */
function qtMontrer(code) {
  let s = qtDonnees(), ici = ''
  if (s) qtListe(s.f.getVisibleChapters(s.d)).forEach(c => qtListe(c.getQuests()).forEach(q => { if (qtCode(q) == String(code) && qtVisible(q, s.d)) ici = qtCode(c) }))
  if (ici) { qtMot = ''; qtAller(ici, String(code)) }
  return !!ici
}
function qtDansLeLivre(id) { QT.livre.openBookToQuestObject(id) }
/** Un objet demandé : sa recette, ou la liste de ce qui convient quand plusieurs objets vont. */
function qtRecette(t) {
  let l = t.o.getValidDisplayItems()
  if (l.size() == 1) qtGarde('recette', () => {
    // Le mod passe par FTB XMod Compat, absent du pack : son bouton ne ferait rien. On demande à JEI.
    let jei = Java.loadClass('mezz.jei.common.Internal').getJeiRuntime()
    let but = jei.getJeiHelpers().getFocusFactory().createFocus(Java.loadClass('mezz.jei.api.recipe.RecipeIngredientRole').OUTPUT, Java.loadClass('mezz.jei.api.constants.VanillaTypes').ITEM_STACK, l.get(0))
    jei.getRecipesGui().show(Java.loadClass('java.util.List').of(but))
  })
  else if (l.size() > 1) new (Java.loadClass('dev.ftb.mods.ftbquests.client.gui.quests.ValidItemsScreen'))(t.o, l, false).openGui()
}
/** La carte du pays, ouverte sur ce point (creux_234_carte.js). Échap revient à la quête. */
function qtSurLaCarte(a, l) {
  if (l.publicId && Client.player) Client.player.sendData('creux_repere_public', { id: l.publicId })
  a.detour('carte')
  qtGarde('carte', () => { gcMontrer(l.x, l.z) })
}
/** L'écran d'équipe de FTB Teams : inviter, quitter, réglages. */
function qtEquipe() { Java.loadClass('dev.ftb.mods.ftbteams.net.OpenGUIMessage').sendToServer() }

// ---- La page ----
const QT_VERT = 0xff5d9148 | 0
function qtCoche(p, cx, cy) {
  p.pave(cx - 5, cy - 5, 10, 10, 5, QT_VERT)
  for (let i = 0; i < 3; i++) p.aplat(cx - 2.7 + i * 0.7, cy - 0.3 + i * 0.7, 1.1, 1.1, QT.A.CLAIR)
  for (let i = 0; i < 5; i++) p.aplat(cx - 1.3 + i * 0.7, cy + 1.1 - i * 0.7, 1.1, 1.1, QT.A.CLAIR)
}
let qtApres = null
const qtPage = (a, p) => {
  if (qtApres) { let f = qtApres; qtApres = null; f() }
  let A = QT.A, vue = qtGarde('lecture', qtLire)
  if (!vue) { p.centrer(2, 14, 'Pas encore de quêtes', a.x + a.l / 2, a.y + a.h / 2, A.DOUX); return }
  let l1 = 124, l3 = 200, e = typeof qsMenuActif == 'function' && qsMenuActif() ? A.GOUTTIERE : 9, x2 = a.x + l1 + e, l2 = a.l - l1 - l3 - 2 * e
  let petit = typeof qsMenuActif == 'function' && qsMenuActif() && a.l < 485
  if (petit && qmDetail && vue.quete) {
    a.retourInterne('Arbre', () => { qmDetail = false })
    qtFiche(a, p, A, vue.quete, a.x, a.y, a.l, a.h)
    return
  }
  if (petit) l2 = a.l - l1 - e
  qtSommaire(a, p, A, vue, a.x, a.y, l1, a.h)
  // L'arbre, sur un fond creusé : c'est lui qui se déplace.
  p.pave(x2, a.y, l2, a.h, 5, 0x66120b08)
  let haut = 0
  if (vue.sous) { p.ecrire(0, 9.3, p.court(0, 9.3, vue.sous, l2 - 20), x2 + 10, a.y + 14, A.DOUX); haut = 20 }
  QT.arbre.dessiner(a, p, x2, a.y + haut, l2, a.h - haut)
  let choisi = String(QT.arbre.choisi())
  if (choisi && choisi != qtQuete) { qtQuete = choisi; qtVueA = 0 }
  // Seulement s'il y en a ailleurs que dans la fiche : sinon « Prendre » suffit.
  if (vue.prises > (vue.quete && vue.quete.prendre ? 1 : 0)) {
    a.bouton('qt_tout', x2 + 6, a.y + a.h - 24, 92, 18, 'Tout prendre (' + vue.prises + ')', A.STYLE_SOMBRE, null, true, qtToutPrendre)
    if (!A.ILLUSTRE) p.contour(x2 + 6, a.y + a.h - 24, 92, 18, 4, 0.7, A.LAITON)
  }
  if (petit && vue.quete) a.bouton('qt_detail', x2 + l2 - 68, a.y + a.h - 24, 62, 18, 'Fiche', A.STYLE_LAITON, null, true, () => { qmDetail = true })
  else if (vue.quete) qtFiche(a, p, A, vue.quete, x2 + l2 + e, a.y, l3, a.h)
}
/** Les chapitres, ou ce que la recherche trouve dans tous. */
function qtLien(a, chapitre, quete) {
  if (typeof qsActif == 'function' && qsActif() && QT.A.montre('quetes')) qsAller(a, chapitre, quete)
  else qtAller(chapitre, quete)
}
function qtSommaire(a, p, A, vue, x, y, l, h, actif) {
  qtMot = String(a.recherche('qt_mot', x, y, l, 20, qtMot, 'Chercher'))
  let menu = typeof qsMenuActif == 'function' && qsMenuActif()
  let marge = menu ? A.GOUTTIERE : 6, entre = menu ? A.INTERVALLE : 5
  let b = y + 20 + marge, place = h - 2 * (20 + marge), rangs = [], cle = qtSimple(qtMot).trim()
  if (cle) {
    vue.chapitres.forEach(c => c.quetes.forEach(q => {
      let nom = qtNu(q.getTitle().getString())
      if (qtSimple(nom + ' ' + c.nom).indexOf(cle) >= 0) rangs.push({ h: 27, nom: nom, sous: c.nom, la: qtCode(q) == qtQuete, agir: () => qtLien(a, c.id, qtCode(q)) })
    }))
    if (!rangs.length) p.centrer(0, 9.3, 'Aucune quête.', x + l / 2, b + 16, A.DOUX)
  } else {
    let groupe = ''
    vue.chapitres.forEach(c => {
      if (c.groupe != groupe) { groupe = c.groupe; if (groupe) rangs.push({ h: rangs.length ? 21 : 15, titre: groupe }) }
      rangs.push({ h: 18, nom: c.nom, c: c, la: c.id == (actif || qtChapitre), agir: () => { if (c.id != qtChapitre) qtLien(a, c.id, '') } })
    })
  }
  if (a.validee('qt_mot') && cle && rangs.length) qtApres = rangs[0].agir // Entrée ouvre le premier résultat, à l'image suivante : l'arbre dessiné ensuite remettrait l'ancien choix
  let total = 0
  rangs.forEach(r => { r.y = total; total += r.h })
  let d = a.defiler('qt_c', x, b, l, place, total)
  rangs.forEach((r, i) => {
    let ry = b + r.y - d
    if (r.titre) { p.ecrire(0, 9, r.titre, x + 7, ry + r.h - 5, A.DOUX); return }
    let v = a.zone('qt_c' + i, x, ry, l, r.h - 1, r.agir), encre = r.la ? A.ENCRE : v ? A.CLAIR : A.CRAIE
    if (r.la || v) p.pave(x, ry, l, r.h - 1, 4, r.la ? A.PAPIER : A.BOIS_VISE)
    if (r.sous) {
      p.ecrire(1, 9.3, p.court(1, 9.3, r.nom, l - 14), x + 7, ry + 11, encre)
      p.ecrire(0, 9, p.court(0, 9, r.sous, l - 14), x + 7, ry + 21.5, r.la ? A.ENCRE_DOUCE : A.DOUX)
      return
    }
    let c = r.c, signal = c.prendre || c.coffre, n = c.faites + '/' + c.quetes.length, fini = c.faites == c.quetes.length && !signal
    p.ecrire(2, 10, p.court(2, 10, r.nom, l - 18 - (fini ? 12 : p.largeur(0, 9, n) + (signal ? 7 : 0))), x + 7, ry + 12, encre)
    if (fini) qtCoche(p, x + l - 12, ry + 8.5)
    else p.droite(0, 9, n, x + l - 7, ry + 11.8, r.la ? A.ENCRE_DOUCE : A.DOUX)
    if (signal) p.pave(x + l - 13 - p.largeur(0, 9, n), ry + 6.7, 4, 4, 2, A.ALERTE)
  })
  a.finDefiler()
  let by = y + h - 20, m = (l - entre) / 2
  a.bouton('qt_equipe', x, by, m, 20, 'Équipe', A.STYLE_SOMBRE, null, true, qtEquipe)
  a.bouton('qt_livre', x + m + entre, by, m, 20, 'Livre', A.STYLE_SOMBRE, null, vue.quete != null, () => qtDansLeLivre(vue.quete.o.getId()))
}
/** La quête choisie : ce qu'il faut faire, ce qui manque, ce qu'on gagne, et un seul grand bouton. */
function qtFiche(a, p, A, q, x, y, l, h) {
  let T = QT.T, X = x + 14, g = l - 28
  T.detail(a, p, x, y, l, h, q.objet, q.nom, '')
  p.ecrire(1, 9, q.mot, X, y + 59, q.prendre ? A.BRUN_FONCE : A.ENCRE_DOUCE)
  // En bas, toujours visibles : ce qu'on gagne et le geste
  let prendre = q.dons.some(r => r.prendre), remettre = q.taches.some(t => t.remettre), seul = q.fini && !prendre && !q.projets, bas = y + h - 12
  let suivre = (id, bx, bl, style) => a.bouton(id, bx, y + h - 36, bl, 24, q.suivie ? 'Ne plus suivre' : 'Suivre', style, null, true, () => qtSuivre(q))
  if (!seul) {
    bas = y + h - 43
    if (prendre) T.principal(a, 'qt_prendre', x, y, l, h, 'Prendre', true, () => qtPrendre(q))
    else if (remettre || q.projets) {
      let reste = q.fini ? 0 : q.suivie ? 78 : 54
      a.bouton('qt_geste', X, y + h - 36, g - (reste ? reste + 6 : 0), 24, remettre ? 'Remettre' : 'Voir à Port-Sec', A.STYLE_LAITON, null, true, () => { if (remettre) qtRemettre(q); else a.detour(q.mairieProjet || q.mairieLien ? 'travaux' : 'ville') })
      if (reste) suivre('qt_suivre', X + g - reste, reste, A.STYLE_PAPIER)
    } else suivre('qt_suivre', X, g, q.suivie || !q.ouvert ? A.STYLE_PAPIER : A.STYLE_LAITON)
  }
  if (q.dons.length && !q.coffre) {
    let nb = Math.min(3, q.dons.length)
    bas -= nb * 19
    for (let i = 0; i < nb; i++) {
      let r = q.dons[i], ry = bas + i * 19, mot = r.recu ? 'Reçu' : r.bloque ? 'Bloquée' : r.choix ? 'Au choix' : ''
      if (r.objet) p.objet(r.objet, X, ry, 16)
      p.ecrire(1, 9.7, p.court(1, 9.7, r.nom, g - 27 - (mot ? p.largeur(0, 9, mot) + 4 : 0)), X + 23, ry + 11.5, r.recu ? A.ENCRE_DOUCE : A.ENCRE)
      if (mot) p.droite(0, 9, mot, X + g, ry + 11.5, A.ENCRE_DOUCE)
    }
    bas -= 13
    p.ecrire(0, 9, (q.dons.some(r => r.equipe) ? 'Pour toute l’équipe' : 'Pour vous') + (q.dons.length > nb ? ', et ' + (q.dons.length - nb) + ' de plus dans le livre' : ''), X, bas + 6, A.ENCRE_DOUCE)
    bas -= 8
    p.aplat(X, bas, g, 0.7, A.FILET)
  }
  // Au milieu, ce qui défile : ce qui bloque, le texte, les tâches, la suite
  let haut = y + 66, place = bas - haut - 3, pieces = [], total = 0
  let ajouter = (h, dessin) => { pieces.push({ y: total, h: h, f: dessin }); total += h }
  let voisines = (titre, liste, cle) => {
    ajouter(15, ty => p.ecrire(0, 9, titre, X, ty + 10, A.ENCRE_DOUCE))
    liste.forEach((o, i) => ajouter(16, ty => {
      let v = a.zone(cle + i, X - 3, ty, g + 6, 15, () => qtLien(a, o.chapitre, o.id))
      if (v) p.pave(X - 3, ty, g + 6, 15, 3, A.CLAIR)
      p.ecrire(1, 9.7, p.court(1, 9.7, o.nom, g - 12), X, ty + 11, A.BRUN_FONCE)
      if (o.fini) qtCoche(p, X + g - 5, ty + 7.5); else p.droite(1, 9.7, '›', X + g, ty + 11, A.BRUN_FONCE)
    }))
    ajouter(5, () => {})
  }
  if (q.coffre) {
    ajouter(21 + A.GOUTTIERE, ty => qmPrise(a, q.coffre, X, ty, g))
    q.coffre.lignes.forEach(o => ajouter(15 + A.INTERVALLE, ty => qmObjet(p, o, X, ty, g)))
    ajouter(A.INTERVALLE + A.GOUTTIERE, ty => p.aplat(X, ty + A.INTERVALLE, g, .7, A.FILET))
    q.dons.forEach(r => ajouter(15 + A.INTERVALLE, ty => {
      if (r.objet) p.objet(r.objet, X, ty, 15)
      cdjTexte(p, 1, 9.7, r.nom + (r.recu ? ' · Reçu' : ''), X + 15 + A.INTERVALLE, ty + 11, g - 15 - A.INTERVALLE, A.ENCRE_DOUCE)
    }))
  }
  if (q.coffre && q.dons.length) ajouter(A.INTERVALLE, () => {})
  if (q.avant.length) voisines('À finir d’abord', q.avant, 'qt_av')
  q.textes.forEach(t => {
    let l2 = []
    p.lignes(t.agir ? 1 : 0, 9.7, t.t, g, 12).forEach(s => { l2.push(s) })
    ajouter(l2.length * 12.3 + 5, ty => l2.forEach((s, i) => {
      let ligne = ty + i * 12.3
      if (q.coffre && (ligne < haut || ligne + 10 > haut + place)) return
      p.ecrire(t.agir ? 1 : 0, 9.7, s, X, ligne + 9.5, t.agir ? A.ENCRE : A.ENCRE_DOUCE)
    }))
  })
  if (q.taches.length && q.textes.length) ajouter(6, ty => p.aplat(X, ty + 1, g, 0.7, A.FILET))
  q.taches.forEach((t, i) => {
    if (t.estObjet && t.objet) { ajouter(T.BESOIN_H, ty => T.besoin(a, p, 'qt_b' + i, X, ty, g, t.objet, t.nom, t.a, t.but, t.fini ? '' : 'Voir la recette', () => qtRecette(t))); return }
    let lt = [], w = t.compte ? p.largeur(1, 9.7, t.compte) + 6 : 0
    p.lignes(0, 9.7, t.nom, g - 22 - w, 4).forEach(s => { lt.push(s) })
    ajouter(lt.length * 12 + 7 + (t.compte ? 5 : 0), ty => {
      if (t.fini) qtCoche(p, X + 5, ty + 7); else p.contour(X, ty + 2, 10, 10, 5, 1, A.BRUN)
      lt.forEach((s, j) => { p.ecrire(0, 9.7, s, X + 17, ty + 10.3 + j * 12, t.fini ? A.ENCRE_DOUCE : A.ENCRE) })
      if (t.compte) { p.droite(1, 9.7, t.compte, X + g, ty + 10.3, A.BRUN_FONCE); p.jauge(X + 17, ty + 3 + lt.length * 12, g - 17, 4, t.part, A.VIDE, A.BRUN) }
    })
    t.lieux.forEach((o, j) => ajouter(24, ty => a.bouton('qt_l' + i + '_' + j, X + 17, ty, g - 17, 19, t.lieux.length > 1 && o.mot ? o.mot + ' sur la carte' : 'Voir sur la carte', A.STYLE_PAPIER, null, true, () => qtSurLaCarte(a, o))))
  })
  if (q.noteMairie) {
    let lignes = qtListe(p.lignes(0, 9.7, q.noteMairie, g, 4))
    ajouter(lignes.length * 12 + 5, ty => lignes.forEach((s, i) => p.ecrire(0, 9.7, s, X, ty + 10 + i * 12, A.ENCRE_DOUCE)))
  }
  if (q.livre) ajouter(24, ty => a.bouton('qt_lire', X, ty + 1, g, 19, 'Lire la suite dans le livre', A.STYLE_PAPIER, null, true, () => qtDansLeLivre(q.o.getId())))
  if (q.apres.length) voisines('Mène à', q.apres, 'qt_ap')
  let d = a.defiler((q.coffre ? 'qm_f' : 'qt_f') + q.id, X, haut, g, place, total)
  pieces.forEach(s => { let ty = haut + s.y - d; s.f(ty) })
  a.finDefiler()
}
if (QT.A) QT.A.page('quetes', qtPage)

// D'un serveur à l'autre, rien ne reste : ni page, ni choix, ni envoi en attente.
function qtOublier() {
  qtEnvois = {}; qtChapitre = ''; qtQuete = ''; qtVue = null; qtVueA = 0; qtMot = ''; qtMontree = ''; qtMesures = {}
  if (QT.arbre) { QT.arbre.vider(); QT.arbre.choisir('') }
}
ClientEvents.loggedOut(() => { qtOublier() })
