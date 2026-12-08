/**
 * MAIN-world helper chạy trên https://lms.mindx.edu.vn/* (v1.4.0).
 *
 * Nhiệm vụ:
 * 1. Đọc React Fiber props/state có sẵn trên trang cho cả tab Nhận xét (14 buổi, 9 ĐNL,
 *    Sản phẩm học sinh, Dạy thay, Tạo lớp Buổi 1) lẫn tab Submission (Mark Submission).
 * 2. Trích xuất link file bài nộp của học viên trên popup / bảng Mark Submission (hoặc bắt
 *    link tải động / blob trong RAM mà KHÔNG lưu file xuống ổ cứng Windows).
 * 3. Commit chuẩn giá trị ô số React 18 (cập nhật cả `_valueTracker`, controlled `onChange`
 *    lẫn uncontrolled `onBlur`).
 */

(function initLmsPageReader() {
  function normalizeText(str) {
    return String(str || "")
      .normalize("NFC")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function findReactFiber(domNode) {
    if (!domNode) return null;
    for (const key of Object.keys(domNode)) {
      if (
        key.startsWith("__reactFiber$") ||
        key.startsWith("__reactInternalInstance$")
      ) {
        return domNode[key];
      }
    }
    return null;
  }

  function findReactProps(domNode) {
    if (!domNode) return null;
    for (const key of Object.keys(domNode)) {
      if (key.startsWith("__reactProps$")) {
        return domNode[key];
      }
    }
    return null;
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    const chunks = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const sub = bytes.subarray(i, i + chunkSize);
      chunks.push(String.fromCharCode.apply(null, sub));
    }
    return btoa(chunks.join(""));
  }

  function extractWorksFromElement(el) {
    let fiber = findReactFiber(el);
    let steps = 0;
    while (fiber && steps < 25) {
      const props = fiber.memoizedProps;
      if (
        props &&
        Array.isArray(props.studentWorks) &&
        props.studentWorks.length > 0
      ) {
        return props.studentWorks;
      }
      fiber = fiber.return;
      steps++;
    }
    return [];
  }

  /** Đổi HTML (VD ReactQuill <p>...</p>, <ol><li>...) sang plain text sạch giữ nguyên xuống dòng & gạch đầu dòng. */
  function toPlainText(raw) {
    const str = String(raw || "");
    if (!str.trim()) return "";
    if (!/[<&]/.test(str)) return str.trim();
    const div = document.createElement("div");
    div.innerHTML = str;
    div.querySelectorAll(".ql-ui, script, style").forEach((el) => el.remove());
    div.querySelectorAll("li").forEach((li) => {
      const txt = (li.textContent || "").trim();
      if (txt && !/^[-•*]/.test(txt)) {
        li.textContent = `- ${txt}`;
      }
    });
    const htmlWithBreaks = div.innerHTML
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, "\n");
    const tmp = document.createElement("div");
    tmp.innerHTML = htmlWithBreaks;
    return (tmp.textContent || "")
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function cleanStudentName(name) {
    return String(name || "")
      .normalize("NFC")
      .trim()
      .replace(/\s+/g, " ");
  }

  const DNL_AREA_MATCHERS = [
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

  function scoreToLevelLabel(score) {
    if (score >= 5) return "Xuất sắc";
    if (score === 4) return "Khá";
    if (score === 3) return "Trung bình";
    if (score === 2) return "Cần cố gắng";
    return "Chưa đạt";
  }

  /** Gom map commentAreaId -> key tiêu chí ĐNL của CodeLuma từ courseProcess. */
  function buildDnlAreaKeyMap(courseProcess) {
    const map = new Map();
    if (!courseProcess || typeof courseProcess !== "object") return map;

    const registerAreas = (areas) => {
      if (!Array.isArray(areas)) return;
      for (const area of areas) {
        if (!area || !area.id || !area.name) continue;
        const cleanName = normalizeText(area.name);
        const matcher = DNL_AREA_MATCHERS.find((m) =>
          m.patterns.some((p) => cleanName.includes(p))
        );
        if (matcher) {
          map.set(String(area.id), matcher.key);
        }
      }
    };

    registerAreas(courseProcess.defaultCommentAreas);
    if (Array.isArray(courseProcess.checkpointSessions)) {
      for (const cp of courseProcess.checkpointSessions) {
        if (Array.isArray(cp?.evaluations)) {
          for (const ev of cp.evaluations) {
            registerAreas(ev?.commentAreas);
            registerAreas(ev?.otherComments);
          }
        }
      }
    }
    if (courseProcess.finalSession) {
      const fs = courseProcess.finalSession;
      if (Array.isArray(fs.finalEvaluations)) {
        for (const ev of fs.finalEvaluations) {
          registerAreas(ev?.commentAreas);
          registerAreas(ev?.otherComments);
        }
      }
      registerAreas(fs.demoScore?.commentAreas);
    }
    return map;
  }

  /** Tìm props tổng hợp (detailData, studentAttendances, courseProcess, slotNo...) từ bảng học viên LMS. */
  function findClassCommentsProps() {
    const commentBtns = Array.from(
      document.querySelectorAll("table.MuiTable-root tbody button")
    ).filter((b) => normalizeText(b.textContent).includes("nhận xét học sinh"));

    for (const btn of commentBtns) {
      let fiber = findReactFiber(btn);
      let steps = 0;
      while (fiber && steps < 40) {
        const props = fiber.memoizedProps;
        if (
          props &&
          props.detailData &&
          (props.studentAttendances || props.slotIndex !== undefined)
        ) {
          return props;
        }
        fiber = fiber.return;
        steps++;
      }
    }
    return null;
  }

  /**
   * Tìm thông tin lớp (`detailData` / `classDetail` / `course`) trên BẤT KỲ tab nào của lớp
   * (kể cả tab Submission, Homework, General Info nơi không có nút "Nhận xét học sinh").
   */
  function findAnyClassDetailObject() {
    const commentProps = findClassCommentsProps();
    if (commentProps?.detailData) return commentProps.detailData;

    const seeds = [
      document.querySelector(".MuiTab-root.Mui-selected"),
      ...Array.from(document.querySelectorAll("table.MuiTable-root")).slice(0, 3),
      ...Array.from(document.querySelectorAll("h1, h2, h3, h4, h5")).slice(0, 8),
    ].filter(Boolean);

    for (const seed of seeds) {
      let fiber = findReactFiber(seed);
      let steps = 0;
      while (fiber && steps < 35) {
        const p = fiber.memoizedProps;
        if (p && typeof p === "object") {
          const cand =
            p.detailData || p.classDetail || p.classData || p.classInfo || null;
          if (cand && typeof cand === "object" && cand.name) {
            return cand;
          }
          if (
            typeof p.name === "string" &&
            p.course &&
            typeof p.course === "object" &&
            (Array.isArray(p.slots) || p.status)
          ) {
            return p;
          }
        }
        fiber = fiber.return;
        steps++;
      }
    }
    return null;
  }

  function mapLmsAttendanceStatus(rawStatus) {
    const up = String(rawStatus || "").toUpperCase();
    if (up.includes("ABSENT")) return "absent";
    if (up.includes("LATE")) return "late";
    if (up.includes("ATTENDED")) return "attended";
    return "unknown";
  }

  function mapSlotTypeToFormat(slotType, sessionNumber) {
    const t = String(slotType || "").toLowerCase();
    if (t.includes("final")) return "final_presentation";
    if (t.includes("checkpoint")) return "periodic_test";
    if (sessionNumber === 14) return "final_presentation";
    if (sessionNumber === 5 || sessionNumber === 9) return "periodic_test";
    return "standard";
  }

  function extractDateIso(rawDate) {
    if (!rawDate) return "";
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  /** Tách bình luận chung + 9 tiêu chí ĐNL từ 1 dòng StudentAttendance của MindX LMS. */
  function extractStudentCommentFromAttendance(att, areaKeyMap) {
    const areas = Array.isArray(att?.commentByAreas) ? att.commentByAreas : [];

    let generalHtml = "";
    const contentArea = areas.find(
      (a) => String(a?.type || "").toUpperCase() === "CONTENT" && a?.content
    );
    if (contentArea) {
      generalHtml = contentArea.content;
    } else if (typeof att?.comment === "string" && att.comment.trim()) {
      generalHtml = att.comment.replace(/^\s*-\s*Đánh giá chung\s*:\s*/i, "");
    }
    const comment = toPlainText(generalHtml);

    const dnlEvaluations = {};
    for (const area of areas) {
      if (String(area?.type || "").toUpperCase() !== "RATE") continue;
      const grade = Number(area?.grade || 0);
      const areaComment = toPlainText(area?.content || "");
      const key = areaKeyMap.get(String(area?.commentAreaId || ""));
      if (key && (grade > 0 || areaComment)) {
        const clampedScore = Math.min(5, Math.max(1, Math.round(grade || 4)));
        dnlEvaluations[key] = {
          score: clampedScore,
          level: scoreToLevelLabel(clampedScore),
          comment: areaComment,
        };
      }
    }

    const submitStatus = String(
      att?.commentSubmitStatus?.status || att?.commentStatus?.status || ""
    ).toUpperCase();
    const hasSavedComment = Boolean(
      comment ||
        Object.keys(dnlEvaluations).length > 0 ||
        att?.commentStatus === "Commented" ||
        submitStatus.includes("APPROVED") ||
        submitStatus.includes("PENDING")
    );

    return {
      comment,
      dnlEvaluations:
        Object.keys(dnlEvaluations).length > 0 ? dnlEvaluations : undefined,
      hasSavedComment,
    };
  }

  /** Đọc nhanh mã lớp + khóa học + số buổi đang mở trên LMS (hỗ trợ mọi tab). */
  function readActiveLmsPageInfo() {
    const props = findClassCommentsProps();
    const detail = props?.detailData || findAnyClassDetailObject();
    if (!detail) return null;
    const sessionNumber = props
      ? Number(
          props.slotNo ||
            (typeof props.slotIndex === "number" ? props.slotIndex + 1 : 0)
        ) || null
      : null;
    const slots = Array.isArray(detail.slots) ? detail.slots : [];
    return {
      classCode: String(detail.name || "").trim(),
      courseName: String(detail.course?.name || "").trim(),
      courseShortName: String(detail.course?.shortName || "").trim(),
      sessionNumber,
      totalSessions: slots.length || null,
    };
  }

  function readFullLmsClassExport(options = {}) {
    const includeAllSlots = Boolean(options && options.includeAllSlots);
    const props = findClassCommentsProps();
    if (!props || !props.detailData) return null;

    const detail = props.detailData;
    const areaKeyMap = buildDnlAreaKeyMap(props.courseProcess);
    const activeSessionNumber =
      Number(
        props.slotNo ||
          (typeof props.slotIndex === "number" ? props.slotIndex + 1 : 0)
      ) || null;

    const productsByStudent = new Map();
    for (const item of readAllStudentProductComments()) {
      const k = normalizeText(cleanStudentName(item.studentName));
      if (k && item.comments?.length) {
        productsByStudent.set(k, item.comments.join("\n\n").trim());
      }
    }

    const rosterMap = new Map();
    const registerRosterStudent = (s) => {
      const fullName = cleanStudentName(s.fullName);
      if (!fullName) return;
      const key = normalizeText(fullName);
      if (!rosterMap.has(key)) {
        rosterMap.set(key, {
          fullName,
          attendance: s.attendance || "unknown",
          hasSavedComment: Boolean(s.hasSavedComment),
          comment: s.comment || "",
          dnlEvaluations: s.dnlEvaluations,
          gradingSummary: productsByStudent.get(key) || "",
        });
      }
    };

    const parseAttendanceList = (list, isActiveSlot) => {
      const parsed = [];
      const seen = new Set();
      for (const att of Array.isArray(list) ? list : []) {
        const fullName = cleanStudentName(att?.student?.fullName || "");
        if (!fullName) continue;
        const key = normalizeText(fullName);
        if (seen.has(key)) continue;
        seen.add(key);

        const extracted = extractStudentCommentFromAttendance(att, areaKeyMap);
        parsed.push({
          fullName,
          attendance: mapLmsAttendanceStatus(att?.status),
          hasSavedComment: extracted.hasSavedComment,
          comment: extracted.comment,
          ...(extracted.dnlEvaluations
            ? { dnlEvaluations: extracted.dnlEvaluations }
            : {}),
          ...(isActiveSlot && productsByStudent.get(key)
            ? { gradingSummary: productsByStudent.get(key) }
            : {}),
        });
      }
      return parsed;
    };

    const activeAttendances = Array.isArray(props.studentAttendances?.value)
      ? props.studentAttendances.value
      : [];

    const exportedSessions = [];
    const slots = Array.isArray(detail.slots) ? detail.slots : [];

    for (const slot of slots) {
      const sessNum =
        typeof slot?.index === "number"
          ? slot.index + 1
          : Number(slot?.slotNo || 0);
      if (!sessNum || sessNum < 1) continue;

      const isActiveSlot = activeSessionNumber === sessNum;
      const rawAtt =
        isActiveSlot && activeAttendances.length > 0
          ? activeAttendances
          : Array.isArray(slot?.studentAttendance)
            ? slot.studentAttendance
            : [];

      const students = parseAttendanceList(rawAtt, isActiveSlot);
      const hasAnyComment = students.some(
        (s) => Boolean(s.comment) || Boolean(s.dnlEvaluations)
      );

      if (!includeAllSlots && !isActiveSlot && !hasAnyComment) continue;

      const rawSummary =
        isActiveSlot && props.summary ? props.summary : slot?.summary || "";
      const summaryPlain = toPlainText(rawSummary);
      const firstLine =
        summaryPlain
          .split("\n")
          .find((l) => l.trim())
          ?.trim() || "";
      const title =
        firstLine && firstLine.length <= 120 ? firstLine : `Buổi ${sessNum}`;

      const slotType = isActiveSlot
        ? props.slotType
        : slot?.slotType || slot?.type || "";
      const sessionDate = extractDateIso(
        (isActiveSlot ? props.startTime : null) || slot?.startTime || slot?.date
      );

      exportedSessions.push({
        sessionNumber: sessNum,
        title,
        content: summaryPlain,
        sessionDate,
        sessionFormat: mapSlotTypeToFormat(slotType, sessNum),
        students,
      });

      if (isActiveSlot) {
        for (const s of students) registerRosterStudent(s);
      }
    }

    for (const sess of exportedSessions) {
      for (const s of sess.students) registerRosterStudent(s);
    }

    exportedSessions.sort((a, b) => a.sessionNumber - b.sessionNumber);

    return {
      classCode: String(detail.name || "").trim(),
      courseName: String(detail.course?.name || "").trim(),
      courseShortName: String(detail.course?.shortName || "").trim(),
      sessionNumber: activeSessionNumber,
      totalSessions: slots.length || null,
      students: Array.from(rosterMap.values()),
      sessions: exportedSessions,
    };
  }

  /** Gom tất cả bình luận "Sản phẩm của học sinh" theo từng dòng học viên trên bảng hiện tại. */
  function readAllStudentProductComments() {
    const result = [];
    const rows = document.querySelectorAll(
      "table.MuiTable-root tbody tr.MuiTableRow-root"
    );

    for (const row of rows) {
      const nameEl = row.querySelector(".full-name .name-display");
      const studentName = nameEl?.textContent?.trim();
      if (!studentName) continue;

      const productBtn = Array.from(row.querySelectorAll("button")).find((b) =>
        normalizeText(b.textContent).includes("sản phẩm của học sinh")
      );
      if (!productBtn) continue;

      const works = extractWorksFromElement(productBtn);
      const comments = [];
      for (const work of works) {
        const text =
          work?.latestData?.comment ||
          work?.comment ||
          work?.teacherComment ||
          "";
        const plain = toPlainText(text);
        if (plain) {
          comments.push(plain);
        }
      }

      if (comments.length > 0) {
        result.push({ studentName, comments });
      }
    }

    return result;
  }

  /**
   * Commit chuẩn cho cả controlled input (`_valueTracker` + `input`/`change`) lẫn
   * uncontrolled input (`onBlur`) trên React 18 / MUI.
   */
  function commitMarkedNumericInput(value) {
    const el = document.querySelector('[data-codeluma-commit-blur="1"]');
    if (!el) return false;
    el.removeAttribute("data-codeluma-commit-blur");

    const prevVal = el.value;
    const strVal = String(value ?? "");
    const descriptor = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value"
    );
    if (descriptor && descriptor.set) {
      descriptor.set.call(el, strVal);
    } else {
      el.value = strVal;
    }

    // Đặt lại _valueTracker của React để controlled input nhận biết chắc chắn giá trị đã đổi
    if (el._valueTracker && typeof el._valueTracker.setValue === "function") {
      try {
        el._valueTracker.setValue(prevVal === strVal ? `${strVal}_old` : prevVal);
      } catch {
        // Bỏ qua
      }
    }

    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));

    const props = findReactProps(el);
    const fakeEvent = {
      target: el,
      currentTarget: el,
      type: "blur",
      bubbles: true,
      preventDefault() {},
      stopPropagation() {},
      persist() {},
    };

    if (props && typeof props.onChange === "function") {
      try {
        props.onChange({ ...fakeEvent, type: "change" });
      } catch {
        // Bỏ qua
      }
    }
    if (props && typeof props.onBlur === "function") {
      try {
        props.onBlur(fakeEvent);
        return true;
      } catch {
        // Bỏ qua
      }
    }
    return true;
  }

  // =========================================================================
  // Tab SUBMISSION / MARK SUBMISSION — Trích xuất file bài nộp học viên
  // =========================================================================

  const ATTACHMENT_EXT_RE =
    /\.(?:zip|rar|7z|py|ipynb|js|jsx|ts|tsx|mjs|cjs|html|htm|css|scss|json|csv|sql|xml|yml|yaml|java|c|h|cpp|hpp|cs|php|rb|go|rs|kt|swift|dart|lua|r|sh|bat|vue|svelte|docx|doc|xls|xlsx|ppt|pptx|pdf|txt|md|png|jpe?g|gif|webp)(?:[?#]|$)/i;

  const SUBMISSION_TITLE_PATTERN =
    /.+\s*-\s*(?:lesson|homework|slot|session|buổi|buoi)\s*#?\s*\d{1,2}\b/i;

  function isLikelyAttachmentUrl(rawUrl, propKeyHint = "") {
    const str = String(rawUrl || "").trim();
    if (!str || str.length < 6 || str.length > 2048) return false;
    if (/^(?:javascript:|mailto:|tel:|#|data:image\/svg)/i.test(str)) return false;
    if (str.includes("w3.org/")) return false;

    let resolved = "";
    try {
      if (/^https?:\/\//i.test(str) || str.startsWith("blob:")) {
        resolved = str;
      } else if (str.startsWith("//")) {
        resolved = `${window.location.protocol}${str}`;
      } else if (str.startsWith("/")) {
        resolved = new URL(str, window.location.origin).href;
      } else {
        return false;
      }
    } catch {
      return false;
    }

    const lower = resolved.toLowerCase();
    if (
      lower.includes("lms.mindx.edu.vn/admin") ||
      lower.includes("lms.mindx.edu.vn/login") ||
      lower.includes("fonts.googleapis.com") ||
      lower.includes("fonts.gstatic.com")
    ) {
      return false;
    }
    const keyLower = String(propKeyHint || "").toLowerCase();
    if (keyLower.includes("avatar") || keyLower === "icon" || keyLower === "logo") {
      return false;
    }

    if (resolved.startsWith("blob:")) return true;
    if (/\d{10,15}[-_]/.test(resolved)) return true;
    if (ATTACHMENT_EXT_RE.test(resolved)) return true;
    if (
      /(?:s3[.-]|amazonaws\.com|googleapis\.com|cloudfront\.net|cloudinary\.com|firebase|statics\.mindx|storage|upload|attachment|submission|download|presigned|signed)/i.test(
        resolved
      )
    ) {
      return true;
    }
    if (
      /(?:file|attach|download|submis|url|link|href|src|path)/i.test(keyLower) &&
      /^https?:\/\//i.test(resolved) &&
      !lower.endsWith("lms.mindx.edu.vn/")
    ) {
      return true;
    }
    return false;
  }

  function guessFileNameFromUrl(url, fallbackName = "") {
    const cleanFallback = String(fallbackName || "").trim();
    if (
      cleanFallback &&
      !cleanFallback.endsWith("...") &&
      /\.[a-z0-9]{1,8}$/i.test(cleanFallback)
    ) {
      return cleanFallback;
    }
    try {
      const parsedUrl = new URL(String(url || ""), window.location.origin);
      // Kiểm tra query param kiểu response-content-disposition=attachment; filename="..."
      const disp =
        parsedUrl.searchParams.get("response-content-disposition") ||
        parsedUrl.searchParams.get("filename") ||
        parsedUrl.searchParams.get("fileName") ||
        parsedUrl.searchParams.get("name") ||
        "";
      if (disp) {
        const fnMatch = disp.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
        const rawFn = fnMatch ? fnMatch[1] : disp;
        const decodedDisp = decodeURIComponent(rawFn).trim();
        if (decodedDisp && /\.[a-z0-9]{1,8}$/i.test(decodedDisp)) {
          return decodedDisp;
        }
      }
      const last =
        (parsedUrl.pathname || "").split("/").filter(Boolean).pop() || "";
      const decoded = decodeURIComponent(last).trim();
      if (decoded && decoded.length <= 220 && /\.[a-z0-9]{1,8}$/i.test(decoded)) {
        return decoded;
      }
      if (decoded && !cleanFallback) {
        return decoded;
      }
    } catch {
      // Bỏ qua
    }
    return cleanFallback.replace(/\.{3,}$/, "").trim() || "submission-file.txt";
  }

  /**
   * Quét đệ quy sâu (mặc định 12 tầng) một object trong React props / hooks state
   * để tìm tất cả đường dẫn file đính kèm bài nộp.
   */
  function collectAttachmentUrlsFromValue(
    rootVal,
    foundMap,
    maxDepth = 12,
    sharedVisited = null
  ) {
    const visited = sharedVisited || new WeakSet();

    function walk(val, depth, keyHint, siblingObj) {
      if (val == null || depth > maxDepth) return;

      if (typeof val === "string") {
        if (isLikelyAttachmentUrl(val, keyHint)) {
          let resolved = val.trim();
          if (resolved.startsWith("//")) {
            resolved = `${window.location.protocol}${resolved}`;
          } else if (resolved.startsWith("/")) {
            resolved = new URL(resolved, window.location.origin).href;
          }
          if (!foundMap.has(resolved)) {
            const siblingName =
              siblingObj && typeof siblingObj === "object"
                ? siblingObj.originalName ||
                  siblingObj.fileName ||
                  siblingObj.filename ||
                  siblingObj.file_name ||
                  siblingObj.name ||
                  siblingObj.title ||
                  ""
                : "";
            foundMap.set(resolved, {
              url: resolved,
              name: guessFileNameFromUrl(
                resolved,
                typeof siblingName === "string" ? siblingName : ""
              ),
            });
          }
        }
        return;
      }

      if (typeof val !== "object") return;
      if (val instanceof Node || val instanceof Window) return;

      if (typeof val.$$typeof === "symbol") {
        if (
          val.props &&
          typeof val.props === "object" &&
          !visited.has(val.props)
        ) {
          visited.add(val.props);
          walk(val.props, depth + 1, keyHint, null);
        }
        return;
      }

      if (visited.has(val)) return;
      visited.add(val);

      if (val instanceof Map) {
        let count = 0;
        for (const [mk, mv] of val.entries()) {
          if (count++ > 60) break;
          walk(mv, depth + 1, String(mk), null);
        }
        return;
      }

      if (val instanceof Set) {
        let count = 0;
        for (const sv of val.values()) {
          if (count++ > 60) break;
          walk(sv, depth + 1, keyHint, null);
        }
        return;
      }

      if (Array.isArray(val)) {
        for (let i = 0; i < Math.min(val.length, 80); i++) {
          walk(val[i], depth + 1, keyHint, null);
        }
        return;
      }

      const keys = Object.keys(val);
      for (let i = 0; i < Math.min(keys.length, 80); i++) {
        const k = keys[i];
        if (
          k === "_owner" ||
          k === "_store" ||
          k === "stateNode" ||
          k === "return" ||
          k === "alternate" ||
          k === "child" ||
          k === "sibling" ||
          k.startsWith("__react")
        ) {
          continue;
        }
        let childVal;
        try {
          childVal = val[k];
        } catch {
          continue;
        }
        walk(childVal, depth + 1, k, val);
      }
    }

    walk(rootVal, 0, "", null);
  }

  function inspectSingleFiberNode(fiber, foundMap, sharedVisited) {
    if (!fiber) return;
    if (fiber.memoizedProps) {
      collectAttachmentUrlsFromValue(
        fiber.memoizedProps,
        foundMap,
        12,
        sharedVisited
      );
    }
    let hook = fiber.memoizedState;
    let hookSteps = 0;
    while (hook && typeof hook === "object" && hookSteps < 30) {
      if ("memoizedState" in hook && hook.memoizedState != null) {
        collectAttachmentUrlsFromValue(
          hook.memoizedState,
          foundMap,
          12,
          sharedVisited
        );
      }
      if ("queue" in hook && hook.queue?.lastRenderedState != null) {
        collectAttachmentUrlsFromValue(
          hook.queue.lastRenderedState,
          foundMap,
          10,
          sharedVisited
        );
      }
      hook = hook.next;
      hookSteps++;
    }
  }

  /** Leo lên tối đa 42 bậc Fiber cha (vượt qua toàn bộ các lớp bọc MUI Box/Stack/Dialog). */
  function scanFiberAncestorsForAttachments(seedEl, foundMap, maxSteps = 42) {
    const sharedVisited = new WeakSet();
    let fiber = findReactFiber(seedEl);
    let step = 0;
    while (fiber && step < maxSteps) {
      inspectSingleFiberNode(fiber, foundMap, sharedVisited);
      if (foundMap.size > 0 && step >= 2) {
        break;
      }
      fiber = fiber.return;
      step++;
    }
  }

  /** Duyệt toàn bộ cây Fiber CON bên trong modal (bắt các component con giữ useState/useQuery bài nộp). */
  function scanModalFiberSubtreeForAttachments(modalEl, foundMap, maxNodes = 600) {
    const rootFiber = findReactFiber(modalEl);
    if (!rootFiber) return;
    const sharedVisited = new WeakSet();
    const stack = [rootFiber.child];
    let visitedNodes = 0;

    while (stack.length > 0 && visitedNodes < maxNodes) {
      const node = stack.pop();
      if (!node) continue;
      visitedNodes++;

      // Không đi lọt vào thanh công cụ của chính CodeLuma
      if (
        node.stateNode instanceof Element &&
        node.stateNode.hasAttribute?.("data-codeluma-hw-modal-bar")
      ) {
        if (node.sibling) stack.push(node.sibling);
        continue;
      }

      inspectSingleFiberNode(node, foundMap, sharedVisited);

      if (node.sibling) stack.push(node.sibling);
      if (node.child) stack.push(node.child);
    }
  }

  /**
   * Tìm tiêu đề popup Mark Submission (VD: "BH-CSI04-Lesson 1-Đinh Duy Khôi-Practice task 1")
   * dựa trên TEXT_NODE trực tiếp — miễn nhiễm 100% với cấu trúc thẻ h1..h6/div/p/span hay icon <svg> đi kèm.
   */
  function findSubmissionModalTitleText(modal) {
    const allEls = Array.from(modal.querySelectorAll("*")).filter(
      (el) =>
        !el.closest("[data-codeluma-hw-modal-bar]") &&
        !el.closest(".ql-container") &&
        !el.closest(".ql-toolbar") &&
        el.tagName !== "SCRIPT" &&
        el.tagName !== "STYLE"
    );

    // Ưu tiên 1: Phần tử sâu nhất khớp mẫu "<MãLớp> - Lesson/Homework <N> - ..."
    for (const el of allEls) {
      const txt = (el.textContent || "").trim().replace(/\s+/g, " ");
      if (txt.length < 6 || txt.length > 260) continue;
      if (!SUBMISSION_TITLE_PATTERN.test(txt)) continue;
      const hasMatchingChild = Array.from(el.children).some((c) =>
        SUBMISSION_TITLE_PATTERN.test((c.textContent || "").trim())
      );
      if (!hasMatchingChild) {
        return txt;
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
        return directText;
      }
    }
    return "";
  }

  /**
   * Tìm tất cả các phần tử thuộc vùng "Submission" (dòng tên file + nút tải [↓]).
   * Quét trực tiếp `Node.TEXT_NODE` nên bắt trúng 100% kể cả khi tên file nằm chung thẻ `<div>` với 2 icon `<svg>`.
   */
  function findSubmissionAttachmentElements(modal) {
    const firstRadio = modal.querySelector('input[type="radio"]');
    const isBeforeRadio = (el) =>
      !firstRadio ||
      !Boolean(
        firstRadio.compareDocumentPosition(el) &
          Node.DOCUMENT_POSITION_FOLLOWING
      );

    const FILE_NAME_TEXT_RE =
      /(?:\d{10,15}[-_]\S+|\S+\.(?:zip|rar|7z|py|ipynb|js|jsx|ts|tsx|mjs|cjs|html|htm|css|scss|json|csv|sql|xml|yml|yaml|java|c|h|cpp|hpp|cs|docx|doc|xls|xlsx|ppt|pptx|pdf|txt|md|png|jpe?g|gif|webp)\b)/i;

    const fileNameEls = [];
    const extractedNames = [];
    const anchorEls = [];
    const clickableDownloadEls = [];

    const allValidEls = Array.from(modal.querySelectorAll("*")).filter(
      (el) =>
        !el.closest("[data-codeluma-hw-modal-bar]") &&
        !el.closest(".ql-toolbar") &&
        !el.closest(".ql-container") &&
        el.tagName !== "SCRIPT" &&
        el.tagName !== "STYLE"
    );

    for (const el of allValidEls) {
      if (el.tagName === "A" && el.getAttribute("href") && isBeforeRadio(el)) {
        anchorEls.push(el);
      }

      // Kiểm tra trực tiếp TEXT_NODE con của phần tử (không bị ảnh hưởng bởi các thẻ <svg> anh em)
      for (const childNode of el.childNodes) {
        if (childNode.nodeType !== Node.TEXT_NODE) continue;
        const rawTxt = (childNode.nodeValue || "").trim();
        if (
          rawTxt.length >= 4 &&
          rawTxt.length <= 300 &&
          FILE_NAME_TEXT_RE.test(rawTxt)
        ) {
          if (!fileNameEls.includes(el)) {
            fileNameEls.push(el);
          }
          extractedNames.push(rawTxt);
        }
      }
    }

    // Từ mỗi phần tử chứa tên file, leo lên 1..5 cấp cha để tìm dòng đính kèm & các phần tử có __reactProps$.onClick
    const rowSet = new Set();
    for (const fnEl of fileNameEls) {
      let cur = fnEl;
      for (let d = 0; d < 5 && cur && cur !== modal; d++) {
        const rProps = findReactProps(cur);
        if (
          (rProps && typeof rProps.onClick === "function") ||
          cur.tagName === "A" ||
          cur.tagName === "BUTTON"
        ) {
          if (!clickableDownloadEls.includes(cur)) {
            clickableDownloadEls.push(cur);
          }
        }
        const rect = cur.getBoundingClientRect?.();
        if (!rect || (rect.height > 0 && rect.height <= 130)) {
          rowSet.add(cur);
        }
        cur = cur.parentElement;
      }
    }

    // Duyệt các phần tử trong dòng đính kèm từ phải sang trái (ưu tiên icon tải [↓] bên phải trước, rồi tới tên file)
    for (const row of rowSet) {
      const rowDescendants = Array.from(row.querySelectorAll("*")).reverse();
      for (const desc of rowDescendants) {
        const rProps = findReactProps(desc);
        const styleCursor = window.getComputedStyle?.(desc)?.cursor || "";
        if (
          (rProps && typeof rProps.onClick === "function") ||
          desc.tagName === "BUTTON" ||
          desc.tagName === "A" ||
          desc.getAttribute("role") === "button" ||
          (styleCursor === "pointer" &&
            (desc.tagName === "SVG" ||
              desc.tagName === "SPAN" ||
              desc.tagName === "DIV"))
        ) {
          if (!clickableDownloadEls.includes(desc)) {
            clickableDownloadEls.push(desc);
          }
        }
      }
    }

    // Fallback: mọi phần tử trước radio có React onClick (duyệt từ dưới lên để gần khối Submission nhất)
    if (clickableDownloadEls.length === 0) {
      const beforeRadio = allValidEls.filter(isBeforeRadio).reverse();
      for (const el of beforeRadio) {
        const txt = normalizeText(el.textContent || "");
        if (txt === "exit" || txt === "save" || txt === "close") continue;
        const rProps = findReactProps(el);
        if (
          (rProps && typeof rProps.onClick === "function") ||
          el.tagName === "BUTTON" ||
          el.tagName === "A"
        ) {
          clickableDownloadEls.push(el);
        }
      }
    }

    const visibleFileName = extractedNames[0] || "";

    return {
      fileNameEls,
      anchorEls,
      clickableDownloadEls,
      visibleFileName,
    };
  }

  /** Đọc toàn bộ metadata + danh sách file đính kèm từ popup Mark Submission đang mở. */
  function readOpenSubmissionModal() {
    const modal =
      document.querySelector('[data-codeluma-sub-modal-probe="1"]') ||
      document.querySelector('div.MuiDialog-paper[role="dialog"]') ||
      document.querySelector('[role="dialog"]');
    if (!modal) return null;

    const rawTitle = findSubmissionModalTitleText(modal);
    const {
      fileNameEls,
      anchorEls,
      clickableDownloadEls,
      visibleFileName,
    } = findSubmissionAttachmentElements(modal);

    const foundMap = new Map();

    // 1. Ưu tiên thẻ <a href="..."> trực tiếp trong vùng Submission
    for (const a of anchorEls) {
      const href = a.getAttribute("href") || "";
      if (isLikelyAttachmentUrl(href, "href")) {
        const full = href.startsWith("/")
          ? new URL(href, window.location.origin).href
          : href;
        foundMap.set(full, {
          url: full,
          name: guessFileNameFromUrl(
            full,
            a.getAttribute("download") || visibleFileName || a.textContent || ""
          ),
        });
      }
    }

    // 2. Leo lên 42 bậc Fiber từ dòng tên file & nút tải xuống
    if (foundMap.size === 0) {
      const fiberSeeds = [...fileNameEls, ...clickableDownloadEls];
      for (const seed of fiberSeeds) {
        scanFiberAncestorsForAttachments(seed, foundMap, 42);
        if (foundMap.size > 0) break;
      }
    }

    // 3. Quét toàn bộ cây Fiber CON bên trong modal + tổ tiên của modal
    if (foundMap.size === 0) {
      scanModalFiberSubtreeForAttachments(modal, foundMap, 600);
    }
    if (foundMap.size === 0) {
      scanFiberAncestorsForAttachments(modal, foundMap, 42);
    }

    // Nếu trong modal có nhiều URL đính kèm nhưng chỉ có 1 tên file hiển thị khớp timestamp, ưu tiên lọc đúng file của popup đang mở
    let rawList = Array.from(foundMap.values());
    const tsMatch = visibleFileName.match(/^(\d{10,15})[-_]/);
    if (tsMatch && rawList.length > 1) {
      const exactTs = rawList.filter(
        (item) =>
          item.url.includes(tsMatch[1]) || item.name.includes(tsMatch[1])
      );
      if (exactTs.length > 0) {
        rawList = exactTs;
      }
    }

    const attachments = rawList.map((att) => ({
      url: att.url,
      name: guessFileNameFromUrl(att.url, visibleFileName || att.name),
    }));

    const pageInfo = readActiveLmsPageInfo();

    return {
      rawTitle,
      visibleFileName,
      hasDownloadTrigger:
        clickableDownloadEls.length > 0 ||
        fileNameEls.length > 0 ||
        anchorEls.length > 0,
      attachments,
      pageClassCode: pageInfo?.classCode || "",
      courseName: pageInfo?.courseName || "",
      courseShortName: pageInfo?.courseShortName || "",
    };
  }

  function triggerElementClickInMainWorld(el) {
    if (!el) return;
    const rProps = findReactProps(el);
    const mouseInit = {
      bubbles: true,
      cancelable: true,
      view: window,
      button: 0,
    };
    if (typeof el.click === "function") {
      el.click();
      return;
    }
    el.dispatchEvent(new MouseEvent("mousedown", mouseInit));
    el.dispatchEvent(new MouseEvent("mouseup", mouseInit));
    el.dispatchEvent(new MouseEvent("click", mouseInit));
    if (rProps && typeof rProps.onClick === "function") {
      try {
        rProps.onClick({
          target: el,
          currentTarget: el,
          preventDefault() {},
          stopPropagation() {},
          nativeEvent: new MouseEvent("click", mouseInit),
        });
      } catch {
        // Bỏ qua
      }
    }
  }

  /**
   * Strategy C (Bắt 100% cơ chế tải file động trong RAM — 0 lưu xuống ổ cứng Windows):
   * Khi LMS chỉ xin signed URL hoặc tải Blob sau khi bấm vào tên file / icon [↓],
   * hàm này cài khiên chặn tải đĩa trong vài giây và bắt toàn bộ:
   * 1. `URL.createObjectURL(Blob/File)` (axios blob / fetch.blob() / FileSaver.js saveAs)
   * 2. `<a download>.click()` & `a.dispatchEvent(new MouseEvent('click'))` (kể cả thẻ <a> rời DOM)
   * 3. `window.open(signedUrl)`
   * 4. Phản hồi `window.fetch` / `XMLHttpRequest` trả về link S3/CDN hoặc nội dung file trực tiếp.
   */
  async function captureDynamicSubmissionDownload() {
    const modal =
      document.querySelector('[data-codeluma-sub-modal-probe="1"]') ||
      document.querySelector('div.MuiDialog-paper[role="dialog"]') ||
      document.querySelector('[role="dialog"]');
    if (!modal) {
      return { ok: false, error: "Không tìm thấy popup bài nộp đang mở." };
    }

    const {
      clickableDownloadEls,
      fileNameEls,
      visibleFileName,
    } = findSubmissionAttachmentElements(modal);

    const targets = [
      ...clickableDownloadEls,
      ...fileNameEls.filter((el) => !clickableDownloadEls.includes(el)),
    ];

    if (targets.length === 0) {
      return {
        ok: false,
        error: "Không tìm thấy nút tải file đính kèm trong khối Submission.",
      };
    }

    const origOpen = window.open;
    const origAnchorClick = HTMLAnchorElement.prototype.click;
    const origDispatchEvent = EventTarget.prototype.dispatchEvent;
    const origCreateObjectURL = URL.createObjectURL;
    const origFetch = window.fetch;
    const origXhrOpen = XMLHttpRequest.prototype.open;
    const origXhrSend = XMLHttpRequest.prototype.send;

    let settled = false;
    let resolveCapture;
    const capturePromise = new Promise((resolve) => {
      resolveCapture = (val) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };
    });

    const timer = setTimeout(() => {
      resolveCapture({
        ok: false,
        error: "Không bắt được phản hồi tải file từ LMS sau 4.5 giây.",
      });
    }, 4500);

    // 1. Bắt trực tiếp Blob/File ngay khi LMS gọi URL.createObjectURL(blob)
    URL.createObjectURL = function interceptedCreateObjectURL(obj) {
      if (obj instanceof Blob && obj.size > 0) {
        const nameHint =
          (typeof File !== "undefined" && obj instanceof File && obj.name) ||
          visibleFileName ||
          "submission-file";
        void obj
          .arrayBuffer()
          .then((buf) => {
            resolveCapture({
              ok: true,
              directFile: {
                name: nameHint,
                mimeType: obj.type || "",
                contentB64: arrayBufferToBase64(buf),
                size: buf.byteLength,
              },
            });
          })
          .catch(() => {});
        // Trả về chuỗi giả an toàn để thẻ <a> của LMS không lưu file rác xuống thư mục Downloads
        return "javascript:void(0)";
      }
      return origCreateObjectURL.apply(this, arguments);
    };

    // 2. Bắt window.open(signedUrl)
    window.open = function interceptedOpen(url) {
      const strUrl = String(url || "").trim();
      if (strUrl && strUrl !== "javascript:void(0)") {
        resolveCapture({
          ok: true,
          rawHref: strUrl,
          downloadName: visibleFileName,
        });
      }
      return null;
    };

    // 3. Bắt a.click()
    HTMLAnchorElement.prototype.click = function interceptedAnchorClick() {
      const href = this.getAttribute("href") || this.href || "";
      if (href === "javascript:void(0)") return;
      if (href && !href.startsWith("#") && !href.startsWith("javascript:")) {
        resolveCapture({
          ok: true,
          rawHref: href,
          downloadName:
            this.getAttribute("download") ||
            visibleFileName ||
            this.textContent ||
            "",
        });
        return;
      }
      return origAnchorClick.apply(this, arguments);
    };

    // 4. Bắt FileSaver.js saveAs: a.dispatchEvent(new MouseEvent('click')) trên thẻ <a> rời DOM
    EventTarget.prototype.dispatchEvent = function interceptedDispatch(ev) {
      if (
        this instanceof HTMLAnchorElement &&
        ev &&
        ev.type === "click"
      ) {
        const href = this.getAttribute("href") || this.href || "";
        if (href === "javascript:void(0)") return true;
        if (href && !href.startsWith("#") && !href.startsWith("javascript:")) {
          resolveCapture({
            ok: true,
            rawHref: href,
            downloadName:
              this.getAttribute("download") ||
              visibleFileName ||
              this.textContent ||
              "",
          });
          return true;
        }
      }
      return origDispatchEvent.apply(this, arguments);
    };

    // 5. Quan sát fetch() phát sinh ngay khi bấm tải (bắt JSON trả về signedUrl hoặc nội dung file tải thẳng)
    window.fetch = async function interceptedFetch(...args) {
      const reqInfo = args[0];
      const reqUrl =
        typeof reqInfo === "string"
          ? reqInfo
          : reqInfo && typeof reqInfo.url === "string"
            ? reqInfo.url
            : "";
      const resp = await origFetch.apply(this, args);
      if (!settled && resp && resp.ok) {
        try {
          const clone = resp.clone();
          const ct = (clone.headers.get("content-type") || "").toLowerCase();
          const disp = clone.headers.get("content-disposition") || "";
          if (
            disp.toLowerCase().includes("attachment") ||
            isLikelyAttachmentUrl(reqUrl, "fetch")
          ) {
            const buf = await clone.arrayBuffer();
            if (buf.byteLength > 0) {
              resolveCapture({
                ok: true,
                directFile: {
                  name: guessFileNameFromUrl(reqUrl, visibleFileName),
                  mimeType: ct.split(";")[0].trim(),
                  contentB64: arrayBufferToBase64(buf),
                  size: buf.byteLength,
                },
              });
            }
          } else if (ct.includes("application/json")) {
            const json = await clone.json();
            const urlMap = new Map();
            collectAttachmentUrlsFromValue(json, urlMap, 8);
            if (urlMap.size > 0) {
              const first = Array.from(urlMap.values())[0];
              resolveCapture({
                ok: true,
                rawHref: first.url,
                downloadName: visibleFileName || first.name,
              });
            }
          }
        } catch {
          // Bỏ qua nếu stream không đọc lại được
        }
      }
      return resp;
    };

    // 6. Quan sát XMLHttpRequest (axios) phát sinh ngay khi bấm tải
    XMLHttpRequest.prototype.open = function interceptedXhrOpen(method, url) {
      this.__codelumaReqUrl = String(url || "");
      return origXhrOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function interceptedXhrSend() {
      this.addEventListener("load", function onXhrLoad() {
        if (settled) return;
        try {
          const reqUrl = this.__codelumaReqUrl || this.responseURL || "";
          const ct = (
            this.getResponseHeader("content-type") || ""
          ).toLowerCase();
          const disp = this.getResponseHeader("content-disposition") || "";

          if (this.response instanceof Blob && this.response.size > 0) {
            void this.response.arrayBuffer().then((buf) => {
              resolveCapture({
                ok: true,
                directFile: {
                  name: guessFileNameFromUrl(reqUrl, visibleFileName),
                  mimeType: this.response.type || ct.split(";")[0].trim(),
                  contentB64: arrayBufferToBase64(buf),
                  size: buf.byteLength,
                },
              });
            });
            return;
          }

          if (
            this.response instanceof ArrayBuffer &&
            this.response.byteLength > 0
          ) {
            resolveCapture({
              ok: true,
              directFile: {
                name: guessFileNameFromUrl(reqUrl, visibleFileName),
                mimeType: ct.split(";")[0].trim(),
                contentB64: arrayBufferToBase64(this.response),
                size: this.response.byteLength,
              },
            });
            return;
          }

          if (typeof this.responseText === "string" && this.responseText) {
            if (ct.includes("application/json")) {
              const parsed = JSON.parse(this.responseText);
              const urlMap = new Map();
              collectAttachmentUrlsFromValue(parsed, urlMap, 8);
              if (urlMap.size > 0) {
                const first = Array.from(urlMap.values())[0];
                resolveCapture({
                  ok: true,
                  rawHref: first.url,
                  downloadName: visibleFileName || first.name,
                });
              }
            } else if (
              disp.toLowerCase().includes("attachment") ||
              isLikelyAttachmentUrl(reqUrl, "xhr")
            ) {
              const enc = new TextEncoder().encode(this.responseText);
              resolveCapture({
                ok: true,
                directFile: {
                  name: guessFileNameFromUrl(reqUrl, visibleFileName),
                  mimeType: ct.split(";")[0].trim() || "text/plain",
                  contentB64: arrayBufferToBase64(enc.buffer),
                  size: enc.byteLength,
                },
              });
            }
          }
        } catch {
          // Bỏ qua
        }
      });
      return origXhrSend.apply(this, arguments);
    };

    const onDocClickCapture = (ev) => {
      const anchor =
        ev.target instanceof Element ? ev.target.closest("a") : null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") || anchor.href || "";
      if (!href || href.startsWith("#") || href.startsWith("javascript:")) {
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      resolveCapture({
        ok: true,
        rawHref: href,
        downloadName:
          anchor.getAttribute("download") ||
          visibleFileName ||
          anchor.textContent ||
          "",
      });
    };

    document.addEventListener("click", onDocClickCapture, true);

    let captured;
    try {
      // Bấm phần tử tải xuống chính xác nhất; nếu sau 900ms chưa có phản hồi và còn nút dự phòng (VD tên file vs icon [↓]) thì thử nút kế
      triggerElementClickInMainWorld(targets[0]);
      if (targets.length > 1) {
        setTimeout(() => {
          if (!settled) {
            triggerElementClickInMainWorld(targets[1]);
          }
        }, 900);
      }
      captured = await capturePromise;
    } finally {
      clearTimeout(timer);
      URL.createObjectURL = origCreateObjectURL;
      window.open = origOpen;
      HTMLAnchorElement.prototype.click = origAnchorClick;
      EventTarget.prototype.dispatchEvent = origDispatchEvent;
      window.fetch = origFetch;
      XMLHttpRequest.prototype.open = origXhrOpen;
      XMLHttpRequest.prototype.send = origXhrSend;
      document.removeEventListener("click", onDocClickCapture, true);
    }

    if (!captured || !captured.ok) {
      return (
        captured || {
          ok: false,
          error: "Không lấy được link tải bài nộp.",
        }
      );
    }

    if (captured.directFile) {
      return {
        ok: true,
        directFile: {
          ...captured.directFile,
          name: guessFileNameFromUrl(
            "",
            visibleFileName || captured.directFile.name
          ),
        },
      };
    }

    const rawHref = String(captured.rawHref || "").trim();
    if (!rawHref) {
      return { ok: false, error: "Đường dẫn tải bài nộp trống." };
    }

    if (rawHref.startsWith("blob:")) {
      try {
        const resp = await origFetch(rawHref);
        const buf = await resp.arrayBuffer();
        return {
          ok: true,
          directFile: {
            name: guessFileNameFromUrl(
              rawHref,
              visibleFileName || captured.downloadName
            ),
            mimeType: resp.headers.get("content-type") || "",
            contentB64: arrayBufferToBase64(buf),
            size: buf.byteLength,
          },
        };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Không đọc được dữ liệu blob bài nộp.",
        };
      }
    }

    const fullUrl = rawHref.startsWith("/")
      ? new URL(rawHref, window.location.origin).href
      : rawHref;

    return {
      ok: true,
      attachment: {
        url: fullUrl,
        name: guessFileNameFromUrl(
          fullUrl,
          visibleFileName || captured.downloadName
        ),
      },
    };
  }

  /** Tải dự phòng ngay trong MAIN world nếu link cần phiên xác thực nội bộ của trang LMS. */
  async function fetchFileInMainWorld(url) {
    const resp = await fetch(url, { credentials: "include", cache: "no-store" });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const buf = await resp.arrayBuffer();
    if (buf.byteLength === 0) {
      throw new Error("File rỗng (0 byte).");
    }
    return {
      contentB64: arrayBufferToBase64(buf),
      mimeType: (resp.headers.get("content-type") || "").split(";")[0].trim(),
      size: buf.byteLength,
    };
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.source !== "codeluma-lms-content") return;

    if (data.type === "READ_STUDENT_PRODUCTS") {
      try {
        const items = readAllStudentProductComments();
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "STUDENT_PRODUCTS_RESULT",
            requestId: data.requestId,
            ok: true,
            items,
          },
          "*"
        );
      } catch (err) {
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "STUDENT_PRODUCTS_RESULT",
            requestId: data.requestId,
            ok: false,
            items: [],
            error: err instanceof Error ? err.message : String(err),
          },
          "*"
        );
      }
    } else if (data.type === "READ_LMS_PAGE_INFO") {
      try {
        const info = readActiveLmsPageInfo();
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "LMS_PAGE_INFO_RESULT",
            requestId: data.requestId,
            ok: Boolean(info),
            info,
          },
          "*"
        );
      } catch {
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "LMS_PAGE_INFO_RESULT",
            requestId: data.requestId,
            ok: false,
            info: null,
          },
          "*"
        );
      }
    } else if (data.type === "READ_FULL_LMS_ROSTER") {
      try {
        const roster = readFullLmsClassExport({
          includeAllSlots: Boolean(data.includeAllSlots),
        });
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "FULL_LMS_ROSTER_RESULT",
            requestId: data.requestId,
            ok: Boolean(roster),
            roster,
          },
          "*"
        );
      } catch (err) {
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "FULL_LMS_ROSTER_RESULT",
            requestId: data.requestId,
            ok: false,
            roster: null,
            error: err instanceof Error ? err.message : String(err),
          },
          "*"
        );
      }
    } else if (data.type === "COMMIT_INPUT_BLUR") {
      let ok = false;
      try {
        ok = commitMarkedNumericInput(data.value);
      } catch {
        ok = false;
      }
      window.postMessage(
        {
          source: "codeluma-lms-page-reader",
          type: "COMMIT_INPUT_BLUR_RESULT",
          requestId: data.requestId,
          ok,
        },
        "*"
      );
    } else if (data.type === "READ_OPEN_SUBMISSION_MODAL") {
      try {
        const modalInfo = readOpenSubmissionModal();
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "OPEN_SUBMISSION_MODAL_RESULT",
            requestId: data.requestId,
            ok: Boolean(modalInfo),
            modalInfo,
          },
          "*"
        );
      } catch (err) {
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "OPEN_SUBMISSION_MODAL_RESULT",
            requestId: data.requestId,
            ok: false,
            modalInfo: null,
            error: err instanceof Error ? err.message : String(err),
          },
          "*"
        );
      }
    } else if (data.type === "CAPTURE_SUBMISSION_DOWNLOAD") {
      (async () => {
        try {
          const captured = await captureDynamicSubmissionDownload();
          window.postMessage(
            {
              source: "codeluma-lms-page-reader",
              type: "CAPTURE_SUBMISSION_DOWNLOAD_RESULT",
              requestId: data.requestId,
              ...captured,
            },
            "*"
          );
        } catch (err) {
          window.postMessage(
            {
              source: "codeluma-lms-page-reader",
              type: "CAPTURE_SUBMISSION_DOWNLOAD_RESULT",
              requestId: data.requestId,
              ok: false,
              error: err instanceof Error ? err.message : String(err),
            },
            "*"
          );
        }
      })();
    } else if (data.type === "FETCH_URL_IN_MAIN_WORLD") {
      (async () => {
        try {
          const fetched = await fetchFileInMainWorld(data.url);
          window.postMessage(
            {
              source: "codeluma-lms-page-reader",
              type: "FETCH_URL_IN_MAIN_WORLD_RESULT",
              requestId: data.requestId,
              ok: true,
              ...fetched,
            },
            "*"
          );
        } catch (err) {
          window.postMessage(
            {
              source: "codeluma-lms-page-reader",
              type: "FETCH_URL_IN_MAIN_WORLD_RESULT",
              requestId: data.requestId,
              ok: false,
              error: err instanceof Error ? err.message : String(err),
            },
            "*"
          );
        }
      })();
    }
  });
})();
