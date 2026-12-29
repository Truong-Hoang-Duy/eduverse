export interface ZaloTemplateValues {
  classCode: string;
  sessionLabel: string;
  summary: string;
  comment: string;
  /** Điểm cần nâng cấp; rỗng khi buổi học không có mảnh này. */
  feedback?: string;
}

const FEEDBACK = "{gop_y}";
const OTHER_PLACEHOLDER_RE = /\{(?:ten_lop|buoi|tom_tat|loi_nhan)\}/;

/** Bỏ đoạn chứa `{gop_y}` (cả tiêu đề của nó) để tin không còn tiêu đề trống.
 *  Đoạn có lẫn placeholder khác thì chỉ bỏ đúng dòng chứa `{gop_y}`. */
function removeFeedbackBlock(template: string): string {
  // Chỉ số chẵn là đoạn, chỉ số lẻ là khoảng trống giữa hai đoạn.
  const parts = template.split(/(\r?\n(?:[ \t]*\r?\n)+)/);
  let result = "";
  for (let i = 0; i < parts.length; i += 2) {
    let block = parts[i];
    if (block.includes(FEEDBACK)) {
      if (!OTHER_PLACEHOLDER_RE.test(block)) continue;
      block = block
        .split("\n")
        .filter((line) => !line.includes(FEEDBACK))
        .join("\n");
    }
    result += (result ? parts[i - 1] : "") + block;
  }
  return result;
}

/** Ghép nội dung vào mẫu tin Zalo; phần chữ của GV giữ nguyên văn. */
export function fillZaloTemplate(
  template: string,
  values: ZaloTemplateValues
): string {
  const feedback = values.feedback?.trim() ?? "";
  let text = template;

  if (!feedback) {
    if (text.includes(FEEDBACK)) text = removeFeedbackBlock(text);
  } else if (!text.includes(FEEDBACK)) {
    // Mẫu cũ chưa có {gop_y}: thêm dòng riêng, cùng kiểu với dòng {loi_nhan}.
    text = text.replace(/^([-•][ \t]+.*\{loi_nhan\})/m, `$1\n- ${FEEDBACK}`);
    if (!text.includes(FEEDBACK)) {
      text = text.replace("{loi_nhan}", `{loi_nhan}\n\n${FEEDBACK}`);
    }
  }

  const replacements: Record<string, string> = {
    "{ten_lop}": values.classCode,
    "{buoi}": values.sessionLabel,
    "{tom_tat}": values.summary,
    "{loi_nhan}": values.comment,
    [FEEDBACK]: feedback,
  };
  // Một lượt duy nhất, dùng hàm: chữ AI viết không bị hiểu thành placeholder
  // hay ký hiệu thay thế "$&".
  return text.replace(
    /\{(?:ten_lop|buoi|tom_tat|loi_nhan|gop_y)\}/g,
    (placeholder) => replacements[placeholder]
  );
}
