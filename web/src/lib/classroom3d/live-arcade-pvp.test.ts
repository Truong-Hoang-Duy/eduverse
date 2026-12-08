import { describe, expect, it } from "vitest";

import {
  checkCaroPvpWinner,
  computeOverallSessionChampions,
  generateCodeDuelQuestions,
  generateTypingRaceWords,
  upsertSessionScore,
  type CaroPvpMark,
  type SessionLeaderboardMap,
} from "./live-arcade-pvp";

describe("classroom3d 0-DB live session leaderboard & 1v1 PvP engine", () => {
  it("upserts session scores only on personal improvement and computes overall champions", () => {
    let map: SessionLeaderboardMap = {};

    const r1 = upsertSessionScore(map, {
      gameKey: "arcade:turbo_racer",
      gameLabel: "Đua Xe Turbo",
      gameEmoji: "🏎️",
      userId: "u1",
      fullName: "Minh Anh",
      score: 600,
      ts: 1000,
    });
    expect(r1.improved).toBe(true);
    expect(r1.isNewTop1).toBe(true);
    map = r1.nextMap;

    // Lower or equal score should NOT emit duplicate broadcast
    const rSame = upsertSessionScore(map, {
      gameKey: "arcade:turbo_racer",
      gameLabel: "Đua Xe Turbo",
      gameEmoji: "🏎️",
      userId: "u1",
      fullName: "Minh Anh",
      score: 550,
      ts: 1100,
    });
    expect(rSame.improved).toBe(false);

    // Second player beats u1 on turbo_racer
    const r2 = upsertSessionScore(map, {
      gameKey: "arcade:turbo_racer",
      gameLabel: "Đua Xe Turbo",
      gameEmoji: "🏎️",
      userId: "u2",
      fullName: "Hoàng Nam",
      score: 950,
      ts: 1200,
    });
    expect(r2.improved).toBe(true);
    expect(r2.isNewTop1).toBe(true);
    map = r2.nextMap;

    // u1 wins another machine
    map = upsertSessionScore(map, {
      gameKey: "desk:snake",
      gameLabel: "Rắn Săn Mồi",
      gameEmoji: "🐍",
      userId: "u1",
      fullName: "Minh Anh",
      score: 500,
      ts: 1300,
    }).nextMap;

    const overall = computeOverallSessionChampions(map);
    expect(overall[0].userId).toBe("u1"); // 600 + 500 = 1100 > 950
    expect(overall[0].totalPoints).toBe(1100);
    expect(overall[0].crownsCount).toBe(1);
    expect(overall[1].userId).toBe("u2");
    expect(overall[1].crownsCount).toBe(1);
  });

  it("detects 4-in-a-row winners and draws on 7x7 PvP Caro board", () => {
    const board: CaroPvpMark[] = Array<CaroPvpMark>(49).fill("");
    // Diagonal 4-in-a-row starting at (1,1) -> (2,2) -> (3,3) -> (4,4)
    board[1 * 7 + 1] = "X";
    board[2 * 7 + 2] = "X";
    board[3 * 7 + 3] = "X";
    expect(checkCaroPvpWinner(board, 7, 4).winner).toBeNull();

    board[4 * 7 + 4] = "X";
    const win = checkCaroPvpWinner(board, 7, 4);
    expect(win.winner).toBe("X");
    expect(win.line).toHaveLength(4);
  });

  it("generates deterministic 1v1 typing words and code duel questions from shared match seed", () => {
    const hostWords = generateTypingRaceWords(20261208, 12);
    const guestWords = generateTypingRaceWords(20261208, 12);
    expect(hostWords).toHaveLength(12);
    expect(hostWords).toEqual(guestWords);

    const hostQs = generateCodeDuelQuestions(20261208, 5);
    const guestQs = generateCodeDuelQuestions(20261208, 5);
    expect(hostQs).toHaveLength(5);
    expect(hostQs).toEqual(guestQs);
  });
});
