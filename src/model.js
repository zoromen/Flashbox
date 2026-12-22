export const equipmentOptions = {
  helm: ["No helm", "Moonlit Crown", "Vanguard Visor", "Starfall Hood"],
  armor: ["Astral Vanguard", "Duskwatch Armor", "Runebound Robes", "Wanderer's Coat"],
  cape: ["No cape", "Starlight Mantle", "Ashen Wings", "Violet Tails"],
  mainHand: ["Moonblade", "Ember Dagger", "Arcane Staff", "Combat Gauntlets", "Astral Gauntlets", "Shadow Claw Gauntlets"],
  offHand: ["Ember Dagger", "Moonblade", "Dawnfang", "Arcane Staff", "Combat Gauntlets", "Astral Gauntlets", "Shadow Claw Gauntlets"]
};

export const companionOptions = {
  pet: ["Moon Bunny", "Star Fox", "Cloud Wisp", "Tiny Dragon"],
  battlePet: ["Clockwork Whelp", "Astral Wolf", "Gloom Sprite", "Ember Drake"]
};

export const runeOptions = ["Moon Sigil", "Solar Circuit", "Wildwood Seal", "Void Glyph"];
export const colorOptions = [
  { name: "Amethyst", value: "#a889ef" },
  { name: "Glacier", value: "#7dd9e7" },
  { name: "Ember", value: "#f18c6c" },
  { name: "Verdant", value: "#80d9a1" }
];

export function createDefaultState() {
  return {
    name: "Moonlit Vanguard",
    helm: "Moonlit Crown",
    armor: "Astral Vanguard",
    cape: "Starlight Mantle",
    mainHand: "Moonblade",
    offHand: "Ember Dagger",
    pet: "Moon Bunny",
    battlePet: "Clockwork Whelp",
    showBattlePet: true,
    rune: "Moon Sigil",
    showRune: true,
    color: colorOptions[0].value,
    motion: "idle",
    animationPaused: false
  };
}

export function isGauntlet(weapon) {
  return weapon.toLowerCase().includes("gauntlet");
}

export function isSwfFile(file) {
  return typeof file?.name === "string" && file.name.toLowerCase().endsWith(".swf");
}

export function equip(state, slot, item) {
  const options = equipmentOptions[slot] ?? companionOptions[slot];
  if (!options?.includes(item)) throw new RangeError(`Unsupported item for ${slot}: ${item}`);
  return { ...state, [slot]: item };
}

export function getEquippedWeaponCount(state) {
  return Number(Boolean(state.mainHand)) + Number(Boolean(state.offHand));
}

export function getCompanionCount(state) {
  return Number(Boolean(state.pet)) + Number(state.showBattlePet && Boolean(state.battlePet));
}
