// Compétences, volets « Ma classe » et « Ma sous-classe ». Classes fermées : ni l'un ni l'autre n'existe.
// Le serveur (creux_266_choix.js) envoie l'état et refait toutes les vérifications ; ici, on montre et on demande.
const $KlAppli = Java.loadClass('fr.creux.ecrans.Appli'), $KlRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
// Noms, textes et chiffres viennent du serveur (creux_267_fiche.js), qui les tire des réglages : rien à recopier ici.
const KL_ROUGE = 0xffa8321f | 0
let KL = {}, klRegles = null
const KL_CLES = ['tank', 'guerrier', 'archer', 'magicien']
let klEtat = { ouvert: false }, klChoix = { classe: '', sous: '' }, klPayer = '', klImages = {}, klErreur = false
function klArticle(cle) { return cle == 'archer' ? 'l’archer' : 'le ' + cle }
function klPermise(a, b) { return a != b && !(a == 'tank' && b == 'magicien' || a == 'magicien' && b == 'tank') }
/** Pourquoi cette carte est grise dans la sous-classe ; rien si elle peut être prise. */
function klNon(cle) { return cle == klEtat.classe ? 'Votre classe' : klPermise(klEtat.classe, cle) ? '' : 'Pas avec un ' + klEtat.classe }
function klDemander(cle, sous, prix) {
  let vue = (sous ? 's' : 'c') + cle
  if (prix && klPayer != vue) { klPayer = vue; return }
  klPayer = ''; Client.player.sendData('creux_classe_choisir', { classe: cle, sous: sous, prix: prix })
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
function klVignette(p, nom, x, y, taille, acquis) {
  if (!nom || !/^[a-z_]+$/.test(nom)) return 0
  klPeinture(p, 'pouvoirs/' + nom, x, y, taille, taille, !acquis)
  return taille + 6
}
function klCarte(a, p, A, cle, ici, note, gris, x, y, l, h, agir) {
  // Réserver 83 unités aux libellés, même quand les cartes grandissent en hauteur.
  let q = KL[cle], il = Math.min((h - 10) * 16 / 9, l - 19 - 83), ih = il * 9 / 16, tx = x + il + 13, tl = l - il - 19
  let vise = a.zone('kl' + cle, x, y, l, h, agir)
  p.pave(x, y, l, h, 5, ici || vise && !gris ? A.BOIS_VISE : A.BOIS)
  klPeinture(p, cle, x + 5, y + (h - ih) / 2, il, ih, gris)
  let b = y + h / 2 - (note ? 7 : 1)
  p.ecrire(3, 13, q.nom, tx, b, gris ? A.DOUX : A.CRAIE)
  p.lignes(0, 9, q.arme, tl, 1).forEach(s => p.ecrire(0, 9, String(s), tx, b + 12, gris ? A.ETEINT : A.DOUX))
  if (note) p.ecrire(1, 9, p.court(1, 9, note, tl), tx, b + 24, /^Pas /.test(note) ? A.DOUX : A.OR)
  if (ici) p.contour(x, y, l, h, 5, 1.4, A.OR)
}
function klPage(a, p, sous) {
  let A = $KlAppli, e = klEtat, cle = sous ? 'sous' : 'classe', F = klRegles
  if (!e.ouvert || !F || sous && !e.classe) return
  let ici = klChoix[cle] || e[cle]
  if (!ici || sous && klNon(ici)) ici = KL_CLES.filter(c => !sous || !klNon(c))[sous ? 0 : 1]
  let trou = 7, L = 196, h = (a.h - 3 * trou) / 4
  KL_CLES.forEach((c, i) => {
    let non = sous ? klNon(c) : '', note = non || (c == e[cle] ? sous ? 'Votre sous-classe' : 'Votre classe' : '')
    klCarte(a, p, A, c, c == ici, note, non != '', a.x, a.y + i * (h + trou), L, h, () => { if (!non) { klChoix[cle] = c; klPayer = '' } })
  })
  let q = KL[ici], x = a.x + L + 9, l = a.l - L - 9, prix = sous ? e.prix_sous : e.prix, mien = ici == e[cle], paire = sous ? F.paires[e.classe + '+' + ici] : null
  a.papier(x, a.y, l, a.h)
  x += 11; l -= 22
  let fin = p.ecrire(3, 15, sous ? KL[e.classe].nom + ' et ' + ici : q.nom, x, a.y + 20, A.ENCRE), y = a.y + 32.5
  if (!sous) p.ecrire(1, 9.3, q.arme, fin + 9, a.y + 19.5, A.BRUN_FONCE)
  p.droite(0, 8.8, !sous && q.etat ? klTouches('Une touche : {key.kubejs.etat}') : sous ? 'Aucune touche en plus' : 'Aucune touche à attribuer', x + l, a.y + 19.5, A.ENCRE_DOUCE)
  if (!sous && q.atout) { klLignes(p, 9.3, klMajuscule(klTouches(q.atout)), l, 2, (s, j) => { p.ecrire(0, 9.3, s, x, y, A.ENCRE); y += 11 }); y += q.etat ? 1 : 3 }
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
    y += !sous && q.etat ? 0.6 : 3.4
    if (vignette) y = Math.max(y, debut + vignette.pas)
  }
  let sens = sous && F.deux_sens && F.deux_sens.some(k => k.cle == e.classe + '+' + ici) ? F.deux_sens : null
  if (sens) { // guerrier et tank : les deux sens côte à côte, celui qu'on regarde sur fond clair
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
    bloc(q.passifs[0][0], 'Passif, automatique', q.passifs[0][1], true, null, { image: q.passifs[0][2], rang: 0, pas: 34 })
    bloc('Vous n’avez pas', '', paire.sans, false)
    bloc('Ce qui se contredit', '', paire.contre, true, KL_ROUGE)
    if (paire.conseil) klLignes(p, 9.3, paire.conseil, l, 2, s => { p.ecrire(1, 9.3, s, x, y, A.BRUN_FONCE); y += 11 })
  } else {
    bloc(q.geste.nom, 'Geste · ' + q.geste.repos.charAt(0).toLowerCase() + q.geste.repos.slice(1), q.geste.texte, true, null, q.geste.image ? { image: q.geste.image, pas: q.etat ? 25 : 33 } : null)
    if (q.etat) bloc(q.etat.nom, 'État · ' + q.etat.repos, q.etat.texte, true)
    // Le geste et l’état peuvent occuper deux lignes chacun. Partager le reste jusqu’aux armes.
    if (q.etat) y += 2
    let pas = Math.min(37, (z - y - 1) / q.passifs.length)
    q.passifs.forEach((k, i) => {
      let n = F.niveaux[i], eu = e.niveau >= n
      bloc(k[0], 'Passif, automatique · ' + (mien && eu ? 'acquis' : 'niveau ' + n), k[1], eu, null, { image: k[2], rang: i, pas: pas })
    })
  }
  // La contrepartie, bien visible : ce que devient chaque arme.
  let armes = sous ? paire.armes : q.armes, w = (l - 15) / 6
  p.ecrire(3, 10.8, 'Ce que vous perdez', x, z, KL_ROUGE)
  if (armes.some(k => !k.oui && k.dit == 'comme du fer')) p.droite(0, 8.2, F.explique, x + l, z, A.ENCRE_DOUCE)
  armes.forEach((k, i) => {
    let ax = x + i * (w + 3)
    p.pave(ax, z + 5, w, 26, 3, k.oui ? 0xffe8d9b7 | 0 : 0xffe6bfa6 | 0)
    p.centrer(1, 9, k.nom, ax + w / 2, z + 12.5, A.ENCRE)
    p.centrer(k.oui ? 0 : 1, 8.2, k.dit, ax + w / 2, z + 23.5, k.oui ? A.ENCRE_DOUCE : KL_ROUGE)
  })
  let B = 124, g = l - B - 12, bx = x + l - B, by = bas - 31
  let dit = (t, alerte) => klLignes(p, 9, t, g, 2, (s, j) => p.ecrire(alerte ? 1 : 0, 9, s, x, by + 9 + j * 11, alerte ? A.BRUN_FONCE : A.ENCRE_DOUCE))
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
  let e = klEtat, sous = e.ouvert && e.classe != '' && e.niveau >= e.sous_niveau
  $KlAppli.montrer('ma_classe', e.ouvert); $KlAppli.montrer('ma_sous_classe', e.ouvert && e.classe != '') // visible avant le niveau : on compare avant de choisir
  $KlAppli.alerter('ma_classe', e.ouvert && !e.classe); $KlAppli.alerter('ma_sous_classe', sous && !e.sous)
  let quoi = !e.ouvert ? '' : !e.classe ? 'Choisir votre classe' : sous && !e.sous ? 'Choisir votre sous-classe' : ''
  $KlAppli.attente('classe', sous ? 'ma_sous_classe' : 'ma_classe', $KlAppli.objet('minecraft:iron_sword'), quoi, 'Compétences', null)
}
;[['ma_classe', 'Ma classe', false], ['ma_sous_classe', 'Ma sous-classe', true]].forEach(v => {
  $KlAppli.volet('competences', v[0], v[1]); $KlAppli.page(v[0], klDessiner(v[2])); $KlAppli.montrer(v[0], false)
})
NetworkEvents.dataReceived('creux_classe_fiche', event => { klRegles = JSON.parse(String(event.data.getString('texte'))); KL = klRegles.classes })
NetworkEvents.dataReceived('creux_classe_etat', event => {
  let d = event.data, n = k => d.getInt(k), t = k => String(d.getString(k)), avant = klEtat
  klEtat = { ouvert: !!d.getBoolean('ouvert'), classe: t('classe'), sous: t('sous'), niveau: n('niveau'), sous_niveau: n('sous_niveau'), prix: n('prix'), prix_sous: n('prix_sous'), solde: n('solde'), reserve: n('reserve'), combat: !!d.getBoolean('combat') }
  if (avant.classe != klEtat.classe || avant.sous != klEtat.sous) { klPayer = ''; klChoix = { classe: '', sous: '' } }
  klRanger()
})
ClientEvents.loggedOut(() => { klEtat = { ouvert: false }; klRegles = null; klChoix = { classe: '', sous: '' }; klPayer = ''; klErreur = false; klRanger() })

// L'infobulle d'une arme que ce joueur ne maîtrise pas. Mêmes familles que creux_265_armes.js.
const KL_FAMILLES = { masse: ['guerrier'], hache: ['guerrier'], epee: ['tank', 'guerrier'], tir: ['archer'], bouclier: ['tank'] }
let klBulle = false
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  if (klBulle || !klEtat.ouvert) return
  try {
    let o = event.getItemStack(), f = Object.keys(KL_FAMILLES).find(k => o.hasTag('creux:classes/' + k))
    // Sur les boucliers de tank, toujours dit, même à un tank.
    if (f == 'bouclier') {
      event.getToolTip().add(Text.of('Réservé au tank, sous-classe comprise').color(0xE0B45A))
      if (!klTank()) event.getToolTip().add(Text.of(klEtat.classe ? 'Il ne pare pas entre vos mains' : 'Sans classe choisie, il ne pare pas').color(0xE07A5F))
      return
    }
    if (!klEtat.classe) return
    if (!f || KL_FAMILLES[f].some(c => c == klEtat.classe || c == klEtat.sous && klEtat.niveau >= klEtat.sous_niveau)) return
    event.getToolTip().add(Text.of('Hors de votre classe : au plus la force du fer').color(0xBDA88A))
  } catch (err) { klBulle = true; console.error('[creux] classes, infobulle : ' + err) }
})
