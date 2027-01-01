// Compétences, volets « Ma classe » et « Ma sous-classe ». Classes fermées : ni l'un ni l'autre n'existe.
// Le serveur (creux_266_choix.js) envoie l'état et refait toutes les vérifications ; ici, on montre et on demande.
const $KlAppli = Java.loadClass('fr.creux.ecrans.Appli'), $KlRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
// Noms, textes et chiffres viennent du serveur (creux_267_fiche.js), qui les tire des réglages : rien à recopier ici.
let $KlInventaire = null
try { $KlInventaire = Java.loadClass('fr.creux.ecrans.Inventaire') } catch (e) {}
function klProfilInventaire() {
  if (!$KlInventaire || !('joueur' in $KlInventaire) || !Client.player) return
  let classe = klEtat.ouvert && KL[klEtat.classe]
  $KlInventaire.joueur(String(Client.player.getGameProfile().getName()), Number(klEtat.niveau || 0),
    classe ? String(classe.nom) : '')
}
const KL_ROUGE = 0xffa8321f | 0
let KL = {}, klRegles = null
const KL_CLES = ['tank', 'guerrier', 'archer', 'magicien']
let klEtat = { ouvert: false }, klChoix = { classe: '', sous: '' }, klPayer = '', klPayerDepuis = 0, klEcranRetour = null, klImages = {}, klErreur = false
function klArticle(cle) { return cle == 'archer' ? 'l’archer' : 'le ' + cle }
function klPermise(a, b) { return a != b && !(a == 'tank' && b == 'magicien' || a == 'magicien' && b == 'tank') }
/** Pourquoi cette carte est grise dans la sous-classe ; rien si elle peut être prise. */
function klNon(cle) { return cle == klEtat.classe ? 'Votre classe' : klPermise(klEtat.classe, cle) ? '' : 'Pas avec un ' + klEtat.classe }
function klAnnulerRetour() {
  if (klPayer && klEtat.changement_ouvert && klEtat.classe && Client.player)
    Client.player.sendData('creux_classe_choisir', { annule: true })
  klPayer = ''; klEcranRetour = null
}
function klDemander(cle, sous, prix) {
  let vue = (sous ? 's' : 'c') + cle
  let change = !sous && klEtat.classe && klEtat.changement_ouvert
  if (change && (cle == klEtat.classe || !klEtat.changement_possible || klEtat.combat || klEtat.solde - prix < klEtat.reserve || prix != klEtat.prix)) return
  let demande = { classe: cle, sous: sous, prix: prix, confirme: !!(klRegles && klRegles.unique) }
  if ((prix || klRegles && klRegles.unique) && klPayer != vue) {
    klPayer = vue; klPayerDepuis = Date.now()
    if (change) { klEcranRetour = Client.screen; Client.player.sendData('creux_classe_choisir', demande) }
    return
  }
  if (change && Date.now() - klPayerDepuis < 400) return
  if (change) demande.confirme_retour_niveau_1 = true
  klPayer = ''; klEcranRetour = null; Client.player.sendData('creux_classe_choisir', demande)
}
ClientEvents.tick(() => { if (klEcranRetour && Client.screen != klEcranRetour) klAnnulerRetour() })
// Une liste Java ne donne pas le rang à forEach.
function klLignes(p, corps, texte, large, max, faire) { let l = p.lignes(0, corps, texte, large, max); for (let j = 0; j < l.size(); j++) faire(String(l.get(j)), j) }
/** « {key.use} » devient la touche de ce joueur. */
function klTouches(t) {
  return t.replace(/\{([\w.]+)\}/g, (tout, nom) => {
    let l = Client.options.keyMappings
    for (let i = 0; i < l.length; i++) if (String(l[i].getName()) == nom) { let s = String(l[i].getTranslatedKeyMessage().getString()); return /^Clic /.test(s) ? 'clic ' + s.slice(5) : s }
    return nom
  })
}
function klMajuscule(t) { return t.charAt(0).toUpperCase() + t.slice(1) }
function klPeinture(p, nom, x, y, l, h, eteint) {
  if (!klImages[nom]) klImages[nom] = $KlRL.parse('creux:textures/gui/classes/' + nom + '.png')
  p.image(klImages[nom], x, y, l, h, 3, 0, 0, 1, 1, 0)
  if (eteint) p.pave(x, y, l, h, 3, 0x781d1410 | 0)
}
// Renvoie la place prise, nulle avec une ancienne fiche sans peinture.
function klVignette(p, nom, x, y, taille, acquis, dossier) {
  if (!nom || !/^[a-z_]+$/.test(nom)) return 0
  klPeinture(p, (dossier || 'pouvoirs/') + nom, x, y, taille, taille, !acquis)
  return taille + 6
}
function klCarte(a, p, A, cle, ici, note, gris, x, y, l, h, agir) {
  // Réserver 83 unités aux libellés, même quand les cartes grandissent en hauteur.
  let q = KL[cle], il = Math.min((h - 10) * 16 / 9, l - 19 - (q.plus ? 98 : 83)), ih = il * 9 / 16, tx = x + il + 13, tl = l - il - 19
  let vise = a.zone('kl' + cle, x, y, l, h, agir)
  p.pave(x, y, l, h, 5, ici || vise && !gris ? A.BOIS_VISE : A.BOIS)
  klPeinture(p, cle, x + 5, y + (h - ih) / 2, il, ih, gris)
  let b = y + h / 2 - (note ? 7 : 1) - (q.plus ? 9 : 0)
  p.ecrire(3, 13, q.nom, tx, b, gris ? A.DOUX : A.CRAIE)
  p.lignes(0, 9, q.arme, tl, 1).forEach(s => p.ecrire(0, 9, String(s), tx, b + 12, gris ? A.ETEINT : A.DOUX))
  if (note) p.ecrire(1, 9, p.court(1, 9, note, tl), tx, b + 24, /^Pas /.test(note) ? A.DOUX : A.OR)
  if (q.plus) {
    let v = q.plus, debut = y + h - 23
    klVignette(p, v.image, tx, debut, 17, klEtat.niveau >= v.niveau)
    p.ecrire(1, 8.2, v.niveau + ' · ' + v.nom, tx + 20, debut + 11, A.OR)
  }
  if (ici) p.contour(x, y, l, h, 5, 1.4, A.OR)
}
// Calcule la place des lignes avant de poser le cadre du texte défilant.
function klTexte(p, police, taille, texte, x, y, largeur, couleur) {
  let lignes = p.lignes(police, taille, klTouches(texte), largeur, Math.max(2, texte.length))
  for (let i = 0; i < lignes.size(); i++) p.ecrire(police, taille, String(lignes.get(i)), x, y + i * 12, couleur)
  return y + lignes.size() * 12
}
function klBande(p, A, titre, note, texte, x, y, largeur, couleur, image, acquis, dossier) {
  let retrait = image ? klVignette(p, image, x, y, 23, acquis, dossier) : 0
  let tx = x + retrait, w = largeur - retrait, ligne = y + 9
  let enLigne = note && p.largeur(3, 10.8, titre) + p.largeur(1, 9, note) + 10 <= w
  ligne = klTexte(p, 3, 10.8, titre, tx, ligne, w, couleur)
  if (enLigne) p.droite(1, 9, note, x + largeur, ligne - 12, A.BRUN_FONCE)
  else if (note) ligne = klTexte(p, 1, 9, note, tx, ligne, w, A.BRUN_FONCE)
  ligne = klTexte(p, 0, 9.3, texte, tx, ligne, w, couleur)
  return Math.max(y + (retrait ? 23 : 0), ligne - 6) + 7
}
// Rhino refuse « ... » dans les paramètres et les appels : arguments écrits en entier.
function klMesure(p) {
  return {
    lignes: (f,t,texte,large,max) => p.lignes(f,t,texte,large,max), largeur: (f,t,texte) => p.largeur(f,t,texte),
    court: (f,t,texte,large) => p.court(f,t,texte,large),
    ecrire: (f,t,texte,x) => x + p.largeur(f,t,texte),
    droite() {}, centrer() {}, pave() {}, contour() {}, aplat() {}, image() {}, objet() {}
  }
}
function klCorps(p, A, F, e, q, sous, ici, mien, paire, x, y, l) {
  let bloc = (nom, marque, texte, acquis, teinte, image, dossier) => {
    y = klBande(p,A,nom,marque,klMajuscule(klTouches(texte)),x,y,l,
      teinte || (acquis ? A.ENCRE : A.ENCRE_DOUCE),image,acquis,dossier)
  }
  let sens = sous && F.deux_sens && F.deux_sens.some(k => k.cle == e.classe + '+' + ici) ? F.deux_sens : null
  if (q.protection) y = klStyles25(p,A,F,q,x,y,l,mien ? e.style : '')
  else if (!sous && q.sceptre) y = klStylesMage(p,A,F,q,x,y,l,mien)
  else if (!sous && q.styles) y = klStylesArcher(p,A,F,q,x,y,l,mien)
  else if (sens) {
    let c = (l - 10) / 2
    let fonds = sens.map(k => {
      let ici2 = k.cle == e.classe + '+' + ici, seconde = k.cle.split('+')[1]
      return {k:k, ici2:ici2, seconde:seconde}
    })
    let cartes = (P, fond, cx, hauteur) => {
      if (hauteur) P.pave(cx,y,c,hauteur,3,fond.ici2 ? 0xffe0c98f | 0 : 0xffe8d9b7 | 0)
      let h = klTexte(P,3,11.5,fond.k.titre,cx+6,y+14,c-12,A.ENCRE)
      h = klTexte(P,1,9,fond.ici2 ? 'ici' : 'l’inverse',cx+6,h,c-12,A.BRUN_FONCE) - 5
      fond.k.blocs.forEach((v,j) => {
        h = klBande(P,A,v[0],'',v[1],cx+6,h,c-12,j == 2 ? KL_ROUGE : A.ENCRE,
          j == 0 ? KL[fond.seconde].passifs[0][2] : '',true)
      })
      return klTexte(P,1,9,fond.k.conseil,cx+6,h+9,c-12,A.BRUN_FONCE) - 4
    }
    let h = fonds.reduce((m,f) => Math.max(m,cartes(klMesure(p),f,x,0)),y) - y
    fonds.forEach((f,i) => cartes(p,f,x+i*(c+10),h))
    y += h
  } else if (sous) {
    bloc('Vous gagnez','',paire.gain,true)
    bloc(q.passifs[0][0],'Passif, automatique',paire.marque || q.passifs[0][1],true,null,q.passifs[0][2])
    bloc('Vous n’avez pas','',paire.sans,false)
    bloc('Ce qui se contredit','',paire.contre,true,KL_ROUGE)
    if (paire.conseil) y = klTexte(p,1,9.3,paire.conseil,x,y+8,l,A.BRUN_FONCE)
  } else {
    if (q.atout) y = klTexte(p,0,9.3,klMajuscule(klTouches(q.atout)),x,y+9,l,A.ENCRE)
    bloc(q.geste.nom,'Geste · ' + q.geste.repos.charAt(0).toLowerCase() + q.geste.repos.slice(1),q.geste.texte,true,null,q.geste.image)
    if (q.etat) bloc(q.etat.nom,'État · ' + q.etat.repos,q.etat.texte,true,null,q.etat.image,'etats/')
    q.passifs.forEach((v,i) => {
      let acquis = e.niveau >= F.niveaux[i], condition = mien && acquis ? 'acquis' : 'niveau ' + F.niveaux[i]
      bloc(v[0],'Passif, automatique · ' + condition,v[1],acquis,null,v[2])
    })
  }
  y += 14
  let armes = sous ? paire.armes : q.armes, colonnes = l >= 330 ? 3 : 2, w = (l - 4 * (colonnes - 1)) / colonnes
  p.ecrire(3,10.8,'Ce que vous perdez',x,y,KL_ROUGE)
  y += 8
  if (F.depannage || armes.some(a => !a.oui && a.dit == 'comme du fer'))
    y = klTexte(p,0,9,F.explique,x,y+8,l,A.ENCRE_DOUCE) - 2
  for (let i=0; i<armes.length; i+=colonnes) {
    let row = armes.slice(i,i+colonnes), hauteur = 0
    let carteArme = (P, a, ax, h) => {
      if (h) P.pave(ax,y,w,h,3,a.oui ? 0xffe8d9b7 | 0 : 0xffe6bfa6 | 0)
      let b = klTexte(P,1,9,a.nom,ax+6,y+11,w-12,A.ENCRE)
      b = klTexte(P,0,9,a.dit,ax+6,b,w-12,a.oui ? A.ENCRE_DOUCE : KL_ROUGE)
      return b - y - 5
    }
    let mesure = klMesure(p)
    row.forEach(a => hauteur = Math.max(hauteur,carteArme(mesure,a,x,0)))
    row.forEach((a,j) => carteArme(p,a,x+j*(w+4),hauteur))
    y += hauteur+4
  }
  return y + 4
}
function klPage(a, p, sous) {
  let A = $KlAppli, e = klEtat, cle = sous ? 'sous' : 'classe', F = klRegles
  if (!e.ouvert || !F || sous && (!e.classe || F.unique)) return
  let cles = F.unique ? ['guerrier', 'archer', 'magicien'] : KL_CLES
  let ici = klChoix[cle] || e[cle]
  if (!ici || cles.indexOf(ici) < 0 || sous && klNon(ici)) ici = cles.filter(c => !sous || !klNon(c))[sous || F.unique ? 0 : 1]
  let compact = a.l < 550, trou = 8, L = Math.min(196, a.l * 0.32)
  let h = (a.h - (cles.length - 1) * trou) / cles.length
  cles.forEach((c, i) => {
    let non = sous ? klNon(c) : '', note = non || (c == e[cle] ? sous ? 'Votre sous-classe' : 'Votre classe' : '')
    let choisir = () => { if (!non) { klChoix[cle] = c; klAnnulerRetour() } }
    if (compact) {
      let w = (a.l - (cles.length - 1) * 4) / cles.length
      a.bouton('kl' + c, a.x + i * (w + 4), a.y, w, 23, KL[c].nom,
        c == ici ? A.STYLE_LAITON : A.STYLE_SOMBRE, null, !non, choisir)
    } else klCarte(a, p, A, c, c == ici, note, non != '', a.x, a.y + i * (h + trou), L, h, choisir)
  })
  let q = KL[ici], x = compact ? a.x : a.x + L + 10, haut = a.y + (compact ? 31 : 0)
  let l = a.x + a.l - x, prix = sous ? e.prix_sous : e.prix, mien = ici == e[cle], paire = sous ? F.paires[e.classe + '+' + ici] : null
  let bas = a.y + a.h
  a.papier(x, haut, l, bas - haut)
  x += 13; l -= 26
  let titre = sous ? KL[e.classe].nom + ' et ' + ici : q.nom
  p.ecrire(3, 17, p.court(3, 17, titre, l), x, haut + 22, A.ENCRE)
  let rappel = !sous && q.etat ? klTouches('Touche d’état : {key.kubejs.etat}') : ''
  let aide = rappel ? p.largeur(0, 9.3, rappel) + 10 : 0
  let armeSurDeuxLignes = !sous && rappel && p.largeur(1, 9.3, q.arme) + aide > l
  let piedTitre = haut + (armeSurDeuxLignes ? 55 : 43)
  if (!sous) p.ecrire(1, 9.3, p.court(1, 9.3, q.arme, armeSurDeuxLignes ? l : l - aide), x, haut + 37, A.BRUN_FONCE)
  if (rappel) {
    rappel = p.court(0, 9.3, rappel, l)
    if (armeSurDeuxLignes) p.ecrire(0, 9.3, rappel, x, haut + 49, A.ENCRE_DOUCE)
    else p.droite(0, 9.3, rappel, x + l, haut + 37, A.ENCRE_DOUCE)
  }
  p.aplat(x, piedTitre, l, 0.7, A.FILET)
  let debut = piedTitre + 6, visible = Math.max(12, bas - 45 - debut)
  let corps = (p, y) => {
    if (!sous && !mien && e.changement_possible) {
      let coeurs = e.changement_coeurs, pertes = []
      if (coeurs > 0) pertes.push(String(coeurs).replace('.', ',') + (coeurs < 2 ? ' cœur' : ' cœurs'))
      if (e.changement_paliers) pertes.push('vos pouvoirs des niveaux ' + e.changement_paliers.replace(/, ([^,]+)$/, ' et $1'))
      y = klTexte(p, 1, 10, 'Vous repartez du niveau 1', x, y + 10, l, A.BRUN_FONCE)
      y = klTexte(p, 0, 9, 'Vous perdez votre expérience de classe, vos réserves et gestes de classe en cours' +
        (pertes.length ? ', ' + pertes.join(' et ') : '') + '. L’expérience en attente des Grands travaux est soldée.', x, y + 3, l, A.ENCRE)
      y = klTexte(p, 0, 9, 'Vous gardez équipement, armes, munitions, tenues, Empreintes, bourse après paiement, métiers, quêtes et recettes, pratiques, chevaux, chiens, récompenses de Mon profil, boss vaincus, terres découvertes et points des Grands travaux.', x, y + 3, l, A.ENCRE) + 10
    }
    return klCorps(p,A,F,e,q,sous,ici,mien,paire,x,y,l)
  }
  let contenu = Math.max(visible,corps(klMesure(p),0))
  let defile = a.defiler('klfiche' + cle + ici, x, debut, l, visible, contenu)
  try { corps(p,debut-defile) } finally { a.finDefiler() }
  p.aplat(x, bas - 40, l, 0.7, A.FILET)
  let B = 124, g = l - B - 12, bx = x + l - B, by = bas - 31
  let dit = (t, alerte) => klLignes(p, 9, t, g, 2, (s, j) => p.ecrire(alerte ? 1 : 0, 9, s, x, by + 9 + j * 11, alerte ? A.BRUN_FONCE : A.ENCRE_DOUCE))
  if (F.unique) {
    if (e.classe && e.changement_ouvert) {
      if (mien) p.centrer(1, 9.7, 'Votre classe', bx + B / 2, by + 12, A.BRUN_FONCE)
      if (!e.changement_possible) dit('Changement au niveau ' + (e.changement_max || 'maximum') + ' · ' + prix + ' méreaux', false)
      else if (!mien) {
        let court = e.solde - prix < e.reserve, confirme = klPayer == 'c' + ici
        let titre = (confirme ? 'Repartir du niveau 1' : 'Changer') + ' · ' + prix + ' méreaux', largeur = confirme ? 166 : B
        a.bouton('klprendre', bx + B - largeur, by, largeur, 22, titre, A.STYLE_LAITON, null, !court && !e.combat, () => klDemander(ici, false, prix))
        if (e.combat) dit('Pas en plein combat.', true)
        else if (court) dit('La bourse doit garder ' + e.reserve + ' méreaux.', true)
        else if (confirme) a.bouton('klannuler', x, by, 56, 22, 'Annuler', A.STYLE_LAITON, null, true, klAnnulerRetour)
      }
    } else if (e.classe) {
      p.centrer(1, 9.7, mien ? 'Votre classe' : 'Choix verrouillé', bx + B / 2, by + 12, A.BRUN_FONCE)
      dit('Changement fermé pour le moment. ' + F.verrou, false)
    } else {
      let confirme = klPayer == 'c' + ici
      a.bouton('klprendre', bx, by, B, 22, confirme ? 'Confirmer ' + ici : 'Devenir ' + ici, A.STYLE_LAITON, null, !e.combat, () => klDemander(ici, false, 0))
      dit(e.combat ? 'Pas en plein combat.' : F.verrou, true)
    }
    return
  }
  if (mien) { p.centrer(1, 9.7, sous ? 'Votre sous-classe' : 'Votre classe', bx + B / 2, by + 12, A.BRUN_FONCE); dit('En changer coûte ' + F.prix + ' méreaux.' + (sous ? '' : ' Sous-classe au niveau ' + F.sous_niveau + '.'), false); return }
  if (sous && e.niveau < e.sous_niveau) { p.centrer(1, 9.7, 'Au niveau ' + e.sous_niveau, bx + B / 2, by + 12, A.BRUN_FONCE); dit('Un aperçu : vous choisirez au niveau ' + e.sous_niveau + '. Vous êtes au niveau ' + e.niveau + '.', false); return }
  let court = prix > 0 && e.solde - prix < e.reserve, payer = klPayer == (sous ? 's' : 'c') + ici && prix > 0
  a.bouton('klprendre', bx, by, B, 22, payer ? 'Payer ' + prix + ' méreaux' : sous ? 'Prendre ' + klArticle(ici) : 'Devenir ' + ici, A.STYLE_LAITON, null, !court && !e.combat, () => klDemander(ici, sous, prix))
  if (e.combat) dit('Pas en plein combat', true)
  else if (court) dit('La bourse commune doit garder ' + e.reserve + ' méreaux', true)
  else if (payer && !sous && e.sous && !klPermise(ici, e.sous)) dit('Vous perdrez votre sous-classe ; la suivante sera gratuite', true)
  else dit(prix ? prix + ' méreaux de la bourse commune' : 'Gratuit cette fois', false)
}
function klDessiner(sous) {
  return (a, p) => {
    if (klErreur) { p.centrer(2, 14, 'Pas encore disponible ici', a.x + a.l / 2, a.y + a.h / 2, $KlAppli.DOUX); return }
    try { klPage(a, p, sous) } catch (err) { klErreur = true; console.error('[creux] classes, écran : ' + err) }
  }
}
function klRanger() {
  let e = klEtat, sous = !e.unique && e.ouvert && e.classe != '' && e.niveau >= e.sous_niveau
  $KlAppli.montrer('ma_classe', e.ouvert); $KlAppli.montrer('ma_sous_classe', !e.unique && e.ouvert && e.classe != '') // visible avant le niveau : on compare avant de choisir
  $KlAppli.alerter('ma_classe', e.ouvert && !e.classe); $KlAppli.alerter('ma_sous_classe', sous && !e.sous)
  let quoi = !e.ouvert ? '' : !e.classe ? 'Choisir votre classe' : sous && !e.sous ? 'Choisir votre sous-classe' : ''
  $KlAppli.attente('classe', sous ? 'ma_sous_classe' : 'ma_classe', $KlAppli.objet('minecraft:iron_sword'), quoi, 'Compétences', null)
}
;[['ma_classe', 'Ma classe', false], ['ma_sous_classe', 'Ma sous-classe', true]].forEach(v => {
  $KlAppli.volet('competences', v[0], v[1]); $KlAppli.page(v[0], klDessiner(v[2])); $KlAppli.montrer(v[0], false)
})
NetworkEvents.dataReceived('creux_classe_fiche', event => { klRegles = JSON.parse(String(event.data.getString('texte'))); KL = klRegles.classes; klProfilInventaire() })
NetworkEvents.dataReceived('creux_classe_etat', event => {
  let d = event.data, n = k => d.getInt(k), t = k => String(d.getString(k)), avant = klEtat
  klEtat = { ouvert: !!d.getBoolean('ouvert'), unique: !!d.getBoolean('unique'), style: t('style'), classe: t('classe'), sous: d.getBoolean('unique') ? '' : t('sous'), niveau: n('niveau'), sous_niveau: n('sous_niveau'), prix: n('prix'), prix_sous: n('prix_sous'), solde: n('solde'), reserve: n('reserve'), combat: !!d.getBoolean('combat') }
  klEtat.changement_ouvert = !!d.getBoolean('changement_ouvert')
  klEtat.changement_max = n('changement_max')
  klEtat.changement_possible = !!d.getBoolean('changement_possible')
  klEtat.changement_coeurs = Number(t('changement_coeurs'))
  klEtat.changement_paliers = t('changement_paliers')
  if (avant.changement_coeurs != klEtat.changement_coeurs || avant.changement_paliers != klEtat.changement_paliers ||
      klEtat.changement_ouvert && (avant.combat != klEtat.combat || (avant.solde - avant.prix < avant.reserve) != (klEtat.solde - klEtat.prix < klEtat.reserve))) klPayer = ''
  if ((avant.changement_ouvert || klEtat.changement_ouvert) && (avant.prix != klEtat.prix || avant.changement_possible != klEtat.changement_possible)) klPayer = ''
  if (avant.unique != klEtat.unique || avant.classe != klEtat.classe || avant.sous != klEtat.sous) { klPayer = ''; klChoix = { classe: '', sous: '' } }
  klProfilInventaire()
  klRanger()
})
ClientEvents.loggedOut(() => { klEtat = { ouvert: false }; klRegles = null; klChoix = { classe: '', sous: '' }; klPayer = ''; klEcranRetour = null; klErreur = false; klRanger() })

// L'infobulle d'une arme que ce joueur ne maîtrise pas. Mêmes familles que creux_265_armes.js.
const KL_FAMILLES = { masse: ['guerrier'], hache: ['guerrier'], epee: ['tank', 'guerrier'], tir: ['archer'], bouclier: ['tank'] }
function klTrident43(o) {
  return String(o.id)=='minecraft:trident' && typeof stats43Objets!='undefined' && !!stats43Objets['minecraft:trident']
}
function klHors25(o) {
  let d = klRegles && klRegles.depannage
  if (!klEtat.ouvert || !d || !o) return ''
  let id = String(o.id), f = klTrident43(o)?'tir':d.mods[id] || (d.batons.indexOf(id) >= 0 ? 'baton' : Object.keys(KL_FAMILLES).find(k => o.hasTag('creux:classes/' + k)))
  if (!f) return ''
  if (f == 'bouclier' && (klEtat.unique || klRegles.unique) && klEtat.classe == 'guerrier') return ''
  let classes = f == 'baton' || f == 'relique' ? ['magicien'] : KL_FAMILLES[f]
  return classes.some(c => c == klEtat.classe || !klEtat.unique && !(klRegles && klRegles.unique) && c == klEtat.sous && klEtat.niveau >= klEtat.sous_niveau) ? '' : f
}
function klForce25(o, stats) {
  if (!klEtat.ouvert || !klRegles || !Client.player) return
  let f = klHors25(o), limite = f && klRegles.depannage.plafonds[f]
  let trident=klRegles.depannage && klRegles.depannage.trident
  if (f=='tir' && trident && klTrident43(o) && stats.degats) stats.degats=Math.min(trident.maximum,stats.degats*trident.part)
  if (limite && stats.degats) stats.degats = Math.min(stats.degats, limite)
  if (klRegles.cadence && (!klRegles.unique || klEtat.style == 'guerrier') && klEtat.classe == 'guerrier' && /^minecraft:(wooden|stone|iron|golden|diamond|netherite)_sword$/.test(String(o.id))) stats.vitesse = klRegles.cadence
}
function klEffet25(o) {
  let f = klHors25(o)
  return !f || !(f == 'bouclier' || f == 'baton' || klRegles.depannage.mods[String(o.id)] && klRegles.depannage.simples.indexOf(String(o.id)) < 0)
}
let klBulle = false
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  if (klBulle || !klEtat.ouvert) return
  try {
    let o = event.getItemStack(), f = Object.keys(KL_FAMILLES).find(k => o.hasTag('creux:classes/' + k))
    if (klTrident43(o)) f='tir'
    if (klRegles && klRegles.tension && klEtat.classe == 'archer' && String(o.id) == 'minecraft:bow') {
      event.getToolTip().add(Text.of('Tension complète ' + klRegles.tensionTexte).color(0xF6D68C))
    }
    let d = klRegles && klRegles.depannage
    if (d) {
      f = klHors25(o)
      if (!f) return
      if (klTrident43(o)) {
        let plafond=d.trident?' · '+Math.round(100*d.trident.part)+' % des dégâts, '+d.trident.maximum+' max':' · Dégâts réduits'
        event.getToolTip().add(Text.of('Hors de votre classe 🔒'+plafond).color(0xF6D68C))
        return
      }
      let mod = d.mods[String(o.id)] && d.simples.indexOf(String(o.id)) < 0
      if (mod && f == 'tir') {
        event.getToolTip().add(Text.of('Hors de votre classe 🔒 · Tir spécial endormi').color(0xF6D68C))
        return
      }
      let dit = f == 'bouclier' ? 'Parade ' : f == 'tir' ? 'Arc tendu ' : f == 'baton' ? 'Trait ' : 'Dégâts '
      event.getToolTip().add(Text.of('Hors de votre classe 🔒 · ' + dit + d.textes[f]).color(0xF6D68C))
      if (mod) event.getToolTip().add(Text.of('Pouvoir endormi').color(0xBDA88A))
      return
    }
    if (!klRegles || klEtat.unique || klRegles.unique) return
    // Sur les boucliers de tank, toujours dit, même à un tank.
    if (f == 'bouclier') {
      event.getToolTip().add(Text.of('Réservé au tank, sous-classe comprise').color(0xE0B45A))
      if (!klTank()) event.getToolTip().add(Text.of(klEtat.classe ? 'Il ne pare pas entre vos mains' : 'Sans classe choisie, il ne pare pas').color(0xE07A5F))
      return
    }
    if (!klEtat.classe) return
    if (!f || KL_FAMILLES[f].some(c => c == klEtat.classe || !klEtat.unique && !(klRegles && klRegles.unique) && c == klEtat.sous && klEtat.niveau >= klEtat.sous_niveau)) return
    event.getToolTip().add(Text.of('Hors de votre classe : au plus la force du fer').color(0xBDA88A))
  } catch (err) { klBulle = true; console.error('[creux] classes, infobulle : ' + err) }
})

// Même progression que creux_264_archer, pour la corde du joueur local.
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingEntityUseItemEvent$Tick'), event => {
  if (!klEtat.ouvert || klEtat.classe != 'archer' || !klRegles || !klRegles.tension) return
  let p = event.getEntity()
  if (p != Client.player || String(event.getItem().id) != 'minecraft:bow') return
  let t = p.getTicksUsingItem(), d = klRegles.tension
  if (t >= 20) return
  let suivant = Math.floor((Math.ceil(t * d / 20) + 1) * 20 / d)
  event.setDuration(event.getDuration() - Math.max(0, Math.min(20, suivant) - t - 1))
})

// Comparaison toujours visible. Les deux cartes s'allument selon le style serveur.
function klStyles25(p, A, F, g, x, y, l, style) {
  let w = (l - 8) / 2
  const carte = (P,q,i,hauteur) => {
    let cle = i ? 'tank' : 'guerrier', b = x + i * (w + 8), actif = style == cle
    if (hauteur) {
      P.pave(b,y,w,hauteur,4,actif ? 0xffe6ce9a | 0 : 0xffecdfc3 | 0)
      if (actif) P.contour(b,y,w,hauteur,4,1,A.BRUN_FONCE)
    }
    klPeinture(P,cle,b+5,y+5,48,27,false)
    let yy = klTexte(P,3,12,i ? 'Protection' : 'Attaque',b+59,y+15,w-65,A.ENCRE)
    yy = klTexte(P,1,9,i ? 'Bouclier en main' : 'Sans bouclier',b+59,yy,w-65,A.BRUN_FONCE)
    yy = Math.max(yy,y+44)
    const ligne = (texte,f) => { yy = klTexte(P,f,9,texte,b+6,yy,w-12,f ? A.BRUN_FONCE : A.ENCRE) }
    ligne(q.resume,1)
    ligne(q.geste.nom + (q.etat ? ' · ' + klTouches('{key.kubejs.etat}') + ' ' + q.etat.nom : ''),0)
    if (q.sang) ligne('Soin · ' + q.sang,1)
    return yy - y - 5
  }
  let mesure = klMesure(p), h = Math.max(carte(mesure,g,0,0),carte(mesure,g.protection,1,0))
  carte(p,g,0,h); carte(p,g.protection,1,h)
  y += h + 7
  if (F.soin) y = klTexte(p,0,9,F.soin,x,y+9,l,A.ENCRE) - 2
  ;[g, g.protection].forEach((q, i) => {
    y = klTexte(p,3,10.8,i ? 'Passifs de protection' : 'Passifs d’attaque',x,y+12,l,A.ENCRE) - 4
    q.passifs.forEach((v, j) => {
      let acquis = klEtat.niveau >= F.niveaux[j]
      y = klBande(p,A,v[0],'Niveau ' + F.niveaux[j],v[1],x,y,l,
        acquis ? A.ENCRE : A.ENCRE_DOUCE,v[2],acquis)
    })
  })
  return y
}
