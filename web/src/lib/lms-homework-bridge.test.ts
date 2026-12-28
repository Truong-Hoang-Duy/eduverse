import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

import { describe, expect, it } from "vitest";

import { ipynbToText } from "./ipynb-text";
import {
  buildLmsStudentLessonKey,
  buildLmsSubmissionKey,
  cleanSubmissionAttachmentName,
  formatGradeForLmsSubmission,
  formatTargetTaskBadge,
  inferLmsTargetTask,
  LMS_REDO_REASON_HEADER,
  matchLmsHomeworkAssignment,
  parseLmsSubmissionTitle,
  parseLmsTaskIndex,
  syncLmsNoteForScoreThreshold,
  type LmsCatalogAssignment,
  type LmsCatalogCourse,
} from "./lms-homework-bridge";

describe("parseLmsSubmissionTitle", () => {
  it("should parse standard MindX LMS submission modal title", () => {
    expect(
      parseLmsSubmissionTitle("BH-CSI04-Lesson 1-Đinh Duy Khôi-Practice task 1")
    ).toEqual({
      classCode: "BH-CSI04",
      sessionNumber: 1,
      studentName: "Đinh Duy Khôi",
      taskTitle: "Practice task 1",
    });
  });

  it("should keep multi-segment LMS class codes intact before Lesson N", () => {
    expect(
      parseLmsSubmissionTitle(
        "BH-C4K-PTB36-ONL-HB-Lesson 10-Nguyễn Minh Khôi-Practice task 2"
      )
    ).toEqual({
      classCode: "BH-C4K-PTB36-ONL-HB",
      sessionNumber: 10,
      studentName: "Nguyễn Minh Khôi",
      taskTitle: "Practice task 2",
    });
  });

  it("should support Homework / Buổi labels and titles without task suffix", () => {
    expect(
      parseLmsSubmissionTitle("ONL-CSA29 - Homework 4 - Trần Văn An")
    ).toEqual({
      classCode: "ONL-CSA29",
      sessionNumber: 4,
      studentName: "Trần Văn An",
      taskTitle: "",
    });
  });
});

describe("parseLmsTaskIndex & inferLmsTargetTask (multi-task LMS homework)", () => {
  it("should extract task numbers from Practice task / (No K) / Bài / Câu without matching Lesson/Homework session numbers", () => {
    expect(parseLmsTaskIndex("Practice task 1")).toBe(1);
    expect(parseLmsTaskIndex("Practice task 2")).toBe(2);
    expect(parseLmsTaskIndex("Practice task (No 1)")).toBe(1);
    expect(parseLmsTaskIndex("Practice task (No. 2)")).toBe(2);
    expect(parseLmsTaskIndex("Bài tập 3")).toBe(3);
    expect(parseLmsTaskIndex("Câu 2")).toBe(2);
    expect(parseLmsTaskIndex("ONL-CSA29 - Homework 4")).toBeNull();
    expect(parseLmsTaskIndex("")).toBeNull();
  });

  it("should infer single-question targetTask only when LMS split the lesson into multiple tasks", () => {
    // Buổi chỉ có 1 ô nộp duy nhất (Submitted(1/1)) -> chấm toàn bộ đề ("")
    expect(
      inferLmsTargetTask({
        taskTitle: "Practice task 1",
        totalTasks: 1,
      })
    ).toBe("");

    // Buổi có 2 ô nộp (Submitted(2/2)) -> Practice task 1 chấm riêng Câu 1, Practice task 2 chấm riêng Câu 2
    expect(
      inferLmsTargetTask({
        taskTitle: "Practice task 1",
        totalTasks: 2,
      })
    ).toBe("1");
    expect(
      inferLmsTargetTask({
        taskTitle: "Practice task 2",
      })
    ).toBe("2");

    // Khi gom hàng loạt cùng buổi có cả Practice task 1 và Practice task 2 -> tự suy ra Câu 1 cho task 1
    expect(
      inferLmsTargetTask({
        taskTitle: "Practice task 1",
        siblingTaskTitles: ["Practice task 1", "Practice task 2"],
      })
    ).toBe("1");

    expect(formatTargetTaskBadge("1")).toBe("Câu 1");
    expect(formatTargetTaskBadge("")).toBe("");
  });
});

describe("cleanSubmissionAttachmentName", () => {
  it("should strip 13-digit LMS timestamp prefix while preserving extension", () => {
    expect(
      cleanSubmissionAttachmentName(
        "1796534463053-BAO_CAO_THUC_HANH_KHAM_PHA.ipynb"
      )
    ).toBe("BAO_CAO_THUC_HANH_KHAM_PHA.ipynb");
  });

  it("should extract filename from full URL with query params", () => {
    expect(
      cleanSubmissionAttachmentName(
        "https://cdn.mindx.edu.vn/uploads/1796534463053_bai_tap_1.zip?token=abc"
      )
    ).toBe("bai_tap_1.zip");
  });
});

describe("matchLmsHomeworkAssignment", () => {
  const courses: LmsCatalogCourse[] = [
    { id: "c-csb", code: "CSB", name: "Computer Science Basic" },
    { id: "c-csa", code: "CSA", name: "Computer Science Advance" },
    { id: "c-csi", code: "CSI", name: "Computer Science Intensive" },
    { id: "c-ptb", code: "PTB", name: "Python Basic" },
  ];

  const assignments: LmsCatalogAssignment[] = [
    {
      id: "a-csi-1",
      courseId: "c-csi",
      courseCode: "CSI",
      sessionNumber: 1,
      title: "Khám phá dữ liệu",
    },
    {
      id: "a-csi-2",
      courseId: "c-csi",
      courseCode: "CSI",
      sessionNumber: 2,
      title: "Trực quan hóa",
    },
    {
      id: "a-ptb-10",
      courseId: "c-ptb",
      courseCode: "PTB",
      sessionNumber: 10,
      title: "Hàm trong Python",
    },
  ];

  it("should match exact course and session assignment from BH-CSI04 Lesson 1", () => {
    expect(
      matchLmsHomeworkAssignment({
        classCode: "BH-CSI04",
        sessionNumber: 1,
        courses,
        assignments,
      })
    ).toEqual({
      courseId: "c-csi",
      assignmentId: "a-csi-1",
    });
  });

  it("should match multi-segment class code BH-C4K-PTB36-ONL-HB Lesson 10", () => {
    expect(
      matchLmsHomeworkAssignment({
        classCode: "BH-C4K-PTB36-ONL-HB",
        sessionNumber: 10,
        courses,
        assignments,
      })
    ).toEqual({
      courseId: "c-ptb",
      assignmentId: "a-ptb-10",
    });
  });

  it("should return matched courseId with empty assignmentId when session has no spec yet", () => {
    expect(
      matchLmsHomeworkAssignment({
        classCode: "BH-CSI04",
        sessionNumber: 7,
        courses,
        assignments,
      })
    ).toEqual({
      courseId: "c-csi",
      assignmentId: "",
    });
  });
});

describe("formatGradeForLmsSubmission — phần em không nộp", () => {
  it("should note the missing practice part and score from the quiz only", () => {
    const res = formatGradeForLmsSubmission({
      score: null,
      bullets: [],
      practice_missing: true,
      quiz: {
        tong_so: 2,
        so_dung: 2,
        cau_hoi: [
          { cau: 1, dung: true, em_chon: "A", dap_an_dung: "A", giai_thich: "" },
          { cau: 2, dung: true, em_chon: "B", dap_an_dung: "B", giai_thich: "" },
        ],
      },
    });
    expect(res.score).toBe(100);
    expect(res.noteText).toContain("chưa thấy bài làm phần thực hành");
  });

  it("should note the missing quiz part", () => {
    const res = formatGradeForLmsSubmission({
      score: 90,
      bullets: ["Code chạy đúng"],
      quiz: null,
      quiz_missing: true,
    });
    expect(res.score).toBe(90);
    expect(res.noteText).toContain("chưa thấy bài làm trắc nghiệm");
  });
});

describe("formatGradeForLmsSubmission", () => {
  it("should keep 0-100 score and format clean bullets without repeating score or title", () => {
    const res = formatGradeForLmsSubmission({
      score: 85,
      bullets: [
        "Đã hoàn thành đúng yêu cầu đọc dữ liệu CSV và thống kê cơ bản.",
        "- Biểu đồ trực quan, đặt tên biến rõ ràng.",
        "• Cần kiểm tra thêm giá trị thiếu (NaN) trước khi tính trung bình.",
      ],
      quiz: null,
    });

    expect(res.score).toBe(85);
    expect(res.requestRedo).toBe(false);
    expect(res.noteText).toBe(
      [
        "- Đã hoàn thành đúng yêu cầu đọc dữ liệu CSV và thống kê cơ bản.",
        "- Biểu đồ trực quan, đặt tên biến rõ ràng.",
        "- Cần kiểm tra thêm giá trị thiếu (NaN) trước khi tính trung bình.",
      ].join("\n")
    );
    expect(res.noteText).not.toContain("85");
    expect(res.noteText).not.toContain("Đề bài");
  });

  it("should switch to requestRedo mode with redo reason header when score is below 50", () => {
    const res = formatGradeForLmsSubmission({
      score: 25,
      bullets: [
        "File nộp lên chưa đúng nội dung bài tập thực hành của buổi học.",
        "Thiếu toàn bộ phần xử lý dữ liệu và huấn luyện mô hình theo yêu cầu đề bài.",
      ],
      quiz: null,
    });

    expect(res.score).toBe(25);
    expect(res.requestRedo).toBe(true);
    expect(res.noteText).toBe(
      [
        LMS_REDO_REASON_HEADER,
        "- File nộp lên chưa đúng nội dung bài tập thực hành của buổi học.",
        "- Thiếu toàn bộ phần xử lý dữ liệu và huấn luyện mô hình theo yêu cầu đề bài.",
      ].join("\n")
    );

    // Nếu GV chỉnh tay điểm lên >= 50 thì tự gỡ dòng mở đầu yêu cầu làm lại
    const upgraded = syncLmsNoteForScoreThreshold(res.noteText, 60);
    expect(upgraded).not.toContain(LMS_REDO_REASON_HEADER);
    expect(upgraded).toContain("- File nộp lên chưa đúng nội dung");
  });

  it("should clamp score to 0..100 and include quiz summary when quiz mode is active", () => {
    const res = formatGradeForLmsSubmission({
      score: null,
      bullets: [],
      quiz: {
        tong_so: 4,
        so_dung: 3,
        cau_hoi: [
          { cau: 1, dung: true, em_chon: "A", dap_an_dung: "A", giai_thich: "" },
          { cau: 2, dung: true, em_chon: "B", dap_an_dung: "B", giai_thich: "" },
          { cau: 3, dung: true, em_chon: "C", dap_an_dung: "C", giai_thich: "" },
          {
            cau: 4,
            dung: false,
            em_chon: "A",
            dap_an_dung: "D",
            giai_thich: "Hàm len() trả về số phần tử.",
          },
        ],
      },
    });

    expect(res.score).toBe(75);
    expect(res.noteText).toContain("- Trắc nghiệm: Đúng 3/4 câu.");
    expect(res.noteText).toContain(
      "- Câu 4: em chọn A, đáp án đúng là D (Hàm len() trả về số phần tử.)"
    );
  });
});

describe("buildLmsSubmissionKey & buildLmsStudentLessonKey", () => {
  it("should normalize full vs short class codes and Vietnamese diacritics consistently", () => {
    const k1 = buildLmsSubmissionKey({
      classCode: "BH-CSI04",
      sessionNumber: 1,
      studentName: "Đinh Duy Khôi",
      taskTitle: "Practice task 1",
      knownCourseCodes: ["CSI"],
    });
    const k2 = buildLmsSubmissionKey({
      classCode: "CSI04",
      sessionNumber: 1,
      studentName: "dinh  duy khoi",
      taskTitle: "practice task 1",
      knownCourseCodes: ["CSI"],
    });
    expect(k1).toBe(k2);

    const baseKey = buildLmsStudentLessonKey({
      classCode: "BH-CSI04",
      sessionNumber: 1,
      studentName: "Đinh Duy Khôi",
      knownCourseCodes: ["CSI"],
    });
    expect(k1.startsWith(baseKey)).toBe(true);
  });
});

describe("ipynbToText robustness", () => {
  it("should parse notebooks with UTF-8 BOM and nbformat v3 worksheets", () => {
    const raw =
      '\uFEFF{"nbformat":3,"worksheets":[{"cells":[{"cell_type":"code","input":["a = 5\\n","print(a*a)"],"outputs":[{"text":["25\\n"]}]}]}]}';
    const text = ipynbToText(raw);
    expect(text).toContain("# [Cell 1 - Code]");
    expect(text).toContain("print(a*a)");
    expect(text).toContain("25");
  });
});

// ---------- Kiểm thử tích hợp lms-page-reader.js trên cây DOM giả lập ----------

class MockNode {
  static ELEMENT_NODE = 1;
  static TEXT_NODE = 3;
  static DOCUMENT_POSITION_PRECEDING = 2;
  static DOCUMENT_POSITION_FOLLOWING = 4;

  nodeType: number;
  nodeValue: string | null = null;
  parentElement: MockElement | null = null;
  childNodes: MockNode[] = [];

  constructor(nodeType: number) {
    this.nodeType = nodeType;
  }

  get textContent(): string {
    if (this.nodeType === MockNode.TEXT_NODE) return this.nodeValue ?? "";
    return this.childNodes.map((c) => c.textContent).join("");
  }
}

class MockTextNode extends MockNode {
  constructor(text: string) {
    super(MockNode.TEXT_NODE);
    this.nodeValue = text;
  }
}

class MockElement extends MockNode {
  tagName: string;
  attrs = new Map<string, string>();
  clickHandler?: () => void;
  [key: string]: unknown;

  constructor(tagName: string) {
    super(MockNode.ELEMENT_NODE);
    // Giữ chữ thường cho thẻ svg giống trình duyệt thật (SVG namespace)
    this.tagName = tagName === "svg" || tagName === "path" ? tagName : tagName.toUpperCase();
  }

  get children(): MockElement[] {
    return this.childNodes.filter(
      (n): n is MockElement => n instanceof MockElement
    );
  }

  append(...nodes: Array<MockNode | string>): this {
    for (const n of nodes) {
      const child = typeof n === "string" ? new MockTextNode(n) : n;
      child.parentElement = this;
      this.childNodes.push(child);
    }
    return this;
  }

  setAttribute(k: string, v: string): this {
    this.attrs.set(k, v);
    return this;
  }

  getAttribute(k: string): string | null {
    return this.attrs.has(k) ? (this.attrs.get(k) ?? null) : null;
  }

  hasAttribute(k: string): boolean {
    return this.attrs.has(k);
  }

  removeAttribute(k: string): void {
    this.attrs.delete(k);
  }

  contains(target: MockNode | null): boolean {
    if (!target) return false;
    if (target === this) return true;
    return this.children.some((c) => c.contains(target));
  }

  matchesSelector(sel: string): boolean {
    const s = sel.trim();
    if (s === "*") return true;
    if (s === "a" || s === "A") return this.tagName.toUpperCase() === "A";
    if (s === "a[href]") {
      return this.tagName.toUpperCase() === "A" && this.hasAttribute("href");
    }
    if (s === 'input[type="radio"]') {
      return (
        this.tagName.toUpperCase() === "INPUT" &&
        this.getAttribute("type") === "radio"
      );
    }
    if (s === '[data-codeluma-sub-modal-probe="1"]') {
      return this.getAttribute("data-codeluma-sub-modal-probe") === "1";
    }
    if (s === "[data-codeluma-hw-modal-bar]") {
      return this.hasAttribute("data-codeluma-hw-modal-bar");
    }
    if (s === '[role="dialog"]' || s === 'div.MuiDialog-paper[role="dialog"]') {
      return this.getAttribute("role") === "dialog";
    }
    return false;
  }

  closest(selector: string): MockElement | null {
    const parts = selector.split(",").map((p) => p.trim());
    if (parts.some((p) => this.matchesSelector(p))) return this;
    let cur: MockElement | null = this.parentElement;
    while (cur) {
      const node = cur;
      if (parts.some((p) => node.matchesSelector(p))) return node;
      cur = node.parentElement;
    }
    return null;
  }

  querySelectorAll(selector: string): MockElement[] {
    const parts = selector.split(",").map((p) => p.trim());
    const out: MockElement[] = [];
    const walk = (node: MockElement) => {
      for (const child of node.children) {
        if (parts.some((p) => child.matchesSelector(p))) {
          out.push(child);
        }
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  querySelector(selector: string): MockElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  getBoundingClientRect() {
    return { width: 420, height: 32 };
  }

  compareDocumentPosition(other: MockNode): number {
    let root: MockElement = this.parentElement ?? this;
    while (root.parentElement) root = root.parentElement;
    const order: MockNode[] = [];
    const dfs = (n: MockNode) => {
      order.push(n);
      for (const c of n.childNodes) dfs(c);
    };
    dfs(root);
    const a = order.indexOf(this);
    const b = order.indexOf(other);
    if (a < b) return MockNode.DOCUMENT_POSITION_FOLLOWING;
    if (a > b) return MockNode.DOCUMENT_POSITION_PRECEDING;
    return 0;
  }

  click(): void {
    this.clickHandler?.();
  }

  dispatchEvent(): boolean {
    this.clickHandler?.();
    return true;
  }
}

function createReaderHarness(
  dialog: MockElement,
  customFetch?: typeof fetch
) {
  const listeners: Array<(ev: { source: unknown; data: unknown }) => void> = [];
  const posted: Array<Record<string, unknown>> = [];

  class FakeEventTarget {
    dispatchEvent() {
      return true;
    }
  }
  class FakeAnchor extends FakeEventTarget {
    click() {}
  }
  class FakeXHR {
    open() {}
    send() {}
  }

  const win: Record<string, unknown> = {
    location: {
      origin: "https://lms.mindx.edu.vn",
      protocol: "https:",
    },
    Node: MockNode,
    Element: MockElement,
    Window: function FakeWindow() {},
    EventTarget: FakeEventTarget,
    HTMLAnchorElement: FakeAnchor,
    HTMLInputElement: function FakeInput() {},
    XMLHttpRequest: FakeXHR,
    URL: {
      createObjectURL: () => "blob:https://lms.mindx.edu.vn/mock",
    },
    open: () => null,
    fetch:
      customFetch ??
      (async () => new Response("{}", { status: 200 })),
    getComputedStyle: () => ({ cursor: "pointer" }),
    addEventListener: (
      type: string,
      fn: (ev: { source: unknown; data: unknown }) => void
    ) => {
      if (type === "message") listeners.push(fn);
    },
    removeEventListener: () => {},
    postMessage: (msg: Record<string, unknown>) => {
      posted.push(msg);
      for (const fn of [...listeners]) {
        fn({ source: win, data: msg });
      }
    },
    document: {
      querySelector: (sel: string) =>
        dialog.matchesSelector(sel) ? dialog : dialog.querySelector(sel),
      querySelectorAll: (sel: string) =>
        dialog.matchesSelector(sel)
          ? [dialog, ...dialog.querySelectorAll(sel)]
          : dialog.querySelectorAll(sel),
      addEventListener: () => {},
      removeEventListener: () => {},
      createElement: (t: string) => new MockElement(t),
    },
  };

  const sandbox = {
    ...win,
    window: win,
    document: win.document,
    Node: MockNode,
    Element: MockElement,
    EventTarget: FakeEventTarget,
    HTMLAnchorElement: FakeAnchor,
    XMLHttpRequest: FakeXHR,
    URL: Object.assign(URL, {
      createObjectURL: () => "blob:https://lms.mindx.edu.vn/mock",
    }),
    TextEncoder,
    TextDecoder,
    Blob,
    File,
    Response,
    MouseEvent: class FakeMouseEvent {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    },
    Event: class FakeEvent {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    },
    btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
    setTimeout,
    clearTimeout,
  };

  const readerCode = fs.readFileSync(
    path.resolve(
      __dirname,
      "../../../extensions/codeluma-lms-bridge/lms-page-reader.js"
    ),
    "utf-8"
  );
  vm.runInNewContext(readerCode, sandbox);

  return { win, posted };
}

describe("lms-page-reader.js multi-file submission & presigned JSON download", () => {
  it("should keep distinct names & URLs for quad.ipynb + wth.txt and ignore Google Sheets links above Submission", () => {
    const dialog = new MockElement("div")
      .setAttribute("role", "dialog")
      .setAttribute("data-codeluma-sub-modal-probe", "1");

    const titleEl = new MockElement("h2").append(
      "BH-CSA06-Lesson 4-Huỳnh Đoàn Nguyên Giáp-Practice task 1"
    );
    // Link Google Sheets nằm ở phần đề bài phía trên chữ "Submission"
    const promptLink = new MockElement("a")
      .setAttribute(
        "href",
        "https://docs.google.com/spreadsheets/d/1AbCdEfGh/edit"
      )
      .append("Dataset mẫu");
    const statusEl = new MockElement("div").append("Submitted late");
    const subHeading = new MockElement("h4").append("Submission");

    const row1 = new MockElement("div");
    const link1 = new MockElement("a")
      .setAttribute(
        "href",
        "https://statics.mindx.edu.vn/uploads/1794676075361-quad.ipynb"
      )
      .append("1794676075361-quad.ipynb");
    row1.append(new MockElement("svg"), link1, new MockElement("button"));

    const row2 = new MockElement("div");
    const link2 = new MockElement("a")
      .setAttribute(
        "href",
        "https://statics.mindx.edu.vn/uploads/1794676082130-wth.txt"
      )
      .append("1794676082130-wth.txt");
    row2.append(new MockElement("svg"), link2, new MockElement("button"));

    const filesWrapper = new MockElement("div").append(row1, row2);
    const radioMark = new MockElement("input").setAttribute("type", "radio");

    dialog.append(
      titleEl,
      promptLink,
      statusEl,
      subHeading,
      filesWrapper,
      radioMark
    );

    const { win, posted } = createReaderHarness(dialog);
    (win.postMessage as (m: Record<string, unknown>) => void)({
      source: "codeluma-lms-content",
      type: "READ_OPEN_SUBMISSION_MODAL",
      requestId: "req-multi-1",
    });

    const reply = posted.find(
      (m) =>
        m.type === "OPEN_SUBMISSION_MODAL_RESULT" &&
        m.requestId === "req-multi-1"
    );
    expect(reply?.ok).toBe(true);
    const info = reply?.modalInfo as {
      slots: Array<{
        slotIndex: number;
        visibleName: string;
        attachment: { name: string; url: string } | null;
      }>;
      attachments: Array<{ name: string; url: string }>;
    };

    expect(info.slots).toHaveLength(2);
    expect(info.slots[0]?.attachment).toEqual({
      name: "1794676075361-quad.ipynb",
      url: "https://statics.mindx.edu.vn/uploads/1794676075361-quad.ipynb",
    });
    // File thứ 2 (.txt) tuyệt đối KHÔNG bị ghi đè thành tên quad.ipynb của file đầu
    expect(info.slots[1]?.attachment).toEqual({
      name: "1794676082130-wth.txt",
      url: "https://statics.mindx.edu.vn/uploads/1794676082130-wth.txt",
    });
  });

  it("should unwrap presigned S3 URL from API JSON response instead of treating API JSON as ipynb bytes", async () => {
    const dialog = new MockElement("div")
      .setAttribute("role", "dialog")
      .setAttribute("data-codeluma-sub-modal-probe", "1");

    const titleEl = new MockElement("h2").append(
      "BH-CSA06-Lesson 4-Huỳnh Đoàn Nguyên Giáp-Practice task 1"
    );
    const subHeading = new MockElement("h4").append("Submission");

    const row1 = new MockElement("div");
    const name1 = new MockElement("span").append("1794676075361-quad.ipynb");
    const dlBtn1 = new MockElement("button");
    row1.append(name1, dlBtn1);

    const row2 = new MockElement("div");
    const name2 = new MockElement("span").append("1794676082130-wth.txt");
    const dlBtn2 = new MockElement("button");
    row2.append(name2, dlBtn2);

    const radioMark = new MockElement("input").setAttribute("type", "radio");
    dialog.append(titleEl, subHeading, row1, row2, radioMark);

    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === "string" ? input : String(input);
      if (url.includes("file=quad")) {
        return new Response(
          JSON.stringify({
            data: {
              signedUrl:
                "https://s3.ap-southeast-1.amazonaws.com/mindx-lms/1794676075361-quad.ipynb?X-Amz-Signature=123",
            },
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          }
        );
      }
      return new Response("hello txt", {
        status: 200,
        headers: {
          "content-type": "text/plain",
          "content-disposition": 'attachment; filename="1794676082130-wth.txt"',
        },
      });
    };

    const { win, posted } = createReaderHarness(dialog, mockFetch);

    // Khi bấm nút tải của dòng 0 -> trang LMS gọi fetch('/api/submissions/download?file=quad') trả về JSON chứa signedUrl
    dlBtn1.clickHandler = () => {
      void (win.fetch as typeof fetch)(
        "https://lms.mindx.edu.vn/api/submissions/download?file=quad"
      );
    };
    dlBtn2.clickHandler = () => {
      void (win.fetch as typeof fetch)(
        "https://lms.mindx.edu.vn/api/submissions/raw?file=1794676082130-wth.txt"
      );
    };

    (win.postMessage as (m: Record<string, unknown>) => void)({
      source: "codeluma-lms-content",
      type: "CAPTURE_SUBMISSION_DOWNLOAD",
      requestId: "cap-slot-0",
      slotIndex: 0,
      expectedFileName: "1794676075361-quad.ipynb",
    });

    await new Promise((r) => setTimeout(r, 40));

    const cap0 = posted.find(
      (m) =>
        m.type === "CAPTURE_SUBMISSION_DOWNLOAD_RESULT" &&
        m.requestId === "cap-slot-0"
    );
    expect(cap0?.ok).toBe(true);
    expect(cap0?.directFile).toBeUndefined();
    expect(cap0?.attachment).toEqual({
      name: "1794676075361-quad.ipynb",
      url: "https://s3.ap-southeast-1.amazonaws.com/mindx-lms/1794676075361-quad.ipynb?X-Amz-Signature=123",
    });

    // Tiếp tục bắt tải động dòng file thứ 2 (slotIndex: 1 -> wth.txt) ngay sau đó
    (win.postMessage as (m: Record<string, unknown>) => void)({
      source: "codeluma-lms-content",
      type: "CAPTURE_SUBMISSION_DOWNLOAD",
      requestId: "cap-slot-1",
      slotIndex: 1,
      expectedFileName: "1794676082130-wth.txt",
    });

    await new Promise((r) => setTimeout(r, 40));

    const cap1 = posted.find(
      (m) =>
        m.type === "CAPTURE_SUBMISSION_DOWNLOAD_RESULT" &&
        m.requestId === "cap-slot-1"
    );
    expect(cap1?.ok).toBe(true);
    const direct1 = cap1?.directFile as { name: string; contentB64: string };
    expect(direct1.name).toBe("1794676082130-wth.txt");
    expect(Buffer.from(direct1.contentB64, "base64").toString("utf-8")).toBe(
      "hello txt"
    );
  });
});

describe("codeluma-worker-unblock.js & background.js v1.4.2 worker resilience", () => {
  const unblockScriptPath = path.resolve(
    process.cwd(),
    "../extensions/codeluma-lms-bridge/codeluma-worker-unblock.js"
  );
  const backgroundScriptPath = path.resolve(
    process.cwd(),
    "../extensions/codeluma-lms-bridge/background.js"
  );

  it("should unblock React 19 rAF Suspense hydration in hidden /teacher/assignments tab without double-firing or affecting /room-3d", async () => {
    const code = fs.readFileSync(unblockScriptPath, "utf-8");

    const queuedNativeCallbacks = new Map<number, (ts: number) => void>();
    let nextRafId = 1;

    const doc = {
      visibilityState: "hidden",
      documentElement: {
        dataset: {} as Record<string, string>,
      },
    };

    const win: Record<string, unknown> = {
      location: {
        pathname: "/teacher/assignments",
        search: "?lms_worker=1",
      },
      document: doc,
      performance: { now: () => 123.45 },
      Date,
      Map,
      setTimeout,
      clearTimeout,
      requestAnimationFrame: (cb: (ts: number) => void) => {
        const id = nextRafId++;
        // Mô phỏng Chrome: tab nền (hidden) KHÔNG chạy native requestAnimationFrame
        queuedNativeCallbacks.set(id, cb);
        return id;
      },
      cancelAnimationFrame: (id: number) => {
        queuedNativeCallbacks.delete(id);
      },
    };
    win.window = win;

    vm.runInNewContext(code, win);

    const patchedRAF = win.requestAnimationFrame as (
      cb: (ts: number) => void
    ) => number;
    const patchedCAF = win.cancelAnimationFrame as (id: number) => void;

    // 1. Khi tab ẩn ở /teacher/assignments: callback vẫn chạy sau ~16ms dù native rAF bị treo
    let fireCount = 0;
    const handle1 = patchedRAF(() => {
      fireCount += 1;
    });
    expect(handle1).toBeGreaterThan(0);

    await new Promise((r) => setTimeout(r, 35));
    expect(fireCount).toBe(1);

    // Kể cả khi tab sau đó được mở lên và native rAF muộn được kích hoạt, không được chạy lần 2
    for (const cb of queuedNativeCallbacks.values()) {
      cb(200);
    }
    expect(fireCount).toBe(1);

    // 2. cancelAnimationFrame hủy sạch cả timer dự phòng
    let cancelledFired = false;
    const handle2 = patchedRAF(() => {
      cancelledFired = true;
    });
    patchedCAF(handle2);
    await new Promise((r) => setTimeout(r, 35));
    expect(cancelledFired).toBe(false);

    // 3. Trên trang /room-3d (WebGL 3D): KHÔNG dùng timer dự phòng khi tab ẩn (0% CPU)
    (win.location as { pathname: string; search: string }).pathname =
      "/teacher/classes/abc/room-3d";
    (win.location as { pathname: string; search: string }).search = "";
    let room3dFiredWhileHidden = false;
    patchedRAF(() => {
      room3dFiredWhileHidden = true;
    });
    await new Promise((r) => setTimeout(r, 35));
    expect(room3dFiredWhileHidden).toBe(false);
  });

  it("should ignore dead localhost tabs, use direct API fast-path on existing production tab, and detect student role redirects", async () => {
    const bgCode = fs.readFileSync(backgroundScriptPath, "utf-8");

    let messageListener:
      | ((
          msg: Record<string, unknown>,
          sender: Record<string, unknown>,
          sendResponse: (res: unknown) => void
        ) => boolean)
      | null = null;

    const tabsState: Array<{
      id: number;
      url: string;
      status: string;
      active: boolean;
    }> = [
      // Tab localhost chết (pnpm dev đã tắt)
      {
        id: 10,
        url: "http://localhost:3000/teacher/assignments",
        status: "complete",
        active: false,
      },
      // Tab production đang mở ở trang lớp học (không phải /teacher/assignments)
      {
        id: 20,
        url: "https://codeluma.vercel.app/teacher/classes/cls-1",
        status: "complete",
        active: false,
      },
    ];

    let createdTabsCount = 0;

    const mockChrome = {
      runtime: {
        lastError: null as { message: string } | null,
        onMessage: {
          addListener: (fn: typeof messageListener) => {
            messageListener = fn;
          },
        },
      },
      storage: {
        local: {
          get: async () => ({}),
          set: async () => {},
          remove: async () => {},
        },
        session: {
          get: async () => ({}),
          set: async () => {},
          remove: async () => {},
        },
      },
      windows: {
        update: async () => {},
      },
      tabs: {
        query: async () => [...tabsState],
        get: async (id: number) => tabsState.find((t) => t.id === id) ?? null,
        create: async (opts: { url: string; active?: boolean }) => {
          createdTabsCount += 1;
          const created = {
            id: 99 + createdTabsCount,
            url: opts.url,
            status: "complete",
            active: Boolean(opts.active),
          };
          tabsState.push(created);
          return created;
        },
        reload: async () => {},
        update: async (id: number, patch: { active?: boolean; url?: string }) => {
          const found = tabsState.find((t) => t.id === id);
          if (found) {
            if (patch.active !== undefined) found.active = patch.active;
            if (patch.url !== undefined) found.url = patch.url;
          }
          return found;
        },
        sendMessage: (
          tabId: number,
          msg: { type: string },
          cb: (res?: unknown) => void
        ) => {
          // Tab localhost chết -> không có content script phản hồi
          if (tabId === 10) {
            mockChrome.runtime.lastError = {
              message: "Could not establish connection.",
            };
            cb(undefined);
            mockChrome.runtime.lastError = null;
            return;
          }

          if (tabId === 20 && msg.type === "CODELUMA_PING_WORKER") {
            cb({
              ok: true,
              bridgeAlive: true,
              ready: false,
              pathname: "/teacher/classes/cls-1",
              version: "1.4.2",
            });
            return;
          }

          if (tabId === 20 && msg.type === "CODELUMA_EXEC_GRADE") {
            cb({
              ok: true,
              score: 92,
              requestRedo: false,
              noteText: "- Làm đúng toàn bộ bài tập Buổi 1.",
              assignmentTitle: "[PTB] Buổi 1 — [PTB - Homework] Buổi 01",
            });
            return;
          }

          cb(undefined);
        },
      },
    };

    const bgContext: Record<string, unknown> = {
      chrome: mockChrome,
      URL,
      AbortController,
      TextDecoder,
      Uint8Array,
      Set,
      Map,
      Date,
      Promise,
      Error,
      setTimeout,
      clearTimeout,
      btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
      // localhost:3000 đang tắt -> fetch ném lỗi kết nối
      fetch: async (url: string) => {
        if (String(url).startsWith("http://localhost:3000")) {
          throw new Error("connect ECONNREFUSED 127.0.0.1:3000");
        }
        return { ok: true, status: 200 };
      },
    };

    vm.runInNewContext(bgCode, bgContext);
    expect(messageListener).not.toBeNull();

    const gradeResponse = await new Promise<Record<string, unknown>>(
      (resolve) => {
        messageListener!(
          {
            type: "CODELUMA_GRADE_SINGLE_HOMEWORK",
            payload: {
              assignmentId: "a-ptb-1",
              mode: "practice",
              files: [
                {
                  name: "1797161083169-baitapbuoi1.py",
                  mimeType: "text/x-python",
                  contentB64: Buffer.from("print('Hello')").toString("base64"),
                  size: 14,
                },
              ],
            },
          },
          { tab: { id: 5, url: "https://lms.mindx.edu.vn/admin/classes" } },
          (res) => resolve(res as Record<string, unknown>)
        );
      }
    );

    // Đã bỏ qua tab localhost chết, chấm thẳng qua API cùng origin trên tab production 20 mà KHÔNG cần mở thêm tab nền
    expect(gradeResponse.ok).toBe(true);
    expect(gradeResponse.score).toBe(92);
    expect(createdTabsCount).toBe(0);
  });

  it("should notify an already-ready /teacher/assignments tab without forcing URL reload and retain batch in RAM across reads until explicit clear", async () => {
    const bgCode = fs.readFileSync(backgroundScriptPath, "utf-8");

    let messageListener:
      | ((
          msg: Record<string, unknown>,
          sender: Record<string, unknown>,
          sendResponse: (res: unknown) => void
        ) => boolean)
      | null = null;

    const tabsState = [
      // Tab worker nền (phải bị bỏ qua khi chuyển sang giao diện người dùng)
      {
        id: 30,
        url: "https://codeluma.vercel.app/teacher/assignments?lms_worker=1",
        status: "complete",
        active: false,
        windowId: 1,
      },
      // Tab giao diện chính /teacher/assignments đang mở sẵn
      {
        id: 31,
        url: "https://codeluma.vercel.app/teacher/assignments",
        status: "complete",
        active: false,
        windowId: 1,
      },
    ];

    const tabUpdates: Array<{
      id: number;
      patch: { active?: boolean; url?: string };
    }> = [];
    const sentMessages: Array<{ tabId: number; type: string }> = [];

    const mockChrome = {
      runtime: {
        lastError: null as { message: string } | null,
        onMessage: {
          addListener: (fn: typeof messageListener) => {
            messageListener = fn;
          },
        },
      },
      storage: {
        local: {
          get: async () => ({}),
          set: async () => {},
          remove: async () => {},
        },
        session: {
          get: async () => ({}),
          set: async () => {},
          remove: async () => {},
        },
      },
      windows: { update: async () => {} },
      tabs: {
        query: async () => [...tabsState],
        get: async (id: number) => tabsState.find((t) => t.id === id) ?? null,
        create: async () => {
          throw new Error("Should not create extra tab");
        },
        reload: async () => {},
        update: async (id: number, patch: { active?: boolean; url?: string }) => {
          tabUpdates.push({ id, patch });
          const found = tabsState.find((t) => t.id === id);
          if (found && patch.active !== undefined) found.active = patch.active;
          return found;
        },
        sendMessage: (
          tabId: number,
          msg: { type: string },
          cb: (res?: unknown) => void
        ) => {
          sentMessages.push({ tabId, type: msg.type });
          if (msg.type === "CODELUMA_PING_WORKER") {
            cb({
              ok: true,
              bridgeAlive: true,
              ready: true,
              pathname: "/teacher/assignments",
              version: "1.4.3",
            });
            return;
          }
          cb({ ok: true });
        },
      },
    };

    vm.runInNewContext(bgCode, {
      chrome: mockChrome,
      URL,
      AbortController,
      TextDecoder,
      Uint8Array,
      Set,
      Map,
      Date,
      Promise,
      Error,
      setTimeout,
      clearTimeout,
      btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
      fetch: async () => ({ ok: true, status: 200 }),
    });

    const exportRes = await new Promise<Record<string, unknown>>((resolve) => {
      messageListener!(
        {
          type: "CODELUMA_EXPORT_HW_BATCH",
          payload: {
            classCode: "BH-C4K-PTB36-ONL-HB",
            items: [
              {
                key: "ptb36|s1|tue",
                studentName: "Nguyễn Đình Minh Tuệ",
                fetchedFiles: [
                  {
                    name: "baitapbuoi1.py",
                    mimeType: "text/x-python",
                    contentB64: "cHJpbnQoMSk=",
                    size: 8,
                  },
                ],
              },
            ],
          },
        },
        { tab: { id: 5, url: "https://lms.mindx.edu.vn/admin/classes" } },
        (res) => resolve(res as Record<string, unknown>)
      );
    });

    expect(exportRes.ok).toBe(true);
    // Phải chọn đúng tab 31 (không chọn tab worker 30), chỉ active:true chứ KHÔNG ép đổi url gây reload mất RAM
    expect(tabUpdates).toEqual([{ id: 31, patch: { active: true } }]);
    expect(sentMessages).toContainEqual({
      tabId: 31,
      type: "CODELUMA_NOTIFY_NEW_HW_BATCH",
    });

    // Đọc nhiều lần (VD khi chuyển URL hoặc F5) vẫn còn nguyên bytes file cho tới khi gọi CLEAR
    const read1 = await new Promise<{ batch: { items: unknown[] } | null }>(
      (resolve) => {
        messageListener!({ type: "CODELUMA_GET_HW_BATCH" }, {}, (r) =>
          resolve(r as { batch: { items: unknown[] } | null })
        );
      }
    );
    const read2 = await new Promise<{ batch: { items: unknown[] } | null }>(
      (resolve) => {
        messageListener!({ type: "CODELUMA_GET_HW_BATCH" }, {}, (r) =>
          resolve(r as { batch: { items: unknown[] } | null })
        );
      }
    );
    expect(read1.batch?.items).toHaveLength(1);
    expect(read2.batch?.items).toHaveLength(1);
  });
});
