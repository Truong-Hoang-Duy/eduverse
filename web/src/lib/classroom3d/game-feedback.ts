import {
  EDUCATIONAL_MODERATION_WARNING,
  checkEducationalContent,
} from "@/lib/content-moderation";

export type Room3DFeedbackCategory =
  | "idea"
  | "fishing_ocean"
  | "minigame"
  | "graphics"
  | "bug"
  | "other";

export type Room3DFeedbackStatus = "new" | "planned" | "done";

export interface Room3DFeedbackCategoryMeta {
  id: Room3DFeedbackCategory;
  emoji: string;
  label: string;
  placeholder: string;
}

export const ROOM3D_FEEDBACK_CATEGORIES: Room3DFeedbackCategoryMeta[] = [
  {
    id: "idea",
    emoji: "💡",
    label: "Ý tưởng mới",
    placeholder:
      "Ví dụ: Em muốn có thêm cửa hàng thú cưng, xe cứu hỏa, hoặc nhiệm vụ săn kho báu...",
  },
  {
    id: "fishing_ocean",
    emoji: "🎣",
    label: "Câu cá & Biển đảo",
    placeholder:
      "Ví dụ: Thêm loài cá mới, chỉnh độ khó thanh kéo cá, thêm mồi hoặc thuyền câu...",
  },
  {
    id: "minigame",
    emoji: "🎮",
    label: "Mini-Game & Xe cộ",
    placeholder:
      "Ví dụ: Góp ý cho đua xe F1, cầu kính thuật toán, bóng đá hoặc máy game Arcade...",
  },
  {
    id: "graphics",
    emoji: "✨",
    label: "Đồ họa & FPS",
    placeholder:
      "Ví dụ: Màu sắc buổi hoàng hôn, độ mượt trên máy của em, hiệu ứng sóng biển...",
  },
  {
    id: "bug",
    emoji: "🐛",
    label: "Báo lỗi / Kẹt map",
    placeholder:
      "Ví dụ: Em bị vướng cửa ở khu vực nào, nút nào bấm chưa ăn...",
  },
  {
    id: "other",
    emoji: "💬",
    label: "Góp ý khác",
    placeholder: "Chia sẻ bất kỳ cảm nhận hoặc mong muốn nào của em với thầy nhé...",
  },
];

export const ROOM3D_FEEDBACK_CATEGORY_BY_ID: Record<
  Room3DFeedbackCategory,
  Room3DFeedbackCategoryMeta
> = Object.fromEntries(
  ROOM3D_FEEDBACK_CATEGORIES.map((c) => [c.id, c])
) as Record<Room3DFeedbackCategory, Room3DFeedbackCategoryMeta>;

export const ROOM3D_FEEDBACK_STATUS_META: Record<
  Room3DFeedbackStatus,
  {
    id: Room3DFeedbackStatus;
    label: string;
    studentLabel: string;
    badgeClass: string;
  }
> = {
  new: {
    id: "new",
    label: "Mới gửi",
    studentLabel: "Đã gửi thầy",
    badgeClass: "border-amber-400/45 bg-amber-500/20 text-amber-200",
  },
  planned: {
    id: "planned",
    label: "Ghi nhận làm",
    studentLabel: "Thầy đã ghi nhận cải tiến",
    badgeClass: "border-cyan-400/45 bg-cyan-500/20 text-cyan-200",
  },
  done: {
    id: "done",
    label: "Đã cải tiến",
    studentLabel: "Đã nâng cấp xong!",
    badgeClass: "border-emerald-400/45 bg-emerald-500/20 text-emerald-200",
  },
};

export interface Room3DFeedbackItem {
  id: string;
  classId: string;
  classCode: string;
  authorId: string;
  authorName: string;
  authorRole: "teacher" | "student";
  category: Room3DFeedbackCategory;
  rating: number; // 1..5
  contextBadge: string | null;
  content: string;
  status: Room3DFeedbackStatus;
  teacherNote: string | null;
  createdAt: string;
}

export interface Room3DFeedbackStats {
  totalCount: number;
  newCount: number;
  plannedCount: number;
  doneCount: number;
  averageRating: number;
}

export const FALLBACK_FEEDBACK_ITEMS_KEY = "room3dFeedbackItems";
export const FALLBACK_FEEDBACK_ADMIN_KEY = "room3dFeedbackAdmin";
export const MAX_FALLBACK_FEEDBACKS_PER_USER = 25;

export interface FallbackStoredFeedbackEntry {
  id: string;
  classId: string;
  authorRole: "teacher" | "student";
  category: Room3DFeedbackCategory;
  rating: number;
  contextBadge: string | null;
  content: string;
  createdAt: string;
}

export interface TeacherFeedbackAdminRecord {
  status?: Room3DFeedbackStatus;
  teacherNote?: string | null;
  deleted?: boolean;
}

export type TeacherFeedbackAdminMap = Record<string, TeacherFeedbackAdminRecord>;

export function isValidFeedbackCategory(
  val: unknown
): val is Room3DFeedbackCategory {
  return typeof val === "string" && val in ROOM3D_FEEDBACK_CATEGORY_BY_ID;
}

export function isValidFeedbackStatus(val: unknown): val is Room3DFeedbackStatus {
  return val === "new" || val === "planned" || val === "done";
}

export function validateRoom3DFeedbackInput(params: {
  content: string;
  rating: number;
  category: unknown;
  contextBadge?: string | null;
}):
  | {
      ok: true;
      cleanContent: string;
      cleanRating: number;
      cleanCategory: Room3DFeedbackCategory;
      cleanContextBadge: string | null;
    }
  | { ok: false; error: string } {
  const cleanContent = params.content.trim();
  if (cleanContent.length < 3) {
    return {
      ok: false,
      error: "Nội dung góp ý cần ít nhất 3 ký tự.",
    };
  }
  if (cleanContent.length > 800) {
    return {
      ok: false,
      error: "Nội dung góp ý tối đa 800 ký tự.",
    };
  }
  const mod = checkEducationalContent(cleanContent);
  if (!mod.isAppropriate) {
    return {
      ok: false,
      error: mod.message ?? EDUCATIONAL_MODERATION_WARNING,
    };
  }

  const cleanRating = Math.max(1, Math.min(5, Math.round(Number(params.rating) || 5)));
  const cleanCategory: Room3DFeedbackCategory = isValidFeedbackCategory(
    params.category
  )
    ? params.category
    : "idea";

  const rawBadge = params.contextBadge?.trim() ?? "";
  const cleanContextBadge = rawBadge ? rawBadge.slice(0, 150) : null;

  return {
    ok: true,
    cleanContent,
    cleanRating,
    cleanCategory,
    cleanContextBadge,
  };
}

export function computeRoom3DFeedbackStats(
  items: readonly Room3DFeedbackItem[]
): Room3DFeedbackStats {
  if (items.length === 0) {
    return {
      totalCount: 0,
      newCount: 0,
      plannedCount: 0,
      doneCount: 0,
      averageRating: 0,
    };
  }
  let ratingSum = 0;
  let newCount = 0;
  let plannedCount = 0;
  let doneCount = 0;

  for (const item of items) {
    ratingSum += item.rating;
    if (item.status === "new") newCount += 1;
    else if (item.status === "planned") plannedCount += 1;
    else doneCount += 1;
  }

  return {
    totalCount: items.length,
    newCount,
    plannedCount,
    doneCount,
    averageRating: Math.round((ratingSum / items.length) * 10) / 10,
  };
}

export function parseFallbackFeedbackEntries(
  rawConfig: unknown
): FallbackStoredFeedbackEntry[] {
  if (!rawConfig || typeof rawConfig !== "object" || Array.isArray(rawConfig)) {
    return [];
  }
  const list = (rawConfig as Record<string, unknown>)[FALLBACK_FEEDBACK_ITEMS_KEY];
  if (!Array.isArray(list)) return [];

  const result: FallbackStoredFeedbackEntry[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Partial<FallbackStoredFeedbackEntry>;
    if (
      typeof obj.id === "string" &&
      typeof obj.classId === "string" &&
      typeof obj.content === "string" &&
      obj.content.trim().length >= 3
    ) {
      result.push({
        id: obj.id,
        classId: obj.classId,
        authorRole: obj.authorRole === "teacher" ? "teacher" : "student",
        category: isValidFeedbackCategory(obj.category) ? obj.category : "idea",
        rating: Math.max(1, Math.min(5, Math.round(Number(obj.rating) || 5))),
        contextBadge:
          typeof obj.contextBadge === "string" ? obj.contextBadge : null,
        content: obj.content.trim().slice(0, 800),
        createdAt:
          typeof obj.createdAt === "string"
            ? obj.createdAt
            : new Date().toISOString(),
      });
    }
  }
  return result;
}

export function parseTeacherFeedbackAdminMap(
  rawTeacherConfig: unknown
): TeacherFeedbackAdminMap {
  if (
    !rawTeacherConfig ||
    typeof rawTeacherConfig !== "object" ||
    Array.isArray(rawTeacherConfig)
  ) {
    return {};
  }
  const rawMap = (rawTeacherConfig as Record<string, unknown>)[
    FALLBACK_FEEDBACK_ADMIN_KEY
  ];
  if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) {
    return {};
  }
  const out: TeacherFeedbackAdminMap = {};
  for (const [id, val] of Object.entries(rawMap as Record<string, unknown>)) {
    if (!val || typeof val !== "object") continue;
    const rec = val as Partial<TeacherFeedbackAdminRecord>;
    out[id] = {
      status: isValidFeedbackStatus(rec.status) ? rec.status : "new",
      teacherNote:
        typeof rec.teacherNote === "string" && rec.teacherNote.trim().length > 0
          ? rec.teacherNote.trim().slice(0, 500)
          : null,
      deleted: rec.deleted === true,
    };
  }
  return out;
}

/**
 * Tổng hợp danh sách góp ý chưa hoàn thành (`Mới gửi` + `Ghi nhận làm`) thành bản tóm tắt
 * phân nhóm rõ ràng để Giáo viên xem lại hoặc Copy dán thẳng khi cần nâng cấp trò chơi.
 */
export function buildTeacherFeedbackImprovementSummary(
  items: readonly Room3DFeedbackItem[],
  scopeTitle: string
): string {
  const actionable = items.filter((i) => i.status !== "done");
  const targetList = actionable.length > 0 ? actionable : items;

  if (targetList.length === 0) {
    return `Chưa có góp ý nào cho ${scopeTitle}.`;
  }

  const stats = computeRoom3DFeedbackStats(items);
  const lines: string[] = [
    `📋 TỔNG HỢP GÓP Ý CẢI TIẾN PHÒNG 3D — ${scopeTitle}`,
    `Đánh giá TB: ${stats.averageRating}/5 ⭐ · Tổng: ${stats.totalCount} góp ý (Mới: ${stats.newCount}, Ghi nhận làm: ${stats.plannedCount}, Đã xong: ${stats.doneCount})`,
    "",
  ];

  for (const cat of ROOM3D_FEEDBACK_CATEGORIES) {
    const group = targetList.filter((i) => i.category === cat.id);
    if (group.length === 0) continue;
    lines.push(`${cat.emoji} ${cat.label.toUpperCase()} (${group.length}):`);
    for (const item of group) {
      const ctx = item.contextBadge ? ` [${item.contextBadge}]` : "";
      const clsTag = item.classCode ? `[${item.classCode}] ` : "";
      lines.push(
        `- ${clsTag}${item.authorName} (${item.rating}⭐)${ctx}: ${item.content}`
      );
      if (item.teacherNote) {
        lines.push(`  ↳ Ghi chú GV: ${item.teacherNote}`);
      }
    }
    lines.push("");
  }

  return lines.join("\n").trim();
}
