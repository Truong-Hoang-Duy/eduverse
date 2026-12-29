import { describe, expect, it } from "vitest";

import { fillZaloTemplate } from "./zalo-template-fill";

const values = {
  classCode: "CSA06",
  sessionLabel: "Buổi 14",
  summary: "- Demo sản phẩm",
  comment: "Lớp giữ nề nếp tốt.",
  feedback: "Tương tác còn ít.",
};

describe("fillZaloTemplate", () => {
  it("should put feedback in its own labelled paragraph", () => {
    expect(
      fillZaloTemplate(
        "Lớp {ten_lop}, {buoi}:\n\n**Đánh giá chung:** {loi_nhan}\n\n**Điểm cần nâng cấp:** {gop_y}\n\nTrân trọng",
        values
      )
    ).toBe(
      "Lớp CSA06, Buổi 14:\n\n**Đánh giá chung:** Lớp giữ nề nếp tốt.\n\n**Điểm cần nâng cấp:** Tương tác còn ít.\n\nTrân trọng"
    );
  });

  it("should add feedback as a separate bullet when an old template has no slot", () => {
    expect(
      fillZaloTemplate("**Đánh giá:**\r\n- {loi_nhan}\r\n\r\nHết", values)
    ).toBe("**Đánh giá:**\r\n- Lớp giữ nề nếp tốt.\n- Tương tác còn ít.\r\n\r\nHết");
  });

  it("should add feedback as a paragraph when the comment is not a bullet", () => {
    expect(fillZaloTemplate("Đánh giá: {loi_nhan}", values)).toBe(
      "Đánh giá: Lớp giữ nề nếp tốt.\n\nTương tác còn ít."
    );
  });

  it("should drop the feedback paragraph with its heading when feedback is empty", () => {
    expect(
      fillZaloTemplate(
        "A {loi_nhan}\r\n\r\n**Điểm cần nâng cấp:**\r\n- {gop_y}\r\n\r\nB",
        { ...values, feedback: undefined }
      )
    ).toBe("A Lớp giữ nề nếp tốt.\r\n\r\nB");
  });

  it("should drop only the feedback line when its paragraph has other content", () => {
    expect(
      fillZaloTemplate("- {loi_nhan}\n- {gop_y}\nB", { ...values, feedback: "" })
    ).toBe("- Lớp giữ nề nếp tốt.\nB");
  });

  it("should keep AI text verbatim when it contains special characters", () => {
    expect(
      fillZaloTemplate("{tom_tat}|{loi_nhan}", {
        ...values,
        summary: "$& {loi_nhan}",
        feedback: "",
      })
    ).toBe("$& {loi_nhan}|Lớp giữ nề nếp tốt.");
  });
});
