// Aperçu de l'outil de construction posé au niveau du sol. Côté client seulement.
//
// Structurize lit la hauteur du sol dans un repère « groundlevel » du plan. Sans lui, il suppose un bloc sous la hutte, ce
// qui enterre beaucoup de bâtiments. On corrige son décalage par sa propre méthode, setGroundOffset, sans toucher aux plans :
// les flèches haut et bas restent libres, et bâtisseur, agrandissements et bâtiments déjà posés ne voient aucune différence.
// Hauteurs mesurées par scripts/hauteurs.py (hauteurs_donnees.js).

const $Apercus = Java.loadClass('com.ldtteam.structurize.storage.rendering.RenderingCache')
const $Plans = Java.loadClass('com.ldtteam.structurize.storage.StructurePacks')
const $Reperes = Java.loadClass('com.ldtteam.structurize.blueprints.v1.BlueprintTagUtils')
const $Jeu = Java.loadClass('net.minecraft.client.Minecraft')

// Sol par rapport à la hutte, ou null si l'outil a déjà raison.
function solDuPlan(plan) {
  let style = String(plan.getPackName()), table = HAUTEURS[style], pack = $Plans.getStructurePack(style)
  if (!table || !pack) return null
  // Des textes, jamais de Path en argument : KubeJS les refuse par une exception que try/catch ne retient pas.
  let racine = String(pack.getPath()), chemin = plan.getFilePath() + '/' + plan.getFileName()
  if (!chemin.startsWith(racine)) return null
  chemin = chemin.slice(racine.length).replace(/\\/g, '/').replace(/^\//, '')
  let sol = table[chemin.replace(/\d*(\.blueprint)?$/, '')]
  return sol === undefined ? null : sol
}

// Un clic sur une herbe haute vise le dessus de l'herbe : on redescend jusqu'au sol.
function sousLesHerbes(pos) {
  let monde = $Jeu.getInstance().level
  for (let i = 0; i < 2; i++) {
    let bas = monde.getBlockState(pos.below())
    if (bas.isAir() || !bas.canBeReplaced() || !bas.getFluidState().isEmpty()) break
    pos = pos.below()
  }
  return pos
}

let suivi = null // { apercu, plan, sol, decalage, pos } de l'aperçu en cours
function ajusterApercu() {
  let a = $Apercus.hasBlueprint('blueprint') ? $Apercus.getBlueprintPreviewData('blueprint') : null
  if (!a || !a.getPos() || !$Jeu.getInstance().level) { suivi = null; return }
  if (!suivi || suivi.apercu != a) {
    // Changer de style crée un aperçu neuf à l'ancienne position, ancien décalage compris : on le retire.
    let herite = suivi && suivi.pos.equals(a.getPos())
    let pos = herite ? a.getPos().below(suivi.decalage) : sousLesHerbes(a.getPos())
    if (!pos.equals(a.getPos())) a.setPos(pos)
    suivi = { apercu: a, plan: null, sol: null, decalage: 0, pos: a.getPos() }
  }
  let plan = a.getBlueprint()
  if (plan && plan != suivi.plan) {
    suivi.plan = plan
    suivi.sol = solDuPlan(plan)
    suivi.decalage = suivi.sol === null ? $Reperes.getGroundAnchorOffset(plan, 1) - 1 : -suivi.sol - 1
  }
  if (plan && suivi.sol !== null) {
    let avant = a.getPos()
    a.setGroundOffset(suivi.decalage) // sans effet si le décalage est déjà le bon
    if (!avant.equals(a.getPos())) a.syncChangesToServer() // les autres joueurs voient l'aperçu à la même place
  }
  suivi.pos = a.getPos()
}

// ClientEvents.tick et non NativeEvents : ici KubeJS note une erreur au journal au lieu de laisser tomber le jeu.
let ajusteurEnPanne = false
ClientEvents.tick(event => {
  if (ajusteurEnPanne) return
  ajusteurEnPanne = true // le reste si l'ajustement échoue : une seule erreur au journal, puis l'outil d'origine
  ajusterApercu()
  ajusteurEnPanne = false
})
