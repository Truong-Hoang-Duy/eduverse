/**
 * Service Worker cho CodeLuma -> MindX LMS Bridge (Manifest V3 v1.4.0).
 *
 * Nguyên tắc an toàn & Zero-DB:
 * - Hàng đợi nhận xét buổi học và điểm chấm bài tập chỉ lưu tạm trong chrome.storage,
 *   tự động xóa sạch ngay sau khi giáo viên điền xong.
 * - Bytes file bài nộp học viên trên LMS chỉ tải thẳng vào RAM / chrome.storage.session
 *   (không lưu ổ cứng Windows -> tránh rác Downloads & tránh DLP mã hóa file), xóa ngay khi chấm xong.
 * - KHÔNG truy cập DB, KHÔNG đọc mật khẩu và KHÔNG tự động gọi API lưu điểm của LMS.
 */

const STORAGE_KEY = "codeluma_lms_queue";
const ROSTER_IMPORT_KEY = "codeluma_lms_roster_import";
const CATALOG_KEY = "codeluma_assignment_catalog";
const HW_RESULTS_KEY = "codeluma_lms_hw_results";
const HW_BATCH_KEY = "codeluma_lms_hw_incoming_batch";

/** Trần dung lượng cho 1 file bài nộp tải vào RAM (6.5 MB — khớp ngưỡng 6 MB của CodeLuma). */
const MAX_SUBMISSION_FILE_BYTES = Math.round(6.5 * 1024 * 1024);

const CODELUMA_URL_PATTERNS = [
  "http://localhost:3000/*",
  "http://127.0.0.1:3000/*",
  "https://codeluma.vercel.app/*",
];

/** Bộ đệm RAM tức thời cho gói batch bài nộp (xóa ngay khi tab CodeLuma đọc xong). */
let inMemoryHwBatch = null;

function normalizeKey(name) {
  return String(name || "")
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

function isTrustedLmsSender(sender) {
  const url = String(sender?.tab?.url || sender?.url || "");
  return url.startsWith("https://lms.mindx.edu.vn/");
}

async function getQueue() {
  const res = await chrome.storage.local.get(STORAGE_KEY);
  return res[STORAGE_KEY] || null;
}

async function saveQueue(incoming, replaceAll) {
  const existing = await getQueue();
  const nowIso = new Date().toISOString();

  let students = Array.isArray(incoming.students) ? incoming.students : [];
  let filledKeys = [];

  if (
    !replaceAll &&
    existing &&
    existing.sessionId &&
    incoming.sessionId &&
    existing.sessionId === incoming.sessionId
  ) {
    const incomingMap = new Map(
      students.map((s) => [normalizeKey(s.studentName), s])
    );
    const merged = [];
    for (const prev of existing.students || []) {
      const k = normalizeKey(prev.studentName);
      if (incomingMap.has(k)) {
        merged.push(incomingMap.get(k));
        incomingMap.delete(k);
      } else {
        merged.push(prev);
      }
    }
    for (const rest of incomingMap.values()) {
      merged.push(rest);
    }
    students = merged;
    const updatedKeys = new Set(
      (incoming.students || []).map((s) => normalizeKey(s.studentName))
    );
    filledKeys = (existing.filledKeys || []).filter((k) => !updatedKeys.has(k));
  }

  const nextQueue = {
    classCode: incoming.classCode || "",
    courseName: incoming.courseName || "",
    sessionId: incoming.sessionId || "",
    sessionNumber: incoming.sessionNumber ?? null,
    sessionTitle: incoming.sessionTitle || "",
    sessionFormat: incoming.sessionFormat || "standard",
    updatedAt: nowIso,
    students,
    filledKeys,
  };

  await chrome.storage.local.set({ [STORAGE_KEY]: nextQueue });
  return nextQueue;
}

async function focusExistingLmsTab() {
  try {
    const tabs = await chrome.tabs.query({
      url: ["https://lms.mindx.edu.vn/*"],
    });
    if (tabs.length > 0) {
      const target =
        tabs.find((t) => (t.url || "").includes("/admin/classes")) || tabs[0];
      if (target.id != null) {
        await chrome.tabs.update(target.id, { active: true });
        if (target.windowId != null) {
          await chrome.windows.update(target.windowId, { focused: true });
        }
        return true;
      }
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn đổi focus cửa sổ
  }
  return false;
}

// ---------- Hàng đợi kết quả chấm bài tập (Mark Submission) ----------

async function getHwResultsQueue() {
  const res = await chrome.storage.local.get(HW_RESULTS_KEY);
  return res[HW_RESULTS_KEY] || null;
}

async function saveHwResultsQueue(incoming, replaceAll) {
  const existing = await getHwResultsQueue();
  const nowIso = new Date().toISOString();
  const incomingList = Array.isArray(incoming?.results) ? incoming.results : [];

  let results = incomingList;
  let filledKeys = [];

  if (!replaceAll && existing && Array.isArray(existing.results)) {
    const byKey = new Map(incomingList.map((r) => [String(r.key || ""), r]));
    const merged = [];
    for (const prev of existing.results) {
      const k = String(prev.key || "");
      if (byKey.has(k)) {
        merged.push(byKey.get(k));
        byKey.delete(k);
      } else {
        merged.push(prev);
      }
    }
    for (const rest of byKey.values()) {
      merged.push(rest);
    }
    results = merged;
    const updatedSet = new Set(incomingList.map((r) => String(r.key || "")));
    filledKeys = (existing.filledKeys || []).filter((k) => !updatedSet.has(k));
  }

  const next = {
    classCode: String(incoming?.classCode || existing?.classCode || "").trim(),
    updatedAt: nowIso,
    results,
    filledKeys,
  };

  await chrome.storage.local.set({ [HW_RESULTS_KEY]: next });
  return next;
}

// ---------- Lưu/xóa gói bài nộp tạm trong RAM / session storage ----------

async function setIncomingHwBatch(batch) {
  inMemoryHwBatch = batch;
  if (chrome.storage.session) {
    try {
      await chrome.storage.session.set({ [HW_BATCH_KEY]: batch });
      return;
    } catch {
      // Nếu gói quá lớn với storage.session thì giữ nguyên trong inMemoryHwBatch
    }
  }
}

async function getIncomingHwBatch() {
  if (inMemoryHwBatch) return inMemoryHwBatch;
  if (chrome.storage.session) {
    try {
      const res = await chrome.storage.session.get(HW_BATCH_KEY);
      if (res && res[HW_BATCH_KEY]) return res[HW_BATCH_KEY];
    } catch {
      // Bỏ qua
    }
  }
  const fallback = await chrome.storage.local.get(HW_BATCH_KEY);
  return fallback[HW_BATCH_KEY] || null;
}

async function clearIncomingHwBatch() {
  inMemoryHwBatch = null;
  if (chrome.storage.session) {
    try {
      await chrome.storage.session.remove(HW_BATCH_KEY);
    } catch {
      // Bỏ qua
    }
  }
  await chrome.storage.local.remove(HW_BATCH_KEY);
}

// ---------- Tải file đính kèm bài nộp trực tiếp vào RAM ----------

function extractNestedSignedUrlFromApiJson(buffer) {
  if (!buffer || buffer.byteLength === 0 || buffer.byteLength > 16384) {
    return "";
  }
  try {
    const rawText = new TextDecoder("utf-8")
      .decode(buffer)
      .replace(/^\uFEFF+/, "")
      .trim();
    if (!rawText.startsWith("{")) return "";
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return "";
    }
    // Nếu chính là Jupyter Notebook (.ipynb) hợp lệ thì KHÔNG được bóc url bên trong
    if (
      Array.isArray(parsed.cells) ||
      Array.isArray(parsed.worksheets) ||
      typeof parsed.nbformat === "number"
    ) {
      return "";
    }
    const candidates = [
      parsed.signedUrl,
      parsed.presignedUrl,
      parsed.downloadUrl,
      parsed.fileUrl,
      parsed.url,
      parsed.link,
      parsed.data?.signedUrl,
      parsed.data?.presignedUrl,
      parsed.data?.downloadUrl,
      parsed.data?.fileUrl,
      parsed.data?.url,
      typeof parsed.data === "string" ? parsed.data : "",
    ];
    for (const cand of candidates) {
      const s = typeof cand === "string" ? cand.trim() : "";
      if (/^https?:\/\//i.test(s)) {
        return s;
      }
    }
  } catch {
    // Không phải JSON bọc link
  }
  return "";
}

async function fetchUrlIntoBase64(rawUrl, redirectDepth = 0) {
  const url = String(rawUrl || "").trim();
  if (!/^https?:\/\//i.test(url)) {
    throw new Error("Đường dẫn file đính kèm không hợp lệ.");
  }

  const isMindxDomain = /^https:\/\/[^/]*mindx\.edu\.vn\//i.test(url);
  const credentialModes = isMindxDomain
    ? ["include", "omit"]
    : ["omit", "include"];

  let lastStatus = 0;
  let lastErr = null;

  for (const credentials of credentialModes) {
    try {
      const resp = await fetch(url, {
        method: "GET",
        credentials,
        cache: "no-store",
      });
      if (!resp.ok) {
        lastStatus = resp.status;
        continue;
      }

      const contentLength = Number(resp.headers.get("content-length") || 0);
      if (contentLength > MAX_SUBMISSION_FILE_BYTES) {
        throw new Error(
          `File nặng ${(contentLength / 1024 / 1024).toFixed(1)}MB (vượt quá giới hạn 6MB).`
        );
      }

      const buffer = await resp.arrayBuffer();
      if (buffer.byteLength === 0) {
        throw new Error("File tải về bị rỗng (0 byte).");
      }
      if (buffer.byteLength > MAX_SUBMISSION_FILE_BYTES) {
        throw new Error(
          `File nặng ${(buffer.byteLength / 1024 / 1024).toFixed(1)}MB (vượt quá giới hạn 6MB).`
        );
      }

      const rawMime = (resp.headers.get("content-type") || "")
        .split(";")[0]
        .trim();

      // Nếu endpoint LMS trả JSON chứa presigned URL (VD S3/GCS) thì tự động tải tiếp file thật
      if (
        redirectDepth < 2 &&
        rawMime.toLowerCase() === "application/json"
      ) {
        const nestedUrl = extractNestedSignedUrlFromApiJson(buffer);
        if (nestedUrl && nestedUrl !== url) {
          return fetchUrlIntoBase64(nestedUrl, redirectDepth + 1);
        }
      }

      const mimeType =
        rawMime === "application/octet-stream" ? "" : rawMime;

      return {
        contentB64: arrayBufferToBase64(buffer),
        mimeType,
        size: buffer.byteLength,
      };
    } catch (err) {
      lastErr = err;
      if (err instanceof Error && err.message.includes("vượt quá giới hạn")) {
        throw err;
      }
    }
  }

  if (lastStatus) {
    throw new Error(`Không tải được file từ LMS (HTTP ${lastStatus}).`);
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error("Không tải được file bài nộp từ LMS.");
}

// ---------- Điều phối tab CodeLuma để chấm ngầm 1-Click ----------

function isExactDailyAssignmentsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ""));
    return parsed.pathname.replace(/\/+$/, "") === "/teacher/assignments";
  } catch {
    return false;
  }
}

function pingGradingWorkerTab(tabId) {
  return new Promise((resolve) => {
    try {
      chrome.tabs.sendMessage(
        tabId,
        { type: "CODELUMA_PING_WORKER" },
        (res) => {
          if (chrome.runtime.lastError) {
            resolve(false);
            return;
          }
          resolve(Boolean(res && res.ready));
        }
      );
    } catch {
      resolve(false);
    }
  });
}

async function ensureCodeLumaGradingWorkerTab() {
  const tabs = await chrome.tabs.query({ url: CODELUMA_URL_PATTERNS });

  // Sắp xếp ưu tiên tab localhost (khi đang chạy dev) lên trước production
  const sortedTabs = [...tabs].sort((a, b) => {
    const aLocal = /^http:\/\/(?:localhost|127\.0\.0\.1):/i.test(a.url || "") ? 0 : 1;
    const bLocal = /^http:\/\/(?:localhost|127\.0\.0\.1):/i.test(b.url || "") ? 0 : 1;
    return aLocal - bLocal;
  });

  // 1. Ưu tiên tab đang mở đúng /teacher/assignments (không nhận nhầm /project hay /help) và đã mount worker
  for (const tab of sortedTabs) {
    if (tab.id != null && isExactDailyAssignmentsUrl(tab.url)) {
      const ready = await pingGradingWorkerTab(tab.id);
      if (ready) return tab.id;
    }
  }

  // 2. Xác định origin ưu tiên (ưu tiên localhost nếu đang mở, ngược lại dùng production)
  let origin = "https://codeluma.vercel.app";
  if (sortedTabs.length > 0 && sortedTabs[0].url) {
    try {
      origin = new URL(sortedTabs[0].url).origin;
    } catch {
      origin = "https://codeluma.vercel.app";
    }
  }

  let workerTab = sortedTabs.find(
    (t) =>
      t.id != null &&
      String(t.url || "").startsWith(origin) &&
      isExactDailyAssignmentsUrl(t.url)
  );

  if (!workerTab) {
    workerTab = await chrome.tabs.create({
      url: `${origin}/teacher/assignments?lms_worker=1`,
      active: false,
    });
  } else if (workerTab.id != null && workerTab.status !== "loading") {
    // Tab /teacher/assignments mở từ trước khi Reload Extension hoặc bị Chrome Memory Saver ngủ đông -> reload để gắn lại content script
    await chrome.tabs.reload(workerTab.id).catch(() => {});
  }

  if (!workerTab || workerTab.id == null) {
    throw new Error("Không mở được tab nền CodeLuma để chấm bài.");
  }

  const tabId = workerTab.id;
  for (let attempt = 0; attempt < 36; attempt++) {
    await sleep(350);
    const currentTab = await chrome.tabs.get(tabId).catch(() => null);
    if (!currentTab) {
      throw new Error("Tab CodeLuma đã bị đóng trong lúc đang chấm.");
    }
    if (String(currentTab.url || "").includes("/login")) {
      await chrome.tabs.update(tabId, { active: true });
      throw new Error(
        "Bạn chưa đăng nhập CodeLuma — hãy đăng nhập trên tab CodeLuma vừa mở rồi bấm chấm lại."
      );
    }
    const ready = await pingGradingWorkerTab(tabId);
    if (ready) return tabId;
  }

  throw new Error(
    `Tab CodeLuma (${origin}) chưa cập nhật bản v1.4.0 — nếu đang test local hãy chạy pnpm dev ở localhost:3000, hoặc deploy nhánh mới lên Vercel.`
  );
}

function sendGradeExecToWorkerTab(tabId, payload) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(
      tabId,
      {
        type: "CODELUMA_EXEC_GRADE",
        payload,
      },
      (response) => {
        const errMsg = chrome.runtime.lastError?.message;
        if (errMsg) {
          reject(new Error(`Không kết nối được tab CodeLuma (${errMsg}).`));
          return;
        }
        if (!response) {
          reject(new Error("Tab CodeLuma không trả kết quả chấm."));
          return;
        }
        resolve(response);
      }
    );
  });
}

async function openOrFocusCodeLumaPath(targetPath) {
  const tabs = await chrome.tabs.query({ url: CODELUMA_URL_PATTERNS });
  const sortedTabs = [...tabs].sort((a, b) => {
    const aLocal = /^http:\/\/(?:localhost|127\.0\.0\.1):/i.test(a.url || "") ? 0 : 1;
    const bLocal = /^http:\/\/(?:localhost|127\.0\.0\.1):/i.test(b.url || "") ? 0 : 1;
    return aLocal - bLocal;
  });
  if (sortedTabs.length > 0) {
    const preferred =
      sortedTabs.find((t) => isExactDailyAssignmentsUrl(t.url)) ||
      sortedTabs.find((t) => String(t.url || "").includes("/teacher/assignments")) ||
      sortedTabs[0];
    if (preferred.id != null) {
      const origin = new URL(
        preferred.url || "https://codeluma.vercel.app"
      ).origin;
      await chrome.tabs.update(preferred.id, {
        active: true,
        url: `${origin}${targetPath}`,
      });
      if (preferred.windowId != null) {
        await chrome.windows.update(preferred.windowId, { focused: true });
      }
      return;
    }
  }
  await chrome.tabs.create({
    url: `https://codeluma.vercel.app${targetPath}`,
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== "object") return false;

  // ---------- 1. Hàng đợi Nhận xét buổi học ----------
  if (message.type === "CODELUMA_PUSH_REVIEWS") {
    (async () => {
      try {
        const queue = await saveQueue(
          message.payload || {},
          Boolean(message.replaceAll)
        );
        const focusedTab = message.focusLmsTab
          ? await focusExistingLmsTab()
          : false;
        sendResponse({
          ok: true,
          count: queue.students.length,
          focusedTab,
        });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error ? err.message : "Không lưu được hàng đợi.",
        });
      }
    })();
    return true;
  }

  if (message.type === "CODELUMA_GET_QUEUE") {
    (async () => {
      const queue = await getQueue();
      sendResponse({ ok: true, queue });
    })();
    return true;
  }

  if (message.type === "CODELUMA_MARK_FILLED") {
    (async () => {
      const queue = await getQueue();
      if (!queue) {
        sendResponse({ ok: false });
        return;
      }
      const key = normalizeKey(message.studentName);
      const set = new Set(queue.filledKeys || []);
      if (key) set.add(key);
      const updated = { ...queue, filledKeys: Array.from(set) };
      await chrome.storage.local.set({ [STORAGE_KEY]: updated });
      sendResponse({ ok: true, queue: updated });
    })();
    return true;
  }

  if (message.type === "CODELUMA_CLEAR_QUEUE") {
    (async () => {
      await chrome.storage.local.remove(STORAGE_KEY);
      sendResponse({ ok: true });
    })();
    return true;
  }

  // ---------- 2. Kéo danh sách lớp Dạy thay / Tạo lớp Buổi 1 ----------
  if (message.type === "CODELUMA_EXPORT_ROSTER") {
    (async () => {
      try {
        const target =
          message.target === "create_class" ? "create_class" : "substitute";
        const roster = {
          classCode: String(message.payload?.classCode || "").trim(),
          courseName: String(message.payload?.courseName || "").trim(),
          courseShortName: String(
            message.payload?.courseShortName || ""
          ).trim(),
          sessionNumber: message.payload?.sessionNumber ?? null,
          totalSessions: message.payload?.totalSessions ?? null,
          target,
          exportedAt: new Date().toISOString(),
          students: Array.isArray(message.payload?.students)
            ? message.payload.students
            : [],
          sessions: Array.isArray(message.payload?.sessions)
            ? message.payload.sessions
            : [],
        };
        await chrome.storage.local.set({ [ROSTER_IMPORT_KEY]: roster });

        const targetPath =
          target === "create_class"
            ? "/teacher?import=lms"
            : "/teacher/substitute?import=lms";
        await openOrFocusCodeLumaPath(targetPath);

        sendResponse({ ok: true, count: roster.students.length, target });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Không chuyển được danh sách sang CodeLuma.",
        });
      }
    })();
    return true;
  }

  if (message.type === "CODELUMA_GET_ROSTER") {
    (async () => {
      const res = await chrome.storage.local.get(ROSTER_IMPORT_KEY);
      sendResponse({ ok: true, roster: res[ROSTER_IMPORT_KEY] || null });
    })();
    return true;
  }

  if (message.type === "CODELUMA_CLEAR_ROSTER") {
    (async () => {
      await chrome.storage.local.remove(ROSTER_IMPORT_KEY);
      sendResponse({ ok: true });
    })();
    return true;
  }

  // ---------- 3. Danh mục Khóa học & Đề bài (nhẹ ~2KB) ----------
  if (message.type === "CODELUMA_SYNC_CATALOG") {
    (async () => {
      const courses = Array.isArray(message.catalog?.courses)
        ? message.catalog.courses
        : [];
      const assignments = Array.isArray(message.catalog?.assignments)
        ? message.catalog.assignments
        : [];
      const saved = {
        courses,
        assignments,
        syncedAt: new Date().toISOString(),
      };
      await chrome.storage.local.set({ [CATALOG_KEY]: saved });
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === "CODELUMA_GET_CATALOG") {
    (async () => {
      let res = await chrome.storage.local.get(CATALOG_KEY);
      let catalog = res[CATALOG_KEY] || null;
      if (
        (!catalog || !Array.isArray(catalog.assignments) || catalog.assignments.length === 0) &&
        message.autoWarm
      ) {
        try {
          await ensureCodeLumaGradingWorkerTab();
          await sleep(400);
          res = await chrome.storage.local.get(CATALOG_KEY);
          catalog = res[CATALOG_KEY] || null;
        } catch {
          // Không chặn hiển thị thanh công cụ nếu chưa mở CodeLuma
        }
      }
      sendResponse({ ok: true, catalog });
    })();
    return true;
  }

  // ---------- 4. Tải file bài nộp vào RAM & Chấm bài tập Mark Submission ----------
  if (message.type === "CODELUMA_FETCH_URL_AS_B64") {
    if (!isTrustedLmsSender(sender)) {
      sendResponse({ ok: false, error: "Nguồn gọi không hợp lệ." });
      return false;
    }
    (async () => {
      try {
        const fetched = await fetchUrlIntoBase64(message.url);
        sendResponse({ ok: true, ...fetched });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Không tải được file đính kèm.",
        });
      }
    })();
    return true;
  }

  if (message.type === "CODELUMA_GRADE_SINGLE_HOMEWORK") {
    if (!isTrustedLmsSender(sender)) {
      sendResponse({ ok: false, error: "Nguồn gọi không hợp lệ." });
      return false;
    }
    (async () => {
      try {
        const tabId = await ensureCodeLumaGradingWorkerTab();
        const res = await sendGradeExecToWorkerTab(tabId, message.payload || {});
        sendResponse(res);
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Không thực hiện được chấm bài qua CodeLuma.",
        });
      }
    })();
    return true;
  }

  if (message.type === "CODELUMA_EXPORT_HW_BATCH") {
    if (!isTrustedLmsSender(sender)) {
      sendResponse({ ok: false, error: "Nguồn gọi không hợp lệ." });
      return false;
    }
    (async () => {
      try {
        const items = Array.isArray(message.payload?.items)
          ? message.payload.items
          : [];
        const batch = {
          batchId: `batch-${Date.now()}`,
          classCode: String(message.payload?.classCode || "").trim(),
          courseName: String(message.payload?.courseName || "").trim(),
          courseShortName: String(
            message.payload?.courseShortName || ""
          ).trim(),
          exportedAt: new Date().toISOString(),
          items,
        };
        await setIncomingHwBatch(batch);
        await openOrFocusCodeLumaPath(
          `/teacher/assignments?lms_batch=${encodeURIComponent(batch.batchId)}`
        );
        sendResponse({ ok: true, count: items.length });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Không chuyển được gói bài tập sang CodeLuma.",
        });
      }
    })();
    return true;
  }

  if (message.type === "CODELUMA_GET_HW_BATCH") {
    (async () => {
      const batch = await getIncomingHwBatch();
      sendResponse({ ok: true, batch });
    })();
    return true;
  }

  if (message.type === "CODELUMA_CLEAR_HW_BATCH") {
    (async () => {
      await clearIncomingHwBatch();
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === "CODELUMA_PUSH_HW_RESULTS") {
    (async () => {
      try {
        const saved = await saveHwResultsQueue(
          message.payload || {},
          message.replaceAll !== false
        );
        const focusedTab = message.focusLmsTab
          ? await focusExistingLmsTab()
          : false;
        sendResponse({
          ok: true,
          count: saved.results.length,
          focusedTab,
        });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Không lưu được kết quả chấm tạm.",
        });
      }
    })();
    return true;
  }

  if (message.type === "CODELUMA_GET_HW_RESULTS") {
    (async () => {
      const hwQueue = await getHwResultsQueue();
      sendResponse({ ok: true, hwQueue });
    })();
    return true;
  }

  if (message.type === "CODELUMA_MARK_HW_FILLED") {
    (async () => {
      const hwQueue = await getHwResultsQueue();
      if (!hwQueue) {
        sendResponse({ ok: false });
        return;
      }
      const key = String(message.key || "").trim();
      const set = new Set(hwQueue.filledKeys || []);
      if (key) set.add(key);
      const updated = { ...hwQueue, filledKeys: Array.from(set) };
      await chrome.storage.local.set({ [HW_RESULTS_KEY]: updated });
      sendResponse({ ok: true, hwQueue: updated });
    })();
    return true;
  }

  if (message.type === "CODELUMA_CLEAR_HW_RESULTS") {
    (async () => {
      await chrome.storage.local.remove(HW_RESULTS_KEY);
      sendResponse({ ok: true });
    })();
    return true;
  }

  return false;
});
