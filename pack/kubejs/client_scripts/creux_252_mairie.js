// Le cadre, Échap et la navigation au clavier restent ceux de l’application.
let maChoix = '', maGel = 0, maVisible = false
const MA_IMAGES = { recolte: 'wheat', defense: 'iron_sword', habitants: 'bricks', decor: 'lantern' }
function maVolets(ouvert) {
  maSection = ''; maVisible = ouvert; maChoix = ''; maGel = 0; maConfirmation = ''
  if (!ouvert) $AvAppli.montrer('arbre_ville', true)
}
if ($AvAppli) ClientEvents.loggedOut(() => { if (maVisible) maVolets(false) })

function maProjet(m, cle) {
  for (let i = 0; i < m.familles.length; i++) {
    let n = m.familles[i].noeuds.find(q => q.cle == cle)
    if (n) return n
  }
  return null
}
function maLectureSeule(m) {
  let p = Client.player
  return m.lectureSeule || !p || p.isCreative() || p.isSpectator()
}
function maEnvoyer(v, n) {
  if (maLectureSeule(v.mairie) || v != avVue || !v.mairie.jeton || Date.now() < maGel) return
  maGel = Date.now() + 700
  Client.player.sendData('creux_mairie', { jeton: v.mairie.jeton, action: n.etat, cle: n.cle, prix: n.prix })
}
// Le bandeau conserve la phrase complète du catalogue.
const MA_COURT = {
  billot: 'L’arbre coupé se replante', epouvantail: 'Cultures deux fois plus rapides',
  lavage: 'Du métal dans le gravier', carrier: 'La pierre se casse par pans', pic: 'Pioches, seau et torches',
  guet: 'L’attaque s’annonce plus tôt', gardes: 'Trois épées et trois boucliers',
  ratelier: 'Des flèches à l’alerte', lanterne: 'Repousse les monstres ordinaires',
  arc: 'Un arc et 64 flèches', lame: 'Épée, plastron et bouclier',
  grenier: 'Du pain et des tonneaux', atelier: 'Enclume, meules et tailleurs',
  vivres: 'Repas de route pour chacun', trouvailles: 'Quatre objets pour chacun'
}
function maLigne(a, p, v, n, x, y, w, h) {
  let A = $AvAppli, choisi = n.cle == maChoix, e = n.etat, prix = n.prix === undefined ? '' : avNombre(n.prix)
  let muet = maLectureSeule(v.mairie), prendre = e == 'prendre' && !muet && !!v.mairie.jeton
  let mot = e == 'acheter' || e == 'cher' || e == 'verrou' ? prix : e == 'prendre' ? muet ? 'À prendre' : 'Prendre' : e == 'fait' ? 'Acquis' : e == 'poser' ? 'À poser' : 'En attente'
  let sous = e == 'verrou' ? 'Après ' + n.avant.join(', ') : e == 'cher' ? 'Manque ' + avNombre(n.prix - v.mairie.solde) + ' points' : e == 'prendre' ? 'Déjà à vous' : MA_COURT[n.cle] || n.phrase
  let b = Math.min(w * .43, p.largeur(1, 9, mot) + 10), bx = x + w - b - 5
  let vise = a.zone('ma_' + n.cle, x, y, prendre ? w - b - 6 : w, h, () => { maChoix = n.cle })
  if (choisi || vise) p.pave(x, y, w, h, 3, A.BOIS_VISE)
  else p.aplat(x + 5, y, w - 10, .6, A.BORD)
  if (choisi) p.contour(x, y, w, h, 3, .9, A.LAITON)
  let cy = y + h / 2
  p.ecrire(1, 9.7, p.court(1, 9.7, n.nom, bx - x - 8), x + 5, cy - 1, A.CRAIE)
  p.ecrire(0, 9, p.court(0, 9, sous, w - 10 - (prendre ? b + 3 : 0)), x + 5, cy + 9, A.DOUX)
  if (prendre) {
    let sur = a.zone('ma_part_' + n.cle, bx, cy - 9, b, 18, () => { maChoix = n.cle; maEnvoyer(v, n) })
    p.contour(bx, cy - 9, b, 18, 3, 1, sur ? A.CRAIE : A.LAITON)
  } else if (e == 'acheter' && !muet) p.pave(bx, cy - 11, b, 12, 2, A.LAITON)
  p.centrer(1, 9, p.court(1, 9, mot, b - 3), bx + b / 2, cy - (prendre ? 0 : 5), e == 'acheter' && !muet ? A.ENCRE : prendre ? A.OR : A.DOUX)
}
function maPage(a, p, v) {
  if (v.mairie.arbre) { maArbrePage(a, p, v); return }
  avActualiser()
  let A = $AvAppli, m = v.mairie, x = a.x, y = a.y, r = x + a.l
  let n = maProjet(m, maChoix) || maProjet(m, v.suivi) || m.familles[0].noeuds[0]
  maChoix = n.cle
  p.ecrire(3, 15, 'La mairie de Port-Sec', x, y + 12, A.CRAIE)
  p.droite(3, 14, avNombre(m.solde) + ' points', r, y + 12, A.OR)
  let reponse = avMot && Date.now() - avMotA < 5000
  p.ecrire(1, 9.7, p.court(1, 9.7, reponse ? avMot : 'Vous récoltez, la ville gagne des points. Choisissez ce qu’elle devient.', a.l / 2), x, y + 25, reponse ? A.OR : A.DOUX)
  p.droite(1, 9, '1 minerai, 1 bûche, 10 cultures ou 20 pierres · 1 point', r, y + 25, A.DOUX)
  let w = (a.l - 18) / 4, haut = y + 32, bas = y + a.h - 46, h = bas - haut - 29
  m.familles.forEach((f, i) => {
    let X = x + i * (w + 6)
    a.bois(X, haut, w, bas - haut, false)
    p.objet(A.objet('minecraft:' + MA_IMAGES[f.cle]), X + 6, haut + 5, 16)
    p.ecrire(3, 10.5, p.court(3, 10.5, f.nom, w - 31), X + 26, haut + 17, A.CRAIE)
    if (!f.noeuds.length) p.ecrire(1, 10, 'Bientôt', X + 8, haut + 41, A.CRAIE)
    let pas = h / 6
    f.noeuds.forEach((q, j) => maLigne(a, p, v, q, X + 3, haut + 26 + j * pas, w - 6, pas))
  })
  let Y = bas + 6, q = avNoeudDe(v, n.cle), e = n.etat
  a.papier(x, Y, a.l, 40)
  p.objet(A.objet(q.icone), x + 9, Y + 9, 22)
  p.ecrire(3, 11, p.court(3, 11, n.nom, a.l - 340), x + 38, Y + 16, A.ENCRE)
  p.ecrire(0, 9.7, p.court(0, 9.7, n.phrase, a.l - 340), x + 38, Y + 29, A.ENCRE_DOUCE)
  if (maLectureSeule(m)) {
    p.droite(1, 9.7, 'En survie seulement', r - 9, Y + 23, A.ENCRE_DOUCE)
    return
  }
  let acheter = e == 'acheter', part = e == 'prendre', pose = e == 'poser' || e == 'pose en attente' || q.pose
  let texte = acheter ? 'Acheter · ' + avNombre(n.prix) : part ? 'Prendre' : pose ? q.pose ? 'Déplacer' : 'Poser' : ''
  let agir = pose ? () => { if (Date.now() >= maGel) avAgir('poser ' + n.cle) } : () => maEnvoyer(v, n)
  if ((acheter || part) && !m.jeton) { texte = 'Me guider'; agir = () => avAgir('repere tableau') }
  let detail = e == 'verrou' ? 'Après ' + n.avant.join(', ') : e == 'cher' ? 'Manque ' + avNombre(n.prix - m.solde) + ' points' :
    (acheter || part) && !m.jeton ? 'Approchez du tableau' : acheter ? 'Points ' + avNombre(m.solde) + ' → ' + avNombre(m.solde - n.prix) : ''
  if (detail) p.droite(1, 9.7, p.court(1, 9.7, detail, texte ? 118 : 210), r - (texte ? 177 : 80), Y + 23, A.ENCRE_DOUCE)
  if (texte) a.bouton('ma_action_' + n.cle + e, r - 99, Y + 9, 92, 22, texte, A.STYLE_LAITON, null, true, agir)
  if (q.pose) a.bouton('ma_ranger', r - 171, Y + 9, 67, 22, 'Ranger', A.STYLE_PAPIER, null, true, () => avAgir('ranger ' + n.cle))
  else if (!(e == 'fait' && (q.lot || q.objet))) a.bouton('ma_suivre', r - (texte ? 171 : 74), Y + 9, 67, 22, v.suivi == n.cle ? 'Masquer' : 'Suivre', A.STYLE_PAPIER, null, true, () => avSuivre(v, n))
}

// D-434. Repère de 440 × 220. Les quatre cartouches recadrent une branche entière.
// false : seuls les acquis, achats possibles, sélection et survol portent un nom.
let maTousLesNoms = true
let maPlanche = null
const MA_CIEL = {
  billot:[177,77,'oak_log'], pic:[162,34,'iron_pickaxe'], epouvantail:[125,67,'carved_pumpkin'],
  lavage:[121,29,'cauldron'], sillons:[72,67,'golden_hoe'], carrier:[36,47,'diamond_pickaxe'],
  guet:[272,85,'campfire'], gardes:[272,52,'shield'], arc:[245,27,'bow'], lame:[303,27,'iron_sword'],
  ratelier:[326,83,'fletching_table'], lanterne:[343,56,'lantern'], pavois:[373,75,'goat_horn'], beffroi:[404,48,'bell'],
  vivres:[174,128,'cooked_beef'], trouvailles:[194,171,'bundle'], grenier:[135,143,'hay_block'],
  atelier:[148,181,'crafting_table'], halte_voyageur:[92,131,'soul_campfire'], table:[102,177,'rabbit_stew'],
  artisans:[61,145,'emerald'], ecuries:[35,171,'saddle'], etendards:[274,145,'white_banner'],
  fontaine:[337,136,'water_bucket'], illuminations:[338,169,'glow_berries'], carillon:[398,161,'music_disc_cat'],
  relais:[202,32,'lectern']
}
const MA_TEINTES = [0xffabe18a|0,0xffffa281|0,0xffffcc78|0,0xff98d9fc|0]
const MA_ROMAIN = ['', 'I', 'II', 'III']
let maConfirmation = '', maJusque = 0, maSection = ''
let maSurvol = '', maDepart = null
function maCadrer(cle) {
  maSection = cle
  maConfirmation = ''
  if (!cle) return
  let famille = avVue.mairie.familles.find(f => f.cle == cle)
  if (!famille.noeuds.some(q => q.cle == maChoix)) maChoix = famille.noeuds[0].cle
}
// Fond nul pour conserver la barre et les sous-onglets de l'application.
function maGeste(quoi, x, y) {
  if (quoi == 'ouvrir') { maDepart = null; maSurvol = ''; maSection = '' }
  if (!avVue || !avVue.mairie || !avVue.mairie.arbre) return false
  if (quoi == 'molette' && maSurvol) {
    maCadrer(x > 0 ? maSection || maSurvol : '')
    return true
  }
  if (quoi == 'appui') maDepart = maSurvol && maSection ? [x,y] : null
  if (quoi == 'relache' && maDepart && maSection) {
    let dx = x-maDepart[0], dy = y-maDepart[1]
    maDepart = null
    let i = avVue.mairie.familles.findIndex(f => f.cle == maSection)
    if (Math.abs(dx)>30) i = (i>=2 ? 2 : 0)+(dx<0 ? 1 : 0)
    if (Math.abs(dy)>30) i = (dy<0 ? 2 : 0)+i%2
    maCadrer(avVue.mairie.familles[i].cle)
  }
  return false
}
if ($AvAppli && typeof $AvAppli.fond == 'function') $AvAppli.fond('ville',null,maGeste)
function maIcone(p, cle, x, y, d) {
  p.objet($AvAppli.objet('minecraft:' + (cle ? MA_CIEL[cle][2] : 'bell')), x - d/2, y - d/2, d)
}
function maTrait(p, a, b, r, couleur) {
  let dx = b[0] - a[0], dy = b[1] - a[1], k = r / Math.max(1, Math.hypot(dx, dy))
  let x = dy * k, y = -dx * k
  p.quadrilatere(a[0]+x, a[1]+y, b[0]+x, b[1]+y, b[0]-x, b[1]-y, a[0]-x, a[1]-y, couleur)
}
function maLien(p, u, b, q) {
  let dx = b[0]-u[0], dy = b[1]-u[1]
  if (q.rang) {
    maTrait(p,u,b,2.1,0x68ffbb47)
    maTrait(p,u,b,.88,0xffffda82|0)
  } else if (q.etat == 'acheter') {
    let count = Math.ceil(Math.hypot(dx,dy)/5)
    let point = t => [u[0]+dx*t/count,u[1]+dy*t/count]
    for (let i=0; i<count; i++) maTrait(p,point(i),point(i+.64),.8,0xffedac40|0)
  } else maTrait(p,u,b,.48,0xb997a4ae|0)
}
function maArbrePage(a, p, v) {
  avActualiser()
  let A = $AvAppli, m = v.mairie, x = a.x, y = a.y, w = Math.max(165, a.l * .277)
  let l = a.l-w-5, h = a.h-34, haut = y+19, cx = x+l/2, cy = haut+h/2
  let n = maProjet(m, maChoix) || maProjet(m, v.suivi) || maProjet(m, 'epouvantail')
  let famille = m.familles.find(f => f.noeuds.includes(n))
  if (maSection && famille.cle != maSection) maSection = ''
  maChoix = n.cle
  let pos = {}, liste = [], compte = 0, total = 0, drapeau = maProjet(m, m.banniere)
  let noir = 0xff0d1b28|0, or = 0xffffbf54|0, clair = 0xffffe7ad|0
  if (!maPlanche) maPlanche = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('creux:textures/gui/mairie43.png')
  p.image(maPlanche,x,haut,l,h,0,0,0,1,650/900,0)
  p.aplat(x,haut,l,h,0x36040e1a)
  p.contour(x,haut,l,h,4,1,0xff796448|0)
  maSurvol = p.sx>=x && p.sx<x+l && p.sy>=haut && p.sy<haut+h ?
    m.familles[(p.sy<cy ? 0 : 2)+(p.sx<cx ? 0 : 1)].cle : ''
  let droite = famille.cle == 'defense' || famille.cle == 'decor'
  let bas = famille.cle == 'habitants' || famille.cle == 'decor'
  let racine = maSection ? [x+l*(droite ? .065 : .935),haut+h*(bas ? .32 : .68)] : [cx,cy-2]
  let point = (u,t) => maSection ?
    [x+l*(.5+(u-(droite ? 321 : 117))/252),haut+h*(.46+(t-(bas ? 154 : 51))/128)] :
    [x+l*u/440,haut+h*t/220]
  m.familles.forEach((f,i) => {
    let nb = f.noeuds.filter(q => q.rang).length
    compte += nb; total += f.noeuds.length
    let titre = f.nom.toUpperCase()+'   '+nb+'/'+f.noeuds.length
    let X = x+(i%2 ? l-90 : 5), Y = haut+(i<2 ? 4 : h-18), teinte = MA_TEINTES[i]
    let sur = a.zone('ma_section_'+f.cle,X,Y,85,14,() => {
      maCadrer(maSection == f.cle ? '' : f.cle)
    })
    p.pave(X,Y,85,14,3,maSection == f.cle || sur ? 0xff553820|0 : noir)
    p.contour(X,Y,85,14,3,.6,teinte)
    p.objet(A.objet('minecraft:'+MA_IMAGES[f.cle]),X+3,Y+2,10)
    p.centrer(1,9,titre,X+48,Y+7,teinte)
    if (maSection && maSection != f.cle) return
    f.noeuds.forEach(q => {
      let pt = MA_CIEL[q.cle]
      pos[q.cle] = q.cle == 'relais' && maSection ? point(209,36) : point(pt[0],pt[1])
      liste.push(q)
    })
  })
  p.ecrire(3,14,'La mairie de Port-Sec',x+2,y+13,A.CRAIE)
  p.ecrire(1,10,compte+' / '+total+' acquis',x+145,y+12,A.OR)
  if (drapeau) p.droite(1,9.5,'Bannière · '+drapeau.nom+(drapeau.pose?'':' en réserve'),x+l,y+12,A.CRAIE)
  p.droite(3,14,avNombre(m.solde)+' points',x+a.l-3,y+13,A.OR)
  // Un segment par filiation. La sélection révèle les autres chemins possibles.
  liste.forEach(q => {
    if (!q.apres.length) {
      let b = pos[q.cle], dx = b[0]-racine[0], dy = b[1]-racine[1]
      let k = 18/Math.max(Math.abs(dx),Math.abs(dy))
      maLien(p,[racine[0]+k*dx,racine[1]+k*dy],b,q)
    }
    q.apres.forEach((k,i) => {
      if (!i || maSection || q == n) maLien(p,pos[k],pos[q.cle],q)
    })
  })
  let rx = racine[0], ry = racine[1]
  p.lueur(rx,ry,35,35,0x65ffb13e)
  p.pave(rx-18,ry-17,36,34,6,clair)
  p.contour(rx-19,ry-18,38,36,6,1.4,or)
  maIcone(p,'',rx,ry-5,19)
  p.centrer(3,8.5,'Port-Sec',rx,ry+9,noir)
  liste.forEach(q => {
    let X = pos[q.cle][0], Y = pos[q.cle][1], choisi = q == n
    let c = q.rang ? clair : q.etat == 'acheter' ? or : 0xffb49d86|0
    let r = (maSection ? 12 : 7.5) + (q.sommet ? 2.5 : 0)
    let vise = a.zone('ma_'+q.cle,X-r-3,Y-r-2,r*2+6,2*r+12,() => { maChoix = q.cle; maConfirmation = '' })
    if (choisi || q.rang || vise) p.lueur(X,Y,r*2,r*2,choisi ? 0x78ffb331 : 0x4affd679)
    if (choisi || vise) p.contour(X-r-2,Y-r-2,2*r+4,2*r+4,5,1.1,or)
    p.pave(X-r,Y-r,2*r,2*r,3,q.rang ? clair : 0xff223649|0)
    p.contour(X-r,Y-r,2*r,2*r,3,1,q.rang ? 0xffc08933|0 : c)
    maIcone(p,q.cle,X,Y,2*r-3)
    if (q.cle == m.banniere) {
      p.aplat(X+r-1,Y-r-4,1,12,A.CRAIE)
      p.aplat(X+r,Y-r-4,8,6,q.pose ? 0xffed673a|0 : A.DOUX)
    }
    let part = q.etat == 'prendre'
    let signe = part ? '!' : q.max>1 && q.rang ? MA_ROMAIN[q.rang] : ''
    if (signe) {
      let bx = X-r-6, by = Y-r-4
      if (['lavage','arc','lame'].includes(q.cle)) by = Y-3
      if (q.cle == 'gardes') { bx = X+r+6; by = Y+3 }
      if (q.cle == 'guet') by = Y-r-5
      if (q.cle == 'ratelier') { bx = X+r+6; by = Y-r-4 }
      if (q.cle == 'halte_voyageur') { bx = X+r+6; by = Y-5 }
      if (q.cle == 'grenier') by = Y+5
      if (q.cle == 'lanterne') { bx = X+r+6; by = Y-3 }
      if (q.cle == 'table') { bx = X+r+6; by = Y-r-2 }
      if (q.cle == 'pic') { bx = X+r+6; by = Y+1 }
      if (q.cle == 'epouvantail') { bx = X+r+6; by = Y-r-3 }
      if (q.cle == 'vivres') { bx = X+r+6; by = Y+7 }
      let disponible = q.rang && q.etat == 'acheter'
      p.pave(bx-4,by-4.5,8,9,3,part ? 0xffae4629|0 : disponible ? or : noir)
      p.centrer(1,8,signe,bx,by,disponible ? noir : clair)
    }
    if (!maSection && !maTousLesNoms && !choisi && !vise && !q.rang && q.etat != 'acheter') return
    let taille = maSection ? 11 : 8.6, t = p.largeur(1,taille,q.nom)
    let hautNom = ['carrier','beffroi','pic','lavage','arc','lame','lanterne','relais','vivres','grenier','halte_voyageur','artisans','fontaine'].includes(q.cle)
    let cote = q.cle == 'gardes'
    let tx = cote ? X-r-t/2-6 : q.cle == 'guet' ? X+7 : q.cle == 'billot' ? X-9 : X
    let ty = cote ? Y+2 : Y+(hautNom ? -1 : 1)*(r+9)
    p.pave(tx-t/2-2,ty-(maSection ? 6.5 : 5),t+4,maSection ? 13 : 10,2,noir)
    p.centrer(1,taille,q.nom,tx,ty,choisi ? or : A.CRAIE)
    if (maSection) p.centrer(1,9,q.prix ? avNombre(q.prix)+' pts' : q.etat == 'prendre' ? 'À prendre' : 'Acquis',tx,ty+(hautNom ? -12 : 12),c)
  })
  let retour = maSection ? 'Tout voir' : 'Agrandir'
  let vise = a.zone('ma_zoom',cx-27,haut+h-17,54,14,() => { maCadrer(maSection ? '' : famille.cle) })
  p.pave(cx-27,haut+h-17,54,14,3,vise ? or : 0xff433023|0)
  p.centrer(1,9,retour,cx,haut+h-10,vise ? noir : clair)
  let info = avMot && Date.now()-avMotA<5000 ? avMot : 'Or : acquis   · · · : achat possible   ! : part à prendre   Molette : zoomer'
  let corps = 9
  while (corps>8 && p.largeur(1,corps,info)>l) corps-=.5
  p.centrer(1,corps,info,cx,haut+h+8,A.CRAIE)
  maParchemin(a,p,v,n,x+l+5,haut,w,h+15)
}
function maParchemin(a, p, v, n, x, y, w, h) {
  let A = $AvAppli, m = v.mairie, cx = x + w / 2, bas = y + h, encre = A.ENCRE, W = w - 18
  let famille = m.familles.find(f => f.noeuds.includes(n)), e = n.etat
  a.papier(x,y,w,h)
  p.contour(x+3,y+3,w-6,h-6,4,1,0xff895734|0)
  maIcone(p,n.cle,x+19,y+20,20)
  p.ecrire(1,9,famille.nom.toUpperCase(),x+34,y+15,A.ENCRE_DOUCE)
  p.droite(1,9,e == 'verrou' ? 'Verrouillé' : e == 'cher' ? 'À financer' : e == 'acheter' ? 'Achetable' : 'Acquis',x+w-9,y+15,encre)
  p.ecrire(3,12,n.nom,x+34,y+29,encre)
  let Y = y+36
  let texte = (t,c) => p.lignes(1,9,t,W,6).forEach(l => { p.ecrire(1,9,l,x+9,Y+8,c); Y+=10 })
  let niveaux = n.paliers || [{phrase:n.phrase,prix:0}]
  niveaux.forEach((q,i) => {
    let actuel = i == n.rang, prix = q.prix ? avNombre(q.prix) : '', lignes = []
    p.lignes(1,9,q.phrase,W-47,5).forEach(t => lignes.push(t))
    let H = 10*lignes.length+4
    p.pave(x+9,Y,W,H,2,actuel ? 0xffe6c286|0 : 0x22866136)
    p.pave(x+11,Y+H/2-6,12,12,2,i<n.rang ? 0xff42602f|0 : actuel ? encre : 0x33866136)
    p.centrer(1,9,MA_ROMAIN[i+1],x+17,Y+H/2,i<=n.rang ? A.CRAIE : encre)
    lignes.forEach(t => { p.ecrire(1,9,t,x+25,Y+10,encre); Y+=10 })
    Y+=4
    p.droite(1,9,prix,x+w-12,Y-H/2+3,encre)
    Y+=2
  })
  Y+=4
  let suite = famille.noeuds.filter(q => q.apres.includes(n.cle)).map(q => q.nom)
  if (e == 'verrou') {
    let details = n.avant.filter(t => !n.apres.some(k => t.indexOf(maProjet(m,k).nom) == 0))
    texte('Prérequis : '+(n.requis ? [n.requis].concat(details) : n.avant).join(' · '),0xff8a391c|0)
  }
  else if (n.requis && !n.rang) texte('Prérequis rempli : '+n.requis,A.ENCRE_DOUCE)
  if (suite.length) texte('Débloque ensuite : '+suite.join(', '),A.ENCRE_DOUCE)
  if (e == 'acheter' && !n.rang) {
    p.aplat(x+9,bas-46,W,.6,0x66866136)
    p.ecrire(1,9,'Points après achat',x+9,bas-35,A.ENCRE_DOUCE)
    p.droite(1,9,avNombre(m.solde-n.prix)+' points',x+w-9,bas-35,encre)
  }
  if (e == 'acheter' && n.rang) texte('Points après achat : '+avNombre(m.solde-n.prix),encre)
  if (e == 'cher') texte('Il manque '+avNombre(n.prix-m.solde)+' points.',encre)
  if (e == 'prendre') texte(n.commun ? 'Lot unique pour la ville.' : 'Votre part vous attend.',encre)
  if (n.bonus && !n.pose && !n.rang) texte('Bonus en bannière : '+n.bonus,encre)
  if (maLectureSeule(m)) { p.centrer(1,10,'En survie seulement',cx,bas-20,encre); return }
  let envoyer = (action, confirme) => {
    if (v != avVue || Date.now() < maGel) return false
    maGel = Date.now() + 700; maConfirmation = ''
    Client.player.sendData('creux_mairie', { jeton: m.jeton || '', action: action, cle: n.cle, rang: n.rang,
      prix: n.prix || 0, ancienne: m.banniere, confirme: !!confirme })
    return true
  }
  let bouton = (k, t, i, fn) => a.bouton('ma_' + k, x + 9, bas - 29 - i * 22, W, 20, t, i ? A.STYLE_PAPIER : A.STYLE_LAITON, null, true, fn)
  let guide = () => avAgir('repere tableau')
  if (e == 'acheter' || e == 'prendre') {
    let cle = e + n.cle + n.rang + '/' + n.prix, pret = maConfirmation == cle && Date.now() < maJusque
    let t = e == 'prendre' ? n.commun ? 'Prendre pour la ville' : 'Prendre ma part' : (pret ? 'Confirmer' : 'Acheter') + ' · ' + avNombre(n.prix) + ' points'
    bouton('action', m.jeton ? t : 'Me guider', 0, () => {
      if (!m.jeton) guide()
      else if (e == 'acheter' && !pret) { maConfirmation = cle; maJusque = Date.now() + 5000 }
      else envoyer(e)
    })
  } else if (n.rang && n.cle == 'fontaine') bouton('eau', m.jeton ? 'Remplir mon seau' : 'Me guider', 0, () => m.jeton ? envoyer('remplir') : guide())
  else if (n.rang && n.cle == 'illuminations') bouton('clair', 'Éclairer le chemin', 0, () => { if (envoyer('clair')) Java.loadClass('fr.creux.ecrans.Navigation').quitter() })
  else if (e == 'verrou' || e == 'cher') p.centrer(3, 12, avNombre(n.prix) + ' points', cx, bas - 18, encre)
  if (n.bonus && n.pose) {
    let cle = 'hisser' + n.cle + m.banniere, pret = maConfirmation == cle && Date.now() < maJusque
    if (m.banniere == n.cle) p.centrer(1, 9.5, 'Bannière active : ' + n.bonus, cx, bas - 41, encre)
    else bouton('hisser', !m.jeton ? 'Me guider' : pret ? 'Remplacer la bannière ?' : 'Hisser la bannière (' + n.bonus + ')', 1, () => {
      if (!m.jeton) guide()
      else if (m.banniere && !pret) { maConfirmation = cle; maJusque = Date.now() + 5000 }
      else envoyer('hisser', pret)
    })
  }
  if (n.ouvrage && n.rang) {
    let b = n.pose ? (W - 3) / 2 : W
    a.bouton('ma_pose', x + 9, bas - 73, b, 20, n.pose ? 'Déplacer' : 'Poser', A.STYLE_PAPIER, null, true, () => avAgir('poser ' + n.cle))
    if (n.pose) a.bouton('ma_ranger', x + 12 + b, bas - 73, b, 20, 'Ranger', A.STYLE_PAPIER, null, true, () => avAgir('ranger ' + n.cle))
  }
  if (!n.decor && (!n.rang || n.ouvrage && !n.pose || e == 'prendre')) bouton('suivre', v.suivi == n.cle ? 'Masquer' : 'Suivre', n.rang && n.ouvrage ? 1 : 2, () => avSuivre(v, n))
}
