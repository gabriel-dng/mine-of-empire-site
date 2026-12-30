// Le cadre, Échap et la navigation au clavier restent ceux de l’application.
let maChoix = '', maGel = 0, maVisible = false
const MA_IMAGES = { recolte: 'wheat', defense: 'iron_sword', habitants: 'bricks', decor: 'lantern' }
function maVolets(ouvert) {
  maVisible = ouvert; maChoix = ''; maGel = 0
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
  let sous = e == 'verrou' ? 'Après ' + n.avant.join(', ') : e == 'cher' ? 'Manque ' + avNombre(n.prix - v.mairie.solde) + ' pts' : e == 'prendre' ? 'Déjà à vous' : MA_COURT[n.cle] || n.phrase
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
