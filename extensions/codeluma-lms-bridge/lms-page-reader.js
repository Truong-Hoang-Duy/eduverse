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

  // ---------- Bài kiểm tra định kỳ (CP1/CP2) trong tab Submission ----------

  /** Apollo Client của LMS — dùng lại để truy vấn CHỈ ĐỌC bằng phiên đang đăng nhập. */
  function findApolloClient() {
    const seeds = document.querySelectorAll("table.MuiTable-root, [role=tab]");
    for (const seed of seeds) {
      let fiber = findReactFiber(seed);
      while (fiber) {
        const props = fiber.memoizedProps;
        const client = props?.client || props?.value?.client;
        if (typeof client?.query === "function") return client;
        fiber = fiber.return;
      }
    }
    return null;
  }

  /** Bản rút gọn của truy vấn mà chính tab Submission dùng (trang không có `gql`). */
  function buildSubmissionsQuery() {
    const name = (value) => ({ kind: "Name", value });
    const payloadVar = { kind: "Variable", name: name("payload") };
    const field = (value, children, args = []) => ({
      kind: "Field",
      name: name(value),
      arguments: args,
      directives: [],
      ...(children
        ? { selectionSet: { kind: "SelectionSet", selections: children } }
        : {}),
    });
    const fields = (...names) => names.map((n) => field(n));
    return {
      kind: "Document",
      definitions: [
        {
          kind: "OperationDefinition",
          operation: "query",
          name: name("FindStudentSubmissionByClass"),
          directives: [],
          variableDefinitions: [
            {
              kind: "VariableDefinition",
              directives: [],
              variable: payloadVar,
              type: {
                kind: "NamedType",
                name: name("FindStudentSubmissionByClassQuery"),
              },
            },
          ],
          selectionSet: {
            kind: "SelectionSet",
            selections: [
              field(
                "findStudentSubmissionByClass",
                [
                  field("students", fields("displayName", "studentUid")),
                  field("lessons", fields("id", "name", "type")),
                  field("submissions", [
                    ...fields(
                      "type",
                      "status",
                      "note",
                      "score",
                      "lessonId",
                      "studentUid"
                    ),
                    field(
                      "content",
                      fields("attachments", "totalQuiz", "correctAnswer")
                    ),
                  ]),
                ],
                [{ kind: "Argument", name: name("payload"), value: payloadVar }]
              ),
            ],
          },
        },
      ],
    };
  }

  /** Bài kiểm tra lần `checkpointIndex` (1 hoặc 2) của đúng 1 học viên trong lớp đang mở. */
  async function readCheckpointSubmission(studentName, checkpointIndex) {
    const client = findApolloClient();
    const classId = findAnyClassDetailObject()?.id;
    if (!client || !classId) {
      throw new Error("Không đọc được lớp trên LMS — hãy F5 trang rồi thử lại.");
    }
    const res = await client.query({
      query: buildSubmissionsQuery(),
      variables: { payload: { classId } },
      fetchPolicy: "no-cache",
    });
    const data = res?.data?.findStudentSubmissionByClass;
    if (!data) throw new Error("LMS không trả dữ liệu tab Submission.");

    const lessons = data.lessons.filter(
      (l) =>
        l.type === "CHECKPOINT" &&
        Number(
          (/\bCP\s*(\d)\b/i.exec(l.name) ||
            /lần\s*(\d)/i.exec(String(l.name).normalize("NFC")) ||
            [])[1]
        ) === checkpointIndex
    );
    if (lessons.length !== 1) {
      throw new Error(
        `Không xác định được bài kiểm tra lần ${checkpointIndex} trong tab Submission.`
      );
    }
    const target = normalizeText(studentName);
    const students = data.students.filter(
      (s) => normalizeText(s.displayName) === target
    );
    if (students.length !== 1) {
      throw new Error(
        students.length === 0
          ? `Không thấy ${studentName} trong tab Submission.`
          : `Lớp có ${students.length} học viên trùng tên ${studentName} — hãy điền tay để tránh nhầm em.`
      );
    }

    const own = data.submissions.filter(
      (s) =>
        s.lessonId === lessons[0].id && s.studentUid === students[0].studentUid
    );
    const practices = own.filter((s) => s.type === "UPLOAD_FILE");
    const practice = practices.find((s) => s.status === "MARKED");
    const quiz = own.find((s) => s.type === "QUIZ" && s.status === "MARKED");
    return {
      title: lessons[0].name,
      attachments: practices.flatMap((s) => s.content?.attachments || []),
      practice: practice
        ? { score: practice.score, note: toPlainText(practice.note) }
        : null,
      quiz:
        quiz?.content?.totalQuiz > 0
          ? {
              correct: quiz.content.correctAnswer || 0,
              total: quiz.content.totalQuiz,
            }
          : null,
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
    /\.(?:zip|rar|7z|tar|gz|py|ipynb|js|jsx|ts|tsx|mjs|cjs|html|htm|css|scss|json|jsonl|csv|tsv|sql|xml|yml|yaml|toml|ini|cfg|java|c|h|cpp|hpp|cs|php|rb|go|rs|kt|swift|dart|lua|r|sh|bat|vue|svelte|sb3|sprite3|yyz|gmx|gmk|aia|apk|docx|doc|xls|xlsx|ppt|pptx|pdf|txt|md|png|jpe?g|gif|webp|svg|bmp)(?:[?#]|$)/i;

  const FILE_NAME_TEXT_RE =
    /(?:\d{10,15}[-_]\S+|\S+\.(?:zip|rar|7z|tar|gz|py|ipynb|js|jsx|ts|tsx|mjs|cjs|html|htm|css|scss|json|jsonl|csv|tsv|sql|xml|yml|yaml|toml|ini|cfg|java|c|h|cpp|hpp|cs|php|rb|go|rs|kt|swift|dart|lua|r|sh|bat|vue|svelte|sb3|sprite3|yyz|gmx|gmk|aia|apk|docx|doc|xls|xlsx|ppt|pptx|pdf|txt|md|png|jpe?g|gif|webp|svg|bmp)(?:\.{3}|…)?(?:\b|$))/i;

  const SUBMISSION_TITLE_PATTERN =
    /.+\s*-\s*(?:lesson|homework|slot|session|buổi|buoi)\s*#?\s*\d{1,2}\b/i;

  const SUBMISSION_SECTION_HEADING_RE =
    /^(?:submissions?|bài\s*nộp|file\s*bài\s*nộp|file\s*đính\s*kèm|attachments?)$/i;

  // Web-app document links (task templates, shared sheets, design boards...) never serve the
  // submitted file's raw bytes — downloading them yields an HTML shell instead of student code.
  const NON_FILE_DOC_HOST_RE =
    /^https?:\/\/(?:[a-z0-9-]+\.)*(?:docs\.google\.com|drive\.google\.com|sheets\.google\.com|forms\.google\.com|sites\.google\.com|colab\.research\.google\.com|youtube\.com|youtu\.be|canva\.com|figma\.com|notion\.so|notion\.site)(?:[/:?#]|$)/i;

  function extractFileNameFromUrlOnly(url) {
    try {
      const raw = String(url || "").trim();
      if (!raw || raw.startsWith("blob:") || raw.startsWith("javascript:")) {
        return "";
      }
      const parsedUrl = new URL(raw, window.location.origin);
      const disp =
        parsedUrl.searchParams.get("response-content-disposition") ||
        parsedUrl.searchParams.get("content-disposition") ||
        parsedUrl.searchParams.get("filename") ||
        parsedUrl.searchParams.get("fileName") ||
        parsedUrl.searchParams.get("name") ||
        "";
      if (disp) {
        const fnMatch = disp.match(
          /filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i
        );
        const rawFn = fnMatch ? fnMatch[1] : disp;
        const decodedDisp = decodeURIComponent(rawFn).trim();
        if (decodedDisp && /\.[a-z0-9]{1,8}$/i.test(decodedDisp)) {
          return decodedDisp;
        }
      }
      const last =
        (parsedUrl.pathname || "").split("/").filter(Boolean).pop() || "";
      const decoded = decodeURIComponent(last).trim();
      if (
        decoded &&
        decoded.length <= 220 &&
        /\.[a-z0-9]{1,8}$/i.test(decoded)
      ) {
        return decoded;
      }
    } catch {
      // Bỏ qua nếu URL không parse được
    }
    return "";
  }

  function fileExtOf(name) {
    const clean = String(name || "")
      .trim()
      .split(/[?#]/)[0];
    const dot = clean.lastIndexOf(".");
    return dot > 0 ? clean.slice(dot + 1).toLowerCase() : "";
  }

  /**
   * Đặt tên file chuẩn cho 1 URL đã khớp với slot cụ thể:
   * - Nếu URL tự chứa tên file thật có đuôi hợp lệ (`ATTACHMENT_EXT_RE`) mà đuôi KHÁC với
   *   `fallbackName`, luôn tin đuôi thật của URL (tránh tuyệt đối lỗi gán nhầm tên `.ipynb` cho file `.txt`).
   * - Nếu `fallbackName` bị LMS cắt ngắn bằng `...`, khôi phục tên đầy đủ từ URL.
   */
  function guessFileNameFromUrl(url, fallbackName = "") {
    const fromUrl = extractFileNameFromUrlOnly(url);
    const cleanFallback = String(fallbackName || "").trim();
    const fallbackTruncated = /(?:\.{3}|…)$/.test(cleanFallback);

    if (
      cleanFallback &&
      !fallbackTruncated &&
      /\.[a-z0-9]{1,8}$/i.test(cleanFallback)
    ) {
      if (fromUrl && ATTACHMENT_EXT_RE.test(fromUrl)) {
        const urlExt = fileExtOf(fromUrl);
        const fbExt = fileExtOf(cleanFallback);
        if (urlExt && fbExt && urlExt !== fbExt) {
          return fromUrl;
        }
      }
      return cleanFallback;
    }

    if (fromUrl) {
      return fromUrl;
    }

    return (
      cleanFallback.replace(/(?:\.{3}|…)+$/, "").trim() || "submission-file.txt"
    );
  }

  /**
   * Build a predicate telling whether a candidate URL belongs to ONE specific file row
   * shown in the Submission block (by LMS upload timestamp, URL filename, or Fiber sibling name).
   */
  function buildVisibleFileMatcher(visibleFileName) {
    const raw = String(visibleFileName || "").trim();
    const isTruncated = /(?:\.{3}|…)$/.test(raw);
    const name = raw.replace(/(?:\.{3}|…)+$/, "").trim().toLowerCase();
    if (!name) return null;

    const ts = (name.match(/^(\d{10,15})[-_]/) || [])[1] || "";
    const base = name.replace(/^\d{10,15}[-_]+/, "");

    return (item) => {
      const rawUrl = String(item?.url || "");
      let decoded = rawUrl;
      try {
        decoded = decodeURIComponent(rawUrl);
      } catch {
        decoded = rawUrl;
      }
      const uName = String(
        item?.urlFileName || extractFileNameFromUrlOnly(rawUrl) || ""
      )
        .trim()
        .toLowerCase();
      const sName = String(item?.siblingName || "").trim().toLowerCase();

      // Nếu URL / sibling mang timestamp LMS của một file KHÁC thì loại ngay
      if (ts) {
        const uTs = (uName.match(/^(\d{10,15})[-_]/) || [])[1] || "";
        const sTs = (sName.match(/^(\d{10,15})[-_]/) || [])[1] || "";
        if ((uTs && uTs !== ts) || (sTs && sTs !== ts)) {
          return false;
        }
      }

      const hay = `${rawUrl}\n${decoded}\n${decoded.replace(/\+/g, " ")}`.toLowerCase();
      if (ts && (hay.includes(ts) || sName.includes(ts))) {
        return true;
      }

      const uBase = uName.replace(/^\d{10,15}[-_]+/, "");
      const sBase = sName.replace(/^\d{10,15}[-_]+/, "");

      if (isTruncated && base.length >= 4) {
        if ((uBase && uBase.startsWith(base)) || (sBase && sBase.startsWith(base))) {
          return true;
        }
      }

      if (uName && (uName === name || (base && uBase === base))) {
        return true;
      }
      if (sName && (sName === name || (base && sBase === base))) {
        return true;
      }

      if (base.length >= 3 && /\.[a-z0-9]{1,8}$/i.test(base)) {
        const escapedBase = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const boundaryRe = new RegExp(
          `(?:^|[/_=\\-"'\\s])${escapedBase}(?:[?#&"';\\s]|$)`,
          "i"
        );
        if (boundaryRe.test(decoded) || boundaryRe.test(rawUrl)) {
          return true;
        }
      }

      return false;
    };
  }

  function isLikelyAttachmentUrl(rawUrl, propKeyHint = "", fromDomHref = false) {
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
        // Trong React Fiber, chuỗi "/..." thường là S3 key nội bộ chứ không phải route tải file trên SPA lms.mindx.edu.vn
        if (
          !fromDomHref &&
          !/^\/(?:api|files?|uploads?|attachments?|submissions?|downloads?|storage)\//i.test(
            str
          )
        ) {
          return false;
        }
        resolved = new URL(str, window.location.origin).href;
      } else {
        return false;
      }
    } catch {
      return false;
    }

    if (NON_FILE_DOC_HOST_RE.test(resolved)) return false;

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

  /**
   * Quét đệ quy sâu (mặc định 12 tầng) một object trong React props / hooks state
   * để tìm tất cả đường dẫn file đính kèm bài nộp (giữ nguyên tên gốc từng file, không ghi đè).
   */
  function collectAttachmentUrlsFromValue(
    rootVal,
    foundMap,
    maxDepth = 12,
    sharedVisited = null
  ) {
    const visited = sharedVisited || new WeakSet();

    function pickSiblingFileName(siblingObj) {
      if (!siblingObj || typeof siblingObj !== "object") return "";
      const explicit =
        siblingObj.originalName ||
        siblingObj.originalname ||
        siblingObj.fileName ||
        siblingObj.filename ||
        siblingObj.file_name ||
        "";
      if (typeof explicit === "string" && explicit.trim()) {
        return explicit.trim();
      }
      if (
        typeof siblingObj.name === "string" &&
        FILE_NAME_TEXT_RE.test(siblingObj.name.trim())
      ) {
        return siblingObj.name.trim();
      }
      return "";
    }

    function walk(val, depth, keyHint, siblingObj) {
      if (val == null || depth > maxDepth) return;

      if (typeof val === "string") {
        if (isLikelyAttachmentUrl(val, keyHint, false)) {
          let resolved = val.trim();
          if (resolved.startsWith("//")) {
            resolved = `${window.location.protocol}${resolved}`;
          } else if (resolved.startsWith("/")) {
            resolved = new URL(resolved, window.location.origin).href;
          }
          const siblingName = pickSiblingFileName(siblingObj);
          const urlFileName = extractFileNameFromUrlOnly(resolved);
          const existing = foundMap.get(resolved);
          if (!existing) {
            foundMap.set(resolved, {
              url: resolved,
              urlFileName,
              siblingName,
              name: siblingName || urlFileName || "",
            });
          } else if (!existing.siblingName && siblingName) {
            existing.siblingName = siblingName;
            existing.name = siblingName || existing.urlFileName || "";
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

  /** Leo lên tối đa `maxSteps` bậc Fiber cha (vượt qua toàn bộ các lớp bọc MUI Box/Stack/Dialog). */
  function scanFiberAncestorsForAttachments(
    seedEl,
    foundMap,
    maxSteps = 42,
    isSatisfied = () => foundMap.size > 0
  ) {
    const sharedVisited = new WeakSet();
    let fiber = findReactFiber(seedEl);
    let step = 0;
    while (fiber && step < maxSteps) {
      inspectSingleFiberNode(fiber, foundMap, sharedVisited);
      if (isSatisfied() && step >= 1) {
        break;
      }
      fiber = fiber.return;
      step++;
    }
  }

  /** Duyệt toàn bộ cây Fiber CON bên trong một phần tử gốc (dòng file lẻ hoặc cả modal). */
  function scanModalFiberSubtreeForAttachments(rootEl, foundMap, maxNodes = 600) {
    const rootFiber = findReactFiber(rootEl);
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
   * Tìm phần tử tiêu đề popup Mark Submission (VD: "BH-CSI04-Lesson 1-Đinh Duy Khôi-Practice task 1")
   * dựa trên TEXT_NODE trực tiếp — miễn nhiễm 100% với cấu trúc thẻ h1..h6/div/p/span hay icon <svg> đi kèm.
   */
  function findSubmissionModalTitleElement(modal) {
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
        !/^(?:submission|submissions|submitted|submitted late|submitted on time|mark submission|request redo submission|score|note|exit|save)$/i.test(
          directText
        ) &&
        !/\d{10,15}[-_]/.test(directText)
      ) {
        return el;
      }
    }
    return null;
  }

  function findSubmissionModalTitleText(modal) {
    const el = findSubmissionModalTitleElement(modal);
    return el ? (el.textContent || "").trim().replace(/\s+/g, " ") : "";
  }

  function hasExplicitClickAction(el) {
    if (!el) return false;
    const tag = (el.tagName || "").toUpperCase();
    const rProps = findReactProps(el);
    return (
      (rProps && typeof rProps.onClick === "function") ||
      tag === "BUTTON" ||
      tag === "A" ||
      el.getAttribute?.("role") === "button"
    );
  }

  /**
   * Tách RIÊNG từng dòng file đính kèm trong khối "Submission" thành danh sách `slots`:
   * - Khóa phạm vi sau tiêu đề "Submission" (nếu có) và trước radio "Mark Submission"
   *   -> loại bỏ 100% link đề bài / Google Sheets nằm phía trên khối Submission.
   * - Mỗi dòng file (`slot`) có `rowEl`, `visibleName`, `rowAnchors` và `downloadTriggers`
   *   độc lập hoàn toàn, không bao giờ trộn hay ghi đè tên file giữa bài có 2–5 tệp đính kèm.
   */
  function findSubmissionAttachmentSlots(modal) {
    const allValidEls = Array.from(modal.querySelectorAll("*")).filter(
      (el) =>
        !el.closest("[data-codeluma-hw-modal-bar]") &&
        !el.closest(".ql-toolbar") &&
        !el.closest(".ql-container") &&
        (el.tagName || "").toUpperCase() !== "SCRIPT" &&
        (el.tagName || "").toUpperCase() !== "STYLE"
    );

    const firstRadio =
      allValidEls.find(
        (el) =>
          (el.tagName || "").toUpperCase() === "INPUT" &&
          el.getAttribute("type") === "radio"
      ) || null;

    const isBeforeRadio = (el) =>
      !firstRadio ||
      (!el.contains(firstRadio) &&
        !Boolean(
          firstRadio.compareDocumentPosition(el) &
            Node.DOCUMENT_POSITION_FOLLOWING
        ));

    const titleEl = findSubmissionModalTitleElement(modal);

    // Tìm nhãn phân mục "Submission" để khóa chặt vùng quét bên dưới nó
    let submissionHeadingEl = null;
    for (const el of allValidEls) {
      if (!isBeforeRadio(el)) continue;
      if (titleEl && (el === titleEl || titleEl.contains(el))) continue;
      const txt = (el.textContent || "").trim().replace(/\s+/g, " ");
      if (!SUBMISSION_SECTION_HEADING_RE.test(txt)) continue;
      const childMatches = Array.from(el.children).some((c) =>
        SUBMISSION_SECTION_HEADING_RE.test(
          (c.textContent || "").trim().replace(/\s+/g, " ")
        )
      );
      if (!childMatches) {
        submissionHeadingEl = el;
      }
    }

    const isInSubmissionZone = (el) => {
      if (!isBeforeRadio(el)) return false;
      if (titleEl && (el === titleEl || titleEl.contains(el))) return false;
      if (submissionHeadingEl) {
        if (el === submissionHeadingEl || el.contains(submissionHeadingEl)) {
          return false;
        }
        return Boolean(
          submissionHeadingEl.compareDocumentPosition(el) &
            Node.DOCUMENT_POSITION_FOLLOWING
        );
      }
      return true;
    };

    const fileNameEntries = [];
    const zoneAnchors = [];

    for (const el of allValidEls) {
      if (!isInSubmissionZone(el)) continue;

      if ((el.tagName || "").toUpperCase() === "A" && el.getAttribute("href")) {
        zoneAnchors.push(el);
      }

      for (const childNode of el.childNodes) {
        if (childNode.nodeType !== Node.TEXT_NODE) continue;
        const rawTxt = (childNode.nodeValue || "").trim().replace(/\s+/g, " ");
        if (
          rawTxt.length < 3 ||
          rawTxt.length > 300 ||
          /^(?:submitted|submitted late|submitted on time|not submitted)$/i.test(
            rawTxt
          )
        ) {
          continue;
        }
        if (FILE_NAME_TEXT_RE.test(rawTxt)) {
          if (!fileNameEntries.some((e) => e.el === el)) {
            fileNameEntries.push({ el, visibleName: rawTxt });
          }
          break;
        }
      }
    }

    // Fallback nếu dòng đính kèm chỉ là thẻ <a href> mà text không chứa đuôi file chuẩn
    if (fileNameEntries.length === 0 && zoneAnchors.length > 0) {
      for (const a of zoneAnchors) {
        const href = a.getAttribute("href") || "";
        if (!isLikelyAttachmentUrl(href, "href", true)) continue;
        const full = href.startsWith("/")
          ? new URL(href, window.location.origin).href
          : href;
        const label =
          (a.getAttribute("download") || "").trim() ||
          extractFileNameFromUrlOnly(full) ||
          (a.textContent || "").trim().replace(/\s+/g, " ") ||
          "submission-file";
        fileNameEntries.push({ el: a, visibleName: label });
      }
    }

    const slots = fileNameEntries.map((entry, idx) => {
      // Leo lên thẻ bao của RIÊNG dòng file này (dừng ngay trước thẻ cha chung chứa dòng file khác)
      let rowEl = entry.el;
      let cur = entry.el.parentElement;
      for (let d = 0; d < 6 && cur && cur !== modal; d++) {
        if (!isBeforeRadio(cur)) break;
        if (submissionHeadingEl && cur.contains(submissionHeadingEl)) break;
        if (titleEl && cur.contains(titleEl)) break;
        const containsOtherEntry = fileNameEntries.some(
          (other, j) => j !== idx && cur.contains(other.el)
        );
        if (containsOtherEntry) break;
        const rect = cur.getBoundingClientRect?.();
        if (rect && rect.height > 110) break;
        rowEl = cur;
        cur = cur.parentElement;
      }

      const rowAnchors = [];
      const selfClosestAnchor = entry.el.closest("a");
      if (
        selfClosestAnchor &&
        modal.contains(selfClosestAnchor) &&
        selfClosestAnchor.getAttribute("href") &&
        !fileNameEntries.some(
          (other, j) => j !== idx && selfClosestAnchor.contains(other.el)
        )
      ) {
        rowAnchors.push(selfClosestAnchor);
      }
      for (const a of rowEl.querySelectorAll("a[href]")) {
        if (!rowAnchors.includes(a)) {
          rowAnchors.push(a);
        }
      }

      const downloadTriggers = [];
      const pushTrigger = (cand) => {
        if (cand && !downloadTriggers.includes(cand)) {
          downloadTriggers.push(cand);
        }
      };

      const rowDescendants = Array.from(rowEl.querySelectorAll("*"));

      // Ưu tiên 1: Nút/icon tải [↓] bên phải có onClick / BUTTON / A / role=button (tách biệt với chữ tên file)
      const rightControls = rowDescendants
        .filter(
          (d) =>
            d !== entry.el &&
            !d.contains(entry.el) &&
            !entry.el.contains(d) &&
            hasExplicitClickAction(d)
        )
        .reverse();
      // Bỏ phần tử con nếu thẻ cha trực tiếp của nó cũng nằm trong rightControls (VD tránh bấm cả <svg> lẫn <button>)
      for (const ctrl of rightControls) {
        const hasAncestorCtrl = rightControls.some(
          (other) => other !== ctrl && other.contains(ctrl)
        );
        if (!hasAncestorCtrl) {
          pushTrigger(ctrl);
        }
      }

      // Ưu tiên 2: Chính phần tử tên file (hoặc thẻ bọc sát nó trong rowEl) có onClick / A / BUTTON
      let fnCur = entry.el;
      while (fnCur && rowEl.contains(fnCur)) {
        if (hasExplicitClickAction(fnCur)) {
          pushTrigger(fnCur);
          break;
        }
        if (fnCur === rowEl) break;
        fnCur = fnCur.parentElement;
      }

      // Ưu tiên 3: Phần tử SVG / DIV / SPAN bên phải có cursor: pointer (kể cả thẻ <svg> namespace viết thường)
      const pointerControls = rowDescendants
        .filter((d) => {
          if (d === entry.el || d.contains(entry.el) || entry.el.contains(d)) {
            return false;
          }
          const tag = (d.tagName || "").toUpperCase();
          if (
            tag !== "SVG" &&
            tag !== "BUTTON" &&
            tag !== "A" &&
            tag !== "SPAN" &&
            tag !== "DIV"
          ) {
            return false;
          }
          const cursor = window.getComputedStyle?.(d)?.cursor || "";
          return cursor === "pointer";
        })
        .reverse();
      for (const pCtrl of pointerControls) {
        const hasAncestorPointer = pointerControls.some(
          (other) => other !== pCtrl && other.contains(pCtrl)
        );
        if (!hasAncestorPointer) {
          pushTrigger(pCtrl);
        }
      }

      // Ưu tiên 4: Bản thân dòng/chữ tên file
      pushTrigger(entry.el);
      if (rowEl !== entry.el && hasExplicitClickAction(rowEl)) {
        pushTrigger(rowEl);
      }

      return {
        slotIndex: idx,
        visibleName: entry.visibleName,
        fnEl: entry.el,
        rowEl,
        rowAnchors,
        downloadTriggers,
      };
    });

    // Fallback nút bấm nếu DOM hoàn toàn không hiện tên file nhưng có nút trong khối Submission
    const fallbackTriggers = [];
    if (slots.length === 0) {
      const zoneEls = allValidEls.filter(isInSubmissionZone).reverse();
      for (const el of zoneEls) {
        const txt = normalizeText(el.textContent || "");
        if (txt === "exit" || txt === "save" || txt === "close") continue;
        if (hasExplicitClickAction(el)) {
          fallbackTriggers.push(el);
        }
      }
    }

    return {
      slots,
      zoneAnchors,
      fallbackTriggers,
    };
  }

  /** Đọc toàn bộ metadata + từng slot file đính kèm từ popup Mark Submission đang mở. */
  function readOpenSubmissionModal() {
    const modal =
      document.querySelector('[data-codeluma-sub-modal-probe="1"]') ||
      document.querySelector('div.MuiDialog-paper[role="dialog"]') ||
      document.querySelector('[role="dialog"]');
    if (!modal) return null;

    const rawTitle = findSubmissionModalTitleText(modal);
    const { slots, zoneAnchors, fallbackTriggers } =
      findSubmissionAttachmentSlots(modal);

    // Bộ đệm Fiber chung của cả modal (chỉ quét sâu khi có ít nhất 1 slot chưa lấy được <a href> trực tiếp)
    let modalFiberMap = null;
    const ensureModalFiberCandidates = () => {
      if (modalFiberMap) return modalFiberMap;
      modalFiberMap = new Map();
      for (const slot of slots) {
        scanModalFiberSubtreeForAttachments(slot.rowEl, modalFiberMap, 120);
        scanFiberAncestorsForAttachments(
          slot.fnEl,
          modalFiberMap,
          42,
          () => false
        );
      }
      scanModalFiberSubtreeForAttachments(modal, modalFiberMap, 600);
      scanFiberAncestorsForAttachments(modal, modalFiberMap, 42, () => false);
      return modalFiberMap;
    };

    const usedUrls = new Set();
    const resolvedSlots = slots.map((slot) => {
      const matcher = buildVisibleFileMatcher(slot.visibleName);
      let matchedAttachment = null;

      // 1. Ưu tiên <a href> nằm ngay trong chính dòng file `slot.rowEl`
      for (const a of slot.rowAnchors) {
        const href = (a.getAttribute("href") || "").trim();
        if (!isLikelyAttachmentUrl(href, "href", true)) continue;
        const full = href.startsWith("/")
          ? new URL(href, window.location.origin).href
          : href.startsWith("//")
            ? `${window.location.protocol}${href}`
            : href;
        if (usedUrls.has(full)) continue;

        const dlAttr = (a.getAttribute("download") || "").trim();
        const cand = {
          url: full,
          urlFileName: extractFileNameFromUrlOnly(full),
          siblingName: dlAttr,
        };
        // Nếu URL trong chính dòng này không mang timestamp của một file KHÁC thì nhận ngay
        const urlName = cand.urlFileName.toLowerCase();
        const slotTs =
          (slot.visibleName.match(/^(\d{10,15})[-_]/) || [])[1] || "";
        const urlTs = (urlName.match(/^(\d{10,15})[-_]/) || [])[1] || "";
        if (slotTs && urlTs && slotTs !== urlTs) {
          continue;
        }
        if (!matcher || matcher(cand) || !cand.urlFileName) {
          usedUrls.add(full);
          matchedAttachment = {
            url: full,
            name: guessFileNameFromUrl(
              full,
              dlAttr || slot.visibleName || (a.textContent || "").trim()
            ),
          };
          break;
        }
      }

      // 2. Quét riêng nhánh React Fiber của dòng file này (tối đa 6 bậc cha gần nhất) trước khi tìm toàn modal
      if (!matchedAttachment && matcher) {
        const localFiberMap = new Map();
        scanModalFiberSubtreeForAttachments(slot.rowEl, localFiberMap, 80);
        for (const seed of [slot.fnEl, ...slot.downloadTriggers]) {
          scanFiberAncestorsForAttachments(
            seed,
            localFiberMap,
            6,
            () => Array.from(localFiberMap.values()).some(matcher)
          );
          const hit = Array.from(localFiberMap.values()).find(
            (c) => !usedUrls.has(c.url) && matcher(c)
          );
          if (hit) {
            usedUrls.add(hit.url);
            matchedAttachment = {
              url: hit.url,
              name: guessFileNameFromUrl(
                hit.url,
                slot.visibleName || hit.siblingName || hit.urlFileName
              ),
            };
            break;
          }
        }
      }

      // 3. Quét React Fiber toàn modal nhưng BẮT BUỘC khớp `matcher` của đúng file này
      if (!matchedAttachment && matcher) {
        const allCandidates = Array.from(
          ensureModalFiberCandidates().values()
        );
        const hit = allCandidates.find(
          (c) => !usedUrls.has(c.url) && matcher(c)
        );
        if (hit) {
          usedUrls.add(hit.url);
          matchedAttachment = {
            url: hit.url,
            name: guessFileNameFromUrl(
              hit.url,
              slot.visibleName || hit.siblingName || hit.urlFileName
            ),
          };
        }
      }

      return {
        slotIndex: slot.slotIndex,
        visibleName: slot.visibleName,
        hasDownloadTrigger:
          slot.downloadTriggers.length > 0 || slot.rowAnchors.length > 0,
        attachment: matchedAttachment,
      };
    });

    // Trường hợp hiếm không có dòng tên file nào hiển thị, giữ fallback cũ có lọc NON_FILE_DOC_HOST_RE
    const attachments = [];
    for (const s of resolvedSlots) {
      if (s.attachment) {
        attachments.push(s.attachment);
      }
    }

    if (resolvedSlots.length === 0) {
      for (const a of zoneAnchors) {
        const href = (a.getAttribute("href") || "").trim();
        if (!isLikelyAttachmentUrl(href, "href", true)) continue;
        const full = href.startsWith("/")
          ? new URL(href, window.location.origin).href
          : href;
        if (!usedUrls.has(full)) {
          usedUrls.add(full);
          attachments.push({
            url: full,
            name: guessFileNameFromUrl(
              full,
              (a.getAttribute("download") || "").trim() ||
                (a.textContent || "").trim()
            ),
          });
        }
      }
    }

    const visibleFileNames = resolvedSlots
      .map((s) => s.visibleName)
      .filter(Boolean);
    const visibleFileName = visibleFileNames[0] || "";
    const pageInfo = readActiveLmsPageInfo();

    return {
      rawTitle,
      visibleFileName,
      visibleFileNames,
      slots: resolvedSlots,
      hasDownloadTrigger:
        resolvedSlots.some((s) => s.hasDownloadTrigger) ||
        fallbackTriggers.length > 0,
      attachments,
      pageClassCode: pageInfo?.classCode || "",
      courseName: pageInfo?.courseName || "",
      courseShortName: pageInfo?.courseShortName || "",
    };
  }

  function triggerElementClickInMainWorld(el, invokeReactFallbackOnly = false) {
    if (!el) return;
    const rProps = findReactProps(el);
    const mouseInit = {
      bubbles: true,
      cancelable: true,
      view: window,
      button: 0,
    };

    if (invokeReactFallbackOnly) {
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
      return;
    }

    if (typeof el.click === "function") {
      el.click();
      return;
    }

    if (typeof PointerEvent === "function") {
      el.dispatchEvent(new PointerEvent("pointerdown", mouseInit));
    }
    el.dispatchEvent(new MouseEvent("mousedown", mouseInit));
    if (typeof PointerEvent === "function") {
      el.dispatchEvent(new PointerEvent("pointerup", mouseInit));
    }
    el.dispatchEvent(new MouseEvent("mouseup", mouseInit));
    el.dispatchEvent(new MouseEvent("click", mouseInit));
  }

  function isNotebookJsonObject(obj) {
    return Boolean(
      obj &&
        typeof obj === "object" &&
        !Array.isArray(obj) &&
        (Array.isArray(obj.cells) ||
          Array.isArray(obj.worksheets) ||
          typeof obj.nbformat === "number")
    );
  }

  function isApiMetaEndpointUrl(rawUrl) {
    const lower = String(rawUrl || "").toLowerCase();
    return (
      lower.includes("/graphql") ||
      /(?:\/api\/|presigned|signed[-_]?url|get[-_]?url|auth|token)/i.test(lower)
    );
  }

  function pickBestUrlFromApiJson(parsedJson, expectedVisibleName) {
    const urlMap = new Map();
    collectAttachmentUrlsFromValue(parsedJson, urlMap, 8);
    if (urlMap.size === 0) return null;
    const candidates = Array.from(urlMap.values());
    const matcher = buildVisibleFileMatcher(expectedVisibleName);
    if (matcher) {
      const exact = candidates.find(matcher);
      if (exact) return exact;
    }
    return candidates[0];
  }

  // Lưu bản gốc trình duyệt 1 lần duy nhất để an toàn tuyệt đối khi bắt tải động nhiều file liên tiếp
  const TRUE_ORIG_OPEN = window.open;
  const TRUE_ORIG_ANCHOR_CLICK = HTMLAnchorElement.prototype.click;
  const TRUE_ORIG_DISPATCH_EVENT = EventTarget.prototype.dispatchEvent;
  const TRUE_ORIG_CREATE_OBJECT_URL = URL.createObjectURL;
  const TRUE_ORIG_FETCH = window.fetch;
  const TRUE_ORIG_XHR_OPEN = XMLHttpRequest.prototype.open;
  const TRUE_ORIG_XHR_SEND = XMLHttpRequest.prototype.send;
  let postCaptureShieldTimer = null;

  /**
   * Strategy C (Bắt 100% cơ chế tải file động trong RAM theo TỪNG DÒNG FILE `slotIndex` — 0 lưu ổ cứng):
   * Khi LMS chỉ xin signed URL hoặc tải Blob sau khi bấm vào icon [↓] / tên file của dòng `slotIndex`,
   * hàm này cài khiên chặn tải đĩa (kèm đệm 300ms hậu thuẫn chống tải trùng xuống Downloads) và bắt:
   * 1. `URL.createObjectURL(Blob/File)` (axios blob / fetch.blob() / FileSaver.js saveAs)
   * 2. `<a download>.click()` & `a.dispatchEvent(new MouseEvent('click'))` (kể cả thẻ <a> rời DOM)
   * 3. `window.open(signedUrl)`
   * 4. Phản hồi `window.fetch` / `XMLHttpRequest` (phân biệt rõ JSON API trả signedUrl với nội dung `.ipynb` thật).
   */
  async function captureDynamicSubmissionDownload(options = {}) {
    if (postCaptureShieldTimer) {
      clearTimeout(postCaptureShieldTimer);
      postCaptureShieldTimer = null;
    }

    const requestedSlotIndex =
      typeof options?.slotIndex === "number" ? options.slotIndex : 0;

    const modal =
      document.querySelector('[data-codeluma-sub-modal-probe="1"]') ||
      document.querySelector('div.MuiDialog-paper[role="dialog"]') ||
      document.querySelector('[role="dialog"]');
    if (!modal) {
      return { ok: false, error: "Không tìm thấy popup bài nộp đang mở." };
    }

    const { slots, fallbackTriggers } = findSubmissionAttachmentSlots(modal);
    const targetSlot =
      slots.find((s) => s.slotIndex === requestedSlotIndex) ||
      (requestedSlotIndex === 0 ? slots[0] : null);

    const expectedFileName = String(
      options?.expectedFileName || targetSlot?.visibleName || ""
    ).trim();
    const expectedExt = fileExtOf(
      expectedFileName.replace(/(?:\.{3}|…)+$/, "")
    );
    const expectsHtml = ["html", "htm", "xhtml"].includes(expectedExt);
    const expectsJson = expectedExt === "json" || expectedExt === "jsonl";
    const slotMatcher = buildVisibleFileMatcher(expectedFileName);

    const targets = targetSlot
      ? targetSlot.downloadTriggers
      : fallbackTriggers;

    if (targets.length === 0) {
      return {
        ok: false,
        error: "Không tìm thấy nút tải file đính kèm trong khối Submission.",
      };
    }

    const origOpen = TRUE_ORIG_OPEN;
    const origAnchorClick = TRUE_ORIG_ANCHOR_CLICK;
    const origDispatchEvent = TRUE_ORIG_DISPATCH_EVENT;
    const origCreateObjectURL = TRUE_ORIG_CREATE_OBJECT_URL;
    const origFetch = TRUE_ORIG_FETCH;
    const origXhrOpen = TRUE_ORIG_XHR_OPEN;
    const origXhrSend = TRUE_ORIG_XHR_SEND;

    let settled = false;
    let activitySeen = false;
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
        activitySeen = true;
        const blobMime = (obj.type || "").toLowerCase();
        if (!settled && !(blobMime.includes("text/html") && !expectsHtml)) {
          const nameHint =
            (typeof File !== "undefined" && obj instanceof File && obj.name) ||
            expectedFileName ||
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
        }
        // Luôn trả chuỗi giả an toàn trong thời gian khiên bật để LMS không lưu file rác xuống Downloads
        return "javascript:void(0)";
      }
      return origCreateObjectURL.apply(this, arguments);
    };

    // 2. Bắt window.open(signedUrl)
    window.open = function interceptedOpen(url) {
      activitySeen = true;
      const strUrl = String(url || "").trim();
      if (!settled && strUrl && strUrl !== "javascript:void(0)") {
        resolveCapture({
          ok: true,
          rawHref: strUrl,
          downloadName: expectedFileName,
        });
      }
      return null;
    };

    // 3. Bắt a.click()
    HTMLAnchorElement.prototype.click = function interceptedAnchorClick() {
      const href = this.getAttribute("href") || this.href || "";
      if (href === "javascript:void(0)") return;
      if (href && !href.startsWith("#") && !href.startsWith("javascript:")) {
        activitySeen = true;
        if (!settled) {
          resolveCapture({
            ok: true,
            rawHref: href,
            downloadName:
              (this.getAttribute("download") || "").trim() ||
              expectedFileName ||
              (this.textContent || "").trim() ||
              "",
          });
        }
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
          activitySeen = true;
          if (!settled) {
            resolveCapture({
              ok: true,
              rawHref: href,
              downloadName:
                (this.getAttribute("download") || "").trim() ||
                expectedFileName ||
                (this.textContent || "").trim() ||
                "",
            });
          }
          return true;
        }
      }
      return origDispatchEvent.apply(this, arguments);
    };

    // 5. Quan sát fetch() phát sinh ngay khi bấm tải (ưu tiên bóc JSON signedUrl TRƯỚC khi coi là file trực tiếp)
    window.fetch = async function interceptedFetch(...args) {
      activitySeen = true;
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
          const isAttachmentDisp = disp.toLowerCase().includes("attachment");

          if (ct.includes("text/html") && !expectsHtml && !isAttachmentDisp) {
            return resp;
          }

          if (ct.includes("application/json")) {
            const text = await clone.text();
            const parsed = JSON.parse(text.replace(/^\uFEFF+/, ""));
            if (isNotebookJsonObject(parsed)) {
              const enc = new TextEncoder().encode(text);
              resolveCapture({
                ok: true,
                directFile: {
                  name: guessFileNameFromUrl(reqUrl, expectedFileName),
                  mimeType: "application/x-ipynb+json",
                  contentB64: arrayBufferToBase64(enc.buffer),
                  size: enc.byteLength,
                },
              });
            } else {
              const picked = pickBestUrlFromApiJson(parsed, expectedFileName);
              if (picked) {
                resolveCapture({
                  ok: true,
                  rawHref: picked.url,
                  downloadName: expectedFileName || picked.name,
                });
              } else if (
                expectsJson &&
                (isAttachmentDisp || !isApiMetaEndpointUrl(reqUrl))
              ) {
                const enc = new TextEncoder().encode(text);
                resolveCapture({
                  ok: true,
                  directFile: {
                    name: guessFileNameFromUrl(reqUrl, expectedFileName),
                    mimeType: "application/json",
                    contentB64: arrayBufferToBase64(enc.buffer),
                    size: enc.byteLength,
                  },
                });
              }
            }
          } else if (
            isAttachmentDisp ||
            (slotMatcher &&
              slotMatcher({
                url: reqUrl,
                urlFileName: extractFileNameFromUrlOnly(reqUrl),
                siblingName: "",
              })) ||
            (!isApiMetaEndpointUrl(reqUrl) &&
              isLikelyAttachmentUrl(reqUrl, "fetch", false))
          ) {
            const buf = await clone.arrayBuffer();
            if (buf.byteLength > 0) {
              resolveCapture({
                ok: true,
                directFile: {
                  name: guessFileNameFromUrl(reqUrl, expectedFileName),
                  mimeType: ct.split(";")[0].trim(),
                  contentB64: arrayBufferToBase64(buf),
                  size: buf.byteLength,
                },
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
      activitySeen = true;
      this.addEventListener("load", function onXhrLoad() {
        if (settled) return;
        // Bỏ qua phản hồi lỗi HTTP (401/403/404/500) để không bao giờ chấm nhầm body báo lỗi
        if (this.status !== 0 && (this.status < 200 || this.status >= 300)) {
          return;
        }
        try {
          const reqUrl = this.__codelumaReqUrl || this.responseURL || "";
          const ct = (
            this.getResponseHeader("content-type") || ""
          ).toLowerCase();
          const disp = this.getResponseHeader("content-disposition") || "";
          const isAttachmentDisp = disp.toLowerCase().includes("attachment");

          if (this.response instanceof Blob && this.response.size > 0) {
            const blobMime = (this.response.type || ct).toLowerCase();
            if (blobMime.includes("text/html") && !expectsHtml && !isAttachmentDisp) {
              return;
            }
            if (blobMime.includes("application/json")) {
              void this.response.text().then((txt) => {
                if (settled) return;
                try {
                  const parsed = JSON.parse(txt.replace(/^\uFEFF+/, ""));
                  if (isNotebookJsonObject(parsed)) {
                    const enc = new TextEncoder().encode(txt);
                    resolveCapture({
                      ok: true,
                      directFile: {
                        name: guessFileNameFromUrl(reqUrl, expectedFileName),
                        mimeType: "application/x-ipynb+json",
                        contentB64: arrayBufferToBase64(enc.buffer),
                        size: enc.byteLength,
                      },
                    });
                    return;
                  }
                  const picked = pickBestUrlFromApiJson(parsed, expectedFileName);
                  if (picked) {
                    resolveCapture({
                      ok: true,
                      rawHref: picked.url,
                      downloadName: expectedFileName || picked.name,
                    });
                    return;
                  }
                } catch {
                  // Không phải JSON hợp lệ -> rơi xuống đọc raw bytes nếu không phải API
                }
                if (expectsJson || isAttachmentDisp || !isApiMetaEndpointUrl(reqUrl)) {
                  void this.response.arrayBuffer().then((buf) => {
                    resolveCapture({
                      ok: true,
                      directFile: {
                        name: guessFileNameFromUrl(reqUrl, expectedFileName),
                        mimeType: this.response.type || ct.split(";")[0].trim(),
                        contentB64: arrayBufferToBase64(buf),
                        size: buf.byteLength,
                      },
                    });
                  });
                }
              });
              return;
            }

            void this.response.arrayBuffer().then((buf) => {
              resolveCapture({
                ok: true,
                directFile: {
                  name: guessFileNameFromUrl(reqUrl, expectedFileName),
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
            if (ct.includes("text/html") && !expectsHtml && !isAttachmentDisp) {
              return;
            }
            if (ct.includes("application/json")) {
              const txt = new TextDecoder("utf-8").decode(this.response);
              const parsed = JSON.parse(txt.replace(/^\uFEFF+/, ""));
              if (isNotebookJsonObject(parsed)) {
                resolveCapture({
                  ok: true,
                  directFile: {
                    name: guessFileNameFromUrl(reqUrl, expectedFileName),
                    mimeType: "application/x-ipynb+json",
                    contentB64: arrayBufferToBase64(this.response),
                    size: this.response.byteLength,
                  },
                });
                return;
              }
              const picked = pickBestUrlFromApiJson(parsed, expectedFileName);
              if (picked) {
                resolveCapture({
                  ok: true,
                  rawHref: picked.url,
                  downloadName: expectedFileName || picked.name,
                });
                return;
              }
              if (!expectsJson && isApiMetaEndpointUrl(reqUrl)) {
                return;
              }
            }
            resolveCapture({
              ok: true,
              directFile: {
                name: guessFileNameFromUrl(reqUrl, expectedFileName),
                mimeType: ct.split(";")[0].trim(),
                contentB64: arrayBufferToBase64(this.response),
                size: this.response.byteLength,
              },
            });
            return;
          }

          if (typeof this.responseText === "string" && this.responseText) {
            if (ct.includes("text/html") && !expectsHtml && !isAttachmentDisp) {
              return;
            }
            if (ct.includes("application/json")) {
              const parsed = JSON.parse(
                this.responseText.replace(/^\uFEFF+/, "")
              );
              if (isNotebookJsonObject(parsed)) {
                const enc = new TextEncoder().encode(this.responseText);
                resolveCapture({
                  ok: true,
                  directFile: {
                    name: guessFileNameFromUrl(reqUrl, expectedFileName),
                    mimeType: "application/x-ipynb+json",
                    contentB64: arrayBufferToBase64(enc.buffer),
                    size: enc.byteLength,
                  },
                });
                return;
              }
              const picked = pickBestUrlFromApiJson(parsed, expectedFileName);
              if (picked) {
                resolveCapture({
                  ok: true,
                  rawHref: picked.url,
                  downloadName: expectedFileName || picked.name,
                });
              } else if (
                expectsJson &&
                (isAttachmentDisp || !isApiMetaEndpointUrl(reqUrl))
              ) {
                const enc = new TextEncoder().encode(this.responseText);
                resolveCapture({
                  ok: true,
                  directFile: {
                    name: guessFileNameFromUrl(reqUrl, expectedFileName),
                    mimeType: "application/json",
                    contentB64: arrayBufferToBase64(enc.buffer),
                    size: enc.byteLength,
                  },
                });
              }
            } else if (
              isAttachmentDisp ||
              (slotMatcher &&
                slotMatcher({
                  url: reqUrl,
                  urlFileName: extractFileNameFromUrlOnly(reqUrl),
                  siblingName: "",
                })) ||
              (!isApiMetaEndpointUrl(reqUrl) &&
                isLikelyAttachmentUrl(reqUrl, "xhr", false))
            ) {
              const enc = new TextEncoder().encode(this.responseText);
              resolveCapture({
                ok: true,
                directFile: {
                  name: guessFileNameFromUrl(reqUrl, expectedFileName),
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
      activitySeen = true;
      if (!settled) {
        resolveCapture({
          ok: true,
          rawHref: href,
          downloadName:
            (anchor.getAttribute("download") || "").trim() ||
            expectedFileName ||
            (anchor.textContent || "").trim() ||
            "",
        });
      }
    };

    document.addEventListener("click", onDocClickCapture, true);

    let captured;
    const retryTimers = [];
    try {
      // Bấm trigger chính của dòng file này; nếu không phát sinh hoạt động nào thì gọi thẳng React onClick dự phòng hoặc thử trigger kế trong cùng dòng
      triggerElementClickInMainWorld(targets[0], false);
      retryTimers.push(
        setTimeout(() => {
          if (!settled && !activitySeen) {
            triggerElementClickInMainWorld(targets[0], true);
          }
        }, 420)
      );
      if (targets.length > 1) {
        retryTimers.push(
          setTimeout(() => {
            if (!settled) {
              triggerElementClickInMainWorld(targets[1], false);
            }
          }, 950)
        );
      }
      captured = await capturePromise;
    } finally {
      clearTimeout(timer);
      for (const rt of retryTimers) clearTimeout(rt);
      window.fetch = origFetch;
      XMLHttpRequest.prototype.open = origXhrOpen;
      XMLHttpRequest.prototype.send = origXhrSend;
      // Giữ khiên chặn mở tab / lưu file xuống Downloads thêm 320ms phòng trường hợp
      // callback .then(res => a.click()) của trang LMS chạy ngay sau khi XHR/fetch vừa hoàn tất
      postCaptureShieldTimer = setTimeout(() => {
        postCaptureShieldTimer = null;
        URL.createObjectURL = origCreateObjectURL;
        window.open = origOpen;
        HTMLAnchorElement.prototype.click = origAnchorClick;
        EventTarget.prototype.dispatchEvent = origDispatchEvent;
        document.removeEventListener("click", onDocClickCapture, true);
      }, 320);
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
            expectedFileName || captured.directFile.name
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
              expectedFileName || captured.downloadName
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
      : rawHref.startsWith("//")
        ? `${window.location.protocol}${rawHref}`
        : rawHref;

    if (NON_FILE_DOC_HOST_RE.test(fullUrl)) {
      return {
        ok: false,
        error:
          "Link bắt được là trang Google Docs/Sheets/Drive, không phải file bài nộp.",
      };
    }

    return {
      ok: true,
      attachment: {
        url: fullUrl,
        name: guessFileNameFromUrl(
          fullUrl,
          expectedFileName || captured.downloadName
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
    } else if (data.type === "READ_CHECKPOINT_SUBMISSION") {
      const reply = (result) =>
        window.postMessage(
          {
            source: "codeluma-lms-page-reader",
            type: "CHECKPOINT_SUBMISSION_RESULT",
            requestId: data.requestId,
            ...result,
          },
          "*"
        );
      readCheckpointSubmission(data.studentName, data.checkpointIndex).then(
        (submission) => reply({ ok: true, submission }),
        (err) =>
          reply({
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          })
      );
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
          const captured = await captureDynamicSubmissionDownload({
            slotIndex:
              typeof data.slotIndex === "number" ? data.slotIndex : 0,
            expectedFileName: data.expectedFileName || "",
          });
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
