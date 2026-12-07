import { describe, expect, it } from "vitest";

import {
  PRODUCT_TUTORIAL_CHAPTERS,
  findActiveTutorialChapter,
  formatTutorialTimestamp,
} from "./product-tutorial";

describe("formatTutorialTimestamp", () => {
  it("should format seconds into zero-padded mm:ss", () => {
    expect(formatTutorialTimestamp(0)).toBe("00:00");
    expect(formatTutorialTimestamp(10.86)).toBe("00:10");
    expect(formatTutorialTimestamp(152.52)).toBe("02:32");
    expect(formatTutorialTimestamp(314.27)).toBe("05:14");
  });

  it("should clamp negative or NaN values safely to 00:00", () => {
    expect(formatTutorialTimestamp(-5)).toBe("00:00");
    expect(formatTutorialTimestamp(Number.NaN)).toBe("00:00");
  });
});

describe("findActiveTutorialChapter", () => {
  it("should return null during intro and outro sections", () => {
    expect(findActiveTutorialChapter(4)).toBeNull();
    expect(findActiveTutorialChapter(300)).toBeNull();
  });

  it("should identify each chapter accurately by playback position", () => {
    expect(findActiveTutorialChapter(12)?.index).toBe(1);
    expect(findActiveTutorialChapter(155)?.index).toBe(5);
    expect(findActiveTutorialChapter(260)?.index).toBe(7);
  });

  it("should have strictly contiguous increasing chapter ranges", () => {
    expect(PRODUCT_TUTORIAL_CHAPTERS).toHaveLength(7);
    for (let i = 0; i < PRODUCT_TUTORIAL_CHAPTERS.length; i++) {
      const ch = PRODUCT_TUTORIAL_CHAPTERS[i];
      expect(ch.endSeconds).toBeGreaterThan(ch.startSeconds);
      if (i > 0) {
        expect(ch.startSeconds).toBeGreaterThanOrEqual(
          PRODUCT_TUTORIAL_CHAPTERS[i - 1].endSeconds
        );
      }
    }
  });
});
