import { describe, expect, it } from "vitest";

import {
  collectSessionReviewDrafts,
  encodeStudentNoteWithGradingSummaryFallback,
  gradingSummaryStorageKey,
  mergeFinalEvaluationNote,
  mergeStudentNotes,
  observationsStorageKey,
  parseReviewDraftsMap,
  spckNotesStorageKey,
  splitStudentNoteAndGradingSummaryFallback,
  studentNoteStorageKey,
} from "./review-drafts";

function makeMemoryStorage(initial: Record<string, string>) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(k: string) {
      return map.get(k) ?? null;
    },
  };
}

describe("review-drafts", () => {
  it("collectSessionReviewDrafts chỉ gom đúng buổi được yêu cầu", () => {
    const sessionA = "11111111-1111-1111-1111-111111111111";
    const sessionB = "22222222-2222-2222-2222-222222222222";
    const student1 = "aaaa-1111";
    const student2 = "bbbb-2222";

    const storage = makeMemoryStorage({
      [spckNotesStorageKey(sessionA, student1)]: JSON.stringify([
        "Hoàn thành đúng tiến độ đề ra",
        "Cần hỗ trợ thêm để hoàn thiện sản phẩm",
      ]),
      [studentNoteStorageKey(sessionA, student1)]:
        "  Em đang hoàn thiện màn chơi 2  ",
      [observationsStorageKey(sessionA, student2)]: JSON.stringify([
        "Thái độ làm bài nghiêm túc, tập trung tốt",
      ]),
      [gradingSummaryStorageKey(sessionA, student2)]:
        "  Có website demo về định giá cho thẻ pokemon.  ",
      [studentNoteStorageKey(sessionA, student2)]: "   ",
      [spckNotesStorageKey(sessionB, student1)]: JSON.stringify([
        "Quan sát buổi khác",
      ]),
      [studentNoteStorageKey(sessionB, student1)]: "Ghi chú buổi khác",
      unrelated_key: "ignored",
    });

    expect(collectSessionReviewDrafts(sessionA, storage)).toEqual({
      [student1]: {
        spckNotes: [
          "Hoàn thành đúng tiến độ đề ra",
          "Cần hỗ trợ thêm để hoàn thiện sản phẩm",
        ],
        studentNote: "Em đang hoàn thiện màn chơi 2",
      },
      [student2]: {
        observations: ["Thái độ làm bài nghiêm túc, tập trung tốt"],
        gradingSummary: "Có website demo về định giá cho thẻ pokemon.",
      },
    });
  });

  it("parseReviewDraftsMap bỏ qua dữ liệu hỏng và loại trùng/khoảng trắng", () => {
    expect(parseReviewDraftsMap(null)).toEqual({});
    expect(parseReviewDraftsMap("")).toEqual({});
    expect(parseReviewDraftsMap("{not-json")).toEqual({});
    expect(parseReviewDraftsMap("[]")).toEqual({});

    const parsed = parseReviewDraftsMap(
      JSON.stringify({
        s1: {
          spckNotes: ["  Mục A ", "mục a", "Mục B", 123, ""],
          studentNote: "  Ghi chú riêng  ",
        },
        s2: {
          spckNotes: [],
          studentNote: "   ",
        },
        s3: "invalid",
      })
    );

    expect(parsed).toEqual({
      s1: {
        spckNotes: ["Mục A", "Mục B"],
        studentNote: "Ghi chú riêng",
      },
    });
  });

  it("mergeStudentNotes giữ ghi chú buổi hiện tại trước và không lặp lại nội dung cũ", () => {
    expect(mergeStudentNotes("", "")).toBe("");
    expect(mergeStudentNotes(null, "Em hay quên lưu file")).toBe(
      "Em hay quên lưu file"
    );
    expect(mergeStudentNotes("Em làm xong màn 2", null)).toBe(
      "Em làm xong màn 2"
    );
    expect(mergeStudentNotes("Em làm xong màn 2", "em làm xong màn 2")).toBe(
      "Em làm xong màn 2"
    );
    expect(
      mergeStudentNotes(
        "Em làm xong màn 2; Em tự vẽ nhân vật",
        "Em tự vẽ nhân vật; Em hay hỏi bài"
      )
    ).toBe("Em làm xong màn 2; Em tự vẽ nhân vật; Em hay hỏi bài");
    expect(
      mergeStudentNotes("Em tự vẽ nhân vật rất đẹp", "Em tự vẽ nhân vật")
    ).toBe("Em tự vẽ nhân vật rất đẹp");
  });

  it("đóng gói & giải mã fallback 0-downtime cho grading_summary trong student_note", () => {
    const summary =
      "Có website demo về định giá cho thẻ pokemon (tên pokemon, bộ phát hành, độ hiếm, phiên bản, ngôn ngữ, hệ, điểm thẩm định PSA Grade, năm phát hành, chỉ số HP).";
    const encodedBoth = encodeStudentNoteWithGradingSummaryFallback(
      "Thỉnh thoảng hơi vấp",
      summary
    );
    expect(splitStudentNoteAndGradingSummaryFallback(encodedBoth, null)).toEqual({
      studentNote: "Thỉnh thoảng hơi vấp",
      gradingSummary: summary,
    });

    // Chỉ có grading_summary (không có student_note)
    const encodedOnlySummary = encodeStudentNoteWithGradingSummaryFallback(
      "",
      summary
    );
    expect(
      splitStudentNoteAndGradingSummaryFallback(encodedOnlySummary, null)
    ).toEqual({
      studentNote: "",
      gradingSummary: summary,
    });

    // Khi giáo viên xóa trắng grading_summary rồi bấm Lưu -> gỡ sạch marker fallback
    const cleared = encodeStudentNoteWithGradingSummaryFallback(
      encodedBoth,
      "   "
    );
    expect(cleared).toBe("Thỉnh thoảng hơi vấp");
    expect(splitStudentNoteAndGradingSummaryFallback(cleared, null)).toEqual({
      studentNote: "Thỉnh thoảng hơi vấp",
      gradingSummary: "",
    });

    // Khi cột riêng `grading_summary` đã có dữ liệu -> ưu tiên cột riêng và vẫn tách sạch `student_note`
    expect(
      splitStudentNoteAndGradingSummaryFallback(encodedBoth, "Bản mới trên cột riêng")
    ).toEqual({
      studentNote: "Thỉnh thoảng hơi vấp",
      gradingSummary: "Bản mới trên cột riêng",
    });
  });

  it("mergeFinalEvaluationNote gộp không mất chữ và chống lặp khi gộp 2 ô cũ ở Buổi 5, 9, 14", () => {
    expect(mergeFinalEvaluationNote("", "")).toBe("");
    expect(mergeFinalEvaluationNote("THỰC HÀNH: 85/100", "")).toBe(
      "THỰC HÀNH: 85/100"
    );
    expect(mergeFinalEvaluationNote("", "Thỉnh thoảng hơi vấp")).toBe(
      "Thỉnh thoảng hơi vấp"
    );
    expect(
      mergeFinalEvaluationNote(
        "Có website demo về định giá cho thẻ pokemon.",
        "Thỉnh thoảng hơi vấp"
      )
    ).toBe("Có website demo về định giá cho thẻ pokemon.\nThỉnh thoảng hơi vấp");
    expect(
      mergeFinalEvaluationNote(
        "Có website demo.\nThỉnh thoảng hơi vấp",
        "thỉnh thoảng hơi vấp"
      )
    ).toBe("Có website demo.\nThỉnh thoảng hơi vấp");
  });
});
