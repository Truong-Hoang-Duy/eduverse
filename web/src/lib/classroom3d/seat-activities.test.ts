import { describe, expect, it } from "vitest";

import {
  LIBRARY_BOOKS,
  LOUNGE_RIDDLES,
  ROBOT_LAB_LEVELS,
  getSeatActivity,
  simulateRobotProgram,
} from "./seat-activities";

describe("classroom3d seat activities", () => {
  it("maps every non-desk seat prefix to its tailored interactive activity", () => {
    expect(getSeatActivity(null)).toBeNull();
    expect(getSeatActivity("seat-desk-1")).toBeNull();

    expect(getSeatActivity("seat-lib-1")?.kind).toBe("library_book");
    expect(getSeatActivity("seat-lib-armchair-2")?.kind).toBe("library_book");
    expect(getSeatActivity("seat-lab-3")?.kind).toBe("ai_lab_console");

    const cafe = getSeatActivity("seat-cafe-g3-2");
    expect(cafe?.kind).toBe("cafe_group");
    expect(cafe?.groupNumber).toBe(3);

    expect(getSeatActivity("seat-theater-podium")?.kind).toBe("theater_podium");
    expect(getSeatActivity("seat-theater-r2-4")?.kind).toBe("theater_audience");
    expect(getSeatActivity("seat-roof-5")?.kind).toBe("rooftop_zen");
    expect(getSeatActivity("seat-park-picnic-1")?.kind).toBe("park_picnic");
    expect(getSeatActivity("seat-pool-lounge-2")?.kind).toBe("pool_resort");
    expect(getSeatActivity("seat-sofa-2")?.kind).toBe("playground_lounge");
    expect(getSeatActivity("seat-teacher")?.kind).toBe("teacher_desk");
  });

  it("simulates Robot AI Lab programs accurately (reach target vs crash)", () => {
    const level1 = ROBOT_LAB_LEVELS[0];
    const win = simulateRobotProgram(level1, ["FWD", "FWD", "FWD", "FWD"]);
    expect(win.reachedTarget).toBe(true);
    expect(win.crashed).toBe(false);

    const crashWall = simulateRobotProgram(level1, ["LEFT", "FWD", "FWD", "FWD"]);
    expect(crashWall.reachedTarget).toBe(false);
    expect(crashWall.crashed).toBe(true);
  });

  it("ships complete library books and lounge riddles with valid answers", () => {
    expect(LIBRARY_BOOKS.length).toBeGreaterThanOrEqual(4);
    for (const book of LIBRARY_BOOKS) {
      expect(book.pages.length).toBeGreaterThanOrEqual(2);
      expect(book.quiz.options[book.quiz.correctIndex]).toBeTruthy();
    }
    expect(LOUNGE_RIDDLES.length).toBeGreaterThanOrEqual(4);
  });
});
