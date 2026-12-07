import { describe, expect, it } from "vitest";

import {
  computeProjectReadiness,
  getCourseTrackTheme,
  getDailyCodingQuote,
} from "./course-theme";

describe("getCourseTrackTheme", () => {
  it("maps MindX roadmap domains consistently", () => {
    expect(getCourseTrackTheme("SB", "Scratch Basic").key).toBe("scratch");
    expect(getCourseTrackTheme("GMB", "GameMaker Basic").key).toBe("game");
    expect(getCourseTrackTheme("PTB", "Python App Basic").key).toBe("app");
    expect(getCourseTrackTheme("JSB", "Web Basic").key).toBe("web");
    expect(getCourseTrackTheme("CSA", "Computer Science Advance").key).toBe(
      "cs"
    );
    expect(getCourseTrackTheme("XYZ", "Custom Course").key).toBe("other");
  });
});

describe("getDailyCodingQuote", () => {
  it("returns a deterministic quote for the same date", () => {
    const d = new Date("2026-12-07T02:00:00Z");
    const a = getDailyCodingQuote(d);
    const b = getDailyCodingQuote(new Date("2026-12-07T15:00:00Z"));
    expect(a).toEqual(b);
    expect(a.text.length).toBeGreaterThan(10);
  });
});

describe("computeProjectReadiness", () => {
  it("computes 0% when empty and 100% when all showcase essentials exist", () => {
    const empty = computeProjectReadiness({
      name: "",
      description: "",
      featuresText: "",
      imageCount: 0,
      repoUrl: "",
      demoUrl: "",
    });
    expect(empty.percent).toBe(0);
    expect(empty.completedCount).toBe(0);

    const full = computeProjectReadiness({
      name: "Space Shooter",
      description: "Game bắn tàu vũ trụ viết bằng Python Pygame.",
      featuresText: "Bắn đạn\nTính điểm",
      imageCount: 2,
      repoUrl: "https://github.com/student/space-shooter",
      demoUrl: "",
    });
    expect(full.percent).toBe(100);
    expect(full.completedCount).toBe(5);
  });
});
