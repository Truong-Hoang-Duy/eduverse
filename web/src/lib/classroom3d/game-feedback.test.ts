import { describe, expect, it } from "vitest";

import {
  FALLBACK_FEEDBACK_ADMIN_KEY,
  FALLBACK_FEEDBACK_ITEMS_KEY,
  type Room3DFeedbackItem,
  buildTeacherFeedbackImprovementSummary,
  computeRoom3DFeedbackStats,
  parseFallbackFeedbackEntries,
  parseTeacherFeedbackAdminMap,
  validateRoom3DFeedbackInput,
} from "./game-feedback";

describe("room3d game feedback validation, stats, fallback & teacher summary", () => {
  it("validates feedback length, rating clamping, category and educational content moderation", () => {
    expect(
      validateRoom3DFeedbackInput({
        content: "ab",
        rating: 5,
        category: "idea",
      }).ok
    ).toBe(false);

    expect(
      validateRoom3DFeedbackInput({
        content: "game ngu vcl",
        rating: 1,
        category: "other",
      }).ok
    ).toBe(false);

    const valid = validateRoom3DFeedbackInput({
      content: "  Thầy ơi thêm cá voi xanh với cần câu sấm sét nữa ạ!  ",
      rating: 9,
      category: "fishing_ocean",
      contextBadge: "⚓ Bến Du Thuyền · ✨ Cao HD",
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.cleanRating).toBe(5);
      expect(valid.cleanCategory).toBe("fishing_ocean");
      expect(valid.cleanContent).toBe(
        "Thầy ơi thêm cá voi xanh với cần câu sấm sét nữa ạ!"
      );
      expect(valid.cleanContextBadge).toBe("⚓ Bến Du Thuyền · ✨ Cao HD");
    }
  });

  it("parses fallback student entries and teacher status/note map safely from user_avatars.config", () => {
    const entries = parseFallbackFeedbackEntries({
      shirtColor: "#0EA5E9",
      [FALLBACK_FEEDBACK_ITEMS_KEY]: [
        {
          id: "fb-1",
          classId: "cls-1",
          authorRole: "student",
          category: "graphics",
          rating: 5,
          contextBadge: "Phố Ẩm Thực",
          content: "Sóng biển mới nhìn rất đẹp và mượt ạ!",
          createdAt: "2026-12-13T05:00:00.000Z",
        },
      ],
    });
    expect(entries).toHaveLength(1);
    expect(entries[0].category).toBe("graphics");

    const adminMap = parseTeacherFeedbackAdminMap({
      [FALLBACK_FEEDBACK_ADMIN_KEY]: {
        "fb-1": {
          status: "planned",
          teacherNote: "Cảm ơn em, thầy sẽ thêm hiệu ứng hoàng hôn tuần tới!",
        },
      },
    });
    expect(adminMap["fb-1"]?.status).toBe("planned");
    expect(adminMap["fb-1"]?.teacherNote).toContain("hiệu ứng hoàng hôn");
  });

  it("computes accurate rating averages and generates grouped improvement brief for teacher", () => {
    const items: Room3DFeedbackItem[] = [
      {
        id: "1",
        classId: "cls-1",
        classCode: "CSA06",
        authorId: "u1",
        authorName: "Minh Khôi",
        authorRole: "student",
        category: "fishing_ocean",
        rating: 5,
        contextBadge: "🌊 Đại Dương Sâu",
        content: "Thêm giải đấu câu cá cuối tuần giữa các bạn trong lớp",
        status: "new",
        teacherNote: null,
        createdAt: "2026-12-13T05:10:00.000Z",
      },
      {
        id: "2",
        classId: "cls-1",
        classCode: "CSA06",
        authorId: "u2",
        authorName: "Nhật Huy",
        authorRole: "student",
        category: "bug",
        rating: 4,
        contextBadge: "🏬 TTTM Tầng 2",
        content: "Chỗ ghế rạp chiếu phim bấm E hơi xa",
        status: "planned",
        teacherNote: "Sẽ tăng bán kính bấm E lên 2.8m",
        createdAt: "2026-12-13T05:12:00.000Z",
      },
      {
        id: "3",
        classId: "cls-1",
        classCode: "CSA06",
        authorId: "u3",
        authorName: "Gia Phúc",
        authorRole: "student",
        category: "idea",
        rating: 5,
        contextBadge: null,
        content: "Đã có cần câu phím 1 rồi thích lắm thầy",
        status: "done",
        teacherNote: null,
        createdAt: "2026-12-13T05:15:00.000Z",
      },
    ];

    const stats = computeRoom3DFeedbackStats(items);
    expect(stats.totalCount).toBe(3);
    expect(stats.newCount).toBe(1);
    expect(stats.plannedCount).toBe(1);
    expect(stats.doneCount).toBe(1);
    expect(stats.averageRating).toBe(4.7);

    const summary = buildTeacherFeedbackImprovementSummary(items, "Lớp CSA06");
    expect(summary).toContain("Lớp CSA06");
    expect(summary).toContain("CÂU CÁ & BIỂN ĐẢO (1)");
    expect(summary).toContain("BÁO LỖI / KẸT MAP (1)");
    // Item 3 is already 'done', so actionable brief focuses on 'new' & 'planned'
    expect(summary).not.toContain("Gia Phúc");
  });
});
