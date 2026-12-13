import { describe, expect, it } from "vitest";

import {
  CITY_FLEET_CRAFTS,
  ISLAND_SHORELINE_COLLIDER,
  SEA_NAVIGATION_BOUNDS,
  computeCraftElevationY,
  findNearestLandingShore,
  resolveMultiDomainMovement,
} from "./city-fleet";
import {
  CITY_DISTRICTS,
  ZONE_BOUNDS,
  buildZoneLayout,
  circleIntersectsAABB,
  computeGatherPositionForUser,
  depenetrateCircleFromColliders,
  findNearestInteractable,
  resolveCollision,
} from "./layout";
import { resolveShuttleAndNpcBodyPush } from "./city-life";
import {
  BUILDING_ENTRANCE_PORTALS,
  BUILDING_FLOOR_HEIGHT_M,
  CITY_BUILDING_ELEVATORS,
  CITY_INDOOR_STORES,
  CITY_PERIMETER_FENCE_SEGMENTS,
  evaluateMultiFloorElevation,
  getElevatedBuildingCollidersForY,
  planSmartClickWaypoints,
} from "./city-buildings";
import { GRABBABLE_PROP_META } from "./city-grabbables";
import {
  CITY_FOOD_STALLS,
  CITY_NAMED_STREETS,
  CITY_STREET_SIGNPOSTS,
  DISTRICT_CATEGORY_BY_ID,
  ROAMING_STREET_VENDORS,
  STREET_FOOD_MENU,
  computeRoamingVendorTransformAtTime,
  detectCurrentNamedStreetOrArea,
} from "./city-street-food";
import {
  HYDROTHERMAL_OXYGEN_VENTS,
  OCEAN_DIVE_CRUISE_Y,
  OCEAN_SURFACE_SWIM_Y,
  UNDERWATER_BIOMES,
  UNDERWATER_MEGAFAUNA,
  UNDERWATER_RELICS,
  VIETNAM_ARCHIPELAGO_BY_ID,
  VIETNAM_SEA_ARCHIPELAGOS,
  computeOceanSwimmerTargetY,
  computeSafeDeepDiveEntry,
  evaluateOceanSurfaceAndShore,
  findNearestUnderwaterBiome,
  isPlayerInOceanWater,
  stepDivingOxygen,
} from "./ocean-diving";
import {
  CITY_STREET_BASKETBALL_HOOPS,
  GRAND_PRIX_TRACKS,
  advanceGrandPrixCheckpoint,
  canCatchFlyingProp,
  computePassengerWorldPosition,
  createGrandPrixLobby,
  detectBasketballHoopSwish,
  formatRaceTimeMs,
  getCraftPassengerCapacity,
} from "./city-multiplayer-plus";
import {
  JAM_INSTRUMENTS,
  evaluateBreakTimerStatus,
  sampleFlycamTourPose,
} from "./jam-flycam-director";
import {
  applyExpoOscarVote,
  applyGlassBridgeEvent,
  applyServerRackPatch,
  buildLessonBugHuntFromQuestions,
  computeExpoOscarStandings,
  createGlassBridgeState,
  createServerRescueState,
  createStarterDronePyCode,
  detectGlassBridgeStep,
  parseCodedDroneFlightPlan,
  resolveEmbeddableDemoUrl,
} from "./pedagogy-upgrades";
import { WaypointSyncController, interpolateRemotePlayer } from "./transport";
import type { ClassroomProjectItem, PlayerState } from "./types";
import { defaultAvatarForUser } from "./avatar";
import { runMiniPython } from "./vscode-sandbox";
import {
  CODING_SEA_CREATURES,
  SECRET_OFFSHORE_ISLANDS,
  WEATHER_OPTIONS,
  computePetEvolutionTier,
  hasNearbyFriendPet,
  rollFishingCatch,
} from "./world-life-upgrades";

describe("12 Creative 3D World & Pedagogy Upgrades", () => {
  it("Group 1 (#1): syncs vehicles, held props, and passenger co-ride seats across multiplayer", () => {
    expect(getCraftPassengerCapacity("luxury_yacht")).toBe(5);
    expect(getCraftPassengerCapacity("convertible")).toBe(1);
    expect(getCraftPassengerCapacity("f1_kart")).toBe(0);

    const seat0 = computePassengerWorldPosition(
      { x: 10, y: -1, z: 20, yaw: 0 },
      "luxury_yacht",
      0
    );
    const seat4 = computePassengerWorldPosition(
      { x: 10, y: -1, z: 20, yaw: 0 },
      "luxury_yacht",
      4
    );
    expect(seat4.y).toBeGreaterThan(seat0.y); // Tầng thượng Sundeck cao hơn boong dưới

    const sync = new WaypointSyncController(320);
    const basePkt = {
      userId: "u1",
      zone: "city" as const,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      targetX: null,
      targetZ: null,
      vx: 0,
      vz: 0,
      isRunning: false,
      isJumping: false,
      seatedAt: null,
      isDriving: false,
      vehicleId: null,
      heldPropKind: null,
      ts: 1000,
    };
    expect(sync.shouldEmit(basePkt)).toBe(true);
    expect(sync.shouldEmit({ ...basePkt, ts: 1050 })).toBe(false);
    // Lên Du thuyền phát gói tin tức thì dù chưa di chuyển
    expect(
      sync.shouldEmit({
        ...basePkt,
        isDriving: true,
        vehicleId: "luxury_yacht",
        ts: 1060,
      })
    ).toBe(true);

    const dummyRemote: PlayerState = {
      userId: "u1",
      fullName: "An",
      role: "student",
      zone: "city",
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      targetX: null,
      targetZ: null,
      vx: 0,
      vz: 0,
      isRunning: false,
      isJumping: false,
      isDashing: false,
      seatedAt: null,
      emote: null,
      emoteExpiresAt: 0,
      speechBubble: null,
      speechExpiresAt: 0,
      avatar: defaultAvatarForUser("u1", "student"),
      badgeTitle: null,
      lastUpdated: 1000,
    };
    const interp = interpolateRemotePlayer(
      dummyRemote,
      {
        ...basePkt,
        isDriving: true,
        vehicleId: "mini_copter",
        heldPropKind: "boba_cup",
        petEvolutionTier: 3,
        ts: 1100,
      },
      0.016
    );
    expect(interp.isDriving).toBe(true);
    expect(interp.vehicleId).toBe("mini_copter");
    expect(interp.heldPropKind).toBe("boba_cup");
    expect(interp.petEvolutionTier).toBe(3);
  });

  it("Group 1 (#2 & #3): detects multiplayer mid-air prop catch, street 3D hoop swish, and Grand Prix race progression", () => {
    expect(
      canCatchFlyingProp(
        { x: 5.2, y: 1.2, z: 5.0, vx: 4, vy: -1, vz: 3 },
        "thrower-1",
        "catcher-2",
        { x: 5.0, y: 0, z: 5.0 },
        false
      )
    ).toBe(true);
    // Không tự bắt bóng vừa rời tay chính mình
    expect(
      canCatchFlyingProp(
        { x: 5.0, y: 1.2, z: 5.0, vx: 4, vy: -1, vz: 3 },
        "self-1",
        "self-1",
        { x: 5.0, y: 0, z: 5.0 },
        false
      )
    ).toBe(false);

    const northHoop = CITY_STREET_BASKETBALL_HOOPS[0];
    const swish = detectBasketballHoopSwish(
      { x: northHoop.x, y: northHoop.y + 0.4, z: northHoop.z },
      { x: northHoop.x + 0.2, y: northHoop.y - 0.1, z: northHoop.z },
      -3.5
    );
    expect(swish?.hoopId).toBe("hoop-north");

    let race = createGrandPrixLobby("sea_island_regatta", "u1", "Minh", 1000);
    race = { ...race, status: "racing", raceStartsAt: 2000 };
    const track = GRAND_PRIX_TRACKS.sea_island_regatta;
    let lastFinished = false;
    track.checkpoints.forEach((cp, idx) => {
      const step = advanceGrandPrixCheckpoint(
        race,
        "u1",
        "Minh",
        { x: cp.x, z: cp.z },
        3000 + idx * 4000
      );
      expect(step.hitCheckpoint?.index).toBe(idx);
      race = step.updatedRace;
      lastFinished = step.justFinished;
    });
    expect(lastFinished).toBe(true);
    expect(race.status).toBe("finished");
    expect(formatRaceTimeMs(65_430)).toBe("1:05.4");
  });

  it("Group 2 (#4 & #5): parses Python 3D drone flight loops and resolves safe Expo embed URLs & Oscar votes", () => {
    const code = createStarterDronePyCode("Bảo", "CSA01");
    const pyExec = runMiniPython(code);
    expect(pyExec.error).toBeNull();
    expect(pyExec.stdout.some((l) => l.includes("drone.takeoff()"))).toBe(true);

    const plan = parseCodedDroneFlightPlan(code);
    expect(plan.hasDroneCommands).toBe(true);
    expect(plan.petDance).toBe(true);
    expect(plan.trailColor).toBe("#FACC15");
    expect(plan.waypoints.length).toBeGreaterThan(10);

    expect(
      resolveEmbeddableDemoUrl("https://scratch.mit.edu/projects/987654321/")
    ).toBe("https://scratch.mit.edu/projects/987654321/embed");
    expect(resolveEmbeddableDemoUrl("javascript:alert(1)")).toBeNull();
    expect(resolveEmbeddableDemoUrl("https://github.com/user/repo")).toBeNull();
    expect(resolveEmbeddableDemoUrl("https://my-game.vercel.app")).toBe(
      "https://my-game.vercel.app/"
    );

    const fakeProjects: ClassroomProjectItem[] = [
      {
        id: "p1",
        studentId: "s1",
        authorName: "An",
        name: "AI Robot",
        description: "desc",
        features: [],
        image_urls: [],
        repo_url: null,
        drive_url: null,
        demo_url: null,
        extra_notes: null,
        updatedAt: "",
        comments: [],
      },
      {
        id: "p2",
        studentId: "s2",
        authorName: "Bình",
        name: "Space Game",
        description: "desc",
        features: [],
        image_urls: [],
        repo_url: null,
        drive_url: null,
        demo_url: null,
        extra_notes: null,
        updatedAt: "",
        comments: [],
      },
    ];
    let votes = applyExpoOscarVote({}, "v1", "p2", "creative");
    votes = applyExpoOscarVote(votes, "v2", "p2", "ui_ux");
    votes = applyExpoOscarVote(votes, "v1", "p1", "algorithm");
    const standings = computeExpoOscarStandings(fakeProjects, votes);
    expect(standings.podiumTop3[0].project.id).toBe("p2");
    expect(standings.podiumTop3[0].totalVotes).toBe(2);
    expect(standings.categoryWinners.algorithm?.project.id).toBe("p1");
  });

  it("Group 2 (#6 & #7): runs Glass Bridge, Server Rescue, and 10-species Lesson Bug Hunt", () => {
    let bridge = createGlassBridgeState("cs", 5000);
    expect(bridge.rows).toHaveLength(6);
    const firstRow = bridge.rows[0];
    const wrongSide = firstRow.safeSide === "left" ? "right" : "left";
    const stepHit = detectGlassBridgeStep(
      {
        x: wrongSide === "left" ? -2.05 : 2.05,
        y: 0,
        z: firstRow.z,
      },
      bridge
    );
    expect(stepHit).toEqual({
      kind: "panel",
      rowIndex: 0,
      side: wrongSide,
      isSafe: false,
    });
    bridge = applyGlassBridgeEvent(bridge, {
      rowIndex: 0,
      side: wrongSide,
      userId: "u1",
      fullName: "An",
    });
    expect(bridge.rows[0].brokenSide).toBe(wrongSide);
    bridge = applyGlassBridgeEvent(bridge, {
      rowIndex: 0,
      side: "left",
      userId: "u1",
      fullName: "An",
      reachedGoal: true,
    });
    expect(bridge.finishers).toHaveLength(1);

    let rescue = createServerRescueState(2, 5000);
    const target = rescue.targetPatches;
    for (let i = 0; i < target; i += 1) {
      const burning = rescue.racks.find((r) => r.overheating) ?? rescue.racks[0];
      rescue = applyServerRackPatch(rescue, burning.id, "u1", "An", false);
    }
    expect(rescue.status).toBe("victory");

    const bugHunt = buildLessonBugHuntFromQuestions("Buổi 4: Vòng lặp", "app");
    expect(bugHunt.bugs).toHaveLength(10);
  });

  it("Group 3 (#8, #9, #10): validates dynamic weather, 3-tier pet evolution, fishing rarity, and offshore island coordinates", () => {
    expect(WEATHER_OPTIONS).toHaveLength(5);

    expect(
      computePetEvolutionTier({
        hasDriveLink: false,
        projectReadinessPercent: 20,
        commentsGivenCount: 0,
        isTeacher: false,
      })
    ).toBe(1);
    expect(
      computePetEvolutionTier({
        hasDriveLink: true,
        projectReadinessPercent: 30,
        commentsGivenCount: 0,
        isTeacher: false,
      })
    ).toBe(2);
    expect(
      computePetEvolutionTier({
        hasDriveLink: true,
        projectReadinessPercent: 95,
        commentsGivenCount: 2,
        isTeacher: false,
      })
    ).toBe(3);

    expect(
      hasNearbyFriendPet("u1", "coder_cat", { x: 0, z: 0 }, [
        { userId: "u2", x: 2.2, z: 1.5, avatar: { pet: "rubber_duck" } },
      ])
    ).toBe(true);

    const topCatch = rollFishingCatch(0.96, 12345);
    expect(["SSR", "UR"]).toContain(topCatch.rarity);
    expect(CODING_SEA_CREATURES).toHaveLength(12);

    for (const isl of SECRET_OFFSHORE_ISLANDS) {
      const outsideMainland =
        Math.abs(isl.x) > ISLAND_SHORELINE_COLLIDER.maxX + isl.radius ||
        Math.abs(isl.z) > ISLAND_SHORELINE_COLLIDER.maxZ + isl.radius;
      const insideSeaBounds =
        isl.x > SEA_NAVIGATION_BOUNDS.minX &&
        isl.x < SEA_NAVIGATION_BOUNDS.maxX &&
        isl.z > SEA_NAVIGATION_BOUNDS.minZ &&
        isl.z < SEA_NAVIGATION_BOUNDS.maxZ;
      expect(outsideMainland).toBe(true);
      expect(insideSeaBounds).toBe(true);
    }
  });

  it("Group 4 (#11 & #12): validates 4-instrument Jam Stage, Flycam tour spline, and Break Timer countdown", () => {
    expect(JAM_INSTRUMENTS).toHaveLength(4);

    const startPose = sampleFlycamTourPose(0);
    const midPose = sampleFlycamTourPose(0.5);
    const endPose = sampleFlycamTourPose(1);
    expect(startPose.caption.length).toBeGreaterThan(5);
    expect(endPose.camY).toBeGreaterThan(midPose.camY);

    const urgent = evaluateBreakTimerStatus(100_000 + 25_000, 100_000);
    expect(urgent.active).toBe(true);
    expect(urgent.isUrgentLast30s).toBe(true);
    expect(urgent.formattedMmSs).toBe("00:25");

    const expired = evaluateBreakTimerStatus(90_000, 100_000);
    expect(expired.isExpired).toBe(true);
  });

  it("Ocean Exploration & Scuba Diving: supports walking down Golden Beach into ocean, 6 biomes, 8 relics, 6 megafauna, oxygen vents & Nautilus 360° submarine", () => {
    const cityBounds = ZONE_BOUNDS.city;

    // 1. 13 phương tiện bao gồm Tàu Ngầm Kính Cầu Nautilus (2 ghế hành khách đi chung dưới biển sâu!)
    expect(CITY_FLEET_CRAFTS).toHaveLength(13);
    expect(getCraftPassengerCapacity("nautilus_sub")).toBe(2);
    const subY = computeCraftElevationY("nautilus_sub", true, true, 0);
    expect(subY).toBeLessThan(-5.5);

    // 2. Đi bộ từ Bãi Cát Vàng phía Nam (x = -2, z = maxZ - 0.8 -> maxZ + 6.5) đi thẳng ra biển tự nhiên,
    // trong khi đoạn lan can đá trắng (x = -40, z = maxZ - 0.9 -> maxZ) vẫn chặn an toàn!
    const walkOutBeach = resolveMultiDomainMovement({
      prevX: -2,
      prevZ: cityBounds.maxZ - 0.8,
      nextX: -2,
      nextZ: cityBounds.maxZ + 6.5,
      craftId: null,
      isDriving: false,
      islandBounds: cityBounds,
      landColliders: [],
    });
    expect(walkOutBeach.z).toBeCloseTo(cityBounds.maxZ + 6.5, 2);
    expect(isPlayerInOceanWater(walkOutBeach.x, walkOutBeach.z, cityBounds)).toBe(
      true
    );

    const blockedByRailing = resolveMultiDomainMovement({
      prevX: -40,
      prevZ: cityBounds.maxZ - 0.9,
      nextX: -40,
      nextZ: cityBounds.maxZ,
      craftId: null,
      isDriving: false,
      islandBounds: cityBounds,
      landColliders: [],
    });
    expect(blockedByRailing.z).toBeCloseTo(cityBounds.maxZ - 0.9, 2);

    // 3. Độ cao Y mượt từ đất liền -> mặt biển -> lặn sâu Scuba (-6.75m)
    expect(
      computeOceanSwimmerTargetY({
        x: 0,
        z: 10,
        islandBounds: cityBounds,
        isDiving: false,
      })
    ).toBe(0);
    expect(
      computeOceanSwimmerTargetY({
        x: -2,
        z: cityBounds.maxZ + 12,
        islandBounds: cityBounds,
        isDiving: false,
        elapsedSec: 0,
      })
    ).toBeCloseTo(OCEAN_SURFACE_SWIM_Y, 2);
    expect(
      computeOceanSwimmerTargetY({
        x: -2,
        z: cityBounds.maxZ + 24,
        islandBounds: cityBounds,
        isDiving: true,
        elapsedSec: 0,
      })
    ).toBeCloseTo(OCEAN_DIVE_CRUISE_Y, 2);

    // 4. Đồng bộ trạng thái isDiving qua Multiplayer MovePacket tức thì
    const sync = new WaypointSyncController(320);
    const basePkt = {
      userId: "u-diver",
      zone: "city" as const,
      x: -4,
      y: -1.52,
      z: 92,
      yaw: 0,
      targetX: null,
      targetZ: null,
      vx: 0,
      vz: 0,
      isRunning: false,
      isJumping: false,
      isDiving: false,
      seatedAt: null,
      ts: 1000,
    };
    expect(sync.shouldEmit(basePkt)).toBe(true);
    expect(
      sync.shouldEmit({ ...basePkt, isDiving: true, y: -6.75, ts: 1040 })
    ).toBe(true);

    // 5. Đồng hồ dưỡng khí Oxy: giảm êm khi lặn, nạp đầy 100% ở Mạch Khí Thủy Nhiệt & bất tử trong Tàu Ngầm
    const stepDown = stepDivingOxygen({
      currentOxygen: 80,
      isDiving: true,
      inSubmarine: false,
      x: -50,
      z: 110,
      dt: 10,
    });
    expect(stepDown.nextOxygen).toBeCloseTo(69, 1);
    expect(stepDown.depletedToZero).toBe(false);

    const vent = HYDROTHERMAL_OXYGEN_VENTS[0];
    const ventRefill = stepDivingOxygen({
      currentOxygen: 42,
      isDiving: true,
      inSubmarine: false,
      x: vent.x + 1.0,
      z: vent.z - 1.0,
      dt: 0.1,
    });
    expect(ventRefill.nextOxygen).toBe(100);
    expect(ventRefill.refilledByVent).toBe(true);

    const depleted = stepDivingOxygen({
      currentOxygen: 0.5,
      isDiving: true,
      inSubmarine: false,
      x: -50,
      z: 110,
      dt: 2.0,
    });
    expect(depleted.depletedToZero).toBe(true);

    // 6. Toàn bộ 6 Quần xã Đáy biển, 8 Cổ vật & 6 Sinh vật Khổng lồ nằm ngoài đảo chính & trong biên đại dương
    expect(UNDERWATER_BIOMES).toHaveLength(6);
    expect(UNDERWATER_RELICS).toHaveLength(8);
    expect(UNDERWATER_MEGAFAUNA).toHaveLength(6);
    expect(findNearestUnderwaterBiome(127, 109).id).toBe("atlantis_ruins");

    for (const b of UNDERWATER_BIOMES) {
      const outsideLand =
        Math.abs(b.x) > cityBounds.maxX || Math.abs(b.z) > cityBounds.maxZ;
      const inSea =
        b.x > SEA_NAVIGATION_BOUNDS.minX &&
        b.x < SEA_NAVIGATION_BOUNDS.maxX &&
        b.z > SEA_NAVIGATION_BOUNDS.minZ &&
        b.z < SEA_NAVIGATION_BOUNDS.maxZ;
      expect(outsideLand).toBe(true);
      expect(inSea).toBe(true);
    }
  });

  it("Shore Auto-Surfacing & Vietnam Sea Archipelagos: smoothly surfaces divers at beaches/railings and supports walking on Hoàng Sa, Trường Sa, DK1 & wooden bridges", () => {
    const cityBounds = ZONE_BOUNDS.city;

    // 1. Triền dốc lục địa (6.8m < distOut < 12.2m): nâng dần cao độ thợ lặn để không bao giờ đâm xuyên vách đá chân đảo
    const midSlope = evaluateOceanSurfaceAndShore({
      x: -2,
      z: cityBounds.maxZ + 9.5,
      islandBounds: cityBounds,
      isDiving: true,
      elapsedSec: 0,
    });
    expect(midSlope.inDeepScuba).toBe(true);
    expect(midSlope.shouldAutoSurface).toBe(false);
    expect(midSlope.targetY).toBeGreaterThan(OCEAN_DIVE_CRUISE_Y + 1.5);
    expect(midSlope.targetY).toBeLessThan(OCEAN_SURFACE_SWIM_Y - 1.0);

    // 2. Chạm Bãi Cát Vàng (distOut = 5.2m <= 6.8m) HOẶC chạm sát lan can đá (distOut = 0.89m): TỰ ĐỘNG NGOI LÊN 100%!
    const atGoldenBeach = evaluateOceanSurfaceAndShore({
      x: -2,
      z: cityBounds.maxZ + 5.2,
      islandBounds: cityBounds,
      isDiving: true,
    });
    expect(atGoldenBeach.shouldAutoSurface).toBe(true);
    expect(atGoldenBeach.inDeepScuba).toBe(false);

    const atCoastalRailing = evaluateOceanSurfaceAndShore({
      x: -40,
      z: cityBounds.maxZ + 0.89,
      islandBounds: cityBounds,
      isDiving: true,
    });
    expect(atCoastalRailing.shouldAutoSurface).toBe(true);
    expect(atCoastalRailing.inDeepScuba).toBe(false);

    // 3. Quần đảo Hoàng Sa, Trường Sa, Nhà Giàn DK1, Lý Sơn, Côn Đảo & Phú Quốc nằm chuẩn trong biên hải trình & đi bộ khô ráo trên đảo!
    expect(VIETNAM_SEA_ARCHIPELAGOS).toHaveLength(6);
    const hoangSa = VIETNAM_ARCHIPELAGO_BY_ID.hoang_sa;
    const truongSa = VIETNAM_ARCHIPELAGO_BY_ID.truong_sa;
    expect(hoangSa.satellites).toHaveLength(2);
    expect(truongSa.satellites).toHaveLength(2);

    for (const arch of VIETNAM_SEA_ARCHIPELAGOS) {
      expect(
        Math.abs(arch.x) > cityBounds.maxX + 20 ||
          Math.abs(arch.z) > cityBounds.maxZ + 20
      ).toBe(true);
      expect(arch.x - arch.shoalRadius).toBeGreaterThan(
        SEA_NAVIGATION_BOUNDS.minX
      );
      expect(arch.x + arch.shoalRadius).toBeLessThan(
        SEA_NAVIGATION_BOUNDS.maxX
      );
      expect(arch.z - arch.shoalRadius).toBeGreaterThan(
        SEA_NAVIGATION_BOUNDS.minZ
      );
      expect(arch.z + arch.shoalRadius).toBeLessThan(
        SEA_NAVIGATION_BOUNDS.maxZ
      );
    }

    // Bơi/lặn vào bãi cát Đảo Hoàng Sa -> tự động ngoi lên; bước vào quảng trường Cột cờ -> đi bộ khô ráo 2 chân!
    const hoangSaBeach = evaluateOceanSurfaceAndShore({
      x: hoangSa.x - (hoangSa.beachRadius - 0.8),
      z: hoangSa.z,
      islandBounds: cityBounds,
      isDiving: true,
    });
    expect(hoangSaBeach.shouldAutoSurface).toBe(true);
    expect(hoangSaBeach.inShallowBeach).toBe(true);

    const truongSaPlaza = evaluateOceanSurfaceAndShore({
      x: truongSa.x,
      z: truongSa.z,
      islandBounds: cityBounds,
      isDiving: false,
    });
    expect(truongSaPlaza.onDryGround).toBe(true);
    expect(truongSaPlaza.inSurfaceSwim).toBe(false);
    expect(truongSaPlaza.targetY).toBeCloseTo(truongSa.deckY, 2);
    expect(isPlayerInOceanWater(truongSa.x, truongSa.z, cityBounds)).toBe(
      false
    );

    // Đi bộ qua Cầu gỗ nối Đảo Hoàng Sa -> Đảo Phú Lâm khô ráo hoàn toàn
    const phuLam = hoangSa.satellites[0];
    const midBridge = evaluateOceanSurfaceAndShore({
      x: (hoangSa.x + phuLam.x) / 2,
      z: (hoangSa.z + phuLam.z) / 2,
      islandBounds: cityBounds,
      isDiving: false,
    });
    expect(midBridge.onDryGround).toBe(true);
    expect(midBridge.inSurfaceSwim).toBe(false);

    // Đứng trên Đảo Trường Sa bấm [X] lặn -> nhảy ra rạn san hô sâu trước cầu cảng Trường Sa (0 bị auto-surface ngược!)
    const diveFromTruongSa = computeSafeDeepDiveEntry(
      truongSa.x,
      truongSa.z,
      cityBounds
    );
    expect(diveFromTruongSa.needTeleport).toBe(true);
    const evalAfterEntry = evaluateOceanSurfaceAndShore({
      x: diveFromTruongSa.targetX,
      z: diveFromTruongSa.targetZ,
      islandBounds: cityBounds,
      isDiving: true,
    });
    expect(evalAfterEntry.shouldAutoSurface).toBe(false);
    expect(evalAfterEntry.inDeepScuba).toBe(true);

    // Lái tàu gần Quần đảo Hoàng Sa bấm [V] Lên bờ -> cập thẳng vào Cầu cảng Hoàng Sa!
    const landing = findNearestLandingShore(
      hoangSa.pierSeaX - 3,
      hoangSa.pierSeaZ
    );
    expect(landing.isArchipelago).toBe(true);
    expect(landing.landX).toBe(hoangSa.pierLandX);
  });

  it("Expanded 232x184m City, 4 Diverse Food/Hawker Streets, Roaming Vendors & Clear Vietnamese Street Naming", () => {
    const city = buildZoneLayout("city", 16, []);

    // 1. Bản đồ mở rộng 232m × 184m với 18 Khu vực đặt tên Tiếng Việt rõ ràng, chia nhóm danh mục trực quan
    expect(city.bounds.maxX - city.bounds.minX).toBe(232);
    expect(city.bounds.maxZ - city.bounds.minZ).toBe(184);
    expect(CITY_DISTRICTS).toHaveLength(18);

    const foodAndMallDistricts = CITY_DISTRICTS.filter(
      (d) => DISTRICT_CATEGORY_BY_ID[d.id] === "food"
    );
    expect(foodAndMallDistricts).toHaveLength(5);
    expect(foodAndMallDistricts.map((d) => d.id)).toEqual([
      "shopping_mall",
      "food_street",
      "street_vendor_lane",
      "sakura_book_alley",
      "coastal_food_promenade",
    ]);

    // 2. 8 Con phố & Đại lộ có tên + 8 Cột biển chỉ đường 3D nhiều hướng
    expect(CITY_NAMED_STREETS).toHaveLength(8);
    expect(CITY_STREET_SIGNPOSTS).toHaveLength(8);

    // 3. 13 Quầy bán đồ ăn trải dọc 4 con phố chủ đề khác nhau + gợi ý [E] street_food_stall
    expect(CITY_FOOD_STALLS).toHaveLength(13);
    for (const stall of CITY_FOOD_STALLS) {
      expect(stall.x).toBeGreaterThan(city.bounds.minX + 4);
      expect(stall.x).toBeLessThan(city.bounds.maxX - 4);
      expect(stall.z).toBeGreaterThan(city.bounds.minZ + 4);
      expect(stall.z).toBeLessThan(city.bounds.maxZ - 4);
    }

    const phoStall = CITY_FOOD_STALLS[0];
    const stallHint = findNearestInteractable(
      { x: phoStall.x, z: phoStall.z - 1.2 },
      city
    );
    expect(stallHint?.kind).toBe("street_food_stall");
    expect(stallHint?.id).toBe(phoStall.id);

    // 4. 3 Gánh hàng rong di động (Xe đạp Bánh mì, Xe Kem Dừa Chuông Keng, Xe Cá Viên Chiên) di chuyển mượt trong phố
    expect(ROAMING_STREET_VENDORS).toHaveLength(3);
    for (const vendor of ROAMING_STREET_VENDORS) {
      const t0 = computeRoamingVendorTransformAtTime(vendor, 0);
      const tMid = computeRoamingVendorTransformAtTime(vendor, 14.5);
      expect(Math.hypot(tMid.x - t0.x, tMid.z - t0.z)).toBeGreaterThan(5);
      expect(Math.abs(tMid.x)).toBeLessThan(city.bounds.maxX);
      expect(Math.abs(tMid.z)).toBeLessThan(city.bounds.maxZ);
    }

    // 5. Thực đơn 12 món ăn đường phố (có >= 3 món miễn phí 0 Xu) ánh xạ 100% sang 20 đạo cụ 3D cầm tay
    expect(Object.keys(GRABBABLE_PROP_META)).toHaveLength(20);
    expect(STREET_FOOD_MENU).toHaveLength(12);
    const freeDishes = STREET_FOOD_MENU.filter((m) => m.priceCoins === 0);
    expect(freeDishes.length).toBeGreaterThanOrEqual(3);
    for (const dish of STREET_FOOD_MENU) {
      expect(GRABBABLE_PROP_META[dish.propKind]).toBeDefined();
    }

    // 6. Hệ thống nhận diện tên con phố / khu vực hiện tại theo thời gian thực trên HUD góc trái
    expect(detectCurrentNamedStreetOrArea(50, 73.5, city.bounds).label).toContain(
      "Phố Ẩm Thực Việt Nam"
    );
    expect(detectCurrentNamedStreetOrArea(-95, 10, city.bounds).label).toContain(
      "Phố Hàng Rong"
    );
    expect(detectCurrentNamedStreetOrArea(95, -15, city.bounds).label).toContain(
      "Phố Đèn Lồng"
    );
    expect(detectCurrentNamedStreetOrArea(10, -74, city.bounds).label).toContain(
      "Phố Xe Đồ Ăn"
    );
    expect(detectCurrentNamedStreetOrArea(-34, -18, city.bounds).label).toContain(
      "Trường Học"
    );
    const hoangSa = VIETNAM_ARCHIPELAGO_BY_ID.hoang_sa;
    expect(
      detectCurrentNamedStreetOrArea(hoangSa.x, hoangSa.z, city.bounds).label
    ).toContain("Hoàng Sa");
  });

  it("Multi-Story SkyTower (3F), 2-Floor Shopping Mall, Walkable Escalators/Stairs, Perimeter Fences & Teacher Gather to Academy", () => {
    const city = buildZoneLayout("city", 16, []);

    // 1. Hệ thống bờ rào tường đá + sắt mỹ thuật khuôn viên chừa rộng cổng chính Học viện (-24, -6.9)
    expect(CITY_PERIMETER_FENCE_SEGMENTS.length).toBeGreaterThanOrEqual(10);
    const walkThroughAcademyGate = resolveCollision(
      -24.0,
      -5.2,
      -24.0,
      -7.8,
      city.colliders,
      undefined,
      city.bounds
    );
    expect(walkThroughAcademyGate.z).toBeCloseTo(-7.8, 2);

    const blockedByAcademyFence = resolveCollision(
      -35.0,
      -5.8,
      -35.0,
      -10.5,
      city.colliders,
      undefined,
      city.bounds
    );
    expect(blockedByAcademyFence.z).toBeGreaterThan(-6.8);

    // Chống đi xuyên tường 100% kể cả khi Dash nhanh / bước nhảy lớn (Swept Sub-stepping <= 0.18m) qua tường Học viện, TTTM, Triển lãm & Cửa tiệm đồ ăn!
    const fastDashAgainstAcademyWall = resolveMultiDomainMovement({
      prevX: -35.0,
      prevZ: -7.8,
      nextX: -35.0,
      nextZ: -11.5,
      craftId: null,
      isDriving: false,
      islandBounds: city.bounds,
      landColliders: city.colliders,
    });
    expect(fastDashAgainstAcademyWall.z).toBeCloseTo(-7.8, 2);

    const fastDashAgainstExpoSideWall = resolveMultiDomainMovement({
      prevX: 34.0,
      prevZ: -20.0,
      nextX: 37.5,
      nextZ: -20.0,
      craftId: null,
      isDriving: false,
      islandBounds: city.bounds,
      landColliders: city.colliders,
    });
    expect(fastDashAgainstExpoSideWall.x).toBeLessThan(35.0);

    const phoShop = CITY_FOOD_STALLS[0];
    const blockedByFoodStorefront = resolveMultiDomainMovement({
      prevX: phoShop.x,
      prevZ: phoShop.z - 2.2,
      nextX: phoShop.x,
      nextZ: phoShop.z + 0.5,
      craftId: null,
      isDriving: false,
      islandBounds: city.bounds,
      landColliders: city.colliders,
    });
    expect(blockedByFoodStorefront.z).toBeLessThan(phoShop.z - 1.0);

    // 2. Đi thẳng qua cửa kính tự động vào Tầng 1 Trung Tâm Thương Mại (x=65, z=-40 -> -45), Tòa Cao Tầng (-71) & LumaMart 24/7 (-25.7)
    const enterMall = resolveCollision(
      65.0,
      -40.5,
      65.0,
      -45.0,
      city.colliders,
      undefined,
      city.bounds
    );
    expect(enterMall.z).toBeCloseTo(-45.0, 2);

    const enterSkyTower = resolveCollision(
      -71.0,
      -40.5,
      -71.0,
      -45.0,
      city.colliders,
      undefined,
      city.bounds
    );
    expect(enterSkyTower.z).toBeCloseTo(-45.0, 2);

    const enterLumaMart = resolveCollision(
      -25.7,
      64.2,
      -25.7,
      68.5,
      city.colliders,
      undefined,
      city.bounds
    );
    expect(enterLumaMart.z).toBeCloseTo(68.5, 2);

    // 3. Đi bộ lên Thang cuốn Đôi TTTM (z: -51.5 -> -60.5) nâng mượt độ cao 0 -> 4.4m & chặn lan can giếng trời Tầng 2!
    const escMid = evaluateMultiFloorElevation(76.2, -56.0, 2.0);
    expect(escMid.buildingId).toBe("grand_mall");
    expect(escMid.onRamp).toBe(true);
    expect(escMid.floorY).toBeCloseTo(2.2, 1);
    expect(escMid.escalatorBoostVz).toBeLessThan(0);

    const mall2FCinema = evaluateMultiFloorElevation(51.5, -52.0, 4.4);
    expect(mall2FCinema.floorIndex).toBe(2);
    expect(mall2FCinema.floorY).toBeCloseTo(BUILDING_FLOOR_HEIGHT_M, 2);
    expect(
      detectCurrentNamedStreetOrArea(51.5, -52.0, city.bounds, 4.4).label
    ).toContain("Tầng 2");

    const mall2FColliders = getElevatedBuildingCollidersForY(56.0, -52.0, 4.4);
    expect(mall2FColliders).not.toBeNull();
    const blockedAtAtriumRail = resolveCollision(
      57.5,
      -52.0,
      61.0,
      -52.0,
      mall2FColliders!,
      undefined,
      city.bounds
    );
    expect(blockedAtAtriumRail.x).toBeLessThan(58.5);

    // 4. Đi bộ Cầu thang bộ 2 đợt hoặc Thang máy Kính trong Tòa Tháp Cao Tầng SkyTower lên Tầng 2 (+4.4m) & Sân Thượng 3F (+8.8m)
    expect(CITY_BUILDING_ELEVATORS).toHaveLength(2);
    expect(CITY_INDOOR_STORES).toHaveLength(8);

    const stair1Mid = evaluateMultiFloorElevation(-82.0, -54.5, 2.0);
    expect(stair1Mid.onRamp).toBe(true);
    expect(stair1Mid.floorY).toBeCloseTo(2.2, 1);

    const stair2Top = evaluateMultiFloorElevation(-59.6, -59.5, 8.2);
    expect(stair2Top.floorY).toBeCloseTo(8.8, 1);

    const skydeck3F = evaluateMultiFloorElevation(-71.0, -50.0, 8.8);
    expect(skydeck3F.floorIndex).toBe(3);
    expect(skydeck3F.floorY).toBeCloseTo(8.8, 2);
    expect(
      detectCurrentNamedStreetOrArea(-71.0, -50.0, city.bounds, 8.8).label
    ).toContain("Sân Thượng 3F");

    // Hint [E] theo đúng tầng: ở Tầng 2 TTTM hiện Rạp Phim CGV, ở Sân Thượng 3F SkyTower hiện Quầy Sky Lounge & Thang máy!
    const cinemaHint2F = findNearestInteractable(
      { x: 51.5, y: 4.4, z: -50.8 },
      city
    );
    expect(cinemaHint2F?.kind).toBe("mall_store");
    expect(cinemaHint2F?.id).toBe("mall-cinema");

    const elevHint3F = findNearestInteractable(
      { x: -71.0, y: 8.8, z: -61.8 },
      city
    );
    expect(elevHint3F?.kind).toBe("building_elevator");
    expect(elevHint3F?.id).toBe("elevator-skytower");

    // 5. Nút Giáo Viên "🏫 Tập trung Học viện": toàn bộ 16 học viên + GV đứng gọn trong lòng Tòa Học Viện (-51..-11, -35..-9), 0 va chạm bàn/tường/rào!
    const studentIds = Array.from({ length: 16 }, (_, i) => `stu-${i + 1}`);
    const teacherPos = computeGatherPositionForUser(
      "teacher-1",
      "teacher",
      studentIds,
      "city"
    );
    expect(teacherPos.x).toBeCloseTo(-24.0, 1);
    expect(teacherPos.z).toBeLessThan(-31.0);

    for (const sid of studentIds) {
      const gp = computeGatherPositionForUser(sid, "student", studentIds, "city");
      // Nằm hoàn toàn bên trong lòng Tòa Học Viện CodeLuma (trước bục giảng, sau cửa chính z = -8.8)
      expect(gp.x).toBeGreaterThan(-27.2);
      expect(gp.x).toBeLessThan(-20.8);
      expect(gp.z).toBeGreaterThan(-31.0);
      expect(gp.z).toBeLessThan(-18.0);
      for (const box of city.colliders) {
        expect(circleIntersectsAABB(gp.x, gp.z, 0.44, box)).toBe(false);
      }
    }
  });

  it("4-Way Mall & 3-Way SkyTower Portals + Smart Click-to-Move Doorway Pathfinding (0 wall headbutting!)", () => {
    const city = buildZoneLayout("city", 16, []);

    // 1. Kiểm tra đủ 5 Cổng mở 4 hướng của Trung Tâm Thương Mại & 3 Cổng mở 3 hướng của SkyTower đều đi qua mượt 100%
    const mallPortals = BUILDING_ENTRANCE_PORTALS.filter(
      (p) => p.zoneId === "grand_mall"
    );
    const towerPortals = BUILDING_ENTRANCE_PORTALS.filter(
      (p) => p.zoneId === "highrise_tower"
    );
    expect(mallPortals).toHaveLength(5);
    expect(towerPortals).toHaveLength(3);

    for (const portal of [...mallPortals, ...towerPortals]) {
      const walkOut = resolveMultiDomainMovement({
        prevX: portal.insideX,
        prevZ: portal.insideZ,
        nextX: portal.outsideX,
        nextZ: portal.outsideZ,
        craftId: null,
        isDriving: false,
        islandBounds: city.bounds,
        landColliders: city.colliders,
      });
      expect(walkOut.x).toBeCloseTo(portal.outsideX, 2);
      expect(walkOut.z).toBeCloseTo(portal.outsideZ, 2);
    }

    // Trong khi đó đoạn tường đặc cạnh cổng Bắc TTTM (x = 51.0, z: -64.5 -> -68.0) vẫn chặn kín 100% không cho xuyên tường!
    const blockedNorthSolidWall = resolveMultiDomainMovement({
      prevX: 51.0,
      prevZ: -64.5,
      nextX: 51.0,
      nextZ: -68.0,
      craftId: null,
      isDriving: false,
      islandBounds: city.bounds,
      landColliders: city.colliders,
    });
    expect(blockedNorthSolidWall.z).toBeGreaterThan(-65.5);

    // 2. Mô phỏng vật lý thật: Đang đứng trong TTTM sát tường Bắc (x=68, z=-64.5) bấm ra Phố Xe Đồ Ăn Bờ Bắc (x=66, z=-71):
    //    planSmartClickWaypoints tự dẫn qua cổng Bắc (x=70.1) ra thẳng tới điểm đích mà không bị kẹt tường!
    const simulateWalkWaypoints = (
      sx: number,
      sy: number,
      sz: number,
      waypoints: { x: number; z: number }[]
    ) => {
      let cx = sx;
      let cy = sy;
      let cz = sz;
      for (const wp of waypoints) {
        for (let step = 0; step < 160; step += 1) {
          const dx = wp.x - cx;
          const dz = wp.z - cz;
          const d = Math.hypot(dx, dz);
          if (d < 0.2) break;
          const stepLen = Math.min(d, 0.35);
          const elevCols = getElevatedBuildingCollidersForY(cx, cz, cy);
          const moved = resolveMultiDomainMovement({
            prevX: cx,
            prevZ: cz,
            nextX: cx + (dx / d) * stepLen,
            nextZ: cz + (dz / d) * stepLen,
            craftId: null,
            isDriving: false,
            islandBounds: city.bounds,
            landColliders: elevCols ?? city.colliders,
          });
          cx = moved.x;
          cz = moved.z;
          cy = evaluateMultiFloorElevation(cx, cz, cy).floorY;
        }
      }
      return { x: cx, y: cy, z: cz };
    };

    const wpsNorthStreet = planSmartClickWaypoints({
      startX: 68.0,
      startY: 0,
      startZ: -64.5,
      targetX: 66.0,
      targetZ: -71.0,
    });
    expect(wpsNorthStreet.length).toBeGreaterThanOrEqual(3);
    const arrivedNorth = simulateWalkWaypoints(68.0, 0, -64.5, wpsNorthStreet);
    expect(Math.hypot(arrivedNorth.x - 66.0, arrivedNorth.z - -71.0)).toBeLessThan(
      0.35
    );

    // 3. Đang ở Rạp Phim Tầng 2 TTTM (x=51.5, y=4.4, z=-52.0) bấm thẳng ra đường Nam (x=65, z=-38):
    //    tự đi vòng hành lang Tầng 2 -> xuống Thang cuốn -> ra Cổng Nam tới đích (y = 0)!
    const wpsFromMall2F = planSmartClickWaypoints({
      startX: 51.5,
      startY: 4.4,
      startZ: -52.0,
      targetX: 65.0,
      targetZ: -38.0,
    });
    const arrivedFromMall2F = simulateWalkWaypoints(
      51.5,
      4.4,
      -52.0,
      wpsFromMall2F
    );
    expect(arrivedFromMall2F.y).toBeCloseTo(0, 2);
    expect(
      Math.hypot(arrivedFromMall2F.x - 65.0, arrivedFromMall2F.z - -38.0)
    ).toBeLessThan(0.35);

    // 4. Đang ở Sân Thượng Tầng 3 SkyTower (x=-71, y=8.8, z=-50) bấm ra Phố Bắc (x=-65.6, z=-70):
    //    tự xuống Cầu thang Đợt 2 -> Cầu thang Đợt 1 -> ra Cổng Bắc SkyTower tới đích (y = 0)!
    const wpsFromTower3F = planSmartClickWaypoints({
      startX: -71.0,
      startY: 8.8,
      startZ: -50.0,
      targetX: -65.6,
      targetZ: -70.0,
    });
    const arrivedFromTower3F = simulateWalkWaypoints(
      -71.0,
      8.8,
      -50.0,
      wpsFromTower3F
    );
    expect(arrivedFromTower3F.y).toBeCloseTo(0, 2);
    expect(
      Math.hypot(arrivedFromTower3F.x - -65.6, arrivedFromTower3F.z - -70.0)
    ).toBeLessThan(0.35);

    // 5. Đang ngoài phố bấm vào trong Tòa Học Viện: cửa đóng thì dừng ngay trước cổng (-24, -5.3), cửa mở thì đi thẳng vào trong!
    const wpsClosedAcad = planSmartClickWaypoints({
      startX: -35.0,
      startY: 0,
      startZ: -4.0,
      targetX: -24.0,
      targetZ: -22.0,
      openDoors: { "door-academy": false },
    });
    expect(wpsClosedAcad[wpsClosedAcad.length - 1].x).toBeCloseTo(-24.0, 1);
    expect(wpsClosedAcad[wpsClosedAcad.length - 1].z).toBeCloseTo(-5.3, 1);

    const wpsOpenAcad = planSmartClickWaypoints({
      startX: -35.0,
      startY: 0,
      startZ: -4.0,
      targetX: -24.0,
      targetZ: -22.0,
      openDoors: { "door-academy": true },
    });
    expect(wpsOpenAcad[wpsOpenAcad.length - 1]).toEqual({ x: -24.0, z: -22.0 });
    expect(wpsOpenAcad.length).toBeGreaterThanOrEqual(3);
  });

  it("blocks walking/dashing through parked vehicles, shops, landmarks, and roaming vendors + auto-depenetrates", () => {
    const city = buildZoneLayout("city", 0, []);
    const trainBox = city.colliders.find((c) => c.id === "col-parked-metro-train");
    const shopBox = city.colliders.find((c) => c.id === "col-harbor-tackle-shop");
    const lighthouseBox = city.colliders.find((c) => c.id === "col-coast-lighthouse");
    const carouselBox = city.colliders.find((c) => c.id === "city-carousel-core");

    expect(trainBox).toBeDefined();
    expect(shopBox).toBeDefined();
    expect(lighthouseBox).toBeDefined();
    expect(carouselBox).toBeDefined();

    // 1. Dashing straight into the parked Metro Train from south (-14.0, -43.0 -> -14.0, -46.5) cannot clip inside!
    const blockedTrain = resolveCollision(
      -14.0,
      -43.0,
      -14.0,
      -46.5,
      city.colliders,
      0.44,
      city.bounds
    );
    expect(circleIntersectsAABB(blockedTrain.x, blockedTrain.z, 0.43, trainBox!)).toBe(false);
    expect(blockedTrain.z).toBeGreaterThanOrEqual(trainBox!.maxZ + 0.43);

    // Even when already pressed right against the train edge, a second dash frame still cannot tunnel across!
    const secondDash = resolveCollision(
      blockedTrain.x,
      blockedTrain.z,
      blockedTrain.x,
      blockedTrain.z - 2.2,
      city.colliders,
      0.44,
      city.bounds
    );
    expect(circleIntersectsAABB(secondDash.x, secondDash.z, 0.43, trainBox!)).toBe(false);

    // 2. Harbor Tackle Shop, NE Lighthouse, and full Carousel platform block walking through
    const blockedShop = resolveCollision(
      -5.5,
      85.5,
      -5.5,
      88.5,
      city.colliders,
      0.44,
      city.bounds
    );
    expect(circleIntersectsAABB(blockedShop.x, blockedShop.z, 0.43, shopBox!)).toBe(false);

    const blockedLighthouse = resolveCollision(
      105.5,
      -84.5,
      109.5,
      -84.5,
      city.colliders,
      0.44,
      city.bounds
    );
    expect(
      circleIntersectsAABB(blockedLighthouse.x, blockedLighthouse.z, 0.43, lighthouseBox!)
    ).toBe(false);

    // 3. Auto-depenetration: if a player ever starts inside the parked Metro Train, they are pushed cleanly outside
    const pushedOut = depenetrateCircleFromColliders(-14.0, -45.2, 0.44, city.colliders);
    expect(circleIntersectsAABB(pushedOut.x, pushedOut.z, 0.43, trainBox!)).toBe(false);

    const pushedLandCraft = resolveMultiDomainMovement({
      craftId: "hoverboard",
      isDriving: true,
      prevX: -14.0,
      prevZ: -45.2,
      nextX: -14.0,
      nextZ: -45.2,
      landColliders: city.colliders,
      islandBounds: city.bounds,
    });
    expect(
      circleIntersectsAABB(pushedLandCraft.x, pushedLandCraft.z, 0.44, trainBox!)
    ).toBe(false);

    // 4. Dynamic Roaming Street Vendor cart pushes player out smoothly so players cannot stand inside the cart
    const vPose = computeRoamingVendorTransformAtTime(ROAMING_STREET_VENDORS[0], 10);
    const vendorPushed = resolveShuttleAndNpcBodyPush(
      vPose.x + 0.1,
      vPose.z + 0.05,
      0,
      [],
      [],
      0.44,
      [vPose]
    );
    expect(Math.hypot(vendorPushed.x - vPose.x, vendorPushed.z - vPose.z)).toBeGreaterThanOrEqual(
      0.44 + 0.75
    );
  });

  it("keeps all [E] interaction hints short and concise (<= 26 chars)", () => {
    const city = buildZoneLayout("city", 0, []);
    // Standing right beside the parked Metro Train (outside collider, within 2.6m of (-14.0, -45.2))
    const trainHint = findNearestInteractable({ x: -14.0, z: -43.8 }, city, 2.6);
    expect(trainHint?.kind).toBe("fleet_craft");
    expect(trainHint?.id).toBe("metro_train");
    expect(trainHint?.label).toBe("🚆 Lái Tàu điện");
    expect(trainHint!.label.length).toBeLessThanOrEqual(24);

    const fountainHint = findNearestInteractable({ x: 0, z: 2.7 }, city, 2.6);
    expect(fountainHint?.kind).toBe("park_fountain");
    expect(fountainHint!.label.length).toBeLessThanOrEqual(24);

    const elevHint = findNearestInteractable({ x: 65.0, z: -62.2 }, city, 2.6);
    expect(elevHint?.kind).toBe("building_elevator");
    expect(elevHint!.label.length).toBeLessThanOrEqual(24);
  });
});
