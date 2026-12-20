import { describe, expect, it } from "vitest";

import {
  buildPublicCheckpointShortPath,
  buildShortSpecSlug,
  isCheckpointAssignment,
  parseCourseSessionAlias,
} from "./assignment-utils";
import {
  buildSignedSpecShortPath,
  createSpecShareToken,
  verifySpecShareToken,
} from "./checkpoint-data";

describe("checkpoint-data & short spec link helpers", () => {
  it("nhận diện đúng đề bài checkpoint lớp CSA / PTB", () => {
    expect(isCheckpointAssignment("[CSA - Checkpoints] Buổi 5 Đề bài")).toBe(
      true
    );
    expect(
      isCheckpointAssignment("[PTB - Checkpoint] Kiểm tra định kì 1")
    ).toBe(true);
    expect(isCheckpointAssignment("[PTB - Homework] Buổi 01")).toBe(false);
  });

  it("tạo mã rút gọn ngắn nhất có thể để học viên gõ tay lên Chrome", () => {
    expect(buildShortSpecSlug("PTB", 5)).toBe("ptb5");
    expect(buildShortSpecSlug("CSA", 10)).toBe("csa10");
    expect(buildShortSpecSlug("C4K", 5)).toBe("c4k-5");
    expect(buildPublicCheckpointShortPath("PTB", 5)).toBe("/d/ptb5");
    expect(buildPublicCheckpointShortPath("PTB", 5, "uuid-1", 1)).toBe(
      "/d/ptb5/1"
    );
  });

  it("phân tích chính xác cả buổi 1 chữ số, 2 chữ số và mã khóa chứa số", () => {
    expect(parseCourseSessionAlias("ptb5")).toEqual({
      courseCode: "ptb",
      sessionNumber: 5,
    });
    expect(parseCourseSessionAlias("PTB10")).toEqual({
      courseCode: "ptb",
      sessionNumber: 10,
    });
    expect(parseCourseSessionAlias("csa14")).toEqual({
      courseCode: "csa",
      sessionNumber: 14,
    });
    expect(parseCourseSessionAlias("c4k-5")).toEqual({
      courseCode: "c4k",
      sessionNumber: 5,
    });
    expect(parseCourseSessionAlias("c4k-12")).toEqual({
      courseCode: "c4k",
      sessionNumber: 12,
    });
    expect(parseCourseSessionAlias("csa-buoi-9")).toEqual({
      courseCode: "csa",
      sessionNumber: 9,
    });
  });

  it("sinh link ngắn không cần token cho Checkpoint và link chữ ký 6 ký tự dễ gõ cho bài tập thường", () => {
    const id = "adc49ec9-7057-47e6-894e-9efc8e0bea39";
    expect(
      buildSignedSpecShortPath({
        assignmentId: id,
        courseCode: "PTB",
        sessionNumber: 5,
        isCheckpoint: true,
      })
    ).toBe("/d/ptb5");

    const token = createSpecShareToken(id);
    expect(token).toHaveLength(6);
    // Không chứa các ký tự dễ nhìn nhầm 0, o, 1, l, i
    expect(token).not.toMatch(/[0o1li]/);
    expect(verifySpecShareToken(id, token)).toBe(true);
    expect(verifySpecShareToken(id, "zzzzzz")).toBe(false);

    const hwShort = buildSignedSpecShortPath({
      assignmentId: id,
      courseCode: "PTB",
      sessionNumber: 1,
      isCheckpoint: false,
    });
    expect(hwShort).toBe(`/d/ptb1.${token}`);

    const hwAttShort = buildSignedSpecShortPath({
      assignmentId: id,
      courseCode: "PTB",
      sessionNumber: 1,
      isCheckpoint: false,
      fileIndex: 1,
    });
    expect(hwAttShort).toBe(`/d/ptb1.${token}/1`);
  });
});
