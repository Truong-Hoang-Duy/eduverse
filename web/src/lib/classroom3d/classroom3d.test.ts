import { describe, expect, it } from "vitest";

import {
  GENDER_OPTIONS,
  OUTFIT_STYLES,
  applyGenderPreset,
  computeClassroomUnlocks,
  defaultAvatarForUser,
  sanitizeAvatarConfig,
} from "./avatar";
import {
  CITY_FLEET_CRAFTS,
  CITY_HARBOR_DOCKS,
  SEA_NAVIGATION_BOUNDS,
  SEA_VOYAGE_BUOYS,
  computeCraftElevationY,
  findNearestHarborDock,
  isPositionAtSea,
  resolveMultiDomainMovement,
} from "./city-fleet";
import {
  computeThrowVelocityToPoint,
  createInitialCityGrabbables,
  getPropSupportHeightAt,
  stepGrabbableProps,
} from "./city-grabbables";
import {
  CITY_BUS_STOPS,
  CITY_DOORS,
  CITY_KNOWLEDGE_CRYSTALS,
  CITY_NPC_PEDESTRIANS,
  CITY_QUESTS,
  CITY_VEHICLES,
  computeNpcTransformAtTime,
  computePassportLevel,
  createInitialCityPassport,
  createInitialCityShuttles,
  getActiveDoorColliders,
  getIntersectionTrafficState,
  getShuttleColliders,
  recordCityQuestStep,
  resolveShuttleAndNpcBodyPush,
  stepCityShuttles,
} from "./city-life";
import { EMOTE_LIST, MAP_THEME_OPTIONS, get3DThemePalette } from "./emotes";
import {
  getGraphicsPresetConfig,
  nextGraphicsQuality,
} from "./graphics-preset";
import {
  buildRoom3DLobbyAccessTopic,
  computeNextClassRoom3DAccess,
  extractRoom3DAccessPayload,
  isRoom3DEnabledForClass,
  mergeAvatarAndRoom3DAccess,
  parseTeacherRoom3DAccess,
} from "./room-access";
import {
  AI_LAB_CORE_POS,
  CAFE_BAR_POS,
  CITY_DISTRICTS,
  CITY_LANDMARKS,
  CITY_POOL_WATER_BOUNDS,
  CITY_SOCCER_357_BOUNDS,
  CLASSROOM_BOOKSHELF_POS,
  CLASSROOM_JUKEBOX_POS,
  CLASSROOM_VENDING_POS,
  JUMP_PADS,
  LIBRARY_KIOSK_POS,
  PARK_FOUNTAIN_POS,
  PARK_ICECREAM_POS,
  POOL_BAR_POS,
  ROOFTOP_KOI_POS,
  ROOM_BOUNDS,
  SOCCER_357_BOUNDS,
  SOCCER_BOARD_POS,
  SPEED_BOOST_STRIPS,
  THEATER_POPCORN_POS,
  assignFocusSeatForUser,
  buildClassroomLayout,
  buildZoneLayout,
  circleIntersectsAABB,
  computeGatherPositionForUser,
  findActiveJumpPad,
  findNearestInteractable,
  getActiveSoccerBounds,
  getCityDistrictSpawnPoint,
  getZoneJumpPads,
  getZoneSpawnPoint,
  isInsideSwimmingPool,
  isOnSpeedBoostStrip,
  resolveCollision,
} from "./layout";
import {
  SOCCER_357_GOAL_RECT,
  advanceLavaRound,
  applyBossDamage,
  applyCaptureFlagEvent,
  applyGemClaim,
  applyPowerKickToBall,
  applyTurfPaint,
  assignBalancedTwoTeams,
  assignRandomTeams,
  computeLeaderboard,
  computeTurfPercentages,
  createBossRaidState,
  createCaptureFlagState,
  createGemRushState,
  createInitialSoccerBall,
  createLavaFloorState,
  createSparkProjectile,
  createTurfWarState,
  evaluateGoalZonePoints,
  evaluateQuizZone,
  findPaintableTurfTileIds,
  findTouchedGem,
  getFallbackQuizQuestions,
  isHitByBossLaser,
  isMovingDuringRedLight,
  isPlayerOnLavaTile,
  scoreQuizRound,
  stepSoccerBall,
  stepSparkProjectiles,
} from "./minigames";
import {
  WaypointSyncController,
  interpolateRemotePlayer,
  type MovePacket,
} from "./transport";
import type { ClassroomProjectItem, PlayerState } from "./types";

function mockProject(id: string, name: string): ClassroomProjectItem {
  return {
    id,
    studentId: `stu-${id}`,
    name,
    description: "Sản phẩm mẫu",
    features: ["Tính năng 1"],
    image_urls: ["https://i.ibb.co/demo/sample.png"],
    repo_url: "https://github.com/example/repo",
    drive_url: null,
    demo_url: "https://demo.example.com",
    extra_notes: null,
    authorName: `Học viên ${id}`,
    comments: [],
  };
}

describe("classroom3d avatar & unlocks", () => {
  it("computes progressive unlocks without cluttering nameplate with 100% creator badge", () => {
    const starter = computeClassroomUnlocks({
      hasDriveLink: false,
      projectReadinessPercent: 20,
      commentsGivenCount: 0,
      isTeacher: false,
    });
    expect(starter.unlockedAccessories).not.toContain("headphones");
    expect(starter.unlockedPets).toContain("rubber_duck");
    expect(starter.unlockedPets).not.toContain("luma_robot");
    expect(starter.badgeTitle).toBeNull();

    const full = computeClassroomUnlocks({
      hasDriveLink: true,
      projectReadinessPercent: 100,
      commentsGivenCount: 2,
      isTeacher: false,
    });
    expect(full.unlockedAccessories).toContain("headphones");
    expect(full.unlockedAccessories).toContain("crown");
    expect(full.unlockedPets).toContain("luma_robot");
    expect(full.unlockedPets).toContain("pixel_dragon");
    expect(full.unlockedAuras).toContain("sparkle");
    expect(full.badgeTitle).not.toBe("Nhà sáng tạo 100%");
  });

  it("strips locked cosmetics during sanitizeAvatarConfig", () => {
    const starterUnlocks = computeClassroomUnlocks({
      hasDriveLink: false,
      projectReadinessPercent: 0,
      commentsGivenCount: 0,
      isTeacher: false,
    });
    const fallback = defaultAvatarForUser("user-1", "student");
    const sanitized = sanitizeAvatarConfig(
      {
        ...fallback,
        headAccessory: "crown",
        pet: "luma_robot",
        trailAura: "sparkle",
        shirtColor: "#BADHEX",
      },
      fallback,
      starterUnlocks
    );
    expect(sanitized.headAccessory).toBe(fallback.headAccessory);
    expect(sanitized.pet).toBe(fallback.pet);
    expect(sanitized.trailAura).toBe(fallback.trailAura);
    expect(sanitized.shirtColor).toBe(fallback.shirtColor);
  });
});

describe("classroom3d 4-zone spatial architecture & collision", () => {
  it("isolates classroom, expo, playground, and clean zero-desk mini-game arena", () => {
    const projects = [mockProject("1", "Game Đua Xe"), mockProject("2", "Web Học Tập")];

    const classroom = buildZoneLayout("classroom", 15, projects);
    expect(classroom.desks.length).toBe(16);
    expect(classroom.expoBooths).toHaveLength(0);
    expect(getZoneJumpPads("classroom")).toHaveLength(0);

    const expo = buildZoneLayout("expo", 15, projects);
    expect(expo.desks).toHaveLength(0);
    expect(expo.expoBooths.length).toBeGreaterThanOrEqual(6);
    expect(expo.expoBooths[0].projectId).toBe("1");

    const playground = buildZoneLayout("playground", 15, projects);
    expect(playground.desks).toHaveLength(0);
    expect(playground.seats.some((s) => s.kind === "sofa")).toBe(true);
    expect(getZoneJumpPads("playground").length).toBeGreaterThan(0);

    const arena = buildZoneLayout("arena", 15, projects);
    expect(arena.desks).toHaveLength(0);
    expect(arena.colliders).toHaveLength(0);
    expect(findActiveJumpPad(JUMP_PADS[0].x, JUMP_PADS[0].z, "arena")?.id).toBe(
      JUMP_PADS[0].id
    );
    expect(
      isOnSpeedBoostStrip(SPEED_BOOST_STRIPS[0].x, SPEED_BOOST_STRIPS[0].z, "arena")
    ).toBe(true);
  });

  it("slides cleanly along desk colliders and clamps within room bounds", () => {
    const layout = buildClassroomLayout(12, []);
    const clamped = resolveCollision(0, 0, 999, -999, layout.colliders);
    expect(clamped.x).toBeLessThan(ROOM_BOUNDS.maxX);
    expect(clamped.z).toBeGreaterThan(ROOM_BOUNDS.minZ);

    const firstDesk = layout.desks[0];
    const blocked = resolveCollision(
      firstDesk.x,
      firstDesk.z + 1.2,
      firstDesk.x,
      firstDesk.z,
      layout.colliders
    );
    expect(blocked.z).toBe(firstDesk.z + 1.2);
  });

  it("finds nearest interactive expo booth in expo hall and seats in classroom", () => {
    const projects = [mockProject("p1", "App Lịch Học")];
    const expo = buildZoneLayout("expo", 8, projects);
    const booth = expo.expoBooths[0];
    const frontZ = booth.z + (booth.yaw === 0 ? 1.5 : -1.5);
    const hint = findNearestInteractable({ x: booth.x, z: frontZ }, expo);
    expect(hint?.kind).toBe("expo");
    expect(hint?.projectId).toBe("p1");

    const classroom = buildZoneLayout("classroom", 8, projects);
    const seat = assignFocusSeatForUser("s1", "student", ["s1", "s2"], classroom.seats);
    expect(seat?.kind).toBe("desk");

    const gather = computeGatherPositionForUser("s1", "student", ["s1", "s2"]);
    expect(gather.z).toBeLessThan(-3);

    const vendingHint = findNearestInteractable(
      { x: CLASSROOM_VENDING_POS.x - 1.3, z: CLASSROOM_VENDING_POS.z },
      classroom
    );
    expect(vendingHint?.kind).toBe("vending");

    const bookshelfHint = findNearestInteractable(
      { x: CLASSROOM_BOOKSHELF_POS.x - 1.3, z: CLASSROOM_BOOKSHELF_POS.z },
      classroom
    );
    expect(bookshelfHint?.kind).toBe("bookshelf");

    const jukeboxHint = findNearestInteractable(
      { x: CLASSROOM_JUKEBOX_POS.x + 1.2, z: CLASSROOM_JUKEBOX_POS.z },
      classroom
    );
    expect(jukeboxHint?.kind).toBe("jukebox");
  });

  it("builds all 5 new rooms with non-colliding spawns, seats, and interactive landmarks", () => {
    const newRooms = [
      {
        zone: "library" as const,
        probe: { x: LIBRARY_KIOSK_POS.x, z: LIBRARY_KIOSK_POS.z + 1.65 },
        expectedKind: "library_kiosk" as const,
        minSeats: 10,
      },
      {
        zone: "ai_lab" as const,
        probe: { x: AI_LAB_CORE_POS.x, z: AI_LAB_CORE_POS.z + 2.0 },
        expectedKind: "ai_core" as const,
        minSeats: 8,
      },
      {
        zone: "cafe" as const,
        probe: { x: CAFE_BAR_POS.x, z: CAFE_BAR_POS.z + 1.7 },
        expectedKind: "coffee_bar" as const,
        minSeats: 16,
      },
      {
        zone: "theater" as const,
        probe: { x: THEATER_POPCORN_POS.x + 1.5, z: THEATER_POPCORN_POS.z },
        expectedKind: "popcorn_stand" as const,
        minSeats: 19,
      },
      {
        zone: "rooftop" as const,
        probe: { x: ROOFTOP_KOI_POS.x, z: ROOFTOP_KOI_POS.z + 2.4 },
        expectedKind: "koi_pond" as const,
        minSeats: 8,
      },
    ];

    for (const room of newRooms) {
      const layout = buildZoneLayout(room.zone, 14, []);
      expect(layout.seats.length).toBeGreaterThanOrEqual(room.minSeats);
      expect(layout.colliders.length).toBeGreaterThan(0);

      const spawn = getZoneSpawnPoint(room.zone, "student-1", "student");
      for (const box of layout.colliders) {
        expect(circleIntersectsAABB(spawn.x, spawn.z, 0.44, box)).toBe(false);
      }

      const hint = findNearestInteractable(room.probe, layout);
      expect(hint?.kind).toBe(room.expectedKind);
    }

    expect(MAP_THEME_OPTIONS).toHaveLength(6);
    for (const theme of MAP_THEME_OPTIONS) {
      const palette = get3DThemePalette("web", theme.id, "morning");
      expect(palette.floorHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(palette.skyTopHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});

describe("classroom3d waypoint transport & interpolation", () => {
  const makePacket = (over: Partial<MovePacket> = {}): MovePacket => ({
    userId: "u1",
    zone: "classroom",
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
    ts: 1000,
    ...over,
  });

  it("emits 0 packets while standing still and immediately on zone switch or jump", () => {
    const sync = new WaypointSyncController(300);
    expect(sync.shouldEmit(makePacket({ ts: 1000 }))).toBe(true);
    expect(sync.shouldEmit(makePacket({ ts: 1100 }))).toBe(false);
    expect(sync.shouldEmit(makePacket({ ts: 2000 }))).toBe(false);

    expect(sync.shouldEmit(makePacket({ zone: "playground", ts: 2050 }))).toBe(true);
    expect(sync.shouldEmit(makePacket({ zone: "playground", vx: 4, ts: 2100 }))).toBe(true);
    expect(sync.shouldEmit(makePacket({ zone: "playground", x: 0.4, vx: 4, ts: 2200 }))).toBe(false);
    expect(sync.shouldEmit(makePacket({ zone: "playground", x: 1.3, vx: 4, ts: 2450 }))).toBe(true);
    expect(sync.shouldEmit(makePacket({ zone: "playground", x: 1.5, vx: 4, isJumping: true, ts: 2500 }))).toBe(true);
  });

  it("smoothly interpolates remote players toward waypoint", () => {
    const avatar = defaultAvatarForUser("u2", "student");
    const current: PlayerState = {
      userId: "u2",
      fullName: "Minh",
      role: "student",
      zone: "classroom",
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
      avatar,
      badgeTitle: null,
      lastUpdated: 0,
    };

    const next = interpolateRemotePlayer(
      current,
      makePacket({ userId: "u2", x: 2, z: 0, targetX: 4, targetZ: 0, vx: 4, ts: 100 }),
      0.05
    );
    expect(next.x).toBeGreaterThan(0);
    expect(next.x).toBeLessThan(4);
  });
});

describe("classroom3d signature action minigames", () => {
  it("runs Boss Raid Mega Bug 404 laser dodge and damage-to-victory flow", () => {
    const t0 = 10_000;
    const boss = createBossRaidState(4, t0);
    expect(boss.bossX).toBe(0);
    expect(boss.bossZ).toBe(0);
    expect(boss.hp).toBe(boss.maxHp);

    expect(isHitByBossLaser({ x: 4, y: 0, z: 0 }, boss, t0)).toBe(true);
    expect(isHitByBossLaser({ x: 4, y: 1.1, z: 0 }, boss, t0)).toBe(false);

    const orbId = boss.orbs[0].id;
    const afterOrb = applyBossDamage(boss, "s1", "An", 3, orbId, t0 + 100);
    expect(afterOrb.hp).toBe(boss.hp - 3);
    expect(afterOrb.damageByUser.s1.damage).toBe(3);

    const defeated = applyBossDamage(afterOrb, "s1", "An", 999, null, t0 + 200);
    expect(defeated.hp).toBe(0);
    expect(defeated.status).toBe("victory");
  });

  it("runs Floor Is Lava 5x5 grid countdown -> dropping -> lava elimination check", () => {
    const t0 = 20_000;
    const lava = createLavaFloorState(t0);
    expect(lava.tiles).toHaveLength(25);
    expect(lava.tiles.filter((t) => t.status === "safe").length).toBeGreaterThanOrEqual(4);

    const dropping = advanceLavaRound(lava, t0 + 5000);
    expect(dropping.phase).toBe("dropping");
    const lavaTile = dropping.tiles.find((t) => t.status === "lava");
    expect(lavaTile).toBeDefined();
    expect(isPlayerOnLavaTile({ x: lavaTile!.x, y: 0, z: lavaTile!.z }, dropping)).toBe(true);
    expect(isPlayerOnLavaTile({ x: lavaTile!.x, y: 1.0, z: lavaTile!.z }, dropping)).toBe(false);

    const round2 = advanceLavaRound(dropping, t0 + 9000);
    expect(round2.round).toBe(2);
    expect(round2.phase).toBe("countdown");
  });

  it("runs Code Gem Rush with Sky Stars, Magnet reach, Combo multiplier, and Luma Sparks", () => {
    const t0 = 30_000;
    const rush = createGemRushState(t0);
    const blue = rush.gems.find((g) => g.kind === "blue")!;
    const sky = rush.gems.find((g) => g.kind === "gold_sky")!;
    expect(sky.y).toBeGreaterThan(2.5);

    expect(findTouchedGem({ x: blue.x + 2.4, y: 0, z: blue.z }, rush.gems, false)).toBeNull();
    expect(findTouchedGem({ x: blue.x + 2.4, y: 0, z: blue.z }, rush.gems, true)?.id).toBe(blue.id);

    const claimed = applyGemClaim(rush, sky.id, "s1", "An", 3, t0 + 500);
    expect(claimed.scores.s1.score).toBe(90);
    expect(claimed.scores.s1.bestCombo).toBe(3);

    const spark = createSparkProjectile("s1", "An", { x: 0, y: 0, z: 0, yaw: 0 }, "#6D5BFF", t0);
    const stepped = stepSparkProjectiles([spark], 0.1, t0 + 100);
    expect(stepped).toHaveLength(1);
    expect(stepped[0].z).toBeGreaterThan(spark.z);
  });

  it("evaluates quiz floor zones, code freeze, soccer ball, and palettes", () => {
    expect(evaluateQuizZone(-5.35, -3.35)).toBe(0);
    expect(evaluateQuizZone(5.35, -3.35)).toBe(1);
    expect(evaluateQuizZone(-5.35, 3.75)).toBe(2);
    expect(evaluateQuizZone(5.35, 3.75)).toBe(3);
    expect(evaluateQuizZone(14, 12)).toBeNull();

    const { scores } = scoreQuizRound(
      [
        { userId: "s1", fullName: "An", role: "student", x: -5.35, z: -3.35 },
        { userId: "t1", fullName: "Thầy Duy", role: "teacher", x: -5.35, z: -3.35 },
      ],
      0,
      {}
    );
    expect(scores.s1.score).toBe(100);
    expect(scores.t1).toBeUndefined();
    expect(computeLeaderboard(scores)[0].name).toBe("An");
    expect(getFallbackQuizQuestions("web")).toHaveLength(5);

    expect(isMovingDuringRedLight({ x: 0, z: 0 }, { x: 0.02, z: 0 })).toBe(false);
    expect(isMovingDuringRedLight({ x: 0, z: 0 }, { x: 0.3, z: 0 })).toBe(true);

    const ball = createInitialSoccerBall();
    const kicked = stepSoccerBall(
      ball,
      [{ fullName: "An", x: ball.x - 0.5, z: ball.z, vx: 4, vz: 0 }],
      0.016,
      1000
    );
    expect(kicked.kicked).toBe(true);
    expect(kicked.ball.vx).toBeGreaterThan(0);

    const teams = assignRandomTeams(["a", "b", "c", "d", "e", "f"], 3, 99);
    expect(Math.max(...Object.values(teams))).toBe(2);
    expect(EMOTE_LIST).toHaveLength(9);
    expect(get3DThemePalette("cs", "space_station", "studio_night").skyTopHex).toBe("#152638");
    const japandiDay = get3DThemePalette("web", "studio", "morning");
    expect(japandiDay.wallHex).toBe("#F4F1EA");
    expect(japandiDay.floorHex).toBe("#EADBC6");
    expect(japandiDay.accentHex).toBe("#2B8A9C");
  });

  it("runs Turf War (Splatoon) 6x6 painting and Capture the Code (CTF) 2-team scoring", () => {
    const twoTeams = assignBalancedTwoTeams(["u1", "u2", "u3", "u4"], 77);
    const blueMembers = Object.values(twoTeams).filter((t) => t === "blue");
    const orangeMembers = Object.values(twoTeams).filter((t) => t === "orange");
    expect(blueMembers).toHaveLength(2);
    expect(orangeMembers).toHaveLength(2);

    // Splatoon Turf War
    const turf = createTurfWarState(["u1", "u2"], 1000);
    expect(turf.tiles).toHaveLength(36);
    const hitIds = findPaintableTurfTileIds(turf.tiles[0].x, turf.tiles[0].z, "blue", turf.tiles, 2.6);
    expect(hitIds.length).toBeGreaterThanOrEqual(2);
    const painted = applyTurfPaint(turf, hitIds, "blue", "u1", "An");
    const pct = computeTurfPercentages(painted.tiles);
    expect(pct.blueCount).toBe(hitIds.length);
    expect(pct.bluePct).toBeGreaterThan(0);

    // Capture the Code (CTF)
    let ctf = createCaptureFlagState(["u1", "u2"], 2000);
    ctf = applyCaptureFlagEvent(ctf, {
      action: "pickup",
      flagTeam: "orange",
      userId: "u1",
      fullName: "An",
    });
    expect(ctf.flags.orange.carrierId).toBe("u1");

    // Defender tags runner -> flag returns home
    ctf = applyCaptureFlagEvent(ctf, { action: "return", flagTeam: "orange" });
    expect(ctf.flags.orange.carrierId).toBeNull();

    // Score 3 points -> match finishes!
    ctf = applyCaptureFlagEvent(ctf, { action: "score", scoringTeam: "blue", userId: "u1", fullName: "An" });
    ctf = applyCaptureFlagEvent(ctf, { action: "score", scoringTeam: "blue", userId: "u1", fullName: "An" });
    ctf = applyCaptureFlagEvent(ctf, { action: "score", scoringTeam: "blue", userId: "u1", fullName: "An" });
    expect(ctf.scores.blue).toBe(3);
    expect(ctf.status).toBe("finished");
  });
});

describe("classroom3d gender presets & open-air outdoor spaces", () => {
  it("supports male & female gender presets, outfit styles, and safe JSONB sanitization", () => {
    expect(GENDER_OPTIONS).toHaveLength(2);
    expect(OUTFIT_STYLES).toHaveLength(5);

    const base = defaultAvatarForUser("stu-gender-1", "student");
    const female = applyGenderPreset(base, "female");
    expect(female.gender).toBe("female");
    expect(female.outfitStyle).toBe("pleated_skirt");

    const male = applyGenderPreset(female, "male");
    expect(male.gender).toBe("male");
    expect(male.outfitStyle).toBe("hoodie");

    const starterUnlocks = computeClassroomUnlocks({
      hasDriveLink: false,
      projectReadinessPercent: 0,
      commentsGivenCount: 0,
      isTeacher: false,
    });
    const sanitized = sanitizeAvatarConfig(
      {
        ...female,
        hairStyle: "twin_tails",
        outfitStyle: "summer_swim",
      },
      base,
      starterUnlocks
    );
    expect(sanitized.gender).toBe("female");
    expect(sanitized.hairStyle).toBe("twin_tails");
    expect(sanitized.outfitStyle).toBe("summer_swim");
  });

  it("builds Walking Park, Swimming Pool Resort, and Soccer 3-5-7 Pitch with valid spawns & physics", () => {
    const outdoorZones = [
      {
        zone: "walking_park" as const,
        probe: { x: PARK_FOUNTAIN_POS.x, z: PARK_FOUNTAIN_POS.z + 1.8 },
        expectedKind: "park_fountain" as const,
        minSeats: 10,
      },
      {
        zone: "swimming_pool" as const,
        probe: { x: POOL_BAR_POS.x, z: POOL_BAR_POS.z + 1.6 },
        expectedKind: "pool_bar" as const,
        minSeats: 6,
      },
      {
        zone: "soccer_field" as const,
        probe: { x: SOCCER_BOARD_POS.x, z: SOCCER_BOARD_POS.z + 1.4 },
        expectedKind: "soccer_board" as const,
        minSeats: 6,
      },
    ];

    for (const item of outdoorZones) {
      const layout = buildZoneLayout(item.zone, 16, []);
      expect(layout.seats.length).toBeGreaterThanOrEqual(item.minSeats);
      const spawn = getZoneSpawnPoint(item.zone, "student-outdoor", "student");
      for (const box of layout.colliders) {
        expect(circleIntersectsAABB(spawn.x, spawn.z, 0.44, box)).toBe(false);
      }
      expect(isInsideSwimmingPool(spawn.x, spawn.z, item.zone)).toBe(false);

      const hint = findNearestInteractable(item.probe, layout);
      expect(hint?.kind).toBe(item.expectedKind);
    }

    const parkLayout = buildZoneLayout("walking_park", 12, []);
    const iceCreamHint = findNearestInteractable(
      { x: PARK_ICECREAM_POS.x - 1.2, z: PARK_ICECREAM_POS.z + 1.0 },
      parkLayout
    );
    expect(iceCreamHint?.kind).toBe("park_icecream");

    // Swimming pool water detection & springboard jump pad
    expect(isInsideSwimmingPool(-2, 0, "swimming_pool")).toBe(true);
    expect(isInsideSwimmingPool(-2, 0, "walking_park")).toBe(false);
    expect(isInsideSwimmingPool(12, 0, "swimming_pool")).toBe(false);
    expect(findActiveJumpPad(-10.4, 0, "swimming_pool")?.id).toBe(
      "pool-diving-board"
    );

    // Full-size Soccer 3-5-7 pitch bounds & [F] power shot
    const pitch = getActiveSoccerBounds("soccer_field");
    expect(pitch).toEqual(SOCCER_357_BOUNDS);
    const ball = createInitialSoccerBall(pitch);
    expect(ball.x).toBe(0);
    expect(ball.z).toBe(0);

    const tooFar = applyPowerKickToBall(ball, {
      x: 8,
      z: 0,
      yaw: Math.PI / 2,
      fullName: "Minh",
    });
    expect(tooFar.didKick).toBe(false);

    const powerShot = applyPowerKickToBall(ball, {
      x: -1.0,
      z: 0,
      yaw: Math.PI / 2,
      fullName: "Minh",
    });
    expect(powerShot.didKick).toBe(true);
    expect(powerShot.ball.vx).toBeGreaterThan(15);
    expect(powerShot.ball.lastKickerName).toBe("Minh");

    // 3-5-7 Penalty Shootout target zones (7pt top corners, 5pt side corners, 3pt center, 0pt miss)
    expect(
      evaluateGoalZonePoints(
        SOCCER_357_GOAL_RECT.left + 20,
        SOCCER_357_GOAL_RECT.top + 20
      )
    ).toBe(7);
    expect(
      evaluateGoalZonePoints(
        SOCCER_357_GOAL_RECT.right - 20,
        SOCCER_357_GOAL_RECT.bottom - 18
      )
    ).toBe(5);
    expect(
      evaluateGoalZonePoints(
        (SOCCER_357_GOAL_RECT.left + SOCCER_357_GOAL_RECT.right) / 2,
        SOCCER_357_GOAL_RECT.top + 60
      )
    ).toBe(3);
    expect(evaluateGoalZonePoints(10, 10)).toBe(0);
  });

  it("cycles through 4 client-side PBR/GLSL graphics tiers from low to Ultra GTA with 0 server load", () => {
    expect(nextGraphicsQuality("low")).toBe("balanced");
    expect(nextGraphicsQuality("balanced")).toBe("high");
    expect(nextGraphicsQuality("high")).toBe("ultra");
    expect(nextGraphicsQuality("ultra")).toBe("low");

    const low = getGraphicsPresetConfig("low");
    expect(low.shadows).toBe(false);
    expect(low.envIntensity).toBe(0);
    expect(low.enableGlslSkyAndOcean).toBe(false);

    const ultra = getGraphicsPresetConfig("ultra");
    expect(ultra.shadows).toBe(true);
    expect(ultra.shadowMapSize).toBe(2048);
    // Gentle IBL reflection + disabled camera-blocking cones for zero-flicker isometric comfort
    expect(ultra.envIntensity).toBeGreaterThan(0.2);
    expect(ultra.envIntensity).toBeLessThan(0.5);
    expect(ultra.enableGlslSkyAndOcean).toBe(true);
    expect(ultra.enablePbrMaterials).toBe(true);
    expect(ultra.enableVolumetricSunShafts).toBe(false);
    expect(ultra.enableViceCoastline).toBe(true);
    expect(ultra.enablePostProcessing).toBe(true);
    expect(ultra.enableBloom).toBe(true);
    expect(ultra.enableSoftShadows).toBe(true);
    expect(ultra.oceanSubdivisions).toBeGreaterThanOrEqual(120);
    expect(low.enablePostProcessing).toBe(false);
  });

  it("unifies Academy, Arcade, Cafe, Expo, Park, 3-5-7 Stadium, and Beach Pool into ONE seamless 3D City", () => {
    const city = buildZoneLayout("city", 16, [
      mockProject("p1", "Ứng dụng AI"),
      mockProject("p2", "Game Đua Xe"),
    ]);

    expect(city.desks).toHaveLength(16);
    expect(city.expoBooths.length).toBeGreaterThanOrEqual(6);
    expect(city.seats.some((s) => s.id === "seat-teacher")).toBe(true);
    expect(city.seats.some((s) => s.id === "seat-arcade-1")).toBe(true);
    expect(city.seats.some((s) => s.id === "seat-lib-1")).toBe(true);
    expect(city.seats.some((s) => s.id === "seat-lab-1")).toBe(true);
    expect(city.seats.some((s) => s.id === "seat-cafe-g1-1")).toBe(true);
    expect(city.seats.some((s) => s.id === "seat-park-picnic-1")).toBe(true);
    expect(city.seats.some((s) => s.id === "seat-soccer-blue-1")).toBe(true);
    expect(city.seats.some((s) => s.id === "seat-pool-1")).toBe(true);

    // Every GPS district spawn point is collision-free inside the unified city
    for (const dist of CITY_DISTRICTS) {
      const sp = getCityDistrictSpawnPoint(dist.id, "student-city-1");
      for (const box of city.colliders) {
        expect(circleIntersectsAABB(sp.x, sp.z, 0.44, box)).toBe(false);
      }
    }

    // Swimming pool & 3-5-7 soccer stadium work live inside the unified city
    const poolCx =
      (CITY_POOL_WATER_BOUNDS.minX + CITY_POOL_WATER_BOUNDS.maxX) / 2;
    const poolCz =
      (CITY_POOL_WATER_BOUNDS.minZ + CITY_POOL_WATER_BOUNDS.maxZ) / 2;
    expect(isInsideSwimmingPool(poolCx, poolCz, "city")).toBe(true);
    expect(isInsideSwimmingPool(0, 0, "city")).toBe(false);
    expect(getActiveSoccerBounds("city")).toEqual(CITY_SOCCER_357_BOUNDS);

    // Central fountain & stadium board interactables trigger cleanly in city
    expect(
      findNearestInteractable(
        { x: CITY_LANDMARKS.fountain.x, z: CITY_LANDMARKS.fountain.z + 2.6 },
        city
      )?.kind
    ).toBe("park_fountain");
    expect(
      findNearestInteractable(
        {
          x: CITY_LANDMARKS.soccerBoard.x,
          z: CITY_LANDMARKS.soccerBoard.z - 1.5,
        },
        city
      )?.kind
    ).toBe("soccer_board");
  });

  it("supports real 3D openable doors with dynamic AABB colliders, 10 walking NPCs, 16s traffic lights, bus stops, and City Passport quests", () => {
    const city = buildZoneLayout("city", 16, []);

    // 1) 6 doors block entry when closed, and remove their collider immediately when opened
    expect(CITY_DOORS).toHaveLength(6);
    const allClosed = getActiveDoorColliders({});
    expect(allClosed).toHaveLength(6);
    expect(allClosed.some((c) => c.id === "collider-door-academy")).toBe(true);

    const academyOpened = getActiveDoorColliders({ "door-academy": true });
    expect(academyOpened).toHaveLength(5);
    expect(academyOpened.some((c) => c.id === "collider-door-academy")).toBe(false);

    // Standing right in front of Academy Door prompts "Mở..." when closed and "Đóng..." when open
    const closedDoorHint = findNearestInteractable(
      { x: -24.0, z: -7.9 },
      city,
      2.6,
      { openDoors: {}, elapsedSec: 0 }
    );
    expect(closedDoorHint?.kind).toBe("city_door");
    expect(closedDoorHint?.id).toBe("door-academy");
    expect(closedDoorHint?.label).toContain("Mở");

    const openDoorHint = findNearestInteractable(
      { x: -24.0, z: -7.9 },
      city,
      2.6,
      { openDoors: { "door-academy": true }, elapsedSec: 0 }
    );
    expect(openDoorHint?.kind).toBe("city_door");
    expect(openDoorHint?.label).toContain("Đóng");

    // 2) 16-second central intersection traffic lights cycle Green -> Yellow -> Red cleanly
    expect(getIntersectionTrafficState(1)).toEqual({
      eastWest: "green",
      northSouth: "red",
    });
    expect(getIntersectionTrafficState(7)).toEqual({
      eastWest: "yellow",
      northSouth: "red",
    });
    expect(getIntersectionTrafficState(10)).toEqual({
      eastWest: "red",
      northSouth: "green",
    });
    expect(getIntersectionTrafficState(15)).toEqual({
      eastWest: "red",
      northSouth: "yellow",
    });

    // 3) 10 walking NPC pedestrians move smoothly along closed sidewalk/park loops & trigger quiz hints
    expect(CITY_NPC_PEDESTRIANS).toHaveLength(10);
    const quizNpcs = CITY_NPC_PEDESTRIANS.filter(
      (n) => n.quizzes && n.quizzes.length > 0
    );
    expect(quizNpcs.length).toBeGreaterThanOrEqual(6);

    const mentor = CITY_NPC_PEDESTRIANS[0];
    const t0 = computeNpcTransformAtTime(mentor, 0);
    const t4 = computeNpcTransformAtTime(mentor, 4);
    expect(Math.hypot(t4.x - t0.x, t4.z - t0.z)).toBeGreaterThan(2);

    const npcHint = findNearestInteractable(
      { x: t0.x + 0.4, z: t0.z + 0.4 },
      city,
      2.6,
      { elapsedSec: 0 }
    );
    expect(npcHint?.kind).toBe("city_npc");
    expect(npcHint?.id).toBe(mentor.id);

    // 4) Smart Bus Stops & 5 Knowledge Crystals & 4 Urban Vehicles
    expect(CITY_BUS_STOPS).toHaveLength(3);
    expect(CITY_KNOWLEDGE_CRYSTALS).toHaveLength(5);
    expect(CITY_VEHICLES).toHaveLength(4);

    const busStop = CITY_BUS_STOPS[0];
    const busHint = findNearestInteractable(
      { x: busStop.x, z: busStop.z + 1.0 },
      city,
      2.6
    );
    expect(busHint?.kind).toBe("bus_stop");
    expect(busHint?.id).toBe(busStop.id);

    // 5) City Passport quest tracking & XP/Coin rewards (0 DB storage)
    expect(CITY_QUESTS).toHaveLength(6);
    const state = createInitialCityPassport();
    expect(computePassportLevel(state.xp).level).toBe(1);

    const step1 = recordCityQuestStep(state, "open_doors");
    expect(step1.justCompleted).toBeNull();
    expect(step1.next.questProgress.open_doors).toBe(1);

    const step2 = recordCityQuestStep(step1.next, "open_doors");
    expect(step2.justCompleted?.id).toBe("open_doors");
    expect(step2.next.completedQuests).toContain("open_doors");
    expect(step2.next.coins).toBe(state.coins + 15);
    expect(step2.next.xp).toBe(20);

    // Duplicate increments after completion never double-award coins/XP
    const step3 = recordCityQuestStep(step2.next, "open_doors");
    expect(step3.justCompleted).toBeNull();
    expect(step3.next.coins).toBe(step2.next.coins);
    expect(computePassportLevel(300).level).toBe(4);
  });

  it("prevents walking through autonomous Shuttles/NPCs and supports 3D object grabbing, table placement, and parabolic throwing", () => {
    const city = buildZoneLayout("city", 16, []);

    // 1) Autonomous Shuttle brakes smoothly when a player stands in front of it & generates solid AABB colliders
    let shuttles = createInitialCityShuttles();
    expect(shuttles).toHaveLength(2);
    expect(getShuttleColliders(shuttles)).toHaveLength(2);

    const personInLane = { x: shuttles[0].x + 3.0, z: shuttles[0].z, y: 0 };
    const firstBrakeStep = stepCityShuttles(shuttles, 0.05, 1.0, [personInLane]);
    expect(firstBrakeStep.anyNewlyHonked).toBe(true);
    expect(firstBrakeStep.shuttles[0].stoppedForPedestrian).toBe(true);
    expect(firstBrakeStep.shuttles[0].isBraking).toBe(true);

    shuttles = firstBrakeStep.shuttles;
    for (let i = 0; i < 20; i++) {
      shuttles = stepCityShuttles(shuttles, 0.05, 1.0, [personInLane]).shuttles;
    }
    expect(shuttles[0].speed).toBe(0);
    // Shuttle stopped safely BEFORE hitting the person in the lane!
    expect(shuttles[0].x).toBeLessThan(personInLane.x - 1.5);

    // 2) Body-to-body push-out guarantees 0% clipping even if standing inside a shuttle footprint or touching an NPC
    const pushRes = resolveShuttleAndNpcBodyPush(
      shuttles[0].x,
      shuttles[0].z + 0.2,
      0,
      shuttles,
      []
    );
    expect(pushRes.pushedByShuttle).toBe(true);
    expect(Math.abs(pushRes.z - shuttles[0].z)).toBeGreaterThan(1.25);

    const npcPush = resolveShuttleAndNpcBodyPush(
      0.1,
      0.1,
      0,
      [],
      [{ x: 0, z: 0 }]
    );
    expect(Math.hypot(npcPush.x, npcPush.z)).toBeGreaterThanOrEqual(0.79);

    // Stopped shuttle also exposes a boarding [E] interactable hint
    const shuttleHint = findNearestInteractable(
      { x: shuttles[0].x, z: shuttles[0].z + 1.45 },
      city,
      2.6,
      { shuttles }
    );
    expect(shuttleHint?.kind).toBe("city_shuttle");

    // 3) 14 Grabbable 3D objects: table snapping, swimming pool buoyancy & parabolic mouse throw
    const props = createInitialCityGrabbables();
    expect(props).toHaveLength(14);

    // Cafe table at (18.0, -10.4) supports cups/laptops at tabletop height y = 0.78
    const cafeSupport = getPropSupportHeightAt(
      18.0,
      -10.4,
      "laptop",
      CITY_POOL_WATER_BOUNDS
    );
    expect(cafeSupport.surfaceY).toBeCloseTo(0.78, 2);

    // Beach ball floats on swimming pool water
    const poolCx =
      (CITY_POOL_WATER_BOUNDS.minX + CITY_POOL_WATER_BOUNDS.maxX) / 2;
    const poolCz =
      (CITY_POOL_WATER_BOUNDS.minZ + CITY_POOL_WATER_BOUNDS.maxZ) / 2;
    const waterSupport = getPropSupportHeightAt(
      poolCx,
      poolCz,
      "beach_ball",
      CITY_POOL_WATER_BOUNDS
    );
    expect(waterSupport.onWater).toBe(true);

    // Throwing a basketball toward a mouse-clicked target launches it in a real 3D arc and bounces cleanly
    const vel = computeThrowVelocityToPoint(0, 1.05, 0, 6.0, 0, "basketball");
    expect(vel.vx).toBeGreaterThan(4);
    expect(vel.vy).toBeGreaterThan(3.5);

    let thrown: typeof props = [
      {
        ...props[0],
        kind: "basketball",
        x: 0,
        y: 1.05,
        z: 0,
        vx: vel.vx,
        vy: vel.vy,
        vz: vel.vz,
        heldByUserId: null,
      },
    ];
    for (let i = 0; i < 35; i++) {
      thrown = stepGrabbableProps(
        thrown,
        0.04,
        i * 0.04,
        city.bounds,
        CITY_POOL_WATER_BOUNDS,
        []
      );
    }
    expect(thrown[0].x).toBeGreaterThan(3.5);
    expect(thrown[0].y).toBeGreaterThanOrEqual(0);

    // Grabbable prop triggers interactable hint when standing nearby
    const propHint = findNearestInteractable(
      { x: props[0].x + 0.3, z: props[0].z + 0.3 },
      city,
      2.6,
      { grabbables: props }
    );
    expect(propHint?.kind).toBe("grabbable_prop");
  });

  it("allows teacher to disable/enable 3D Room per class or across all classes while preserving Avatar config", () => {
    expect(isRoom3DEnabledForClass(null, "cls-1")).toBe(true);
    expect(isRoom3DEnabledForClass({}, "cls-1")).toBe(true);

    const init = parseTeacherRoom3DAccess({});
    const afterOff = computeNextClassRoom3DAccess(init, "cls-1", false, [
      "cls-1",
      "cls-2",
    ]);
    const mergedOff = mergeAvatarAndRoom3DAccess(
      { shirtColor: "#0EA5E9" },
      null,
      afterOff
    );
    expect(isRoom3DEnabledForClass(mergedOff, "cls-1")).toBe(false);
    expect(isRoom3DEnabledForClass(mergedOff, "cls-2")).toBe(true);
    expect(mergedOff.shirtColor).toBe("#0EA5E9");

    // Updating avatar outfit/color afterwards never wipes out disabledRoom3DClassIds
    const afterAvatarSave = mergeAvatarAndRoom3DAccess(mergedOff, {
      shirtColor: "#EC4899",
    });
    expect(afterAvatarSave.shirtColor).toBe("#EC4899");
    expect(isRoom3DEnabledForClass(afterAvatarSave, "cls-1")).toBe(false);

    // Turning OFF all classes, then turning ON just cls-2 keeps cls-1 and cls-3 disabled
    const allOff = {
      disabledClassIds: ["cls-1", "cls-2", "cls-3"],
      disabledForAllClasses: true,
    };
    const mergedAllOff = mergeAvatarAndRoom3DAccess(afterAvatarSave, null, allOff);
    expect(isRoom3DEnabledForClass(mergedAllOff, "cls-2")).toBe(false);

    const reOpenCls2 = computeNextClassRoom3DAccess(allOff, "cls-2", true, [
      "cls-1",
      "cls-2",
      "cls-3",
    ]);
    const mergedCls2 = mergeAvatarAndRoom3DAccess(mergedAllOff, null, reOpenCls2);
    expect(isRoom3DEnabledForClass(mergedCls2, "cls-2")).toBe(true);
    expect(isRoom3DEnabledForClass(mergedCls2, "cls-1")).toBe(false);
    expect(isRoom3DEnabledForClass(mergedCls2, "cls-3")).toBe(false);

    // Separate lobby topic avoids singleton RealtimeChannel collision with classroom3d:${classId}
    expect(buildRoom3DLobbyAccessTopic("cls-2")).toBe(
      "classroom3d_access:cls-2"
    );
    expect(buildRoom3DLobbyAccessTopic("cls-2")).not.toBe("classroom3d:cls-2");

    // Payload parser validates broadcast payloads safely
    expect(extractRoom3DAccessPayload({ enabled: true })).toBe(true);
    expect(extractRoom3DAccessPayload({ enabled: false })).toBe(false);
    expect(extractRoom3DAccessPayload({ enabled: "true" })).toBeNull();
    expect(extractRoom3DAccessPayload(null)).toBeNull();
    expect(extractRoom3DAccessPayload([])).toBeNull();
  });

  it("expands CodeLuma City to 18 destinations (232m x 184m) with 2-floor Shopping Mall, 3-floor SkyTower, 4 outer food/hawker streets, and multi-sport courts", () => {
    const city = buildZoneLayout("city", 16, []);

    expect(city.bounds.maxX - city.bounds.minX).toBe(232);
    expect(city.bounds.maxZ - city.bounds.minZ).toBe(184);
    expect(CITY_DISTRICTS).toHaveLength(18);

    // Every one of the 18 destinations has a collision-free GPS spawn point
    for (const dist of CITY_DISTRICTS) {
      const sp = getCityDistrictSpawnPoint(dist.id, "student-12-dest");
      for (const box of city.colliders) {
        expect(circleIntersectsAABB(sp.x, sp.z, 0.44, box)).toBe(false);
      }
    }

    // Unified single Soccer Stadium hint (clean "Sân Bóng Đá", no 3/5/7 mode split)
    const soccerHint = findNearestInteractable(
      {
        x: CITY_LANDMARKS.soccerBoard.x,
        z: CITY_LANDMARKS.soccerBoard.z - 1.5,
      },
      city
    );
    expect(soccerHint?.kind).toBe("soccer_board");
    expect(soccerHint?.label).toContain("Sân Bóng Đá");
    expect(soccerHint?.label).not.toContain("3-5-7");

    // All 7 new sports & entertainment hubs trigger city_venue interactable hints cleanly
    const venueProbes: [string, number, number][] = [
      [
        "basketball_court",
        CITY_LANDMARKS.basketballBoard.x + 1.4,
        CITY_LANDMARKS.basketballBoard.z,
      ],
      [
        "racquet_court",
        CITY_LANDMARKS.racquetBoard.x + 1.4,
        CITY_LANDMARKS.racquetBoard.z,
      ],
      [
        "carnival_hub",
        CITY_LANDMARKS.carnivalHub.x,
        CITY_LANDMARKS.carnivalHub.z + 1.5,
      ],
      [
        "kart_circuit",
        CITY_LANDMARKS.kartHub.x - 1.4,
        CITY_LANDMARKS.kartHub.z,
      ],
      [
        "beach_volleyball",
        CITY_LANDMARKS.beachVolleyballBoard.x - 1.4,
        CITY_LANDMARKS.beachVolleyballBoard.z,
      ],
      [
        "night_market",
        CITY_LANDMARKS.nightMarketStall.x,
        CITY_LANDMARKS.nightMarketStall.z - 1.5,
      ],
      [
        "observatory_hub",
        CITY_LANDMARKS.observatoryDome.x + 1.5,
        CITY_LANDMARKS.observatoryDome.z - 1.1,
      ],
    ];

    for (const [expectedId, px, pz] of venueProbes) {
      const hint = findNearestInteractable({ x: px, z: pz }, city);
      expect(hint?.kind).toBe("city_venue");
      expect(hint?.id).toBe(expectedId);
    }

    // Carnival Trampolines & Go-Kart Turbo Speed Strips work physically in the 3D city
    expect(findActiveJumpPad(24.0, -56.0, "city")?.id).toBe("city-trampoline-2");
    expect(findActiveJumpPad(71.0, 14.0, "city")?.id).toBe("city-skate-pad");
    expect(isOnSpeedBoostStrip(64.5, -21.0, "city")).toBe(true);
    expect(isOnSpeedBoostStrip(0.0, -56.0, "city")).toBe(true);
  });

  it("supports 13 multi-domain Fleet Crafts (Boats/Yachts/Nautilus Submarine on 360° Ocean, Metro Train, Helicopter, Amphibious UFO & F1 Kart)", () => {
    const city = buildZoneLayout("city", 16, []);

    expect(CITY_FLEET_CRAFTS).toHaveLength(13);
    expect(CITY_FLEET_CRAFTS.map((c) => c.id)).toContain("nautilus_sub");
    expect(CITY_HARBOR_DOCKS).toHaveLength(3);
    expect(SEA_VOYAGE_BUOYS).toHaveLength(6);

    // Every harbor sea berth sits cleanly beyond the 6.8m golden coral-sand beach skirt in open turquoise water
    const shoreHalfW = city.bounds.maxX + 6.8;
    const shoreHalfD = city.bounds.maxZ + 6.8;
    for (const harbor of CITY_HARBOR_DOCKS) {
      const clearsBeachIntoOpenWater =
        Math.abs(harbor.seaX) > shoreHalfW + 1.5 ||
        Math.abs(harbor.seaZ) > shoreHalfD + 1.5;
      expect(clearsBeachIntoOpenWater).toBe(true);
    }

    // 1) Land vehicle stays safely clamped inside island bounds (maxZ = 92)
    const landBlockedAtCoast = resolveMultiDomainMovement({
      prevX: 10,
      prevZ: 91.4,
      nextX: 10,
      nextZ: 96.0,
      craftId: "convertible",
      isDriving: true,
      islandBounds: city.bounds,
      landColliders: [],
    });
    expect(landBlockedAtCoast.z).toBeLessThanOrEqual(city.bounds.maxZ);

    // 2) Sea craft (Luxury Yacht / Speedboat / Jet-Ski) sails freely across the 360° Ocean outside the island,
    //    and is prevented from driving onto dry inland streets!
    const dock = findNearestHarborDock(60, 80);
    expect(dock.id).toBe("dock-sunset-marina");
    expect(isPositionAtSea(dock.seaX, dock.seaZ, city.bounds)).toBe(true);
    expect(isPositionAtSea(dock.landX, dock.landZ, city.bounds)).toBe(false);

    const yachtOutToSea = resolveMultiDomainMovement({
      prevX: dock.seaX,
      prevZ: dock.seaZ,
      nextX: dock.seaX,
      nextZ: 140.0,
      craftId: "luxury_yacht",
      isDriving: true,
      islandBounds: city.bounds,
      landColliders: [],
    });
    expect(yachtOutToSea.z).toBe(140.0);
    expect(yachtOutToSea.z).toBeLessThanOrEqual(SEA_NAVIGATION_BOUNDS.maxZ);

    const yachtBlockedFromDryLand = resolveMultiDomainMovement({
      prevX: dock.seaX,
      prevZ: 93.0,
      nextX: dock.seaX,
      nextZ: 88.0,
      craftId: "luxury_yacht",
      isDriving: true,
      islandBounds: city.bounds,
      landColliders: [],
    });
    expect(yachtBlockedFromDryLand.z).toBe(93.0);

    // 3) SkyCopter flies seamlessly over BOTH building colliders AND out to the 360° Ocean at elevated Y
    const copterFlight = resolveMultiDomainMovement({
      prevX: -24.0,
      prevZ: -20.0,
      nextX: -120.0,
      nextZ: -110.0,
      craftId: "mini_copter",
      isDriving: true,
      islandBounds: city.bounds,
      landColliders: city.colliders,
    });
    expect(copterFlight.x).toBe(-120.0);
    expect(copterFlight.z).toBe(-110.0);
    expect(computeCraftElevationY("mini_copter", true, true, 1.0)).toBeGreaterThan(1.5);
    expect(computeCraftElevationY("luxury_yacht", true, true, 1.0)).toBeLessThan(-0.7);

    // 4) Standing on Sunset Marina, Train Station, or Helipad prompts fleet_craft [E] boarding hint
    const marinaBoatHint = findNearestInteractable(
      { x: dock.landX, z: dock.landZ },
      city
    );
    expect(marinaBoatHint?.kind).toBe("fleet_craft");
    expect(marinaBoatHint?.id).toBe("luxury_yacht");

    const trainHint = findNearestInteractable({ x: -14.0, z: -45.2 }, city);
    expect(trainHint?.kind).toBe("fleet_craft");
    expect(trainHint?.id).toBe("metro_train");

    const copterHint = findNearestInteractable({ x: -77.5, z: 54.5 }, city);
    expect(copterHint?.kind).toBe("fleet_craft");
    expect(copterHint?.id).toBe("mini_copter");
  });
});
