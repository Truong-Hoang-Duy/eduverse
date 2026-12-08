import { describe, expect, it } from "vitest";

import {
  ARCADE_MACHINES,
  RHYTHM_TRACKS,
  computeArcadeRank,
  createBlankMineBoard,
  getArcadeMachineBySeatId,
  judgeRhythmHit,
  revealMineCell,
  rollGachaPrize,
  toggleMineFlag,
} from "./arcade-machines";
import {
  ARCADE_HALL_POS,
  buildZoneLayout,
  circleIntersectsAABB,
  findNearestInteractable,
  getZoneSpawnPoint,
} from "./layout";

describe("classroom3d arcade room & 8 bespoke arcade machines", () => {
  it("defines 8 distinct arcade machines with non-colliding seats and spawn in arcade zone", () => {
    expect(ARCADE_MACHINES).toHaveLength(8);
    expect(new Set(ARCADE_MACHINES.map((m) => m.id)).size).toBe(8);
    expect(new Set(ARCADE_MACHINES.map((m) => m.seatId)).size).toBe(8);

    const layout = buildZoneLayout("arcade", 14, []);
    expect(layout.seats).toHaveLength(8);

    const spawn = getZoneSpawnPoint("arcade", "student-1", "student");
    for (const box of layout.colliders) {
      expect(circleIntersectsAABB(spawn.x, spawn.z, 0.44, box)).toBe(false);
    }

    for (const seat of layout.seats) {
      expect(getArcadeMachineBySeatId(seat.id)).not.toBeNull();
      for (const box of layout.colliders) {
        expect(circleIntersectsAABB(seat.x, seat.z, 0.4, box)).toBe(false);
      }
    }

    const hallHint = findNearestInteractable(
      { x: ARCADE_HALL_POS.x, z: ARCADE_HALL_POS.z + 2.0 },
      layout
    );
    expect(hallHint?.kind).toBe("arcade_hall");
  });

  it("computes bronze -> silver -> gold -> diamond arcade ranks accurately", () => {
    expect(computeArcadeRank("turbo_racer", 0).tier).toBe("none");
    expect(computeArcadeRank("turbo_racer", 320).tier).toBe("bronze");
    expect(computeArcadeRank("turbo_racer", 900).tier).toBe("silver");
    expect(computeArcadeRank("turbo_racer", 1700).tier).toBe("gold");
    expect(computeArcadeRank("turbo_racer", 3000).tier).toBe("diamond");
  });

  it("guarantees safe first click, flood-fills zeros, and detects win/loss in Minesweeper", () => {
    const blank = createBlankMineBoard(9, 9, 12);
    const afterFirst = revealMineCell(blank, 4, 4, 2026);
    expect(afterFirst.planted).toBe(true);
    expect(afterFirst.status).not.toBe("lost");
    expect(afterFirst.cells[4][4].revealed).toBe(true);
    expect(afterFirst.cells[4][4].mine).toBe(false);
    expect(afterFirst.cells[4][4].adjacent).toBe(0);

    // Flagging an unrevealed cell blocks accidental reveal
    const unrev = afterFirst.cells
      .flat()
      .find((c) => !c.revealed && !c.mine)!;
    const flagged = toggleMineFlag(afterFirst, unrev.x, unrev.y);
    expect(flagged.cells[unrev.y][unrev.x].flagged).toBe(true);
    const blocked = revealMineCell(flagged, unrev.x, unrev.y);
    expect(blocked.cells[unrev.y][unrev.x].revealed).toBe(false);

    // Revealing all non-mine cells wins the game
    let cur = afterFirst;
    for (const c of cur.cells.flat()) {
      if (!c.mine && !cur.cells[c.y][c.x].revealed) {
        cur = revealMineCell(cur, c.x, c.y);
      }
    }
    expect(cur.status).toBe("won");
  });

  it("rolls Gacha plushies across R, SR, SSR, and UR tiers and judges Rhythm hits", () => {
    expect(rollGachaPrize(0.1, 0.2).rarity).toBe("R");
    expect(rollGachaPrize(0.55, 0.2).rarity).toBe("SR");
    expect(rollGachaPrize(0.82, 0.5).rarity).toBe("SSR");
    expect(rollGachaPrize(0.97, 0.5).rarity).toBe("UR");

    expect(judgeRhythmHit(30)).toBe("perfect");
    expect(judgeRhythmHit(100)).toBe("great");
    expect(judgeRhythmHit(160)).toBe("good");
    expect(judgeRhythmHit(240)).toBe("miss");
    expect(RHYTHM_TRACKS).toHaveLength(3);
    expect(RHYTHM_TRACKS[2].notes.length).toBe(60);
  });
});
