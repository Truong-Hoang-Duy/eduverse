// Đáp án trắc nghiệm của đề Checkpoint (`assignments.quiz_answer_key`).
//
// GV gõ theo bất kỳ kiểu nào quen tay — "1B 2A 3C", "1-B, 2-A", "1. B" từng dòng,
// hoặc dãy chữ liền "BACD..." — lưu về MỘT dạng chuẩn "1B 2A 3C" để AI đọc chắc
// chắn và để so sánh/hiển thị nhất quán. Hàm THUẦN, dùng chung server + client.

export const MAX_QUIZ_QUESTIONS = 50;
export const MAX_QUIZ_ANSWER_KEY_INPUT_LENGTH = 2000;

export type QuizAnswerKeyParse =
  | { ok: true; key: string | null }
  | { ok: false; error: string };

/** Map số câu → đáp án (A–F). Câu nhiều đáp án đúng ghi liền, VD "AC". */
export type QuizAnswerMap = Map<number, string>;

function formatKey(map: QuizAnswerMap): string {
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([q, ans]) => `${q}${ans}`)
    .join(" ");
}

/**
 * Chuẩn hóa chuỗi GV nhập. Rỗng → `{ ok: true, key: null }` (xóa đáp án).
 * Báo lỗi tiếng Việt khi lẫn ký tự lạ, trùng câu, hoặc đáp án ngoài A–F.
 */
export function parseQuizAnswerKey(raw: string | null | undefined): QuizAnswerKeyParse {
  const text = (raw ?? "").trim();
  if (!text) return { ok: true, key: null };
  if (text.length > MAX_QUIZ_ANSWER_KEY_INPUT_LENGTH) {
    return { ok: false, error: "Đáp án trắc nghiệm quá dài." };
  }
  const upper = text.toUpperCase();

  // Dạng dãy chữ liền "BACDB..." (có thể cách nhau bằng khoảng trắng/dấu phẩy).
  const compact = upper.replace(/[\s,;.|/-]+/g, "");
  if (/^[A-F]+$/.test(compact)) {
    if (compact.length > MAX_QUIZ_QUESTIONS) {
      return { ok: false, error: `Tối đa ${MAX_QUIZ_QUESTIONS} câu trắc nghiệm.` };
    }
    const map: QuizAnswerMap = new Map();
    [...compact].forEach((ch, i) => map.set(i + 1, ch));
    return { ok: true, key: formatKey(map) };
  }

  // Dạng có số câu: "1B", "1-B", "1. B", "Câu 1: B", "1 = A,C"...
  const pairRe = /(?:CÂU|CAU|C)?\s*(\d{1,2})\s*[).:=\-–]?\s*([A-F]+(?:\s*[,&+]\s*[A-F]+)*)(?![A-Z])/g;
  const map: QuizAnswerMap = new Map();
  let consumed = upper;
  for (const m of upper.matchAll(pairRe)) {
    const q = Number(m[1]);
    const ans = [...new Set(m[2].replace(/[^A-F]/g, ""))].sort().join("");
    if (q < 1 || q > MAX_QUIZ_QUESTIONS) {
      return { ok: false, error: `Số câu "${m[1]}" không hợp lệ (1–${MAX_QUIZ_QUESTIONS}).` };
    }
    if (map.has(q)) {
      return { ok: false, error: `Câu ${q} bị nhập hai lần.` };
    }
    map.set(q, ans);
    consumed = consumed.replace(m[0], " ");
  }
  if (map.size === 0 || /[A-Z0-9]/.test(consumed.replace(/CÂU|CAU/g, ""))) {
    return {
      ok: false,
      error: 'Không đọc được đáp án — hãy nhập dạng "1B 2A 3C ..." (A–F).',
    };
  }
  return { ok: true, key: formatKey(map) };
}

/** Đọc dạng chuẩn "1B 2A" thành map; chuỗi hỏng → map rỗng. */
export function quizAnswerKeyToMap(key: string | null | undefined): QuizAnswerMap {
  const map: QuizAnswerMap = new Map();
  const parsed = parseQuizAnswerKey(key);
  if (!parsed.ok || !parsed.key) return map;
  for (const token of parsed.key.split(" ")) {
    const m = token.match(/^(\d+)([A-F]+)$/);
    if (m) map.set(Number(m[1]), m[2]);
  }
  return map;
}
