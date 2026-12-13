import { describe, expect, it } from "vitest";

import { ZONE_BOUNDS } from "./layout";
import {
  FISHING_BAIT_BY_ID,
  FISHING_BAITS,
  FISHING_RODS_20,
  FISH_MUTATIONS,
  MAX_ROD_UPGRADE_LEVEL,
  REAL_WORLD_FISH_SPECIES,
  computeEffectiveRodStats,
  computeFishSaleTotal,
  computeRodRepairCost,
  computeRodUpgradeCost,
  createInitialAnglerInventory,
  detectFishingWaterContext,
  getRodHeldPropKind,
  rollRealFishCatch,
  sanitizeAnglerInventory,
} from "./ocean-angler";

describe("ocean-angler 20-tier rods, real-world fish, mutations & economy", () => {
  it("defines all 20 tiers of fishing rods with strictly ascending tier, price, durability, weight & mutation chance", () => {
    expect(FISHING_RODS_20).toHaveLength(20);
    expect(FISHING_RODS_20[0].tier).toBe(1);
    expect(FISHING_RODS_20[0].priceCoins).toBe(0);
    expect(FISHING_RODS_20[19].tier).toBe(20);

    for (let i = 1; i < FISHING_RODS_20.length; i += 1) {
      const prev = FISHING_RODS_20[i - 1];
      const curr = FISHING_RODS_20[i];
      expect(curr.tier).toBe(prev.tier + 1);
      expect(curr.priceCoins).toBeGreaterThan(prev.priceCoins);
      expect(curr.maxDurability).toBeGreaterThan(prev.maxDurability);
      expect(curr.maxWeightKg).toBeGreaterThan(prev.maxWeightKg);
      expect(curr.mutationChance).toBeGreaterThan(prev.mutationChance);
    }
  });

  it("includes real-world fish across all 4 ocean habitats and glowing/rainbow mutations", () => {
    expect(REAL_WORLD_FISH_SPECIES.length).toBeGreaterThanOrEqual(28);
    const habitats = new Set(REAL_WORLD_FISH_SPECIES.map((f) => f.habitat));
    expect(habitats).toEqual(new Set(["coastal", "reef", "offshore", "abyss"]));

    const mutIds = FISH_MUTATIONS.map((m) => m.id);
    expect(mutIds).toContain("bioluminescent");
    expect(mutIds).toContain("rainbow");
    expect(mutIds).toContain("golden");
    expect(mutIds).toContain("cosmic");
    expect(FISHING_BAITS.length).toBe(5);
  });

  it("scales rod stats cleanly across +1..+5 upgrades and repairs Tier 1 rod for free", () => {
    const tier1 = FISHING_RODS_20[0];
    const tier10 = FISHING_RODS_20[9];

    expect(computeRodRepairCost(tier1, 0, tier1.maxDurability)).toBe(0);
    expect(computeRodRepairCost(tier10, 50, tier10.maxDurability)).toBeGreaterThan(0);

    const baseStats = computeEffectiveRodStats(tier10, 0);
    const maxStats = computeEffectiveRodStats(tier10, MAX_ROD_UPGRADE_LEVEL);
    expect(maxStats.maxDurability).toBeGreaterThan(baseStats.maxDurability);
    expect(maxStats.maxWeightKg).toBeGreaterThan(baseStats.maxWeightKg);
    expect(maxStats.mutationChance).toBeGreaterThan(baseStats.mutationChance);

    expect(computeRodUpgradeCost(tier10, 0)).toBeGreaterThan(0);
    expect(computeRodUpgradeCost(tier10, MAX_ROD_UPGRADE_LEVEL)).toBeNull();
  });

  it("equips rod in hand via [1] toggle and maps to 3D multiplayer heldPropKind", () => {
    const inv = createInitialAnglerInventory();
    expect(inv.rodEquippedInHand).toBe(false);
    expect(getRodHeldPropKind(inv)).toBeNull();

    const equipped = sanitizeAnglerInventory({
      ...inv,
      rodEquippedInHand: true,
    });
    expect(getRodHeldPropKind(equipped)).toBe("fishing_rod_wood");
  });

  it("detects castable sea water from shore, harbor piers, and boats out at sea", () => {
    // Center of city square -> cannot cast into sea
    const inland = detectFishingWaterContext({
      x: 0,
      z: 0,
      yaw: 0,
      islandBounds: ZONE_BOUNDS.city,
    });
    expect(inland.canCast).toBe(false);

    // Standing on South Beach shore -> coastal water
    const shore = detectFishingWaterContext({
      x: 10,
      z: ZONE_BOUNDS.city.maxZ - 2,
      yaw: 0,
      islandBounds: ZONE_BOUNDS.city,
    });
    expect(shore.canCast).toBe(true);
    expect(shore.habitat).toBe("coastal");

    // Out on a yacht in deep ocean -> abyss water
    const deepBoat = detectFishingWaterContext({
      x: 0,
      z: ZONE_BOUNDS.city.maxZ + 80,
      yaw: 0,
      islandBounds: ZONE_BOUNDS.city,
      isOnBoatOrSea: true,
    });
    expect(deepBoat.canCast).toBe(true);
    expect(deepBoat.habitat).toBe("abyss");
  });

  it("rolls higher-value mutated fish with Tier 20 rod + Rainbow Pearl bait and applies +15% harbor sale bonus", () => {
    const tier20 = FISHING_RODS_20[19];
    const rainbowBait = FISHING_BAIT_BY_ID.rainbow_pearl;

    const caughtBatch = [];
    for (let s = 1; s <= 30; s += 1) {
      const res = rollRealFishCatch({
        rod: tier20,
        upgradeLevel: 5,
        bait: rainbowBait,
        habitat: "abyss",
        accuracyScore: 0.96,
        seed: s * 7919,
      });
      caughtBatch.push(...res.items);
    }

    expect(caughtBatch.length).toBeGreaterThan(30); // Double catch triggers on Tier 20!
    expect(caughtBatch.some((f) => f.mutationId !== "normal")).toBe(true);

    const normalSale = computeFishSaleTotal(caughtBatch, {
      nearHarborBonus: false,
    });
    const harborSale = computeFishSaleTotal(caughtBatch, {
      nearHarborBonus: true,
    });
    expect(harborSale.totalCoins).toBeGreaterThan(normalSale.totalCoins);
    expect(harborSale.bonusCoins).toBeGreaterThan(0);
  });
});
