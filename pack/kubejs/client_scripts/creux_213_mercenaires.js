// priority: -213
// Avec creux_ecrans : « L'atelier », bas du fichier. Sans lui, ou s'il échoue : l'ancien dessin, même papier que l'étal de Port-Sec (creux_212_marchand).
let mercEcran = null, mercVueClient = null, mercBoutons = [], mercChoix = -1, mercEnvoi = false
const MERC_ENCRE = 0xff39271d | 0
const MERC_CHUTE = ['Tombé, il revient à la vague suivante,', 'à moitié de sa vie.']
const MERC_ATTAQUE = 'Même s’il tombe, l’attaque compte dans son contrat.'
function mercDisponible(d) { return d.solde - (d.reserve || 0) }
function mercCadre(e) { return [Math.floor((e.width - 286) / 2), Math.floor((e.height - 210) / 2)] }
function mercQuitter() {
  mercEcran = null
  mercEnvoi = false
  mraVif = false
  mraRang = -1
  mraMenu = false
  mraTaverne = false
  mraLong = mraConfirme = false
  if (typeof tavOublier == 'function') tavOublier()
}
function mercFermer() { mercQuitter(); Client.setScreen(null) }
NetworkEvents.dataReceived('creux_recrues_etat', e => {
  if (!mercVueClient || mercVueClient.jeton != String(e.data.getString('jeton'))) return
  let activites = JSON.parse(String(e.data.getString('activites')))
  mercVueClient.postes.forEach((poste, i) => { if (activites[i]) poste.activite = activites[i] })
})
NetworkEvents.dataReceived('creux_recrues', e => {
  if (!Client.player) return
  // Une réponse tardive ne remplace ni l'écran de mort, ni le menu, ni un écran fermé. L'achat, lui, s'annonce dans le chat.
  if (!e.data.getBoolean('ouvre') && (!mercEcran || Client.screen != mercEcran)) { mercQuitter(); return }
  mercVueClient = JSON.parse(String(e.data.getString('vue')))
  mercVueClient.jeton = String(e.data.getString('jeton'))
  // Dépenses ou Expédition ouverte entre-temps : la vue est à jour pour le retour, la page ne change pas.
  if (!e.data.getBoolean('ouvre') && typeof tavPage != 'undefined' && tavPage) {
    mraConfirme = mraLong = mercEnvoi = false; mraIndex = 0
    mercVueClient.message = '' // l'achat s'est annoncé dans le chat
    if (tavVue) tavVue.solde = mercVueClient.solde
    return
  }
  mraConfirme = false
  if (typeof tavOublier == 'function') tavOublier()
  if (!mercVueClient.compagnie || !mercEnvoi || Client.screen != mercEcran) { mraLong = false; mraIndex = 0 }
  // Seul le clic sur Gaspard donne une réplique. Une réponse à la signature reste sur la fiche.
  if (!mercEnvoi || !mercEcran || Client.screen != mercEcran) {
    mraTaverne = !!mercVueClient.accueil && mraMenuUtile()
    mraMenu = mraTaverne
  }
  mercChoix = -1
  mercEnvoi = false
  if (mraMontrer()) return
  mercMontrer()
})
function mercMontrer() {
  if (typeof CREUX_UI != 'undefined') CREUX_UI.panneauOuvrir('mercenaires')
  mercEcran = new $MarcheEcran(mercFermer, Text.of('Garde de Port-Sec'), Text.of(''))
  Client.setScreen(mercEcran)
}
NativeEvents.onEvent($MarcheInit, e => {
  if (mraVif || !mercEcran || e.getScreen() != mercEcran) return
  let l = e.getListenersList(), anciens = [], d = mercVueClient, [x, y] = mercCadre(mercEcran)
  for (let i = 0; i < l.size(); i++) anciens.push(l.get(i))
  anciens.forEach(b => e.removeListener(b))
  mercBoutons = []
  function bouton(u, v, w, h, nom, f) {
    let b = $MarcheBouton.builder(Text.of(nom), f).bounds(x + u, y + v, w, h).build()
    e.addListener(b)
    mercBoutons.push(b)
  }
  d.rangs.forEach((r, i) => bouton(12 + i * 89, 118, 84, 54, r.nom + ', ' + r.prix + ' méreaux', () => {
    if (!mercEnvoi && !d.refus) { mercChoix = i; d.message = '' }
  }))
  bouton(165, 177, 109, 21, 'Engager', () => {
    if (mercEnvoi || mercChoix < 0 || d.refus || d.rangs[mercChoix].prix > mercDisponible(d)) return
    mercEnvoi = true
    Client.player.sendData('creux_signer', { jeton: d.jeton, rang: mercChoix })
  })
  bouton(256, 9, 18, 15, 'Fermer', mercFermer)
})
// Effigie à la couleur du poste, avec casque, visière et écu.
function mercEffigie(g, x, y, a, i) {
  let teinte = 0xff000000 | a.couleur, or = 0xffefc36c | 0
  function trait(u, v, w, h, c) { g.fill(x + u, y + v, x + u + w, y + v + h, c | 0) }
  trait(3, 5, 12, 12, MERC_ENCRE)
  trait(5, 3, 8, 3, or)
  trait(4, 6, 10, 4, 0xff99958b)
  trait(3, 9, 12, 2, or)
  trait(8, 10, 2, 5, 0xffbcbab2)
  trait(8, 0, 3 + i, 3, teinte)
  trait(2, 17, 14, 9, teinte)
  trait(0, 18, 18, 3, teinte)
  trait(8, 17, 2, 9, or)
  trait(12, 19, 7, 7, MERC_ENCRE)
  trait(13, 20, 5, 5, or)
  trait(14, 26, 3, 2, MERC_ENCRE)
}
NativeEvents.onEvent($MarcheRendu, e => {
  if (mraVif || !mercEcran || e.getScreen() != mercEcran || mercBoutons.length != 5) return
  e.setCanceled(true)
  let g = e.getGuiGraphics(), [x, y] = mercCadre(mercEcran), d = mercVueClient
  if (typeof CREUX_UI != 'undefined') {
    CREUX_UI.avecPanneau(g, 'mercenaires', x+143, y+105, mercEcran.width, mercEcran.height,
      st => mercDessiner(e, g, x, y, d, CREUX_UI, st.alpha))
  } else mercDessiner(e, g, x, y, d, null, 1)
})
function mercDegatsVille(r) { return r.frappe || r.coup }
function mercDegats(r) { return mercDegatsVille(r) + ' en ville · ' + r.coup + ' en assaut' }
function mercStatutCourt(a) {
  let courts = { 'En ronde': 'Ronde', 'Au combat': 'Combat', 'Au repos': 'Repos', 'En escorte': 'Escorte', 'En retour': 'Retour' }
  let t = a.tombe ? 'À terre' : a.reste || a.permanent ? courts[a.activite] || 'Repos' : 'Libre'
  let largeur = mot => Client.font['width(java.lang.String)'](mot)
  if (largeur(t) <= 38) return t
  while (t.length && largeur(t + '…') > 38) t = t.slice(0, -1)
  return t + '…'
}
function mercDessiner(e, g, x, y, d, ui, alpha) {
  let sur = i => marcheSurvoleClient(mercBoutons[i], e.getMouseX(), e.getMouseY())
  let texte = (t,u,v,c) => marcheTraceClient(g,t,x+u,y+v,c | 0)
  let centre = (t,u,v,c) => marcheCentreeClient(g,t,x+u,y+v,c | 0)
  if (ui) ui.cadreMenu(g,x,y,286,210,{alpha:alpha})
  else {
    g.fill(0,0,mercEcran.width,mercEcran.height,0x990c0907 | 0)
    ;[0xff382417,0xffc99c55,0xfff1e5cb].forEach((c,i) => g.fill(x+i*2,y+i*2,x+286-i*2,y+210-i*2,c | 0))
  }
  texte('Garde de Port-Sec',12,13,MERC_ENCRE)
  texte(d.solde + ' méreaux',165,13,0xff734520)
  centre('×',265,12,sur(4) ? 0xffac3325 : MERC_ENCRE)
  let peintre = typeof g.blit == 'function' ? { portrait: (id, x, y, l, h, rayon, u, v, u2, v2) =>
    g.blit(id, x, y, l, h, u * h, v * h, Math.round((u2 - u) * h), Math.round((v2 - v) * h), h, h) } : null
  d.postes.forEach((a,i) => {
    let u = 12 + i * 66, ouvert = i < d.places || a.reste > 0 || a.permanent
    g.fill(x+u,y+29,x+u+64,y+65,(ouvert ? 0xff473427 : 0xff796d5d) | 0)
    if (!ouvert) { centre('Fermé',u+32,43,0xfff3e7d2); return }
    if (ui && a.reste) ui.barre(g,'merc_reste_'+i,x+u+23,y+60,39,4,a.reste/d.duree,{alpha:alpha})
    if (!mraPortrait(peintre, a, x + u + 3, y + 32, 19, 28, 0)) mercEffigie(g,x+u+3,y+32,a,i)
    texte(a.nom,u+25,36,0xffffedc5)
    texte(mercStatutCourt(a),u+24,50,0xffedc272)
  })
  texte(d.accueil || 'Contrat de ' + d.duree + ' attaques',12,71,MERC_ENCRE)
  texte(MERC_CHUTE[0],12,83,MERC_ENCRE)
  texte(MERC_CHUTE[1],12,94,MERC_ENCRE)
  let largeur = Client.font['width(java.lang.String)'](MERC_ATTAQUE)
  if (largeur <= 262) texte(MERC_ATTAQUE,12,105,MERC_ENCRE)
  else {
    let pose = g.pose()
    pose.pushPose()
    try {
      pose['translate(double,double,double)'](x + 12, y + 105, 0)
      pose['scale(float,float,float)'](262 / largeur, 1, 1)
      marcheTraceClient(g,MERC_ATTAQUE,0,0,MERC_ENCRE)
    } finally { pose.popPose() }
  }
  d.rangs.forEach((r,i) => {
    let u = 12 + i * 89, b = mercBoutons[i]
    b.active = !mercEnvoi && !d.refus
    if (ui) ui.bouton(g,'merc_rang_'+i,x+u,y+118,84,54,'',{alpha:alpha,actif:b.active,survol:sur(i),style:mercChoix == i ? 'laiton' : 'papier'})
    else marcheReliefClient(g,x+u,y+118,84,54,b.active,sur(i) || mercChoix == i)
    g.renderItem(Item.of('minecraft:' + r.arme),x+u+34,y+121)
    centre(['I','II','III'][i] + '  ' + r.nom,u+42,139,MERC_ENCRE)
    centre(r.prix + ' méreaux',u+42,150,r.prix > mercDisponible(d) ? 0xff982922 : MERC_ENCRE)
    if (r.insignes) centre('+ ' + r.insignes + ' insigne',u+42,160,0xff774222)
  })
  let r = d.rangs[mercChoix], b = mercBoutons[3]
  b.active = !!r && !d.refus && !mercEnvoi && r.prix <= mercDisponible(d)
  texte(d.message || d.refus || (!r ? 'Choisir un équipement' : !b.active && !mercEnvoi ? 'Réserve de ' + d.reserve : r.vie + ' PV'),12,180,MERC_ENCRE)
  if (r && b.active && !d.message && !d.refus) texte(mercDegats(r),12,192,MERC_ENCRE)
  let libelle = mercEnvoi ? 'En cours…' : r ? 'Engager · ' + r.prix : 'Engager'
  if (ui) ui.bouton(g,'merc_signer',x+165,y+177,109,21,libelle,{alpha:alpha,actif:b.active,survol:sur(3),style:'laiton'})
  else {
    marcheReliefClient(g,x+165,y+177,109,21,b.active,sur(3))
    centre(libelle,219,184,MERC_ENCRE)
  }
}

// ---- « L'atelier » ----
// Les gestes et les petits dessins sont ceux du comptoir (creux_240, « cpa ») : une carte se choisit d'un clic, le seul bouton en laiton engage.
let mraRang = -1, mraA = 0, mraVif = false, mraPanne = false, mraP = null, $MraPeintre = null, $MraAppli = null, $MraEcran = null
let mraTaverne = false, mraMenu = false, mraLong = false, mraConfirme = false, mraIndex = 0
const MRA_RANGS = ['I', 'II', 'III']
try {
  if (typeof Platform != 'undefined' && Platform.isLoaded('creux_ecrans')) {
    $MraPeintre = Java.loadClass('fr.creux.ecrans.Peintre'); $MraAppli = Java.loadClass('fr.creux.ecrans.Appli'); $MraEcran = Java.loadClass('net.minecraft.client.gui.screens.AlertScreen')
  }
} catch (err) { $MraPeintre = null; console.error('[Garde] ' + err) }

function mraMontrer() {
  if (!$MraPeintre || mraPanne || typeof cpaZone != 'function') return false
  let d = mercVueClient, payables = [0, 1, 2].filter(i => d.rangs[i] && d.rangs[i].prix <= mercDisponible(d))
  mercChoix = mraRang >= 0 ? mraRang : payables.length ? payables[0] : 0 // après une signature, le même équipement reste choisi
  mraRang = mercChoix
  return mraOuvrir()
}
function mraOuvrir() {
  if (!$MraPeintre || mraPanne || typeof cpaZone != 'function') return false
  if (mraVif && Client.screen == mercEcran) return true
  try {
    if (!mraP) mraP = new $MraPeintre()
    cpaNeuve()
    mraP.placer('page', 0)
    mercEcran = new $MraEcran(() => mercFermer(), Text.of(''), Text.of(''), Text.of(''), true) // titre vide : creux_ecrans y reconnaît un écran à nous
    mraVif = true
    Client.setScreen(mercEcran)
    return true
  } catch (err) { mraVif = false; mraPanne = true; console.error('[Garde] ouverture : ' + err); return false }
}
function mraIci(e) { return mraVif && !mraPanne && mercEcran && e.getScreen() == mercEcran }
function mraFaire(nom, f) { try { f() } catch (err) { mraPanne = true; console.error('[Garde] ' + nom + ' : ' + err) } }
function mraChoisir(i) {
  if (mercEnvoi) return
  mercChoix = mraRang = i
  mercVueClient.message = ''
  if (cpaClavier) cpaVise = 'agir'
  CREUX_UI.son('clic')
}
/** Ce que dit le bouton, et s'il agit. */
function mraEtat(d, r) {
  if (mercEnvoi) return ['Un instant…', false]
  if (d.refus) return [d.refus, false]
  return r.prix > mercDisponible(d) ? [cpaManque(r.prix - mercDisponible(d)), false] : ['Engager', true]
}
function mraEngager() {
  let d = mercVueClient, r = d.rangs[mercChoix]
  if (Date.now() - mraA < 450) return // un double clic n'engage qu'un garde, même si la réponse arrive entre les deux
  if (!mraEtat(d, r)[1]) { if (!mercEnvoi) CREUX_UI.son('refus'); return }
  mercEnvoi = true
  mraA = Date.now()
  CREUX_UI.son('valider')
  Client.player.sendData('creux_signer', { jeton: d.jeton, rang: mercChoix })
}
function mraPortrait(p, a, x, y, l, h, rayon) {
  if (!p || (!a.reste && !a.permanent) || typeof tavImage != 'function' || typeof TAV_GARDES == 'undefined') return false
  let image = TAV_GARDES[a.portrait]
  return !!image && tavImage(p, image, x, y, l, h, rayon, 0.12, 0)
}
// L'effigie de mercEffigie, agrandie : n fois plus grande, aux couleurs du garde.
function mraEffigie(p, x, y, n, a) {
  let t = 0xff000000 | a.couleur, or = 0xffefc36c | 0, noir = MERC_ENCRE
  ;[[3, 5, 12, 12, noir], [5, 3, 8, 3, or], [4, 6, 10, 4, 0xff99958b | 0], [3, 9, 12, 2, or], [8, 10, 2, 5, 0xffbcbab2 | 0], [8, 0, 3 + a.rang, 3, t], [2, 17, 14, 9, t], [0, 18, 18, 3, t], [8, 17, 2, 9, or], [12, 19, 7, 7, noir], [13, 20, 5, 5, or], [14, 26, 3, 2, noir]]
    .forEach(q => p.aplat(x + q[0] * n, y + q[1] * n, q[2] * n, q[3] * n, q[4]))
}
function mraPostes(p, x, y, l, h) {
  let A = $MraAppli, d = mercVueClient, w = (l - 24) / 4
  let portrait = Math.min(33, w - 47), texte = portrait + 12, disponible = w - texte - 4
  d.postes.forEach((a, i) => {
    let X = x + i * (w + 8), m = X + w / 2, ouvert = i < d.places || a.reste > 0 || a.permanent
    p.pave(X, y, w, h, 5, A.BOIS)
    p.contour(X, y, w, h, 5, 0.7, a.tombe ? A.ALERTE : A.BORD)
    if (!ouvert) { p.centrer(1, 9.7, 'Poste fermé', m, y + h / 2, A.ETEINT); return }
    if (!mraPortrait(p, a, X + 6, y + 7, portrait, h - 14, 4)) {
      if (a.reste || a.permanent) {
        p.pave(X + 6, y + 7, portrait, h - 14, 4, A.CASE)
        let n = (portrait - 6) / 18
        mraEffigie(p, X + 9, y + (h - 28 * n) / 2, n, a)
      } else p.contour(X + 6, y + 7, portrait, h - 14, 4, 0.8, A.BORD)
    }
    let u = X + texte, b = y + h / 2
    p.ecrire(1, 9.7, p.court(1, 9.7, cpaMot(a.nom), disponible), u, b - 9, A.OR)
    if (!a.reste && !a.permanent) { p.ecrire(0, 9, 'Libre', u, b + 5, A.DOUX); return }
    p.ecrire(0, 9, p.court(0, 9, a.tombe ? 'À terre' : a.activite || 'Au repos', disponible), u, b + 4, a.tombe ? 0xffffa090 | 0 : A.CRAIE)
    if (a.permanent) { p.ecrire(1, 9, 'Niv. ' + a.niveau, u, b + 17, A.OR); return }
    let pas = Math.min(13, (disponible + 2) / d.duree)
    for (let k = 0; k < d.duree; k++) p.pave(u + k * pas, b + 11, pas - 3, 4, 2, k < a.reste ? A.LAITON : A.VIDE) // une pastille par attaque encore due
  })
}
function mraRangs(p, x, y, l, h) {
  let A = $MraAppli, d = mercVueClient, w = (l - 16) / 3
  d.rangs.forEach((r, i) => {
    let X = x + i * (w + 8), cx = X + w / 2, cher = r.prix > mercDisponible(d)
    cpaCarte(p, 'r' + i, X, y, w, h, mercChoix == i, false, () => mraChoisir(i))
    let icone = Math.max(12, Math.min(47, h - 81))
    p.objet($MraAppli.objet('minecraft:' + r.arme), cx - icone / 2, y + 15, icone)
    p.centrer(1, 11, MRA_RANGS[i] + ' · ' + cpaMot(r.nom), cx, y + icone + 32, A.ENCRE)
    p.centrer(0, 9, r.vie + ' PV', cx, y + icone + 44, A.ENCRE_DOUCE)
    p.centrer(0, 9, p.court(0, 9, mercDegats(r), w - 8), cx, y + icone + 55, A.ENCRE_DOUCE)
    let bas = y + h - 10
    cpaSomme(p, r.prix, X + 8, bas, 11.5, cher ? CPA.rouge : A.ENCRE)
    if (r.insignes) p.droite(0, 9, '+ ' + r.insignes + (r.insignes > 1 ? ' insignes' : ' insigne'), X + w - 9, bas - 0.4, A.BRUN_FONCE)
  })
}
function mraFiche(p, x, y, l, h) {
  let A = $MraAppli, P = $MraPeintre, d = mercVueClient, r = d.rangs[mercChoix], cx = x + l / 2, etat = mraEtat(d, r), ok = etat[1] || mercEnvoi
  p.ombre(x, y + 4, l, h, 5, 10, 0x70000000 | 0); p.pave(x, y, l, h, 5, A.PAPIER)
  let decal = Math.min(0, (h - 248) / 2)
  p.lueur(cx, y + 45 + decal, 58, 42, P.alpha(A.LAITON, 0.3))
  p.objet(A.objet('minecraft:' + r.arme), cx - 28, y + 17 + decal, 56)
  p.centrer(3, 14, cpaMot(r.nom), cx, y + 92 + decal, A.ENCRE)
  p.centrer(0, 9.7, 'Contrat de ' + d.duree + ' attaques', cx, y + 109 + decal, A.ENCRE_DOUCE)
  let b = y + 121 + decal
  p.aplat(x + 14, b, l - 28, 0.7, A.FILET)
  let pas = Math.min(16, (h - 188 - decal) / 5)
  let ligne = (nom, t, couleur, somme) => { b += pas; p.ecrire(0, 9.7, nom, x + 14, b, A.ENCRE_DOUCE); if (somme) cpaSomme(p, t, x + l - 14 - cpaSommeL(p, t, 10.5), b, 10.5, couleur); else p.droite(1, 10.5, String(t), x + l - 14, b, couleur) }
  ligne('Vie', r.vie + ' PV', A.ENCRE, false)
  ligne('Dégâts ville / assaut', mercDegatsVille(r) + ' / ' + r.coup, A.ENCRE, false)
  if (r.insignes) ligne(r.insignes > 1 ? 'Insignes de bande' : 'Insigne de bande', r.insignes, A.ENCRE, false)
  ligne('Prix', r.prix, A.ENCRE, true)
  ligne('Bourse', ok ? d.solde + ' → ' + (d.solde - r.prix) : d.solde, ok ? A.BRUN_FONCE : A.ENCRE, true)
  let by = y + h - 42, dit = d.message && d.message != d.refus ? cpaMot(d.message) : ''
  if (dit) p.centrer(1, 9.3, dit, cx, by - 10, d.message == 'Contrat signé' ? CPA.vert : CPA.rouge)
  let v = cpaZone(p, 'agir', x + 12, by, l - 24, 30, mraEngager) && etat[1]
  p.pave(x + 12, by, l - 24, 30, 4, ok ? P.meler(A.LAITON, A.LAITON_VISE, p.suivre('agir', v ? 1 : 0, 0.1)) : A.CASE)
  p.centrer(1, 10.5, p.court(1, 10.5, cpaMot(etat[0]), l - 32), cx, by + 15, ok ? CPA.encre : A.ENCRE_DOUCE)
}
// D-312. Le module Quêtes reste propriétaire des objectifs, des reçus et de l'écran.
function mraContrats() {
  return typeof cdjDisponible == 'function' && typeof cdjOuvrir == 'function' && cdjDisponible()
}
// D-343. Le menu de Gaspard sert dès qu'il y a un choix à faire : contrats ou dépenses.
function mraMenuUtile() { return mraContrats() || typeof tavPeindre == 'function' && !!(mercVueClient && mercVueClient.depenses) }
function mraChanger(menu) {
  mraMenu = menu
  if (!menu) mraA = Date.now() // le second clic sur une carte ne doit jamais engager
  cpaZones = []
  cpaVise = menu ? 'mercenaires' : 'r' + mercChoix
  // Ne pas réarmer Entrée pendant le changement de page.
  mraP.placer('page', 0)
  CREUX_UI.son('clic')
}
function mraRetour() {
  if (typeof tavPage != 'undefined' && tavPage) { tavRetour(); return }
  if (mraConfirme && !mercEnvoi) { mraConfirme = false; return }
  if (mraLong && !mercEnvoi) { mraMode(false); return }
  if (mraTaverne && !mraMenu && !mercEnvoi && mraMenuUtile()) mraChanger(true)
  else mercFermer()
}
function mraAccueil(p) {
  let A = $MraAppli, cx = p.l / 2, cy = p.h / 2
  p.centrer(3, 16, 'Gaspard', cx, cy - 96, A.OR)
  p.centrer(0, 11, 'Que vous faut-il ?', cx, cy - 73, A.CRAIE)
  function carte(id, x, objet, nom, detail, action) {
    cpaCarte(p, id, x, cy - 49, 146, 136, false, false, action)
    p.objet(A.objet('minecraft:' + objet), x + 49, cy - 31, 48)
    p.centrer(3, 14, nom, x + 73, cy + 40, A.ENCRE)
    p.centrer(0, 10, detail, x + 73, cy + 62, A.ENCRE_DOUCE)
  }
  let cartes = [['mercenaires', 'iron_sword', 'Mercenaires', 'Défendre la ville', () => mraChanger(false)]]
  if (mraContrats()) cartes.unshift(['contrats', 'writable_book', 'Contrats', 'Voir les objectifs', () => {
    // Navigation empilerait sinon l’AlertScreen de Gaspard et le restaurerait vide sur Échap.
    mercFermer()
    cdjOuvrir()
  }])
  if (typeof tavPeindre == 'function' && mercVueClient.depenses) cartes.push(['depenses', 'bell', 'Dépenses', 'Choisir un projet', () => tavDemander('ouvrir')])
  cartes.forEach((q, i) => carte(q[0], cx + 6 + (i - cartes.length / 2) * 158, q[1], q[2], q[3], q[4]))
}
function mraMode(compagnie) {
  if (mercEnvoi) return
  mraLong = compagnie
  mraConfirme = false
  mercVueClient.message = ''
  cpaZones = []
  cpaVise = compagnie ? 'poste' + mraIndex : 'r' + mercChoix
  mraA = Date.now()
  CREUX_UI.son('clic')
}
function mraEngagement() {
  let d = mercVueClient, a = d.postes[mraIndex]
  if (mercEnvoi || Date.now() - mraA < 450) return
  if (!a.offre || d.refusPoste || mercDisponible(d) < a.offre.prix) { CREUX_UI.son('refus'); return }
  mraA = Date.now()
  if (!mraConfirme) { mraConfirme = true; CREUX_UI.son('clic'); return }
  mercEnvoi = true
  CREUX_UI.son('valider')
  Client.player.sendData('creux_garder', {jeton:d.jeton, poste:mraIndex, confirme:true})
}
function mraPeindre(p) {
  let A = $MraAppli, P = $MraPeintre, d = mercVueClient
  cpaBouger(p)
  cpaZones = []
  if (typeof tavPage != 'undefined' && (tavPage || mraLong && !mraMenu)) { tavPeindre(p); return } // les grandes images, creux_219_taverne.js
  let l = Math.min(p.l, 760) - 37.4, x = (p.l - l) / 2, h = Math.min(p.h - 92, 290), y = 49 + (p.h - 92 - h) / 2
  p.aplat(0, 0, p.l, p.h, A.FOND)
  p.lueur(p.l * 0.44, p.h * 0.47, 370, 260, P.alpha(A.LUEUR, 0.9))
  p.aplat(0, 0, p.l, 34.7, CPA.barre); p.aplat(0, 34.7, p.l, 0.7, CPA.ligne)
  if (mraMenu && !mraMenuUtile()) mraChanger(false)
  p.ecrire(2, 10, mraMenu ? 'Taverne de Port-Sec' : 'Garde de Port-Sec', x, 20.6, 0xffffe9b5 | 0)
  if (!mraTaverne && d.accueil) p.centrer(0, 10, p.court(0, 10, cpaMot(d.accueil), l - 270), p.l / 2, 20.6, A.CRAIE)
  let solde = String(Math.round(p.suivre('solde', d.solde, 0.3))), w = p.largeur(2, 10, solde)
  p.ecrire(2, 10, solde, x + l - w, 20.6, A.OR)
  if (d.reserve) p.droite(0, 9, 'La ville garde ' + d.reserve, x + l - w - 26, 20.6, A.DOUX)
  p.objet(A.objet('creux:mereau'), x + l - w - 19, 9.5, 16)
  let k = p.suivre('page', 1, 0.16), g = l - CPA.fiche - CPA.marge
  p.voile(0, (1 - k) * 9, k)
  if (mraMenu) mraAccueil(p)
  else {
    if (d.compagnie && typeof tavPeindre == 'function') {
      let u = x+g-112, v = y-7
      let sur = cpaZone(p,'compagnie',u,v,112,20,() => mraMode(true))
      p.pave(u,v,112,20,4,sur ? A.CLAIR : A.PAPIER)
      p.centrer(1,10,'À demeure  ›',u+56,v+10,A.ENCRE)
    }
    p.ecrire(2, 10, 'Vos gardes', x + 2, y + 9, A.CRAIE)
    mraPostes(p, x, y + 17, g, 62)
    p.ecrire(0, 9.7, MERC_CHUTE.join(' '), x + 2, y + 96, A.CRAIE)
    p.ecrire(0, 9.7, MERC_ATTAQUE, x + 2, y + 112, A.CRAIE)
    mraRangs(p, x, y + 124, g, h - 124)
    mraFiche(p, x + g + CPA.marge, y, CPA.fiche, h)
  }
  p.voile(0, 0, 1)
  let retour = mercEnvoi ? 'Fermer' : mraTaverne && !mraMenu && mraMenuUtile() ? 'Retour' : 'Fermer'
  let cy = p.h - 16.5, e = Math.max(12, p.largeur(1, 7.7, 'Échap') + 7), fin = e + 5 + p.largeur(0, 9, retour)
  if (cpaZone(p, 'fermer', x - 4, cy - 9, fin + 9, 18, mraRetour)) p.contour(x - 4, cy - 9, fin + 9, 18, 4, 0.7, A.BORD)
  cpaCle(p, 'Échap', x, cy); p.ecrire(0, 9, retour, x + e + 5, cy + 2.9, A.DOUX)
}
function mraPremiere() { return mraContrats() ? 'contrats' : 'mercenaires' }
function mraTouche(k) {
  if (CPA_SENS[k]) cpaViser(CPA_SENS[k][0], CPA_SENS[k][1], typeof tavPage != 'undefined' && tavPage ? tavDepart() : mraMenu ? mraPremiere() : mraLong ? 'poste' + mraIndex : 'r' + mercChoix)
  else if (k == 258) cpaSuivante()
  else if (k == 256 || k == 259) mraRetour()
  else if (k == 257 || k == 335 || k == 32) {
    if (mraMenu && !cpaClavier) {
      if (!cpaTenue) { cpaTenue = true; cpaClavier = true; cpaVise = mraPremiere() }
    } else cpaValider()
  }
  else return false
  return true
}
if ($MraPeintre) {
  NativeEvents.onEvent($MarcheInit, e => {
    if (mraIci(e)) mraFaire('ouverture', () => { cpaTenue = false; let l = [], q = e.getListenersList(); for (let i = 0; i < q.size(); i++) l.push(q.get(i)); l.forEach(w => e.removeListener(w)) })
  })
  NativeEvents.onEvent($MarcheRendu, e => {
    if (!mraIci(e)) return
    e.setCanceled(true)
    mraFaire('dessin', () => mraP.surimpression(e.getGuiGraphics(), p => mraPeindre(p)))
  })
  NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$KeyPressed$Pre'), e => { if (mraIci(e)) mraFaire('touche', () => { if (mraTouche(Number(e.getKeyCode()))) e.setCanceled(true) }) })
  NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonPressed$Pre'), e => {
    if (!mraIci(e) || e.getButton() != 0) return
    e.setCanceled(true)
    mraFaire('clic', () => { let z = cpaSous(mraP, mercEcran, e); if (z) { cpaClavier = false; z.f() } })
  })
  ClientEvents.tick(() => {
    if (!mraVif) return
    if (mraPanne) { mraVif = false; if (typeof tavPage != 'undefined' && tavPage) { mercFermer(); return }; if (Client.screen == mercEcran && mercVueClient) { mercChoix = -1; mercMontrer() } return } // l'ancien dessin prend la suite
    if (!Client.screen || !Client.player) mercQuitter()
  })
}
