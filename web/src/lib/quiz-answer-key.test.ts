import { describe, expect, it } from "vitest";

import { parseQuizAnswerKey, quizAnswerKeyToMap } from "./quiz-answer-key";

describe("parseQuizAnswerKey", () => {
  it("should treat an empty input as clearing the key", () => {
    expect(parseQuizAnswerKey("  ")).toEqual({ ok: true, key: null });
    expect(parseQuizAnswerKey(null)).toEqual({ ok: true, key: null });
  });

  it("should normalize the common numbered formats", () => {
    const expected = { ok: true, key: "1B 2A 3C" };
    expect(parseQuizAnswerKey("1B 2A 3C")).toEqual(expected);
    expect(parseQuizAnswerKey("1-b, 2-a, 3-c")).toEqual(expected);
    expect(parseQuizAnswerKey("Câu 1: B\nCâu 2: A\nCâu 3: C")).toEqual(expected);
    expect(parseQuizAnswerKey("3. C\n1. B\n2. A")).toEqual(expected);
    expect(parseQuizAnswerKey("1B2A3C")).toEqual(expected);
  });

  it("should number a bare sequence of letters from question 1", () => {
    expect(parseQuizAnswerKey("BACD")).toEqual({ ok: true, key: "1B 2A 3C 4D" });
    expect(parseQuizAnswerKey("B, A, C, D")).toEqual({ ok: true, key: "1B 2A 3C 4D" });
  });

  it("should keep questions with several correct options", () => {
    expect(parseQuizAnswerKey("1 A,C 2B")).toEqual({ ok: true, key: "1AC 2B" });
  });

  it("should reject duplicates, out-of-range numbers and stray text", () => {
    expect(parseQuizAnswerKey("1A 1B").ok).toBe(false);
    expect(parseQuizAnswerKey("0A").ok).toBe(false);
    expect(parseQuizAnswerKey("1A 2Z").ok).toBe(false);
    expect(parseQuizAnswerKey("đáp án là 1A").ok).toBe(false);
  });
});

describe("quizAnswerKeyToMap", () => {
  it("should read the normalized key back into a question map", () => {
    const map = quizAnswerKeyToMap("1B 2AC 10D");
    expect([...map.entries()]).toEqual([
      [1, "B"],
      [2, "AC"],
      [10, "D"],
    ]);
  });
});
