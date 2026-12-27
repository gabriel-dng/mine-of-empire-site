// Vue d'ensemble des métiers, allure de la 26 (D-337). Appelée par creux_metiers.js, qui garde les données,
// les fiches, les niveaux et les gestes. Un clic montre le métier à droite, un second l'ouvre.
function metEnsemble26(a, p, A) {
  let ancien = cpEtats.length || cpOuvertes().length
  if (!A.ILLUSTRE) { metEnsemble(a, p, A, ancien); return }
  let r = Math.round(Math.min(213, a.l * 0.36)), w = a.l - r - A.GOUTTIERE - 6, x = a.x, y = a.y
  // Trois colonnes fixes : le métier, son niveau, le prochain pouvoir.
  let cn = Math.round(w * 0.376), cj = cn + 20, cp = Math.round(w * 0.6), lj = cp - cj - 15
  p.ecrire(3, 16, 'Mes métiers', x, y + 19, A.CRAIE)
  p.ecrire(1, 9.7, 'Niveau', x + cn, y + 18, A.DOUX)
  p.ecrire(1, 9.7, 'Prochain pouvoir', x + cp, y + 18, A.DOUX)
  let haut = y + 28, place = a.h - 28, L = 28
  let d = a.defiler('met26', x, haut, w, place, MET_LISTE.length * L)
  try {
    MET_LISTE.forEach((q, i) => {
      let v = metLignes[i], ici = metChoix == i, Y = haut - d + i * L, c = Y + 13
      let vise = a.zone('met26_' + i, x, Y, w, 26, () => { if (metChoix == i) metVoir(i); else metChoix = i })
      if (ici || vise) p.pave(x, Y, w, 26, 4, ici ? A.PAPIER : A.BOIS_VISE)
      metIco(p, A, q[0], 'minecraft:' + q[3], x + 4, Y + 2, 22)
      p.ecrire(2, 11, p.court(2, 11, q[1], cn - 40), x + 34, c + 4, ici ? A.ENCRE : A.CRAIE)
      p.ecrire(1, 10.7, String(v.n), x + cn, c + 4, ici ? A.BRUN : A.OR)
      p.jauge(x + cj, c - 1, lj, 3, v.part, ici ? A.FILET : A.CREUX, ici ? A.BRUN : A.LAITON)
      let suivant = metPouvoirs(i).find(o => o[0] > v.n)
      p.ecrire(1, 9.7, p.court(1, 9.7, suivant ? suivant[1] : v.max ? 'Maîtrise' : 'À venir', w - cp - 34), x + cp, c + 4, ici ? A.ENCRE : suivant ? A.CRAIE : A.DOUX)
      if (suivant) p.droite(1, 9.7, String(suivant[0]), x + w - 9, c + 4, ici ? A.ENCRE_DOUCE : A.DOUX)
    })
  } finally { a.finDefiler() }
  // Le métier choisi
  let X = x + a.l - r, h = a.h, m = A.MARGE, l = r - 2 * m, i = metChoix
  if (ancien || metPoints) {
    h -= 22 + 6
    a.bouton('metClassique', X, y + h + 6, r, 22, metPoints ? 'Mon personnage' : 'Gains actifs et détails', A.STYLE_SOMBRE, null, true,
      () => { if (metPoints) metPersonnageOuvrir(); else metAnciens(metChoix) })
  }
  a.papier(X, y, r, h)
  metEntete(p, A, i, X + m, y + 12, l, true)
  metJauge(p, A, i, X + m, y + 76, l, true)
  let bas = y + h - m - A.PRINCIPAL, ty = y + 124, n = Math.floor((bas - 6 - ty) / 13) + 1
  if (n > 0) p.lignes(0, 9.7, MET_LISTE[i][4], l, n).forEach(s => { p.ecrire(0, 9.7, s, X + m, ty, A.ENCRE_DOUCE); ty += 13 }) // liste Java : pas de rang
  a.bouton('metVoir', X + m, bas, l, A.PRINCIPAL, 'Voir le métier', A.STYLE_LAITON, null, true, () => metVoir(i))
}
