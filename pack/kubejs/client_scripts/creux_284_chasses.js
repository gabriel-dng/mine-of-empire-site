// priority: -284
// Combats > Chasses. Les seules coordonnées viennent du repère déjà annoncé.
const $ClAppli = Platform.isLoaded('creux_ecrans') ? Java.loadClass('fr.creux.ecrans.Appli') : null
let clPages = null, clPiste = null
function clDessinerCarnet(a,p) {
  if (!clPages) { a.aller('combats'); return }
  let A = $ClAppli, x = a.x, y = a.y, largeur = a.l, lignes = 0
  clPages.forEach(g => { lignes += Math.ceil(g.lignes.length/3) })
  let entete = 36, reserve = entete+clPages.length*20+(lignes-clPages.length)*8
  reserve += (clPages.length-1)*12
  let haut = Math.min(74,Math.max(46,(a.h-reserve)/lignes))
  let defile = reserve+haut*lignes > a.h+0.01
  if (defile) {
    largeur -= 8
    y -= a.defiler('chasses_liste',x,y,largeur,a.h,reserve+haut*lignes)
  }
  let contrat = typeof cdjChasseVue == 'function' ? cdjChasseVue() : null
  let disponible = largeur - (contrat ? 140 : 0)
  let titre = clPiste ? clPiste.nom : 'Trophées de chasse'
  let lieu = clPiste ? 'En piste  ·  '+clPiste.x+' / '+clPiste.z : 'Un trophée à votre première victoire.'
  p.ecrire(3,15,p.court(3,15,titre,disponible),x,y+14,A.CRAIE)
  p.ecrire(0,9.7,p.court(0,9.7,lieu,disponible),x,y+27,A.OR)
  if (contrat) a.bouton('chasses_contrat',x+largeur-132,y+4,132,22,
    'Contrat du jour  '+contrat.n+' / '+contrat.but,A.STYLE_LAITON,null,true,() => { if (contrat.choisir) contrat.choisir(); a.detour('contrats') })
  y += entete
  let l = (largeur-16)/3
  clPages.forEach(g => {
    p.ecrire(2,11,g.titre,x,y+13,A.CRAIE)
    p.droite(1,9.7,'Vos trophées  '+g.total+' / '+g.lignes.length,x+largeur,y+13,A.OR)
    y += 20
    g.lignes.forEach((v,i) => {
      let X = x+(i%3)*(l+8), Y = y+Math.floor(i/3)*(haut+8), milieu = Y+haut/2
      if (A.ILLUSTRE) {
        if (!v.etat) { psInconnu(a, p, X, Y, l, haut); return }
        a.papier(X, Y, l, haut)
        let cote = Math.min(56, haut - 2 * A.INTERVALLE), dx = X + cote + A.MARGE
        let image = v.cle && /^[a-z0-9_-]+$/.test(v.cle) ? A.portraitChasse(v.cle) : null
        if (image) p.imageRonde(image, X + A.INTERVALLE, milieu - cote/2, cote, cote, 3)
        else { psIcone(p, 'trophee', X + (cote - 21)/2 + 4, milieu - 10.5, A.BRUN_FONCE, 3) }
        let place = X + l - A.GOUTTIERE - dx
        let prix = v.trophee ? 'Trophée acquis' + (v.lot ? ' · ' + v.lot : '') : 'Trophée à gagner'
        p.ecrire(3, 11.5, p.court(3, 11.5, v.nom, place), dx, milieu - 10, A.ENCRE)
        p.ecrire(1, A.CORPS, v.victoires ? 'Vaincu ×' + v.victoires : 'À vaincre', dx, milieu + 3, A.BRUN_FONCE)
        p.ecrire(0, 9.3, p.court(0, 9.3, prix, place), dx, milieu + 16, A.ENCRE_DOUCE)
        return
      }
      if (!v.etat) {
        a.bois(X,Y,l,haut,false)
        p.centrer(3,15,'?',X+l/2,milieu-7,A.ETEINT)
        p.centrer(1,9.7,'À découvrir',X+l/2,milieu+8,A.DOUX)
        return
      }
      a.papier(X,Y,l,haut)
      let nom = p.court(2,11,v.nom,l-24)
      p.ecrire(2,11,nom,X+12,milieu-3,A.ENCRE)
      let etat = v.victoires ? v.victoires+(v.victoires == 1 ? ' victoire' : ' victoires') : 'À vaincre'
      let prix = v.trophee ? (l < 150 ? 'Trophée' : 'Trophée acquis') : ''
      let place = l-24-p.largeur(1,9.7,prix)-8
      p.ecrire(0,9.7,p.court(0,9.7,etat,place),X+12,milieu+11,A.ENCRE_DOUCE)
      if (prix) p.droite(1,9.7,prix,X+l-12,milieu+11,A.BRUN_FONCE)
    })
    y += Math.ceil(g.lignes.length/3)*(haut+8)-8+12
  })
  if (defile) a.finDefiler()
}
function clLireVue(e) {
  try { return JSON.parse(String(e.data.getString('vue'))) }
  catch (err) { console.warn('[Chasses] Données illisibles.'); return null }
}
if ($ClAppli) {
  $ClAppli.volet('combats','chasses','Chasses')
  $ClAppli.page('chasses',clDessinerCarnet)
  $ClAppli.montrer('chasses',false)
  NetworkEvents.dataReceived('creux_chasses',e => {
    clPages = clLireVue(e)
    $ClAppli.montrer('chasses',!!clPages)
  })
  NetworkEvents.dataReceived('creux_chasse_lune',e => { clPiste = clLireVue(e) })
  ClientEvents.loggedOut(() => { clPages = null; clPiste = null; $ClAppli.montrer('chasses',false) })
}
