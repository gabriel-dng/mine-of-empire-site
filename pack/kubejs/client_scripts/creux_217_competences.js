// La page des compétences : cinq pratiques, un niveau, une barre, le gain d'aujourd'hui et le suivant.
// Tous les chiffres viennent du serveur (creux_pratiques) ; ce script ne fait que les montrer.
const CP_PRATIQUES = [
  { nom: 'Épée', objet: 'minecraft:iron_sword', faire: n => 'Battez environ ' + n + ' monstre' + (n > 1 ? 's' : ''), gain: v => '+' + cpCent(v), quoi: ' de dégâts' },
  { nom: 'Arc', objet: 'minecraft:bow', faire: n => 'Battez environ ' + n + ' monstre' + (n > 1 ? 's' : ''), gain: v => '+' + cpCent(v), quoi: ' de dégâts' },
  { nom: 'Minage', objet: 'minecraft:iron_pickaxe', faire: n => 'Cassez ' + n + ' minerai' + (n > 1 ? 's' : ''), gain: v => '+' + cpCent(v), quoi: ' plus vite' },
  { nom: 'Chasse', objet: 'minecraft:beef', faire: n => 'Chassez ' + n + ' bête' + (n > 1 ? 's sauvages' : ' sauvage'), gain: v => '+' + cpCent(v), quoi: ' viande et cuir' },
  { nom: 'Endurance', objet: 'minecraft:leather_boots', faire: n => 'Courez ' + (n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + ' km' : n + ' m'), gain: v => '+' + cpCoeurs(v), quoi: '' }
]
const CP_MAX = 5

function cpCent(v) { return Math.round(v * 100) + ' %' }
function cpCoeurs(v) {
  let entiers = Math.floor(v / 2), demi = v % 2 >= 1
  return (entiers ? entiers : '') + (demi ? '½' : '') + (v > 2 ? ' cœurs' : ' cœur')
}

let $CpSuivi = null
try { $CpSuivi = Java.loadClass('creux.pratiques.Suivi') } catch (e) {}
let cpVersion = -1, cpEtats = [], cpErreurs = {}

function cpGarde(nom, fn) {
  try { return fn() } catch (err) { if (!cpErreurs[nom]) { cpErreurs[nom] = true; console.error('[compétences] ' + nom + ' : ' + err) } }
}
function cpLire() {
  let lu = String($CpSuivi.lire())
  return lu ? lu.split('|').map(t => {
    let v = t.split(';')
    return { niveau: Number(v[0]), part: Number(v[1]), reste: Number(v[2]), gain: Number(v[3]), suivant: Number(v[4]) }
  }) : []
}

function cpGainEcrit(p, A, titre, valeur, q, x, m, couleur) {
  p.ecrire(0, 8.3, titre, x, m - 10, A.ENCRE_DOUCE)
  p.ecrire(3, 12.7, valeur, x, m + 4, q ? couleur : A.ENCRE_DOUCE)
  if (q) p.ecrire(0, 8.3, q.quoi ? q.quoi.trim() : 'en plus', x, m + 15, A.ENCRE_DOUCE)
}

// La page, dans l'application de Port-Sec (creux_ecrans) : cinq rangées de papier, sans titre qui répète l'onglet.
const cpPage = (a, p) => {
  let A = $CpAppli, n = CP_PRATIQUES.length, pas = a.h / n, H = pas - 7
  if (!cpEtats.length) { p.centrer(2, 14, 'Pas encore disponibles ici', a.x + a.l / 2, a.y + a.h / 2, A.DOUX); return }
  for (let i = 0; i < n; i++) {
    let q = CP_PRATIQUES[i], e = cpEtats[i], x = a.x, y = a.y + i * pas, l = a.l, m = y + H / 2, fini = e.niveau >= CP_MAX
    p.pave(x, y, l, H, 5, A.PAPIER)
    p.pave(x + 8, m - 17, 34, 34, 4, A.BOIS)
    p.objet(A.objet(q.objet), x + 9, m - 16, 32)
    p.ecrire(3, 14, q.nom, x + 54, m - 1, A.ENCRE)
    p.ecrire(0, 9.3, fini ? 'Au maximum' : q.faire(e.reste), x + 54, m + 13, A.ENCRE_DOUCE)
    // Où j'en suis : un cran par gain à débloquer. Tout est vide tant que rien n'est gagné.
    let u = x + l * 0.35, w = l * 0.23, c = CP_MAX - 1, k = (w - (c - 1) * 4) / c
    p.ecrire(1, 9.3, 'Niveau ' + e.niveau, u, m - 4, A.ENCRE)
    for (let j = 0; j < c; j++) p.jauge(u + j * (k + 4), m + 4, k, 6, j < e.niveau - 1 ? 1 : j == e.niveau - 1 ? e.part : 0, A.VIDE, A.BRUN)
    cpGainEcrit(p, A, 'Maintenant', e.gain > 0 ? q.gain(e.gain) : 'Aucun bonus', e.gain > 0 ? q : null, x + l * 0.62, m, A.BRUN_FONCE)
    if (!fini) cpGainEcrit(p, A, 'Ensuite', q.gain(e.suivant), q, x + l * 0.82, m, A.ENCRE_DOUCE)
  }
}
const $CpAppli = Java.loadClass('fr.creux.ecrans.Appli')
if ($CpSuivi) $CpAppli.page('competences', cpPage)

ClientEvents.tick(() => {
  if (!$CpSuivi || !Client.player) return
  cpGarde('suivi', () => {
    let version = Number($CpSuivi.version())
    if (version == cpVersion) return
    let avant = cpVersion
    cpVersion = version
    cpEtats = cpLire()
    let montee = Number($CpSuivi.montee())
    if (avant < 0 || !cpEtats.length) return
    // Le seul message : un niveau gagné.
    if (montee >= 0 && typeof CREUX_UI != 'undefined' && CREUX_UI.annoncer) {
      let p = CP_PRATIQUES[montee], e = cpEtats[montee]
      CREUX_UI.annoncer(p.nom + ' · niveau ' + e.niveau, p.gain(e.gain) + p.quoi, 'palier', 4200)
    }
  })
})
