/**
 * Content script chạy trên https://lms.mindx.edu.vn/*
 *
 * Nguyên tắc an toàn:
 * - CHỈ điền dữ liệu vào các ô form đang mở trên giao diện (React + MUI + ReactQuill).
 * - TUYỆT ĐỐI KHÔNG tự bấm nút Save / Lưu; giáo viên luôn kiểm tra lại rồi tự lưu.
 * - KHÔNG gọi API ẩn, KHÔNG đọc cookie hay can thiệp cơ sở dữ liệu LMS.
 */

(function initMindxLmsAutofill() {
  const STORAGE_KEY = "codeluma_lms_queue";
  const BAR_ATTR = "data-codeluma-modal-bar";
  const ROW_BADGE_ATTR = "data-codeluma-row-badge";
  const STATUS_PILL_ID = "codeluma-lms-floating-status";
  const TABLE_ACTION_BAR_ID = "codeluma-lms-table-action-bar";

  let currentQueue = null;
  let fillInProgress = false;
  let isMutatingOwnDom = false;
  /** Map tên học viên (chuẩn hóa) -> mảng bình luận từ "Sản phẩm của học sinh" (đọc từ lms-page-reader.js). */
  let productCommentsByStudent = new Map();
  /** Tập tên học viên (chuẩn hóa) đã có trạng thái Pending/Approved ở cột Comment trên LMS. */
  let lmsCompletedStudentKeys = new Set();
  /** Mã lớp, khóa học và số buổi thực tế đang mở trên LMS (đọc từ React props qua lms-page-reader.js). */
  let activeLmsClassCode = "";
  let activeLmsCourseName = "";
  let activeLmsCourseShortName = "";
  let activeLmsSessionFromReader = null;

  // Map nhãn tiếng Việt (không phân biệt hoa/thường, bỏ nút extension khác) -> key của CodeLuma
  const DNL_MATCHERS = [
    {
      key: "kien_thuc_tai_lop",
      patterns: [
        "kiến thức học viên đã được học tại lớp",
        "kiến thức đã học tại lớp",
        "kiến thức tại lớp",
      ],
    },
    {
      key: "kien_thuc_tu_hoc",
      patterns: ["kiến thức học viên tự học", "kiến thức tự học"],
    },
    {
      key: "ky_nang_giao_tiep",
      patterns: ["kỹ năng giao tiếp", "giao tiếp, hợp tác"],
    },
    {
      key: "ky_nang_may_tinh",
      patterns: ["kỹ năng sử dụng máy tính"],
    },
    {
      key: "ky_nang_giai_quyet_van_de",
      patterns: ["kỹ năng giải quyết vấn đề", "giải quyết vấn đề"],
    },
    {
      key: "tu_duy_sang_tao",
      patterns: ["tư duy sáng tạo"],
    },
    {
      key: "tu_duy_may_tinh",
      patterns: ["tư duy máy tính"],
    },
    {
      key: "thai_do_ve_nha",
      patterns: ["thái độ luyện tập về nhà", "luyện tập về nhà"],
    },
    {
      key: "thai_do_tai_lop",
      patterns: ["thái độ học tập trên lớp", "học tập trên lớp"],
    },
  ];

  const DEMO_MATCHERS = [
    {
      key: "computational_thinking",
      patterns: ["tư duy máy tính", "tư duy thuật toán"],
    },
    {
      key: "creative_thinking",
      patterns: ["tư duy sáng tạo"],
    },
    {
      key: "communication",
      patterns: ["kỹ năng giao tiếp", "giao tiếp, hợp tác"],
    },
    {
      key: "problem_solving",
      patterns: ["giải quyết vấn đề"],
    },
    {
      key: "computer_skills",
      patterns: ["kỹ năng sử dụng máy tính"],
    },
    // Khóa Basic Hackathon (CSB, PTB): LMS chỉ có 1 ô "Điểm Hackathon" (5 điểm)
    // → điền TỔNG demo CodeLuma đã chia theo thang khóa.
    {
      key: "demo_total",
      patterns: ["điểm hackathon"],
    },
  ];

  const LETTER_MATCHERS = [
    {
      key: "learned_from_mindx",
      patterns: ["học được gì", "learned", "learn", "đã học được"],
    },
    {
      key: "suggestions_from_mindx",
      patterns: ["đề xuất", "bố mẹ", "phụ huynh", "suggest", "parent"],
    },
    {
      key: "future_direction",
      patterns: ["định hướng", "tương lai", "future", "direction", "next"],
    },
  ];

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function normalizeText(str) {
    return String(str || "")
      .normalize("NFC")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function stripDiacritics(str) {
    return normalizeText(str)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /**
   * Trích text sạch của 1 nhãn tiêu chí trên LMS, bỏ qua các nút do tiện ích khác
   * chèn vào (như `.btn-group-cmt-mindx` chứa "TBKháGiỏi").
   */
  function getCleanLabelText(el) {
    if (!el) return "";
    const clone = el.cloneNode(true);
    clone
      .querySelectorAll(".btn-group-cmt-mindx, button, script, style")
      .forEach((node) => node.remove());
    return normalizeText(clone.textContent || "");
  }

  /** Lấy số buổi đang mở trên LMS (ưu tiên React props -> lùi về thanh 14 slot trên DOM). */
  function detectActiveLmsSessionNumber() {
    if (activeLmsSessionFromReader) return activeLmsSessionFromReader;
    const activeInfo = document.querySelector(".active .info-container");
    if (!activeInfo) return null;

    // Ưu tiên đọc đúng phần tử con chỉ chứa "# <số>" (tránh textContent dính "# 9" + "10:00" thành "910")
    for (const child of activeInfo.querySelectorAll("*")) {
      const txt = (child.textContent || "").trim();
      const exact = txt.match(/^#\s*(\d{1,2})$/);
      if (exact) return Number(exact[1]);
    }

    // Fallback: bỏ giờ phút HH:MM trước khi bắt số buổi
    const cleaned = (activeInfo.textContent || "").replace(/\d{1,2}:\d{2}/g, " ");
    const match = cleaned.match(/#\s*(\d{1,2})\b/);
    return match ? Number(match[1]) : null;
  }

  /**
   * So khớp mã lớp hàng đợi CodeLuma với mã lớp đang mở trên MindX LMS:
   * - Khớp chính xác ("ONL-CSA29" === "ONL-CSA29")
   * - Hoặc mã rút gọn CodeLuma nằm đúng 1 đoạn trong mã LMS ("CSA29" <-> "ONL-CSA29", "PTB36" <-> "BH-C4K-PTB36-ONL-HB")
   * - Hai mã đầy đủ nhiều đoạn khác nhau ("ONL-CSA29" vs "BH-C4K-PTB36-ONL-HB") -> trả false.
   */
  function isSameClassCode(codeA, codeB) {
    const a = String(codeA || "")
      .trim()
      .toUpperCase();
    const b = String(codeB || "")
      .trim()
      .toUpperCase();
    if (!a || !b) return true;
    if (a === b) return true;

    const tokensA = a.match(/[A-Z0-9]+/g) || [];
    const tokensB = b.match(/[A-Z0-9]+/g) || [];
    if (tokensA.length === 1 && tokensB.length > 1) {
      return tokensB.includes(tokensA[0]);
    }
    if (tokensB.length === 1 && tokensA.length > 1) {
      return tokensA.includes(tokensB[0]);
    }
    return false;
  }

  /** Kiểm tra hàng đợi CodeLuma hiện tại có thuộc ĐÚNG lớp đang mở trên LMS không. */
  function isQueueForCurrentLmsClass(queue) {
    if (!queue || !Array.isArray(queue.students) || queue.students.length === 0) {
      return false;
    }

    const lmsCode = (activeLmsClassCode || detectActiveLmsClassCode() || "").trim();
    if (queue.classCode && lmsCode) {
      return isSameClassCode(queue.classCode, lmsCode);
    }

    // Fallback theo danh sách học viên đang hiển thị trên bảng nếu không đọc được mã lớp
    const nameNodes = document.querySelectorAll(
      "table.MuiTable-root tbody tr.MuiTableRow-root .full-name .name-display"
    );
    if (nameNodes.length === 0) {
      // Đang ở ngoài màn chi tiết bảng học viên -> không hiện cảnh báo lệch lớp gây nhiễu
      return false;
    }
    for (const node of nameNodes) {
      const name = (node.textContent || "").trim();
      if (name && findMatchingStudent(name, queue)) {
        return true;
      }
    }
    return false;
  }

  /** Yêu cầu lms-page-reader.js đọc nhanh mã lớp + số buổi thực tế đang mở. */
  function requestLmsPageInfo() {
    const requestId = `info-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    return new Promise((resolve) => {
      let done = false;
      function finish(info) {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        clearTimeout(timer);
        resolve(info);
      }
      function onMsg(event) {
        if (event.source !== window) return;
        const data = event.data;
        if (
          !data ||
          data.source !== "codeluma-lms-page-reader" ||
          data.type !== "LMS_PAGE_INFO_RESULT" ||
          data.requestId !== requestId
        ) {
          return;
        }
        finish(data.ok && data.info ? data.info : null);
      }
      window.addEventListener("message", onMsg);
      const timer = setTimeout(() => finish(null), 400);
      window.postMessage(
        {
          source: "codeluma-lms-content",
          type: "READ_LMS_PAGE_INFO",
          requestId,
        },
        "*"
      );
    });
  }

  async function refreshLmsPageInfo() {
    const info = await requestLmsPageInfo();
    if (info && info.classCode) {
      activeLmsClassCode = info.classCode;
      activeLmsCourseName = info.courseName || "";
      activeLmsCourseShortName = info.courseShortName || "";
      activeLmsSessionFromReader = info.sessionNumber || null;
    } else {
      activeLmsClassCode = "";
      activeLmsCourseName = "";
      activeLmsCourseShortName = "";
      activeLmsSessionFromReader = null;
    }
  }

  /** Kiểm tra dòng học viên trên bảng LMS đã có nhận xét (Pending / Approved) ở cột Comment chưa. */
  function rowHasSavedLmsComment(row) {
    const commentBtn = Array.from(row.querySelectorAll("button")).find((b) =>
      normalizeText(b.textContent).includes("nhận xét học sinh")
    );
    const commentCell = commentBtn?.closest("td") || row.querySelectorAll("td")[1];
    if (!commentCell) return false;

    const clone = commentCell.cloneNode(true);
    clone
      .querySelectorAll(`[${ROW_BADGE_ATTR}], button`)
      .forEach((el) => el.remove());
    const statusText = normalizeText(clone.textContent || "");
    return statusText.includes("pending") || statusText.includes("approved");
  }

  /** Yêu cầu lms-page-reader.js (MAIN world) đọc danh sách bình luận Sản phẩm học viên từ React props. */
  function requestStudentProductComments() {
    const requestId = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    return new Promise((resolve) => {
      let done = false;
      function finish(items) {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        clearTimeout(timer);
        resolve(items);
      }
      function onMsg(event) {
        if (event.source !== window) return;
        const data = event.data;
        if (
          !data ||
          data.source !== "codeluma-lms-page-reader" ||
          data.type !== "STUDENT_PRODUCTS_RESULT" ||
          data.requestId !== requestId
        ) {
          return;
        }
        finish(Array.isArray(data.items) ? data.items : []);
      }
      window.addEventListener("message", onMsg);
      const timer = setTimeout(() => finish([]), 450);
      window.postMessage(
        {
          source: "codeluma-lms-content",
          type: "READ_STUDENT_PRODUCTS",
          requestId,
        },
        "*"
      );
    });
  }

  async function refreshStudentProductsCache() {
    const items = await requestStudentProductComments();
    if (!items.length) return;
    const nextMap = new Map();
    for (const entry of items) {
      if (entry.studentName && Array.isArray(entry.comments)) {
        nextMap.set(normalizeText(entry.studentName), entry.comments);
        nextMap.set(stripDiacritics(entry.studentName), entry.comments);
      }
    }
    productCommentsByStudent = nextMap;
  }

  /**
   * Trích xuất điểm Thực hành (quy về thang 5) và danh sách câu Trắc nghiệm đúng (1..10)
   * từ bình luận "Sản phẩm của học sinh" (hoặc từ gradingSummary bên CodeLuma).
   */
  function parseCheckpointScoresFromText(rawText) {
    const text = String(rawText || "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/\r\n/g, "\n");
    if (!text.trim()) {
      return { practiceScore: null, correctQuestions: null, quizTotal: null };
    }

    // 1. Điểm Thực hành: "Thực hành: 70/100" -> 3.5, "98/100" -> 4.9, làm tròn tối đa 2 chữ số thập phân, trần 5 điểm
    let practiceScore = null;
    const ratioMatch = text.match(
      /(?:điểm\s*)?(?:thực\s*hành|practice)(?:\s*\([^)]*\))?\s*[:\-]\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/i
    );
    if (ratioMatch) {
      const got = parseFloat(ratioMatch[1].replace(",", "."));
      const max = parseFloat(ratioMatch[2].replace(",", "."));
      if (!Number.isNaN(got) && !Number.isNaN(max) && max > 0) {
        const scaled = (got / max) * 5;
        practiceScore = Number(Math.min(5, Math.max(0, scaled)).toFixed(2));
      }
    } else {
      const directMatch = text.match(
        /(?:điểm\s*)?(?:thực\s*hành|practice)(?:\s*\([^)]*\))?\s*[:\-]\s*(\d+(?:[.,]\d+)?)\s*(?:điểm)?(?:\s|$|\n)/i
      );
      if (directMatch) {
        const val = parseFloat(directMatch[1].replace(",", "."));
        if (!Number.isNaN(val) && val >= 0) {
          const scaled = val > 5 && val <= 100 ? (val / 100) * 5 : val;
          practiceScore = Number(Math.min(5, Math.max(0, scaled)).toFixed(2));
        }
      }
    }

    // 2. Trắc nghiệm (1..10): ưu tiên danh sách cụ thể "Đúng: 1, 2, 3..."
    let correctQuestions = null;
    let quizTotal = null;

    const theoryMatch = text.match(
      /(?:lý\s*thuyết|trắc\s*nghiệm)\s*[:\-]\s*(\d+)\s*\/\s*(\d+)/i
    );
    const theoryGot = theoryMatch ? Number(theoryMatch[1]) : null;
    if (theoryMatch) {
      quizTotal = Number(theoryMatch[2]);
    }

    const quizSectionMatch = text.match(
      /trắc\s*nghiệm[\s\S]*?đúng\s*[:\-]\s*([0-9,\s]+)/i
    );
    const genericRightMatch = text.match(/(?:^|\n)\s*đúng\s*[:\-]\s*([0-9,\s]+)/i);
    const rightListStr = quizSectionMatch?.[1] || genericRightMatch?.[1] || "";

    const wrongSectionMatch = text.match(
      /trắc\s*nghiệm[\s\S]*?sai\s*[:\-]\s*([0-9,\s]+)/i
    );
    const genericWrongMatch = text.match(/(?:^|\n)\s*sai\s*[:\-]\s*([0-9,\s]+)/i);
    const wrongListStr = wrongSectionMatch?.[1] || genericWrongMatch?.[1] || "";

    if (rightListStr) {
      const nums = rightListStr
        .split(/[^0-9]+/)
        .map((s) => Number(s))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10);
      if (nums.length > 0) {
        correctQuestions = new Set(nums);
      }
    } else if (wrongListStr) {
      const wrongNums = new Set(
        wrongListStr
          .split(/[^0-9]+/)
          .map((s) => Number(s))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10)
      );
      if (wrongNums.size > 0) {
        const total = Math.min(10, quizTotal && quizTotal > 0 ? quizTotal : 10);
        const derived = new Set();
        for (let q = 1; q <= total; q++) {
          if (!wrongNums.has(q)) derived.add(q);
        }
        if (theoryGot === null || derived.size === theoryGot) {
          correctQuestions = derived;
        }
      }
    } else if (theoryGot !== null && quizTotal !== null && quizTotal > 0) {
      // Nếu đúng hết (10/10) hoặc sai hết (0/10) thì biết chắc 100% các câu không cần đoán
      if (theoryGot === quizTotal) {
        const maxQ = Math.min(10, quizTotal);
        correctQuestions = new Set(
          Array.from({ length: maxQ }, (_, idx) => idx + 1)
        );
      } else if (theoryGot === 0) {
        correctQuestions = new Set();
      }
    } else if (/em làm đúng tất cả các câu/i.test(text)) {
      correctQuestions = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    }

    return { practiceScore, correctQuestions, quizTotal };
  }

  /** Tìm dữ liệu điểm Checkpoint tốt nhất cho 1 học viên (ưu tiên Sản phẩm học viên trên LMS -> lùi về gradingSummary từ CodeLuma). */
  function resolveCheckpointScoresForStudent(lmsName, studentItem) {
    const candidates = [];
    const fromLms =
      productCommentsByStudent.get(normalizeText(lmsName)) ||
      productCommentsByStudent.get(stripDiacritics(lmsName)) ||
      [];
    for (const c of fromLms) {
      candidates.push({ text: c, source: "Sản phẩm học sinh" });
    }
    if (studentItem?.gradingSummary && studentItem.gradingSummary.trim()) {
      candidates.push({ text: studentItem.gradingSummary, source: "CodeLuma" });
    }

    let bestPractice = null;
    let bestQuiz = null;
    let sourceLabel = "";

    for (const cand of candidates) {
      const parsed = parseCheckpointScoresFromText(cand.text);
      if (bestPractice === null && parsed.practiceScore !== null) {
        bestPractice = parsed.practiceScore;
        sourceLabel = cand.source;
      }
      if (bestQuiz === null && parsed.correctQuestions !== null) {
        bestQuiz = parsed.correctQuestions;
        if (!sourceLabel) sourceLabel = cand.source;
      }
      if (bestPractice !== null && bestQuiz !== null) break;
    }

    return {
      practiceScore: bestPractice,
      correctQuestions: bestQuiz,
      source: sourceLabel,
    };
  }

  /** Khớp học viên giữa tên hiển thị trên LMS và danh sách CodeLuma đã gửi. */
  function findMatchingStudent(lmsName, queue) {
    if (!queue || !Array.isArray(queue.students) || !lmsName) return null;
    const normTarget = normalizeText(lmsName);
    const asciiTarget = stripDiacritics(lmsName);

    const exact = queue.students.find(
      (s) => normalizeText(s.studentName) === normTarget
    );
    if (exact) return { student: exact, matchType: "exact" };

    const exactAscii = queue.students.find(
      (s) => stripDiacritics(s.studentName) === asciiTarget
    );
    if (exactAscii) return { student: exactAscii, matchType: "exact" };

    const suffixMatches = queue.students.filter((s) => {
      const a = stripDiacritics(s.studentName);
      return (
        a.length >= 4 &&
        (asciiTarget.endsWith(" " + a) || a.endsWith(" " + asciiTarget))
      );
    });
    if (suffixMatches.length === 1) {
      return { student: suffixMatches[0], matchType: "fuzzy" };
    }

    return null;
  }

  function isStudentFilled(studentName, queue) {
    const norm = normalizeText(studentName);
    const ascii = stripDiacritics(studentName);
    if (lmsCompletedStudentKeys.has(norm) || lmsCompletedStudentKeys.has(ascii)) {
      return true;
    }
    if (!queue || !Array.isArray(queue.filledKeys)) return false;
    return queue.filledKeys.includes(norm);
  }

  /** Đặt giá trị input/textarea chuẩn React (MUI Controlled Input). */
  function setNativeValue(element, value) {
    const proto =
      element.tagName === "TEXTAREA"
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
    if (descriptor && descriptor.set) {
      descriptor.set.call(element, value);
    } else {
      element.value = value;
    }
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }

  /** Nhờ lms-page-reader.js (MAIN world) gọi trực tiếp React onBlur cho ô số uncontrolled. */
  function requestCommitInputBlur(inputEl, formattedValue) {
    const requestId = `blur-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    inputEl.setAttribute("data-codeluma-commit-blur", "1");
    return new Promise((resolve) => {
      let done = false;
      function finish(ok) {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        clearTimeout(timer);
        inputEl.removeAttribute("data-codeluma-commit-blur");
        resolve(ok);
      }
      function onMsg(event) {
        if (event.source !== window) return;
        const data = event.data;
        if (
          !data ||
          data.source !== "codeluma-lms-page-reader" ||
          data.type !== "COMMIT_INPUT_BLUR_RESULT" ||
          data.requestId !== requestId
        ) {
          return;
        }
        finish(Boolean(data.ok));
      }
      window.addEventListener("message", onMsg);
      const timer = setTimeout(() => finish(false), 350);
      window.postMessage(
        {
          source: "codeluma-lms-content",
          type: "COMMIT_INPUT_BLUR",
          requestId,
          value: formattedValue,
        },
        "*"
      );
    });
  }

  /**
   * Điền & commit chuẩn cho ô số trên MindX LMS (Practice score & Demo Score):
   * MindX LMS dùng input uncontrolled (`defaultValue`) chỉ lưu vào React state khi `onBlur`
   * (React 18 nghe sự kiện `focusout` chứ KHÔNG nghe `blur` tổng hợp).
   */
  async function commitNumericInput(inputEl, formattedValue) {
    inputEl.focus();
    setNativeValue(inputEl, formattedValue);
    await sleep(30);
    inputEl.dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, cancelable: true })
    );
    inputEl.blur();
    await sleep(30);
    // Đảm bảo tuyệt đối React state nhận giá trị kể cả khi cửa sổ không có focus OS
    await requestCommitInputBlur(inputEl, formattedValue);
    await sleep(40);
  }

  /** Đổi plain text (kể cả gạch đầu dòng `- ...`) sang HTML <p> cho ReactQuill. */
  function textToQuillHtml(text) {
    const normalized = String(text || "").replace(/\r\n/g, "\n").trim();
    if (!normalized) return "<p><br></p>";
    return normalized
      .split("\n")
      .map((line) => {
        const trimmed = line.trim();
        return trimmed ? `<p>${escapeHtml(trimmed)}</p>` : "<p><br></p>";
      })
      .join("");
  }

  /** Điền nội dung vào trình soạn thảo ReactQuill (.ql-editor) và kích hoạt onChange. */
  async function fillQuillEditor(editorEl, plainText) {
    if (!editorEl || !plainText) return false;
    const html = textToQuillHtml(plainText);
    editorEl.focus();

    editorEl.innerHTML = html;
    editorEl.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        cancelable: true,
        inputType: "insertText",
      })
    );
    editorEl.dispatchEvent(new Event("change", { bubbles: true }));
    editorEl.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
    await sleep(40);
    return true;
  }

  /** Tìm danh sách tất cả các khối tiêu chí ĐNL (5 radio 1..5 + textarea) trong dialog. */
  function findDnlCriterionBlocks(dialog) {
    const blocks = [];
    const seenContainers = new Set();

    const multilines = dialog.querySelectorAll(".MuiInputBase-multiline");
    for (const ml of multilines) {
      let node = ml.parentElement;
      let depth = 0;
      let matchedBlock = null;

      while (node && node !== dialog && depth < 6) {
        const radios = node.querySelectorAll('.MuiRadio-root input[type="radio"]');
        if (radios.length === 5 && !seenContainers.has(node)) {
          const cleanWhole = getCleanLabelText(node);
          const matcher = DNL_MATCHERS.find((m) =>
            m.patterns.some((p) => cleanWhole.includes(p))
          );
          if (matcher) {
            matchedBlock = {
              key: matcher.key,
              container: node,
              radios: Array.from(radios),
            };
            seenContainers.add(node);
            break;
          }
        }
        node = node.parentElement;
        depth++;
      }

      if (matchedBlock) {
        blocks.push(matchedBlock);
      }
    }

    return blocks;
  }

  /** Tìm đúng nút radio tương ứng mức điểm 1..5 trong 1 khối tiêu chí ĐNL. */
  function findRadioForScore(radios, score) {
    const targetText = String(score);
    for (const input of radios) {
      const wrapper = input.closest(".MuiRadio-root")?.parentElement;
      if (wrapper) {
        const labelCandidate = normalizeText(wrapper.textContent || "");
        if (labelCandidate === targetText) {
          return input;
        }
      }
    }
    return radios[score - 1] || null;
  }

  /**
   * Điền 1 tiêu chí ĐNL theo ĐÚNG THỨ TỰ BẮT BUỘC:
   * 1. Click trực tiếp <input type="radio"> điểm (1..5) TRƯỚC.
   * 2. Chờ React cập nhật xong (120ms).
   * 3. Ghi đè nhận xét tùy chỉnh của CodeLuma vào <textarea> thật (bỏ shadow readonly).
   */
  async function fillSingleDnlBlock(block, evalData) {
    const score = Math.min(5, Math.max(1, Math.round(Number(evalData.score) || 4)));
    const comment = String(evalData.comment || "").trim();

    const targetRadio = findRadioForScore(block.radios, score);
    if (targetRadio && !targetRadio.checked) {
      targetRadio.focus();
      targetRadio.click();
      await sleep(120);

      if (!targetRadio.checked) {
        targetRadio.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true })
        );
        await sleep(120);
      }
    }

    if (comment) {
      const getEditableTextarea = () =>
        block.container.querySelector(
          'textarea:not([readonly]):not([aria-hidden="true"])'
        );

      const ta = getEditableTextarea();
      if (ta) {
        ta.focus();
        setNativeValue(ta, comment);
        await sleep(60);
        const taAgain = getEditableTextarea();
        if (taAgain && taAgain.value !== comment) {
          setNativeValue(taAgain, comment);
          await sleep(40);
        }
        if (taAgain) {
          taAgain.dispatchEvent(new Event("blur", { bubbles: true }));
        }
        return true;
      }
    }

    return Boolean(targetRadio);
  }

  /**
   * Tự tích chọn radio `0` ở mục "KHẢO SÁT ĐÁNH GIÁ CHẤT LƯỢNG DỊCH VỤ - DÀNH CHO PHỤ HUYNH"
   * (khi tích chọn, MindX LMS tự điền sẵn đường link/nội dung khảo sát vào ô text bên dưới).
   */
  async function selectParentSurveyRadio(dialog) {
    let surveyRadio = null;

    const findFromSeed = (seedEl) => {
      let node = seedEl.parentElement;
      let depth = 0;
      while (node && node !== dialog && depth < 6) {
        const radios = node.querySelectorAll('.MuiRadio-root input[type="radio"]');
        if (radios.length === 1) {
          const cleanText = getCleanLabelText(node);
          if (
            cleanText.includes("khảo sát đánh giá chất lượng") ||
            (cleanText.includes("khảo sát") && cleanText.includes("phụ huynh"))
          ) {
            return radios[0];
          }
        }
        node = node.parentElement;
        depth++;
      }
      return null;
    };

    for (const ml of dialog.querySelectorAll(".MuiInputBase-multiline")) {
      const found = findFromSeed(ml);
      if (found) {
        surveyRadio = found;
        break;
      }
    }

    if (!surveyRadio) {
      for (const radio of dialog.querySelectorAll('.MuiRadio-root input[type="radio"]')) {
        const found = findFromSeed(radio);
        if (found) {
          surveyRadio = found;
          break;
        }
      }
    }

    if (!surveyRadio) return false;

    if (!surveyRadio.checked) {
      surveyRadio.focus();
      surveyRadio.click();
      await sleep(120);

      if (!surveyRadio.checked) {
        surveyRadio.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true })
        );
        await sleep(120);
      }
    }

    return Boolean(surveyRadio.checked);
  }

  /**
   * Điền phần "Practice And Quiz Scores" ([ĐNL2024] Checkpoint) ở Buổi 5 / Buổi 9:
   * - Practice score (input không disabled cạnh nhãn "Practice score", thang 0..5)
   * - 10 checkbox câu trắc nghiệm ("1. (0.5 point)" .. "10. (0.5 point)")
   */
  async function fillCheckpointScoreSection(dialog, scores) {
    if (!scores) return { practiceFilled: false, quizCount: null };

    const headings = Array.from(dialog.querySelectorAll("h4, h5, h6"));
    const cpHeading = headings.find((h) => {
      const t = normalizeText(h.textContent);
      return t.includes("practice and quiz") || t.includes("checkpoint");
    });

    // Leo lên từ tiêu đề tối đa 4 cấp đến khối thực sự chứa input điểm / checkbox trắc nghiệm
    let section = dialog;
    if (cpHeading) {
      let node = cpHeading.parentElement;
      let depth = 0;
      while (node && node !== dialog && depth < 4) {
        const hasCpControls = Boolean(
          node.querySelector(
            'span[aria-label*="trả lời đúng"] input[type="checkbox"], input[type="number"]:not([disabled])'
          )
        );
        if (hasCpControls) {
          section = node;
          break;
        }
        node = node.parentElement;
        depth++;
      }
    }

    let practiceFilled = false;
    let quizCount = null;

    // 1. Tích 10 checkbox Trắc nghiệm TRƯỚC để tránh re-render làm mất giá trị uncontrolled của Practice score
    if (scores.correctQuestions instanceof Set) {
      const ariaBoxes = Array.from(
        section.querySelectorAll(
          'span[aria-label*="trả lời đúng"] input[type="checkbox"]'
        )
      );
      const checkboxes =
        ariaBoxes.length > 0
          ? ariaBoxes
          : Array.from(
              section.querySelectorAll('.MuiCheckbox-root input[type="checkbox"]')
            ).filter((cb) => {
              const txt = cb.closest(".MuiCheckbox-root")?.parentElement?.textContent || "";
              return /\b\d{1,2}\s*\.\s*\(/.test(txt);
            });

      let matchedAny = false;
      for (let idx = 0; idx < checkboxes.length; idx++) {
        const cb = checkboxes[idx];
        const rowContainer =
          cb.closest('span[aria-label*="trả lời đúng"]')?.parentElement ||
          cb.closest(".MuiCheckbox-root")?.parentElement;
        const rowText = (rowContainer?.textContent || "").trim();
        const qMatch = rowText.match(/\b(\d{1,2})\s*\.\s*\(/);
        const qNum = qMatch ? Number(qMatch[1]) : idx + 1;
        if (qNum < 1 || qNum > 10) continue;

        matchedAny = true;
        const shouldCheck = scores.correctQuestions.has(qNum);
        if (cb.checked !== shouldCheck) {
          cb.focus();
          cb.click();
          await sleep(35);
        }
      }

      if (matchedAny) {
        quizCount = scores.correctQuestions.size;
        await sleep(80);
      }
    }

    // 2. Điền & commit Practice score SAU CÙNG (thang 0..5, làm tròn 2 chữ số thập phân)
    if (scores.practiceScore !== null) {
      const candidateInputs = Array.from(
        section.querySelectorAll(
          'input[type="number"]:not([disabled]), input[type="text"]:not([disabled])'
        )
      );
      // Nhãn "Practice score:" nằm cách <input> 5 cấp cha -> leo tối đa 6 cấp để đối chiếu
      const labeledInput = candidateInputs.find((inp) => {
        let cur = inp.parentElement;
        for (let lvl = 0; lvl < 6 && cur && cur !== section; lvl++) {
          const txt = normalizeText(cur.textContent || "");
          if (
            txt.includes("practice score") &&
            !txt.includes("checkpoint score")
          ) {
            return true;
          }
          cur = cur.parentElement;
        }
        return false;
      });
      const fallbackNumber = candidateInputs.find(
        (inp) => inp.type === "number"
      );
      const practiceInput = labeledInput || fallbackNumber || null;

      if (practiceInput) {
        const clamped = Math.min(5, Math.max(0, Number(scores.practiceScore)));
        const formatted = Number(clamped.toFixed(2)).toString();
        await commitNumericInput(practiceInput, formatted);
        // Kiểm tra lại nếu DOM vừa bị React vẽ lại và đặt về trống
        if (practiceInput.value !== formatted) {
          await commitNumericInput(practiceInput, formatted);
        }
        practiceFilled = practiceInput.value === formatted;
      }
    }

    return { practiceFilled, quizCount };
  }

  /** Tìm ReactQuill của mục "Đánh giá chung" (tránh nhầm panel của extension khác). */
  function findGeneralCommentQuill(dialog) {
    const quills = Array.from(dialog.querySelectorAll(".quill"));
    for (const q of quills) {
      if (q.closest("#mindx-comment-extension-panel")) continue;
      let parent = q.parentElement;
      for (let i = 0; i < 4 && parent && parent !== dialog; i++) {
        const text = getCleanLabelText(parent);
        if (text.includes("đánh giá chung")) {
          const editor = q.querySelector('.ql-editor[contenteditable="true"]');
          if (editor) return editor;
        }
        parent = parent.parentElement;
      }
    }
    for (const q of quills) {
      if (q.closest("#mindx-comment-extension-panel")) continue;
      const editor = q.querySelector('.ql-editor[contenteditable="true"]');
      if (editor) return editor;
    }
    return null;
  }

  /**
   * Tìm dòng nhãn của 1 ô điểm Demo: leo dần từ input lên tới khối NHỎ NHẤT vừa
   * chỉ chứa đúng 1 ô nhập vừa có nhãn tiêu chí. MUI bọc input 3 lớp
   * (InputBase → div → jss…) nên nhãn nằm ở cha cấp 4 — cách cũ
   * `closest("div").parentElement` chỉ tới cấp 2, đọc ra chuỗi rỗng và bỏ qua
   * cả 5 ô (đo trên LMS thật 2026-12-28).
   */
  function findDemoRowForInput(input, section) {
    let el = input.parentElement;
    for (let depth = 0; depth < 8 && el && el !== section.parentElement; depth++) {
      const inputCount = el.querySelectorAll(
        "input:not([disabled]):not([type='radio']):not([type='checkbox'])"
      ).length;
      if (inputCount > 1) return null; // Đã leo sang khối chứa nhiều dòng.
      const rowText = normalizeText(el.textContent || "");
      const matcher = DEMO_MATCHERS.find((m) =>
        m.patterns.some((p) => rowText.includes(p))
      );
      if (matcher) return { rowText, matcher };
      el = el.parentElement;
    }
    return null;
  }

  /** Điền các ô điểm Demo Score (Buổi 14 — Kn numeric inputs commit trên onBlur). */
  async function fillDemoScoreSection(dialog, demoScore) {
    if (!demoScore || typeof demoScore !== "object") return 0;
    const headings = Array.from(dialog.querySelectorAll("h4, h5, h6"));
    const demoHeading = headings.find((h) =>
      normalizeText(h.textContent).includes("demo score")
    );
    if (!demoHeading) return 0;

    const section = demoHeading.parentElement || dialog;
    const inputs = Array.from(
      section.querySelectorAll(
        "input:not([disabled]):not([type='radio']):not([type='checkbox'])"
      )
    );

    let filledCount = 0;
    for (const input of inputs) {
      const found = findDemoRowForInput(input, section);
      if (!found) continue;
      const { rowText, matcher } = found;

      const rawVal = Number(demoScore[matcher.key]);
      if (Number.isNaN(rawVal)) continue;

      const maxMatch = rowText.match(/\(([\d.]+)\s*điểm\)/i);
      const maxScore = maxMatch ? parseFloat(maxMatch[1]) : 5.0;
      const clamped = Math.min(maxScore, Math.max(0, rawVal));
      const formatted = Number(clamped.toFixed(2)).toString();

      await commitNumericInput(input, formatted);
      filledCount++;
    }
    return filledCount;
  }

  /** Điền 3 mục Thư từ MindX (Buổi 14 — dựa theo placeholder `@...` hoặc nhãn). */
  async function fillMindxLetterSection(dialog, mindxLetter) {
    if (!mindxLetter || typeof mindxLetter !== "object") return 0;
    const headings = Array.from(dialog.querySelectorAll("h4, h5, h6"));
    const letterHeading = headings.find((h) =>
      normalizeText(h.textContent).includes("thư từ mindx")
    );
    if (!letterHeading) return 0;

    const section = letterHeading.parentElement || dialog;
    const fields = Array.from(
      section.querySelectorAll(
        'textarea:not([readonly]):not([aria-hidden="true"]), input[type="text"]:not([disabled]), .ql-editor[contenteditable="true"]'
      )
    );

    let filledCount = 0;
    for (const field of fields) {
      const placeholder = normalizeText(field.getAttribute("placeholder") || "");
      const containerText = normalizeText(
        field.closest(".MuiGrid-item, .MuiFormControl-root")?.textContent ||
          field.parentElement?.parentElement?.textContent ||
          ""
      );
      const combined = `${placeholder} ${containerText}`;
      const matcher = LETTER_MATCHERS.find((m) =>
        m.patterns.some((p) => combined.includes(p))
      );
      if (!matcher) continue;

      const value = String(mindxLetter[matcher.key] || "").trim();
      if (!value) continue;

      if (field.getAttribute("contenteditable") === "true") {
        await fillQuillEditor(field, value);
      } else {
        field.focus();
        setNativeValue(field, value);
        await sleep(30);
        field.dispatchEvent(new Event("blur", { bubbles: true }));
      }
      filledCount++;
    }
    return filledCount;
  }

  /**
   * Đảm bảo modal đang ở Edit Mode và đúng chế độ By-Areas.
   */
  async function ensureEditAndByAreasMode(dialog, needsByAreas) {
    const hasEditors = () =>
      Boolean(
        dialog.querySelector(
          '.ql-editor[contenteditable="true"], textarea:not([readonly]):not([aria-hidden="true"])'
        )
      );

    if (!hasEditors()) {
      const previewEl = dialog.querySelector(".actionContainer")?.nextElementSibling;
      if (previewEl) {
        previewEl.click();
        for (let i = 0; i < 30; i++) {
          await sleep(80);
          if (hasEditors()) break;
        }
      }
    }

    if (needsByAreas) {
      const modeSwitch = dialog.querySelector(
        'span[aria-label*="by-areas"] input[type="checkbox"], span[aria-label*="manual mode"] input[type="checkbox"]'
      );
      if (modeSwitch && modeSwitch.checked) {
        modeSwitch.click();
        await sleep(200);
      }
    }
  }

  /** Chạy toàn bộ quy trình tự điền cho 1 học viên trong modal đang mở (KHÔNG bấm Save). */
  async function fillModalForStudent(dialog, lmsStudentName, studentItem, statusEl) {
    if (fillInProgress) return;
    fillInProgress = true;

    try {
      await refreshStudentProductsCache();
      const checkpointScores = resolveCheckpointScoresForStudent(
        lmsStudentName,
        studentItem
      );

      const hasDnl = Boolean(
        studentItem?.dnlEvaluations &&
          Object.keys(studentItem.dnlEvaluations).length > 0
      );
      const hasDemo = Boolean(studentItem?.demoScore);
      const hasLetter = Boolean(
        studentItem?.mindxLetter &&
          (studentItem.mindxLetter.learned_from_mindx ||
            studentItem.mindxLetter.suggestions_from_mindx ||
            studentItem.mindxLetter.future_direction)
      );
      const hasCheckpointScores =
        checkpointScores.practiceScore !== null ||
        checkpointScores.correctQuestions !== null;

      if (statusEl) {
        statusEl.textContent = "⏳ Đang mở chế độ sửa & điền dữ liệu...";
        statusEl.style.color = "#4f46e5";
      }

      await ensureEditAndByAreasMode(
        dialog,
        hasDnl || hasDemo || hasLetter || hasCheckpointScores
      );

      const summaryParts = [];

      // 1. Điền 9 tiêu chí ĐNL (nếu có)
      if (hasDnl) {
        const blocks = findDnlCriterionBlocks(dialog);
        let dnlFilled = 0;
        for (const block of blocks) {
          const evalData = studentItem.dnlEvaluations[block.key];
          if (!evalData) continue;
          const ok = await fillSingleDnlBlock(block, evalData);
          if (ok) dnlFilled++;
        }
        if (dnlFilled > 0) {
          summaryParts.push(`${dnlFilled} ĐNL`);
        }
      }

      // 1b. Tự tích chọn mục "KHẢO SÁT ĐÁNH GIÁ CHẤT LƯỢNG DỊCH VỤ - DÀNH CHO PHỤ HUYNH" (radio 0)
      if (await selectParentSurveyRadio(dialog)) {
        summaryParts.push("Khảo sát PH");
      }

      // 2. Điền điểm Thực hành & Trắc nghiệm từ "Sản phẩm của học sinh" (Buổi 5, 9)
      if (hasCheckpointScores) {
        const cpRes = await fillCheckpointScoreSection(dialog, checkpointScores);
        if (cpRes.practiceFilled) {
          summaryParts.push(`Thực hành ${checkpointScores.practiceScore}/5`);
        }
        if (cpRes.quizCount !== null) {
          summaryParts.push(`Trắc nghiệm ${cpRes.quizCount}/10`);
        }
      }

      // 3. Điền Demo Score (Buổi 14, nếu có)
      if (hasDemo) {
        const demoFilled = await fillDemoScoreSection(
          dialog,
          studentItem.demoScore
        );
        if (demoFilled > 0) {
          summaryParts.push(`${demoFilled} mục Demo`);
        }
      }

      // 4. Điền Đánh giá chung (ReactQuill — tất cả 14 buổi)
      if (studentItem?.comment && studentItem.comment.trim()) {
        const quillEditor = findGeneralCommentQuill(dialog);
        if (quillEditor) {
          await fillQuillEditor(quillEditor, studentItem.comment);
          summaryParts.push("Đánh giá chung");
        }
      }

      // 5. Điền Thư từ MindX (Buổi 14, nếu có)
      if (hasLetter) {
        const letterFilled = await fillMindxLetterSection(
          dialog,
          studentItem.mindxLetter
        );
        if (letterFilled > 0) {
          summaryParts.push(`${letterFilled} mục Thư MindX`);
        }
      }

      if (summaryParts.length > 0) {
        if (studentItem?.studentName) {
          chrome.runtime.sendMessage(
            {
              type: "CODELUMA_MARK_FILLED",
              studentName: studentItem.studentName,
            },
            (res) => {
              if (res?.queue) {
                currentQueue = res.queue;
                scanPage();
              }
            }
          );
        }

        const missingQuizNote =
          hasCheckpointScores &&
          checkpointScores.practiceScore !== null &&
          checkpointScores.correctQuestions === null
            ? " (Sản phẩm không ghi phần Trắc nghiệm)"
            : "";

        if (statusEl) {
          statusEl.textContent = `✓ Đã điền ${summaryParts.join(" + ")}${missingQuizNote} — Soát lại rồi bấm Save!`;
          statusEl.style.color = "#059669";
        }
      } else if (statusEl) {
        statusEl.textContent =
          "⚠️ Không tìm thấy ô tương ứng để điền (hãy kiểm tra đã mở chế độ sửa chưa).";
        statusEl.style.color = "#d97706";
      }
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `✕ Lỗi khi điền: ${err instanceof Error ? err.message : String(err)}`;
        statusEl.style.color = "#dc2626";
      }
    } finally {
      fillInProgress = false;
    }
  }

  /** Mô tả ngắn dữ liệu sẵn có cho 1 học viên (gồm cả điểm đọc từ Sản phẩm học sinh). */
  function describeStudentPayload(studentItem, cpScores) {
    const tags = [];
    if (studentItem?.comment?.trim()) tags.push("Đánh giá chung");
    const dnlCount = studentItem?.dnlEvaluations
      ? Object.keys(studentItem.dnlEvaluations).length
      : 0;
    if (dnlCount > 0) tags.push(`${dnlCount} ĐNL`);
    if (cpScores?.practiceScore !== null && cpScores?.practiceScore !== undefined) {
      tags.push(`TH ${cpScores.practiceScore}/5`);
    }
    if (cpScores?.correctQuestions instanceof Set) {
      tags.push(`TN ${cpScores.correctQuestions.size}/10`);
    }
    if (studentItem?.demoScore) tags.push("Demo");
    if (
      studentItem?.mindxLetter &&
      (studentItem.mindxLetter.learned_from_mindx ||
        studentItem.mindxLetter.suggestions_from_mindx ||
        studentItem.mindxLetter.future_direction)
    ) {
      tags.push("Thư MindX");
    }
    return tags.join(" • ") || "Không có nội dung";
  }

  /** Gắn thanh công cụ gọn vào đầu modal "Nhận xét học sinh" trên LMS. */
  function attachModalToolbar(dialog) {
    if (!dialog) return;

    const studentHeading = dialog.querySelector("h3");
    const lmsStudentName = studentHeading?.textContent?.trim() || "";
    if (!lmsStudentName || lmsStudentName === "Nhận xét học sinh") return;

    const hasReviewHeader = Array.from(dialog.querySelectorAll("h3")).some((h) =>
      normalizeText(h.textContent).includes("nhận xét học sinh")
    );
    if (!hasReviewHeader) return;

    const effectiveQueue =
      currentQueue && isQueueForCurrentLmsClass(currentQueue)
        ? currentQueue
        : null;
    const matched = effectiveQueue
      ? findMatchingStudent(lmsStudentName, effectiveQueue)
      : null;
    const cpScores = resolveCheckpointScoresForStudent(
      lmsStudentName,
      matched?.student || null
    );
    const hasAutoScores =
      cpScores.practiceScore !== null || cpScores.correctQuestions !== null;

    if (!effectiveQueue?.students?.length && !hasAutoScores) {
      const staleBar = dialog.querySelector(`[${BAR_ATTR}]`);
      if (staleBar) staleBar.remove();
      return;
    }

    const signature = `${lmsStudentName}|${effectiveQueue?.updatedAt || ""}|${activeLmsClassCode}|${cpScores.practiceScore ?? ""}|${cpScores.correctQuestions ? cpScores.correctQuestions.size : ""}`;
    const existingBar = dialog.querySelector(`[${BAR_ATTR}]`);
    if (existingBar && existingBar.getAttribute("data-sig") === signature) {
      return;
    }
    if (existingBar) existingBar.remove();

    const activeSession = detectActiveLmsSessionNumber();
    const sessionMismatch =
      Boolean(effectiveQueue?.sessionNumber) &&
      Boolean(activeSession) &&
      Number(effectiveQueue.sessionNumber) !== Number(activeSession);
    const alreadySavedOnLms =
      lmsCompletedStudentKeys.has(normalizeText(lmsStudentName)) ||
      lmsCompletedStudentKeys.has(stripDiacritics(lmsStudentName));

    const bar = document.createElement("div");
    bar.setAttribute(BAR_ATTR, "1");
    bar.setAttribute("data-sig", signature);
    Object.assign(bar.style, {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "8px",
      padding: "10px 16px",
      background: alreadySavedOnLms
        ? "linear-gradient(90deg, #ecfdf5 0%, #f0fdf4 100%)"
        : "linear-gradient(90deg, #eef2ff 0%, #f5f3ff 100%)",
      borderBottom: alreadySavedOnLms ? "1px solid #a7f3d0" : "1px solid #c7d2fe",
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      fontSize: "13px",
      color: "#1e1b4b",
    });

    const leftWrap = document.createElement("div");
    Object.assign(leftWrap.style, {
      display: "flex",
      flexDirection: "column",
      gap: "2px",
      minWidth: "0",
    });

    const titleRow = document.createElement("div");
    Object.assign(titleRow.style, {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "6px",
      fontWeight: "600",
    });

    const badge = document.createElement("span");
    badge.textContent = `🚀 CodeLuma${effectiveQueue?.classCode ? ` · ${effectiveQueue.classCode}` : ""}${effectiveQueue?.sessionNumber ? ` · Buổi ${effectiveQueue.sessionNumber}` : ""}`;
    Object.assign(badge.style, {
      background: alreadySavedOnLms ? "#059669" : "#4f46e5",
      color: "#ffffff",
      padding: "2px 8px",
      borderRadius: "999px",
      fontSize: "11px",
      fontWeight: "700",
    });
    titleRow.appendChild(badge);

    if (alreadySavedOnLms) {
      const doneTag = document.createElement("span");
      doneTag.textContent = "✅ Đã có nhận xét trên LMS";
      Object.assign(doneTag.style, {
        background: "#dcfce7",
        color: "#15803d",
        border: "1px solid #86efac",
        padding: "2px 8px",
        borderRadius: "999px",
        fontSize: "11px",
        fontWeight: "600",
      });
      titleRow.appendChild(doneTag);
    }

    if (sessionMismatch) {
      const warn = document.createElement("span");
      warn.textContent = `⚠️ LMS: Buổi ${activeSession} ≠ CodeLuma: Buổi ${effectiveQueue.sessionNumber}`;
      Object.assign(warn.style, {
        background: "#fef3c7",
        color: "#b45309",
        border: "1px solid #fcd34d",
        padding: "2px 8px",
        borderRadius: "999px",
        fontSize: "11px",
        fontWeight: "600",
      });
      titleRow.appendChild(warn);
    }

    const statusLine = document.createElement("div");
    Object.assign(statusLine.style, {
      fontSize: "12px",
      color: alreadySavedOnLms ? "#047857" : "#4338ca",
    });

    let selectedStudent = matched?.student || null;

    if (selectedStudent) {
      const fuzzyNote =
        matched.matchType === "fuzzy"
          ? ` (khớp gần đúng: ${selectedStudent.studentName})`
          : "";
      statusLine.textContent = `Sẵn sàng: ${describeStudentPayload(selectedStudent, cpScores)}${fuzzyNote}`;
    } else if (hasAutoScores) {
      statusLine.textContent = `Tìm thấy điểm từ ${cpScores.source}: ${describeStudentPayload(null, cpScores)}`;
    } else {
      statusLine.textContent = `Chưa khớp tự động "${lmsStudentName}" trong danh sách CodeLuma — có thể chọn tay bên phải.`;
      statusLine.style.color = "#6b7280";
    }

    leftWrap.appendChild(titleRow);
    leftWrap.appendChild(statusLine);

    const rightWrap = document.createElement("div");
    Object.assign(rightWrap.style, {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap",
    });

    if (!selectedStudent && effectiveQueue?.students?.length) {
      const select = document.createElement("select");
      Object.assign(select.style, {
        height: "32px",
        padding: "0 8px",
        borderRadius: "6px",
        border: "1px solid #c7d2fe",
        background: "#ffffff",
        fontSize: "12px",
        color: "#1f2937",
      });
      const defaultOpt = document.createElement("option");
      defaultOpt.value = "";
      defaultOpt.textContent = "-- Chọn học viên CodeLuma --";
      select.appendChild(defaultOpt);
      effectiveQueue.students.forEach((s, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = `${s.studentName} (${describeStudentPayload(s, null)})`;
        select.appendChild(opt);
      });
      select.addEventListener("change", () => {
        const idx = Number(select.value);
        selectedStudent =
          select.value !== "" && !Number.isNaN(idx)
            ? effectiveQueue.students[idx]
            : null;
        const canFill = Boolean(selectedStudent || hasAutoScores);
        fillBtn.disabled = !canFill;
        fillBtn.style.opacity = canFill ? "1" : "0.5";
        if (selectedStudent) {
          const updatedCp = resolveCheckpointScoresForStudent(
            lmsStudentName,
            selectedStudent
          );
          statusLine.textContent = `Đã chọn: ${selectedStudent.studentName} — ${describeStudentPayload(selectedStudent, updatedCp)}`;
          statusLine.style.color = "#4338ca";
        }
      });
      rightWrap.appendChild(select);
    }

    const canFillInitial = Boolean(selectedStudent || hasAutoScores);
    const fillBtn = document.createElement("button");
    fillBtn.type = "button";
    fillBtn.textContent = !selectedStudent && hasAutoScores
      ? "🎯 Điền điểm từ Sản phẩm"
      : alreadySavedOnLms
        ? "✨ Điền lại từ CodeLuma"
        : "✨ Điền từ CodeLuma";
    fillBtn.disabled = !canFillInitial;
    Object.assign(fillBtn.style, {
      height: "34px",
      padding: "0 14px",
      borderRadius: "8px",
      border: "none",
      background: alreadySavedOnLms ? "#059669" : "#4f46e5",
      color: "#ffffff",
      fontSize: "13px",
      fontWeight: "600",
      cursor: canFillInitial ? "pointer" : "not-allowed",
      opacity: canFillInitial ? "1" : "0.5",
      boxShadow: "0 1px 3px rgba(79, 70, 229, 0.3)",
    });
    fillBtn.addEventListener("click", async () => {
      if (!selectedStudent && !hasAutoScores) return;
      fillBtn.disabled = true;
      fillBtn.textContent = "⏳ Đang điền...";
      await fillModalForStudent(dialog, lmsStudentName, selectedStudent, statusLine);
      fillBtn.disabled = false;
      fillBtn.textContent = !selectedStudent && hasAutoScores
        ? "🎯 Điền lại điểm"
        : "✨ Điền lại từ CodeLuma";
    });

    rightWrap.appendChild(fillBtn);
    bar.appendChild(leftWrap);
    bar.appendChild(rightWrap);

    if (dialog.children.length >= 2) {
      dialog.insertBefore(bar, dialog.children[1]);
    } else {
      dialog.prepend(bar);
    }
  }

  /**
   * Quét bảng học viên LMS:
   * - Tự động nhận diện các em đã có Pending/Approved ở cột Comment (không cần điền nữa).
   * - Chỉ hiện 1 emoji siêu gọn ✅ (đã điền / Pending) hoặc ❌ (chưa điền, sẵn sàng điền từ CodeLuma)
   *   nằm ngang ngay bên phải nút "Nhận xét học sinh" — không che tên, không đẩy cao dòng,
   *   và chỉ cập nhật DOM khi trạng thái thay đổi (tránh vòng lặp MutationObserver).
   */
  function decorateStudentTableRows() {
    const rows = document.querySelectorAll(
      "table.MuiTable-root tbody tr.MuiTableRow-root"
    );
    const completedSet = new Set();

    const activeSession = detectActiveLmsSessionNumber();
    const hasQueue = Boolean(currentQueue && currentQueue.students?.length);
    const classMismatch = hasQueue && !isQueueForCurrentLmsClass(currentQueue);
    const sessionMismatch =
      hasQueue &&
      !classMismatch &&
      Boolean(currentQueue.sessionNumber) &&
      Boolean(activeSession) &&
      Number(currentQueue.sessionNumber) !== Number(activeSession);

    for (const row of rows) {
      const nameEl = row.querySelector(".full-name .name-display");
      const name = nameEl?.textContent?.trim();
      if (!name) continue;

      const hasLmsComment = rowHasSavedLmsComment(row);
      if (hasLmsComment) {
        completedSet.add(normalizeText(name));
        completedSet.add(stripDiacritics(name));
      }

      const existingBadge = row.querySelector(`[${ROW_BADGE_ATTR}]`);

      if (!hasQueue || classMismatch || sessionMismatch) {
        if (existingBadge) existingBadge.remove();
        continue;
      }

      const matched = findMatchingStudent(name, currentQueue);
      if (!matched && !hasLmsComment) {
        if (existingBadge) existingBadge.remove();
        continue;
      }

      const filledByExt =
        matched &&
        Array.isArray(currentQueue.filledKeys) &&
        currentQueue.filledKeys.includes(normalizeText(matched.student.studentName));
      const isDone = hasLmsComment || filledByExt;
      const desiredState = hasLmsComment ? "lms-done" : filledByExt ? "ext-done" : "todo";

      if (existingBadge && existingBadge.getAttribute("data-state") === desiredState) {
        continue;
      }
      if (existingBadge) existingBadge.remove();

      const commentBtn = Array.from(row.querySelectorAll("button")).find((b) =>
        normalizeText(b.textContent).includes("nhận xét học sinh")
      );
      if (!commentBtn || !commentBtn.parentElement) continue;

      const iconBadge = document.createElement("span");
      iconBadge.setAttribute(ROW_BADGE_ATTR, "1");
      iconBadge.setAttribute("data-state", desiredState);
      iconBadge.textContent = isDone ? "✅" : "❌";
      iconBadge.title = hasLmsComment
        ? "Đã có nhận xét trên LMS (Pending/Approved) — không cần đưa qua"
        : filledByExt
          ? "Đã điền từ CodeLuma"
          : "Chưa điền trên LMS — mở Nhận xét học sinh để điền";

      const parent = commentBtn.parentElement;
      const parentStyle = window.getComputedStyle(parent);
      const isFlexColumn =
        parentStyle.display.includes("flex") &&
        parentStyle.flexDirection.startsWith("column");

      if (isFlexColumn) {
        if (parentStyle.position === "static") {
          parent.style.position = "relative";
        }
        const topPx =
          commentBtn.offsetTop + Math.max(0, Math.round((commentBtn.offsetHeight - 16) / 2));
        const leftPx = commentBtn.offsetLeft + commentBtn.offsetWidth + 8;
        Object.assign(iconBadge.style, {
          position: "absolute",
          top: `${topPx}px`,
          left: `${leftPx}px`,
          fontSize: "14px",
          lineHeight: "1",
          cursor: "default",
          userSelect: "none",
          pointerEvents: "auto",
        });
        parent.appendChild(iconBadge);
      } else {
        Object.assign(iconBadge.style, {
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          marginLeft: "6px",
          fontSize: "14px",
          lineHeight: "1",
          verticalAlign: "middle",
          cursor: "default",
          userSelect: "none",
        });
        commentBtn.insertAdjacentElement("afterend", iconBadge);
      }
    }

    lmsCompletedStudentKeys = completedSet;
  }

  /** Nhận diện mã lớp đang mở trên bảng chi tiết lớp của MindX LMS (VD: BH-CSA06, ONL-JSB12). */
  function detectActiveLmsClassCode() {
    const codeRegex = /\b(?:[A-Z]{2,4}-)?[A-Z0-9]{2,5}(?:-[A-Z0-9]{2,5})?\d{1,3}\b/;

    // 1. Dòng lớp đang chọn ở bảng bên trái (nếu có class selected / active)
    const selectedRow = document.querySelector(
      "table.MuiTable-root tbody tr.Mui-selected, table.MuiTable-root tbody tr.active"
    );
    if (selectedRow) {
      for (const cell of selectedRow.querySelectorAll("td")) {
        const txt = (cell.textContent || "").trim();
        if (txt.length >= 4 && txt.length <= 28 && codeRegex.test(txt)) {
          return txt;
        }
      }
    }

    // 2. Tiêu đề / thanh drawer phía trên bảng học viên
    const headings = document.querySelectorAll("h1, h2, h3, h4, h5, h6, [class*='title'], [class*='header']");
    for (const el of headings) {
      if (el.closest('div.MuiDialog-paper[role="dialog"]')) continue;
      const txt = (el.textContent || "").trim();
      if (txt.length >= 4 && txt.length <= 32) {
        const m = txt.match(/\b(?:BH|ONL|HN|HCM|DN|HP|CT|SG|BD|NT)-[A-Z0-9-]{3,20}\b/i);
        if (m) return m[0].toUpperCase();
      }
    }

    return "";
  }

  /** Yêu cầu lms-page-reader.js (MAIN world) đọc trọn bộ lớp + các buổi từ React props. */
  function requestFullLmsRosterFromReader(options = {}) {
    const requestId = `full-roster-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    return new Promise((resolve) => {
      let done = false;
      function finish(roster) {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        clearTimeout(timer);
        resolve(roster);
      }
      function onMsg(event) {
        if (event.source !== window) return;
        const data = event.data;
        if (
          !data ||
          data.source !== "codeluma-lms-page-reader" ||
          data.type !== "FULL_LMS_ROSTER_RESULT" ||
          data.requestId !== requestId
        ) {
          return;
        }
        finish(data.ok && data.roster ? data.roster : null);
      }
      window.addEventListener("message", onMsg);
      const timer = setTimeout(() => finish(null), 600);
      window.postMessage(
        {
          source: "codeluma-lms-content",
          type: "READ_FULL_LMS_ROSTER",
          requestId,
          includeAllSlots: Boolean(options && options.includeAllSlots),
        },
        "*"
      );
    });
  }

  /** Đọc toàn bộ danh sách học viên + điểm danh + nhận xét đã lưu + Sản phẩm trên bảng LMS đang mở. */
  async function extractCurrentLmsRoster(options = {}) {
    // Ưu tiên đọc trực tiếp từ React props (lấy chuẩn mã lớp, khóa học, nội dung bài học & TẤT CẢ nhận xét/buổi)
    const rich = await requestFullLmsRosterFromReader(options);
    if (rich && Array.isArray(rich.students) && rich.students.length > 0) {
      return rich;
    }

    // Fallback DOM nếu không tìm thấy React props
    await refreshStudentProductsCache();
    const rows = document.querySelectorAll(
      "table.MuiTable-root tbody tr.MuiTableRow-root"
    );
    const students = [];
    const seen = new Set();

    for (const row of rows) {
      const nameEl = row.querySelector(".full-name .name-display");
      const fullName = nameEl?.textContent?.trim();
      if (!fullName) continue;
      const key = normalizeText(fullName);
      if (seen.has(key)) continue;
      seen.add(key);

      const firstCell = row.querySelector("td");
      const cellText = normalizeText(firstCell?.textContent || "");
      let attendance = "unknown";
      if (cellText.includes("absent") || cellText.includes("vắng")) {
        attendance = "absent";
      } else if (cellText.includes("late")) {
        attendance = "late";
      } else if (cellText.includes("attended") || cellText.includes("có mặt")) {
        attendance = "attended";
      }

      const productComments =
        productCommentsByStudent.get(key) ||
        productCommentsByStudent.get(stripDiacritics(fullName)) ||
        [];

      students.push({
        fullName,
        attendance,
        hasSavedComment: rowHasSavedLmsComment(row),
        gradingSummary: productComments.join("\n\n").trim(),
      });
    }

    return {
      classCode: detectActiveLmsClassCode(),
      courseName: "",
      courseShortName: "",
      sessionNumber: detectActiveLmsSessionNumber(),
      students,
      sessions: [],
    };
  }

  /**
   * Gắn thanh nút thao tác nhanh ngay phía trên bảng học viên LMS:
   * - "📥 Dạy thay": luôn hiển thị để kéo lớp sang mục Lớp dạy thay trên CodeLuma.
   * - "➕ Tạo lớp": CHỈ hiển thị khi đang ở Buổi 1, kéo cả 14 buổi + danh sách HV sang CodeLuma mở lớp cố định mới.
   */
  function renderTableActionBar() {
    const studentTable = Array.from(
      document.querySelectorAll("table.MuiTable-root")
    ).find((t) => Boolean(t.querySelector(".full-name .name-display")));

    const existing = document.getElementById(TABLE_ACTION_BAR_ID);
    if (!studentTable || !studentTable.parentElement) {
      if (existing) existing.remove();
      return;
    }

    const studentRowCount = studentTable.querySelectorAll(
      "tbody tr.MuiTableRow-root .full-name .name-display"
    ).length;
    if (studentRowCount === 0) {
      if (existing) existing.remove();
      return;
    }

    const activeSession = detectActiveLmsSessionNumber();
    const isFirstSession = Number(activeSession) === 1;
    const sig = `${studentRowCount}|${activeSession || ""}|${isFirstSession ? "1" : "0"}`;
    if (
      existing &&
      existing.getAttribute("data-sig") === sig &&
      existing.nextElementSibling === studentTable
    ) {
      return;
    }
    if (existing) existing.remove();

    const bar = document.createElement("div");
    bar.id = TABLE_ACTION_BAR_ID;
    bar.setAttribute("data-sig", sig);
    Object.assign(bar.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-end",
      flexWrap: "wrap",
      gap: "8px",
      margin: "6px 0 10px 0",
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    });

    const baseBtnStyle = {
      display: "inline-flex",
      alignItems: "center",
      gap: "6px",
      height: "34px",
      padding: "0 14px",
      borderRadius: "8px",
      color: "#ffffff",
      fontSize: "13px",
      fontWeight: "600",
      cursor: "pointer",
    };

    if (isFirstSession) {
      const createClassBtn = document.createElement("button");
      createClassBtn.type = "button";
      createClassBtn.textContent = "➕ Tạo lớp";
      createClassBtn.title = `Tạo lớp cố định mới (${studentRowCount} HV) trên CodeLuma kèm giáo án đầy đủ các buổi & tài khoản học viên`;
      Object.assign(createClassBtn.style, baseBtnStyle, {
        border: "1px solid #059669",
        background: "linear-gradient(90deg, #059669 0%, #10b981 100%)",
        boxShadow: "0 2px 8px rgba(5, 150, 105, 0.25)",
      });

      createClassBtn.addEventListener("click", async () => {
        const origLabel = createClassBtn.textContent;
        createClassBtn.disabled = true;
        createClassBtn.style.opacity = "0.75";
        createClassBtn.textContent = "⏳ Đang đọc lớp...";
        const roster = await extractCurrentLmsRoster({ includeAllSlots: true });
        chrome.runtime.sendMessage(
          {
            type: "CODELUMA_EXPORT_ROSTER",
            target: "create_class",
            payload: roster,
          },
          () => {
            createClassBtn.disabled = false;
            createClassBtn.style.opacity = "1";
            createClassBtn.textContent = "✓ Đã mở CodeLuma!";
            setTimeout(() => {
              createClassBtn.textContent = origLabel;
            }, 2200);
          }
        );
      });

      bar.appendChild(createClassBtn);
    }

    const exportBtn = document.createElement("button");
    exportBtn.type = "button";
    exportBtn.textContent = "📥 Dạy thay";
    exportBtn.title = `Kéo nhanh lớp (${studentRowCount} HV), điểm danh, nội dung bài học và nhận xét đã lưu sang mục Lớp dạy thay trên CodeLuma`;
    Object.assign(exportBtn.style, baseBtnStyle, {
      border: "1px solid #4f46e5",
      background: "linear-gradient(90deg, #4f46e5 0%, #6366f1 100%)",
      boxShadow: "0 2px 8px rgba(79, 70, 229, 0.25)",
    });

    exportBtn.addEventListener("click", async () => {
      const origLabel = exportBtn.textContent;
      exportBtn.disabled = true;
      exportBtn.style.opacity = "0.75";
      exportBtn.textContent = "⏳ Đang đọc lớp...";
      const roster = await extractCurrentLmsRoster({ includeAllSlots: false });
      chrome.runtime.sendMessage(
        {
          type: "CODELUMA_EXPORT_ROSTER",
          target: "substitute",
          payload: roster,
        },
        () => {
          exportBtn.disabled = false;
          exportBtn.style.opacity = "1";
          exportBtn.textContent = "✓ Đã chuyển sang CodeLuma!";
          setTimeout(() => {
            exportBtn.textContent = origLabel;
          }, 2200);
        }
      );
    });

    bar.appendChild(exportBtn);
    studentTable.insertAdjacentElement("beforebegin", bar);
  }

  /** Thanh trạng thái nổi gọn góc dưới-trái — chỉ hiển thị khi đang mở ĐÚNG lớp của hàng đợi CodeLuma. */
  function renderFloatingStatus() {
    const existing = document.getElementById(STATUS_PILL_ID);
    const hasQueue = Boolean(currentQueue && currentQueue.students?.length);

    if (!hasQueue || !isQueueForCurrentLmsClass(currentQueue)) {
      if (existing) existing.remove();
      return;
    }

    const total = currentQueue.students.length;
    const remaining = currentQueue.students.filter(
      (s) => !isStudentFilled(s.studentName, currentQueue)
    ).length;
    const activeSession = detectActiveLmsSessionNumber();
    const mismatch =
      Boolean(currentQueue.sessionNumber) &&
      Boolean(activeSession) &&
      Number(currentQueue.sessionNumber) !== Number(activeSession);

    const sig = `q|${currentQueue.classCode || ""}|${activeLmsClassCode}|${currentQueue.sessionNumber || ""}|${activeSession || ""}|${total}|${remaining}`;
    if (existing && existing.getAttribute("data-sig") === sig) {
      return;
    }

    const pill = existing || document.createElement("div");
    pill.id = STATUS_PILL_ID;
    pill.setAttribute("data-sig", sig);
    Object.assign(pill.style, {
      position: "fixed",
      left: "16px",
      bottom: "16px",
      zIndex: "2147483000",
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "6px 12px",
      borderRadius: "999px",
      background: mismatch
        ? "#fffbeb"
        : remaining === 0
          ? "#065f46"
          : "#1e1b4b",
      color: mismatch ? "#92400e" : "#ffffff",
      border: mismatch
        ? "1px solid #f59e0b"
        : remaining === 0
          ? "1px solid #10b981"
          : "1px solid #4338ca",
      boxShadow: "0 6px 20px rgba(15, 23, 42, 0.25)",
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      fontSize: "12px",
      fontWeight: "600",
    });

    pill.innerHTML = "";

    const textSpan = document.createElement("span");
    const classPart = currentQueue.classCode ? `${currentQueue.classCode} · ` : "";
    const sessionPart = currentQueue.sessionNumber
      ? `Buổi ${currentQueue.sessionNumber} `
      : "";
    if (mismatch) {
      textSpan.textContent = `⚠️ CodeLuma (${classPart}${sessionPart.trim()}) ≠ LMS Buổi ${activeSession}`;
    } else if (remaining === 0) {
      textSpan.textContent = `✅ ${classPart}${sessionPart}· Xong hết (${total}/${total})`;
    } else {
      textSpan.textContent = `🚀 ${classPart}${sessionPart}· còn ${remaining} em ❌`;
    }
    pill.appendChild(textSpan);

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.textContent = "✕";
    clearBtn.title = "Xóa hàng đợi CodeLuma";
    Object.assign(clearBtn.style, {
      border: "none",
      background: "transparent",
      color: "inherit",
      cursor: "pointer",
      fontSize: "12px",
      opacity: "0.75",
      padding: "0 2px",
    });
    clearBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "CODELUMA_CLEAR_QUEUE" }, () => {
        currentQueue = null;
        scanPage();
        document.querySelectorAll(`[${BAR_ATTR}]`).forEach((el) => el.remove());
      });
    });
    pill.appendChild(clearBtn);

    if (!existing) {
      document.body.appendChild(pill);
    }
  }

  const AUTO_CLEAR_DELAY_MS = 4000;
  let autoClearTimer = null;

  function isQueueComplete(queue) {
    // Bắt buộc extension đã tự điền ít nhất 1 em: nếu chỉ dựa vào nhận xét có
    // sẵn trên LMS, hàng đợi vừa gửi sang sẽ bị xóa trước khi GV kịp điền.
    return Boolean(
      queue &&
        Array.isArray(queue.students) &&
        queue.students.length > 0 &&
        Array.isArray(queue.filledKeys) &&
        queue.filledKeys.length > 0 &&
        queue.students.every((s) => isStudentFilled(s.studentName, queue))
    );
  }

  function hasOpenDialog() {
    return Boolean(document.querySelector('div.MuiDialog-paper[role="dialog"]'));
  }

  /**
   * Khi đã điền đủ cả hàng đợi, tự xóa để lần sau không còn dữ liệu cũ. Chờ
   * hộp thoại nhận xét cuối đóng lại (GV đã Save) — xóa sớm sẽ gỡ mất thanh
   * công cụ "Điền lại" khi GV còn đang soát bài. Để pill "Xong hết" hiện vài
   * giây rồi mới xóa.
   */
  function scheduleAutoClearIfComplete() {
    if (
      !isQueueForCurrentLmsClass(currentQueue) ||
      !isQueueComplete(currentQueue) ||
      hasOpenDialog()
    ) {
      if (autoClearTimer) {
        clearTimeout(autoClearTimer);
        autoClearTimer = null;
      }
      return;
    }
    if (autoClearTimer) return;

    const completedVersion = currentQueue.updatedAt;
    autoClearTimer = setTimeout(() => {
      autoClearTimer = null;
      if (
        !isQueueComplete(currentQueue) ||
        hasOpenDialog() ||
        currentQueue.updatedAt !== completedVersion
      ) {
        return;
      }
      chrome.runtime.sendMessage({ type: "CODELUMA_CLEAR_QUEUE" }, () => {
        if (chrome.runtime.lastError) return;
        currentQueue = null;
        scanPage();
        document.querySelectorAll(`[${BAR_ATTR}]`).forEach((el) => el.remove());
      });
    }, AUTO_CLEAR_DELAY_MS);
  }

  // =========================================================================
  // Tab SUBMISSION / MARK SUBMISSION — Chấm bài tập 1-Click & Hàng loạt (v1.4.0)
  // =========================================================================

  const HW_RESULTS_KEY = "codeluma_lms_hw_results";
  const CATALOG_KEY = "codeluma_assignment_catalog";
  const HW_BAR_ATTR = "data-codeluma-hw-modal-bar";
  const HW_TABLE_BAR_ID = "codeluma-lms-hw-table-bar";
  const HW_CELL_BADGE_ATTR = "data-codeluma-hw-cell-badge";

  let currentHwQueue = null;
  let assignmentCatalog = null;
  let hwGradeInProgress = false;
  let hwBatchHarvestInProgress = false;
  let hwBatchCancelRequested = false;
  let hwAutoClearTimer = null;
  let lastNonDialogClickTarget = null;

  document.addEventListener(
    "mousedown",
    (ev) => {
      const target = ev.target;
      if (!target || typeof target.closest !== "function") return;
      if (
        target.closest(
          'div.MuiDialog-paper[role="dialog"], div[role="dialog"], div.MuiDrawer-paper'
        )
      ) {
        return;
      }
      lastNonDialogClickTarget = target;
    },
    true
  );

  const HW_TASK_LABEL_RE =
    /^(?:practice|homework|task|exercise|lab|checkpoint|quiz|assignment|project|bai\s*tap|thuc\s*hanh|phan|cau)\b/i;

  /**
   * Đề Checkpoint (Buổi 5, 9...) luôn có TRẮC NGHIỆM + THỰC HÀNH và phần thực hành
   * chỉ có 1 đề bài → mặc định tick cả hai phần, phạm vi "Cả đề". Khớp
   * `isCheckpointAssignment` bên web (`web/src/lib/assignment-utils.ts`).
   */
  function isCheckpointHwTitle(...titles) {
    return titles.some((t) => /check\s*points?/i.test(String(t || "")));
  }

  function parseHwTaskIndex(taskTitle) {
    const ascii = stripDiacritics(String(taskTitle || ""))
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
    if (!ascii) return null;
    const m = ascii.match(
      /\b(?:practice\s*task|homework\s*task|task|exercise|lab|bai(?:\s*tap)?|cau|phan)\s*(?:\(\s*no\.?\s*(\d{1,2})\s*\)|(?:no\.?|so|#)?\s*(\d{1,2})\b)/i
    );
    if (!m) return null;
    const num = Number(m[1] || m[2]);
    if (!Number.isInteger(num) || num < 1 || num > 20) return null;
    return num;
  }

  function scanMaxTasksInLmsCellText(rawText) {
    const text = String(rawText || "");
    if (!text) return 0;
    let maxTasks = 0;

    // 1. Nhãn dạng "Submitted(2/2)", "Submitted(1/2)", "Marked(2/2)" (bắt buộc có ngoặc tròn + giới hạn <= 15 để không nhầm điểm 50/100)
    const statusFractionRe =
      /\b(?:submitted|marked|approved|pending|graded|not\s*submitted|redo[a-z\s]*)\s*\(\s*\d{1,2}\s*\/\s*(\d{1,2})\s*\)/gi;
    let m;
    while ((m = statusFractionRe.exec(text)) !== null) {
      const denom = Number(m[1]);
      if (Number.isInteger(denom) && denom >= 1 && denom <= 15) {
        maxTasks = Math.max(maxTasks, denom);
      }
    }

    // 2. Nhãn dòng con khi bung ô: "Practice task (No 1)", "Practice task (No 2)"
    const subTaskRe =
      /\b(?:practice\s*task|homework\s*task|task|exercise)\s*(?:\(\s*no\.?\s*(\d{1,2})\s*\)|#?\s*(\d{1,2})\b)/gi;
    while ((m = subTaskRe.exec(text)) !== null) {
      const idx = Number(m[1] || m[2]);
      if (Number.isInteger(idx) && idx >= 1 && idx <= 15) {
        maxTasks = Math.max(maxTasks, idx);
      }
    }

    return maxTasks;
  }

  function detectLmsSessionTotalTasks(dialog, meta) {
    const taskIdx = parseHwTaskIndex(meta?.taskTitle);
    let maxTasks = taskIdx && taskIdx > 1 ? taskIdx : 1;

    // Tín hiệu 1: Ô bảng / container mà giáo viên vừa bấm nút Mark / Update trước khi mở popup
    if (
      lastNonDialogClickTarget &&
      document.body.contains(lastNonDialogClickTarget) &&
      (!dialog || !dialog.contains(lastNonDialogClickTarget))
    ) {
      let cellContainer = lastNonDialogClickTarget.closest(
        "td, [role='gridcell'], [role='cell']"
      );
      if (!cellContainer) {
        let cur = lastNonDialogClickTarget.parentElement;
        let depth = 0;
        while (cur && depth < 5 && cur.tagName !== "TR" && cur !== document.body) {
          const rect = cur.getBoundingClientRect?.();
          if (rect && rect.width > 540) break;
          cellContainer = cur;
          cur = cur.parentElement;
          depth++;
        }
      }
      if (cellContainer) {
        maxTasks = Math.max(
          maxTasks,
          scanMaxTasksInLmsCellText(cellContainer.textContent)
        );
      }
    }

    // Tín hiệu 2: Quét đúng cột Lesson / Homework tương ứng trên bảng tổng hợp Mark Submission
    const sessionNum = Number(meta?.sessionNumber) || 0;
    if (sessionNum > 0) {
      const tableInfo = findMarkSubmissionTableInfo();
      const col = tableInfo?.columns?.find(
        (c) => Number(c.sessionNumber) === sessionNum
      );
      if (tableInfo && col) {
        const totalCols = tableInfo.columns.length;
        const rows = Array.from(tableInfo.table.querySelectorAll("tbody tr"));
        for (const row of rows) {
          const cells = Array.from(row.querySelectorAll("td"));
          let targetCell = null;
          if (cells.length >= totalCols) {
            targetCell = cells[col.colIdx];
          } else if (cells.length === totalCols - 1 && col.colIdx >= 1) {
            targetCell = cells[col.colIdx - 1];
          }
          if (targetCell) {
            maxTasks = Math.max(
              maxTasks,
              scanMaxTasksInLmsCellText(targetCell.textContent)
            );
          }
        }
      }

      // Dự phòng nếu giao diện dùng MUI DataGrid ([role="grid"] / [role="columnheader"])
      if (!tableInfo) {
        const grids = Array.from(
          document.querySelectorAll('[role="grid"], [role="table"]')
        );
        for (const grid of grids) {
          const headers = Array.from(
            grid.querySelectorAll('[role="columnheader"]')
          );
          const colIdx = headers.findIndex((h) => {
            const hm = (h.textContent || "")
              .trim()
              .match(/(?:homework|lesson|slot|buổi|buoi)\s*#?\s*(\d{1,2})/i);
            return hm && Number(hm[1]) === sessionNum;
          });
          if (colIdx >= 0) {
            const rows = Array.from(grid.querySelectorAll('[role="row"]'));
            for (const row of rows) {
              const cells = Array.from(
                row.querySelectorAll('[role="gridcell"], [role="cell"]')
              );
              if (cells[colIdx]) {
                maxTasks = Math.max(
                  maxTasks,
                  scanMaxTasksInLmsCellText(cells[colIdx].textContent)
                );
              }
            }
          }
        }
      }
    }

    return maxTasks;
  }

  function cleanAttachmentFileName(rawName) {
    const trimmed = String(rawName || "").trim();
    if (!trimmed) return "bai-lam";
    let base = trimmed;
    try {
      const withoutQuery = trimmed.split(/[?#]/)[0] || trimmed;
      const last = withoutQuery.split("/").filter(Boolean).pop();
      if (last) base = decodeURIComponent(last);
    } catch {
      base = trimmed;
    }
    const stripped = base.replace(/^\d{10,15}[-_]+/, "").trim();
    return stripped || base;
  }

  function unsupportedHwFileMessage(fileName) {
    const parts = String(fileName || "").split(".");
    if (parts.length < 2) return "";
    const ext = (parts[parts.length - 1] || "").toLowerCase();
    if (ext === "doc" || ext === "xls" || ext === "ppt") {
      return `File "${fileName}" là Office đời cũ (.${ext}) hệ thống không đọc được chữ — cần định dạng .docx hoặc .pdf.`;
    }
    if (["rar", "7z", "tar", "gz", "bz2", "xz"].includes(ext)) {
      return `File "${fileName}" (.${ext}) chưa hỗ trợ tự giải nén — hệ thống chỉ tự giải nén file .zip (hoặc file code/Word/PDF/ảnh lẻ).`;
    }
    return "";
  }

  function decodeB64ToText(contentB64, maxB64Chars = Infinity) {
    const b64 = String(contentB64 || "");
    // Cut on a 4-char boundary so atob never sees a partial quantum.
    const slice =
      maxB64Chars === Infinity ? b64 : b64.slice(0, maxB64Chars - (maxB64Chars % 4));
    const bin = atob(slice);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }

  /**
   * Sanity-check downloaded bytes against the file name before sending them to AI.
   * Guards against the bridge grabbing the wrong URL (VD link Google Sheets trong đề,
   * trang SPA HTML fallback, phản hồi lỗi XML của S3 hoặc file bị DLP mã hóa).
   * Returns a Vietnamese error message, or "" when the payload looks right.
   */
  function wrongHwPayloadMessage(fileName, contentB64) {
    const ext = (String(fileName || "").split(".").pop() || "").toLowerCase();
    let rawHead = "";
    try {
      rawHead = decodeB64ToText(contentB64, 1024);
    } catch {
      return "";
    }

    if (
      rawHead.includes("SECURE FILE") ||
      rawHead.includes("This file is encrypted")
    ) {
      return `File "${fileName}" đang bị phần mềm bảo mật (DLP) mã hóa từ lúc học viên nộp lên LMS nên không đọc được nội dung thật.`;
    }

    const head = rawHead.replace(/^\uFEFF+/, "").trimStart().toLowerCase();

    if (
      ![
        "html",
        "htm",
        "xhtml",
        "svg",
        "xml",
        "vue",
        "svelte",
        "jsx",
        "tsx",
        "php",
        "txt",
        "md",
      ].includes(ext) &&
      (head.startsWith("<!doctype html") || head.startsWith("<html"))
    ) {
      return `File "${fileName}" tải về lại là một trang web (HTML), không phải bài làm của học viên — tiện ích có thể đã bắt nhầm link (VD link Google Sheets/Docs trong đề). Hãy F5 trang LMS rồi thử lại, hoặc chấm tay bài này.`;
    }

    if (
      !["xml", "svg", "html", "htm", "xhtml", "txt", "md"].includes(ext) &&
      head.startsWith("<?xml") &&
      /<error>[\s\S]*<code>/i.test(rawHead)
    ) {
      return `Link tải file "${fileName}" trên kho lưu trữ LMS đã hết hạn hoặc từ chối truy cập.`;
    }

    if (ext === "ipynb") {
      try {
        const cleanedJson = decodeB64ToText(contentB64)
          .replace(/^\uFEFF+/, "")
          .trim();
        const nb = JSON.parse(cleanedJson);
        const validNotebook =
          nb &&
          typeof nb === "object" &&
          !Array.isArray(nb) &&
          (Array.isArray(nb.cells) || Array.isArray(nb.worksheets));
        if (!validNotebook) throw new Error("no cells");
      } catch {
        return `File "${fileName}" không phải Jupyter Notebook hợp lệ (không đọc được JSON) — có thể file hỏng hoặc tải nhầm. Hãy mở file kiểm tra và chấm tay bài này.`;
      }
    }
    return "";
  }

  function extractShortClassCodeForHw(lmsCode) {
    const upper = String(lmsCode || "")
      .trim()
      .toUpperCase();
    if (!upper) return "";
    const tokens = upper.match(/[A-Z0-9]+/g) || [];
    const knownCodes = Array.isArray(assignmentCatalog?.courses)
      ? assignmentCatalog.courses
          .map((c) => String(c.code || "").trim().toUpperCase())
          .filter(Boolean)
          .sort((a, b) => b.length - a.length)
      : [];

    for (const code of knownCodes) {
      const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`^${escaped}\\d{1,3}$`);
      const hit = tokens.find((t) => re.test(t));
      if (hit && /^[A-Z]{2,6}\d{1,3}$/.test(hit)) return hit;
    }
    return tokens.find((t) => /^[A-Z]{2,6}\d{1,3}$/.test(t)) || "";
  }

  function parseSubmissionModalTitle(rawTitle) {
    const cleaned = String(rawTitle || "")
      .normalize("NFC")
      .trim()
      .replace(/\s+/g, " ");
    if (!cleaned) {
      return { classCode: "", sessionNumber: null, studentName: "", taskTitle: "" };
    }

    const pivotRe =
      /^(.*?)\s*-\s*(?:lesson|homework|slot|session|buổi|buoi)\s*#?\s*(\d{1,2})\s*(?:-\s*(.*))?$/i;
    const match = cleaned.match(pivotRe);
    if (match) {
      const classCode = (match[1] || "").trim();
      const sessionNumber = Number(match[2]) || null;
      const rest = (match[3] || "").trim();
      if (!rest) {
        return { classCode, sessionNumber, studentName: "", taskTitle: "" };
      }
      const segments = rest
        .split(/\s*-\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (segments.length === 1) {
        return { classCode, sessionNumber, studentName: segments[0], taskTitle: "" };
      }
      let splitIdx = -1;
      for (let i = 1; i < segments.length; i++) {
        if (HW_TASK_LABEL_RE.test(stripDiacritics(segments[i]))) {
          splitIdx = i;
          break;
        }
      }
      if (splitIdx === -1) splitIdx = 1;
      return {
        classCode,
        sessionNumber,
        studentName: segments.slice(0, splitIdx).join(" - "),
        taskTitle: segments.slice(splitIdx).join(" - "),
      };
    }

    const looseSession = cleaned.match(
      /\b(?:lesson|homework|slot|session|buổi|buoi)\s*#?\s*(\d{1,2})\b/i
    );
    const looseClass = cleaned.match(
      /\b(?:BH|ONL|HN|HCM|DN|HP|CT|SG|BD|NT)-[A-Z0-9-]{2,24}\b/i
    );
    return {
      classCode: looseClass ? looseClass[0].toUpperCase() : "",
      sessionNumber: looseSession ? Number(looseSession[1]) || null : null,
      studentName: "",
      taskTitle: cleaned,
    };
  }

  function buildHwStudentLessonKey(classCode, sessionNumber, studentName) {
    const shortClass =
      extractShortClassCodeForHw(classCode) || stripDiacritics(classCode || "");
    const classPart = shortClass.toLowerCase();
    const sessPart = sessionNumber ? String(sessionNumber) : "0";
    const studentPart = stripDiacritics(studentName || "");
    return `${classPart}|s${sessPart}|${studentPart}`;
  }

  function buildHwSubmissionKey(classCode, sessionNumber, studentName, taskTitle) {
    const base = buildHwStudentLessonKey(classCode, sessionNumber, studentName);
    const taskPart = stripDiacritics(taskTitle || "");
    return taskPart ? `${base}|${taskPart}` : base;
  }

  function matchCatalogAssignmentForHw(classCode, courseShortName, courseName, sessionNumber) {
    const courses = Array.isArray(assignmentCatalog?.courses)
      ? assignmentCatalog.courses
      : [];
    const assignments = Array.isArray(assignmentCatalog?.assignments)
      ? assignmentCatalog.assignments
      : [];
    if (!courses.length) return { courseId: "", assignmentId: "" };

    const shortClass = extractShortClassCodeForHw(classCode);
    const upperShort = String(courseShortName || "").trim().toUpperCase();
    const upperTokens = String(classCode || "").toUpperCase().match(/[A-Z0-9]+/g) || [];
    const normCourseName = stripDiacritics(courseName || "");

    const sortedCourses = [...courses].sort(
      (a, b) => String(b.code || "").length - String(a.code || "").length
    );

    let matchedCourse = null;
    if (upperShort) {
      matchedCourse = sortedCourses.find(
        (c) => String(c.code || "").trim().toUpperCase() === upperShort
      );
    }
    if (!matchedCourse && shortClass) {
      matchedCourse = sortedCourses.find((c) => {
        const code = String(c.code || "").trim().toUpperCase();
        if (!code) return false;
        const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`^${escaped}\\d*$`).test(shortClass);
      });
    }
    if (!matchedCourse && upperTokens.length) {
      matchedCourse = sortedCourses.find((c) => {
        const code = String(c.code || "").trim().toUpperCase();
        if (!code) return false;
        const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`^${escaped}\\d*$`);
        return upperTokens.some((tok) => re.test(tok));
      });
    }
    if (!matchedCourse && normCourseName) {
      matchedCourse = sortedCourses.find((c) => {
        const cand = stripDiacritics(c.name || "");
        return cand && (cand === normCourseName || cand.includes(normCourseName) || normCourseName.includes(cand));
      });
    }
    if (!matchedCourse) return { courseId: "", assignmentId: "" };

    let matchedAssignment = null;
    if (sessionNumber && sessionNumber > 0) {
      matchedAssignment = assignments.find(
        (a) => a.courseId === matchedCourse.id && Number(a.sessionNumber) === Number(sessionNumber)
      );
    }
    return {
      courseId: matchedCourse.id,
      assignmentId: matchedAssignment?.id || "",
    };
  }

  function isHwQueueForCurrentClass(hwQueue) {
    if (!hwQueue || !Array.isArray(hwQueue.results) || hwQueue.results.length === 0) {
      return false;
    }
    const lmsCode = (activeLmsClassCode || detectActiveLmsClassCode() || "").trim();
    if (hwQueue.classCode && lmsCode) {
      return isSameClassCode(hwQueue.classCode, lmsCode);
    }
    return true;
  }

  function findMatchingHwResult(meta) {
    if (!isHwQueueForCurrentClass(currentHwQueue)) return null;
    const list = currentHwQueue.results || [];
    const exactKey = buildHwSubmissionKey(
      meta.classCode,
      meta.sessionNumber,
      meta.studentName,
      meta.taskTitle
    );
    const byExact = list.find((r) => r.key === exactKey);
    if (byExact) return byExact;

    const baseKey = buildHwStudentLessonKey(
      meta.classCode,
      meta.sessionNumber,
      meta.studentName
    );
    const byStudentLesson = list.filter((r) => r.studentLessonKey === baseKey);
    if (byStudentLesson.length === 1) return byStudentLesson[0];

    // Fallback theo tên học viên + số buổi nếu mã lớp khác tiền tố
    if (meta.studentName && meta.sessionNumber) {
      const normName = stripDiacritics(meta.studentName);
      const candidates = list.filter(
        (r) =>
          Number(r.sessionNumber) === Number(meta.sessionNumber) &&
          stripDiacritics(r.studentName) === normName
      );
      if (candidates.length === 1) return candidates[0];
    }
    return null;
  }

  /** Nhận diện các popup chấm bài tập "Mark Submission" đang mở (không đụng popup Nhận xét học sinh). */
  function findMarkSubmissionDialogs() {
    const rawContainers = Array.from(
      document.querySelectorAll(
        'div.MuiDialog-paper[role="dialog"], div[role="dialog"], div.MuiDrawer-paper'
      )
    );
    return rawContainers.filter((container) => {
      // Bỏ qua nếu là cha bọc ngoài một container dialog con khác
      if (
        rawContainers.some(
          (other) => other !== container && container.contains(other)
        )
      ) {
        return false;
      }
      const hasStudentReviewH3 = Array.from(container.querySelectorAll("h3")).some(
        (h) => normalizeText(h.textContent).includes("nhận xét học sinh")
      );
      if (hasStudentReviewH3) return false;

      const text = normalizeText(container.textContent || "");
      const hasMarkLabel =
        text.includes("mark submission") || text.includes("request redo submission");
      // Khi chuyển sang "Request redo submission", LMS ẩn hẳn ô Score (chỉ còn Note)
      const hasScoreOrNote = text.includes("score") || text.includes("note");
      const hasEditorOrInput = Boolean(
        container.querySelector(
          '.ql-editor, [contenteditable="true"], textarea, input:not([type="radio"]):not([type="checkbox"])'
        )
      );
      return hasMarkLabel && hasScoreOrNote && hasEditorOrInput;
    });
  }

  /** Hỏi lms-page-reader.js (MAIN world) đọc tiêu đề + danh sách URL file đính kèm trong popup. */
  function requestOpenSubmissionModalInfo(dialog) {
    const requestId = `sub-modal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    dialog.setAttribute("data-codeluma-sub-modal-probe", "1");
    return new Promise((resolve) => {
      let done = false;
      function finish(info) {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        clearTimeout(timer);
        dialog.removeAttribute("data-codeluma-sub-modal-probe");
        resolve(info);
      }
      function onMsg(event) {
        if (event.source !== window) return;
        const data = event.data;
        if (
          !data ||
          data.source !== "codeluma-lms-page-reader" ||
          data.type !== "OPEN_SUBMISSION_MODAL_RESULT" ||
          data.requestId !== requestId
        ) {
          return;
        }
        finish(data.ok ? data.modalInfo : null);
      }
      window.addEventListener("message", onMsg);
      const timer = setTimeout(() => finish(null), 650);
      window.postMessage(
        {
          source: "codeluma-lms-content",
          type: "READ_OPEN_SUBMISSION_MODAL",
          requestId,
        },
        "*"
      );
    });
  }

  /** Bắt link tải động (signed URL / blob) trong RAM cho đúng dòng file `slotIndex` khi link tĩnh chưa có hoặc bị lỗi. */
  function requestCaptureSubmissionDownload(
    dialog,
    slotIndex = 0,
    expectedFileName = ""
  ) {
    const requestId = `sub-cap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    dialog.setAttribute("data-codeluma-sub-modal-probe", "1");
    return new Promise((resolve) => {
      let done = false;
      function finish(res) {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        clearTimeout(timer);
        dialog.removeAttribute("data-codeluma-sub-modal-probe");
        resolve(res);
      }
      function onMsg(event) {
        if (event.source !== window) return;
        const data = event.data;
        if (
          !data ||
          data.source !== "codeluma-lms-page-reader" ||
          data.type !== "CAPTURE_SUBMISSION_DOWNLOAD_RESULT" ||
          data.requestId !== requestId
        ) {
          return;
        }
        finish(data);
      }
      window.addEventListener("message", onMsg);
      const timer = setTimeout(
        () => finish({ ok: false, error: "Quá thời gian bắt link tải file." }),
        5400
      );
      window.postMessage(
        {
          source: "codeluma-lms-content",
          type: "CAPTURE_SUBMISSION_DOWNLOAD",
          requestId,
          slotIndex,
          expectedFileName,
        },
        "*"
      );
    });
  }

  function requestMainWorldFetch(url) {
    const requestId = `mw-fetch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    return new Promise((resolve) => {
      let done = false;
      function finish(res) {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMsg);
        clearTimeout(timer);
        resolve(res);
      }
      function onMsg(event) {
        if (event.source !== window) return;
        const data = event.data;
        if (
          !data ||
          data.source !== "codeluma-lms-page-reader" ||
          data.type !== "FETCH_URL_IN_MAIN_WORLD_RESULT" ||
          data.requestId !== requestId
        ) {
          return;
        }
        finish(data);
      }
      window.addEventListener("message", onMsg);
      const timer = setTimeout(
        () => finish({ ok: false, error: "Quá thời gian tải file." }),
        15000
      );
      window.postMessage(
        {
          source: "codeluma-lms-content",
          type: "FETCH_URL_IN_MAIN_WORLD",
          requestId,
          url,
        },
        "*"
      );
    });
  }

  function fetchFileViaBackground(url) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        { type: "CODELUMA_FETCH_URL_AS_B64", url },
        (res) => {
          const runtimeErr = chrome.runtime.lastError?.message;
          if (runtimeErr || !res?.ok) {
            resolve({
              ok: false,
              error: runtimeErr || res?.error || "Không tải được file.",
            });
            return;
          }
          resolve(res);
        }
      );
    });
  }

  async function downloadAttachmentUrlWithFallback(url) {
    let dl = await fetchFileViaBackground(url);
    if (!dl?.ok) {
      dl = await requestMainWorldFetch(url);
    }
    return dl;
  }

  /**
   * Tải toàn bộ file bài nộp của popup đang mở thẳng vào RAM (base64) theo TỪNG DÒNG FILE (`slots`):
   * - Giữ đúng tên file của từng tệp đính kèm (VD `quad.ipynb` + `wth.txt` không bao giờ ghi đè nhau).
   * - Tự phục hồi (Self-Healing): nếu link tĩnh không có, hết hạn hoặc tải về nhầm trang HTML/API JSON,
   *   tự động bấm nút tải [↓] của đúng dòng file đó để bắt trực tiếp Blob / presigned URL thật vào RAM.
   */
  async function fetchOpenModalFilesIntoRam(dialog) {
    const modalInfo = await requestOpenSubmissionModalInfo(dialog);
    if (!modalInfo) {
      return { ok: false, error: "Không đọc được thông tin popup bài nộp." };
    }

    const parsed = parseSubmissionModalTitle(modalInfo.rawTitle);
    const effectiveClassCode =
      parsed.classCode ||
      modalInfo.pageClassCode ||
      activeLmsClassCode ||
      detectActiveLmsClassCode() ||
      "";
    const meta = {
      rawTitle: modalInfo.rawTitle || "",
      classCode: effectiveClassCode,
      courseName: modalInfo.courseName || activeLmsCourseName || "",
      courseShortName: modalInfo.courseShortName || activeLmsCourseShortName || "",
      sessionNumber: parsed.sessionNumber,
      studentName: parsed.studentName,
      taskTitle: parsed.taskTitle,
      submittedLate: normalizeText(dialog.textContent || "").includes("submitted late"),
    };

    const slots =
      Array.isArray(modalInfo.slots) && modalInfo.slots.length > 0
        ? modalInfo.slots
        : Array.isArray(modalInfo.attachments) && modalInfo.attachments.length > 0
          ? modalInfo.attachments.map((att, idx) => ({
              slotIndex: idx,
              visibleName: att.name || modalInfo.visibleFileName || "",
              hasDownloadTrigger: Boolean(modalInfo.hasDownloadTrigger),
              attachment: att,
            }))
          : modalInfo.hasDownloadTrigger
            ? [
                {
                  slotIndex: 0,
                  visibleName: modalInfo.visibleFileName || "",
                  hasDownloadTrigger: true,
                  attachment: null,
                },
              ]
            : [];

    if (slots.length === 0) {
      return {
        ok: false,
        meta,
        error:
          "Không tìm thấy tệp đính kèm nào trong mục Submission — hãy bấm Reload tiện ích trên chrome://extensions rồi F5 lại trang LMS.",
      };
    }

    const files = [];
    const resolvedAttachments = [];

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const rawExpectedName =
        slot.attachment?.name || slot.visibleName || `bai-lam-${i + 1}`;
      const expectedCleanName = cleanAttachmentFileName(rawExpectedName);

      const unsupportedMsg = unsupportedHwFileMessage(expectedCleanName);
      if (unsupportedMsg) {
        return { ok: false, meta, error: unsupportedMsg };
      }

      let resolvedFile = null;
      let lastSlotError = "";

      // Bước 1: Thử tải qua đường dẫn tĩnh của dòng file này (nếu có)
      if (slot.attachment?.url) {
        const dl = await downloadAttachmentUrlWithFallback(slot.attachment.url);
        if (dl?.ok && dl.contentB64) {
          const badPayload = wrongHwPayloadMessage(
            expectedCleanName,
            dl.contentB64
          );
          if (!badPayload) {
            resolvedFile = {
              name: expectedCleanName,
              mimeType: dl.mimeType || "",
              contentB64: dl.contentB64,
              size: dl.size || 0,
            };
            resolvedAttachments.push({
              url: slot.attachment.url,
              name: expectedCleanName,
            });
          } else {
            lastSlotError = badPayload;
          }
        } else {
          lastSlotError =
            dl?.error || `Không tải được file "${expectedCleanName}".`;
        }
      }

      // Bước 2 (Self-Healing): Nếu chưa có link tĩnh hoặc link tĩnh lỗi / trả nhầm HTML, bấm nút tải [↓] thật của đúng dòng file này
      if (!resolvedFile && slot.hasDownloadTrigger) {
        const captured = await requestCaptureSubmissionDownload(
          dialog,
          typeof slot.slotIndex === "number" ? slot.slotIndex : i,
          slot.visibleName || expectedCleanName
        );

        if (captured?.ok && captured.directFile) {
          const dynName = cleanAttachmentFileName(
            captured.directFile.name || slot.visibleName || expectedCleanName
          );
          const badMsg =
            unsupportedHwFileMessage(dynName) ||
            wrongHwPayloadMessage(dynName, captured.directFile.contentB64);
          if (badMsg) {
            return { ok: false, meta, error: badMsg };
          }
          resolvedFile = {
            name: dynName,
            mimeType: captured.directFile.mimeType || "",
            contentB64: captured.directFile.contentB64,
            size: captured.directFile.size || 0,
          };
        } else if (captured?.ok && captured.attachment?.url) {
          const dynName = cleanAttachmentFileName(
            captured.attachment.name || slot.visibleName || expectedCleanName
          );
          const unsup = unsupportedHwFileMessage(dynName);
          if (unsup) {
            return { ok: false, meta, error: unsup };
          }
          const dl = await downloadAttachmentUrlWithFallback(
            captured.attachment.url
          );
          if (!dl?.ok || !dl.contentB64) {
            return {
              ok: false,
              meta,
              error: dl?.error || `Không tải được file "${dynName}".`,
            };
          }
          const badPayload = wrongHwPayloadMessage(dynName, dl.contentB64);
          if (badPayload) {
            return { ok: false, meta, error: badPayload };
          }
          resolvedFile = {
            name: dynName,
            mimeType: dl.mimeType || "",
            contentB64: dl.contentB64,
            size: dl.size || 0,
          };
          resolvedAttachments.push({
            url: captured.attachment.url,
            name: dynName,
          });
        } else if (captured?.error) {
          lastSlotError = lastSlotError || captured.error;
        }

        // Nhịp nghỉ ngắn nếu còn file tiếp theo trong cùng bài nộp để luồng tải trước khép gọn
        if (resolvedFile && i < slots.length - 1) {
          await sleep(150);
        }
      }

      if (!resolvedFile) {
        const seenLabel = slot.visibleName
          ? ` ("${slot.visibleName}")`
          : "";
        return {
          ok: false,
          meta,
          error:
            lastSlotError ||
            `Không lấy được tệp đính kèm${seenLabel} trong mục Submission — hãy bấm Reload tiện ích trên chrome://extensions rồi F5 lại trang LMS.`,
        };
      }

      files.push(resolvedFile);
    }

    return {
      ok: true,
      meta,
      attachments: resolvedAttachments,
      files,
    };
  }

  const HW_REDO_SCORE_THRESHOLD = 50;
  const HW_REDO_REASON_HEADER =
    "Bài nộp hiện chưa đạt yêu cầu nên thầy gửi lại để em chỉnh sửa và nộp lại bài. Lý do cần làm lại:";

  function syncHwNoteForScoreThreshold(rawNote, numericScore) {
    const trimmed = String(rawNote || "").trim();
    const withoutHeader = trimmed
      .replace(
        /^Bài nộp hiện chưa đạt yêu cầu[^\n]*Lý do cần làm lại:\s*/i,
        ""
      )
      .trim();

    if (numericScore >= HW_REDO_SCORE_THRESHOLD) {
      return withoutHeader;
    }
    if (!withoutHeader) {
      return `${HW_REDO_REASON_HEADER}\n- Bài làm chưa đúng hoặc chưa đủ yêu cầu của đề bài.`;
    }
    return `${HW_REDO_REASON_HEADER}\n${withoutHeader}`;
  }

  /** Tìm đúng nút radio "Mark Submission" hoặc "Request redo submission" (không nhận nhầm thẻ cha chung). */
  function findSubmissionModeRadio(dialog, wantRedo) {
    const radios = Array.from(
      dialog.querySelectorAll('input[type="radio"]')
    ).filter((r) => !r.closest(`[${HW_BAR_ATTR}]`));
    if (radios.length === 0) return null;

    const getSingleRadioLabel = (radio) => {
      const lbl =
        radio.closest("label") || radio.closest(".MuiFormControlLabel-root");
      if (lbl && lbl.querySelectorAll('input[type="radio"]').length === 1) {
        return normalizeText(lbl.textContent || "");
      }
      const radioRoot = radio.closest(".MuiRadio-root");
      const parent = radioRoot?.parentElement || radio.parentElement;
      if (
        parent &&
        parent.querySelectorAll('input[type="radio"]').length === 1
      ) {
        return normalizeText(parent.textContent || "");
      }
      const nextSibText =
        radioRoot?.nextSibling?.textContent ||
        radio.nextSibling?.textContent ||
        radio.value ||
        "";
      return normalizeText(nextSibText);
    };

    for (const radio of radios) {
      const txt = getSingleRadioLabel(radio);
      if (wantRedo && txt.includes("redo")) {
        return radio;
      }
      if (!wantRedo && txt.includes("mark") && !txt.includes("redo")) {
        return radio;
      }
    }

    // Fallback theo thứ tự chuẩn trên popup LMS: [0] Mark Submission, [1] Request redo submission
    if (radios.length === 2) {
      return wantRedo ? radios[1] : radios[0];
    }
    return null;
  }

  /**
   * Điền kết quả chấm vào popup trên MindX LMS (KHÔNG tự bấm Save):
   * - Nếu điểm < 50: tích chọn "Request redo submission", KHÔNG điền điểm, điền lý do cần làm lại vào ô "Note".
   * - Nếu điểm >= 50: tích chọn "Mark Submission", điền nhận xét gạch đầu dòng vào "Note" và điền điểm 50–100 vào "Score".
   */
  async function fillMarkSubmissionDialog(dialog, scoreValue, noteText) {
    const clampedScore = Math.min(
      100,
      Math.max(0, Math.round(Number(scoreValue) || 0))
    );
    const isRedo = clampedScore < HW_REDO_SCORE_THRESHOLD;

    // 1. Chọn chế độ radio tương ứng TRƯỚC để React render đúng form bên dưới
    const targetRadio = findSubmissionModeRadio(dialog, isRedo);
    if (targetRadio && !targetRadio.checked) {
      targetRadio.focus();
      targetRadio.click();
      await sleep(160);

      if (!targetRadio.checked) {
        const clickableLabel =
          targetRadio.closest("label") ||
          targetRadio.closest(".MuiFormControlLabel-root") ||
          targetRadio.closest(".MuiRadio-root");
        if (clickableLabel) {
          clickableLabel.click();
          await sleep(160);
        }
      }
    }

    // 2. Điền ô Note (sau khi React đã chuyển sang form tương ứng)
    let noteFilled = false;
    const cleanNote = syncHwNoteForScoreThreshold(noteText, clampedScore);
    if (cleanNote) {
      const quillEditor = Array.from(
        dialog.querySelectorAll('.ql-editor[contenteditable="true"]')
      ).find((el) => !el.closest(`[${HW_BAR_ATTR}]`));

      if (quillEditor) {
        noteFilled = await fillQuillEditor(quillEditor, cleanNote);
      } else {
        const fallbackTa = Array.from(
          dialog.querySelectorAll(
            'textarea:not([readonly]):not([aria-hidden="true"])'
          )
        ).find((el) => !el.closest(`[${HW_BAR_ATTR}]`));
        if (fallbackTa) {
          fallbackTa.focus();
          setNativeValue(fallbackTa, cleanNote);
          await sleep(40);
          fallbackTa.dispatchEvent(new Event("blur", { bubbles: true }));
          noteFilled = true;
        }
      }
    }

    // 3. Nếu yêu cầu làm lại (< 50đ) -> KHÔNG điền điểm
    if (isRedo) {
      return {
        isRedo: true,
        scoreFilled: false,
        noteFilled,
        clampedScore,
      };
    }

    // 4. Điểm >= 50 -> Điền ô Score (thang 0–100) SAU CÙNG
    let scoreFilled = false;
    const formattedScore = String(clampedScore);

    const candidateInputs = Array.from(
      dialog.querySelectorAll(
        'input:not([type="radio"]):not([type="checkbox"]):not([type="hidden"]):not([disabled])'
      )
    ).filter(
      (inp) => !inp.closest(`[${HW_BAR_ATTR}]`) && !inp.closest(".ql-toolbar")
    );

    const scoreInput =
      candidateInputs.find((inp) => {
        let cur = inp.parentElement;
        for (let depth = 0; depth < 5 && cur && cur !== dialog; depth++) {
          const txt = normalizeText(cur.textContent || "");
          if (txt.includes("score")) return true;
          cur = cur.parentElement;
        }
        return false;
      }) ||
      candidateInputs[0] ||
      null;

    if (scoreInput) {
      await commitNumericInput(scoreInput, formattedScore);
      if (scoreInput.value !== formattedScore) {
        await commitNumericInput(scoreInput, formattedScore);
      }
      scoreFilled = scoreInput.value === formattedScore;
    }

    return {
      isRedo: false,
      scoreFilled,
      noteFilled,
      clampedScore,
    };
  }

  const HW_TITLE_PATTERN_RE =
    /.+\s*-\s*(?:lesson|homework|slot|session|buổi|buoi)\s*#?\s*\d{1,2}\b/i;

  /** Tìm phần tử tiêu đề popup Mark Submission (bất kể thẻ h1..h6, p, div hay span của MUI). */
  function findDialogTitleElement(dialog) {
    const allEls = Array.from(dialog.querySelectorAll("*")).filter(
      (el) =>
        !el.closest(`[${HW_BAR_ATTR}]`) &&
        !el.closest(".ql-container") &&
        !el.closest(".ql-toolbar") &&
        el.tagName !== "SCRIPT" &&
        el.tagName !== "STYLE"
    );

    // Ưu tiên 1: Phần tử sâu nhất khớp mẫu "<MãLớp> - Lesson/Homework <N> - ..."
    for (const el of allEls) {
      const txt = (el.textContent || "").trim().replace(/\s+/g, " ");
      if (txt.length < 6 || txt.length > 260) continue;
      if (!HW_TITLE_PATTERN_RE.test(txt)) continue;
      const hasMatchingChild = Array.from(el.children).some((c) =>
        HW_TITLE_PATTERN_RE.test((c.textContent || "").trim())
      );
      if (!hasMatchingChild) {
        return el;
      }
    }

    // Ưu tiên 2: Dòng TEXT_NODE đầu tiên ở đỉnh modal
    for (const el of allEls) {
      const directText = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.nodeValue || "")
        .join(" ")
        .trim()
        .replace(/\s+/g, " ");
      if (
        directText.length >= 8 &&
        directText.length <= 240 &&
        !/^(?:submission|submitted|submitted late|submitted on time|mark submission|request redo submission|score|note|exit|save)$/i.test(
          directText
        ) &&
        !/\d{10,15}[-_]/.test(directText)
      ) {
        return el;
      }
    }

    return null;
  }

  /** Đọc tiêu đề hiển thị đầu popup Mark Submission (đồng bộ không cần postMessage). */
  function readDialogTitleSync(dialog) {
    const titleEl = findDialogTitleElement(dialog);
    return titleEl
      ? (titleEl.textContent || "").trim().replace(/\s+/g, " ")
      : "";
  }

  let catalogWarmRequested = false;
  let lastAiWarmAt = 0;

  function isInvalidatedContextError(msg) {
    const text = String(msg || "");
    return (
      text.includes("Extension context invalidated") ||
      text.includes("context invalidated") ||
      !chrome?.runtime?.id
    );
  }

  /** Gắn thanh công cụ Chấm bài AI ngay đầu popup "Mark Submission" trên MindX LMS. */
  function attachMarkSubmissionToolbar(dialog) {
    if (!dialog || hwBatchHarvestInProgress) return;

    // Đánh thức ngầm AI Service trên Render ngay khi GV vừa mở popup trên LMS (tối đa 1 lần / 8 phút)
    if (Date.now() - lastAiWarmAt > 8 * 60 * 1000) {
      lastAiWarmAt = Date.now();
      try {
        if (chrome?.runtime?.id) {
          chrome.runtime.sendMessage({ type: "CODELUMA_WARM_AI" }, () => {
            void chrome.runtime.lastError;
          });
        }
      } catch {
        // Bỏ qua nếu vừa Reload tiện ích chưa F5 trang LMS
      }
    }

    // Nếu danh mục đề bài chưa đồng bộ sang Extension -> tự đánh thức tab CodeLuma ngầm 1 lần để nạp sẵn dropdown
    if (
      !catalogWarmRequested &&
      (!assignmentCatalog ||
        !Array.isArray(assignmentCatalog.assignments) ||
        assignmentCatalog.assignments.length === 0)
    ) {
      catalogWarmRequested = true;
      try {
        if (chrome?.runtime?.id) {
          chrome.runtime.sendMessage(
            { type: "CODELUMA_GET_CATALOG", autoWarm: true },
            (res) => {
              if (
                !chrome.runtime.lastError &&
                res?.catalog?.assignments?.length
              ) {
                assignmentCatalog = res.catalog;
                scanPage();
              }
            }
          );
        }
      } catch {
        // Bỏ qua nếu context invalidated
      }
    }

    const rawTitle = readDialogTitleSync(dialog);
    const parsed = parseSubmissionModalTitle(rawTitle);
    const effectiveClassCode =
      parsed.classCode || activeLmsClassCode || detectActiveLmsClassCode() || "";
    const meta = {
      rawTitle,
      classCode: effectiveClassCode,
      courseName: activeLmsCourseName || "",
      courseShortName: activeLmsCourseShortName || "",
      sessionNumber: parsed.sessionNumber,
      studentName: parsed.studentName,
      taskTitle: parsed.taskTitle,
    };

    const taskIndex = parseHwTaskIndex(meta.taskTitle);
    const totalTasks = detectLmsSessionTotalTasks(dialog, meta);
    const catalogMatchForDefaults = matchCatalogAssignmentForHw(
      meta.classCode,
      meta.courseShortName,
      meta.courseName,
      meta.sessionNumber
    );
    const catalogTitleById = (id) =>
      (Array.isArray(assignmentCatalog?.assignments)
        ? assignmentCatalog.assignments
        : []
      ).find((a) => a.id === id)?.title || "";
    const isCheckpointHw = isCheckpointHwTitle(
      catalogTitleById(catalogMatchForDefaults.assignmentId),
      meta.taskTitle,
      rawTitle
    );
    // Checkpoint: luôn "Cả đề" — ô LMS "(2/2)" có thể là trắc nghiệm + thực hành,
    // không phải 2 câu thực hành riêng.
    const defaultTargetTask =
      !isCheckpointHw &&
      taskIndex &&
      taskIndex >= 1 &&
      (taskIndex >= 2 || totalTasks >= 2)
        ? String(taskIndex)
        : "";

    const queuedMatch = findMatchingHwResult(meta);
    const catalogVersion = assignmentCatalog?.syncedAt || "";
    const queueVersion = currentHwQueue?.updatedAt || "";
    const sig = `${rawTitle}|${effectiveClassCode}|t${totalTasks}|${catalogVersion}|${queueVersion}|${queuedMatch?.key || ""}`;

    const existingBar = dialog.querySelector(`[${HW_BAR_ATTR}]`);
    if (existingBar && existingBar.getAttribute("data-sig") === sig) {
      return;
    }
    // Không vẽ đè thanh công cụ khi đang chạy chấm AI dở
    if (existingBar && hwGradeInProgress) {
      return;
    }
    if (existingBar) existingBar.remove();

    const matchedIds = matchCatalogAssignmentForHw(
      meta.classCode,
      meta.courseShortName,
      meta.courseName,
      meta.sessionNumber
    );

    const bar = document.createElement("div");
    bar.setAttribute(HW_BAR_ATTR, "1");
    bar.setAttribute("data-sig", sig);
    Object.assign(bar.style, {
      display: "flex",
      flexDirection: "column",
      gap: "7px",
      margin: "8px 0 12px 0",
      padding: "9px 11px",
      borderRadius: "10px",
      background: queuedMatch
        ? "linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)"
        : "linear-gradient(135deg, #f5f7ff 0%, #eef2ff 100%)",
      border: queuedMatch ? "1px solid #86efac" : "1px solid #c7d2fe",
      boxShadow: "0 1px 2px rgba(30, 27, 75, 0.04)",
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      fontSize: "12px",
      color: "#1e1b4b",
    });

    // Dòng 1: Huy hiệu gọn bên trái + Tick Thực hành / Trắc nghiệm bên phải
    const topRow = document.createElement("div");
    Object.assign(topRow.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "8px",
    });

    const badge = document.createElement("span");
    const shortCode =
      extractShortClassCodeForHw(effectiveClassCode) || effectiveClassCode;
    let extVersion = "";
    try {
      extVersion = chrome?.runtime?.getManifest?.()?.version || "";
    } catch {
      extVersion = "";
    }
    badge.textContent = `${queuedMatch ? "⚡" : "✦"} CodeLuma${shortCode ? ` · ${shortCode}` : ""}${meta.sessionNumber ? ` · Buổi ${meta.sessionNumber}` : ""}`;
    badge.title = `CodeLuma → MindX LMS Bridge${extVersion ? ` v${extVersion}` : ""}${
      taskIndex && totalTasks >= 2
        ? ` (Bài ${taskIndex}/${totalTasks})`
        : ""
    }`;
    Object.assign(badge.style, {
      display: "inline-flex",
      alignItems: "center",
      background: queuedMatch ? "#059669" : "#4f46e5",
      color: "#ffffff",
      padding: "2px 9px",
      borderRadius: "999px",
      fontSize: "11px",
      fontWeight: "600",
      letterSpacing: "0.01em",
      whiteSpace: "nowrap",
    });
    topRow.appendChild(badge);

    // Chọn phần chấm: Thực hành / Trắc nghiệm
    const modeWrap = document.createElement("div");
    Object.assign(modeWrap.style, {
      display: "inline-flex",
      alignItems: "center",
      gap: "10px",
      fontSize: "11.5px",
      fontWeight: "600",
      color: "#312e81",
      whiteSpace: "nowrap",
    });

    const makeModeCheck = (labelText, defaultChecked) => {
      const lbl = document.createElement("label");
      Object.assign(lbl.style, {
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        cursor: "pointer",
        userSelect: "none",
      });
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = defaultChecked;
      Object.assign(cb.style, {
        cursor: "pointer",
        margin: "0",
        accentColor: "#4f46e5",
      });
      const sp = document.createElement("span");
      sp.textContent = labelText;
      lbl.appendChild(cb);
      lbl.appendChild(sp);
      return { lbl, cb };
    };

    const practiceCheck = makeModeCheck("Thực hành", true);
    const quizCheck = makeModeCheck("Trắc nghiệm", isCheckpointHw);
    modeWrap.appendChild(practiceCheck.lbl);
    modeWrap.appendChild(quizCheck.lbl);
    topRow.appendChild(modeWrap);

    // Dòng 2 (1 hàng ngang gọn sạch): [Đề bài ▾] [Cả đề / Câu K ▾] [✨ Chấm AI] [↗]
    const actionRow = document.createElement("div");
    Object.assign(actionRow.style, {
      display: "flex",
      alignItems: "center",
      flexWrap: "nowrap",
      gap: "6px",
    });

    const assignmentSelect = document.createElement("select");
    Object.assign(assignmentSelect.style, {
      flex: "1 1 0%",
      minWidth: "0",
      height: "31px",
      padding: "0 6px",
      borderRadius: "7px",
      border: "1px solid #c7d2fe",
      background: "#ffffff",
      fontSize: "12px",
      color: "#1f2937",
      textOverflow: "ellipsis",
    });

    const allAssignments = Array.isArray(assignmentCatalog?.assignments)
      ? assignmentCatalog.assignments
      : [];

    if (allAssignments.length === 0) {
      const autoOpt = document.createElement("option");
      autoOpt.value = "";
      autoOpt.textContent = meta.sessionNumber
        ? `Tự khớp đề Buổi ${meta.sessionNumber}`
        : "Tự khớp đề CodeLuma";
      assignmentSelect.appendChild(autoOpt);
    } else {
      const autoPlaceholder = document.createElement("option");
      autoPlaceholder.value = "";
      autoPlaceholder.textContent = "-- Chọn đề CodeLuma --";
      assignmentSelect.appendChild(autoPlaceholder);

      const prioritized = [
        ...allAssignments.filter((a) => a.courseId === matchedIds.courseId),
        ...allAssignments.filter((a) => a.courseId !== matchedIds.courseId),
      ];

      for (const item of prioritized) {
        const opt = document.createElement("option");
        opt.value = item.id;
        const codePrefix = String(item.courseCode || "").trim();
        const rawAsgTitle = String(item.title || "").trim();
        const alreadyHasCode =
          codePrefix &&
          rawAsgTitle
            .toUpperCase()
            .startsWith(`[${codePrefix.toUpperCase()}`);
        opt.textContent = alreadyHasCode
          ? `B${item.sessionNumber} · ${rawAsgTitle}`
          : `[${codePrefix}] B${item.sessionNumber} · ${rawAsgTitle}`;
        if (item.id === matchedIds.assignmentId) {
          opt.selected = true;
        }
        assignmentSelect.appendChild(opt);
      }
    }
    actionRow.appendChild(assignmentSelect);

    // Dropdown phạm vi câu thực hành ngắn gọn ("Cả đề" / "Câu 1" / "Câu 2"...)
    const taskScopeSelect = document.createElement("select");
    taskScopeSelect.title =
      "Phạm vi chấm: tự chọn riêng Câu K khi LMS tách buổi học thành nhiều bài nộp (Practice task 1, 2...)";
    const applyTaskScopeStyle = (hasScopedVal) => {
      Object.assign(taskScopeSelect.style, {
        flex: "0 0 auto",
        width: "72px",
        height: "31px",
        padding: "0 4px",
        borderRadius: "7px",
        border: hasScopedVal ? "1px solid #818cf8" : "1px solid #c7d2fe",
        background: hasScopedVal ? "#e0e7ff" : "#ffffff",
        fontSize: "11.5px",
        fontWeight: hasScopedVal ? "600" : "500",
        color: hasScopedVal ? "#312e81" : "#374151",
        cursor: "pointer",
      });
    };
    applyTaskScopeStyle(Boolean(defaultTargetTask));
    taskScopeSelect.addEventListener("change", () => {
      applyTaskScopeStyle(Boolean(taskScopeSelect.value));
    });

    const maxOptionNum = Math.max(6, taskIndex || 0, totalTasks || 0);
    const scopeChoices = [{ value: "", label: "Cả đề" }];
    for (let k = 1; k <= maxOptionNum; k++) {
      scopeChoices.push({ value: String(k), label: `Câu ${k}` });
    }
    for (const item of scopeChoices) {
      const opt = document.createElement("option");
      opt.value = item.value;
      opt.textContent = item.label;
      if (item.value === defaultTargetTask) {
        opt.selected = true;
      }
      taskScopeSelect.appendChild(opt);
    }
    practiceCheck.cb.addEventListener("change", () => {
      taskScopeSelect.style.display = practiceCheck.cb.checked
        ? "inline-block"
        : "none";
    });
    // Đổi đề trong dropdown → đặt lại phần chấm mặc định theo loại đề mới.
    assignmentSelect.addEventListener("change", () => {
      if (!assignmentSelect.value) return;
      const pickedIsCheckpoint = isCheckpointHwTitle(
        catalogTitleById(assignmentSelect.value)
      );
      practiceCheck.cb.checked = true;
      quizCheck.cb.checked = pickedIsCheckpoint;
      taskScopeSelect.style.display = "inline-block";
      if (pickedIsCheckpoint) {
        taskScopeSelect.value = "";
        applyTaskScopeStyle(false);
      }
    });
    actionRow.appendChild(taskScopeSelect);

    // Dòng trạng thái: ẩn hoàn toàn khi rảnh để khung siêu gọn, chỉ hiện khi đang chấm / xong / có cảnh báo
    const statusLine = document.createElement("div");
    Object.assign(statusLine.style, {
      display: "none",
      fontSize: "11.5px",
      lineHeight: "1.35",
      paddingTop: "1px",
      color: "#4338ca",
    });
    const setStatus = (text, color = "#4338ca") => {
      const msg = String(text || "").trim();
      if (!msg) {
        statusLine.textContent = "";
        statusLine.style.display = "none";
        return;
      }
      statusLine.textContent = msg;
      statusLine.style.color = color;
      statusLine.style.display = "block";
    };

    if (queuedMatch) {
      const queuedIsRedo = Number(queuedMatch.score) < HW_REDO_SCORE_THRESHOLD;
      setStatus(
        queuedIsRedo
          ? `🔄 ${queuedMatch.score}/100 (< 50) → Đã chọn Request redo & điền lý do — kiểm tra rồi bấm Save.`
          : `⚡ Đã điền sẵn ${queuedMatch.score}/100 từ CodeLuma — kiểm tra rồi bấm Save.`,
        queuedIsRedo ? "#b45309" : "#047857"
      );
    } else if (
      allAssignments.length > 0 &&
      matchedIds.courseId &&
      !matchedIds.assignmentId &&
      meta.sessionNumber
    ) {
      setStatus(
        `⚠️ Chưa có đề Buổi ${meta.sessionNumber} trên CodeLuma — hãy chọn đề ở trên.`,
        "#b45309"
      );
    }

    const gradeBtn = document.createElement("button");
    gradeBtn.type = "button";
    gradeBtn.textContent = queuedMatch ? "✨ Chấm lại" : "✨ Chấm AI";
    gradeBtn.title =
      "Chấm AI trong RAM: ≥ 50đ tự điền Score + Note; < 50đ tự chọn Request redo & ghi lý do làm lại";
    Object.assign(gradeBtn.style, {
      flex: "0 0 auto",
      height: "31px",
      padding: "0 11px",
      borderRadius: "7px",
      border: "none",
      background: "#4f46e5",
      color: "#ffffff",
      fontSize: "12px",
      fontWeight: "600",
      cursor: "pointer",
      whiteSpace: "nowrap",
      boxShadow: "0 1px 2px rgba(79, 70, 229, 0.25)",
    });

    const sendToWebBtn = document.createElement("button");
    sendToWebBtn.type = "button";
    sendToWebBtn.textContent = "↗";
    sendToWebBtn.title = "Mở bài nộp này trên trang Chấm bài CodeLuma";
    sendToWebBtn.setAttribute("aria-label", "Mở trên CodeLuma");
    Object.assign(sendToWebBtn.style, {
      flex: "0 0 auto",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: "31px",
      height: "31px",
      padding: "0",
      borderRadius: "7px",
      border: "1px solid #c7d2fe",
      background: "#ffffff",
      color: "#4338ca",
      fontSize: "13.5px",
      fontWeight: "700",
      cursor: "pointer",
      lineHeight: "1",
    });

    if (queuedMatch) {
      const queuedIsRedo = Number(queuedMatch.score) < HW_REDO_SCORE_THRESHOLD;
      const refillBtn = document.createElement("button");
      refillBtn.type = "button";
      refillBtn.textContent = queuedIsRedo
        ? `🔄 ${queuedMatch.score}đ`
        : `⚡ ${queuedMatch.score}đ`;
      refillBtn.title = "Điền lại kết quả đã chấm từ hàng đợi CodeLuma";
      Object.assign(refillBtn.style, {
        flex: "0 0 auto",
        height: "31px",
        padding: "0 9px",
        borderRadius: "7px",
        border: "none",
        background: queuedIsRedo ? "#d97706" : "#059669",
        color: "#ffffff",
        fontSize: "11.5px",
        fontWeight: "600",
        cursor: "pointer",
        whiteSpace: "nowrap",
      });
      refillBtn.addEventListener("click", async () => {
        const resFill = await fillMarkSubmissionDialog(
          dialog,
          queuedMatch.score,
          queuedMatch.noteText
        );
        chrome.runtime.sendMessage(
          { type: "CODELUMA_MARK_HW_FILLED", key: queuedMatch.key },
          (res) => {
            if (res?.hwQueue) currentHwQueue = res.hwQueue;
          }
        );
        setStatus(
          resFill.isRedo
            ? `🔄 Đã chọn Request redo (${queuedMatch.score}/100 < 50) — kiểm tra rồi bấm Save.`
            : `✓ Đã điền ${queuedMatch.score}/100 + nhận xét — kiểm tra rồi bấm Save.`,
          resFill.isRedo ? "#b45309" : "#059669"
        );
      });
      actionRow.appendChild(refillBtn);
    }

    gradeBtn.addEventListener("click", async () => {
      if (hwGradeInProgress) return;
      const wantPractice = practiceCheck.cb.checked;
      const wantQuiz = quizCheck.cb.checked;
      if (!wantPractice && !wantQuiz) {
        setStatus(
          "⚠️ Hãy tick ít nhất 1 phần (Thực hành hoặc Trắc nghiệm).",
          "#dc2626"
        );
        return;
      }
      const mode =
        wantPractice && wantQuiz
          ? "both"
          : wantQuiz
            ? "quiz"
            : "practice";

      hwGradeInProgress = true;
      gradeBtn.disabled = true;
      sendToWebBtn.disabled = true;
      gradeBtn.style.opacity = "0.65";
      gradeBtn.textContent = "⏳ Đang chấm...";

      try {
        setStatus("⏳ (1/2) Đang tải bài nộp vào RAM...", "#4338ca");

        const fetched = await fetchOpenModalFilesIntoRam(dialog);
        if (!fetched.ok || !fetched.files?.length) {
          setStatus(
            `✕ ${fetched.error || "Không tải được file bài nộp."}`,
            "#dc2626"
          );
          return;
        }

        const namesLabel = fetched.files.map((f) => f.name).join(", ");
        setStatus(
          `⏳ (2/2) AI đang chấm ${
            taskScopeSelect.value ? `Câu ${taskScopeSelect.value} · ` : ""
          }${namesLabel}...`,
          "#4338ca"
        );

        if (!chrome?.runtime?.id) {
          setStatus(
            "✕ Tiện ích vừa cập nhật — hãy bấm F5 tải lại trang LMS rồi chấm lại.",
            "#dc2626"
          );
          return;
        }

        const gradeRes = await new Promise((resolve) => {
          try {
            chrome.runtime.sendMessage(
              {
                type: "CODELUMA_GRADE_SINGLE_HOMEWORK",
                payload: {
                  assignmentId: assignmentSelect.value || "",
                  mode,
                  targetTask: wantPractice ? taskScopeSelect.value : "",
                  taskTitle: fetched.meta.taskTitle || meta.taskTitle || "",
                  totalTasks,
                  files: fetched.files,
                  autoMatch: {
                    classCode: fetched.meta.classCode,
                    courseName: fetched.meta.courseName,
                    courseShortName: fetched.meta.courseShortName,
                    sessionNumber: fetched.meta.sessionNumber,
                    taskTitle: fetched.meta.taskTitle || meta.taskTitle || "",
                    totalTasks,
                  },
                },
              },
              (res) => {
                const runtimeErr = chrome.runtime.lastError?.message;
                if (runtimeErr) {
                  if (isInvalidatedContextError(runtimeErr)) {
                    resolve({
                      ok: false,
                      error:
                        "Tiện ích vừa được Reload — hãy bấm F5 tải lại trang LMS rồi chấm lại.",
                    });
                    return;
                  }
                  resolve({ ok: false, error: runtimeErr });
                  return;
                }
                resolve(
                  res || { ok: false, error: "Không nhận được phản hồi." }
                );
              }
            );
          } catch (sendErr) {
            const rawMsg =
              sendErr instanceof Error ? sendErr.message : String(sendErr);
            resolve({
              ok: false,
              error: isInvalidatedContextError(rawMsg)
                ? "Tiện ích vừa được Reload — hãy bấm F5 tải lại trang LMS rồi chấm lại."
                : rawMsg,
            });
          }
        });

        // Xóa ngay tham chiếu buffer base64 trong RAM sau khi chấm
        fetched.files.length = 0;

        if (gradeRes?.catalog) {
          assignmentCatalog = {
            ...gradeRes.catalog,
            syncedAt: new Date().toISOString(),
          };
        }

        if (!gradeRes?.ok) {
          setStatus(
            `✕ ${gradeRes?.error || "Chấm bài thất bại."}`,
            "#dc2626"
          );
          return;
        }

        const fillSummary = await fillMarkSubmissionDialog(
          dialog,
          gradeRes.score,
          gradeRes.noteText
        );

        if (queuedMatch) {
          chrome.runtime.sendMessage(
            { type: "CODELUMA_MARK_HW_FILLED", key: queuedMatch.key },
            (res) => {
              if (res?.hwQueue) currentHwQueue = res.hwQueue;
            }
          );
        }

        const scopeHint =
          wantPractice && taskScopeSelect.value
            ? ` · Câu ${taskScopeSelect.value}`
            : "";
        if (fillSummary.isRedo) {
          setStatus(
            `🔄 ${fillSummary.clampedScore}/100 (< 50${scopeHint}) → Đã chọn Request redo & ghi lý do — kiểm tra rồi bấm Save.`,
            "#b45309"
          );
        } else {
          setStatus(
            `✓ Đã điền ${fillSummary.clampedScore}/100 + nhận xét${scopeHint} — kiểm tra rồi bấm Save.`,
            "#059669"
          );
        }
      } catch (err) {
        const rawErr = err instanceof Error ? err.message : String(err);
        setStatus(
          isInvalidatedContextError(rawErr)
            ? "✕ Tiện ích vừa cập nhật — hãy bấm F5 tải lại trang LMS rồi chấm lại."
            : `✕ Lỗi: ${rawErr}`,
          "#dc2626"
        );
      } finally {
        hwGradeInProgress = false;
        gradeBtn.disabled = false;
        sendToWebBtn.disabled = false;
        gradeBtn.style.opacity = "1";
        gradeBtn.textContent = "✨ Chấm lại";
      }
    });

    sendToWebBtn.addEventListener("click", async () => {
      if (hwGradeInProgress) return;
      sendToWebBtn.disabled = true;
      gradeBtn.disabled = true;
      sendToWebBtn.textContent = "⏳";
      try {
        const fetched = await fetchOpenModalFilesIntoRam(dialog);
        if (!fetched.ok || !fetched.files?.length) {
          setStatus(
            `✕ ${fetched.error || "Không tải được file bài nộp."}`,
            "#dc2626"
          );
          return;
        }

        const itemKey = buildHwSubmissionKey(
          fetched.meta.classCode,
          fetched.meta.sessionNumber,
          fetched.meta.studentName,
          fetched.meta.taskTitle
        );
        const studentLessonKey = buildHwStudentLessonKey(
          fetched.meta.classCode,
          fetched.meta.sessionNumber,
          fetched.meta.studentName
        );

        await new Promise((resolve) => {
          chrome.runtime.sendMessage(
            {
              type: "CODELUMA_EXPORT_HW_BATCH",
              payload: {
                classCode: fetched.meta.classCode,
                courseName: fetched.meta.courseName,
                courseShortName: fetched.meta.courseShortName,
                items: [
                  {
                    key: itemKey,
                    studentLessonKey,
                    rawTitle: fetched.meta.rawTitle,
                    classCode: fetched.meta.classCode,
                    courseName: fetched.meta.courseName,
                    courseShortName: fetched.meta.courseShortName,
                    sessionNumber: fetched.meta.sessionNumber,
                    studentName: fetched.meta.studentName,
                    taskTitle: fetched.meta.taskTitle,
                    totalTasks,
                    targetTask: practiceCheck.cb.checked
                      ? taskScopeSelect.value
                      : "",
                    submittedLate: fetched.meta.submittedLate,
                    attachments: fetched.attachments || [],
                    fetchedFiles: fetched.files,
                  },
                ],
              },
            },
            () => resolve(true)
          );
        });
        setStatus("✓ Đã mở bài nộp trên trang Chấm bài CodeLuma.", "#059669");
      } finally {
        sendToWebBtn.disabled = false;
        gradeBtn.disabled = false;
        sendToWebBtn.textContent = "↗";
      }
    });

    actionRow.appendChild(gradeBtn);
    actionRow.appendChild(sendToWebBtn);

    bar.appendChild(topRow);
    bar.appendChild(actionRow);
    bar.appendChild(statusLine);

    // Chèn ngay dưới tiêu đề đầu tiên của popup (kể cả khi tiêu đề nằm trong 1 thẻ div header con)
    const titleNode = findDialogTitleElement(dialog);
    if (titleNode && titleNode.parentElement) {
      let anchorBlock = titleNode;
      while (
        anchorBlock.parentElement &&
        anchorBlock.parentElement !== dialog &&
        anchorBlock.parentElement.children.length <= 2
      ) {
        anchorBlock = anchorBlock.parentElement;
      }
      anchorBlock.insertAdjacentElement("afterend", bar);
    } else if (dialog.firstElementChild) {
      dialog.firstElementChild.insertAdjacentElement("afterend", bar);
    } else {
      dialog.prepend(bar);
    }

    // Nếu đã có kết quả chấm sẵn từ chế độ Hàng loạt -> tự động điền ngay lần đầu mở popup (0ms chờ!)
    if (
      queuedMatch &&
      dialog.getAttribute("data-codeluma-hw-autofilled") !== queuedMatch.key
    ) {
      dialog.setAttribute("data-codeluma-hw-autofilled", queuedMatch.key);
      void (async () => {
        await sleep(60);
        await fillMarkSubmissionDialog(
          dialog,
          queuedMatch.score,
          queuedMatch.noteText
        );
        chrome.runtime.sendMessage(
          { type: "CODELUMA_MARK_HW_FILLED", key: queuedMatch.key },
          (res) => {
            if (res?.hwQueue) {
              currentHwQueue = res.hwQueue;
              decorateHwSubmissionTable();
              renderHwTableActionBar();
            }
          }
        );
      })();
    }
  }

  // ---------- Bảng tổng hợp Mark Submission (Gom chấm hàng loạt & Huy hiệu ⚡) ----------

  /** Tìm bảng ma trận "Mark Submission" (các cột Homework 1, Homework 2... và các ô Submitted). */
  function findMarkSubmissionTableInfo() {
    const tables = Array.from(document.querySelectorAll("table"));
    for (const table of tables) {
      // Bỏ qua bảng điểm danh / nhận xét có cột nút "Nhận xét học sinh"
      if (table.querySelector(".full-name .name-display")) continue;

      const headerCells = Array.from(
        table.querySelectorAll("thead th, thead td, tr:first-child th")
      );
      const columns = [];
      let homeworkColCount = 0;

      headerCells.forEach((th, colIdx) => {
        const label = (th.textContent || "").trim();
        const m = label.match(/(?:homework|lesson|slot|buổi|buoi)\s*#?\s*(\d{1,2})/i);
        if (m) {
          homeworkColCount++;
          columns.push({
            colIdx,
            sessionNumber: Number(m[1]),
            label: `Homework ${m[1]}`,
          });
        } else {
          columns.push({ colIdx, sessionNumber: null, label });
        }
      });

      if (homeworkColCount >= 1) {
        return { table, columns };
      }
    }
    return null;
  }

  function extractRowStudentName(row) {
    const firstCell = row.querySelector("td, th");
    if (!firstCell) return "";
    const clone = firstCell.cloneNode(true);
    clone
      .querySelectorAll(`button, svg, [${HW_CELL_BADGE_ATTR}]`)
      .forEach((n) => n.remove());
    return (clone.textContent || "")
      .normalize("NFC")
      .trim()
      .replace(/\s+/g, " ");
  }

  /** Quét danh sách các ô đang có trạng thái Submitted(...) trên bảng Mark Submission. */
  function collectSubmittedTableTargets(tableInfo, filterSessionNumber = null) {
    const targets = [];
    const rows = Array.from(tableInfo.table.querySelectorAll("tbody tr"));

    for (const row of rows) {
      const studentName = extractRowStudentName(row);
      if (!studentName) continue;

      const cells = Array.from(row.querySelectorAll("td"));
      for (const col of tableInfo.columns) {
        if (!col.sessionNumber) continue;
        if (
          filterSessionNumber !== null &&
          Number(col.sessionNumber) !== Number(filterSessionNumber)
        ) {
          continue;
        }
        const cell = cells[col.colIdx];
        if (!cell) continue;

        // 1. Ô đang thu gọn có chữ "Submitted..." (VD "Submitted(2/2)", "Submitted(1/1)")
        const candidates = Array.from(
          cell.querySelectorAll("button, [role='button'], span, div")
        ).filter((el) => !el.hasAttribute(HW_CELL_BADGE_ATTR));

        const trigger = candidates.find((el) => {
          if (el.children.length > 1) return false;
          const t = (el.textContent || "").trim();
          return /^submitted\b/i.test(t);
        });

        if (trigger) {
          targets.push({
            studentName,
            sessionNumber: col.sessionNumber,
            colIdx: col.colIdx,
            columnLabel: col.label,
            cell,
            trigger,
          });
          continue;
        }

        // 2. Ô đã bung sẵn các dòng con "Practice task (No 1)" kèm nút "Mark" chưa chấm
        const markButtons = Array.from(
          cell.querySelectorAll("button, [role='button']")
        ).filter((btn) => {
          if (btn.hasAttribute(HW_CELL_BADGE_ATTR)) return false;
          const t = (btn.textContent || "").trim();
          return /^mark$/i.test(t);
        });
        for (const markBtn of markButtons) {
          targets.push({
            studentName,
            sessionNumber: col.sessionNumber,
            colIdx: col.colIdx,
            columnLabel: col.label,
            cell,
            trigger: markBtn,
          });
        }
      }
    }
    return targets;
  }

  /** Đóng popup Mark Submission an toàn bằng nút Exit (TUYỆT ĐỐI không chạm nút Save). */
  async function closeMarkSubmissionDialogSafely(dialog) {
    const exitBtn = Array.from(dialog.querySelectorAll("button")).find((b) => {
      if (b.closest(`[${HW_BAR_ATTR}]`)) return false;
      const txt = normalizeText(b.textContent || "");
      return txt === "exit" || txt === "close" || txt === "cancel" || txt === "đóng";
    });

    if (exitBtn) {
      exitBtn.click();
    } else {
      dialog.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    }

    for (let i = 0; i < 20; i++) {
      await sleep(70);
      if (!document.body.contains(dialog)) break;
    }
  }

  async function waitForMarkSubmissionDialogOpen(timeoutMs = 3500) {
    const steps = Math.ceil(timeoutMs / 90);
    for (let i = 0; i < steps; i++) {
      const dialogs = findMarkSubmissionDialogs();
      if (dialogs.length > 0) {
        const dlg = dialogs[dialogs.length - 1];
        // Chờ tiêu đề & dòng đính kèm render xong
        const title = readDialogTitleSync(dlg);
        if (title) {
          await sleep(140);
          return dlg;
        }
      }
      await sleep(90);
    }
    return null;
  }

  /**
   * Gom toàn bộ bài Submitted trên bảng Mark Submission (tải file vào RAM, đóng Exit gọn gàng)
   * rồi chuyển sang trang Bài tập hàng ngày trên CodeLuma để chấm hàng loạt.
   */
  async function harvestBatchSubmissionsToCodeLuma(
    tableInfo,
    filterSessionNumber,
    onProgress
  ) {
    if (hwBatchHarvestInProgress) return { ok: false, error: "Đang gom bài." };
    const targets = collectSubmittedTableTargets(tableInfo, filterSessionNumber);
    if (targets.length === 0) {
      return {
        ok: false,
        error: "Không có ô Submitted nào chưa chấm trong phạm vi đã chọn.",
      };
    }

    hwBatchHarvestInProgress = true;
    hwBatchCancelRequested = false;

    const collectedItems = [];
    const seenKeys = new Set();
    let activeClass = activeLmsClassCode || detectActiveLmsClassCode() || "";

    try {
      const harvestDialogIntoItems = async (dialog, target) => {
        const fetched = await fetchOpenModalFilesIntoRam(dialog);
        const classCode = fetched.meta?.classCode || activeClass || "";
        if (classCode) activeClass = classCode;

        const sessionNumber =
          fetched.meta?.sessionNumber || target.sessionNumber;
        const studentName = fetched.meta?.studentName || target.studentName;
        const taskTitle = fetched.meta?.taskTitle || "";
        const totalTasks = detectLmsSessionTotalTasks(dialog, {
          sessionNumber,
          taskTitle,
        });

        const key = buildHwSubmissionKey(
          classCode,
          sessionNumber,
          studentName,
          taskTitle
        );
        const studentLessonKey = buildHwStudentLessonKey(
          classCode,
          sessionNumber,
          studentName
        );

        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          collectedItems.push({
            key,
            studentLessonKey,
            rawTitle:
              fetched.meta?.rawTitle ||
              `${classCode}-Lesson ${sessionNumber}-${studentName}`,
            classCode,
            courseName: fetched.meta?.courseName || activeLmsCourseName || "",
            courseShortName:
              fetched.meta?.courseShortName || activeLmsCourseShortName || "",
            sessionNumber,
            studentName,
            taskTitle,
            totalTasks,
            submittedLate: Boolean(fetched.meta?.submittedLate),
            attachments: fetched.attachments || [],
            fetchedFiles: fetched.ok ? fetched.files : [],
            fetchError: fetched.ok
              ? ""
              : fetched.error || "Không tải được file.",
          });
        }

        await closeMarkSubmissionDialogSafely(dialog);
        await sleep(160);
      };

      for (let i = 0; i < targets.length; i++) {
        if (hwBatchCancelRequested) break;
        const target = targets[i];
        onProgress?.(
          `⏳ Đang tải bài ${i + 1}/${targets.length}: ${target.studentName} (${target.columnLabel})...`
        );

        lastNonDialogClickTarget = target.cell;
        target.trigger.click();
        let dialog = await waitForMarkSubmissionDialogOpen(1800);

        if (dialog) {
          await harvestDialogIntoItems(dialog, target);
          continue;
        }

        // Trường hợp bấm Submitted(2/2) hoặc Submitted(1/1) làm bung các dòng con (Practice task No 1, No 2...) kèm nút Mark
        const parentRow = target.cell.closest("tr");
        const nextRow = parentRow?.nextElementSibling;
        const candidateScopes = [target.cell];
        if (nextRow) {
          const nextCells = Array.from(nextRow.querySelectorAll("td"));
          const totalCols = tableInfo.columns.length;
          if (
            typeof target.colIdx === "number" &&
            nextCells.length >= totalCols &&
            nextCells[target.colIdx]
          ) {
            candidateScopes.push(nextCells[target.colIdx]);
          } else if (
            typeof target.colIdx === "number" &&
            nextCells.length === totalCols - 1 &&
            target.colIdx >= 1 &&
            nextCells[target.colIdx - 1]
          ) {
            candidateScopes.push(nextCells[target.colIdx - 1]);
          } else {
            candidateScopes.push(nextRow);
          }
        }

        const subTriggers = [];
        const seenTriggerEls = new Set();
        for (const scopeEl of candidateScopes) {
          const btns = Array.from(
            scopeEl.querySelectorAll("button, [role='button'], a")
          );
          for (const el of btns) {
            if (el === target.trigger || seenTriggerEls.has(el)) continue;
            const txt = (el.textContent || "").trim();
            if (/^(?:mark|chấm)$/i.test(txt) || /^submitted\b/i.test(txt)) {
              seenTriggerEls.add(el);
              subTriggers.push(el);
            }
          }
        }

        for (const subBtn of subTriggers) {
          if (hwBatchCancelRequested) break;
          lastNonDialogClickTarget = subBtn;
          subBtn.click();
          dialog = await waitForMarkSubmissionDialogOpen(2400);
          if (dialog) {
            await harvestDialogIntoItems(dialog, target);
          }
        }
      }

      if (collectedItems.length === 0) {
        return {
          ok: false,
          error: hwBatchCancelRequested
            ? "Đã dừng gom bài."
            : "Không đọc được bài nộp nào từ bảng.",
        };
      }

      await new Promise((resolve) => {
        chrome.runtime.sendMessage(
          {
            type: "CODELUMA_EXPORT_HW_BATCH",
            payload: {
              classCode: activeClass,
              courseName: activeLmsCourseName || "",
              courseShortName: activeLmsCourseShortName || "",
              items: collectedItems,
            },
          },
          () => resolve(true)
        );
      });

      return { ok: true, count: collectedItems.length };
    } finally {
      hwBatchHarvestInProgress = false;
      hwBatchCancelRequested = false;
    }
  }

  /** Gắn huy hiệu `⚡ 85đ` / `✅ 85đ` cạnh các ô Submitted trên bảng Mark Submission khi có kết quả từ CodeLuma. */
  function decorateHwSubmissionTable() {
    const tableInfo = findMarkSubmissionTableInfo();
    if (!tableInfo) return;

    const hasValidQueue = isHwQueueForCurrentClass(currentHwQueue);
    const filledSet = new Set(currentHwQueue?.filledKeys || []);
    const rows = Array.from(tableInfo.table.querySelectorAll("tbody tr"));

    for (const row of rows) {
      const studentName = extractRowStudentName(row);
      const cells = Array.from(row.querySelectorAll("td"));

      for (const col of tableInfo.columns) {
        if (!col.sessionNumber) continue;
        const cell = cells[col.colIdx];
        if (!cell) continue;

        const existingBadge = cell.querySelector(`[${HW_CELL_BADGE_ATTR}]`);
        if (!hasValidQueue || !studentName) {
          if (existingBadge) existingBadge.remove();
          continue;
        }

        const normStudent = stripDiacritics(studentName);
        const matches = (currentHwQueue.results || []).filter(
          (r) =>
            Number(r.sessionNumber) === Number(col.sessionNumber) &&
            stripDiacritics(r.studentName) === normStudent
        );

        if (matches.length === 0) {
          if (existingBadge) existingBadge.remove();
          continue;
        }

        const allFilled = matches.every((m) => filledSet.has(m.key));
        const singleIsRedo =
          matches.length === 1 &&
          Number(matches[0].score) < HW_REDO_SCORE_THRESHOLD;
        const label =
          matches.length === 1
            ? singleIsRedo
              ? `${allFilled ? "✅" : "🔄"} Làm lại`
              : `${allFilled ? "✅" : "⚡"} ${matches[0].score}đ`
            : `${allFilled ? "✅" : "⚡"} ${matches.length} bài`;
        const desiredSig = `${allFilled ? "done" : singleIsRedo ? "redo" : "ready"}|${label}`;

        if (
          existingBadge &&
          existingBadge.getAttribute("data-sig") === desiredSig
        ) {
          continue;
        }
        if (existingBadge) existingBadge.remove();

        const pill = document.createElement("span");
        pill.setAttribute(HW_CELL_BADGE_ATTR, "1");
        pill.setAttribute("data-sig", desiredSig);
        pill.textContent = label;
        pill.title = allFilled
          ? "Đã tự điền từ CodeLuma vào popup"
          : singleIsRedo
            ? `Điểm AI ${matches[0].score}/100 (< 50) — bấm mở để tự chọn Request redo submission & điền lý do làm lại!`
            : "Đã có kết quả chấm AI từ CodeLuma — bấm vào Submitted để tự điền ngay!";
        Object.assign(pill.style, {
          display: "inline-flex",
          alignItems: "center",
          marginLeft: "6px",
          padding: "2px 7px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: "700",
          background: allFilled
            ? "#dcfce7"
            : singleIsRedo
              ? "#fef3c7"
              : "#eef2ff",
          color: allFilled
            ? "#15803d"
            : singleIsRedo
              ? "#b45309"
              : "#4338ca",
          border: allFilled
            ? "1px solid #86efac"
            : singleIsRedo
              ? "1px solid #fcd34d"
              : "1px solid #a5b4fc",
          verticalAlign: "middle",
          userSelect: "none",
        });
        cell.appendChild(pill);
      }
    }
  }

  /** Gắn thanh nút "⚡ Gom bài Submitted sang CodeLuma" ngay phía trên bảng Mark Submission. */
  function renderHwTableActionBar() {
    const tableInfo = findMarkSubmissionTableInfo();
    const existing = document.getElementById(HW_TABLE_BAR_ID);

    if (!tableInfo || !tableInfo.table.parentElement) {
      if (existing) existing.remove();
      return;
    }

    if (hwBatchHarvestInProgress) return;

    const allTargets = collectSubmittedTableTargets(tableInfo, null);
    const sessionsWithSubmissions = Array.from(
      new Set(allTargets.map((t) => t.sessionNumber))
    ).sort((a, b) => a - b);

    const hasQueue = isHwQueueForCurrentClass(currentHwQueue);
    const queueTotal = hasQueue ? currentHwQueue.results.length : 0;
    const filledSet = new Set(currentHwQueue?.filledKeys || []);
    const queueRemaining = hasQueue
      ? currentHwQueue.results.filter((r) => !filledSet.has(r.key)).length
      : 0;

    const sig = `${allTargets.length}|${sessionsWithSubmissions.join(",")}|${queueTotal}|${queueRemaining}|${currentHwQueue?.updatedAt || ""}`;
    if (existing && existing.getAttribute("data-sig") === sig) {
      return;
    }
    if (existing) existing.remove();

    const bar = document.createElement("div");
    bar.id = HW_TABLE_BAR_ID;
    bar.setAttribute("data-sig", sig);
    Object.assign(bar.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: "10px",
      margin: "6px 0 10px 0",
      padding: "8px 12px",
      borderRadius: "10px",
      background: "linear-gradient(90deg, #f8fafc 0%, #eef2ff 100%)",
      border: "1px solid #e0e7ff",
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      fontSize: "12.5px",
    });

    const leftStatus = document.createElement("div");
    Object.assign(leftStatus.style, {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "8px",
      color: "#1e1b4b",
      fontWeight: "600",
    });

    if (hasQueue && queueTotal > 0) {
      const qSpan = document.createElement("span");
      qSpan.textContent =
        queueRemaining === 0
          ? `✅ Đã điền đủ ${queueTotal}/${queueTotal} bài`
          : `⚡ Đã chấm ${queueTotal} bài (còn ${queueRemaining} chờ lưu) — mở ô ⚡ để tự điền`;
      qSpan.style.color = queueRemaining === 0 ? "#047857" : "#4338ca";
      leftStatus.appendChild(qSpan);

      const clearHwBtn = document.createElement("button");
      clearHwBtn.type = "button";
      clearHwBtn.textContent = "✕ Xóa tạm";
      Object.assign(clearHwBtn.style, {
        height: "26px",
        padding: "0 8px",
        borderRadius: "6px",
        border: "1px solid #c7d2fe",
        background: "#ffffff",
        color: "#4338ca",
        fontSize: "11.5px",
        fontWeight: "600",
        cursor: "pointer",
      });
      clearHwBtn.addEventListener("click", () => {
        chrome.runtime.sendMessage({ type: "CODELUMA_CLEAR_HW_RESULTS" }, () => {
          currentHwQueue = null;
          scanPage();
        });
      });
      leftStatus.appendChild(clearHwBtn);
    } else {
      leftStatus.textContent =
        allTargets.length > 0
          ? `✦ CodeLuma · ${allTargets.length} bài Submitted chờ chấm`
          : "✦ CodeLuma · Mở bài nộp bất kỳ để chấm AI";
    }

    const rightControls = document.createElement("div");
    Object.assign(rightControls.style, {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "8px",
    });

    if (allTargets.length > 0) {
      const colSelect = document.createElement("select");
      Object.assign(colSelect.style, {
        height: "32px",
        padding: "0 8px",
        borderRadius: "7px",
        border: "1px solid #c7d2fe",
        background: "#ffffff",
        fontSize: "12px",
        color: "#1f2937",
      });

      const allOpt = document.createElement("option");
      allOpt.value = "";
      allOpt.textContent = `Tất cả (${allTargets.length} bài)`;
      colSelect.appendChild(allOpt);

      for (const sessNum of sessionsWithSubmissions) {
        const cnt = allTargets.filter((t) => t.sessionNumber === sessNum).length;
        const opt = document.createElement("option");
        opt.value = String(sessNum);
        opt.textContent = `Homework ${sessNum} (${cnt} bài)`;
        colSelect.appendChild(opt);
      }

      const batchBtn = document.createElement("button");
      batchBtn.type = "button";
      batchBtn.textContent = "⚡ Gom chấm hàng loạt";
      Object.assign(batchBtn.style, {
        height: "32px",
        padding: "0 14px",
        borderRadius: "7px",
        border: "1px solid #4f46e5",
        background: "linear-gradient(90deg, #4f46e5 0%, #6366f1 100%)",
        color: "#ffffff",
        fontSize: "12.5px",
        fontWeight: "600",
        cursor: "pointer",
        boxShadow: "0 2px 6px rgba(79, 70, 229, 0.25)",
      });

      batchBtn.addEventListener("click", async () => {
        if (hwBatchHarvestInProgress) {
          hwBatchCancelRequested = true;
          return;
        }
        const chosenSess = colSelect.value ? Number(colSelect.value) : null;
        colSelect.disabled = true;
        batchBtn.textContent = "⏹ Dừng gom bài";
        batchBtn.style.background = "#dc2626";
        batchBtn.style.borderColor = "#dc2626";

        const res = await harvestBatchSubmissionsToCodeLuma(
          tableInfo,
          chosenSess,
          (msg) => {
            leftStatus.textContent = msg;
          }
        );

        colSelect.disabled = false;
        batchBtn.textContent = "⚡ Gom chấm hàng loạt";
        batchBtn.style.background =
          "linear-gradient(90deg, #4f46e5 0%, #6366f1 100%)";
        batchBtn.style.borderColor = "#4f46e5";

        if (!res.ok) {
          leftStatus.textContent = `⚠️ ${res.error}`;
          leftStatus.style.color = "#b45309";
        } else {
          leftStatus.textContent = `✓ Đã chuyển ${res.count} bài sang trang Bài tập hàng ngày trên CodeLuma!`;
          leftStatus.style.color = "#059669";
        }
      });

      rightControls.appendChild(colSelect);
      rightControls.appendChild(batchBtn);
    }

    bar.appendChild(leftStatus);
    bar.appendChild(rightControls);

    const scrollContainer =
      tableInfo.table.closest(".MuiTableContainer-root") || tableInfo.table;
    scrollContainer.insertAdjacentElement("beforebegin", bar);
  }

  function isHwQueueComplete(hwQueue) {
    if (
      !hwQueue ||
      !Array.isArray(hwQueue.results) ||
      hwQueue.results.length === 0 ||
      !Array.isArray(hwQueue.filledKeys) ||
      hwQueue.filledKeys.length === 0
    ) {
      return false;
    }
    const filledSet = new Set(hwQueue.filledKeys);
    return hwQueue.results.every((r) => filledSet.has(r.key));
  }

  /** Khi tất cả điểm bài tập trong hàng đợi đã điền và popup cuối đã đóng (GV bấm Save), tự xóa sạch bộ nhớ tạm. */
  function scheduleHwAutoClearIfComplete() {
    const anyHwDialogOpen = findMarkSubmissionDialogs().length > 0;
    if (
      !isHwQueueForCurrentClass(currentHwQueue) ||
      !isHwQueueComplete(currentHwQueue) ||
      anyHwDialogOpen
    ) {
      if (hwAutoClearTimer) {
        clearTimeout(hwAutoClearTimer);
        hwAutoClearTimer = null;
      }
      return;
    }
    if (hwAutoClearTimer) return;

    const completedVer = currentHwQueue.updatedAt;
    hwAutoClearTimer = setTimeout(() => {
      hwAutoClearTimer = null;
      if (
        !isHwQueueComplete(currentHwQueue) ||
        findMarkSubmissionDialogs().length > 0 ||
        currentHwQueue.updatedAt !== completedVer
      ) {
        return;
      }
      chrome.runtime.sendMessage({ type: "CODELUMA_CLEAR_HW_RESULTS" }, () => {
        if (chrome.runtime.lastError) return;
        currentHwQueue = null;
        scanPage();
      });
    }, 3500);
  }

  function scanPage() {
    if (hwBatchHarvestInProgress) return;
    isMutatingOwnDom = true;
    try {
      decorateStudentTableRows();
      renderTableActionBar();
      renderFloatingStatus();
      const dialogs = document.querySelectorAll('div.MuiDialog-paper[role="dialog"]');
      dialogs.forEach((dialog) => attachModalToolbar(dialog));

      // Tab Submission / Mark Submission
      decorateHwSubmissionTable();
      renderHwTableActionBar();
      const hwDialogs = findMarkSubmissionDialogs();
      hwDialogs.forEach((dlg) => attachMarkSubmissionToolbar(dlg));
    } finally {
      isMutatingOwnDom = false;
    }
    scheduleAutoClearIfComplete();
    scheduleHwAutoClearIfComplete();
  }

  async function scanPageWithProducts() {
    if (hwBatchHarvestInProgress) return;
    await Promise.all([refreshLmsPageInfo(), refreshStudentProductsCache()]);
    scanPage();
  }

  function loadInitialQueue() {
    chrome.runtime.sendMessage({ type: "CODELUMA_GET_CATALOG" }, (catRes) => {
      if (!chrome.runtime.lastError && catRes?.catalog) {
        assignmentCatalog = catRes.catalog;
      }
    });
    chrome.runtime.sendMessage({ type: "CODELUMA_GET_HW_RESULTS" }, (hwRes) => {
      if (!chrome.runtime.lastError) {
        currentHwQueue = hwRes?.hwQueue || null;
      }
    });
    chrome.runtime.sendMessage({ type: "CODELUMA_GET_QUEUE" }, (res) => {
      if (chrome.runtime.lastError) return;
      currentQueue = res?.queue || null;
      scanPageWithProducts();
    });
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    let shouldRescan = false;
    if (changes[STORAGE_KEY]) {
      currentQueue = changes[STORAGE_KEY].newValue || null;
      shouldRescan = true;
    }
    if (changes[HW_RESULTS_KEY]) {
      currentHwQueue = changes[HW_RESULTS_KEY].newValue || null;
      shouldRescan = true;
    }
    if (changes[CATALOG_KEY]) {
      assignmentCatalog = changes[CATALOG_KEY].newValue || null;
      shouldRescan = true;
    }
    if (shouldRescan) {
      scanPageWithProducts();
    }
  });

  function isOwnExtensionNode(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    return Boolean(
      node.id === STATUS_PILL_ID ||
        node.id === TABLE_ACTION_BAR_ID ||
        node.id === HW_TABLE_BAR_ID ||
        node.hasAttribute?.(ROW_BADGE_ATTR) ||
        node.hasAttribute?.(HW_CELL_BADGE_ATTR) ||
        node.hasAttribute?.(BAR_ATTR) ||
        node.hasAttribute?.(HW_BAR_ATTR) ||
        node.closest?.(
          `#${STATUS_PILL_ID}, #${TABLE_ACTION_BAR_ID}, #${HW_TABLE_BAR_ID}, [${BAR_ATTR}], [${HW_BAR_ATTR}]`
        )
    );
  }

  let debounceTimer = null;
  const observer = new MutationObserver((mutations) => {
    if (isMutatingOwnDom || hwBatchHarvestInProgress) return;
    const hasForeignChange = mutations.some((m) => {
      if (isOwnExtensionNode(m.target)) return false;
      for (const n of m.addedNodes) {
        if (!isOwnExtensionNode(n)) return true;
      }
      for (const n of m.removedNodes) {
        if (!isOwnExtensionNode(n)) return true;
      }
      return false;
    });
    if (!hasForeignChange) return;

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      scanPageWithProducts();
    }, 220);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  loadInitialQueue();
})();
