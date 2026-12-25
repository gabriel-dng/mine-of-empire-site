// priority: -213
// Même papier et mêmes composants que l'étal de Port-Sec (creux_212_marchand).
let mercEcran = null, mercVueClient = null, mercBoutons = [], mercChoix = -1, mercEnvoi = false
const MERC_ENCRE = 0xff39271d | 0
function mercCadre(e) { return [Math.floor((e.width - 286) / 2), Math.floor((e.height - 176) / 2)] }
function mercFermer() { mercEcran = null; Client.setScreen(null) }
NetworkEvents.dataReceived('creux_recrues', e => {
  if (!Client.player) return
  mercVueClient = JSON.parse(String(e.data.getString('vue')))
  mercVueClient.jeton = String(e.data.getString('jeton'))
  mercChoix = -1
  mercEnvoi = false
  if (typeof CREUX_UI != 'undefined') CREUX_UI.panneauOuvrir('mercenaires')
  mercEcran = new $MarcheEcran(mercFermer, Text.of('Garde de Port-Sec'), Text.of(''))
  Client.setScreen(mercEcran)
})
NativeEvents.onEvent($MarcheInit, e => {
  if (!mercEcran || e.getScreen() != mercEcran) return
  let l = e.getListenersList(), anciens = [], d = mercVueClient, [x, y] = mercCadre(mercEcran)
  for (let i = 0; i < l.size(); i++) anciens.push(l.get(i))
  anciens.forEach(b => e.removeListener(b))
  mercBoutons = []
  function bouton(u, v, w, h, nom, f) {
    let b = $MarcheBouton.builder(Text.of(nom), f).bounds(x + u, y + v, w, h).build()
    e.addListener(b)
    mercBoutons.push(b)
  }
  d.rangs.forEach((r, i) => bouton(12 + i * 89, 84, 84, 54, r.nom + ', ' + r.prix + ' méreaux', () => {
    if (!mercEnvoi && !d.refus) { mercChoix = i; d.message = '' }
  }))
  bouton(165, 143, 109, 21, 'Engager', () => {
    if (mercEnvoi || mercChoix < 0 || d.refus || d.rangs[mercChoix].prix > d.solde) return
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
  if (!mercEcran || e.getScreen() != mercEcran || mercBoutons.length != 5) return
  e.setCanceled(true)
  let g = e.getGuiGraphics(), [x, y] = mercCadre(mercEcran), d = mercVueClient
  if (typeof CREUX_UI != 'undefined') {
    CREUX_UI.avecPanneau(g, 'mercenaires', x+143, y+88, mercEcran.width, mercEcran.height,
      st => mercDessiner(e, g, x, y, d, CREUX_UI, st.alpha))
  } else mercDessiner(e, g, x, y, d, null, 1)
})
function mercDessiner(e, g, x, y, d, ui, alpha) {
  let sur = i => marcheSurvoleClient(mercBoutons[i], e.getMouseX(), e.getMouseY())
  let texte = (t,u,v,c) => marcheTraceClient(g,t,x+u,y+v,c | 0)
  let centre = (t,u,v,c) => marcheCentreeClient(g,t,x+u,y+v,c | 0)
  if (ui) ui.cadreMenu(g,x,y,286,176,{alpha:alpha})
  else {
    g.fill(0,0,mercEcran.width,mercEcran.height,0x990c0907 | 0)
    ;[0xff382417,0xffc99c55,0xfff1e5cb].forEach((c,i) => g.fill(x+i*2,y+i*2,x+286-i*2,y+176-i*2,c | 0))
  }
  texte('Garde de Port-Sec',12,13,MERC_ENCRE)
  texte(d.solde + ' méreaux',165,13,0xff734520)
  centre('×',265,12,sur(4) ? 0xffac3325 : MERC_ENCRE)
  d.postes.forEach((a,i) => {
    let u = 12 + i * 66, ouvert = i < d.places
    g.fill(x+u,y+29,x+u+64,y+65,(ouvert ? 0xff473427 : 0xff796d5d) | 0)
    if (!ouvert) { centre('Fermé',u+32,43,0xfff3e7d2); return }
    if (ui && a.reste) ui.barre(g,'merc_reste_'+i,x+u+23,y+60,39,4,a.reste/d.duree,{alpha:alpha})
    mercEffigie(g,x+u+3,y+32,a,i)
    texte(a.nom,u+25,36,0xffffedc5)
    texte(a.tombe ? 'À terre' : a.reste ? ['I','II','III'][a.rang] + ' · ' + a.reste + '/' + d.duree : 'Libre',u+25,50,0xffedc272)
  })
  texte('Contrat de ' + d.duree + ' attaques',12,71,MERC_ENCRE)
  d.rangs.forEach((r,i) => {
    let u = 12 + i * 89, b = mercBoutons[i]
    b.active = !mercEnvoi && !d.refus
    if (ui) ui.bouton(g,'merc_rang_'+i,x+u,y+84,84,54,'',{alpha:alpha,actif:b.active,survol:sur(i),style:mercChoix == i ? 'laiton' : 'papier'})
    else marcheReliefClient(g,x+u,y+84,84,54,b.active,sur(i) || mercChoix == i)
    g.renderItem(Item.of('minecraft:' + r.arme),x+u+34,y+87)
    centre(['I','II','III'][i] + '  ' + r.nom,u+42,105,MERC_ENCRE)
    centre(r.prix + ' méreaux',u+42,116,r.prix > d.solde ? 0xff982922 : MERC_ENCRE)
    if (r.insignes) centre('+ ' + r.insignes + ' insigne',u+42,126,0xff774222)
  })
  let r = d.rangs[mercChoix], b = mercBoutons[3]
  b.active = !!r && !d.refus && !mercEnvoi && r.prix <= d.solde
  texte(d.message || d.refus || (!r ? 'Choisir un équipement' : !b.active && !mercEnvoi ? 'Bourse insuffisante' : r.vie + ' PV · ' + r.coup + ' dégâts'),12,150,MERC_ENCRE)
  let libelle = mercEnvoi ? 'En cours…' : r ? 'Engager · ' + r.prix : 'Engager'
  if (ui) ui.bouton(g,'merc_signer',x+165,y+143,109,21,libelle,{alpha:alpha,actif:b.active,survol:sur(3),style:'laiton'})
  else {
    marcheReliefClient(g,x+165,y+143,109,21,b.active,sur(3))
    centre(libelle,219,150,MERC_ENCRE)
  }
}
