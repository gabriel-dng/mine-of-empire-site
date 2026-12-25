// Donne les niveaux (contrat-niveaux.md) aux barres de creux_hud, et dit le passage d'un niveau. Sans niveaux ouverts : la vie seule.
let $HudNiveaux = null, $HudTetes = null, $HudGroupe = null, $HudUUID = null, hudErreur = false, hudOuvert = false, hudTour = 0
if (Platform.isLoaded('creux_hud')) try {
  $HudNiveaux = Java.loadClass('fr.creux.hud.Niveaux')
  $HudTetes = Java.loadClass('fr.creux.hud.Tetes')
  $HudGroupe = Java.loadClass('fr.creux.hud.Groupe')
  $HudUUID = Java.loadClass('java.util.UUID')
} catch (e) { console.warn('[creux] barres de vie : ' + e) }

function hudDonner() {
  let ouvert = !!Client.player && typeof CREUX_NIVEAUX != 'undefined' && !!CREUX_NIVEAUX.actif()
  if (!ouvert) {
    if (hudOuvert) $HudNiveaux.vider()
    hudOuvert = false
    return
  }
  hudOuvert = true
  $HudTetes.ennemisVus().forEach(e => {
    let n = CREUX_NIVEAUX.ennemi(e)
    if (n) $HudNiveaux.monstre(e.id, n.niveau, n.rang > 0)
  })
  if (hudTour % 20) return
  let moi = CREUX_NIVEAUX.moi()
  if (moi) $HudNiveaux.joueur(Client.player.uuid, moi.niveau)
  let vus = {}
  $HudTetes.coequipiers().forEach(p => { vus[String(p.uuid)] = true })
  $HudGroupe.connus().forEach(u => { vus[String(u)] = true })
  Object.keys(vus).forEach(u => {
    let n = CREUX_NIVEAUX.joueur(u)
    if (!n) return
    let id = $HudUUID.fromString(u)
    $HudNiveaux.joueur(id, n.niveau)
    $HudNiveaux.allure(id, n.titre ? String(n.titre) : '', Number(n.couleur || 0))
  })
}

// Les réglages du joueur s'écrivent ici, dans config/creux_interface.json. La place de la mini-carte se relit deux fois par seconde.
let hudReglages = false
function hudPont() {
  if (!Client.player || typeof CREUX_UI == 'undefined') return
  CREUX_UI.hud.basMiniCarte(100)
  if (hudReglages) return
  hudReglages = true
  Java.loadClass('fr.creux.hud.Reglages').ecrivain((cle, valeur) => CREUX_UI.definirReglage(String(cle), String(valeur)))
  // Sous-titres des sons : éteints une seule fois. Qui les rallume dans la page Affichage les garde.
  if (CREUX_UI.reglage('sous_titres_eteints', 'non') == 'oui') return
  Client.options.showSubtitles().set(false)
  Client.options.save()
  CREUX_UI.definirReglage('sous_titres_eteints', 'oui')
}

// Le chien et le cheval (server_scripts/creux_239_compagnons.js), envoyés seulement quand quelque chose change.
NetworkEvents.dataReceived('creux_compagnons', event => {
  if (!$HudGroupe) return
  try {
    let l = JSON.parse(String(event.data.getString('json')))
    $HudGroupe.debutBetes()
    l.forEach((b, i) => $HudGroupe.bete(i, b.id, b.e, b.t, b.nom, b.vie, b.max, b.x, b.z, b.etat, b.ici, b.vu))
    $HudGroupe.finBetes()
  } catch (e) { if (!hudBetesErreur) { hudBetesErreur = true; console.error('[creux] chien et cheval à l’écran : ' + e) } }
})
let hudBetesErreur = false

ClientEvents.tick(() => {
  if ($HudNiveaux && !hudErreur && hudTour % 4 == 0) try { hudPont() } catch (e) { hudErreur = true; console.error('[creux] réglages de l’écran : ' + e) }
  if (!$HudNiveaux || hudErreur || ++hudTour % 4) return
  try { hudDonner() } catch (e) { hudErreur = true; console.error('[creux] niveaux des barres : ' + e) }
})

if (typeof CREUX_NIVEAUX != 'undefined') CREUX_NIVEAUX.montee(m => {
  if (typeof CREUX_UI == 'undefined' || !CREUX_UI.annoncer) return
  let c = m.vie / 2
  CREUX_UI.annoncer('Niveau ' + m.niveau, m.vie > 0 ? '+' + String(c).replace('.', ',') + (c >= 2 ? ' cœurs' : ' cœur') : '', 'palier', 4200, 'minecraft:experience_bottle')
})
