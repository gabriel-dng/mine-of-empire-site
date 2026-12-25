// « L'atelier » par-dessus le jeu, pour nos scripts : écran de mort (71), attaque (193), sortie (233).
// Rend faux si creux_ecrans manque ou échoue : l'appelant garde alors son ancien dessin. Rien ici ne peut empêcher un autre script de charger.
let atPinceau = null, atPanne = {}, $AtPeintre = null, $AtAppli = null
try {
  if (Platform.isLoaded('creux_ecrans')) { $AtPeintre = Java.loadClass('fr.creux.ecrans.Peintre'); $AtAppli = Java.loadClass('fr.creux.ecrans.Appli') }
} catch (err) { $AtPeintre = null; console.error('[Atelier] ' + err) }

/** dessin(p, k, A, P) ; k : d'unités du jeu en unités de page. Une panne ne coûte que cet usage-là. */
function atelierSur(g, usage, dessin) {
  if (!$AtPeintre || !$AtAppli || atPanne[usage]) return false
  try {
    if (!atPinceau) atPinceau = new $AtPeintre()
    atPinceau.surimpression(g, p => dessin(p, p.l / g.guiWidth(), $AtAppli, $AtPeintre))
    return true
  } catch (err) { atPanne[usage] = true; console.error('[Atelier] ' + usage + ' : ' + err); return false }
}
