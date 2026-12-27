// Donne les niveaux (contrat-niveaux.md) aux barres de creux_hud, et dit le passage d'un niveau. Sans niveaux ouverts : la vie seule.
let $HudNiveaux = null, $HudTetes = null, $HudGroupe = null, $HudUUID = null, hudErreur = false, hudOuvert = false, hudTour = 0
if (Platform.isLoaded('creux_hud')) try {
  $HudNiveaux = Java.loadClass('fr.creux.hud.Niveaux')
  $HudTetes = Java.loadClass('fr.creux.hud.Tetes')
  $HudGroupe = Java.loadClass('fr.creux.hud.Groupe')
  $HudUUID = Java.loadClass('java.util.UUID')
} catch (e) { console.warn('[creux] barres de vie : ' + e) }

let $HudInventaire = null
if (Platform.isLoaded('creux_ecrans')) try {
  $HudInventaire = Java.loadClass('fr.creux.ecrans.Inventaire')
} catch (e) {}
function hudTitreFiche(titre) {
  if ($HudInventaire && 'titre' in $HudInventaire && Client.player)
    $HudInventaire.titre(Client.player.uuid, titre)
}

function hudDonner() {
  let ouvert = !!Client.player && typeof CREUX_NIVEAUX != 'undefined' && !!CREUX_NIVEAUX.actif()
  if (!ouvert) {
    if (hudOuvert) { $HudNiveaux.vider(); hudTitreFiche('') }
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
  if (moi && 'part' in $HudNiveaux) $HudNiveaux.part(Number(moi.part)) // creux_hud 0.5.0 : la jauge du personnage
  if (moi && 'points' in $HudNiveaux) $HudNiveaux.points(Number(moi.xp), Number(moi.besoin)) // 0.5.4 : ses chiffres
  let fiche = CREUX_NIVEAUX.joueur(Client.player.uuid)
  hudTitreFiche(fiche && fiche.titre ? String(fiche.titre) : '')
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
  // Distant Horizons prévient en anglais, à chaque lancement, qu'Alex's Caves est là : tu une seule fois, son journal le garde.
  // Son fichier est au joueur, une mise à jour ne le remplace pas ; la file du mod est déjà remplie ici, donc l'effet vient au lancement suivant.
  if (Platform.isLoaded('distanthorizons') && CREUX_UI.reglage('lointain_tu', 'non') != 'oui') try {
    Java.loadClass('com.seibel.distanthorizons.core.config.Config$Common$Logging$Warning').showModCompatibilityWarningsOnStartup.set(false)
    CREUX_UI.definirReglage('lointain_tu', 'oui')
  } catch (e) { console.warn('[creux] message de Distant Horizons : ' + e) }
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

if (typeof CREUX_NIVEAUX != 'undefined' && $HudNiveaux && 'gagne' in $HudNiveaux) CREUX_NIVEAUX.gain(g => $HudNiveaux.gagne(Number(g.gain)))
