// Le cadre, Échap et la navigation au clavier restent ceux de l’application.
let maChoix = '', maGel = 0, maVisible = false
const MA_IMAGES = { recolte: 'wheat', defense: 'iron_sword', habitants: 'bricks', decor: 'lantern' }
function maVolets(ouvert) {
  maVisible = ouvert; maChoix = ''; maGel = 0; maConfirmation = ''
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

// D-409. Positions dans le ciel, en centièmes. Le dernier nombre indexe la planche.
const MA_CIEL = {
  epouvantail: [10, 40, 0], billot: [22, 68, 1], pic: [27, 45, 2], lavage: [23, 22, 3],
  carrier: [8, 12, 4], guet: [46, 68, 5], gardes: [39, 43, 6], lame: [36, 15, 7],
  arc: [51, 42, 8], ratelier: [50, 11, 9], lanterne: [62, 22, 10], grenier: [74, 43, 11],
  vivres: [74, 12, 12], atelier: [86, 18, 13], trouvailles: [72, 68, 14],
  carillon: [87, 77, 15], fontaine: [92, 56, 16], illuminations: [94, 35, 17], relais: [10, 80, -1]
}
const MA_ROMAIN = ['', 'I', 'II', 'III']
let maPlanche = null, maConfirmation = '', maJusque = 0
function maFragment(p, x, y, w, h, u, v, l, t) {
  if (!maPlanche) maPlanche = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('creux:textures/gui/mairie43.png')
  p.image(maPlanche, x, y, w, h, 0, u / 1200, v / 900, (u + l) / 1200, (v + t) / 900, 0)
}
function maIcone(p, n, x, y, d) {
  let i = MA_CIEL[n.cle][2]
  if (i < 0) p.objet($AvAppli.objet('minecraft:lectern'), x - d / 2, y - d / 2, d)
  else maFragment(p, x - d / 2, y - d / 2, d, d, i * 60, 660, 50, 50)
}
function maTrait(p, a, b, r, couleur) {
  let dx = b[0] - a[0], dy = b[1] - a[1], k = r / Math.max(1, Math.hypot(dx, dy))
  let x = dy * k, y = -dx * k
  p.quadrilatere(a[0]+x, a[1]+y, b[0]+x, b[1]+y, b[0]-x, b[1]-y, a[0]-x, a[1]-y, couleur)
}
function maArbrePage(a, p, v) {
  avActualiser()
  let A = $AvAppli, m = v.mairie, x = a.x, y = a.y, w = Math.max(152, a.l * .251)
  let l = a.l - w - 5, h = a.h - 37, haut = y + 21, cx = x + l / 2
  let n = maProjet(m, maChoix) || maProjet(m, v.suivi) || maProjet(m, 'epouvantail')
  maChoix = n.cle
  let liste = [], pos = {}, compte = 0, drapeau = maProjet(m, m.banniere)
  m.familles.forEach(f => f.noeuds.forEach(q => {
    let point = MA_CIEL[q.cle]
    pos[q.cle] = [x + point[0] * l / 100, haut + point[1] * h / 100]
    liste.push(q)
    if (q.rang) compte++
  }))
  p.ecrire(3, 14, 'Les grands travaux', x + 3, y + 14, A.CRAIE)
  p.ecrire(1, 9.5, compte + ' / ' + liste.length + ' projets', x + 150, y + 13, A.DOUX)
  p.droite(1, 9.5, drapeau ? 'Bannière · ' + drapeau.nom + (drapeau.pose ? '' : ' (en réserve)') : 'Port-Sec', x + l, y + 13, A.CRAIE)
  p.droite(3, 14, avNombre(m.solde) + ' pts', x + a.l - 3, y + 14, A.OR)
  maFragment(p, x, haut, l, h, 0, 0, 1200, 650)
  let racine = [cx, haut + h - 24], noir = 0xff0a161c | 0, or = 0xffffc054 | 0
  let couleur = q => q.rang ? 0xff83e4af | 0 : q.etat == 'verrou' ? 0xff83949c | 0 : or
  liste.forEach(q => {
    let u = pos[q.apres[0]] || racine, b = pos[q.cle], milieu = [u[0] * .38 + b[0] * .62, (u[1] + b[1]) / 2]
    ;[2.6, 1.15].forEach(r => {
      let c = r > 2 ? noir : couleur(q)
      maTrait(p, u, milieu, r, c); maTrait(p, milieu, b, r, c)
    })
  })
  maFragment(p, cx - 13, racine[1] - 14, 26, 30, 1080, 660, 88, 109)
  liste.forEach(q => {
    let X = pos[q.cle][0], Y = pos[q.cle][1], c = couleur(q), choisi = q == n
    let vise = a.zone('ma_' + q.cle, X - 16, Y - 14, 32, 38, () => { maChoix = q.cle; maConfirmation = '' })
    if (choisi || vise) p.contour(X - 16, Y - 16, 32, 32, 5, 1.5, choisi ? or : A.CRAIE)
    p.pave(X - 13, Y - 13, 26, 26, 4, noir)
    p.contour(X - 12, Y - 12, 24, 24, 3, 1.3, c)
    p.pave(X - 10, Y - 10, 20, 20, 2, q.rang ? 0xff20463e | 0 : q.etat == 'verrou' ? 0xff23313a | 0 : 0xff503222 | 0)
    maIcone(p, q, X, Y, 17)
    if (q.etat == 'verrou' && !q.rang) p.pave(X - 10, Y - 10, 20, 20, 2, 0x77314350)
    if (q.cle == m.banniere) {
      p.aplat(X - 14, Y - 18, 1.5, 14, A.CRAIE)
      p.aplat(X - 13, Y - 18, 9, 6, q.pose ? 0xffed673a | 0 : A.DOUX)
    }
    if (q.rang && q.etat == 'acheter') {
      p.pave(X + 7, Y + 3, 10, 10, 4, or)
      p.centrer(1, 9, '+', X + 12, Y + 8, noir)
    }
    let signe = q.etat == 'prendre' ? '!' : q.rang ? MA_ROMAIN[q.rang] : q.etat == 'verrou' ? '×' : q.etat == 'cher' ? '−' : '+'
    p.pave(X + 6, Y - 16, 12, 11, 4, c)
    p.centrer(1, 8, signe, X + 12, Y - 10.5, noir)
    let titre = p.court(1, 9, q.nom, 67), t = p.largeur(1, 9, titre)
    let centre = Math.max(x + t / 2 + 2, Math.min(X, x + l - t / 2 - 2))
    p.pave(centre - t / 2 - 2, Y + 13, t + 4, 11, 2, noir)
    p.centrer(1, 9, titre, centre, Y + 18.5, choisi ? or : A.CRAIE)
  })
  let info = avMot && Date.now() - avMotA < 5000 ? avMot : 'I  Acquis       +  À acheter       −  Économiser       ×  Verrouillé       !  Part à prendre'
  p.centrer(1, 9, p.court(1, 9, info, l - 5), cx, haut + h + 8, A.CRAIE)
  maParchemin(a, p, v, n, x + l + 5, haut, w, h + 15)
}
function maParchemin(a, p, v, n, x, y, w, h) {
  let A = $AvAppli, m = v.mairie, cx = x + w / 2, bas = y + h, encre = A.ENCRE, W = w - 18
  let famille = m.familles.find(f => f.noeuds.includes(n)), e = n.etat
  a.papier(x, y, w, h)
  p.contour(x + 3, y + 3, w - 6, h - 6, 4, 1, 0xff895734 | 0)
  p.centrer(1, 9, famille.nom.toUpperCase() + (n.max > 1 ? '  ·  ' + (n.rang || 0) + '/3' : ''), cx, y + 13, A.ENCRE_DOUCE)
  p.centrer(3, 14, p.court(3, 14, n.nom, W), cx, y + 28, encre)
  let image = Math.min(68, h - 184)
  if (n.cle == 'epouvantail') maFragment(p, x + 9, y + 39, W, image, 0, 720, 325, 171)
  else {
    p.pave(x + 9, y + 39, W, image, 2, 0xffe6bc7e | 0)
    maIcone(p, n, cx, y + 39 + image / 2, image - 6)
  }
  let Y = y + image + 51
  let ligne = t => { p.ecrire(1, 9.6, p.court(1, 9.6, t, W), x + 9, Y, encre); Y += 11 }
  if (n.rang && n.rang < n.max) p.lignes(1, 9.6, MA_ROMAIN[n.rang] + ' · ' + n.acquis, W, 2).forEach(ligne)
  p.lignes(1, 9.6, (n.max > 1 && n.rang < n.max ? MA_ROMAIN[n.rang + 1] + ' · ' : '') + n.phrase, W, 2).forEach(ligne)
  if (e == 'verrou') n.avant.forEach(ligne)
  else if (e == 'cher') ligne('Manque ' + avNombre(n.prix - m.solde) + ' pts')
  else if (e == 'acheter') ligne('Après achat · ' + avNombre(m.solde - n.prix) + ' pts')
  else if (e == 'prendre') ligne(n.commun ? 'Lot unique pour la ville.' : 'Votre part vous attend.')
  else ligne('Acquis')
  if (n.ouvrage && !n.pose && !n.rang && n.bonus) ligne('Bannière · ' + n.bonus)
  if (maLectureSeule(m)) { p.centrer(1, 10, 'En survie seulement', cx, bas - 20, encre); return }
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
    let t = e == 'prendre' ? n.commun ? 'Prendre pour la ville' : 'Prendre ma part' : (pret ? 'Confirmer' : 'Acheter') + ' · ' + avNombre(n.prix) + ' pts'
    bouton('action', m.jeton ? t : 'Me guider', 0, () => {
      if (!m.jeton) guide()
      else if (e == 'acheter' && !pret) { maConfirmation = cle; maJusque = Date.now() + 5000 }
      else envoyer(e)
    })
  } else if (n.rang && n.cle == 'fontaine') bouton('eau', m.jeton ? 'Remplir mon seau' : 'Me guider', 0, () => m.jeton ? envoyer('remplir') : guide())
  else if (n.rang && n.cle == 'illuminations') bouton('clair', 'Éclairer le chemin', 0, () => { if (envoyer('clair')) Java.loadClass('fr.creux.ecrans.Navigation').quitter() })
  else if (e == 'verrou' || e == 'cher') p.centrer(3, 12, avNombre(n.prix) + ' pts', cx, bas - 18, encre)
  if (n.bonus && n.pose) {
    let cle = 'hisser' + n.cle + m.banniere, pret = maConfirmation == cle && Date.now() < maJusque
    if (m.banniere == n.cle) p.centrer(1, 9.5, 'Bannière · ' + n.bonus, cx, bas - 41, encre)
    else bouton('hisser', !m.jeton ? 'Me guider' : pret ? 'Remplacer la bannière ?' : 'Hisser · ' + n.bonus, 1, () => {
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
