// D-125 : la forge de la ville. Un panneau posé sur le jeu : la pièce tendue, ce qu'elle gagne, ce que cela coûte.
// Style, polices et couleurs de l'application (docs/technical/ecrans.md) : demande creux_ecrans 0.4.0. Ce n'est pas un onglet.
const $ForgeEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen') // sans titre : reconnu comme un écran à nous par creux_ecrans
const $ForgeBouton = Java.loadClass('net.minecraft.client.gui.components.Button')
const $ForgeType = Java.loadClass('net.minecraft.core.component.DataComponents')
const FA = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
const $ForgePeintre = FA ? Java.loadClass('fr.creux.ecrans.Peintre') : null
const FORGE_L = 264, FORGE_MANQUE = 0xffa5382a | 0
const FORGE_MOTIFS = {
  version: 'La forge doit être mise à jour.',
  niveau: 'Le forgeron doit d’abord agrandir son atelier.', matiere: 'Il manque la matière.', plus_tard: 'Ce palier viendra plus tard.', matiere_inconnue: 'La matière de ce palier reste à trouver.',
  reserve: 'La bourse garde sa réserve.', fini: 'Rien de mieux à en tirer.', piece: 'Gardez la pièce en main.',
  gemme_matiere: 'Retirez la gemme avant de changer de matière.',
  nommee: 'Une pièce nommée ne se détruit pas.', particuliere: 'Cette vieille pièce ne se détruit pas.', facon: 'Cette façon ne passe pas sur la pièce neuve.', change: 'La pièce a changé.'
}
// Le serveur a refusé un clic, ou n'a pas répondu. Les refus passagers rendent le bouton après FORGE_LIRE ; les autres restent.
const FORGE_ARRETS = {
  parti: 'Le forgeron n’est plus là.', ferme: 'La forge est fermée.', reserve_fermee: 'La réserve est fermée.', creatif: 'En survie seulement.',
  perime: 'Écran dépassé. Rouvrez la forge.', panne: 'Un souci. Rien n’a été pris.', souci: 'Un souci. Vérifiez votre sac.', fait: 'C’est fait. Rouvrez la forge.', muet: 'Pas de réponse. Rouvrez la forge.',
  partie_enclume: 'L’enclume a été retirée.', mains_enclume: 'La pièce a changé. Rouvrez l’enclume.', loin_enclume: 'Trop loin. Rouvrez l’enclume.',
  loin: 'Trop loin. Rouvrez la forge.', vite: 'Un peu trop vite. Réessayez.', indispo: 'Impossible pour le moment.'
}
const FORGE_PASSAGERS = { vite: true, indispo: true, reserve_fermee: true, creatif: true }, FORGE_LIRE = 2500
let forgeChoisie = ''
let forgeVue = null, forgeInfos = null, forgeAttente = 0, forgeBoutons = [], forgePinceau = null, forgeEclat = 0, forgeErreur = false
// Un double clic ou une touche tenue ne compte qu'une fois ; détruire une pièce demande un second geste, comme les gros achats du comptoir.
const FORGE_REPOS = 600, FORGE_VALIDE = { 32: true, 257: true, 335: true } // espace, Entrée, Entrée du pavé
let forgeGeste = 0, forgeTenue = false, forgeSur = false, forgeEmpreinte = false

// La phrase à montrer à la place du bouton, ou rien.
function forgeArret(d) {
  if (!d || !d.arret || d.arretFin && Date.now() >= d.arretFin) return ''
  let texte = FORGE_ARRETS[d.arret] || FORGE_ARRETS.indispo
  if (!d.enclume) return texte
  if (d.arret == 'ferme') return 'Cette Empreinte est indisponible.'
  return texte.replace('Rouvrez la forge.', 'Rouvrez l’enclume.')
}
function forgeArreter(raison) {
  forgeInfos.arret = raison; forgeInfos.arretFin = FORGE_PASSAGERS[raison] || !FORGE_ARRETS[raison] ? Date.now() + FORGE_LIRE : 0
  forgeAttente = 0; forgeSur = false
  forgeSon('refus')
}
function forgeSon(nom) { if (typeof CREUX_UI != 'undefined') CREUX_UI.son(nom) }
function forgeOuvrir() {
  if (!forgePinceau) forgePinceau = new $ForgePeintre()
  forgePinceau.placer('ouvert', 0)
  forgeEclat = 0; forgeGeste = 0; forgeTenue = false; forgeSur = false; forgeEmpreinte = !!forgeInfos.directe
  forgeSon('ouvrir')
  forgeVue = new $ForgeEcran(() => Client.setScreen(null), Text.of(''), Text.of(''), Text.of(''), true)
  Client.setScreen(forgeVue)
}
const FORGE_ECUS = { vert: 0xff8dd374 | 0, jaune: 0xffffdb51 | 0, orange: 0xffff9949 | 0, rouge: 0xffff6655 | 0 }
function forgePlus(d) { return d.bilan && d.bilan.enclume ? 13 : 0 } // une ligne de plus au report
function forgeCorps() { return forgeInfos && forgeInfos.report ? 170 + forgePlus(forgeInfos) : forgeInfos && forgeInfos.region ? 150 : 134 }
function forgeHaut() {
  if (forgeEmpreinte) return forgeInfos.enclume ? 149 : 134
  return forgeCorps() + (forgeInfos && forgeInfos.ville ? 40 : 0) + (forgeInfos && forgeInfos.braise ? 26 : 0)
}
function forgeChoixX(i) { return FORGE_L - 12 - (forgeInfos.ville.choix.length - i) * 44 + 4 }
function forgeRetirer(couleur) {
  let d = forgeInfos, t = Date.now(), trop = t - forgeGeste < FORGE_REPOS
  forgeGeste = t
  if (trop || !d || !d.ville || !d.ville.n || forgeAttente || forgeArret(d) || t < d.changeJusqua) return
  forgeSur = false
  forgeAttente = 60
  Client.player.sendData('creux_forge_retirer', { jeton: d.jeton, couleur: couleur })
}
// L'unité de creux_ecrans : l'écran en fait au moins 640 × 360. Les boutons du jeu, eux, comptent à l'échelle du joueur.
function forgeCadre() {
  let f = Client.getWindow(), u = Math.max(1, Math.min(f.getWidth() / 640, f.getHeight() / 360))
  return { x: (f.getWidth() / u - FORGE_L) / 2, y: (f.getHeight() / u - forgeHaut()) / 2, k: u / f.getGuiScale() }
}
function forgeEnvoi() {
  let t = Date.now(), trop = t - forgeGeste < FORGE_REPOS
  forgeGeste = t
  if (trop || !forgeInfos || t < forgeInfos.changeJusqua || forgeAttente || forgeArret(forgeInfos)) return
  if (forgeEmpreinte) {
    if (!forgeInfos.braise || forgeInfos.braise.refus) return
    let d = forgeInfos.braise
    if ((d.action == 'Retirer' || d.action != 'Apprendre' && d.prix > 0) && !forgeSur) { forgeSur = true; forgeSon('alerte'); return }
    forgeSur = false
    forgeAttente = 60
    let demande = { jeton: forgeInfos.jeton }
    if (d.id) demande.empreinte = d.id
    Client.player.sendData('creux_forge_braise', demande)
    return
  }
  if (forgeInfos.enclume || forgeInfos.refus) return
  if (forgeInfos.report && !forgeSur) { forgeSur = true; forgeSon('alerte'); return }
  forgeSur = false
  forgeAttente = 60
  Client.player.sendData('creux_forge_forger', { jeton: forgeInfos.jeton, palier: forgeInfos.palier, report: forgeInfos.report })
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), event => {
  if (!forgeVue || event.getScreen() != forgeVue || !forgeInfos) return
  let l = event.getListenersList(), anciens = []
  for (let i = 0; i < l.size(); i++) anciens.push(l.get(i))
  anciens.forEach(b => event.removeListener(b))
  let c = forgeCadre(), bouton = (l, h, texte, clic) => {
    let b = $ForgeBouton.builder(Text.of(texte), clic).bounds(0, 0, Math.ceil(l * c.k), Math.ceil(h * c.k)).build()
    event.addListener(b)
    return b
  }
  forgeBoutons = [bouton(FORGE_L - 24, 22, forgeEmpreinte ? forgeInfos.braise.action : 'Forger', forgeEnvoi), bouton(16, 16, 'Fermer', () => Client.setScreen(null))]
  if (!forgeEmpreinte && forgeInfos.ville) forgeInfos.ville.choix.forEach(a => {
    forgeBoutons.push(bouton(40, 24, 'Prendre · région ' + a.couleur, () => forgeRetirer(a.couleur)))
  })
  if (forgeInfos.braise && !forgeInfos.directe) forgeBoutons.push(bouton(68, 16, forgeEmpreinte ? 'Retour' : 'Empreinte', () => {
    forgeEmpreinte = !forgeEmpreinte; forgeSur = false
    forgeVue.resize(Client, forgeVue.width, forgeVue.height)
  }))
  if (forgeEmpreinte && forgeInfos.empreintes && forgeInfos.empreintes.length > 1) {
    forgeBoutons.push(bouton(84, 16, 'Empreinte suivante', () => {
      let liste = forgeInfos.empreintes, i = liste.indexOf(forgeInfos.braise)
      forgeInfos.braise = liste[(i + 1) % liste.length]
      forgeChoisie = forgeInfos.braise.id
      forgeSur = false
      forgeVue.resize(Client, forgeVue.width, forgeVue.height)
    }))
  }
  forgePlacer()
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyPressed$Pre'), event => {
  if (!forgeVue || event.getScreen() != forgeVue) return
  let k = Number(event.getKeyCode())
  if (k == 256 && forgeSur) { forgeSur = false; event.setCanceled(true) } // Échap retire d'abord la question
  else if (FORGE_VALIDE[k]) { if (forgeTenue) event.setCanceled(true); forgeTenue = true }
})
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyReleased$Pre'), event => { if (FORGE_VALIDE[Number(event.getKeyCode())]) forgeTenue = false })
// La hauteur change quand le report est fait : les boutons suivent.
function forgePlacer() {
  let c = forgeCadre(), places = [[12, (forgeEmpreinte ? 134 : forgeCorps()) - 34], [FORGE_L - 24, 8]]
  if (!forgeEmpreinte && forgeInfos.ville) forgeInfos.ville.choix.forEach((a, i) => places.push([forgeChoixX(i), forgeCorps() + 5]))
  if (forgeInfos.braise && !forgeInfos.directe) places.push([forgeEmpreinte ? FORGE_L - 102 : 12, forgeEmpreinte ? 8 : forgeHaut() - 23])
  if (forgeEmpreinte && forgeInfos.empreintes && forgeInfos.empreintes.length > 1) places.push([12, 8])
  places.forEach((q, i) => {
    let b = forgeBoutons[i]
    if (!b) return
    b.setX(Math.floor((c.x + q[0]) * c.k))
    b.setY(Math.floor((c.y + q[1]) * c.k))
    if (i >= 2) b.active = forgeEmpreinte || forgeInfos.braise && i == places.length - 1 || !!(forgeInfos.ville && forgeInfos.ville.n)
  })
}
function forgeGain(d) {
  let n = v => String(Math.round(v * 10) / 10).replace('.', ',') + ' %'
  if (d.genre == 'arme') return 'Dégâts : +' + n(d.gain * (d.palier + 1))
  if (d.genre == 'armure') return 'Flèches et explosions : −' + n(d.gain * (d.palier + 1))
  return 'Bouclier plus solide'
}
function forgeVise(b, p, x, y, l, h) { return b && b.active && (b.isFocused() || p.dans(x, y, l, h)) }
function forgePastilles(p, x, y, n, dernier, suite) {
  for (let i = 0; i < dernier; i++) {
    p.pave(x + i * 21, y, 17, 6, 3, i < n ? FA.LAITON : FA.VIDE)
    if (i == suite) p.contour(x + i * 21, y, 17, 6, 3, 1, FA.BRUN)
  }
}
// Le serveur ne sait que les noms anglais : il envoie l'identifiant, on traduit ici.
function forgeNomEnchant(a) {
  let cle = 'enchantment.' + a.id.replace(':', '.').replace(/\//g, '.'), nom = String(Text.translate(cle).getString())
  return nom == cle ? '' : nom + (a.reste ? ' ' + a.n + ' → ' + a.reste : '')
}
// Ce que devient la neuve : la première phrase qui tient dans la largeur, une perte toujours avant le reste.
function forgeSuite(p, d) {
  let b = d.bilan, monte = b.palier > d.palier, debut = b.palier ? 'Palier ' + b.palier : '', phrases = [], n = b.pertes.length
  if (n) {
    let noms = b.pertes.map(forgeNomEnchant), baisses = b.pertes.filter(a => a.reste).length
    let nombre = (!baisses ? 'Perd ' : baisses == n ? 'Baisse ' : 'Perd ou baisse ') + n + (n > 1 ? ' enchantements' : ' enchantement')
    let dits = noms.every(a => a) ? [(!baisses ? 'Perd : ' : baisses == n ? 'Baisse : ' : 'Perd ou baisse : ') + noms.join(', '), nombre] : [nombre]
    dits.forEach(t => {
      if (b.facon) phrases.push((debut ? debut + ', façon gardée. ' : 'Façon gardée. ') + t)
      if (debut) phrases.push(debut + '. ' + t)
      phrases.push(t)
    })
  } else {
    let g = []
    if (b.facon) g.push('façon')
    if (b.gardes) g.push(b.gardes > 1 ? 'enchantements' : 'enchantement')
    if (b.ornement) g.push('ornement')
    if (!g.length) phrases.push('Passe au palier ' + b.palier + ', garde tout le reste')
    else {
      let t = (g.length > 1 ? g.slice(0, -1).join(', ') + ' et ' : '') + g[g.length - 1] + (g.length > 1 || b.gardes > 1 ? ' gardés' : b.facon ? ' gardée' : ' gardé')
      if (monte) phrases.push('Passe au palier ' + b.palier + ', ' + t)
      phrases.push(debut ? debut + ', ' + t : t.charAt(0).toUpperCase() + t.slice(1))
      if (!d.ornement) phrases.push((debut ? debut + ', tout' : 'Tout') + ' est gardé')
    }
  }
  return phrases.find(t => p.largeur(1, 9.7, t) <= FORGE_L - 72) || phrases[phrases.length - 1]
}
// Le report : la pièce détruite, puis celle qui reçoit.
function forgeDeux(p, d, neuve, x, y) {
  let perdu = [], b = d.bilan // sans bilan : l'ancien report, le palier seul
  if (!b && d.enchantements) perdu.push(d.enchantements + (d.enchantements > 1 ? ' enchantements' : ' enchantement'))
  if (d.ornement) perdu.push('ornement')
  ;[[Client.player.getOffhandItem(), d.vieux, 'Détruite' + (perdu.length ? ', avec : ' + perdu.join(', ') : ''), FORGE_MANQUE],
    [neuve, b ? b.palier : d.palier, b ? forgeSuite(p, d) : 'Passe au palier ' + d.vieux + ', garde tout le reste', b && b.pertes.length ? FORGE_MANQUE : FA.BRUN_FONCE]].forEach((q, i) => {
    let v = y + 12 + i * 46
    p.pave(x + 12, v, 38, 38, 4, FA.CASE)
    p.objet(q[0], x + 15, v + 3, 32)
    p.ecrire(3, 12, p.court(3, 12, String(q[0].getHoverName().getString()), FORGE_L - 90), x + 60, v + 11, FA.ENCRE)
    forgePastilles(p, x + 60, v + 17, q[1], d.dernier, -1)
    if (!d.refus || d.refus == 'reserve') p.ecrire(1, 9.7, p.court(1, 9.7, q[2], FORGE_L - 72), x + 60, v + 35, q[3])
  })
  if (b && b.enclume) p.ecrire(1, 9.7, 'L’enclume coûtera plus cher sur la neuve', x + 60, y + 106, FORGE_MANQUE)
  p.aplat(x + 12, y + 104 + forgePlus(d), FORGE_L - 24, 0.7, FA.FILET)
}
function forgeEcu(p, x, y, couleur) {
  // Filet brun pour détacher les couleurs claires du papier.
  for (let i = 0; i < 2; i++) {
    let c = i ? FORGE_ECUS[couleur] : FA.ENCRE_DOUCE
    p.aplat(x + i, y + i, 9 - i * 2, 6 - i, c)
    for (let j = 1; j <= 3 - i; j++) p.aplat(x + i + j, y + 5 + j, 9 - 2 * (i + j), 1, c)
  }
}
function forgeReserve(p, d, x, y, change) {
  let v = d.ville, action = 'Prendre', refus = Date.now() < d.refusJusqua
  p.aplat(x + 12, y - 2, FORGE_L - 24, 0.7, FA.FILET)
  v.choix.forEach((a, i) => {
    let b = forgeBoutons[i + 2], bx = x + forgeChoixX(i), by = y + 5
    if (!b) return
    b.active = !!v.n && !forgeAttente && !change && !forgeArret(d)
    let vise = forgeVise(b, p, bx, by, 40, 24)
    if (vise && (p.dans(bx, by, 40, 24) || action == 'Prendre')) action = 'Prendre · ' + a.couleur // la souris passe avant le clavier
    p.pave(bx, by, 40, 24, 4, !b.active ? FA.CASE : vise ? FA.LAITON_VISE : FA.LAITON)
    if (vise && b.isFocused()) p.contour(bx - 2, by - 2, 44, 28, 6, 1.2, FA.BRUN)
    p.objet(FA.objet(a.id), bx + 5, by + 4, 16)
    forgeEcu(p, bx + 25, by + 7, a.couleur)
  })
  p.ecrire(1, 10.5, 'Réserve   ' + v.n + '/' + v.maximum, x + 12, y + 14, FA.ENCRE)
  if (refus) action = d.reponse == 'plein' ? 'Sac plein' : 'Indisponible'
  else if (!v.n) action = 'À demain'
  p.ecrire(1, 9.7, action, x + 12, y + 27, refus ? FORGE_MANQUE : FA.ENCRE_DOUCE)
}
function forgeDessiner(p, d, pile) {
  let c = forgeCadre(), x = c.x, y = c.y, H = forgeHaut(), k = p.suivre('ouvert', 1, 0.16), fini = !d.complet && d.palier >= d.dernier, change = Date.now() < d.changeJusqua
  let arret = forgeArret(d), actif = !change && !d.refus && !forgeAttente && !arret
  p.aplat(0, 0, p.l, p.h, Math.round(k * 90) << 24)
  p.voile(0, (1 - k) * 8, k)
  p.ombre(x, y + 4, FORGE_L, H, 5, 10, 0x70000000)
  p.pave(x, y, FORGE_L, H, 5, FA.PAPIER)
  if (!forgeEmpreinte) {
    if (d.report) forgeDeux(p, d, pile, x, y)
    else forgeUne(p, d, pile, x, y)
  }
  let v = forgeVise(forgeBoutons[1], p, x + FORGE_L - 24, y + 8, 16, 16)
  p.pave(x + FORGE_L - 24, y + 8, 16, 16, 4, v ? FA.CLAIR : FA.CASE)
  p.centrer(1, 11, '×', x + FORGE_L - 16, y + 16, FA.ENCRE_DOUCE)
  if (d.braise && !d.directe) {
    let ex = x + (forgeEmpreinte ? FORGE_L - 102 : 12), ey = y + (forgeEmpreinte ? 8 : forgeHaut() - 23)
    let vise = forgeVise(forgeBoutons[forgeEmpreinte ? 2 : forgeBoutons.length - 1], p, ex, ey, 68, 16)
    p.pave(ex, ey, 68, 16, 4, vise ? FA.CLAIR : FA.CASE)
    let acquises = (d.empreintes || []).filter(e => e.forme > 0).length
    p.centrer(1, 9.7, forgeEmpreinte ? 'Retour' : 'Empreinte' + (acquises ? ' · ' + acquises : ''), ex + 34, ey + 8, FA.ENCRE)
  }
  if (forgeEmpreinte) {
    let e = d.braise, active = !e.refus && !change && !forgeAttente && !arret && !!d.jeton
    let refus = arret || (change ? FORGE_MOTIFS.change : d.reponse == 'braise_erreur' ? 'Échange annulé' : e.refus)
    if (d.empreintes && d.empreintes.length > 1) {
      let indice = d.empreintes.indexOf(e) + 1, cx = x + 12, cy = y + 8
      let vise = forgeVise(forgeBoutons[d.directe ? 2 : 3], p, cx, cy, 84, 16)
      p.pave(cx, cy, 84, 16, 4, vise ? FA.CLAIR : FA.CASE)
      p.centrer(1, 9.7, indice + ' / ' + d.empreintes.length + '  ›', cx + 42, cy + 8, FA.ENCRE)
    }
    p.ecrire(3, 14, e.nom || 'Braise', x + 12, y + 35, FA.ENCRE)
    if (e.forme) p.ecrire(1, 10, 'Forme ' + e.forme + ' / ' + e.formes, x + 66, y + 67, FA.ENCRE_DOUCE)
    p.objet(pile, x + 12, y + 48, 36)
    p.ecrire(1, 10.5, e.prix ? e.prix + ' méreaux · Solde ' + d.solde : e.objet && !e.forme ? 'À prendre dans Triomphes' : 'Gratuit', x + 66, y + 49, FA.ENCRE)
    if (e.objet) p.ecrire(1, 10, e.objet, x + 66, y + 84, FA.ENCRE_DOUCE)
    if (e.matieres.length) p.ecrire(1, 10, e.matieres[0][1] + ' charbons · ' + e.matieres[1][1] + ' fers', x + 66, y + 67, FA.ENCRE_DOUCE)
    p.pave(x + 12, y + 100, FORGE_L - 24, 22, 4, active ? (forgeSur ? FORGE_MANQUE : FA.LAITON) : FA.CASE)
    p.centrer(1, 10, forgeAttente ? 'Un instant…' : refus || (forgeSur ? 'Confirmer · ' + e.action : e.action), x + FORGE_L / 2, y + 111, forgeSur ? FA.PAPIER : FA.ENCRE)
    if (forgeBoutons[0]) forgeBoutons[0].active = active
    if (d.enclume) p.centrer(1, 9.7, 'Accroupissez-vous pour utiliser l’enclume ordinaire.', x + FORGE_L / 2, y + 134, FA.ENCRE_DOUCE)
    p.voile(0, 0, 1)
    return
  }
  if (!fini && d.refus != 'plus_tard') {
    let cy = y + forgeCorps() - 50 - (d.region ? 16 : 0)
    // Le coût : ce qui manque est en rouge.
    let fin = p.ecrire(1, 9.7, d.prix + ' méreaux', x + 12, cy, d.refus == 'reserve' ? FORGE_MANQUE : FA.ENCRE)
    p.ecrire(0, 9.7, 'sur ' + d.solde, fin + 4, cy, FA.ENCRE_DOUCE)
    if (d.matiere && !d.report) {
      let m = FA.objet(d.matiere), t = p.court(1, 9.7, String(m.getHoverName().getString()) + '  ' + d.en_sac + '/' + d.n, 116), w = p.largeur(1, 9.7, t)
      p.objet(m, x + FORGE_L - 32 - w, cy - 12, 16)
      p.droite(1, 9.7, t, x + FORGE_L - 12, cy, d.en_sac < d.n ? FORGE_MANQUE : FA.ENCRE)
      if (d.region) {
        let origine = 'Région ' + (d.region == 'vert' ? 'verte' : d.region)
        forgeEcu(p, x + FORGE_L - 25 - p.largeur(1, 9.7, origine), cy + 6, d.region)
        p.droite(1, 9.7, origine, x + FORGE_L - 12, cy + 14, FA.ENCRE_DOUCE)
      }
    }
  }
  // Un bouton, ou la raison pour laquelle il n'y en a pas.
  let bx = x + 12, by = y + forgeCorps() - 34, bl = FORGE_L - 24
  if (arret || change || d.refus) p.centrer(1, 9.7, p.court(1, 9.7, arret ? arret : change ? FORGE_MOTIFS.change : d.ordinaire ? 'Matière ordinaire. Il faut celle de la région.' : FORGE_MOTIFS[d.refus] || '', bl), x + FORGE_L / 2, by + 11, FA.ENCRE_DOUCE)
  else {
    let vise = forgeVise(forgeBoutons[0], p, bx, by, bl, 22)
    p.pave(bx, by, bl, 22, 4, forgeSur ? FORGE_MANQUE : vise ? FA.LAITON_VISE : FA.LAITON)
    if (vise && forgeBoutons[0].isFocused()) p.contour(bx - 2, by - 2, bl + 4, 26, 6, 1.2, FA.BRUN)
    p.centrer(1, 9.7, forgeAttente ? 'Un instant…' : forgeSur ? 'Confirmer ? La vieille pièce sera détruite' : d.report ? 'Détruire la vieille, garder la neuve' : 'Forger', x + FORGE_L / 2, by + 11, forgeSur ? FA.PAPIER : 0xff24170f | 0)
  }
  if (forgeBoutons[0]) forgeBoutons[0].active = actif
  if (d.ville) forgeReserve(p, d, x, y + forgeCorps(), change)
  p.voile(0, 0, 1)
}
// Une pièce : son nom, son palier, ce qu'elle gagne au suivant.
function forgeUne(p, d, pile, x, y) {
  p.pave(x + 12, y + 12, 44, 44, 4, FA.CASE)
  let eclat = Math.max(0, 1 - (Date.now() - forgeEclat) / 900)
  if (eclat > 0) p.lueur(x + 34, y + 34, 40, 40, Math.round(eclat * 200) << 24 | 0xf6d68c)
  p.objet(pile, x + 18, y + 18, 32)
  p.ecrire(3, 14, p.court(3, 14, String(pile.getHoverName().getString()), FORGE_L - 98), x + 66, y + 25, FA.ENCRE)
  forgePastilles(p, x + 66, y + 32, d.palier, d.dernier, d.refus ? -1 : d.palier)
  if (d.palier >= d.dernier || d.refus == 'plus_tard') return
  p.ecrire(1, 9.7, forgeGain(d), x + 66, y + 53, FA.BRUN_FONCE)
  p.aplat(x + 12, y + 65, FORGE_L - 24, 0.7, FA.FILET)
}
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre'), event => {
  if (!forgeVue || event.getScreen() != forgeVue || !forgeInfos || !Client.player) return
  event.setCanceled(true)
  try { forgePinceau.surimpression(event.getGuiGraphics(), p => forgeDessiner(p, forgeInfos, Client.player.getMainHandItem())) }
  catch (err) { if (!forgeErreur) { forgeErreur = true; console.error('[forge] écran : ' + err) } }
})
NetworkEvents.dataReceived('creux_forge_etat', event => {
  if (!Client.player) return
  if (!FA) { console.error('[forge] creux_ecrans absent : pas d’écran'); return }
  let n = event.data, ouvrir = n.getBoolean('ouvrir'), d = {}
  ;['seance', 'reponse', 'genre', 'matiere', 'refus'].forEach(k => { d[k] = String(n.getString(k)) })
  ;['palier', 'dernier', 'prix', 'n', 'en_sac', 'solde', 'vieux', 'enchantements'].forEach(k => { d[k] = n.getInt(k) })
  d.enclume = n.getBoolean('enclume')
  d.gain = n.getDouble('gain'); d.report = n.getBoolean('report'); d.ornement = n.getBoolean('ornement'); d.complet = n.getBoolean('complet')
  let bilan = String(n.getString('bilan') || '')
  if (d.report && bilan) d.bilan = JSON.parse(bilan)
  // Une réponse tardive ne rouvre pas un écran que le joueur vient de fermer.
  if (!ouvrir && (!forgeInfos || forgeInfos.seance != d.seance || Client.screen != forgeVue)) return
  d.jeton = String(n.getString('jeton_v3') || '')
  if (!d.jeton) d.refus = 'version'
  let region = String(n.getString('region')), ville = String(n.getString('ville') || '')
  if (d.matiere && !d.report && FORGE_ECUS[region]) d.region = region
  d.ordinaire = !!d.matiere && d.refus == 'matiere' && n.getBoolean('ordinaire')
  if (d.jeton && ville) d.ville = JSON.parse(ville)
  if (d.reponse == 'plein' || d.reponse == 'indisponible') { d.refusJusqua = Date.now() + 1600; forgeSon('refus') }
  if (d.reponse == 'prise' || d.reponse == 'braise_ok') forgeSon('valider')
  if (d.reponse == 'braise_erreur' || d.reponse == 'braise_refus') forgeSon('refus')
  // Si les couleurs proposées changent pendant la séance, refaire les boutons dans le même écran :
  // un second écran laisserait le premier dans la pile de creux_ecrans, vide à la fermeture.
  let couleurs = i => i && i.ville ? i.ville.choix.map(a => a.couleur + a.id).join() : ''
  let empreinte = String(n.getString('braise') || '')
  if (d.jeton && empreinte) d.braise = JSON.parse(empreinte)
  let collection = String(n.getString('empreintes') || '')
  if (d.jeton && collection) {
    d.empreintes = JSON.parse(collection)
    d.directe = String(n.getString('empreinte_directe') || '')
    d.braise = d.empreintes.find(e => e.id == (ouvrir ? String(n.getString('empreinte_defaut') || d.directe) : forgeChoisie)) || d.empreintes[0]
    forgeChoisie = d.braise.id
  }
  let actionBraise = i => i && i.braise ? i.braise.action : ''
  let nombreEmpreintes = i => i && i.empreintes ? i.empreintes.length : 0
  let refaire = couleurs(forgeInfos) != couleurs(d) ||
    nombreEmpreintes(forgeInfos) != nombreEmpreintes(d) ||
    !!actionBraise(forgeInfos) != !!actionBraise(d) || (forgeEmpreinte && actionBraise(forgeInfos) != actionBraise(d))
  if (!d.braise) forgeEmpreinte = false
  forgeInfos = d; forgeAttente = 0; forgeSur = false
  if (ouvrir) forgeOuvrir()
  else if (refaire) forgeVue.resize(Client, forgeVue.width, forgeVue.height)
  else forgePlacer()
  if (d.reponse == 'change') { d.changeJusqua = Date.now() + 1400; forgeSon('refus') }
  if (d.reponse == 'forge') { forgeEclat = Date.now(); forgeSon('valider') }
})
NetworkEvents.dataReceived('creux_forge_refus', event => {
  // Seulement la réponse à ce que montre l'écran : une réponse en retard ne remplace pas un écran déjà à jour.
  if (!forgeInfos || !forgeVue || Client.screen != forgeVue || !forgeInfos.jeton || String(event.data.getString('jeton')) != forgeInfos.jeton) return
  forgeArreter(String(event.data.getString('raison')))
})
// Au même clic, MineColonies ouvre sa fenêtre d'habitant côté client, par-dessus la nôtre. Avec une pièce à forger en main, devant
// le forgeron, on la retient ; la demande part quand même au serveur. Accroupi ou avec autre chose en main, rien ne change.
let forgeOuverte = null
const $ForgeClic = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract')
const $ForgeHabitant = Platform.isLoaded('minecolonies') ? Java.loadClass('com.minecolonies.api.entity.citizen.AbstractEntityCitizen') : null
NetworkEvents.dataReceived('creux_forge_ouverte', event => {
  let n = event.data
  forgeOuverte = n.getBoolean('actif') ? { batons: n.getBoolean('batons'), chene: n.getBoolean('chene'), brume: n.getBoolean('brume'), boucliers: n.getBoolean('boucliers'), outils: String(n.getString('outils') || '').split(','), metier: String(n.getString('metier')), baton: n.getInt('baton') } : null
})
// Un autre monde n'hérite ni du palier du bâton, ni de la forge ouverte.
ClientEvents.loggedOut(() => { forgeOuverte = null; forgeVue = null; forgeInfos = null; forgeAttente = 0; forgeSur = false })
function forgeBatonOuvert(q) {
  return !!forgeOuverte && forgeOuverte.batons && (String(q.id) != 'creux:baton_chene' || forgeOuverte.chene) && (String(q.id) != 'creux:baton_brume' || forgeOuverte.brume)
}
// Le palier que montre une pièce. Un bâton montre celui de la personne qui regarde, jamais une marque (D-291).
function forgePalierVu(pile) {
  if (pile.hasTag('creux:forge/batons')) return forgeBatonOuvert(pile) ? forgeOuverte.baton : 0
  let d = pile.get($ForgeType.CUSTOM_DATA)
  return d ? d.copyTag().getInt('creux_forge') : 0
}
function forgeForgeable(q) {
  if (q.isEmpty() || q.getCount() != 1) return false
  if (forgeOuverte.outils.includes(String(q.id))) return true
  if (q.hasTag('creux:forge/boucliers')) return forgeOuverte.boucliers
  if (['head_armor', 'chest_armor', 'leg_armor', 'foot_armor'].some(k => q.hasTag('minecraft:' + k))) return true
  return q.hasTag('creux:forge/batons') ? forgeBatonOuvert(q) : q.hasTag('creux:forge/armes')
}
NativeEvents.onEvent($ForgeClic, event => {
  if (!forgeOuverte || !$ForgeHabitant || !event.getLevel().isClientSide() || String(event.getHand()) != 'MAIN_HAND') return
  let e = event.getTarget(), p = event.getEntity()
  if (!(e instanceof $ForgeHabitant) || p.isShiftKeyDown() || p.isSpectator() || !forgeForgeable(p.getMainHandItem())) return
  let v = e.getCitizenDataView()
  if (!v || !String(v.getJob()).endsWith(forgeOuverte.metier)) return
  event.setCancellationResult('success')
  event.setCanceled(true)
})
ClientEvents.tick(() => {
  if (forgeVue && Client.screen != forgeVue) { forgeVue = null; forgeInfos = null; forgeAttente = 0; forgeSon('fermer') }
  if (forgeAttente > 0 && !--forgeAttente && forgeInfos) forgeArreter('muet') // trois secondes sans réponse
})
// Le palier, en étoiles, sous le nom ; et sous les losanges de classe de feat/raretes s'ils y sont déjà.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  let q = event.getItemStack(), n = forgePalierVu(q), l = event.getToolTip()
  if (n > 0) l.add(l.size() > 1 && /[◆◇]{5}/.test(String(l.get(1).getString())) ? 2 : Math.min(1, l.size()), Text.of('Forgé ' + '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n)) + (q.hasTag('creux:forge/batons') ? ' · tous vos bâtons' : '')).gold())
})
