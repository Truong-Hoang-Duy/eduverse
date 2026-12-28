/**
 * Thang điểm Demo (buổi 14) theo TỪNG KHÓA — đọc thẳng từ cấu hình
 * `courseProcess.finalSession.demoScore` của MindX LMS ngày 2026-12-28
 * (yêu cầu user: chia điểm Demo theo đúng thang từng khóa để điền khớp LMS).
 *
 * Mọi khóa "Demo2024" đều có 5 tiêu chí cố định, tổng 5 điểm, chỉ khác điểm tối
 * đa từng tiêu chí. Khóa Basic Hackathon (CSB, PTB) chỉ có 1 ô "Điểm Hackathon"
 * (5 điểm): CodeLuma vẫn giữ 5 tiêu chí nội bộ, ô LMS nhận TỔNG demo.
 * Khóa không nhận ra → thang CSI (thang cũ của app, giữ hành vi trước đây).
 */

export const DEMO_CRITERION_KEYS = [
  "computational_thinking",
  "creative_thinking",
  "communication",
  "problem_solving",
  "computer_skills",
] as const;

export type DemoCriterionKey = (typeof DEMO_CRITERION_KEYS)[number];

export const DEMO_CRITERION_NAMES: Record<DemoCriterionKey, string> = {
  computational_thinking: "Tư duy máy tính, tư duy thuật toán",
  creative_thinking: "Tư duy sáng tạo",
  communication: "Kỹ năng giao tiếp, hợp tác",
  problem_solving: "Giải quyết vấn đề",
  computer_skills: "Kỹ năng sử dụng máy tính",
};

export interface DemoRubric {
  /** Mã khóa LMS, VD "CSA". */
  code: string;
  /** Tên mục điểm trên LMS, VD "Demo2024 | CSA". */
  areaName: string;
  /** `hackathon`: LMS chỉ có 1 ô tổng 5 điểm thay cho 5 tiêu chí. */
  kind: "criteria" | "hackathon";
  maxScores: Record<DemoCriterionKey, number>;
}

function rubric(
  code: string,
  areaName: string,
  [ct, cr, co, ps, cs]: [number, number, number, number, number],
  kind: DemoRubric["kind"] = "criteria"
): DemoRubric {
  return {
    code,
    areaName,
    kind,
    maxScores: {
      computational_thinking: ct,
      creative_thinking: cr,
      communication: co,
      problem_solving: ps,
      computer_skills: cs,
    },
  };
}

const CSI = rubric("CSI", "Demo2024 | CSI", [2, 0.5, 1, 1, 0.5]);
const HACKATHON_WEIGHTS: [number, number, number, number, number] = [2, 0.5, 1, 1, 0.5];
const DEMO_CODING_WEIGHTS: [number, number, number, number, number] = [1, 1, 1, 1, 1];

/** Thang mặc định (thang CSI) cho khóa không nhận ra. */
export const DEFAULT_DEMO_RUBRIC: DemoRubric = CSI;

export const DEMO_RUBRICS: Record<string, DemoRubric> = {
  CSA: rubric("CSA", "Demo2024 | CSA", [2, 0.5, 1, 0.75, 0.75]),
  CSI,
  JSB: rubric("JSB", "Demo2024 | JSB", [1.5, 1, 0.5, 1, 1]),
  JSA: rubric("JSA", "Demo2024 | JSA", [1.5, 1, 0.5, 1, 1]),
  JSI: rubric("JSI", "Demo2024 | JSI", [1.75, 1, 0.5, 0.75, 1]),
  PTA: rubric("PTA", "Demo2024 | PTA", [1.5, 1, 0.5, 1, 1]),
  PTI: rubric("PTI", "Demo2024 | PTI", [2, 1, 0.5, 1, 0.5]),
  SI: rubric("SI", "Demo2024 | Scratch 2024", [2.5, 0.5, 0.5, 0.5, 1]),
  GI: rubric("GI", "[ĐNL2024] DemoCoding", DEMO_CODING_WEIGHTS),
  NG: rubric("NG", "[ĐNL2024] DemoCoding", DEMO_CODING_WEIGHTS),
  CSB: rubric("CSB", "Điểm bài Hackathon", HACKATHON_WEIGHTS, "hackathon"),
  PTB: rubric("PTB", "Điểm bài Hackathon", HACKATHON_WEIGHTS, "hackathon"),
};

/** Điểm tối đa LỚN NHẤT của mỗi tiêu chí qua mọi khóa — để đọc dữ liệu đã lưu
 * khi chưa biết khóa mà không cắt mất điểm hợp lệ (VD CSA 0.75 > CSI 0.5). */
export const DEMO_KEY_MAX_ANY: Record<DemoCriterionKey, number> = Object.fromEntries(
  DEMO_CRITERION_KEYS.map((k) => [
    k,
    Math.max(...Object.values(DEMO_RUBRICS).map((r) => r.maxScores[k])),
  ])
) as Record<DemoCriterionKey, number>;

function codeFromName(courseName: string): string | null {
  const n = courseName.toLowerCase();
  const level = /intensive|chuyên sâu/.test(n)
    ? "I"
    : /advance|nâng cao/.test(n)
      ? "A"
      : /basic|cơ bản/.test(n)
        ? "B"
        : null;
  if (/next\s*gen/.test(n)) return "NG";
  if (/computer scien|khoa học máy tính/.test(n)) return level ? `CS${level}` : null;
  if (/web/.test(n)) return level ? `JS${level}` : null;
  if (/app producer|\bapp\b/.test(n)) return level ? `PT${level}` : null;
  if (/scratch/.test(n)) return level ? `S${level}` : null;
  if (/game/.test(n)) return level ? `G${level}` : null;
  return null;
}

/** "CSI04" → "CSI", "PTB36" → "PTB", "BH-C4K-PTB36-ONL" → "PTB". */
function codeFromClassCode(classCode: string): string | null {
  const parts = classCode.toUpperCase().split(/[^A-Z0-9]+/);
  for (const part of parts) {
    const m = part.match(/^([A-Z]{2,3})\d/);
    if (m && DEMO_RUBRICS[m[1]]) return m[1];
  }
  return null;
}

/** Chọn thang Demo của lớp: mã khóa → tiền tố mã lớp → tên khóa → thang CSI. */
export function resolveDemoRubric(input: {
  courseCode?: string | null;
  classCode?: string | null;
  courseName?: string | null;
}): DemoRubric {
  const code = input.courseCode?.trim().toUpperCase();
  if (code && DEMO_RUBRICS[code]) return DEMO_RUBRICS[code];
  const fromClass = input.classCode ? codeFromClassCode(input.classCode) : null;
  if (fromClass) return DEMO_RUBRICS[fromClass];
  const fromName = input.courseName ? codeFromName(input.courseName) : null;
  if (fromName && DEMO_RUBRICS[fromName]) return DEMO_RUBRICS[fromName];
  return DEFAULT_DEMO_RUBRIC;
}

/** "Giải quyết vấn đề (0.75 điểm)" — nhãn hiển thị đúng như LMS. */
export function demoCriterionLabel(rubric: DemoRubric, key: DemoCriterionKey): string {
  return `${DEMO_CRITERION_NAMES[key]} (${rubric.maxScores[key]} điểm)`;
}
