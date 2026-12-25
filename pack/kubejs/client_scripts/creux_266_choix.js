// Compétences, volets « Ma classe » et « Ma sous-classe ». Classes fermées : ni l'un ni l'autre n'existe.
// Le serveur (creux_266_choix.js) envoie l'état et refait toutes les vérifications ; ici, on montre et on demande.
const $KlAppli = Java.loadClass('fr.creux.ecrans.Appli'), $KlRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const KL = {
  tank: { nom: 'Tank', objet: 'minecraft:shield', arme: 'Bouclier et épée', role: 'Prend les coups pour les autres.', sous: ['Épée', 'À pleine force.'],
    geste: ['Coup de bouclier', 'Levez le bouclier en courant : tout recule devant vous.'],
    passifs: [['Parade nette', 'Levé juste avant le coup, le bouclier repousse tout le monde.'], ['Abri', 'Bouclier levé, les flèches s’arrêtent autour de vous.'], ['Défi', 'Les monstres frappés s’en prennent à vous.']] },
  guerrier: { nom: 'Guerrier', objet: 'minecraft:iron_axe', arme: 'Épée ou hache', role: 'Entre dans la mêlée et la vide.', sous: ['Épée, hache et masse', 'À pleine force.'],
    geste: ['Frappe plongeante', 'Sautez, frappez en retombant : les voisins prennent aussi le coup.'],
    passifs: [['Grand coup', 'Un coup sur trois frappe tout autour.'], ['Élan', 'Un monstre abattu : plus vite, et le coup suivant est esquivé.'], ['Voix forte', 'Trois coups sans être touché figent les monstres.']] },
  archer: { nom: 'Archer', objet: 'minecraft:bow', arme: 'Arc ou arbalète', role: 'Choisit qui tombe, de loin.', sous: ['Arc et arbalète', 'À pleine force.'],
    geste: ['Tir traversant', 'Accroupi, arc bandé à fond : la flèche traverse un monstre.'],
    passifs: [['Cible marquée', 'Touchée de loin, elle brille et tous la blessent plus.'], ['Flèche d’arrêt', 'Un tir bandé à fond ralentit.'], ['Repli', 'Frappé de près, vous filez plus vite.']] },
  magicien: { nom: 'Magicien', objet: 'creux:baton_lumiere', arme: 'Bâton de lumière', role: 'Blesse, et soigne ses amis.', sous: ['Bâton de lumière', 'Il blesse à pleine force et soigne, mais moins souvent.'],
    geste: ['Soin', 'Clic droit sur un ami : il regagne 3 cœurs.'],
    passifs: [['Givre', 'Trois traits ralentissent.'], ['Éclair en chaîne', 'Le trait rebondit sur deux monstres.'], ['Second souffle', 'Un ami au plus bas regagne 3 cœurs.']] }
}
const KL_CLES = Object.keys(KL)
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
function klCarte(a, p, A, cle, ici, note, gris, x, y, l, h, agir) {
  let q = KL[cle], m = 8, il = l - 2 * m, ih = Math.min(il * 9 / 16, h - 52), coupe = (1 - ih / (il * 9 / 16)) / 2
  let vise = a.zone('kl' + cle, x, y, l, h, agir)
  p.pave(x, y, l, h, 5, ici || vise && !gris ? A.BOIS_VISE : A.BOIS)
  if (!klImages[cle]) klImages[cle] = $KlRL.parse('creux:textures/gui/classes/' + cle + '.png')
  p.image(klImages[cle], x + m, y + m, il, ih, 3, 0, coupe, 1, 1 - coupe, 0)
  let b = y + m + ih + 14
  p.ecrire(3, 13, q.nom, x + m, b, A.CRAIE)
  p.ecrire(1, 9.3, p.court(1, 9.3, q.arme, il), x + m, b + 12, A.OR)
  p.ecrire(0, 9.3, p.court(0, 9.3, q.role, il), x + m, b + 23.5, A.DOUX)
  if (gris) p.pave(x, y, l, h, 5, 0x961D1410 | 0)
  if (ici) p.contour(x, y, l, h, 5, 1.4, A.OR)
  if (note) {
    let w = p.largeur(1, 9, note) + 12
    p.pave(x + l - m - w - 3, y + m + 3, w, 15, 3, 0xF017100C | 0)
    p.centrer(1, 9, note, x + l - m - w / 2 - 3, y + m + 10.5, A.OR)
  }
}
function klPage(a, p, sous) {
  let A = $KlAppli, e = klEtat, cle = sous ? 'sous' : 'classe'
  if (!e.ouvert || sous && !e.classe) return
  let ici = klChoix[cle] || e[cle]
  if (!ici || sous && klNon(ici)) ici = KL_CLES.filter(c => !sous || !klNon(c))[sous ? 0 : 1]
  let trou = 9, l = (a.l - 3 * trou) / 4, P = 118, h = Math.min(a.h - P - trou, l * 9 / 16 + 55)
  KL_CLES.forEach((c, i) => {
    let non = sous ? klNon(c) : '', note = non || (c == e[cle] ? sous ? 'Votre sous-classe' : 'Votre classe' : '')
    klCarte(a, p, A, c, c == ici, note, non != '', a.x + i * (l + trou), a.y, l, h, () => { if (!non) { klChoix[cle] = c; klPayer = '' } })
  })
  let q = KL[ici], y = a.y + h + trou, B = 124, prix = sous ? e.prix_sous : e.prix
  a.papier(a.x, y, a.l, P)
  p.ecrire(3, 14, sous ? KL[e.classe].nom + ' et ' + ici : q.nom, a.x + 14, y + 20, A.ENCRE)
  let col = sous ? [['Tout de suite', q.sous, 1], ['Tout de suite', q.passifs[0], 1]]
    : [['Votre geste', q.geste, 1], ['Tout de suite', q.passifs[0], 1], ['Niveau ' + e.deux, q.passifs[1], e.deux], ['Niveau ' + e.trois, q.passifs[2], e.trois]]
  let w = (a.l - B - 28) / 4, L = sous ? w * 1.5 : w
  col.forEach((k, i) => {
    let x = a.x + 14 + i * L, eu = e.niveau >= k[2]
    p.ecrire(1, 8.6, k[0], x, y + 38, eu ? A.BRUN_FONCE : A.ENCRE_DOUCE)
    p.ecrire(3, 10.5, p.court(3, 10.5, k[1][0], L - 10), x, y + 51, eu ? A.ENCRE : A.ENCRE_DOUCE)
    klLignes(p, 9.3, k[1][1], L - 12, 4, (s, j) => p.ecrire(0, 9.3, s, x, y + 63 + j * 11.5, eu ? A.ENCRE : A.ENCRE_DOUCE))
  })
  let bx = a.x + a.l - B - 12, by = y + P - 53, dit = (t, alerte) => klLignes(p, 8.8, t, B, 2, (s, j) => p.centrer(0, 8.8, s, bx + B / 2, by + 32 + j * 10, alerte ? A.BRUN_FONCE : A.ENCRE_DOUCE))
  if (ici == e[cle]) { p.centrer(1, 9.7, sous ? 'Votre sous-classe' : 'Votre classe', bx + B / 2, by + 12, A.BRUN_FONCE); return }
  let court = prix > 0 && e.solde - prix < e.reserve, payer = klPayer == (sous ? 's' : 'c') + ici && prix > 0
  a.bouton('klprendre', bx, by, B, 24, payer ? 'Payer ' + prix + ' méreaux' : sous ? 'Prendre ' + klArticle(ici) : 'Devenir ' + ici, A.STYLE_LAITON, null, !court && !e.combat, () => klDemander(ici, sous, prix))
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
  $KlAppli.montrer('ma_classe', e.ouvert); $KlAppli.montrer('ma_sous_classe', sous)
  $KlAppli.alerter('ma_classe', e.ouvert && !e.classe); $KlAppli.alerter('ma_sous_classe', sous && !e.sous)
  let quoi = !e.ouvert ? '' : !e.classe ? 'Choisir votre classe' : sous && !e.sous ? 'Choisir votre sous-classe' : ''
  $KlAppli.attente('classe', sous ? 'ma_sous_classe' : 'ma_classe', $KlAppli.objet('minecraft:iron_sword'), quoi, 'Compétences', null)
}
;[['ma_classe', 'Ma classe', false], ['ma_sous_classe', 'Ma sous-classe', true]].forEach(v => {
  $KlAppli.volet('competences', v[0], v[1]); $KlAppli.page(v[0], klDessiner(v[2])); $KlAppli.montrer(v[0], false)
})
NetworkEvents.dataReceived('creux_classe_etat', event => {
  let d = event.data, n = k => d.getInt(k), t = k => String(d.getString(k)), avant = klEtat
  klEtat = { ouvert: !!d.getBoolean('ouvert'), classe: t('classe'), sous: t('sous'), niveau: n('niveau'), sous_niveau: n('sous_niveau'), deux: n('deux'), trois: n('trois'), prix: n('prix'), prix_sous: n('prix_sous'), solde: n('solde'), reserve: n('reserve'), combat: !!d.getBoolean('combat') }
  if (avant.classe != klEtat.classe || avant.sous != klEtat.sous) { klPayer = ''; klChoix = { classe: '', sous: '' } }
  klRanger()
})
ClientEvents.loggedOut(() => { klEtat = { ouvert: false }; klChoix = { classe: '', sous: '' }; klPayer = ''; klErreur = false; klRanger() })

// L'infobulle d'une arme que ce joueur ne maîtrise pas. Mêmes familles que creux_265_armes.js.
const KL_FAMILLES = { masse: ['guerrier'], hache: ['guerrier'], epee: ['tank', 'guerrier'], tir: ['archer'] }
let klBulle = false
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'), event => {
  if (klBulle || !klEtat.ouvert || !klEtat.classe) return
  try {
    let o = event.getItemStack(), f = Object.keys(KL_FAMILLES).find(k => o.hasTag('creux:classes/' + k))
    if (!f || KL_FAMILLES[f].some(c => c == klEtat.classe || c == klEtat.sous && klEtat.niveau >= klEtat.sous_niveau)) return
    event.getToolTip().add(Text.of('Hors de votre classe : au plus la force du fer').color(0xBDA88A))
  } catch (err) { klBulle = true; console.error('[creux] classes, infobulle : ' + err) }
})
