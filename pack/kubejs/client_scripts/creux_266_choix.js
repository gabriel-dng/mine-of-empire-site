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
let klEtat = { ouvert: false }, klChoix = { classe: '', sous: '' }, klPayer = '', klPayerDepuis = 0, klImages = {}, klErreur = false
function klArticle(cle) { return cle == 'archer' ? 'l’archer' : 'le ' + cle }
function klPermise(a, b) { return a != b && !(a == 'tank' && b == 'magicien' || a == 'magicien' && b == 'tank') }
/** Pourquoi cette carte est grise dans la sous-classe ; rien si elle peut être prise. */
function klNon(cle) { return cle == klEtat.classe ? 'Votre classe' : klPermise(klEtat.classe, cle) ? '' : 'Pas avec un ' + klEtat.classe }
function klDemander(cle, sous, prix) {
  let vue = (sous ? 's' : 'c') + cle
  let change = !sous && klEtat.classe && klEtat.changement_ouvert
  if (change && (cle == klEtat.classe || !klEtat.changement_possible || klEtat.combat || klEtat.solde - prix < klEtat.reserve || prix != klEtat.prix)) return
  if ((prix || klRegles && klRegles.unique) && klPayer != vue) { klPayer = vue; klPayerDepuis = Date.now(); return }
  if (change && Date.now() - klPayerDepuis < 400) return
  let demande = { classe: cle, sous: sous, prix: prix, confirme: !!(klRegles && klRegles.unique) }
  if (change) demande.confirme_retour_niveau_1 = true
  klPayer = ''; Client.player.sendData('creux_classe_choisir', demande)
}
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
// Avec un état, cinq pouvoirs au lieu de quatre : compter les lignes d'abord, puis répartir la place jusqu'à « fin », dernière ligne permise.
function klCinq(p, A, blocs, x, y, l, fin) {
  let cote = 21, textes = blocs.map(b => {
    let retrait = b[4] ? cote + 6 : 0, r = []
    klLignes(p, 9.3, klMajuscule(klTouches(b[2])), l - retrait, 2, s => r.push(s))
    return { retrait: retrait, lignes: r }
  })
  let tete = 11.5, pas = 11, place = () => (fin - y - textes.reduce((n, t) => n + tete + (t.lignes.length - 1) * pas, 0)) / Math.max(1, blocs.length - 1), vide = place()
  if (vide < 12) { tete = 10; pas = 9.9; vide = place() } // textes longs : resserrer les lignes plutôt que les titres
  vide = Math.max(0, Math.min(17, vide))
  let image = Math.min(cote, tete + 9, tete - 0.5 + vide)
  blocs.forEach((b, i) => {
    let t = textes[i], tx = x + t.retrait, k = b[3] ? A.ENCRE : A.ENCRE_DOUCE
    if (t.retrait && image >= 10) klVignette(p, b[4], x, y - 8.5, image, b[3], b[5])
    let bout = p.ecrire(3, 10.8, b[0], tx, y, k)
    p.droite(1, 8.8, p.court(1, 8.8, b[1], x + l - bout - 8), x + l, y, b[3] ? A.BRUN_FONCE : A.ENCRE_DOUCE)
    t.lignes.forEach((s, j) => p.ecrire(0, 9.3, s, tx, y + tete + j * pas, k))
    y += tete + (t.lignes.length - 1) * pas + vide
  })
}
function klPage(a, p, sous) {
  let A = $KlAppli, e = klEtat, cle = sous ? 'sous' : 'classe', F = klRegles
  if (!e.ouvert || !F || sous && (!e.classe || F.unique)) return
  let cles = F.unique ? ['guerrier', 'archer', 'magicien'] : KL_CLES
  let ici = klChoix[cle] || e[cle]
  if (!ici || cles.indexOf(ici) < 0 || sous && klNon(ici)) ici = cles.filter(c => !sous || !klNon(c))[sous || F.unique ? 0 : 1]
  let trou = 7, L = 196, h = (a.h - (cles.length - 1) * trou) / cles.length
  cles.forEach((c, i) => {
    let non = sous ? klNon(c) : '', note = non || (c == e[cle] ? sous ? 'Votre sous-classe' : 'Votre classe' : '')
    klCarte(a, p, A, c, c == ici, note, non != '', a.x, a.y + i * (h + trou), L, h, () => { if (!non) { klChoix[cle] = c; klPayer = '' } })
  })
  let q = KL[ici], x = a.x + L + 9, l = a.l - L - 9, prix = sous ? e.prix_sous : e.prix, mien = ici == e[cle], paire = sous ? F.paires[e.classe + '+' + ici] : null
  a.papier(x, a.y, l, a.h)
  x += 11; l -= 22
  let fin = p.ecrire(3, 15, sous ? KL[e.classe].nom + ' et ' + ici : q.nom, x, a.y + 20, A.ENCRE), y = a.y + 32.5
  if (!sous) p.ecrire(1, 9.3, q.arme, fin + 9, a.y + 19.5, A.BRUN_FONCE)
  p.droite(0, 8.8, !sous && q.etat ? klTouches('Une touche : {key.kubejs.etat}') : sous ? 'Aucune touche en plus' : 'Aucune touche à attribuer', x + l, a.y + 19.5, A.ENCRE_DOUCE)
  if (!sous && q.atout && !q.protection && !q.styles) { klLignes(p, 9.3, klMajuscule(klTouches(q.atout)), l, 2, (s, j) => { p.ecrire(0, 9.3, s, x, y, A.ENCRE); y += 11 }); y += q.etat ? 1 : 3 }
  else y += 1.5
  // Chaque pouvoir : son nom, comment il part, ce qu'il fait. En pâle : pas encore acquis.
  let bas = a.y + a.h, z = bas - 69
  let bloc = (nom, marque, texte, eu, teinte, vignette) => {
    let debut = y, retrait = 0
    if (vignette) {
      let taille = Math.min(29, vignette.pas - 4)
      retrait = klVignette(p, vignette.image, x, debut - 9, taille, eu)
      if (retrait) y += (taille - 21) / 2
    }
    let t = eu ? A.ENCRE : A.ENCRE_DOUCE, f = p.ecrire(3, 10.8, nom, x + retrait, y, teinte || t)
    if (marque) p.droite(1, 8.8, p.court(1, 8.8, marque, x + l - f - 8), x + l, y, eu ? A.BRUN_FONCE : A.ENCRE_DOUCE)
    y += 11.5
    klLignes(p, 9.3, klMajuscule(klTouches(texte)), l - retrait, 2, s => { p.ecrire(0, 9.3, s, x + retrait, y, t); y += 11 })
    y += 3.4
    if (vignette) y = Math.max(y, debut + vignette.pas)
  }
  let sens = sous && F.deux_sens && F.deux_sens.some(k => k.cle == e.classe + '+' + ici) ? F.deux_sens : null
  if (q.protection) {
    klStyles25(p, A, F, q, x, a.y + 32, l, z, mien ? e.style : '')
  } else if (!sous && q.sceptre) {
    klStylesMage(p, A, F, q, x, a.y + 29, l, z, mien)
  } else if (!sous && q.styles) {
    klStylesArcher(p, A, F, q, x, a.y + 29, l, z, mien)
  } else if (sens) { // guerrier et tank : les deux sens côte à côte, celui qu'on regarde sur fond clair
    let c = (l - 10) / 2
    sens.forEach((k, i) => {
      let cx = x + i * (c + 10), h = y - 5, ici2 = k.cle == e.classe + '+' + ici
      p.pave(cx, h, c, 136, 3, ici2 ? 0xffe0c98f | 0 : 0xffe8d9b7 | 0)
      p.ecrire(3, 11.5, k.titre, cx + 6, h + 13, A.ENCRE); p.droite(1, 8.4, ici2 ? 'ici' : 'l’inverse', cx + c - 6, h + 13, A.BRUN_FONCE); h += 26
      let seconde = k.cle.split('+')[1]
      k.blocs.forEach((q, j) => {
        let retrait = j == 0 ? klVignette(p, KL[seconde].passifs[0][2], cx + 6, h - 7, 27, true) : 0
        let tx = cx + 6 + retrait, n = 0
        p.ecrire(1, 9.3, q[0], tx, h, j == 2 ? KL_ROUGE : A.BRUN_FONCE)
        klLignes(p, 9, q[1], c - 12 - retrait, 3, (s, rang) => { p.ecrire(0, 9, s, tx, h + 10.5 + rang * 10, A.ENCRE); n = rang + 1 })
        h += Math.max(retrait ? 27 : 0, 10.5 + n * 10) + 4
      })
      p.ecrire(1, 9, k.conseil, cx + 6, y + 123, A.BRUN_FONCE)
    })
  } else if (sous) {
    bloc('Vous gagnez', '', paire.gain, true)
    bloc(q.passifs[0][0], 'Passif, automatique', paire.marque || q.passifs[0][1], true, null, { image: q.passifs[0][2], rang: 0, pas: 34 })
    bloc('Vous n’avez pas', '', paire.sans, false)
    bloc('Ce qui se contredit', '', paire.contre, true, KL_ROUGE)
    if (paire.conseil) klLignes(p, 9.3, paire.conseil, l, 2, s => { p.ecrire(1, 9.3, s, x, y, A.BRUN_FONCE); y += 11 })
  } else {
    let geste = 'Geste · ' + q.geste.repos.charAt(0).toLowerCase() + q.geste.repos.slice(1), passif = i => 'Passif, automatique · ' + (mien && e.niveau >= F.niveaux[i] ? 'acquis' : 'niveau ' + F.niveaux[i])
    if (q.etat) klCinq(p, A, [[q.geste.nom, geste, q.geste.texte, true, q.geste.image], [q.etat.nom, 'État · ' + q.etat.repos, q.etat.texte, true, q.etat.image, 'etats/']]
      .concat(q.passifs.map((k, i) => [k[0], passif(i), k[1], e.niveau >= F.niveaux[i], k[2]])), x, y + 2, l, z - 12)
    else {
      bloc(q.geste.nom, geste, q.geste.texte, true, null, q.geste.image ? { image: q.geste.image, pas: 33 } : null)
      let pas = Math.min(37, (z - y - 1) / q.passifs.length)
      q.passifs.forEach((k, i) => bloc(k[0], passif(i), k[1], e.niveau >= F.niveaux[i], null, { image: k[2], rang: i, pas: pas }))
    }
  }
  // La contrepartie, bien visible : ce que devient chaque arme.
  let armes = sous ? paire.armes : q.armes, w = (l - 15) / 6
  p.ecrire(3, 10.8, 'Ce que vous perdez', x, z, KL_ROUGE)
  if (F.depannage || armes.some(k => !k.oui && k.dit == 'comme du fer')) p.droite(0, 8.2, F.explique, x + l, z, A.ENCRE_DOUCE)
  armes.forEach((k, i) => {
    let ax = x + i * (w + 3)
    p.pave(ax, z + 5, w, 26, 3, k.oui ? 0xffe8d9b7 | 0 : 0xffe6bfa6 | 0)
    if (!k.oui && F.depannage) {
      p.pave(ax + 4, z + 10, 5, 5, 2, KL_ROUGE)
      p.pave(ax + 5, z + 11, 3, 3, 1, 0xffe6bfa6 | 0)
      p.pave(ax + 3, z + 13, 7, 5, 1, KL_ROUGE)
    }
    p.centrer(1, 9, k.nom, ax + w / 2 + (!k.oui && F.depannage ? 4 : 0), z + 12.5, A.ENCRE)
    p.centrer(k.oui ? 0 : 1, 8.2, k.dit, ax + w / 2, z + 23.5, k.oui ? A.ENCRE_DOUCE : KL_ROUGE)
  })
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
        else {
          let coeurs = e.changement_coeurs, pertes = []
          if (coeurs > 0) pertes.push(String(coeurs).replace('.', ',') + (coeurs > 1 ? ' cœurs' : ' cœur'))
          if (e.changement_paliers) pertes.push('vos pouvoirs ' + (e.changement_paliers.indexOf(',') < 0 ? 'du niveau ' : 'des niveaux ') + e.changement_paliers.replace(/, ([^,]+)$/, ' et $1'))
          let texte = 'Vous repartez du niveau 1. ' + (pertes.length ? 'Vous perdez ' + pertes.join(' et ') + '. ' : '') +
            'Vous gardez équipement, bourse, métiers, quêtes et recettes.'
          klLignes(p, 8.2, texte, l - largeur - 12, 3, (ligne, j) => p.ecrire(0, 8.2, ligne, x, by + 5 + j * 9, A.ENCRE))
        }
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
ClientEvents.loggedOut(() => { klEtat = { ouvert: false }; klRegles = null; klChoix = { classe: '', sous: '' }; klPayer = ''; klErreur = false; klRanger() })

// L'infobulle d'une arme que ce joueur ne maîtrise pas. Mêmes familles que creux_265_armes.js.
const KL_FAMILLES = { masse: ['guerrier'], hache: ['guerrier'], epee: ['tank', 'guerrier'], tir: ['archer'], bouclier: ['tank'] }
function klHors25(o) {
  let d = klRegles && klRegles.depannage
  if (!klEtat.ouvert || !d || !o) return ''
  let id = String(o.id), f = d.mods[id] || (d.batons.indexOf(id) >= 0 ? 'baton' : Object.keys(KL_FAMILLES).find(k => o.hasTag('creux:classes/' + k)))
  if (!f) return ''
  if (f == 'bouclier' && (klEtat.unique || klRegles.unique) && klEtat.classe == 'guerrier') return ''
  let classes = f == 'baton' || f == 'relique' ? ['magicien'] : KL_FAMILLES[f]
  return classes.some(c => c == klEtat.classe || !klEtat.unique && !(klRegles && klRegles.unique) && c == klEtat.sous && klEtat.niveau >= klEtat.sous_niveau) ? '' : f
}
function klForce25(o, stats) {
  if (!klEtat.ouvert || !klRegles || !Client.player) return
  let f = klHors25(o), limite = f && klRegles.depannage.plafonds[f]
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
    if (klRegles && klRegles.tension && klEtat.classe == 'archer' && String(o.id) == 'minecraft:bow') {
      event.getToolTip().add(Text.of('Tension complète ' + klRegles.tensionTexte).color(0xF6D68C))
    }
    let d = klRegles && klRegles.depannage
    if (d) {
      f = klHors25(o)
      if (!f) return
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
function klStyles25(p, A, F, g, x, y, l, z, style) {
  let w = (l - 8) / 2, h = z - y - 32
  ;[g, g.protection].forEach((q, i) => {
    let cle = i ? 'tank' : 'guerrier', b = x + i * (w + 8), actif = style == cle
    p.pave(b, y, w, h, 4, actif ? 0xffe6ce9a | 0 : 0xffecdfc3 | 0)
    if (actif) p.contour(b, y, w, h, 4, 1, A.BRUN_FONCE)
    klPeinture(p, cle, b + 5, y + 5, 48, 27, false)
    p.ecrire(3, 12, i ? 'Protection' : 'Attaque', b + 59, y + 15, A.ENCRE)
    p.ecrire(1, 8.6, i ? 'Bouclier en main' : 'Sans bouclier', b + 59, y + 27, A.BRUN_FONCE)
    let ligne = (texte, j, gras) => p.ecrire(gras ? 1 : 0, 8.9, texte, b + 6, y + 43 + j * 12, gras ? A.BRUN_FONCE : A.ENCRE)
    ligne(q.resume, 0, true)
    ligne(q.geste.nom + (q.etat ? ' · ' + klTouches('{key.kubejs.etat}') + ' ' + q.etat.nom : ''), 1)
    q.passifs.forEach((v, j) => ligne(F.niveaux[j] + '   ' + v[0], j + 2))
    if (q.sang) ligne('Soin · ' + q.sang, 5, true)
  })
  if (F.soin) p.ecrire(0, 8.4, F.soin, x, z - 17.5, A.ENCRE) // le même écart qu'aux autres classes avant « Ce que vous perdez »
}
