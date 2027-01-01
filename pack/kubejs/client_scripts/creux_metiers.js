// priority: -314
// D-318 / D-323. Sans les onze lignes du serveur, creux_217 garde la main.
// Les intitulés de la planche anticipent les effets. Aucun droit n'est attribué par cette page.
const MET_LISTE = [
  ['epee','Combattant','touche','iron_sword','Touchez des monstres à l’épée, à la hache ou à la masse. Trois coups au plus par cible.',
    'Retour de bataille','retour_de_bataille','Ramasser son butin après le combat.'],
  ['arc','Tireur','touche','bow','Touchez des monstres à l’arc ou à l’arbalète. Trois touches au plus par cible.',
    'Prise lointaine','prise_lointaine','Rapporter le butin de ses tirs.'],
  ['minage','Mineur','point','iron_pickaxe','Seul le bloc naturel visé compte : pierre, terre, sable ou gravier 1 pt, minerai 20, diamant 100, émeraude 300.',
    'Appel du minerai','appel_du_minerai','Ramasser ses minerais à 4 blocs.'],
  ['chasse','Chasseur','prise','leather','Chassez du gibier sauvage. Les animaux d’élevage sont exclus.',
    'Longue piste','longue_piste','Ramasser son gibier à 36 blocs.'],
  ['endurance','Coureur','mètre','leather_boots','Courez à pied. La monture, le vol et la nage sont exclus.',
    'Bon train','bon_train','Courir 2 % plus vite hors combat.'],
  ['cultures','Fermier','plant','wheat','Récoltez des plants mûrs. Un même emplacement ne compte qu’une fois en dix minutes.',
    'Double récolte','double_recolte','À main nue, récolter et replanter un voisin mûr toutes les 20 cueillettes.'],
  ['batir','Bâtisseur','bloc','brick','Posez des blocs de construction. Un emplacement répété, les torches et les semis ne comptent pas.',
    'Main pleine','main_pleine','Compléter la pile avec le contenu du sac.'],
  ['bois','Bûcheron','bûche','iron_axe','Coupez des troncs naturels. Chaque bûche de l’arbre abattu compte une fois.','Relève','releve','Replanter la première pousse du sac sur la terre dégagée. Accroupi, vous la gardez.'],
  ['peche','Pêcheur','poisson','fishing_rod','Ferrez un poisson à la canne. Les déchets et le poisson pris au seau sont exclus.','Coup de ligne','coup_de_ligne','Ramener la prise dans le sac.'],
  ['cuisine','Cuisinier','portion','rabbit_stew','Préparez des aliments à la main ou retirez vos plats cuits du four.','À table','a_table','Accroupi, faites un clic droit avec un plat sur un ami qui a faim pour lui en donner un.'],
  ['magie','Arcaniste','geste','enchanted_book','Enchantez un objet ou ajoutez un ingrédient et suivez le brassage. Un sort efficace compte une fois, même en zone.','Lecture des runes','lecture_des_runes','Lire un effet de plus à la table.']
]
// Un dessin du projet s’il existe, sinon un objet du jeu. Les clés des métiers restent stables.
// D-406. Le profil de combat arrive du serveur, les métiers gardent leurs propres niveaux.
let metProfil=null
const MET_STATS = [
  ['Abondance','double_recolte','wheat',[3,5,8], r=>'+'+metDecimal(30*r)+' % de récolte'],
  ['Satiété','fond','bread',[0,1,4,9], r=>(r?'−':'')+metDecimal(60*r)+' % de faim au sprint'],
  ['Savoir-faire','main_pleine','iron_pickaxe',[2,6,7,10], r=>(r?'−':'')+metDecimal(40*r)+' % d’usure']
]
const STATS_MET_FORTES={guerrier:[0,4],archer:[1,4],magicien:[2,1]}
const MET_GLOBAL=['Force','Dextérité','Mana','Résistance','Endurance']
const MET_REPOS30 = [25,15,20,30,8,15,3,6,10,4,5]
const MET_REPOS = [20,5,90,20,5,3,3,3,20,2,10]
let metQuarante=[], metCinquante=[], metTrente=[], metEquipes={}, metCentrer=true, metPoints=false, metG=false, metCombat=[], metEquipe=0, metLibre='', metStat=-1, metProvenance='liste'
function metDecimal(n) { return String(Math.round(n*10)/10).replace('.',',') }
function metSources(j) {
  let s=MET_STATS[j], total=0
  s[3].forEach(i=>{total+=metLignes[i].n-1})
  let part=total/(49*s[3].length)
  return {total:total, part:part, effet:s[4](part)}
}
function metEstEquipe(i,n) {
  let cle=MET_LISTE[i][0]
  let choix=metEquipes[cle] || (i==0?(metCombat.indexOf(metEquipe)>=0 && metEquipe<=metLignes[i].n?metEquipe:metCombat[0]):20)
  return choix==n && ([3,4,10].indexOf(i)<0 || metLibre==cle)
}
function metPointsGagnes(i,n) {
  return MET_STATS.filter(s=>s[3].indexOf(i)>=0).map(s=>'+'+n+' '+s[0]).join(' · ')
}
function metPersonnageOuvrir() {
  if (!metLignes) return
  metProvenance=metMode=='fiche'||metMode=='niveaux'?metMode:'liste'
  metStat=-1; metMode='personnage'; metDetail=null
}
function metAnciens(i) {
  metMode='classique';cpChoix=i<7?i:0;cpNoeud=null;cpSection=''
}
function metPersonnage(a,p,A,ancien) {
  let x=a.x,y=a.y,w=a.l,h=a.h
  let sac=typeof a.depuisInventaire=='function' && a.depuisInventaire()
  if (!sac && metStat>=0) {
    let j=metStat,s=MET_STATS[j],v=metSources(j),r=Math.floor(w*.40)
    metRetour(a,'Mon personnage',()=>{metStat=-1})
    metIco(p,A,s[1],'minecraft:'+s[2],x,y,34)
    p.ecrire(3,16,s[0]+' · '+v.total,x+44,y+15,A.CRAIE)
    p.ecrire(1,10.5,v.effet,x+44,y+32,A.OR)
    p.ecrire(3,12,'Mes points par métier',x,y+58,A.CRAIE)
    s[3].forEach((i,k)=>{
      let q=MET_LISTE[i], Y=y+66+k*29, points=metLignes[i].n-1
      if(a.zone('metSource'+i,x,Y,w-r-12,27,()=>metVoir(i))) p.pave(x,Y,w-r-12,27,3,A.BOIS_VISE)
      metIco(p,A,q[0],'minecraft:'+q[3],x+4,Y+2,22)
      p.ecrire(1,10.5,q[1]+' · niveau '+metLignes[i].n,x+34,Y+17,A.CRAIE)
      p.droite(1,11,'+'+points,x+w-r-20,Y+17,A.OR)
    })
    let t=['Une chance de récolter une unité en plus à la main, à la pêche ou à la chasse.',
      'La faim du sprint diminue après le gain de Fond.',
      'Au calme, une chance de préserver votre outil après Solidité.'][j]
    a.papier(x+w-r,y,r,h)
    p.ecrire(3,12,'Effet des points',x+w-r+12,y+23,A.ENCRE)
    cpTexte(p,10,t,x+w-r+12,y+46,r-24,8,A.ENCRE_DOUCE)
    a.bouton('metStatsRetour',x,y+h-22,w-r-12,22,'Mon personnage',A.STYLE_SOMBRE,null,true,()=>{metStat=-1})
    return
  }
  if (metProvenance=='direct') {
    metRetour(a,a.depuisInventaire()?'Retour au sac':'Retour au jeu',()=>{
      metMode='liste'
      a.quitterProfil()
    })
  } else metRetour(a,'Retour',()=>{metMode=metProvenance})
  p.ecrire(3,w<440?14:17,'Mon personnage',x,y+17,A.CRAIE)
  if (!sac && ancien) a.bouton('metHistorique',x+w-158,y,158,21,'Mes autres effets',A.STYLE_SOMBRE,null,true,()=>metAnciens(metChoix))
  let q=metProfil
  if (!q) return
  let e=q.effets, pct=n=>metDecimal(n*100)+' %'
  let coups=i=>'Jusqu’à +'+pct(e.troupe[i])+' (chefs : +'+pct(e.chef[i])+')'
  let effets=[
    ['Épée, hache et masse',coups(0)],
    ['Tirs et trident : jusqu’à +'+pct(e.troupe[1])+' (chefs : +'+pct(e.chef[1])+')','Critiques jusqu’à +'+pct(e.critique)+', esquive '+pct(e.esquive)],
    [q.mana?'Réserve de '+e.reserve+' mana (soins inchangés)':'Sorts offensifs',coups(2)],
    [e.resistance?'Jusqu’à '+pct(e.resistance)+' de dégâts reçus en moins':'Aucune réduction supplémentaire','Rempart peut relever la limite des protections.'],
    [metDecimal(q.coeurs)+' cœurs au total','Gains du Coureur inclus']
  ]
  let cc={guerrier:'Guerrier',archer:'Archer',magicien:'Magicien',neutre:'Sans classe'}
  let court=h<205, fin=court?19:40, marge=court?1:3
  let pas=(h-29-fin)/5, portrait=Math.min(128,Math.floor(w*.20)), haut=pas*5-marge
  let cx=x+portrait/2, petit=w<520 || pas<32
  p.pave(x,y+26,portrait-4,haut,4,A.BOIS)
  p.centrer(3,w<360?8:petit?10:13,cc[q.classe],cx-2,y+37,A.CRAIE)
  p.centrer(1,w<360?8:10,'Niveau '+q.niveau,cx-2,y+haut+15,A.OR)
  if (typeof p.vivant=='function' && Client.player) {
    p.vivant(Client.player,x+2,y+46,portrait-8,haut-40,Math.min((haut-44)/2,(portrait-10)*.65))
  }
  let images=['force','dexterite','mana','resistance','endurance']
  let objets=['iron_axe','arrow','amethyst_shard','shield','golden_apple']
  let X=x+portrait, t=Math.min(28,pas-7), gauche=X+t+10
  let debut=gauche+(w<360?78:petit?108:135)
  let petitCorps=court||w<360?7:petit?9:9.5
  let ligne=court?8:11
  function ajuster(f,taille,texte,place) {
    if (typeof p.largeur!='function') return taille
    while (taille>4 && p.largeur(f,taille,texte)>place) taille-=.25
    return taille
  }
  MET_GLOBAL.forEach((nom,i)=>{
    let Y=y+26+i*pas, cy=Y+(pas-marge)/2, valeur=q.total[i], gain=valeur-q.objets[i]-10
    let forte=!!STATS_MET_FORTES[q.classe] && STATS_MET_FORTES[q.classe].indexOf(i)>=0
    p.pave(X,Y,x+w-X,pas-marge,4,forte?A.BOIS_VISE:A.BOIS)
    metIco(p,A,'stat_'+images[i],'minecraft:'+objets[i],X+5,cy-t/2,t)
    p.ecrire(3,court?7:petit?10:12,nom,gauche,cy-1,forte?A.OR:A.CRAIE)
    p.droite(3,court?7:petit?11:13,String(valeur),debut-12,cy-1,A.OR)
    p.jauge(gauche,cy+1,debut-gauche-12,court?0.5:1.5,Math.min(1,valeur/110),A.CREUX,forte?A.OR:A.LAITON)
    let origine='Niveau +'+gain+(q.objets[i]?'   Objets +'+q.objets[i]:'')
    p.ecrire(1,ajuster(1,petitCorps,origine,debut-gauche-6),origine,gauche,cy+ligne,A.DOUX)
    effets[i].forEach((texte,j)=>{
      let f=j?0:1, taille=ajuster(f,court?7:petit?9:10,texte,x+w-debut-5)
      p.ecrire(f,taille,texte,debut,cy-1+j*ligne,j?A.DOUX:A.CRAIE)
    })
  })
  let l=(w-10)/3,Y=y+h-fin
  MET_STATS.forEach((s,j)=>{
    let X=x+j*(l+5),v=metSources(j),vise=!sac && a.zone('metStat'+j,X,Y,l,fin,()=>{metStat=j})
    p.pave(X,Y,l,fin,4,vise?A.PAPIER:A.BOIS)
    let titre=s[0]+'   '+v.total, taille=ajuster(1,court?8:11,titre,l-12)
    p.ecrire(1,taille,s[0],X+6,Y+(court?8:15),vise?A.ENCRE:A.CRAIE)
    p.droite(1,taille,String(v.total),X+l-6,Y+(court?8:15),vise?A.BRUN:A.OR)
    p.ecrire(0,ajuster(0,court?7:9.5,v.effet,l-12),v.effet,X+6,Y+(court?16:30),vise?A.ENCRE_DOUCE:A.DOUX)
  })
}
const MET_POUVOIRS = [
  [['Parade','parade','shield'],['Interruption','interruption','crossbow'],['Désarmement','desarmement','iron_axe'],['Percée','percee','iron_sword']],
  [['Torche à distance','torche_distance','torch'],['Signal coloré','signal_colore','firework_rocket'],['Grappin','grappin','tripwire_hook'],['Tyrolienne','tyrolienne','lead']],
  [['Lampe de mine','lampe_de_mine','lantern'],['Écoute du filon','ecoute_du_filon','amethyst_shard'],['Escalier de mine','escalier_de_mine','stone_stairs'],['Galerie 3 × 3','galerie','rail']],
  [['Traces fraîches','traces_fraiches','rabbit_hide'],['Cri animal','cri_animal','goat_horn'],['Pas feutrés','pas_feutres','feather'],['Grand cerf','grand_cerf','goat_horn']],
  [['Saut de haie','saut_de_haie','oak_fence'],['Glissade','glissade','ice'],['Course sur l’eau','course_sur_eau','water_bucket'],['Course en groupe','course_en_groupe','golden_boots']],
  [['Semer un sillon','sillon','wheat_seeds'],['Rassembler les bêtes','rassemblement','bell'],['Labourer une parcelle','labour','iron_hoe'],['Grande moisson','grande_moisson','hay_block']],
  [['Poser une rangée','rangee','bricks'],['Remplacer un bloc','remplacement','chiseled_stone_bricks'],['Dresser un mur','mur','brick_wall'],['Reproduire un étage','etage','scaffolding']],
  [['Élagage','elagage','shears'],['Descente du tronc','descente_tronc','vine'],['Bosquet','bosquet','oak_sapling'],['Faire pousser un géant','arbre_geant','spruce_log']],
  [['Amorce','amorce','wheat_seeds'],['Lancer lointain','lancer_lointain','fishing_rod'],['Pêche dans la lave','peche_lave','lava_bucket'],['Prise légendaire','prise_legendaire','tropical_fish']],
  [['Dresser une assiette','assiette','bowl'],['Fournées','fournees','smoker'],['Flamber un plat','flambe','blaze_powder'],['Banquet fortifiant','banquet','cake']],
  [['Glyphe lumineux','glyphe','glow_ink_sac'],['Attirer un objet','attirance','compass'],['Baliser le retour','balise_retour','soul_lantern'],['Passage collectif','passage','ender_pearl']]
]
const MET_GESTE20 = [
  'Arme en main, parez une flèche de face en 0,6 seconde pour renvoyer la moitié d’un coup.', 'Arc ou arbalète en main, visez une surface jusqu’à 16 blocs pour poser une torche du sac.',
  'Pioche en main et sous terre, voyez dans le noir pendant une minute.',
  'Repérez les traces de trois bêtes sauvages visibles à 20 blocs.',
  'Au sol, face à une clôture proche, sautez par-dessus.',
  'Graines en main, visez le dessus des sillons pour planter jusqu’à quatre graines.',
  'Blocs de construction en main, visez le dessus du sol pour en poser jusqu’à trois.',
  'Cisailles en main, visez un feuillage naturel pour tailler jusqu’à trois blocs.',
  'Ligne en eau libre, offrez une graine de blé pour gagner deux secondes d’attente.',
  'Plat en main, visez trois cadres à plat sur une table. Une portion par cadre vide.',
  'Tracez un signe de lumière sur la surface visée à 12 blocs au plus.'
]
const MET_EXPLICATIONS = [
  ['', 'Jusqu’à 3 blocs, coupe certains tirs, sorts ou charges : 40 % de l’arme, étourdit 1 seconde.', 'Jusqu’à 3 blocs : 30 % de l’arme, ne frappe plus 3 secondes, subit jusqu’à +10 % du groupe.', 'Foncez jusqu’à 8 blocs : 60 % de l’arme sur 4 ennemis au plus, arrêt avant les obstacles.'],
  ['Fixer une torche sur la paroi visée.', 'Arc ou arbalète en main, envoyez un signal orange au-dessus de vous.', 'Se hisser à un point d’ancrage visible.', 'Tendre une ligne que les autres peuvent emprunter.'],
  ['Éclairer le front de taille.', 'Pioche en main, écoutez dans un rayon de quatre blocs. Le son indique la présence de minerai.', 'Pioche en main, visez un mur de roche profond pour creuser un escalier (descendant si accroupi). Confirmez sous 8 secondes. Repos : 1 minute.', 'Pioche en main, visez un mur de roche profond pour creuser une galerie de 3 × 3. Confirmez sous 8 secondes. Le terrain peut refuser. Repos : 2 minutes.'],
  ['Voir les empreintes du gibier.', 'Appelez jusqu’à deux bêtes sauvages visibles à douze blocs.', 'Approcher sans effrayer sa proie.', 'Suivre la piste du grand cerf pour son trophée.'],
  ['Franchir une haie en courant.', 'Après 15 secondes au calme, glissez dans un passage haut d’un bloc.', 'Traverser une étendue d’eau en courant.', 'Donner le même train à ses compagnons.'],
  ['Semer en ligne avec ses graines.', 'Graines, carotte ou pomme de terre en main, appelez six bêtes nées chez vous à dix blocs.', 'Préparer plusieurs sillons à la houe.', 'Moissonner les plants mûrs d’un champ.'],
  ['Aligner plusieurs blocs du sac.', 'Visez un bloc simple que vous venez de poser. Pendant une minute, échangez-le contre celui en main.', 'Monter un mur avec ses matériaux.', 'Prévisualiser puis bâtir un étage avec les blocs du sac.'],
  ['Couper les branches du tronc.', 'Cisailles en main, au bord du vide près du tronc, descendez au ralenti pendant 3 secondes.', 'Replanter plusieurs pousses du sac.', 'Visez la terre à ciel ouvert et confirmez sous 8 secondes. Quatre pousses d’épicéa du sac donnent un arbre de 20 blocs (repos : 1 heure). Ce bois ne fait pas progresser.'],
  ['Amorcer la zone de pêche.', 'Canne en main, lancez plus loin ou relancez votre flotteur pendant les premiers instants du vol.', 'Remonter des prises décoratives de la lave.', 'Pêcher un trophée à exposer.'],
  ['Présenter son plat sur une assiette.', 'Visez un feu de camp allumé pour y déposer jusqu’à quatre portions du même aliment cru.', 'Flamber le plat préparé.', 'Partager un repas qui retarde la faim hors combat.'],
  ['Tracer un signe qui éclaire.', 'Visez un objet que vous avez jeté à dix blocs au plus. Il revient dans votre sac.', 'Poser un repère pour le retour.', 'Aperçu : permettra au groupe de rejoindre votre balise contre une perle, avec retour sous 60 secondes (repos : 20 minutes).']
]
// Les rangs suivants renforcent le geste du niveau 15, y compris au niveau 50.
const MET_PROGRES = [
  ['Butin de mêlée',4,6,8,12,'blocs'], ['Butin de tir',8,12,16,24,'blocs'],
  ['Ramassage',4,6,8,12,'blocs'], ['Gibier',36,40,44,48,'blocs'],
  ['Course hors combat',2,4,6,8,'%'], ['Un voisin toutes les',20,10,7,5,'cueillettes'],
  ['Remplir dès qu’il reste',1,4,8,16,'blocs']
]
function metRenfort(i,n) {
  let r=MET_PROGRES[i]
  if (!r || n<15) return ''
  let v=r[n>=50?4:n>=35?3:n>=25?2:1]
  return r[0]+' '+v+' '+(v==1?'bloc':r[5])+'.'
}
let metSeuils = null, metLignes = null, metChoix = 2, metMode = 'liste', metDetail = null, metDernier = null
function metNiveau(cle) {
  if (!metLignes) return null
  let i = MET_LISTE.findIndex(q => q[0] === cle)
  return i >= 0 && metLignes[i] ? {nom: MET_LISTE[i][1], niveau: metLignes[i].n} : null
}
function metVueActive() { return !!metLignes }
function metNomRecolte(id) {
  return metLignes && ({minerais:'Mineur',bois:'Bûcheron',cultures:'Fermier',pierre:'Mineur',terres:'Mineur'})[id]
}
function metAccesProfil(actif) {
  if ($CpAppli && typeof $CpAppli.profilDisponible=='function') $CpAppli.profilDisponible(actif)
}
function metEffacer() {
  metAccesProfil(false)
  metProfil=null;metPoints=false;metG=false;metCombat=[];metTrente=[];metQuarante=[];metCinquante=[];metEquipes={};metStat=-1
  metLignes = null; metSeuils = null; metMode = 'liste'; metChoix = 2; metDernier = null; metDetail = null
  if ($CpAppli) $CpAppli.volet('competences', 'competences', 'Arbre')
}
function metVoir(i) { metCentrer=true; metChoix = i; metMode = 'fiche'; metDetail = null; cpSection = '' }
function metVueOuvrir(id) {
  if (!metLignes) return false
  let i = MET_LISTE.map(q => q[0]).indexOf(String(id))
  if (i < 0) { metMode = 'classique'; return false }
  metVoir(i)
  if ($CpAppli) $CpAppli.ouvrir('competences')
  return true
}
function metPouvoirs(i) {
  let q = MET_LISTE[i], l = [], b = cpBareme[i], e = cpEtats[i]
  if (i < 7 && b && e) {
    let v = CP_PRATIQUES[i]
    if (b.forces.length) l.push([3, v.passif, CP_IMAGES[v.image], v.image, v.dit(b.regles), e.niveau >= 2])
    for (let j = 0; j < 2; j++) if (b.talents[j].length) {
      let t = CP_TALENTS[i][j]
      l.push([j ? 10 : 6, t.nom, CP_IMAGES[t.image], t.image, t.texte(b.talents[j]), e.niveau >= (j ? 5 : 3)])
    }
  }
  let actuel=metLignes[i], action=actuel.n>=25 && MET_PROGRES[i]?metRenfort(i,actuel.n):q[7]
  l.push([15, q[5], q[6], 'minecraft:' + q[3], action, actuel.ouvert15 && actuel.n>=15,false,actuel.ouvert15])
  MET_POUVOIRS[i].forEach((v,j) => {
    let n=20+10*j, ouvert=i==0?metCombat.indexOf(n)>=0:(j==0&&actuel.ouvert20 || j==1&&metTrente.indexOf(q[0])>=0 || j==2&&metQuarante.indexOf(q[0])>=0 || j==3&&metCinquante.indexOf(q[0])>=0)
    let texte=j==0?MET_GESTE20[i]:MET_EXPLICATIONS[i][j]
    if (i==0 || j<=1) texte+=' Repos de '+(i==0?[20,25,45,45][j]:j==1?MET_REPOS30[i]:MET_REPOS[i])+' s.'
    if (i==0) texte+=' Chefs et élites à moitié, sans contrôle.'
    l.push([n,v[0],v[1],'minecraft:'+v[2],texte,ouvert&&actuel.n>=n,false,ouvert,
      j==3 && MET_PROGRES[i] ? q[5]+' : '+metRenfort(i,50) : ''])
  })
  return l
}
function metLire(d) {
  let brut = String(d.getString('etat')), b = String(d.getString('bareme'))
  if (!brut) { metEffacer(); return }
  let seuils = b ? JSON.parse(b) : metSeuils, lignes = JSON.parse(brut)
  let suite = MET_LISTE.map(q => {
    let s = seuils[q[0]], e = lignes[q[0]]
    if (!Array.isArray(s) || s.length != 50 || s[0] !== 0 || s.some((n,k) => typeof n!='number' || !isFinite(n) || k && n <= s[k-1])
        || !Array.isArray(e) || e.length<3 || e.length>5 || e.slice(3).some(b=>typeof b!='boolean')
        || e.slice(0,3).some(n=>typeof n!='number'|| !isFinite(n) || n<0)
        || !(e[0] >= 1 && e[0] <= 50 && e[0] == Math.floor(e[0]))
        || !isFinite(e[1]) || e[1] < s[e[0]-1] || e[0] < 50 && e[1] >= s[e[0]]) throw 'Données invalides pour ' + q[0]
    let n = e[0], max = n == 50, total = e[1], depart = e[2]
    if (q[0] == 'minage') {
      s = s.map(x => x * 20)
      total = Math.floor(total * 20 + 1e-8)
      total = Math.max(s[n-1], max ? total : Math.min(total, s[n]-1))
      depart *= 20
    }
    let bas = s[n-1], haut = s[n]
    return { n:n, total:total, depart:depart, ouvert15:e[3]===true, ouvert20:e[4]===true, max:max, fait:total-bas, besoin:max ? 0 : haut-bas,
      reste:max ? 0 : haut-total, part:max ? 1 : (total-bas)/(haut-bas), seuils:s }
  })
  let avant = metLignes
  metLignes = suite; metSeuils = seuils
  metProfil=lignes.personnage||null
  if (!metProfil && metMode=='personnage') metMode='liste'
  metPoints=lignes.points===true; metG=lignes.touche===true
  metAccesProfil(metPoints && !!metProfil)
  metTrente=Array.isArray(lignes.trente)?lignes.trente:[]
  metQuarante=Array.isArray(lignes.quarante)?lignes.quarante:[]
  metCinquante=Array.isArray(lignes.cinquante)?lignes.cinquante:[]
  metEquipes=lignes.equipes||{}
  metCombat=Array.isArray(lignes.combattant)?lignes.combattant.filter(n=>[20,30,40,50].indexOf(n)>=0):[]
  metEquipe=Number(lignes.equipe||0);metLibre=String(lignes.libre||'')
  if (!metPoints && metMode=='personnage') metMode='liste'
  if (!metPoints && metDetail && !metDetail[6]) metDetail=metPouvoirs(metChoix).find(o=>o[0]==metDetail[0])||null
  if ($CpAppli) $CpAppli.volet('competences', 'competences', 'Métiers')
  if (!avant || b) return
  suite.forEach((v,i) => {
    let plus = v.total-avant[i].total
    if (plus <= 0) return
    let d = metDernier, t = Date.now()
    metDernier = {i:i, q:plus+(d && d.i == i && t-d.t < 20000 ? d.q : 0), t:t}
    if (v.n <= avant[i].n) return
    if (!$CpAppli || !$CpAppli.montre('competences')) metVoir(i)
    let suite=v.ouvert15 && v.n>=15 && avant[i].n<15?'\n'+MET_LISTE[i][5]:''
    metPouvoirs(i).forEach(o=>{ if(o[0]>=20 && o[5] && avant[i].n<o[0]) suite+='\n'+o[1] })
    if (metPoints) suite='\n'+metPointsGagnes(i,v.n-avant[i].n)+suite
    if (typeof CREUX_UI != 'undefined' && CREUX_UI.annoncer)
      CREUX_UI.annoncer(MET_LISTE[i][1]+' · niveau '+v.n, metUnite(i, v.total)+' en tout'+suite, 'fete', 2800, 'minecraft:'+MET_LISTE[i][3])
  })
}
NetworkEvents.dataReceived('creux_metiers50', e => cpGarde('métiers', () => {
  try { metLire(e.data) } catch (err) { metEffacer(); throw err }
}))
ClientEvents.loggedOut(metEffacer)
function metNombre(n) { return cpMilliers(Math.floor(n))+(n%1 ? ',5' : '') }
function metUnite(i,n) { return metNombre(n)+' '+MET_LISTE[i][2]+(n >= 2 ? 's' : '') }
function metIco(p, A, cle, objet, x, y, t) {
  let img = cle && $CpIllustrations ? $CpIllustrations.competence(cle) : null
  if (img && typeof p.imageRonde == 'function') p.imageRonde(img,x,y,t,t,3)
  else { let z = Math.min(24,t); p.objet(A.objet(objet),x+(t-z)/2,y+(t-z)/2,z) }
}
function metLigne(a,p,A,i,x,y,w,h,large) {
  let q=MET_LISTE[i], v=metLignes[i], ici=metChoix==i, vise=a.zone((large?'metTous':'metCourts')+i,x,y,w,h,()=>metVoir(i))
  if (vise || ici) p.pave(x,y,w,h,4,A.BOIS_VISE)
  if (ici) p.pave(x,y+3,2,h-6,1,A.LAITON)
  let t=Math.min(h-4,large?26:22), c=y+h/2
  metIco(p,A,q[0],'minecraft:'+q[3],x+6,c-t/2,t)
  if (!large) {
    p.ecrire(3,10,p.court(3,10,q[1],w-52),x+32,c-1,ici?A.OR:A.CRAIE)
    p.jauge(x+32,c+5,w-56,3,v.part,A.CREUX,A.LAITON)
    p.droite(1,11,String(v.n),x+w-5,c+4,A.OR)
    return
  }
  let nx=x+Math.min(126,w*.38), px=x+Math.min(196,w*.55)
  p.ecrire(3,11,p.court(3,11,q[1],nx-x-55),x+36,c+4,ici?A.OR:A.CRAIE)
  p.droite(3,12,String(v.n),nx,c+4,A.OR)
  p.jauge(nx+7,c-2,px-nx-16,4,v.part,A.CREUX,A.LAITON)
  let suivant=metPouvoirs(i).find(o=>o[0]>v.n)
  if (suivant) {
    metIco(p,A,suivant[2],suivant[3],px,c-10,20)
    p.ecrire(1,9.7,p.court(1,9.7,suivant[1],w-(px-x)-49),px+25,c+3,A.CRAIE)
    p.droite(1,9.7,String(suivant[0]),x+w-6,c+3,A.DOUX)
  } else p.ecrire(0,9.7,v.max?'Maîtrise':'À venir',px,c+3,A.DOUX)
}
function metListe(a,p,A,x,y,w,h,large) {
  let pas=h/Math.max(1,Math.floor(h/(large?30:26)))
  let d=a.defiler(large?'metTous':'metCourts',x,y,w,h,MET_LISTE.length*pas)
  try {
    for(let i=0;i<MET_LISTE.length;i++) metLigne(a,p,A,i,x,y-d+i*pas,w,pas-2,large)
  } finally { a.finDefiler() }
}
function metJauge(p,A,i,x,y,w,papier) {
  let v=metLignes[i], encre=papier?A.ENCRE:A.OR, doux=papier?A.ENCRE_DOUCE:A.DOUX
  p.ecrire(3,12,p.court(3,12,v.max?'Maîtrise atteinte':'Encore '+metUnite(i,v.reste),w),x,y,encre)
  p.jauge(x,y+8,w,5,v.part,papier?A.VIDE:A.CREUX,papier?A.BRUN:A.LAITON)
  p.ecrire(1,9.7,v.max?metUnite(i,v.total):metNombre(v.fait)+' / '+metUnite(i,v.besoin),x,y+27,doux)
  if (!v.max) p.droite(1,9.7,'Niveau '+(v.n+1),x+w,y+27,doux)
}
function metEntete(p,A,i,x,y,w,papier) {
  let q=MET_LISTE[i], v=metLignes[i]
  metIco(p,A,q[0],'minecraft:'+q[3],x,y,34)
  p.ecrire(3,16,p.court(3,16,q[1],w-42),x+42,y+15,papier?A.ENCRE:A.CRAIE)
  p.ecrire(1,10,'Niveau '+v.n+' sur 50',x+42,y+30,papier?A.ENCRE_DOUCE:A.DOUX)
}
function metEnsemble(a,p,A,ancien) {
  let x=a.x,y=a.y,h=a.h,r=Math.min(218,Math.max(170,Math.floor(a.l*.36))),w=a.l-r-8,i=metChoix
  p.ecrire(3,w<320?12:16,'11 métiers',x,y+16,A.CRAIE)
  p.droite(1,9.7,'Niveau',x+Math.min(126,w*.38)+16,y+16,A.DOUX)
  p.ecrire(1,9.7,'Prochain pouvoir',x+Math.min(196,w*.55),y+16,A.DOUX)
  metListe(a,p,A,x,y+24,w,h-24,true)
  x+=w+8
  if(ancien || metPoints) {
    h-=26
    a.bouton('metClassique',x,y+h+4,r,22,metPoints?'Mon personnage':'Gains actifs et détails',A.STYLE_SOMBRE,null,true,()=>{
      if (metPoints) metPersonnageOuvrir(); else metAnciens(metChoix)
    })
  }
  a.papier(x,y,r,h); x+=12; w=r-24
  metEntete(p,A,i,x,y+10,w,true)
  metJauge(p,A,i,x,y+64,w,true)
  let bas=y+h-12

  a.bouton('metVoir',x,bas-24,w,24,'Voir le métier',A.STYLE_LAITON,null,true,()=>metVoir(i))
  if (bas-y>=163) cpTexte(p,9.7,MET_LISTE[i][4],x,y+112,w,Math.floor((bas-y-136)/12),A.ENCRE_DOUCE)
}
function metRetour(a,texte,action) {
  if (typeof a.retourInterne == 'function') a.retourInterne(texte,action)
}
function metPapier(a,p,A,i,x,y,w,h) {
  let v=metLignes[i], prochain=metPouvoirs(i).find(o=>o[0]>v.n), effet=metDetail||prochain
  a.papier(x,y,w,h); x+=12; w-=24
  let famille=cpRecoltes(-1).find(f=>f.id==({minage:'minerais',bois:'bois',cultures:'cultures'})[MET_LISTE[i][0]])
  if (effet) {
    let titre=effet[6]?'Progression':metDetail?'Pouvoir':'Prochain pouvoir'
    p.ecrire(3,10.5,titre,x,y+19,A.ENCRE)
    p.droite(1,9.7,'Niveau '+effet[0],x+w,y+19,A.BRUN_FONCE)
    let taille=Math.min(64,Math.max(28,h-182))
    metIco(p,A,effet[2],effet[3],x+(w-taille)/2,y+27,taille)
    p.centrer(3,12,p.court(3,12,effet[1],w),x+w/2,y+40+taille,A.ENCRE)
    let geste=effet[5] && effet[7] && [20,30,40,50].indexOf(effet[0])>=0
    let etat=effet[6]?(effet[0]<=v.n?'Atteint':'À atteindre'):effet[5]?(geste?'Débloqué':'Actif'):effet[0]>=15 && !effet[7]?'Aperçu : effet à venir':'À obtenir'
    p.centrer(1,9.7,etat,x+w/2,y+55+taille,A.BRUN_FONCE)
    if (metDetail) {
      let bas=y+h-32, bouton=geste&&metG
      let place=bas-(bouton?28:0)-(y+63+taille)
      let dit=effet[8] ? effet[4]+' Aussi, '+effet[8] : effet[4]
      let lignes=p.lignes(0,9.7,dit,w-5,24)
      let off=a.defiler('metExplication'+i+'_'+effet[0],x,y+61+taille,w,Math.max(14,place),Number(lignes.size?lignes.size():lignes.length)*12+3)
      try { cpTexte(p,9.7,dit,x,y+72+taille-off,w-5,24,A.ENCRE_DOUCE) }
      finally { a.finDefiler() }
      let fermer=geste?(w-4)/2:w
      if (bouton) {
        let choisi=metEstEquipe(i,effet[0])
        let lettre=typeof gmLettre=='function'?gmLettre():'?'
        a.bouton('metEquiper',x,bas-26,w,22,p.court(1,9.7,(choisi?'Équipé : ':'Équiper : ')+lettre,w-8),A.STYLE_PAPIER,null,true,()=>{
          Client.player.sendData('creux_metier_utiliser',{metier:MET_LISTE[i][0],niveau:effet[0],equiper:true})
        })
      }
      a.bouton('metFermer',x,bas,fermer,22,'Fermer',A.STYLE_PAPIER,null,true,()=>{metDetail=null})
      if (geste) a.bouton('metUtiliser',x+fermer+4,bas,fermer,22,'Utiliser',A.STYLE_LAITON,null,true,()=>{
        Client.player.sendData('creux_metier_utiliser',{metier:MET_LISTE[i][0],niveau:effet[0]})
        metDetail=null
        Client.setScreen(null)
      })
      return
    }
    if (a.zone('metProchain',x,y+23,w,taille+38,()=>{metDetail=effet})) p.contour(x,y+23,w,taille+38,4,1,A.BRUN)
    if (h-taille>=180 && (!famille || effet[4]!=effet[1])) cpTexte(p,9.7,effet[4],x,y+72+taille,w,famille?2:4,A.ENCRE_DOUCE)
  } else p.ecrire(3,12,v.max?'Maîtrise atteinte':'Suite à venir',x,y+23,A.ENCRE)
  if (famille) {
    let compact=h<210, Y=y+h-(compact?66:92), t=cpEtape(famille), g=famille.groupe, lot=g&&cpEtape(g)
    p.aplat(x,Y,w,.7,A.FILET)
    p.ecrire(3,10.5,'Récoltes',x,Y+16,A.ENCRE)
    p.droite(1,9.7,cpMilliers(famille.total)+(t?' / '+cpMilliers(t.but):''),x+w,Y+16,A.BRUN_FONCE)
    if(!compact) p.ecrire(0,9.7,p.court(0,9.7,famille.attend?'Sac plein':t?t.gain:'Tout est reçu',w),x,Y+31,A.ENCRE_DOUCE)
    if (g) {
      let b=Y+(compact?34:52)
      p.ecrire(3,10.5,'À trois',x,b,A.ENCRE)
      p.droite(1,9.7,lot?lot.gain:'Tout est reçu',x+w,b,A.BRUN_FONCE)
      p.jauge(x,b+6,w,4,lot?Math.min(1,g.total/lot.but):1,A.VIDE,A.BRUN)
      p.ecrire(0,9.7,cpMilliers(g.total)+(lot?' / '+cpMilliers(lot.but):''),x,b+23,A.ENCRE_DOUCE)
    }
    if(a.zone('metLots',x,Y,w,y+h-Y-4,()=>{cpFamille=famille.id;cpTrois=false;a.detour('recolte')}))p.contour(x-3,Y,w+6,y+h-Y-3,3,1,A.BRUN)
  } else if (cpRecoltes(-1).length) a.bouton('metLots',x,y+h-32,w,22,'Récoltes',A.STYLE_PAPIER,null,true,()=>a.detour('recolte'))
}
function metProgression(a,p,A,i,x,y,w,h) {
  let q=MET_LISTE[i],v=metLignes[i], l=metPouvoirs(i)
  p.ecrire(3,14,metMode=='niveaux'?'Les 50 niveaux':'Comment progresser',x,y+14,A.CRAIE)
  a.bouton('metRevenir',x,y+h-22,w,22,'Retour au métier',A.STYLE_SOMBRE,null,true,()=>metVoir(i))
  if (metMode=='aide') {
    let Y=cpTexte(p,10,q[4],x,y+35,w,5,A.CRAIE)
    if (i>=7) Y=cpTexte(p,9.7,v.depart?'Reprise de '+metUnite(i,v.depart)+'.':'Aucun historique vérifiable. Départ au niveau 1.',x,Y+8,w,4,A.DOUX)
    else if (i==0) Y=cpTexte(p,9.7,'Niveau d’épée conservé. Les anciens coups de hache et de masse n’ont pas été comptés.',x,Y+8,w,4,A.DOUX)
    else Y=cpTexte(p,9.7,'Les niveaux et les gains déjà obtenus sont conservés.',x,Y+8,w,3,A.DOUX)
    if (Y+26<h+y-24) cpTexte(p,9.7,metUnite(i,v.total)+' en tout.',x,Y+14,w,2,A.OR)
    return
  }
  let pas=26,d=a.defiler('metNiv'+i+'_',x,y+24,w,h-52,50*pas)
  try {
    for(let k=0;k<50;k++){
      let n=k+1,Y=y+24+k*pas-d,effet=l.find(o=>o[0]==n),ici=n==v.n
      if ((n==25||n==35) && MET_PROGRES[i]) effet=[n,q[5]+' +',q[6],'minecraft:'+q[3],metRenfort(i,n),v.ouvert15&&v.n>=n,false,v.ouvert15]
      let vise=a.zone('metNiv'+i+'_'+n,x,Y,w,pas-2,()=>{metDetail=effet||[n,'Niveau '+n,q[0],'minecraft:'+q[3],metUnite(i,v.seuils[n-1])+' en tout.',false,true]})
      if(ici||vise)p.pave(x,Y,w,pas-2,4,A.BOIS_VISE)
      if(ici)p.aplat(x,Y+2,2,pas-6,A.LAITON)
      p.droite(1,10,String(n),x+21,Y+15,n<=v.n?A.OR:A.DOUX)
      if(effet) {
        metIco(p,A,effet[2],effet[3],x+28,Y+3,18)
        p.ecrire(1,9.7,p.court(1,9.7,effet[1],w-108),x+50,Y+15,A.CRAIE)
      }
      p.droite(1,9.7,metNombre(v.seuils[k]),x+w-5,Y+15,A.DOUX)
    }
  } finally { a.finDefiler() }
}
// D-339. Les cinquante lignes restent consultables. Aucun filtre ne supprime un niveau.
function metFichePoints(a,p,A) {
  let i=metChoix, v=metLignes[i], q=MET_LISTE[i], l=metPouvoirs(i)
  let x=a.x, y=a.y, h=a.h, r=Math.min(222,Math.max(184,Math.floor(a.l*.36))), w=a.l-r-12
  let sel=metDetail?metDetail[0]:0
  let acquis=metMode=='acquis', lignes=[]
  for(let n=1;n<=50;n++) {
    let o=l.find(t=>t[0]==n)
    if ((n==25||n==35) && MET_PROGRES[i]) o=[n,q[5]+' +',q[6],'minecraft:'+q[3],metRenfort(i,n),v.ouvert15&&v.n>=n,false,v.ouvert15]
    if (acquis && !(o && o[5])) continue
    lignes.push(o||[n,'Niveau '+n,q[0],'minecraft:'+q[3],metUnite(i,v.seuils[n-1])+' en tout.',false,true])
  }
  let effet=lignes.find(o=>o[0]==sel)||lignes.find(o=>!o[6]&&o[0]>v.n)||lignes.find(o=>o[0]==v.n)||lignes[0]
  metRetour(a,acquis?'Les 50 niveaux':'Retour aux métiers',()=>{metMode=acquis?'fiche':'liste';metDetail=null})
  let part=Math.floor(w*.49)
  metEntete(p,A,i,x,y,part,false)
  metJauge(p,A,i,x+part,y+9,w-part,false)
  p.aplat(x,y+44,w,.6,A.BORD)
  p.ecrire(3,12,acquis?'Mes pouvoirs':'Les 50 niveaux',x,y+61,A.CRAIE)
  p.droite(1,9.7,p.court(1,9.7,metPointsGagnes(i,1),w-101),x+w,y+61,A.DOUX)
  let pas=23, haut=y+68, bloc=h-97, cle='metNiv'+i+(acquis?'acquis_':'_')
  if (metCentrer && !acquis && typeof p.placer=='function') {
    let pos=Math.min(Math.max(0,lignes.length*pas-bloc), Math.max(0,(v.n-3)*pas))
    p.placer('d'+cle,pos);p.placer('e'+cle,pos);metCentrer=false
  }
  let off=a.defiler(cle,x,haut,w,bloc,lignes.length*pas)
  try {
    if (!lignes.length) p.ecrire(0,10,'Aucun pouvoir actif pour ce métier.',x,haut+16,A.DOUX)
    lignes.forEach((o,j)=>{
      let n=o[0],Y=haut+j*pas-off, choisi=effet==o
      let vise=a.zone(cle+n,x,Y,w-5,pas-2,()=>{metDetail=o})
      if(choisi||vise||n==v.n) p.pave(x,Y,w-5,pas-2,3,choisi?A.PAPIER:A.BOIS_VISE)
      let k=choisi?A.ENCRE:n==v.n?A.OR:A.CRAIE, doux=choisi?A.ENCRE_DOUCE:A.DOUX
      p.droite(1,10,String(n),x+21,Y+14,k)
      p.droite(0,9.7,metNombre(v.seuils[n-1]),x+83,Y+14,doux)
      if(!o[6]) metIco(p,A,o[2],o[3],x+94,Y+2,17)
      let label=o[6]?(n==1?'Départ':metPointsGagnes(i,1)):o[1]
      let dx=o[6]?94:117
      p.ecrire(1,9.7,p.court(1,9.7,label,w-dx-70),x+dx,Y+14,k)
      let etat=o[5]?'Actif':n>=15&&!o[6]&&!o[7]?'Aperçu':n==v.n?'Atteint':n<v.n?'Acquis':n==v.n+1?'En cours':'À venir'
      p.droite(0,9.7,etat,x+w-11,Y+14,doux)
    })
  } finally { a.finDefiler() }
  let tiers=(w-8)/3
  a.bouton('metTousRetour',x,y+h-22,tiers,22,w<325?'Métiers':'Tous les métiers',A.STYLE_SOMBRE,null,true,()=>{metMode='liste';metDetail=null})
  a.bouton('metPoints',x+tiers+4,y+h-22,tiers,22,w<325?'Personnage':'Mon personnage',A.STYLE_SOMBRE,null,true,metPersonnageOuvrir)
  a.bouton('metAcquis',x+2*tiers+8,y+h-22,tiers,22,acquis?'50 niveaux':'Mes pouvoirs',A.STYLE_SOMBRE,null,true,()=>{metMode=acquis?'fiche':'acquis';metDetail=null})
  x+=w+12
  a.papier(x,y,r,h); x+=12; w=r-24
  let action=effet && effet[5] && effet[7] && [20,30,40,50].indexOf(effet[0])>=0
  let g=action&&metG, objet=effet||[v.n,q[1],q[0],'minecraft:'+q[3],q[4]]
  metIco(p,A,objet[2],objet[3],x,y+11,34)
  p.ecrire(3,12,p.court(3,12,objet[1],w-41),x+41,y+24,A.ENCRE)
  p.ecrire(1,10,'Niveau '+objet[0],x+41,y+41,A.BRUN_FONCE)
  let infos=[]
  function texte(t,gras) {
    let parts=p.lignes(gras?1:0,10,t,w-6,32), nb=parts.size?parts.size():parts.length
    for(let k=0;k<nb;k++) infos.push([String(parts.get?parts.get(k):parts[k]),gras])
  }
  if(effet) {
    texte(effet[4],false)
    if (!effet[6] && effet[0]>=15 && !effet[7]) texte('Aperçu : effet à venir',true)
    else if (!effet[6] && effet[0]==15 && i!=9) texte('Automatique',true)
    if ([20,30,40,50].indexOf(effet[0])>=0 && (i==0||effet[0]<=30)) texte(i==0?'Épée, hache ou masse.':[3,4,10].indexOf(i)>=0?'Geste à main vide.':'Geste avec l’outil en main.',false)
  }
  if (effet && effet[8]) { infos.push(null);texte('Renforcé en même temps',true);texte(effet[8],false) }
  infos.push(null);texte('Comment progresser',true);texte(q[4],false)
  if (i==0) texte('Niveau d’épée conservé. Les anciens coups de hache et de masse n’ont pas été comptés.',false)
  if (i>=7) texte(v.depart?'Reprise de '+metUnite(i,v.depart)+'.':'Aucun historique vérifiable. Départ au niveau 1.',false)
  infos.push(null);texte('Gagnés avec ce métier',true);texte(metPointsGagnes(i,v.n-1),true)
  texte(metUnite(i,v.total)+' en tout.',false)
  let d=metDernier
  if (d && d.i==i) texte('+'+metUnite(i,d.q)+' · '+cpIlYA(d.t),false)
  let bas=y+h-32, hauteur=h-91-(action?26:0)
  let recul=a.defiler('metGuide'+i+'_'+objet[0],x,y+51,w,hauteur,infos.length*13+2)
  try {
    infos.forEach((v,j)=>{
      let Y=y+62+13*j-recul
      // Une ligne qui ne tient pas entière n'est pas dessinée : jamais de texte coupé à mi-hauteur.
      if (Y-9<y+51 || Y+3>y+51+hauteur) return
      if(!v) p.aplat(x,Y-5,w-6,.5,A.FILET)
      else p.ecrire(v[1]?1:0,10,v[0],x,Y,v[1]?A.ENCRE:A.ENCRE_DOUCE)
    })
  } finally { a.finDefiler() }
  if (action) {
    // Le nom d'une combinaison (« Ctrl + G ») demande plus de place que « Utiliser ».
    let col=g?Math.floor((w-4)*.66):w
    if (g) {
      let equipe=metEstEquipe(i,effet[0])
      let touche=typeof gmLettre=='function'?gmLettre():'?'
      a.bouton('metEquiper',x,bas-26,col,22,p.court(1,9.7,(equipe?'Équipé : ':'Équiper : ')+touche,col-8),A.STYLE_PAPIER,null,true,()=>{
        Client.player.sendData('creux_metier_utiliser',{metier:q[0],niveau:effet[0],equiper:true})
      })
    }
    a.bouton('metUtiliser',g?x+col+4:x,bas-26,g?w-col-4:w,22,'Utiliser',A.STYLE_LAITON,null,true,()=>{
      Client.player.sendData('creux_metier_utiliser',{metier:q[0],niveau:effet[0]})
      Client.setScreen(null)
    })
  }
  if (cpRecoltes(-1).length) a.bouton('metLots',x,bas,w,22,'Mes lots et ceux du groupe',A.STYLE_PAPIER,null,true,()=>{
    let famille=({minage:'minerais',bois:'bois',cultures:'cultures'})[q[0]]
    if (famille) cpFamille=famille
    cpTrois=false;a.detour('recolte')
  })
}
function metFiche(a,p,A) {
  let i=metChoix,x=a.x,y=a.y,h=a.h,r=Math.min(196,Math.max(156,Math.floor(a.l*.32))),l=Math.min(130,Math.floor(a.l*.21)),w=a.l-l-r-24
  let v=metLignes[i],q=MET_LISTE[i],d=metDernier
  let haut=0
  metListe(a,p,A,x,y+haut,l,h-haut-26,false)
  a.bouton('metTousRetour',x,y+h-22,l,22,'Tous les métiers',A.STYLE_SOMBRE,null,true,()=>{ metMode='liste';metDetail=null })
  x+=l+12
  metPapier(a,p,A,i,x+w+12,y,r,h)
  if (metDetail) metRetour(a,'Fermer le détail',()=>{metDetail=null})
  else if (metMode!='fiche') metRetour(a,'Retour au métier',()=>metVoir(i))
  else metRetour(a,'Retour aux métiers',()=>{metMode='liste'})
  if (metMode!='fiche') { metProgression(a,p,A,i,x,y,w,h); return }
  metEntete(p,A,i,x,y,w,false)
  metJauge(p,A,i,x,y+52,w,false)
  let Y=y+91, bas=y+h-(metPoints?74:48)
  p.aplat(x,Y,w,.7,A.BORD)
  p.ecrire(3,11,'Pouvoirs',x,Y+15,A.CRAIE)
  p.droite(0,9.7,p.court(0,9.7,metUnite(i,v.total),w-68),x+w,Y+15,A.DOUX)
  let acquis=metPouvoirs(i).filter(o=>o[5]||o[0]<=v.n), nb=Math.max(2,Math.min(3,Math.floor(w/72))), col=w/nb
  Y+=20
  let hauteur=Math.max(24,bas-Y-4),rangees=Math.ceil(acquis.length/nb)
  let visibles=Math.max(1,Math.min(rangees,Math.floor(hauteur/44)))
  let pas=Math.max(40,Math.min(72,hauteur/visibles))
  let decalage=a.defiler('metGain',x,Y,w,hauteur,Math.ceil(acquis.length/nb)*pas)
  try {
    if(!acquis.length) p.ecrire(0,9.7,'Le premier pouvoir est à venir.',x,Y+15,A.DOUX)
    acquis.forEach((o,j)=>{
      let X=x+j%nb*col, by=Y+Math.floor(j/nb)*pas-decalage,t=Math.min(pas-19,col-12), choix=metDetail && metDetail[0]==o[0]
      let vise=a.zone('metGain'+j,X,by,col-2,pas-2,()=>{metDetail=o})
      metIco(p,A,o[2],o[3],X+(col-t)/2,by+2,t)
      if (choix||vise) p.contour(X,by,col-2,pas-2,3,1,A.OR)
      p.centrer(1,9.7,p.court(1,9.7,o[1],col-3),X+col/2,by+pas-9,o[5]?A.OR:A.DOUX)
    })
  } finally { a.finDefiler() }
  let note=d && d.i==i?'+'+metUnite(i,d.q)+' · '+cpIlYA(d.t):'Niveaux et pouvoirs'
  p.ecrire(0,9.7,p.court(0,9.7,note,w),x,bas+12,A.DOUX)
  if (metPoints) a.bouton('metPoints',x,y+h-48,w,22,'Mon personnage',A.STYLE_SOMBRE,null,true,metPersonnageOuvrir)
  let demi=(w-4)/2
  a.bouton('metNiveaux',x,y+h-22,demi,22,'50 niveaux',A.STYLE_SOMBRE,null,true,()=>{metMode='niveaux';metDetail=null})
  a.bouton('metAide',x+demi+4,y+h-22,demi,22,'Progresser',A.STYLE_SOMBRE,null,true,()=>{metMode='aide';metDetail=null})
}
// Le volet historique reste accessible aux effets déjà actifs, au Bâton et aux sections d’autres chantiers.
function metVuePage(a,p) {
  if (!metLignes) return false
  if (typeof a.demandeProfil=='function' && a.demandeProfil() && metPoints && metProfil) {
    metPersonnageOuvrir()
    metProvenance='direct'
    a.sortieProfil(()=>{
      if (metProvenance=='direct') { metMode='liste'; metStat=-1; metProvenance='liste' }
    })
  }
  let A=$CpAppli, ancien=cpEtats.length || cpOuvertes().length
  if (typeof a.depuisInventaire=='function' && a.depuisInventaire()) {
    if (metPoints && metProfil) metPersonnage(a,p,A,false)
    return true
  }
  if (metMode=='classique' && ancien) {
    metRetour(a,'Retour aux métiers',()=>{metMode='liste';cpSection=''})
    return false
  }
  if (metMode=='personnage' && metPoints) metPersonnage(a,p,A,ancien)
  else if (metMode=='liste' && typeof metEnsemble26=='function') metEnsemble26(a,p,A)
  else if(metMode=='liste'||metMode=='classique') metEnsemble(a,p,A,ancien)
  else if (metPoints) metFichePoints(a,p,A)
  else metFiche(a,p,A)
  return true
}
