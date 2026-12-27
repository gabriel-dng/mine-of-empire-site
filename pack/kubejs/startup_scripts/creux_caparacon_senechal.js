const CAPARACON_OBJET = 'creux:caparacon_senechal'
const $CapRegistres = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $CapFer = Java.loadClass('net.minecraft.world.item.ArmorMaterials').IRON
const $CapCorps = Java.loadClass('net.minecraft.world.item.AnimalArmorItem$BodyType')
const $CapCle = Java.loadClass('net.minecraft.resources.ResourceLocation').parse(CAPARACON_OBJET)

// NeoForge enregistre les matières d'armure avant les objets.
StartupEvents.registry('armor_material', event => {
  let fer = $CapFer.value()
  event.create(CAPARACON_OBJET).defense(fer.defense()).enchantmentValue(fer.enchantmentValue())
    .equipSound(fer.equipSound()).repairIngredient(fer.repairIngredient())
    .toughness(fer.toughness()).knockbackResistance(fer.knockbackResistance())
})

StartupEvents.registry('item', event => {
  event.create(CAPARACON_OBJET, 'animal_armor')
    .bodyType($CapCorps.EQUESTRIAN).overlay(false)
    .material($CapRegistres.ARMOR_MATERIAL.getHolder($CapCle).orElseThrow())
    .displayName('Caparaçon du Sénéchal').texture('creux:item/caparacon_senechal')
})

StartupEvents.modifyCreativeTab('kubejs:tab', event => event.remove(CAPARACON_OBJET))
