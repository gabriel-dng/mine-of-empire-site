// priority: 1000
// Socle visuel et moteur d'animations de Mine of Empire (D-064, D-065).
// Une seule grammaire : bois sombre, papier, laiton et animations courtes (150 à 300 ms),
// indépendantes de la vitesse d'affichage, jamais bloquantes, avec un mode animations réduites.
// Utilisable par tous les scripts client (CREUX_UI) et reproductible hors jeu sous Node.js.

const CREUX_UI = (function () {
  // ---- Palette unique (bois sombre, papier, laiton, états) ----
  const C = {
    NOIR: 0xFF1B1411 | 0,
    BOIS_TRES_SOMBRE: 0xFF241915 | 0,
    BOIS_SOMBRE: 0xFF39231B | 0,
    BOIS: 0xFF563626 | 0,
    BOIS_CLAIR: 0xFF7C5038 | 0,
    VOILE: 0x98100B08 | 0,

    HUD_FOND: 0xD81A130E | 0,
    HUD_FOND_DOUX: 0xBD1A130E | 0,
    HUD_CREUX: 0xFF33261C | 0,

    PAPIER: 0xFFF1E5CB | 0,
    PAPIER_CLAIR: 0xFFFAF3E0 | 0,
    PAPIER_FEUILLE: 0xFFE6D3AC | 0,
    PAPIER_SOMBRE: 0xFFC7AC7D | 0,
    PAPIER_BORD: 0xFFAA8C5F | 0,

    ENCRE: 0xFF291C15 | 0,
    ENCRE_DOUCE: 0xFF6B533B | 0,
    CRAIE: 0xFFF3EFE6 | 0,
    CRAIE_DOUCE: 0xFFC8BCA8 | 0,

    LAITON_SOMBRE: 0xFF8F602E | 0,
    LAITON: 0xFFD3A152 | 0,
    LAITON_CLAIR: 0xFFF6D68C | 0,
    OR_VIF: 0xFFFFEBA8 | 0,

    VERT_SOMBRE: 0xFF264528 | 0,
    VERT: 0xFF385F3B | 0,
    VERT_CLAIR: 0xFF77B362 | 0,

    ROUGE_SOMBRE: 0xFF6E1E16 | 0,
    ROUGE: 0xFF9C2F22 | 0,
    ROUGE_CLAIR: 0xFFE05746 | 0,

    AMBRE_SOMBRE: 0xFF8A4E12 | 0,
    AMBRE: 0xFFB86B1A | 0,
    AMBRE_CLAIR: 0xFFEBB04E | 0,

    ACIER_SOMBRE: 0xFF2C4153 | 0,
    ACIER: 0xFF426077 | 0,
    ACIER_CLAIR: 0xFF6D90A8 | 0,

    ETEINT: 0xFFC9BC9F | 0,
    ETEINT_CLAIR: 0xFFDCCFB4 | 0,
    ETEINT_SOMBRE: 0xFF9E9077 | 0,
    ETEINT_TEXTE: 0xFF7D6E57 | 0,

    OMBRE: 0x660A0604 | 0,
    BLANC: 0xFFFFFFFF | 0
  }

  // ---- Durées de référence (ms) ----
  const T = {
    OUVRIR: 200,
    FERMER: 160,
    SURVOL: 150,
    CLIC: 140,
    BARRE_DEMI_VIE: 70,
    BARRE_TRAINEE: 260,
    NOMBRE: 220,
    CARTE_FLIP: 280,
    RECOMPENSE: 260,
    ONGLET: 180,
    HUD_ENTREE: 220,
    HUD_SORTIE: 180,
    BANNIERE_ENTREE: 260,
    BANNIERE_SORTIE: 240,
    REDUIT_MAX: 45
  }

  // ---- Marges et rythmes communs (pixels logiques) ----
  const M = {
    BORD_ECRAN: 8,
    CADRE: 6,
    INTERNE: 10,
    ECART: 6,
    BOUTON_H: 20,
    BOUTON_PRINCIPAL_H: 24,
    ONGLET_H: 18,
    BARRE_H: 6
  }

  // ---- Sons discrets (tous d'origine Minecraft, volume bas) ----
  const SONS = {
    clic: ['minecraft:ui.button.click', 0.35, 1.05],
    survol: ['minecraft:ui.button.click', 0.08, 1.45],
    valider: ['minecraft:entity.experience_orb.pickup', 0.25, 1.25],
    page: ['minecraft:item.book.page_turn', 0.45, 1.05],
    ouvrir: ['minecraft:item.book.page_turn', 0.35, 0.95],
    fermer: ['minecraft:item.book.page_turn', 0.25, 0.82],
    recompense: ['minecraft:block.amethyst_block.chime', 0.45, 1.15],
    decouverte: ['minecraft:block.amethyst_block.resonate', 0.5, 0.8],
    victoire: ['minecraft:ui.toast.challenge_complete', 0.40, 1.0],
    alerte: ['minecraft:block.bell.use', 0.32, 0.85],
    refus: ['minecraft:block.note_block.bass', 0.30, 0.72]
  }

  // ---- Micro-icônes dessinées maison (7x7, zéro pixel tiers) ----
  const ICONES = {
    mereau: [
      '..###..',
      '.#...#.',
      '#.#.#.#',
      '#..#..#',
      '#.#.#.#',
      '.#...#.',
      '..###..'
    ],
    epee: [
      '.....##',
      '....##.',
      '#..##..',
      '##.#...',
      '.##....',
      '.###...',
      '#..##..'
    ],
    bouclier: [
      '#######',
      '###.###',
      '###.###',
      '#.....#',
      '###.###',
      '.##.##.',
      '..###..'
    ],
    couronne: [
      '#..#..#',
      '#.#.#.#',
      '#######',
      '#######',
      '#######',
      '.#####.',
      '.......'
    ],
    etoile: [
      '...#...',
      '...#...',
      '.#####.',
      '..###..',
      '.##.##.',
      '#.....#',
      '.......'
    ],
    coche: [
      '.......',
      '......#',
      '.....##',
      '#...##.',
      '##.##..',
      '.###...',
      '..#....'
    ],
    croix: [
      '#.....#',
      '.#...#.',
      '..#.#..',
      '...#...',
      '..#.#..',
      '.#...#.',
      '#.....#'
    ],
    livre: [
      '.......',
      '###.###',
      '#..#..#',
      '#..#..#',
      '#..#..#',
      '###.###',
      '...#...'
    ],
    carte: [
      '#######',
      '#.#...#',
      '#..#..#',
      '#.#.#.#',
      '#...#.#',
      '#..#..#',
      '#######'
    ],
    cheval: [
      '....##.',
      '...####',
      '..#####',
      '.####..',
      '.####..',
      '.#..#..',
      '.#..#..'
    ],
    chien: [
      '#...#..',
      '#####..',
      '##.##..',
      '.#####.',
      '.#####.',
      '.#...#.',
      '.#...#.'
    ],
    marteau: [
      '.#####.',
      '.#####.',
      '...#...',
      '...#...',
      '...#...',
      '...#...',
      '...#...'
    ],
    flamme: [
      '....#..',
      '...##..',
      '..####.',
      '.##.##.',
      '##...##',
      '##...##',
      '.#####.'
    ],
    lune: [
      '..####.',
      '.###...',
      '###....',
      '###....',
      '###....',
      '.###...',
      '..####.'
    ],
    trophee: [
      '#######',
      '#.#.#.#',
      '.#####.',
      '..###..',
      '...#...',
      '..###..',
      '.#####.'
    ],
    bourse: [
      '.#.#.#.',
      '..###..',
      '..#.#..',
      '.#####.',
      '#######',
      '#######',
      '.#####.'
    ],
    boussole: [
      '...#...',
      '...#...',
      '..###..',
      '###.###',
      '..###..',
      '...#...',
      '...#...'
    ],
    oeil: [
      '.......',
      '..###..',
      '.#...#.',
      '#..#..#',
      '.#...#.',
      '..###..',
      '.......'
    ],
    inconnu: [
      '.#####.',
      '##...##',
      '.....##',
      '...###.',
      '...##..',
      '.......',
      '...##..'
    ],
    crane: [
      '.#####.',
      '#######',
      '#..#..#',
      '#######',
      '.##.##.',
      '.#####.',
      '.#.#.#.'
    ],
    coeur: [
      '.##.##.',
      '#######',
      '#######',
      '.#####.',
      '..###..',
      '...#...',
      '.......'
    ]
  }

  // ---- État interne du moteur ----
  let horlogeExterne = null
  let reduire = false
  let configChargee = false
  const etatsDt = {}
  const panneaux = {}
  const boutons = {}
  const barres = {}
  const nombres = {}
  const cartes = {}
  const recompenses = {}
  const ongletsEtats = {}
  const erreurs = {}

  function garde(nom, fn) {
    try {
      return fn()
    } catch (err) {
      if (!erreurs[nom]) {
        erreurs[nom] = true
        if (typeof console != 'undefined' && console.error) console.error('[creux_ui] ' + nom + ' : ' + err)
      }
      return undefined
    }
  }

  // ---- Temps et mode animations réduites ----
  function temps() { return horlogeExterne !== null ? horlogeExterne : Date.now() }
  function fixerHorloge(ms) { horlogeExterne = ms === null || ms === undefined ? null : Number(ms) }
  function dt(cle) {
    let maintenant = temps()
    let precedent = etatsDt[cle]
    etatsDt[cle] = maintenant
    if (precedent === undefined) return 16
    let d = maintenant - precedent
    if (d < 0) return 0
    return d > 100 ? 100 : d
  }
  function duree(ms) { return reduire ? Math.min(ms, T.REDUIT_MAX) : ms }

  // Lecture/écriture facultative de config/creux_interface.json (partagé avec creux_arbre et autres mods maison).
  // Par JsonIO : KubeJS refuse FMLPaths et java.nio.file, et le réglage se perdait sans un mot.
  const FICHIER = 'config/creux_interface.json'
  function chargerConfig() {
    if (configChargee) return
    configChargee = true
    if (typeof JsonIO == 'undefined') return
    garde('config_lire', () => {
      let obj = JsonIO.read(FICHIER)
      let v = obj ? obj.get('animations_reduites') : null
      if (v !== null && v !== undefined) reduire = String(v) == 'true'
      if (obj) obj.keySet().forEach(k => { if (String(k) != 'animations_reduites') reglages[String(k)] = String(obj.get(k)) })
    })
  }
  function sauverConfig(cle, valeur) {
    if (typeof JsonIO == 'undefined') return
    garde('config_ecrire', () => {
      let tout = JsonIO.readJson(FICHIER)
      if (!tout || tout.isJsonNull()) tout = JsonIO.parseRaw('{}').getAsJsonObject()
      else tout = tout.getAsJsonObject()
      tout.addProperty(cle, valeur)
      JsonIO.write(FICHIER, tout)
    })
  }
  // Autres réglages du joueur, en texte, dans le même fichier.
  const reglages = {}
  function reglage(cle, defaut) {
    if (!configChargee) chargerConfig()
    return reglages[cle] === undefined ? defaut : reglages[cle]
  }
  function definirReglage(cle, valeur) {
    if (!configChargee) chargerConfig()
    if (reglages[cle] === String(valeur)) return
    reglages[cle] = String(valeur)
    sauverConfig(cle, typeof valeur == 'boolean' ? valeur : reglages[cle])
  }

  // ---- Taille des indications à l'écran : la même part de l'écran partout, quelle que soit l'échelle d'interface ----
  const TAILLES = ['petit', 'moyen', 'grand']
  function taille() {
    let t = TAILLES.indexOf(String(reglage('taille', 'moyen')))
    return t < 0 ? 1 : t
  }
  function definirTaille(n) { definirReglage('taille', TAILLES[borner(n, 0, 2)]) }
  // Points d'écran par point de dessin, au demi près pour des lettres nettes. Moyen : 1,5 en 768 lignes, 2 en 1080, 2,5 en 1440, 4 en 2160.
  function pointsEcran(hauteurEcran) {
    let base = borner(Math.round(hauteurEcran / 1080 * 1.9 * 2) / 2, 1, 5)
    let pas = Math.max(0.5, Math.round(base * 0.25 * 2) / 2)
    return Math.max(1, base + (taille() - 1) * pas)
  }
  // Facteur à donner à la pose pour dessiner à cette taille dans l'interface.
  function echelleHud(guiH) {
    let f = typeof Client != 'undefined' && Client ? Client.window : null
    if (!f) return 1
    let h = Number(f.getHeight())
    return h > 0 ? pointsEcran(h) * guiH / h : 1
  }
  function estReduit() {
    if (!configChargee) chargerConfig()
    return !!reduire
  }
  function definirReduit(valeur, sauver) {
    if (!configChargee) chargerConfig()
    reduire = !!valeur
    if (sauver !== false) sauverConfig('animations_reduites', reduire)
    return reduire
  }
  function basculerReduit() {
    definirReduit(!estReduit(), true)
    son('clic')
    return reduire
  }

  // ---- Courbes d'animation (0..1 -> 0..1) ----
  function borner(v, a, b) { return v < a ? a : v > b ? b : v }
  function lerp(a, b, t) { return a + (b - a) * t }
  function easeOutCubic(t) { let u = 1 - borner(t, 0, 1); return 1 - u * u * u }
  function easeInCubic(t) { let u = borner(t, 0, 1); return u * u * u }
  function easeInOutCubic(t) {
    let u = borner(t, 0, 1)
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
  }
  function easeOutBack(t) {
    let u = borner(t, 0, 1)
    let c1 = 1.35, c3 = c1 + 1
    let d = u - 1
    return 1 + c3 * d * d * d + c1 * d * d
  }
  function lissage(courant, cible, demiVieMs, dtMs) {
    if (estReduit() || demiVieMs <= 0) return cible
    let f = 1 - Math.pow(0.5, borner(dtMs, 0, 100) / demiVieMs)
    let v = courant + (cible - courant) * f
    return Math.abs(cible - v) < 0.0005 ? cible : v
  }

  // ---- Couleurs (toujours en int 32 bits signé pour Rhino/Java) ----
  function alpha(argb, facteur) {
    let a = ((argb >>> 24) & 0xFF) * borner(facteur, 0, 1)
    return ((Math.round(a) << 24) | (argb & 0x00FFFFFF)) | 0
  }
  function melanger(c1, c2, t) {
    let k = borner(t, 0, 1)
    let a1 = (c1 >>> 24) & 0xFF, r1 = (c1 >>> 16) & 0xFF, g1 = (c1 >>> 8) & 0xFF, b1 = c1 & 0xFF
    let a2 = (c2 >>> 24) & 0xFF, r2 = (c2 >>> 16) & 0xFF, g2 = (c2 >>> 8) & 0xFF, b2 = c2 & 0xFF
    let a = Math.round(a1 + (a2 - a1) * k)
    let r = Math.round(r1 + (r2 - r1) * k)
    let g = Math.round(g1 + (g2 - g1) * k)
    let b = Math.round(b1 + (b2 - b1) * k)
    return ((a << 24) | (r << 16) | (g << 8) | b) | 0
  }

  // ---- Sons ----
  function son(type) {
    if (typeof Client == 'undefined' || !Client || !Client.player) return
    let s = SONS[type] || SONS.clic
    garde('son_' + type, () => Client.player.playSound(s[0], s[1], s[2]))
  }

  // Caches légers (bornés à 512 entrées) pour éviter les appels Rhino -> Java répétitifs à chaque image.
  let cacheLargeur = {}, cacheLargeurN = 0
  let cacheTronque = {}, cacheTronqueN = 0
  function viderCachesTexte() { cacheLargeur = {}; cacheLargeurN = 0; cacheTronque = {}; cacheTronqueN = 0 }

  // ---- Texte et mise en forme ----
  function formatNombre(n) {
    let v = Math.round(Number(n) || 0)
    let signe = v < 0 ? '−' : ''
    let s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    return signe + s
  }
  function largeurTexte(t) {
    let s = typeof t == 'string' ? t : (t && typeof t.getString == 'function' ? String(t.getString()) : String(t))
    let c = cacheLargeur[s]
    if (c !== undefined) return c
    let w
    if (typeof Client == 'undefined' || !Client || !Client.font) w = s.length * 6
    else if (typeof Client.font['width(java.lang.String)'] == 'function') w = Client.font['width(java.lang.String)'](s)
    else w = Client.font.width(s)
    if (cacheLargeurN >= 512) { cacheLargeur = {}; cacheLargeurN = 0 }
    cacheLargeur[s] = w
    cacheLargeurN++
    return w
  }
  function tronquer(texte, maxLargeur) {
    let s = String(texte), m = Math.floor(maxLargeur)
    let cle = m + '\u0000' + s
    let c = cacheTronque[cle]
    if (c !== undefined) return c
    let res
    if (largeurTexte(s) <= m) res = s
    else if (typeof Client != 'undefined' && Client && Client.font && typeof Client.font.plainSubstrByWidth == 'function') {
      let ell = largeurTexte('…')
      res = String(Client.font.plainSubstrByWidth(s, Math.max(0, m - ell))) + '…'
    } else {
      let out = s
      while (out.length > 1 && largeurTexte(out + '…') > m) out = out.slice(0, -1)
      res = out + '…'
    }
    if (cacheTronqueN >= 512) { cacheTronque = {}; cacheTronqueN = 0 }
    cacheTronque[cle] = res
    cacheTronqueN++
    return res
  }
  function decouperLignes(texte, maxLargeur, maxLignes) {
    let mots = String(texte || '').split(/\s+/)
    let lignes = ['']
    for (let i = 0; i < mots.length; i++) {
      let m = mots[i]
      if (!m) continue
      let courant = lignes[lignes.length - 1]
      let essai = courant ? courant + ' ' + m : m
      if (!courant || largeurTexte(essai) <= maxLargeur) lignes[lignes.length - 1] = essai
      else lignes.push(m)
    }
    if (maxLignes && lignes.length > maxLignes) {
      lignes = lignes.slice(0, maxLignes)
      lignes[maxLignes - 1] = tronquer(lignes[maxLignes - 1], maxLargeur)
    }
    return lignes
  }
  function ecrire(g, texte, x, y, couleur, ombre) {
    let xi = Math.round(x) | 0, yi = Math.round(y) | 0, ci = couleur | 0
    if (((ci >>> 24) & 0xFF) < 6) return
    if (typeof texte == 'string') {
      if (typeof g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'] == 'function') {
        g['drawString(net.minecraft.client.gui.Font,java.lang.String,int,int,int,boolean)'](Client.font, texte, xi, yi, ci, !!ombre)
      } else {
        g.drawString(Client.font, texte, xi, yi, ci, !!ombre)
      }
    } else {
      if (typeof g['drawString(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int,int,boolean)'] == 'function') {
        g['drawString(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int,int,boolean)'](Client.font, texte, xi, yi, ci, !!ombre)
      } else {
        g.drawString(Client.font, texte, xi, yi, ci, !!ombre)
      }
    }
  }
  function centrer(g, texte, cx, y, couleur, ombre, maxLargeur) {
    let t = maxLargeur && typeof texte == 'string' ? tronquer(texte, maxLargeur) : texte
    let w = largeurTexte(t)
    ecrire(g, t, Math.round(cx - w / 2), y, couleur, ombre)
  }

  // ---- Primitives pose & géométrie (entiers 32 bits forcés pour Rhino/Java) ----
  function remp(g, x1, y1, x2, y2, couleur) {
    let c = couleur | 0
    if (((c >>> 24) & 0xFF) < 4) return
    let a = Math.round(x1) | 0, b = Math.round(y1) | 0, c2 = Math.round(x2) | 0, d = Math.round(y2) | 0
    if (c2 <= a || d <= b) return
    g.fill(a, b, c2, d, c)
  }
  function poseTranslater(p, x, y, z) {
    if (typeof p['translate(double,double,double)'] == 'function') p['translate(double,double,double)'](Number(x), Number(y), Number(z || 0))
    else p.translate(Number(x), Number(y), Number(z || 0))
  }
  function poseEchelle(p, sx, sy, sz) {
    if (typeof p['scale(float,float,float)'] == 'function') p['scale(float,float,float)'](Number(sx), Number(sy), Number(sz === undefined ? 1 : sz))
    else p.scale(Number(sx), Number(sy), Number(sz === undefined ? 1 : sz))
  }
  function contour(g, x, y, w, h, couleur) {
    let xi = Math.round(x) | 0, yi = Math.round(y) | 0, wi = Math.round(w) | 0, hi = Math.round(h) | 0, ci = couleur | 0
    if (wi <= 0 || hi <= 0 || ((ci >>> 24) & 0xFF) < 4) return
    g.fill(xi, yi, xi + wi, yi + 1, ci)
    g.fill(xi, yi + hi - 1, xi + wi, yi + hi, ci)
    g.fill(xi, yi + 1, xi + 1, yi + hi - 1, ci)
    g.fill(xi + wi - 1, yi + 1, xi + wi, yi + hi - 1, ci)
  }
  function relief(g, x, y, w, h, fond, clair, sombre, bord) {
    let xi = Math.round(x) | 0, yi = Math.round(y) | 0, wi = Math.round(w) | 0, hi = Math.round(h) | 0
    if (wi < 3 || hi < 3) return
    g.fill(xi, yi, xi + wi, yi + hi, (bord === undefined ? C.NOIR : bord) | 0)
    g.fill(xi + 1, yi + 1, xi + wi - 1, yi + hi - 1, fond | 0)
    g.fill(xi + 1, yi + 1, xi + wi - 1, yi + 2, clair | 0)
    g.fill(xi + 1, yi + 1, xi + 2, yi + hi - 1, clair | 0)
    g.fill(xi + 1, yi + hi - 2, xi + wi - 1, yi + hi - 1, sombre | 0)
    g.fill(xi + wi - 2, yi + 1, xi + wi - 1, yi + hi - 1, sombre | 0)
  }

  // ---- Icônes & flèche vectorielle ----
  function icone(g, nom, x, y, couleur, echelle) {
    let grille = ICONES[nom]
    if (!grille) return
    let s = echelle || 1, xi = Math.round(x), yi = Math.round(y), ci = couleur | 0
    if (((ci >>> 24) & 0xFF) < 4) return
    for (let j = 0; j < grille.length; j++) {
      let ligne = grille[j]
      let i = 0
      while (i < ligne.length) {
        if (ligne.charAt(i) != '#') { i++; continue }
        let k = i
        while (k + 1 < ligne.length && ligne.charAt(k + 1) == '#') k++
        g.fill(xi + i * s, yi + j * s, xi + (k + 1) * s, yi + (j + 1) * s, ci)
        i = k + 1
      }
    }
  }
  // Flèche pleine tournée par la pose (0° = haut, sens horaire). Des points arrondis à la grille faisaient une tache.
  const FLECHE = [[-4.5, 0.5], [-3.5, 1.5], [-2.5, 2.5], [-1.5, 3.5], [-0.5, 4.5], [0.5, 1.5], [1.5, 1.5], [2.5, 1.5], [3.5, 1.5]] // haut de rangée, demi-largeur
  let axeZ = null
  function fleche(g, cx, cy, angleDeg, rayon, couleur, ombre) {
    let ci = couleur | 0, k = (rayon || 5) / 4.5
    if (((ci >>> 24) & 0xFF) < 4) return
    if (typeof Java != 'undefined') {
      if (!axeZ) axeZ = Java.loadClass('com.mojang.math.Axis').ZP
      let p = g.pose()
      p.pushPose()
      try {
        poseTranslater(p, cx, cy, 0)
        p.mulPose(axeZ.rotationDegrees(Number(angleDeg)))
        // Rangées sur une grille deux fois plus fine : les demi-largeurs restent entières.
        poseEchelle(p, k / 2, k / 2, 1)
        if (ombre !== false) {
          let noir = alpha(C.NOIR, ((ci >>> 24) & 0xFF) / 255)
          for (let i = 0; i < FLECHE.length; i++) { let h = FLECHE[i][0] * 2, l = FLECHE[i][1] * 2 + 2; g.fill(-l | 0, (h - 2) | 0, l | 0, (h + 4) | 0, noir) }
        }
        for (let i = 0; i < FLECHE.length; i++) { let h = FLECHE[i][0] * 2, l = FLECHE[i][1] * 2; g.fill(-l | 0, h | 0, l | 0, (h + 2) | 0, ci) }
      } finally { p.popPose() }
    } else {
      // Secours hors-jeu (Node.js maquettes) : mêmes rangées pivotées en 2D.
      let rad = Number(angleDeg) * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad)
      let noir = alpha(C.NOIR, ((ci >>> 24) & 0xFF) / 255)
      let dess = (dy, col) => {
        for (let i = 0; i < FLECHE.length; i++) {
          let rowY = FLECHE[i][0] * k, demi = FLECHE[i][1] * k
          for (let u = -demi; u <= demi; u += 0.6) {
            let px = Math.round(cx + u * ca - rowY * sa), py = Math.round(cy + u * sa + rowY * ca) + dy
            g.fill(px, py, px + 1, py + 1, col)
          }
        }
      }
      if (ombre !== false) dess(1, noir)
      dess(0, ci)
    }
  }

  // ---- Cadres normalisés (menu parchemin et cartouche HUD) ----
  function equerres(g, x, y, w, h, facteurAlpha) {
    let a = facteurAlpha === undefined ? 1 : facteurAlpha
    let or = alpha(C.LAITON, a), clair = alpha(C.LAITON_CLAIR, a), bord = alpha(C.NOIR, a)
    let coins = [[x + 1, y + 1, 1, 1], [x + w - 2, y + 1, -1, 1], [x + 1, y + h - 2, 1, -1], [x + w - 2, y + h - 2, -1, -1]]
    for (let i = 0; i < coins.length; i++) {
      let cx = coins[i][0], cy = coins[i][1], dx = coins[i][2], dy = coins[i][3]
      let hx0 = dx > 0 ? cx : cx - 10, hx1 = dx > 0 ? cx + 11 : cx + 1
      let hy0 = dy > 0 ? cy : cy - 3, hy1 = dy > 0 ? cy + 4 : cy + 1
      let vx0 = dx > 0 ? cx : cx - 3, vx1 = dx > 0 ? cx + 4 : cx + 1
      let vy0 = dy > 0 ? cy : cy - 10, vy1 = dy > 0 ? cy + 11 : cy + 1
      let rx = dx > 0 ? cx + 1 : cx - 2, ry = dy > 0 ? cy + 1 : cy - 2
      remp(g, hx0, hy0, hx1, hy1, or)
      remp(g, vx0, vy0, vx1, vy1, or)
      remp(g, rx, ry, rx + 2, ry + 2, clair)
      remp(g, rx + (dx > 0 ? 2 : -1), ry + (dy > 0 ? 2 : -1), rx + (dx > 0 ? 3 : 0), ry + (dy > 0 ? 3 : 0), bord)
    }
  }

  function cadreMenu(g, x, y, w, h, opts) {
    let o = opts || {}, a = o.alpha === undefined ? 1 : o.alpha
    let xi = Math.round(x) | 0, yi = Math.round(y) | 0, wi = Math.round(w) | 0, hi = Math.round(h) | 0
    remp(g, xi - 2, yi + 4, xi + wi + 4, yi + hi + 6, alpha(C.OMBRE, a))
    relief(g, xi, yi, wi, hi, alpha(C.BOIS, a), alpha(C.BOIS_CLAIR, a), alpha(C.BOIS_SOMBRE, a), alpha(C.NOIR, a))
    for (let v = yi + 9; v < yi + hi - 3; v += 10) {
      remp(g, xi + 2, v, xi + wi - 2, v + 1, alpha(C.BOIS_SOMBRE, a * 0.55))
    }
    equerres(g, xi, yi, wi, hi, a)
    if (o.papier !== false) {
      let margeHaut = o.bandeau ? 28 : 6
      let py = yi + margeHaut, ph = hi - margeHaut - 6
      relief(g, xi + 6, py, wi - 12, ph, alpha(o.fondPapier || C.PAPIER, a), alpha(C.PAPIER_CLAIR, a), alpha(C.PAPIER_SOMBRE, a), alpha(C.NOIR, a))
    }
    if (o.bandeau) {
      relief(g, xi + 6, yi + 6, wi - 12, 19, alpha(C.BOIS_SOMBRE, a), alpha(C.BOIS_CLAIR, a), alpha(C.NOIR, a), alpha(C.NOIR, a))
      if (o.titre) ecrire(g, o.titre, xi + 13, yi + 11, alpha(C.PAPIER, a), false)
    }
  }

  function cadreHud(g, x, y, w, h, opts) {
    let o = opts || {}, a = o.alpha === undefined ? 1 : o.alpha
    let xi = Math.round(x) | 0, yi = Math.round(y) | 0, wi = Math.round(w) | 0, hi = Math.round(h) | 0
    let accent = o.accent || C.LAITON
    let fond = o.fond || C.HUD_FOND
    remp(g, xi + 1, yi + 2, xi + wi + 2, yi + hi + 2, alpha(C.OMBRE, a * 0.8))
    remp(g, xi, yi, xi + wi, yi + hi, alpha(fond, a))
    contour(g, xi, yi, wi, hi, alpha(C.LAITON_SOMBRE, a))
    contour(g, xi + 2, yi + 2, wi - 4, hi - 4, alpha(accent, a * 0.38))
    if (o.lisere !== false) remp(g, xi + 1, yi + 1, xi + 3, yi + hi - 1, alpha(accent, a))
    let clou = alpha(C.LAITON_CLAIR, a)
    remp(g, xi - 1, yi - 1, xi + 2, yi + 2, clou)
    remp(g, xi + wi - 2, yi - 1, xi + wi + 1, yi + 2, clou)
    remp(g, xi - 1, yi + hi - 2, xi + 2, yi + hi + 1, clou)
    remp(g, xi + wi - 2, yi + hi - 2, xi + wi + 1, yi + hi + 1, clou)
  }

  // ============================================================================
  // LES 7 ANIMATIONS DE LA GRAMMAIRE (150 à 300 ms, temps réel, jamais bloquantes)
  // ============================================================================

  // 1. OUVERTURE ET FERMETURE D'UN MENU
  function panneauOuvrir(id) {
    panneaux[id] = { sens: 1, debut: temps(), apres: null }
  }
  function panneauFermer(id, apres) {
    let e = panneaux[id]
    if (estReduit() || !e) {
      delete panneaux[id]
      if (typeof apres == 'function') apres()
      return
    }
    panneaux[id] = { sens: -1, debut: temps(), apres: typeof apres == 'function' ? apres : null }
  }
  function panneauEtat(id) {
    let e = panneaux[id]
    if (!e) return { ouvert: true, ferme: false, alpha: 1, echelle: 1, dy: 0, p: 1 }
    let dur = Math.max(1, duree(e.sens > 0 ? T.OUVRIR : T.FERMER))
    let raw = borner((temps() - e.debut) / dur, 0, 1)
    if (e.sens > 0) {
      let k = easeOutCubic(raw)
      return {
        ouvert: true,
        ferme: false,
        alpha: k,
        echelle: estReduit() ? 1 : lerp(0.95, 1, k),
        dy: estReduit() ? 0 : Math.round(lerp(9, 0, k)),
        p: k
      }
    } else {
      let k = 1 - easeInCubic(raw)
      if (raw >= 1) {
        let cb = e.apres
        delete panneaux[id]
        if (cb) cb()
        return { ouvert: false, ferme: true, alpha: 0, echelle: 0.96, dy: 6, p: 0 }
      }
      return {
        ouvert: true,
        ferme: false,
        alpha: k,
        echelle: estReduit() ? 1 : lerp(0.96, 1, k),
        dy: estReduit() ? 0 : Math.round(lerp(6, 0, k)),
        p: k
      }
    }
  }
  function avecPanneau(g, id, cx, cy, wEcran, hEcran, fn) {
    let st = panneauEtat(id)
    if (st.ferme || st.alpha <= 0.01) return st
    if (wEcran > 0 && hEcran > 0) g.fill(0, 0, wEcran | 0, hEcran | 0, alpha(C.VOILE, st.alpha))
    let p = g.pose()
    p.pushPose()
    try {
      if (st.dy !== 0 || st.echelle !== 1) {
        poseTranslater(p, cx, cy + st.dy, 0)
        poseEchelle(p, st.echelle, st.echelle, 1)
        poseTranslater(p, -cx, -cy, 0)
      }
      fn(st)
    } finally {
      p.popPose()
    }
    return st
  }

  // 2. SURVOL ET CLIC D'UN BOUTON
  function boutonClic(id, typeSon) {
    let b = boutons[id] || { h: 0, c: 0, clicA: 0, etaitSurvol: false }
    b.clicA = temps()
    boutons[id] = b
    if (typeSon !== false) son(typeSon || 'clic')
  }
  function bouton(g, id, x, y, w, h, texte, opts) {
    let o = opts || {}
    let actif = o.actif !== false
    let survol = !!o.survol && actif
    let a = o.alpha === undefined ? 1 : o.alpha
    let style = o.style || 'papier'
    let d = dt('btn_' + id)
    let b = boutons[id] || { h: survol ? 1 : 0, clicA: 0, etaitSurvol: survol }
    if (survol && !b.etaitSurvol && o.sonSurvol) son('survol')
    b.etaitSurvol = survol
    b.h = lissage(b.h, survol ? 1 : 0, T.SURVOL * 0.32, d)
    boutons[id] = b

    let clicP = 0
    if (b.clicA > 0) {
      let dur = Math.max(1, duree(T.CLIC))
      let t = (temps() - b.clicA) / dur
      if (t >= 0 && t < 1) clicP = Math.sin(t * Math.PI)
      else b.clicA = 0
    }
    let enfonce = (!estReduit() && clicP > 0.35) ? 1 : 0

    // Palettes par style
    let fond0, fond1, clair0, clair1, sombre0, texteC, embout
    if (!actif && style == 'sombre') {
      // Éteint sur fond sombre : le beige éteint y faisait un pavé clair au texte illisible.
      fond0 = fond1 = 0xFF2A1F19 | 0
      clair0 = clair1 = 0xFF4A382C | 0
      sombre0 = C.NOIR; texteC = 0xFFA89880 | 0; embout = false
    } else if (!actif) {
      fond0 = fond1 = C.ETEINT
      clair0 = clair1 = C.ETEINT_CLAIR
      sombre0 = C.ETEINT_SOMBRE
      texteC = C.ETEINT_TEXTE
      embout = false
    } else if (style == 'laiton') {
      fond0 = 0xFFB87624 | 0; fond1 = 0xFFD99536 | 0
      clair0 = C.LAITON_CLAIR; clair1 = C.OR_VIF
      sombre0 = C.LAITON_SOMBRE; texteC = C.NOIR; embout = true
    } else if (style == 'vert') {
      fond0 = C.VERT; fond1 = 0xFF497A4D | 0
      clair0 = C.VERT_CLAIR; clair1 = 0xFFAEE09A | 0
      sombre0 = C.VERT_SOMBRE; texteC = C.CRAIE; embout = false
    } else if (style == 'acier') {
      fond0 = C.ACIER; fond1 = 0xFF537894 | 0
      clair0 = C.ACIER_CLAIR; clair1 = 0xFFA2C4DB | 0
      sombre0 = C.ACIER_SOMBRE; texteC = C.CRAIE; embout = false
    } else if (style == 'rouge') {
      fond0 = C.ROUGE; fond1 = 0xFFB93C2D | 0
      clair0 = C.ROUGE_CLAIR; clair1 = 0xFFFF8F80 | 0
      sombre0 = C.ROUGE_SOMBRE; texteC = C.CRAIE; embout = false
    } else if (style == 'sombre') {
      fond0 = C.BOIS_TRES_SOMBRE; fond1 = 0xFF3E291D | 0
      clair0 = C.LAITON_SOMBRE; clair1 = C.LAITON_CLAIR
      sombre0 = C.NOIR; texteC = C.CRAIE; embout = true
    } else {
      // papier (par défaut)
      fond0 = 0xFFE3CD9E | 0; fond1 = 0xFFF7E5B8 | 0
      clair0 = C.PAPIER_CLAIR; clair1 = C.OR_VIF
      sombre0 = 0xFFB18F5C | 0; texteC = C.ENCRE; embout = true
    }

    let fond = melanger(fond0, fond1, b.h)
    let clair = melanger(clair0, clair1, b.h)
    if (clicP > 0) fond = melanger(fond, C.OR_VIF, clicP * 0.25)

    let xi = Math.round(x) | 0, yi = Math.round(y + enfonce) | 0, wi = Math.round(w) | 0, hi = Math.round(h) | 0
    if (actif && b.h > 0.04) {
      contour(g, xi - 1, yi - 1, wi + 2, hi + 2, alpha(C.LAITON_CLAIR, a * b.h * 0.65))
    }
    relief(g, xi, yi, wi, hi, alpha(fond, a), alpha(clair, a), alpha(sombre0, a), alpha(actif || style == 'sombre' ? C.NOIR : C.PAPIER_BORD, a))
    if (embout && actif && wi >= 48) {
      let cEmb = alpha(melanger(C.LAITON, C.OR_VIF, b.h), a)
      g.fill(xi + 2, yi + 2, xi + 4, yi + hi - 2, cEmb)
      g.fill(xi + wi - 4, yi + 2, xi + wi - 2, yi + hi - 2, cEmb)
    }
    if (o.icone) {
      let iw = largeurTexte(texte)
      let total = iw + 10
      let gx = Math.round(xi + (wi - total) / 2)
      icone(g, o.icone, gx, yi + Math.floor((hi - 7) / 2), alpha(texteC, a))
      ecrire(g, texte, gx + 10, yi + Math.floor((hi - 8) / 2), alpha(texteC, a), style != 'papier' && style != 'laiton' && actif)
    } else {
      centrer(g, texte, xi + wi / 2, yi + Math.floor((hi - 8) / 2), alpha(texteC, a), style != 'papier' && style != 'laiton' && actif, wi >= 48 ? wi - 10 : wi - 2)
    }
    return { survol: b.h, clic: clicP }
  }

  // 3. BARRE QUI SE REMPLIT EN DOUCEUR (avec traînée et éclat)
  function barre(g, id, x, y, w, h, cible, opts) {
    let o = opts || {}
    let a = o.alpha === undefined ? 1 : o.alpha
    let part = borner(Number(cible) || 0, 0, 1)
    let d = dt('bar_' + id)
    let st = barres[id]
    if (!st) {
      st = { val: part, trainee: part, flashA: 0, sens: 0 }
      barres[id] = st
    }
    if (Math.abs(part - st.val) > 0.015) {
      if (part > st.val + 0.015) { st.flashA = temps(); st.sens = 1 }
      else if (part < st.val - 0.015) { st.flashA = temps(); st.sens = -1 }
    }
    st.val = lissage(st.val, part, o.demiVie || T.BARRE_DEMI_VIE, d)
    if (st.trainee > st.val) st.trainee = lissage(st.trainee, st.val, T.BARRE_TRAINEE * 0.45, d)
    else st.trainee = st.val

    let xi = Math.round(x) | 0, yi = Math.round(y) | 0, wi = Math.round(w) | 0, hi = Math.round(h) | 0
    let fond = o.fond || C.HUD_CREUX
    let bord = o.bord || C.NOIR
    let clair = o.clair || C.VERT_CLAIR
    let sombre = o.sombre || C.VERT

    g.fill(xi - 1, yi - 1, xi + wi + 1, yi + hi + 1, alpha(bord, a))
    g.fill(xi, yi, xi + wi, yi + hi, alpha(fond, a))

    let nTrainee = Math.round(wi * st.trainee)
    let nVal = Math.round(wi * st.val)
    if (nTrainee > nVal && !estReduit()) {
      g.fill(xi + nVal, yi, xi + nTrainee, yi + hi, alpha(C.OR_VIF, a * 0.7))
    }
    if (nVal > 0) {
      g.fill(xi, yi, xi + nVal, yi + hi, alpha(sombre, a))
      g.fill(xi, yi, xi + nVal, yi + Math.max(1, Math.ceil(hi / 2)), alpha(clair, a))
      // Reflet en tête de barre
      if (nVal >= 3) g.fill(xi + nVal - 2, yi, xi + nVal, yi + hi, alpha(C.OR_VIF, a * 0.45))
    }
    // Flash doux à la progression
    if (st.flashA > 0 && !estReduit()) {
      let t = (temps() - st.flashA) / 240
      if (t >= 0 && t < 1 && nVal > 0) {
        let e = (1 - t) * 0.55
        g.fill(xi, yi, xi + nVal, yi + hi, alpha(st.sens > 0 ? C.OR_VIF : C.ROUGE_CLAIR, a * e))
      } else if (t >= 1) st.flashA = 0
    }
    // Crans de paliers optionnels
    if (o.crans && o.crans > 1) {
      for (let k = 1; k < o.crans; k++) {
        let cx = xi + Math.round(wi * k / o.crans)
        g.fill(cx, yi, cx + 1, yi + hi, alpha(bord, a * 0.65))
      }
    }
    return st.val
  }

  // 4. NOMBRE QUI DÉFILE
  function nombre(id, cible, dureeMs) {
    let val = Number(cible) || 0
    let st = nombres[id]
    if (!st) {
      st = { depart: val, courant: val, cible: val, debut: temps(), sens: 0 }
      nombres[id] = st
      return { valeur: Math.round(val), texte: formatNombre(val), eclat: 0, sens: 0 }
    }
    if (val !== st.cible) {
      st.depart = st.courant
      st.cible = val
      st.debut = temps()
      st.sens = val > st.depart ? 1 : -1
    }
    let dur = Math.max(1, duree(dureeMs || T.NOMBRE))
    let raw = borner((temps() - st.debut) / dur, 0, 1)
    let k = easeOutCubic(raw)
    st.courant = lerp(st.depart, st.cible, k)
    let eclat = raw < 1 && !estReduit() ? Math.sin(raw * Math.PI) : 0
    return { valeur: Math.round(st.courant), texte: formatNombre(st.courant), eclat: eclat, sens: st.sens }
  }

  // 5. CARTE QUI SE RETOURNE (flip horizontal 280 ms + reflet laiton)
  function carteLancer(id, delaiMs) {
    cartes[id] = { debut: temps() + (estReduit() ? 0 : (delaiMs || 0)) }
  }
  function carteFlip(g, id, x, y, w, h, rectoFn, versoFn, opts) {
    let o = opts || {}, a = o.alpha === undefined ? 1 : o.alpha
    let st = cartes[id]
    let dur = Math.max(1, duree(o.duree || T.CARTE_FLIP))
    let raw = st ? borner((temps() - st.debut) / dur, 0, 1) : 1
    let p = easeInOutCubic(raw)
    if (estReduit()) {
      if (rectoFn) rectoFn(x, y, w, h, a * p)
      return p
    }
    let angle = p * Math.PI
    let sx = Math.max(0.04, Math.abs(Math.cos(angle)))
    let cx = x + w / 2, cy = y + h / 2
    let pose = g.pose()
    pose.pushPose()
    try {
      poseTranslater(pose, cx, cy, 0)
      poseEchelle(pose, sx, 1, 1)
      poseTranslater(pose, -cx, -cy, 0)
      if (p < 0.5) {
        if (versoFn) versoFn(x, y, w, h, a)
        else {
          // Dos par défaut : bois sombre, cadre laiton et losange central
          relief(g, x, y, w, h, alpha(C.BOIS_SOMBRE, a), alpha(C.LAITON, a), alpha(C.LAITON_SOMBRE, a), alpha(C.NOIR, a))
          contour(g, x + 5, y + 5, w - 10, h - 10, alpha(C.LAITON, a * 0.7))
          icone(g, 'couronne', cx - 7, cy - 7, alpha(C.LAITON_CLAIR, a), 2)
        }
      } else {
        if (rectoFn) rectoFn(x, y, w, h, a)
        // Reflet lumineux bref pendant la fin du retournement
        let lum = 1 - (p - 0.5) * 2
        if (lum > 0.05) {
          let rx = Math.round(x + (1 - lum) * (w - 14))
          g.fill(rx, y + 2, Math.min(x + w - 2, rx + 12), y + h - 2, alpha(C.OR_VIF, a * lum * 0.45))
        }
      }
    } finally {
      pose.popPose()
    }
    return p
  }

  // 6. APPARITION D'UNE RÉCOMPENSE (rebond court + halo doré + 4 éclats)
  function recompenseLancer(id) {
    recompenses[id] = { debut: temps() }
    son('recompense')
  }
  function recompensePop(g, id, cx, cy, rayon, contenuFn) {
    let st = recompenses[id]
    let dur = Math.max(1, duree(T.RECOMPENSE))
    let raw = st ? borner((temps() - st.debut) / dur, 0, 1) : 1
    let r = rayon || 18
    let echelle = estReduit() ? 1 : lerp(0.65, 1, easeOutBack(raw))
    let aHalo = raw < 1 && !estReduit() ? (1 - raw) : 0
    if (aHalo > 0.03) {
      let hr = Math.round(r * lerp(0.6, 1.35, easeOutCubic(raw)))
      g.fill(cx - hr, cy - hr, cx + hr, cy + hr, alpha(C.OR_VIF, aHalo * 0.22))
      contour(g, cx - hr, cy - hr, hr * 2, hr * 2, alpha(C.LAITON_CLAIR, aHalo * 0.65))
      // 4 petits éclats diagonaux qui s'éloignent
      let dist = Math.round(r * lerp(0.55, 1.45, easeOutCubic(raw)))
      let dirs = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
      for (let i = 0; i < 4; i++) {
        let px = cx + dirs[i][0] * dist, py = cy + dirs[i][1] * dist
        g.fill(px - 1, py - 1, px + 1, py + 1, alpha(C.OR_VIF, aHalo * 0.9))
      }
    }
    let pose = g.pose()
    pose.pushPose()
    try {
      if (echelle !== 1) {
        poseTranslater(pose, cx, cy, 0)
        poseEchelle(pose, echelle, echelle, 1)
        poseTranslater(pose, -cx, -cy, 0)
      }
      if (contenuFn) contenuFn(borner(raw * 1.4, 0, 1))
    } finally {
      pose.popPose()
    }
    return raw
  }

  // 7. TRANSITION ENTRE DEUX ONGLETS (curseur glissant + glissement contenu)
  function ongletEtat(id, indexActif) {
    let st = ongletsEtats[id]
    if (!st) {
      st = { index: indexActif, ancien: indexActif, debut: temps() - 1000, pos: indexActif, sens: 0 }
      ongletsEtats[id] = st
    }
    if (indexActif !== st.index) {
      st.ancien = st.index
      st.sens = indexActif > st.index ? 1 : -1
      st.index = indexActif
      st.debut = temps()
      son('page')
    }
    let dur = Math.max(1, duree(T.ONGLET))
    let raw = borner((temps() - st.debut) / dur, 0, 1)
    let k = easeOutCubic(raw)
    st.pos = lerp(st.ancien, st.index, k)
    return {
      pos: st.pos,
      p: k,
      dx: estReduit() ? 0 : Math.round(st.sens * lerp(10, 0, k)),
      alpha: lerp(0.25, 1, k)
    }
  }
  function onglets(g, id, x, y, w, h, liste, indexActif, mx, my, opts) {
    let o = opts || {}, a = o.alpha === undefined ? 1 : o.alpha
    let n = Math.max(1, liste.length)
    let lw = Math.floor(w / n)
    let st = ongletEtat(id, indexActif)
    let zones = []
    g.fill(x, y, x + w, y + h, alpha(C.BOIS_TRES_SOMBRE, a))
    for (let i = 0; i < n; i++) {
      let ux = x + i * lw
      let uw = i == n - 1 ? (x + w - ux) : lw
      let actif = i == indexActif
      let survol = mx >= ux && mx < ux + uw && my >= y && my < y + h
      let fond = actif ? C.BOIS : survol ? C.BOIS_SOMBRE : C.BOIS_TRES_SOMBRE
      g.fill(ux, y, ux + uw, y + h - 2, alpha(fond, a))
      if (i > 0) g.fill(ux, y + 2, ux + 1, y + h - 3, alpha(C.NOIR, a * 0.7))
      let lib = typeof liste[i] == 'string' ? liste[i] : liste[i].nom
      let col = actif ? C.LAITON_CLAIR : survol ? C.CRAIE : C.CRAIE_DOUCE
      centrer(g, lib, ux + uw / 2, y + Math.floor((h - 10) / 2), alpha(col, a), false, uw - 6)
      zones.push({ x: ux, y: y, w: uw, h: h, index: i })
    }
    // Curseur laiton inférieur qui glisse doucement
    let cx = Math.round(x + st.pos * lw)
    g.fill(x, y + h - 2, x + w, y + h, alpha(C.NOIR, a))
    g.fill(cx + 2, y + h - 2, cx + lw - 2, y + h, alpha(C.LAITON_CLAIR, a))
    return { etat: st, zones: zones }
  }

  // ============================================================================
  // PLAN D'AFFICHAGE HUD COORDONNÉ (zéro chevauchement, écran dégagé en combat)
  // ============================================================================
  // creux_hud place ses blocs lui-même (coin choisi par le joueur) et dit ce qui reste libre. Sans lui, les places d'avant.
  let hudJava = null, hudCherche = false
  function blocs() {
    if (!hudCherche) {
      hudCherche = true
      garde('creux_hud', () => { if (typeof Platform != 'undefined' && Platform.isLoaded('creux_hud')) hudJava = Java.loadClass('fr.creux.hud.Hud') })
    }
    return hudJava
  }
  const hud = {
    blocs: blocs,
    combatJusqua: 0,
    combatHauteur: 0,
    banniereActive: false,
    region: 0, // hauteur du panneau de la région, en unités d'interface ; 0 quand il est caché
    signalerCombat: function (actif, hauteur) {
      if (actif) {
        this.combatJusqua = temps() + 3200
        this.combatHauteur = hauteur || 48
      } else {
        this.combatJusqua = 0
        this.combatHauteur = 0
      }
    },
    enCombat: function () { return temps() < this.combatJusqua },
    // Hauteur occupée par les pastilles d'effets en haut à gauche (StylishEffects : 5 par rangée, mis en cache 250 ms).
    effetsVal: 0,
    effetsA: -1000,
    hauteurEffets: function () {
      if (typeof Client == 'undefined' || !Client || !Client.player) return 0
      if (blocs()) return 0 // les effets sont dans notre bloc
      let t = temps()
      if (t - this.effetsA < 250 && t >= this.effetsA) return this.effetsVal
      let nb = 0
      garde('effets', () => {
        let effets = Client.player.getActiveEffects()
        if (effets && typeof effets.forEach == 'function') effets.forEach(e => { if (e.showIcon()) nb++ }) // effets sans pastille ignorés
      })
      this.effetsVal = nb ? 3 + 25 * Math.ceil(nb / 5) : 0 // cinq pastilles par rangée (réglage de StylishEffects)
      this.effetsA = t
      return this.effetsVal
    },
    // Position réservée pour le panneau d'attaque (haut-gauche, juste sous les effets actifs).
    zoneAttaque: function (guiW, guiH) {
      let compact = guiW < 480 || guiH < 240
      let l = compact ? 144 : 178
      if (blocs()) return { x: Math.round(blocs().panneauX(l)), y: Math.round(blocs().panneauY()), l: l, compact: compact }
      return { x: M.BORD_ECRAN, y: Math.max(M.BORD_ECRAN, this.hauteurEffets() + 6), l: l, compact: compact }
    },
    // Position réservée pour le suivi de projet (garde sa place pendant le fondu de sortie).
    zoneProjet: function (guiW, guiH) {
      let ecranOuvert = typeof Client != 'undefined' && Client && !!Client.screen
      let y = blocs() ? Math.round(blocs().panneauY()) : Math.max(M.BORD_ECRAN, this.hauteurEffets() + 6)
      let maxL = Math.max(120, Math.min(220, Math.floor(guiW * 0.42))), libre = !this.enCombat() && !ecranOuvert
      // Le panneau de la région (creux_271) prend la place de la ligne ; les quêtes suivies passent dessous.
      // La place reste donnée même masquée : la ligne s'efface sur place au lieu de sauter en haut.
      return { visible: libre && !this.region, quetes: libre, x: blocs() ? Math.round(blocs().panneauX(maxL)) : M.BORD_ECRAN, y: y, maxL: maxL }
    },
    // Position réservée pour les bannières de victoire / palier / territoire (haut-centre, sous Jade, jamais sur le viseur).
    // Sur fenêtre étroite ou échelle 4 en plein combat, passe sous le viseur (au-dessus des barres) pour ne jamais toucher le panneau d'attaque.
    zoneBanniere: function (guiW, guiH) {
      let compact = guiH < 230 || guiW < 420
      let enCombatEtroit = this.enCombat() && guiW < 540
      let y = enCombatEtroit ? Math.min((blocs() ? Math.min(guiH - 52, Number(blocs().basCentre())) : guiH - 52) - 40, Math.floor(guiH / 2) + 18) : (compact ? 30 : 42)
      let maxL = enCombatEtroit ? Math.min(240, guiW - 40) : Math.min(280, Math.max(150, guiW - 160))
      // Se resserre entre nos blocs, sans descendre sous une largeur lisible. haut : place libre dessous, pour plusieurs lignes.
      if (blocs() && !enCombatEtroit) maxL = Math.min(maxL, Math.max(200, Math.floor(blocs().largeurCentre(y, 80))))
      return { x: Math.floor(guiW / 2), y: y, maxL: maxL, haut: enCombatEtroit ? 36 : Math.max(36, Math.floor(guiH / 2) - 24 - y), compact: enCombatEtroit ? guiH < 230 : compact }
    },
    // Position réservée pour les alertes/messages discrets de la ville (garde sa place pendant le fondu).
    zoneToastVille: function (guiW, guiH) {
      let ecranOuvert = typeof Client != 'undefined' && Client && !!Client.screen
      return { visible: !this.enCombat() && !ecranOuvert, x: M.BORD_ECRAN, y: guiH - 52, maxL: Math.min(210, Math.floor(guiW * 0.44)) }
    },
    // Position réservée pour les deux vignettes de groupe en combat (bord droit, sous la mini-carte et le badge lune rouge,
    // au-dessus des sous-titres ; ne touche ni attaque, ni effets, ni mini-carte, ni tchat).
    // Sa taille ne suit pas l'échelle d'interface : `e` est le facteur de pose, `l` et `h` sont les mesures avant ce facteur.
    zoneGroupe: function (guiW, guiH) {
      let ecranOuvert = typeof Client != 'undefined' && Client && !!Client.screen
      let l = 112, h = 24, ecart = 4
      let e = Math.min(echelleHud(guiH), guiW * 0.36 / l)
      // Jamais sous la mini-carte ; dans une fenêtre minuscule, au plus bas qui tienne.
      let y = Math.min(Math.max(guiH * 0.36, this.basMiniCarte(guiH) + 5), guiH - (2 * h + ecart + 2) * e)
      return { visible: !ecranOuvert, x: guiW - M.BORD_ECRAN, y: Math.round(y), e: e, l: l, h: h, ecart: ecart, largeur: Math.ceil(l * e) + M.BORD_ECRAN }
    },
    // Bas de la mini-carte et de ses deux lignes (lieu, région), en unités d'interface. JourneyMap la dessine en points
    // de fenêtre, sans suivre l'échelle : à l'échelle 2 elle descend bien plus bas qu'à l'échelle 4. 0 si elle est cachée.
    carteVal: 0,
    carteA: -1000,
    carteTexte: null, // { centre, demi, bas } de la carte et de ses lignes, en parts de l'écran ; null si elle est cachée
    basMiniCarte: function (guiH) {
      if (typeof Java == 'undefined' || typeof Platform == 'undefined' || typeof Client == 'undefined' || !Client) return 0
      let t = temps()
      if (t - this.carteA >= 500 || t < this.carteA) {
        this.carteA = t
        this.carteVal = 0
        this.carteTexte = null
        let boite = null
        garde('minicarte', () => {
          // Taille du texte de la carte, lue chez JourneyMap : ses deux lignes grandissent avec lui.
          let mcTexte = () => Number(Java.loadClass('journeymap.client.JourneymapClient').getInstance().getActiveMiniMapProperties().infoSlotFontScale.get())
          if (!Platform.isLoaded('journeymap')) return
          let gestion = Java.loadClass('journeymap.client.ui.UIManager').INSTANCE
          if (!gestion.isMiniMapEnabled()) return
          let dv = gestion.getMiniMap().getDisplayVars()
          if (!dv) return
          let bas = Number(dv.minimapHeight) + 10 + 24 * mcTexte(), sw = Math.max(1, Number(Client.window.getScreenWidth())), sh = Math.max(1, Number(Client.window.getScreenHeight()))
          this.carteVal = (Number(dv.textureY) + bas) / sh
          boite = [Number(dv.textureX) / sw, Number(dv.textureY) / sh, Number(dv.minimapWidth) / sw, bas / sh]
          // La ligne des coordonnées (33 signes au plus, 7,8 points chacun) dépasse souvent la carte.
          this.carteTexte = { centre: boite[0] + boite[2] / 2, demi: Math.max(boite[2] / 2, 129 * mcTexte() / sw), bas: boite[1] + boite[3] }
        })
        if (blocs()) { if (boite) blocs().carte(boite[0], boite[1], boite[2], boite[3]); else blocs().carte(0, 0, 0, 0) }
      }
      return this.carteVal < 0.8 ? Math.ceil(this.carteVal * guiH) : 0 // carte déplacée en bas par le joueur : on garde la place du haut
    }
  }

  // Remise à zéro propre lors d'une déconnexion (évite de traîner un état d'un serveur à l'autre).
  function reinitialiser() {
    hud.combatJusqua = 0
    hud.combatHauteur = 0
    hud.banniereActive = false
    hud.effetsVal = 0
    hud.effetsA = -1000
    viderCachesTexte()
    for (let k in panneaux) delete panneaux[k]
    for (let k in boutons) delete boutons[k]
    for (let k in barres) delete barres[k]
    for (let k in nombres) delete nombres[k]
    for (let k in cartes) delete cartes[k]
    for (let k in recompenses) delete recompenses[k]
    for (let k in ongletsEtats) delete ongletsEtats[k]
  }

  // Pages d'autres scripts ouvertes par le menu Port-Sec : entrees.carte, entrees.competences (fonctions sans argument).
  const entrees = {}

  return {
    entrees: entrees,
    C: C, T: T, M: M, SONS: SONS, ICONES: ICONES,
    garde: garde,
    temps: temps, fixerHorloge: fixerHorloge, dt: dt, duree: duree,
    estReduit: estReduit, definirReduit: definirReduit, basculerReduit: basculerReduit,
    reglage: reglage, definirReglage: definirReglage, TAILLES: TAILLES, taille: taille, definirTaille: definirTaille,
    pointsEcran: pointsEcran, echelleHud: echelleHud,
    borner: borner, lerp: lerp,
    easeOutCubic: easeOutCubic, easeInCubic: easeInCubic, easeInOutCubic: easeInOutCubic, easeOutBack: easeOutBack,
    lissage: lissage,
    alpha: alpha, melanger: melanger, son: son,
    formatNombre: formatNombre, largeurTexte: largeurTexte, tronquer: tronquer, decouperLignes: decouperLignes,
    ecrire: ecrire, centrer: centrer,
    poseTranslater: poseTranslater, poseEchelle: poseEchelle, remp: remp,
    contour: contour, relief: relief, icone: icone, fleche: fleche,
    equerres: equerres, cadreMenu: cadreMenu, cadreHud: cadreHud,
    panneauOuvrir: panneauOuvrir, panneauFermer: panneauFermer, panneauEtat: panneauEtat, avecPanneau: avecPanneau,
    bouton: bouton, boutonClic: boutonClic,
    barre: barre, nombre: nombre,
    carteLancer: carteLancer, carteFlip: carteFlip,
    recompenseLancer: recompenseLancer, recompensePop: recompensePop,
    ongletEtat: ongletEtat, onglets: onglets,
    hud: hud, reinitialiser: reinitialiser
  }
})()

// Chargement du réglage au démarrage et nettoyage à la déconnexion.
if (typeof ClientEvents != 'undefined' && ClientEvents && typeof ClientEvents.tick == 'function') {
  let creuxUiConnecte = false
  ClientEvents.tick(() => {
    let ok = typeof Client != 'undefined' && !!Client.player
    if (ok && !creuxUiConnecte) { creuxUiConnecte = true; CREUX_UI.estReduit() }
    else if (!ok && creuxUiConnecte) { creuxUiConnecte = false; CREUX_UI.reinitialiser() }
  })
}

if (typeof Platform != 'undefined' && Platform.isLoaded('creux_ecrans')) {
  CREUX_UI.garde('reglage_inventaire', () => {
    const appli = Java.loadClass('fr.creux.ecrans.Appli')
    appli.interrupteur('inventaire_port_sec', 'Inventaire de Port-Sec',
      () => CREUX_UI.reglage('inventaire_port_sec', 'true') == 'true',
      oui => CREUX_UI.definirReglage('inventaire_port_sec', oui))
  })
}
