// priority: -247
// Paliers de récolte (D-240), chez le joueur : prépare le tableau que dessine la page Compétences et annonce un palier passé. Rien n'est dessiné ici.
// Contrat : docs/technical/paliers.md. Le tableau est fait à la réception du message, jamais à l'image. Fermé : tableau vide, aucun écran.
let palBaremeVu = null, palTableau = []

function palMilliers(n) { return String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1 ') }
function palBut(f, i) { return Math.round(palBaremeVu.paliers[i] * f.facteur) }
function palMereaux(i) { let n = palBaremeVu.mereaux[i]; return n + (n > 1 ? ' méreaux' : ' méreau') }
// « 12 cuivres, 4 lapis, +25 d'expérience ». L'expérience ne se dit que si les niveaux sont ouverts.
function palGain(i, rythme, sansObjets) {
  let l = sansObjets ? [] : palBaremeVu.objets[i].map(o => { let nom = palBaremeVu.noms[o[0]]; return o[1] + ' ' + nom[o[1] > 1 ? 1 : 0] })
  if (rythme) l.push('+' + Math.round(palBaremeVu.xp[i] * rythme) + ' d’expérience')
  return l.length ? l.join(', ') : 'Plus de matières ici'
}
let palRythme = 0
function palEtape(but, gain, recu, avant) {
  let e = { but: but, gain: gain, recu: recu }
  if (avant) e.avant = true
  return e
}
function palConstruire(vue) {
  palRythme = vue.xp
  return palBaremeVu.familles.map((f, k) => {
    let v = vue.f[k], moi = [], trois = []
    palBaremeVu.paliers.forEach((x, i) => {
      moi.push(palEtape(palBut(f, i), palGain(i, vue.xp, !!(v.sans & 1 << i) || vue.sansObjetsNeufs && i >= v.a), i < v.r, i < v.d))
      if (palBaremeVu.mereaux[i]) trois.push(palEtape(palBut(f, i), palMereaux(i), i < v.g, !!(v.m & 1 << i)))
    })
    return {
      id: f.id, competence: f.competence, nom: f.nom, objet: f.objet, total: v.n, attend: v.a > v.r, etapes: moi,
      groupe: { total: v.p.reduce((n, q) => n + q[1], 0), parts: v.p.map(q => ({ nom: q[0], n: q[1] })), etapes: trois }
    }
  })
}
function palRecevoir(bareme, etat) {
  if (bareme) palBaremeVu = JSON.parse(bareme)
  palTableau = etat && palBaremeVu ? palConstruire(JSON.parse(etat)) : []
}
function palAnnoncer(k, i, groupe, plein) {
  if (!palBaremeVu || typeof CREUX_UI == 'undefined' || !CREUX_UI.annoncer) return
  let f = palBaremeVu.familles[k]
  CREUX_UI.annoncer(f.nom + (groupe ? ' à trois · ' : ' · ') + palMilliers(palBut(f, i)), groupe ? palMereaux(i) + ' pour la bourse' : plein ? 'Faites de la place dans votre sac' : palGain(i, palRythme), 'fete', 2800, f.objet)
}

NetworkEvents.dataReceived('creux_paliers', event => palRecevoir(String(event.data.getString('bareme')), String(event.data.getString('etat'))))
NetworkEvents.dataReceived('creux_palier_moment', event => { let d = event.data; palAnnoncer(d.getInt('f'), d.getInt('i'), d.getBoolean('g'), d.getBoolean('plein')) })
ClientEvents.loggedOut(() => { palBaremeVu = null; palTableau = [] }) // un autre monde ne garde rien d'ici
if (typeof CREUX_COMPETENCES != 'undefined') CREUX_COMPETENCES.recoltes(() => palTableau)
if (typeof FP_SOURCES != 'undefined') FP_SOURCES.paliers = 'Palier de récolte' // le nom de ce gain dans « Mon profil »
