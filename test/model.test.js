import test from "node:test";
import assert from "node:assert/strict";
import {
  createDefaultState,
  equip,
  getCompanionCount,
  getEquippedWeaponCount,
  isGauntlet,
  isSwfFile
} from "../src/model.js";

test("main and off hand can hold different weapons at the same time", () => {
  const start = createDefaultState();
  const withMainHand = equip(start, "mainHand", "Combat Gauntlets");
  const loadout = equip(withMainHand, "offHand", "Moonblade");

  assert.equal(loadout.mainHand, "Combat Gauntlets");
  assert.equal(loadout.offHand, "Moonblade");
  assert.equal(getEquippedWeaponCount(loadout), 2);
});

test("each hand independently supports a gauntlet weapon", () => {
  let loadout = equip(createDefaultState(), "mainHand", "Astral Gauntlets");
  loadout = equip(loadout, "offHand", "Shadow Claw Gauntlets");

  assert.equal(isGauntlet(loadout.mainHand), true);
  assert.equal(isGauntlet(loadout.offHand), true);
});

test("companion count reflects battle pet visibility", () => {
  const loadout = createDefaultState();
  assert.equal(getCompanionCount(loadout), 2);
  assert.equal(getCompanionCount({ ...loadout, showBattlePet: false }), 1);
});

test("unsupported equipment is rejected", () => {
  assert.throws(() => equip(createDefaultState(), "mainHand", "Not a weapon"), RangeError);
});

test("SWF file detection is case-insensitive and rejects other formats", () => {
  assert.equal(isSwfFile({ name: "character.SWF" }), true);
  assert.equal(isSwfFile({ name: "portrait.png" }), false);
  assert.equal(isSwfFile(null), false);
});
