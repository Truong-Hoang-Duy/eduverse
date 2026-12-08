import { describe, expect, it } from "vitest";

import {
  DESK_STATIONS,
  type CaroCell,
  createMemoryDeck,
  findCaroAiMove,
  findCaroWinner,
  generateSolvableMaze,
  getDeskNumberFromSeatId,
  getDeskStationBySeatId,
  has2048Moves,
  slide2048Grid,
} from "./desk-stations";
import { buildZoneLayout } from "./layout";

describe("classroom3d 16 unique computer desk stations", () => {
  it("exposes 16 distinct computer stations and provisions at least 16 desks for classes up to 14+ students", () => {
    expect(DESK_STATIONS).toHaveLength(16);
    const uniqueIds = new Set(DESK_STATIONS.map((s) => s.id));
    expect(uniqueIds.size).toBe(16);

    const smallClass = buildZoneLayout("classroom", 6, []);
    expect(smallClass.desks).toHaveLength(16);
    expect(new Set(smallClass.desks.map((d) => d.stationId)).size).toBe(16);

    const fullClass14 = buildZoneLayout("classroom", 14, []);
    expect(fullClass14.desks).toHaveLength(16);

    const largeClass18 = buildZoneLayout("classroom", 18, []);
    expect(largeClass18.desks).toHaveLength(20);

    expect(getDeskNumberFromSeatId("seat-desk-9")).toBe(9);
    expect(getDeskStationBySeatId("seat-desk-1").id).toBe("vscode");
    expect(getDeskStationBySeatId("seat-desk-2").id).toBe("snake");
    expect(getDeskStationBySeatId("seat-desk-9").id).toBe("tetris");
    expect(getDeskStationBySeatId("seat-desk-16").id).toBe("particles");
  });

  it("builds valid 16-card 8-pair memory decks", () => {
    const deck = createMemoryDeck(42);
    expect(deck).toHaveLength(16);
    const counts = new Map<string, number>();
    for (const c of deck) {
      counts.set(c.symbol, (counts.get(c.symbol) ?? 0) + 1);
    }
    expect(counts.size).toBe(8);
    for (const n of counts.values()) {
      expect(n).toBe(2);
    }
  });

  it("slides and merges 2048 tiles accurately and detects 2048 win", () => {
    const grid = [
      [2, 2, 4, 0],
      [1024, 1024, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
    const res = slide2048Grid(grid, "left");
    expect(res.moved).toBe(true);
    expect(res.grid[0]).toEqual([4, 4, 0, 0]);
    expect(res.grid[1]).toEqual([2048, 0, 0, 0]);
    expect(res.scoreDelta).toBe(2052);
    expect(res.won).toBe(true);
    expect(has2048Moves(res.grid)).toBe(true);
  });

  it("generates a 100% solvable maze from start to exit with 3 collectible stars", () => {
    const maze = generateSolvableMaze(13, 11, 2026);
    expect(maze.cols).toBe(13);
    expect(maze.rows).toBe(11);
    expect(maze.stars).toHaveLength(3);

    // BFS reachability check from start -> exit
    const visited = new Set<string>();
    const queue: [number, number][] = [[maze.start.x, maze.start.y]];
    visited.add(`${maze.start.x},${maze.start.y}`);
    let reachedExit = false;

    while (queue.length > 0) {
      const [x, y] = queue.shift()!;
      if (x === maze.exit.x && y === maze.exit.y) {
        reachedExit = true;
        break;
      }
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        const key = `${nx},${ny}`;
        if (
          nx >= 0 &&
          ny >= 0 &&
          nx < maze.cols &&
          ny < maze.rows &&
          maze.cells[ny][nx] === 0 &&
          !visited.has(key)
        ) {
          visited.add(key);
          queue.push([nx, ny]);
        }
      }
    }
    expect(reachedExit).toBe(true);
  });

  it("wins immediately or blocks immediate 4-in-a-row threats in Caro 5x5 AI", () => {
    // Player X has 3 in a row at row 0 cols 0,1,2 -> AI must block at col 3 (index 3)
    const threatBoard: CaroCell[] = Array(25).fill("");
    threatBoard[0] = "X";
    threatBoard[1] = "X";
    threatBoard[2] = "X";
    expect(findCaroAiMove(threatBoard, 5, 4)).toBe(3);

    // AI O has 3 in a row at row 2 cols 0,1,2 -> AI must take winning move at col 3 (index 13)
    const winBoard: CaroCell[] = Array(25).fill("");
    winBoard[0] = "X";
    winBoard[1] = "X";
    winBoard[2] = "X";
    winBoard[10] = "O";
    winBoard[11] = "O";
    winBoard[12] = "O";
    const move = findCaroAiMove(winBoard, 5, 4);
    expect(move).toBe(13);
    winBoard[move] = "O";
    expect(findCaroWinner(winBoard, 5, 4)?.winner).toBe("O");
  });
});
