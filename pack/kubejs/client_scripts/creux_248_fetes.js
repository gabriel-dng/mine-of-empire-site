// D-297. Une seule file avec les autres annonces (215). Aucun écran ni raccourci.
// Rang 0 : compétence, récolte, compagnon. 1 : personnage. 2 : grande étape.
const FETE_MODES = ['complet', 'reduit', 'coupe']
function feteMode() { return Math.max(0, FETE_MODES.indexOf(CREUX_UI.reglage('fetes', 'complet'))) }
function feteVider() {
  annonceSuite = []
  annonce = null
  annonceDernierCle = ''
  CREUX_UI.hud.banniereActive = false
  feteJouee = feteAutre = -FETE_MUSIQUE // le jeu coupe ses sons en quittant
}
ClientEvents.loggedOut(feteVider)
if (Platform.isLoaded('creux_ecrans')) CREUX_UI.garde('fete_reglage', () => {
  const $FeteAppli = Java.loadClass('fr.creux.ecrans.Appli')
  $FeteAppli.choix('fetes', 'Passages de niveau', ['Complet', 'Réduit', 'Coupé'], feteMode, n => {
    CREUX_UI.definirReglage('fetes', FETE_MODES[n])
    if (n == 2) {
      annonceSuite = annonceSuite.filter(a => a.style != 'fete')
      if (annonce && annonce.style == 'fete') annonceSuivante()
    }
  })
})

function feteAjouter(titre, sous, rang) {
  if (!Client.player || feteMode() == 2) return
  let t = annonceTemps(), ligne = { titre: titre, sous: sous, rang: rang, objet: '' }
  let actif = annonce && t - annonce.debut < annonce.duree
  let recente = q => q && q.style == 'fete' && t - q.recu <= 1100
  let a = actif && recente(annonce) ? annonce : annonceSuite[annonceSuite.length - 1]
  if (!recente(a)) {
    a = { style: 'fete', recu: t, rang: 0, lignes: [], note: 0, duree: 2800 }
    if (!actif) annonceMontrer(a)
    else if (annonceSuite.length < ANNONCE_ATTENTE) annonceSuite.push(a)
    else if (rang) annonceSuite[annonceSuite.length - 1] = a
    else return
  }
  if (a.lignes.some(q => q.titre == titre && q.sous == sous)) return
  if (rang > a.rang && a == annonce) a.debut = t
  if (rang && rang >= a.rang) a.lignes.unshift(ligne)
  else a.lignes.push(ligne)
  a.rang = Math.max(a.rang, rang)
  a.titre = a.lignes[0].titre
  a.sous = a.lignes[0].sous
  a.pages = []
  a.lignes.forEach(q => q.sous.split('\n').forEach(detail => {
    a.pages.push({ titre: q.titre, detail: detail, rang: q.rang })
  }))
  if (a.pages.length > 4) a.pages = a.pages.slice(0, 3).concat({ titre: 'Autres gains', detail: '+' + (a.pages.length - 3), rang: 0 })
  a.duree = Math.max([2800, 4200, 5200][a.rang], 500 + 1600 * a.pages.length)
}

// Résoudre les touches au moment du gain, y compris si le joueur les a changées.
function feteTouche(nom, texte) {
  let touches = Client.options.keyMappings
  for (let i = 0; i < touches.length; i++) {
    let k = touches[i]
    if (String(k.getName()) == nom && !k.isUnbound()) return '[' + k.getTranslatedKeyMessage().getString() + '] ' + texte
  }
  return texte
}

if (typeof CREUX_NIVEAUX != 'undefined') CREUX_NIVEAUX.montee(m => {
  let coeurs = m.vie / 2, l = []
  if (coeurs && !/^(Force|Dextérité|Mana|Résistance|Endurance) [ +]/.test(m.details || '')) l.push('+' + String(coeurs).replace('.', ',') + (coeurs >= 2 ? ' cœurs' : ' cœur'))
  if (m.details) m.details.split('\n').forEach(s => {
    l.push(/^(Mon profil|Ma classe|Ma sous-classe) · /.test(s) ? feteTouche('key.kubejs.port_sec', s) : s)
  })
  feteAjouter('Niveau ' + m.niveau, l.join('\n'), m.grand ? 2 : 1)
})
NetworkEvents.dataReceived('creux_fete_compagnon', e => {
  let d = e.data
  let detail = String(d.getString('detail'))
  if (d.getString('genre') == 'chien') detail = feteTouche('key.creux_chiens.fiche', detail)
  feteAjouter(String(d.getString('nom')) + ' · niveau ' + d.getInt('niveau'), detail, 0)
})

// Éclats brefs, sur les côtés, en dessous des yeux. Le mode de celui qui regarde fait foi.
const $FetePart = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
NetworkEvents.dataReceived('creux_fete_eclat', e => CREUX_UI.garde('fete_eclat', () => {
  if (feteMode() || CREUX_UI.estReduit() || !Client.level || !Client.player || Client.options.hideGui) return
  let p = Client.level.getEntity(e.data.getInt('id')), n = e.data.getBoolean('grand') ? 22 : 12
  if (!p) return
  // De près, un éclat couvre la barre de vie. Le joueur fêté n'en a donc jamais devant ses propres yeux, même au galop.
  // Ailleurs, rien à moins de deux blocs ; les gros éclats blancs d'un ami, pas à moins de quatre.
  let camera = Client.gameRenderer.getMainCamera(), oeil = camera.getPosition(), yeux = !camera.isDetached()
  if (yeux && p.getId() == Client.player.getId()) return
  for (let i = 0; i < n; i++) {
    let a = i * 2.4, r = 0.62 + 0.14 * (i % 3)
    let x = p.x + Math.cos(a) * r, y = p.y + 0.06 + i * 0.52 / n, z = p.z + Math.sin(a) * r
    if (Math.pow(x - oeil.x(), 2) + Math.pow(y - oeil.y(), 2) + Math.pow(z - oeil.z(), 2) < (yeux && i % 4 == 0 ? 16 : 4)) continue
    Client.level.addParticle(i % 4 ? $FetePart.WAX_ON : $FetePart.END_ROD, x, y, z, 0, 0.035 + i * 0.05 / n, 0)
  }
}))

// Une seule musique pour toutes les fêtes : celle que le jeu joue pour un succès rare. Un vrai succès la joue aussi,
// comme une victoire : tant qu'elle s'entend, elle ne repart pas, quel que soit le premier arrivé.
const FETE_MUSIQUE = 5500, $FeteSons = Java.loadClass('net.minecraft.sounds.SoundEvents'), $FeteUi = Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance')
let feteNotre = false, feteJouee = -FETE_MUSIQUE, feteAutre = -FETE_MUSIQUE
NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.sound.PlaySoundEvent'), e => {
  if (feteNotre || String(e.getName()) != 'ui.toast.challenge_complete') return
  if (annonceTemps() - feteJouee < FETE_MUSIQUE) e.setSound(null)
  else feteAutre = annonceTemps()
})
ClientEvents.tick(() => {
  let a = annonce, t = annonceTemps()
  if (!a || a.style != 'fete' || a.note || !Client.player || feteMode() || Client.options.hideGui) return
  a.note = 1
  if (t - a.debut > 500 || t - Math.max(feteJouee, feteAutre) < FETE_MUSIQUE) return
  CREUX_UI.garde('fete_son', () => {
    feteNotre = true
    try { Client.getSoundManager().play($FeteUi.forUI($FeteSons.UI_TOAST_CHALLENGE_COMPLETE, 1, 0.4)); feteJouee = t }
    finally { feteNotre = false }
  })
})

function feteDessiner(g, ui, a, t) {
  let z = ui.hud.zoneBanniere(g.guiWidth(), g.guiHeight()), combat = ui.hud.enCombat()
  let page = a.pages[Math.max(0, Math.min(a.pages.length - 1, Math.floor(t * a.pages.length / a.duree)))]
  let petit = !page.rang || combat || feteMode() == 1
  let calme = ui.estReduit() || feteMode() == 1
  let h = g.guiHeight(), haut = Math.floor(h / 2) - 24
  let bas = combat && z.y >= h / 2 + 17
  let y = bas ? z.y : Math.min(z.y, haut - 31)
  let place = Math.max(16, bas ? Math.min(34, h - y - 48) : haut - y)
  let vis = calme ? 1 : Math.max(0, Math.min(1, t / 200, (a.duree - t) / 360))
  if (vis <= 0.02) return true
  let ouverture = calme ? 1 : 1 - Math.pow(1 - Math.min(1, t / 520), 3)
  if (typeof atelierSur == 'function' && atelierSur(g, 'fete', (p, k) => {
    let rang = petit ? 0 : page.rang, hauteur = [32, 54, 68][rang]
    let hud = ui.hud.blocs(), libre = g.guiWidth() - 40
    if (hud && !bas) libre = Math.min(libre, Math.max(150, Number(hud.largeurCentre(y, hauteur / k))))
    let e = Math.max(0.25, Math.min(1, place * k / hauteur, libre * k / [190, 258, 294][rang]))
    fetePeindre(p, z.x * k, y * k, e, rang, page.titre, page.detail, vis, ouverture, calme ? -1 : t)
  })) return true
  // Ancien client ou atelier indisponible : la même page dans la bannière du jeu.
  ui.remp(g, z.x - z.maxL / 2, y, z.x + z.maxL / 2, y + 26, ui.alpha(ui.C.NOIR, vis * 0.65))
  ui.centrer(g, ui.tronquer(page.titre, z.maxL), z.x, y + 3, ui.alpha(ui.C.OR_VIF, vis), true)
  if (page.detail) ui.centrer(g, ui.tronquer(page.detail, z.maxL), z.x, y + 15, ui.alpha(ui.C.CRAIE, vis), true)
  return true
}

// Dessin en unités de l'Atelier. Deux ailes de laiton s'ouvrent, une étoile remonte de chaque côté.
function fetePeindre(p, x, y, e, rang, titre, detail, vis, ouverture, t) {
  let h = [32, 54, 68][rang], l = [190, 258, 294][rang], cy = h / 2
  let or = 0xfff5c774 | 0, ivoire = 0xffffefc1 | 0, ombre = 0xff140e12 | 0
  let trait = (u, v, w, hauteur, c) => p.aplat(x + u * e, y + v * e, w * e, hauteur * e, c)
  let halo = (u, v, w, hauteur, c) => p.lueur(x + u * e, y + v * e, w * e, hauteur * e, c)
  function etoile(u, v, r) {
    halo(u, v, 3 * r, 2 * r, 0x8fffc044 | 0)
    trait(u - r, v - 0.3, 2 * r, 0.6, or)
    trait(u - 0.3, v - r * 1.4, 0.6, 2.8 * r, or)
    for (let i = -2; i <= 2; i++) {
      let b = (3 - Math.abs(i)) * r / 6
      trait(u - b, v + (i - 0.5) * r / 4, 2 * b, r / 4, ivoire)
    }
  }
  p.voile(0, 0, vis)
  // Fond fondu, jamais de panneau opaque entre le joueur et le monde.
  halo(0, cy, l / 2, h * 0.5, 0xff090b16 | 0)
  halo(0, cy, l / 2, h * 0.5, 0xfa0d101c | 0)
  halo(0, cy, l * 0.44, h * 0.47, 0xd9231b24 | 0)
  if (rang) halo(0, cy - 3, 86, 24, 0x48cb7626)
  // Le blason s'abaisse sur le nombre. Un seul éclair chaud, local au blason.
  let choc = t < 0 ? 0 : Math.max(0, 1 - Math.abs(t - 240) / 230)
  if (rang == 2) {
    let v = 12 - (1 - ouverture) * 5
    halo(0, v, 49, 12, 0x98e59128 | 0)
    if (choc > 0) halo(0, cy - 7, 132, 26, (Math.round(148 * choc) << 24) | 0xffc465)
    for (let i = -10; i <= 10; i++) {
      let b = Math.abs(i), hauteur = b < 6 ? 7 - b : (b - 3) * 0.8
      trait(i - 0.5, v - hauteur, 1, hauteur, b < 3 ? ivoire : or)
    }
    trait(-9, v + 1, 18, 0.8, or)
    etoile(0, v - 7, 2.4)
    for (let j = 0; t >= 0 && j < 26; j++) {
      let f = Math.max(0, Math.min(1, (t - 180 - j * 13) / 1460))
      if (f <= 0 || f >= 1) continue
      let u = (j % 2 ? -1 : 1) * (22 + (j * 47 % 89) * Math.sqrt(f))
      let b = 14 - 36 * f + 84 * f * f, r = Math.sin(f * Math.PI)
      halo(u, b, 2.2 * r, 3 * r, 0xb9ffb039 | 0)
      trait(u, b, 0.55 * r, (0.6 + f * 2) * r, ivoire)
    }
  }
  let portee = (l / 2 - 9) * ouverture
  for (let cote = -1; cote <= 1; cote += 2) {
    let v = cy + (detail ? [1, 4, 6][rang] : [7, 12, 14][rang])
    for (let i = 0; i < 10; i++) {
      let w = portee / 10
      trait(cote > 0 ? i * w : -(i + 1) * w, v, w, 0.55, ((234 - 22 * i) << 24) | 0xffcb72)
    }
    let bout = portee * 0.77
    etoile(cote * bout, v, [1.9, 3, 4][rang])
    if (rang) {
      let m = (rang == 2 ? 63 : 56), a = Math.max(0, portee - m)
      // Trois plumes effilées de chaque côté de la grande étape.
      for (let j = 0; j < (rang == 2 ? 3 : 1); j++) {
        let w = a * (1 - 0.18 * j)
        if (!w) continue
        let u = (m + j * 3) * cote, b = cy - 6 - j * 3
        halo(u + cote * w * 0.35, b, w * 0.72, 1.2, 0xd9ffc062 | 0)
        trait(cote > 0 ? u : u - w, b, w, 0.45, 0xaafed592 | 0)
        if (!j) etoile(u, b, rang == 2 ? 5 : 3.5)
      }
    }
    if (t >= 0 && rang) for (let j = 0; j < rang * 5; j++) {
      let f = (t / 2100 + j * 0.313 + (cote > 0 ? 0.5 : 0)) % 1
      let u = cote * (56 + j * 23 % 58) * ouverture, r = Math.sin(f * Math.PI) * (j % 3 ? 0.7 : 1.3)
      halo(u, h * (0.86 - 0.72 * f), r, r * 1.5, 0xffffe7a4 | 0)
    }
  }
  function mot(police, taille, s, v, largeur, c) {
    let corps = taille * e
    corps *= Math.min(1, largeur * e / Math.max(1, p.largeur(police, corps, s)))
    let base = y + v * e
    p.centrer(police, corps, s, x, base + 0.9 * e, ombre)
    p.centrer(police, corps, s, x, base, c)
  }
  // Trois tailles fixes pour ménager l'atlas de lettres de l'Atelier.
  let arrivee = rang == 2 && t >= 0 && t < 360
  let k = arrivee ? (t < 170 ? 1.28 : t < 260 ? 0.94 : 1.06) : 1
  let ty = cy - (detail ? [5.5, 7, 7][rang] : 0)
  mot(3, [11.5, 22, 26][rang] * k, titre, ty - (arrivee ? 11 * (1 - ouverture) : 0), [145, 98, 112][rang] * k, ivoire)
  if (detail) {
    let coeur = /cœur/.test(detail), point = /point à dépenser/.test(detail)
    let v = cy + [7.6, 13, 16][rang], taille = [9.5, 11, 12][rang]
    if (coeur || point) {
      let u = -Math.min(l * 0.36, p.largeur(1, taille * e, detail) / (2 * e)) - 8
      if (point) etoile(u, v, 3.2)
      else {
        trait(u - 3.5, v - 3, 3, 1, 0xfffe967c | 0)
        trait(u + 0.5, v - 3, 3, 1, 0xfffe967c | 0)
        for (let j = 0; j < 5; j++) trait(u - 4.5 + j, v - 2 + j, 9 - j * 2, 1, 0xffff7466 | 0)
      }
    }
    mot(1, taille, detail, v, l * 0.72, 0xfffffaef | 0)
  }
  p.voile(0, 0, 1)
}
