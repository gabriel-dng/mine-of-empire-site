// JEI ne montre rien des deux grottes d'Alex's Caves absentes du pays (D-102) : leurs objets, leurs tablettes et leurs cartes.
// Affichage seulement : aucun objet ni aucune recette n'est retiré du jeu. Liste : onglets créatifs du mod 1.1.3, moins ce qui sert aux quatre autres.
const GROTTES_ABSENTES = {
abyssal_chasm: `
  abyssal_altar abyssmarine abyssmarine_brick_slab abyssmarine_brick_stairs abyssmarine_brick_wall abyssmarine_bricks abyssmarine_pillar
  abyssmarine_slab abyssmarine_stairs abyssmarine_tiles abyssmarine_wall baleen_bone bioluminescent_torch bioluminesscence block_of_pearl bone_nodule
  bone_ribs bone_worms cooked_lanternfish cooked_mussel cooked_tripodfish copper_valve deep_sea_sushi_roll depth_charge depth_glass diving_boots
  diving_chestplate diving_helmet diving_leggings drain dusk_anemone enigmatic_engine floater gazing_pearl glow_ink_bomb gossamer_worm_bucket
  guardian_pottery_sherd hero_pottery_sherd hollow_bone immortal_embryo ink_bomb lanternfish lanternfish_bucket magic_conch marine_snow
  midnight_anemone muck mussel ortholance pearl ping_pong_sponge sea_glass_shards sea_pig sea_pig_bucket sea_staff smooth_bone smooth_bone_slab
  smooth_bone_stairs smooth_bone_wall submarine thin_bone tripodfish tripodfish_bucket tube_worm twilight_anemone
  spawn_egg_deep_one spawn_egg_deep_one_knight spawn_egg_deep_one_mage spawn_egg_gossamer_worm spawn_egg_hullbreaker spawn_egg_lanternfish
  spawn_egg_mine_guardian spawn_egg_sea_pig spawn_egg_tripodfish`,
candy_cavity: `
  biome_treat rock_candy_black block_of_chiseled_chocolate block_of_chocolate block_of_chocolate_frosting block_of_frosted_chocolate block_of_frosting
  block_of_polished_chocolate block_of_vanilla_frosting rock_candy_blue rock_candy_brown cake_layer candy_cane candy_cane_block candy_cane_hook
  candy_cane_pole caramel caramel_apple chiseled_candy_cane_block chocolate_ice_cream chocolate_ice_cream_scoop confection_oven conversion_crucible
  cookie_block rock_candy_cyan dough_block frosted_gingerbread_block frosted_gingerbread_brick_slab frosted_gingerbread_brick_stairs
  frosted_gingerbread_brick_wall frosted_gingerbread_bricks frosted_gingerbread_door frosted_gingerbread_slab frosted_gingerbread_stairs
  frosted_gingerbread_wall frostmint frostmint_spear gelatin_blue gelatin_green gelatin_pink gelatin_red gelatin_yellow giant_sweetberry gingerbarrel
  gingerbread_block gingerbread_boots gingerbread_brick_slab gingerbread_brick_stairs gingerbread_brick_wall gingerbread_bricks gingerbread_chestplate
  gingerbread_crumbs gingerbread_door gingerbread_helmet gingerbread_leggings gingerbread_slab gingerbread_stairs gingerbread_wall gobthumper
  rock_candy_gray rock_candy_green gumball_pile gummy_ring_blue gummy_ring_green gummy_ring_pink gummy_ring_red gummy_ring_yellow hot_chocolate_bottle
  large_peppermint licoroot licoroot_sprout licoroot_vine rock_candy_light_blue rock_candy_light_gray rock_candy_lime lollipop_bunch
  rock_candy_magenta music_disc_tasty disc_fragment_tasty rock_candy_orange peppermint_powder rock_candy_pink rock_candy_purple
  purple_soda_bottle purple_soda_bottle_rocket purple_soda_bucket radiant_essence rainbounce_boots rock_candy_red sack_of_sating sharpened_candy_cane
  shot_gum small_peppermint sprinkles stripped_candy_cane_block stripped_candy_cane_pole sugar_glass sugar_staff sundae sundrop sweet_puff sweet_tooth
  sweetberry_ice_cream sweetberry_ice_cream_scoop sweetish_fish_blue sweetish_fish_blue_bucket sweetish_fish_green sweetish_fish_green_bucket
  sweetish_fish_pink sweetish_fish_pink_bucket sweetish_fish_red sweetish_fish_red_bucket sweetish_fish_yellow sweetish_fish_yellow_bucket
  vanilla_ice_cream vanilla_ice_cream_scoop wafer_cookie_block wafer_cookie_slab wafer_cookie_stairs wafer_cookie_wall rock_candy_white
  rock_candy_yellow spawn_egg_candicorn spawn_egg_caniac spawn_egg_caramel_cube spawn_egg_gingerbread_man spawn_egg_gum_worm spawn_egg_gumbeeper
  spawn_egg_gummy_bear spawn_egg_licowitch spawn_egg_sweetish_fish`
}
RecipeViewerEvents.removeEntries('item', event => {
  if (!Platform.isLoaded('alexscaves')) return
  const $Selon = Java.loadClass('net.neoforged.neoforge.common.crafting.DataComponentIngredient')
  Object.keys(GROTTES_ABSENTES).forEach(g => {
    event.remove(GROTTES_ABSENTES[g].trim().split(/\s+/).map(n => 'alexscaves:' + n))
    // Même objet pour les six grottes : seule la donnée change.
    ;[['cave_tablet', 'CaveBiome'], ['cave_codex', 'CaveBiome'], ['cave_map', 'BiomeTargetResourceKey']].forEach(o =>
      event.remove($Selon.of(false, Item.of('alexscaves:' + o[0] + '[custom_data={' + o[1] + ':"alexscaves:' + g + '"}]'))))
  })
})

// Leur traduction à la table de spéléologie n'a pas d'identifiant : on la cache par JEI lui-même, une fois par démarrage de JEI.
let grottesTable = null, grottesTics = 0
function grottesCacher(jei) {
  let recettes = jei.getRecipeManager()
  recettes.createRecipeCategoryLookup().get().forEach(c => {
    let type = c.getRecipeType()
    if (String(type.getUid()) != 'alexscaves:spelunkery_table') return
    let absentes = recettes.createRecipeLookup(type).get()
      .filter(r => String(r.getBiomeResourceKey().location()).replace('alexscaves:', '') in GROTTES_ABSENTES).toList()
    if (!absentes.isEmpty()) recettes.hideRecipes(type, absentes)
  })
}
ClientEvents.tick(event => {
  if (++grottesTics % 40 || !Platform.isLoaded('alexscaves') || !Platform.isLoaded('jei')) return
  let jei = Java.loadClass('mezz.jei.common.Internal').getOptionalJeiRuntime().orElse(null)
  if (!jei || jei === grottesTable) return
  grottesTable = jei
  try { grottesCacher(jei) } catch (e) { console.error('Grottes absentes : la table reste entière dans JEI. ' + e) }
})
