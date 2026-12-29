/**
 * Service Worker cho CodeLuma -> MindX LMS Bridge (Manifest V3 v1.4.5).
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

/** Ảnh sản phẩm: CodeLuma cho tải lên tới 8 MB. */
const MAX_PRODUCT_IMAGE_BYTES = 10 * 1024 * 1024;

const PRODUCTION_CODELUMA_ORIGIN = "https://codeluma.vercel.app";

const CODELUMA_URL_PATTERNS = [
  "http://localhost:3000/*",
  "http://127.0.0.1:3000/*",
  "https://codeluma.vercel.app/*",
];

/** Bộ đệm RAM tức thời cho gói batch bài nộp (xóa ngay khi tab CodeLuma đọc xong). */
let inMemoryHwBatch = null;

/** Khóa đơn luồng tránh mở trùng hoặc reload chồng chéo tab worker nền. */
let inFlightWorkerTabPromise = null;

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

function isLocalhostUrl(rawUrl) {
  return /^http:\/\/(?:localhost|127\.0\.0\.1):/i.test(String(rawUrl || ""));
}

function getUrlPathname(rawUrl) {
  try {
    return new URL(String(rawUrl || "")).pathname || "";
  } catch {
    return "";
  }
}

function isExactDailyAssignmentsUrl(rawUrl) {
  return getUrlPathname(rawUrl).replace(/\/+$/, "") === "/teacher/assignments";
}

function isAuthLoginPathname(pathname) {
  return pathname.startsWith("/login") || pathname.startsWith("/signup");
}

function isStudentPathname(pathname) {
  return pathname === "/student" || pathname.startsWith("/student/");
}

function pingTabWorkerStatus(tabId) {
  return new Promise((resolve) => {
    try {
      chrome.tabs.sendMessage(
        tabId,
        { type: "CODELUMA_PING_WORKER" },
        (res) => {
          if (chrome.runtime.lastError || !res) {
            resolve({
              bridgeAlive: false,
              ready: false,
              pathname: "",
              version: "",
            });
            return;
          }
          resolve({
            bridgeAlive: Boolean(res.bridgeAlive || res.ok),
            ready: Boolean(res.ready),
            pathname: String(res.pathname || ""),
            version: String(res.version || ""),
          });
        }
      );
    } catch {
      resolve({
        bridgeAlive: false,
        ready: false,
        pathname: "",
        version: "",
      });
    }
  });
}

async function isLocalDevOriginReachable(origin) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const resp = await fetch(`${origin}/icon.svg`, {
      method: "HEAD",
      cache: "no-store",
      signal: controller.signal,
    });
    return resp.status > 0;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ưu tiên localhost:3000 CHỈ KHI dev server thực sự đang chạy (tránh tab localhost chết
 * làm kẹt luồng chấm trên production https://codeluma.vercel.app).
 */
async function resolvePreferredCodeLumaOrigin(tabs) {
  const localTabs = tabs.filter((t) => isLocalhostUrl(t.url));
  if (localTabs.length === 0) {
    return PRODUCTION_CODELUMA_ORIGIN;
  }

  for (const tab of localTabs) {
    if (tab.id != null) {
      const st = await pingTabWorkerStatus(tab.id);
      if (st.bridgeAlive) {
        try {
          return new URL(tab.url).origin;
        } catch {
          // Tiếp tục kiểm tra
        }
      }
    }
  }

  let candidateLocalOrigin = "http://localhost:3000";
  try {
    candidateLocalOrigin = new URL(localTabs[0].url).origin;
  } catch {
    candidateLocalOrigin = "http://localhost:3000";
  }

  const reachable = await isLocalDevOriginReachable(candidateLocalOrigin);
  return reachable ? candidateLocalOrigin : PRODUCTION_CODELUMA_ORIGIN;
}

async function saveCatalogData(catalog) {
  const courses = Array.isArray(catalog?.courses) ? catalog.courses : [];
  const assignments = Array.isArray(catalog?.assignments)
    ? catalog.assignments
    : [];
  const saved = {
    courses,
    assignments,
    syncedAt: new Date().toISOString(),
  };
  await chrome.storage.local.set({ [CATALOG_KEY]: saved });
  return saved;
}

async function withServiceWorkerKeepAlive(taskFn) {
  let active = true;
  let timerId = null;

  function scheduleHeartbeat() {
    if (!active) return;
    timerId = setTimeout(() => {
      if (!active) return;
      try {
        if (chrome?.runtime?.getPlatformInfo) {
          chrome.runtime.getPlatformInfo(() => {
            void chrome.runtime?.lastError;
          });
        } else if (chrome?.storage?.local) {
          void chrome.storage.local.get("_codeluma_ka").catch?.(() => {});
        }
      } catch {
        // Bỏ qua
      }
      scheduleHeartbeat();
    }, 10000);
  }

  scheduleHeartbeat();
  try {
    return await taskFn();
  } finally {
    active = false;
    if (timerId !== null) {
      clearTimeout(timerId);
    }
  }
}

async function ensureCodeLumaGradingWorkerTabInner({
  preferredOrigin = "",
  callerTabId = null,
  requireDomWorker = false,
} = {}) {
  const tabs = await chrome.tabs.query({ url: CODELUMA_URL_PATTERNS });
  const origin =
    preferredOrigin || (await resolvePreferredCodeLumaOrigin(tabs));

  const originTabs = tabs.filter(
    (t) => t.id != null && String(t.url || "").startsWith(origin)
  );

  // 1. Ưu tiên tab đang mở đúng /teacher/assignments và đã sẵn sàng
  for (const tab of originTabs) {
    if (tab.id != null && isExactDailyAssignmentsUrl(tab.url)) {
      const st = await pingTabWorkerStatus(tab.id);
      if (st.ready || (!requireDomWorker && st.bridgeAlive)) {
        return tab.id;
      }
    }
  }

  // 2. Tái sử dụng tab /teacher/assignments không chứa gói batch RAM, hoặc mở tab worker ngầm mới
  let workerTab = originTabs.find(
    (t) =>
      t.id != null &&
      isExactDailyAssignmentsUrl(t.url) &&
      !String(t.url || "").includes("lms_batch=")
  );

  let didReload = false;
  if (!workerTab) {
    workerTab = await chrome.tabs.create({
      url: `${origin}/teacher/assignments?lms_worker=1`,
      active: false,
    });
    didReload = true;
  } else if (workerTab.id != null && workerTab.status !== "loading") {
    // Tab /teacher/assignments mở từ trước khi Reload Extension hoặc bị Chrome Memory Saver ngủ đông -> reload để gắn lại content script
    await chrome.tabs.reload(workerTab.id).catch(() => {});
    didReload = true;
  }

  if (!workerTab || workerTab.id == null) {
    throw new Error("Không mở được tab nền CodeLuma để chấm bài.");
  }

  const tabId = workerTab.id;
  let lastPing = { bridgeAlive: false, ready: false, pathname: "" };

  for (let attempt = 0; attempt < 55; attempt++) {
    await sleep(350);
    const currentTab = await chrome.tabs.get(tabId).catch(() => null);
    if (!currentTab) {
      throw new Error("Tab CodeLuma đã bị đóng trong lúc đang chấm.");
    }

    const currentPath = getUrlPathname(currentTab.url);
    if (isAuthLoginPathname(currentPath)) {
      await chrome.tabs.update(tabId, { active: true }).catch(() => {});
      throw new Error(
        "Bạn chưa đăng nhập CodeLuma — hãy đăng nhập tài khoản Giáo viên trên tab CodeLuma vừa mở rồi bấm chấm lại."
      );
    }
    if (isStudentPathname(currentPath)) {
      await chrome.tabs.update(tabId, { active: true }).catch(() => {});
      throw new Error(
        "Tab CodeLuma đang đăng nhập bằng tài khoản Học viên — hãy đổi sang tài khoản Giáo viên trên tab CodeLuma vừa mở rồi bấm chấm lại."
      );
    }

    lastPing = await pingTabWorkerStatus(tabId);
    if (
      lastPing.ready ||
      (!requireDomWorker &&
        lastPing.bridgeAlive &&
        currentTab.status === "complete")
    ) {
      return tabId;
    }

    if (!didReload && attempt >= 14 && currentTab.status === "complete") {
      didReload = true;
      await chrome.tabs.reload(tabId).catch(() => {});
    }
  }

  // Dự phòng cuối: nếu trình duyệt có chính sách tiết kiệm pin cực đoan khóa cả timer tab ẩn,
  // đánh thức nhanh tab worker để chạy rAF hydration rồi trả tiêu điểm ngay về tab LMS.
  if (lastPing.bridgeAlive && !lastPing.ready) {
    await chrome.tabs.update(tabId, { active: true }).catch(() => {});
    for (let wakeAttempt = 0; wakeAttempt < 10; wakeAttempt++) {
      await sleep(220);
      lastPing = await pingTabWorkerStatus(tabId);
      if (lastPing.ready) {
        if (callerTabId != null) {
          await chrome.tabs.update(callerTabId, { active: true }).catch(() => {});
        }
        return tabId;
      }
    }
    if (callerTabId != null) {
      await chrome.tabs.update(callerTabId, { active: true }).catch(() => {});
    }
  }

  if (!lastPing.bridgeAlive) {
    throw new Error(
      `Không kết nối được tiện ích với tab CodeLuma (${origin}) — hãy kiểm tra mạng hoặc tải lại (F5) trang CodeLuma rồi bấm chấm lại.`
    );
  }

  throw new Error(
    `Trang Chấm bài CodeLuma (${origin}) phản hồi chậm hơn dự kiến — hãy mở hoặc F5 lại tab CodeLuma rồi bấm Chấm lại AI.`
  );
}

async function ensureCodeLumaGradingWorkerTab(options = {}) {
  if (inFlightWorkerTabPromise) {
    return inFlightWorkerTabPromise;
  }
  inFlightWorkerTabPromise = ensureCodeLumaGradingWorkerTabInner(options).finally(
    () => {
      inFlightWorkerTabPromise = null;
    }
  );
  return inFlightWorkerTabPromise;
}

function sendMessageToTabAsync(tabId, message) {
  return new Promise((resolve) => {
    try {
      chrome.tabs.sendMessage(tabId, message, (response) => {
        const errMsg = chrome.runtime.lastError?.message;
        if (errMsg) {
          resolve({ ok: false, transportError: errMsg });
          return;
        }
        resolve(response || { ok: false, transportError: "Empty response" });
      });
    } catch (err) {
      resolve({
        ok: false,
        transportError: err instanceof Error ? err.message : "Send failed",
      });
    }
  });
}

function sendGradeExecToWorkerTab(tabId, payload, forceDomWorker = false) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(
      tabId,
      {
        type: "CODELUMA_EXEC_GRADE",
        payload,
        forceDomWorker,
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

/**
 * Thực thi chấm lẻ 1-Click:
 * 1) Ưu tiên tận dụng ngay bất kỳ tab CodeLuma nào đang mở sẵn (qua API cùng origin
 *    `/api/lms/grade-homework` hoặc DOM worker nếu đang ở `/teacher/assignments`) -> 0 mở tab thừa.
 * 2) Nếu chưa có tab sẵn sàng (hoặc web đang chạy bản trước khi có `/api/lms/grade-homework`),
 *    tự động khởi tạo / đánh thức tab worker `/teacher/assignments?lms_worker=1`.
 */
async function executeSingleHomeworkGrade(payload, callerTabId = null) {
  const tabs = await chrome.tabs.query({ url: CODELUMA_URL_PATTERNS });
  const origin = await resolvePreferredCodeLumaOrigin(tabs);

  const candidateTabs = tabs
    .filter((t) => {
      if (t.id == null || !String(t.url || "").startsWith(origin)) return false;
      const p = getUrlPathname(t.url);
      return !isAuthLoginPathname(p) && !isStudentPathname(p);
    })
    .sort((a, b) => {
      const aExact = isExactDailyAssignmentsUrl(a.url) ? 0 : 1;
      const bExact = isExactDailyAssignmentsUrl(b.url) ? 0 : 1;
      return aExact - bExact;
    });

  for (const tab of candidateTabs) {
    if (tab.id == null) continue;
    const st = await pingTabWorkerStatus(tab.id);
    if (!st.bridgeAlive) continue;

    try {
      const fastRes = await sendGradeExecToWorkerTab(tab.id, payload, false);
      if (fastRes && !fastRes.fallbackNeeded) {
        if (fastRes.catalog) {
          await saveCatalogData(fastRes.catalog);
        }
        if (
          fastRes.authError === "unauthenticated" ||
          fastRes.authError === "forbidden_role"
        ) {
          await chrome.tabs.update(tab.id, { active: true }).catch(() => {});
        }
        return fastRes;
      }
    } catch {
      // Thử tiếp qua luồng worker chuẩn bên dưới
    }
    break;
  }

  const workerTabId = await ensureCodeLumaGradingWorkerTab({
    preferredOrigin: origin,
    callerTabId,
    requireDomWorker: false,
  });
  let res = await sendGradeExecToWorkerTab(workerTabId, payload, false);
  if (res && res.fallbackNeeded) {
    const domWorkerTabId = await ensureCodeLumaGradingWorkerTab({
      preferredOrigin: origin,
      callerTabId,
      requireDomWorker: true,
    });
    res = await sendGradeExecToWorkerTab(domWorkerTabId, payload, true);
  }
  if (res && res.catalog) {
    await saveCatalogData(res.catalog);
  }
  if (
    res &&
    (res.authError === "unauthenticated" || res.authError === "forbidden_role")
  ) {
    await chrome.tabs.update(workerTabId, { active: true }).catch(() => {});
  }
  return res;
}

/** Gọi /api/lms/student-product qua một tab CodeLuma đang đăng nhập (mở tab nền nếu chưa có). */
async function executeStudentProductRequest(payload, callerTabId = null) {
  const tabs = await chrome.tabs.query({ url: CODELUMA_URL_PATTERNS });
  const origin = await resolvePreferredCodeLumaOrigin(tabs);

  let tabId = null;
  for (const tab of tabs) {
    if (tab.id == null || !String(tab.url || "").startsWith(origin)) continue;
    const path = getUrlPathname(tab.url);
    if (isAuthLoginPathname(path) || isStudentPathname(path)) continue;
    if ((await pingTabWorkerStatus(tab.id)).bridgeAlive) {
      tabId = tab.id;
      break;
    }
  }
  if (tabId == null) {
    tabId = await ensureCodeLumaGradingWorkerTab({
      preferredOrigin: origin,
      callerTabId,
    });
  }

  const res = await sendMessageToTabAsync(tabId, {
    type: "CODELUMA_EXEC_STUDENT_PRODUCT",
    payload,
  });
  if (res.transportError) {
    return {
      ok: false,
      error: "Mất kết nối với tab CodeLuma — hãy F5 tab CodeLuma rồi thử lại.",
    };
  }
  if (res.authError) {
    await chrome.tabs.update(tabId, { active: true }).catch(() => {});
  }
  return res;
}

/**
 * Tải ảnh sản phẩm. Link do HỌC VIÊN nhập nên KHÔNG dùng fetchUrlIntoBase64:
 * hàm đó gửi kèm cookie của giáo viên.
 */
async function fetchProductImage(rawUrl) {
  const url = String(rawUrl || "");
  if (!/^https:\/\//i.test(url)) throw new Error("Link ảnh không hợp lệ.");
  const resp = await fetch(url, {
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(20000),
  });
  if (!resp.ok) throw new Error(`Không tải được ảnh (HTTP ${resp.status}).`);
  const mimeType = (resp.headers.get("content-type") || "").split(";")[0].trim();
  if (!mimeType.startsWith("image/")) {
    throw new Error("Link không trỏ thẳng tới file ảnh.");
  }
  const buffer = await resp.arrayBuffer();
  if (buffer.byteLength > MAX_PRODUCT_IMAGE_BYTES) {
    throw new Error("Ảnh nặng quá 10MB.");
  }
  return { contentB64: arrayBufferToBase64(buffer), mimeType };
}

async function openOrFocusCodeLumaPath(targetPath) {
  const tabs = await chrome.tabs.query({ url: CODELUMA_URL_PATTERNS });
  const origin = await resolvePreferredCodeLumaOrigin(tabs);
  const originTabs = tabs.filter(
    (t) => t.id != null && String(t.url || "").startsWith(origin)
  );
  const nonWorkerTabs = originTabs.filter(
    (t) => !String(t.url || "").includes("lms_worker=1")
  );
  const pool = nonWorkerTabs.length > 0 ? nonWorkerTabs : originTabs;

  if (pool.length > 0) {
    const exactDailyTab = pool.find((t) => isExactDailyAssignmentsUrl(t.url));
    const isHwBatchTarget = String(targetPath || "").startsWith(
      "/teacher/assignments?lms_batch="
    );

    // Nếu đang mở sẵn đúng trang /teacher/assignments (không phải tab worker nền) và đã mount sẵn,
    // chỉ cần focus + bắn sự kiện nạp batch ngay trong RAM (0ms, không reload trang -> không mất RAM).
    if (
      isHwBatchTarget &&
      exactDailyTab &&
      exactDailyTab.id != null &&
      !String(exactDailyTab.url || "").includes("lms_worker=1")
    ) {
      const st = await pingTabWorkerStatus(exactDailyTab.id);
      if (st.ready) {
        await chrome.tabs.update(exactDailyTab.id, { active: true });
        if (exactDailyTab.windowId != null) {
          await chrome.windows.update(exactDailyTab.windowId, {
            focused: true,
          });
        }
        await sendMessageToTabAsync(exactDailyTab.id, {
          type: "CODELUMA_NOTIFY_NEW_HW_BATCH",
        });
        return;
      }
    }

    const preferred =
      exactDailyTab ||
      pool.find((t) =>
        String(t.url || "").includes("/teacher/assignments")
      ) ||
      pool[0];
    if (preferred.id != null) {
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
    url: `${origin}${targetPath}`,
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
      await saveCatalogData(message.catalog);
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === "CODELUMA_GET_CATALOG") {
    (async () => {
      let res = await chrome.storage.local.get(CATALOG_KEY);
      let catalog = res[CATALOG_KEY] || null;
      if (
        (!catalog ||
          !Array.isArray(catalog.assignments) ||
          catalog.assignments.length === 0) &&
        message.autoWarm
      ) {
        try {
          const tabs = await chrome.tabs.query({ url: CODELUMA_URL_PATTERNS });
          const origin = await resolvePreferredCodeLumaOrigin(tabs);
          let synced = false;
          for (const tab of tabs) {
            if (tab.id != null && String(tab.url || "").startsWith(origin)) {
              const directCat = await sendMessageToTabAsync(tab.id, {
                type: "CODELUMA_FETCH_CATALOG_DIRECT",
              });
              if (directCat && directCat.ok && directCat.catalog) {
                catalog = await saveCatalogData(directCat.catalog);
                synced = true;
                break;
              }
            }
          }
          if (!synced) {
            await ensureCodeLumaGradingWorkerTab({
              preferredOrigin: origin,
              callerTabId: sender?.tab?.id ?? null,
            });
            await sleep(400);
            res = await chrome.storage.local.get(CATALOG_KEY);
            catalog = res[CATALOG_KEY] || null;
          }
        } catch {
          // Không chặn hiển thị thanh công cụ nếu chưa mở CodeLuma
        }
      }
      sendResponse({ ok: true, catalog });
    })();
    return true;
  }

  // ---------- 4. Tải file bài nộp vào RAM & Chấm bài tập Mark Submission ----------
  if (message.type === "CODELUMA_WARM_AI") {
    (async () => {
      try {
        const tabs = await chrome.tabs.query({ url: CODELUMA_URL_PATTERNS });
        const origin = await resolvePreferredCodeLumaOrigin(tabs);
        await fetch(`${origin}/api/ai-warmup`, {
          method: "GET",
          cache: "no-store",
        }).catch(() => {});
      } catch {
        // Bỏ qua lỗi mạng nền
      }
      sendResponse({ ok: true });
    })();
    return true;
  }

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

  if (
    message.type === "CODELUMA_GET_STUDENT_PRODUCT" ||
    message.type === "CODELUMA_FETCH_PRODUCT_IMAGE" ||
    message.type === "CODELUMA_GET_CHECKPOINT_THUMBNAIL"
  ) {
    if (!isTrustedLmsSender(sender)) {
      sendResponse({ ok: false, error: "Nguồn gọi không hợp lệ." });
      return false;
    }
    (async () => {
      try {
        if (message.type === "CODELUMA_FETCH_PRODUCT_IMAGE") {
          sendResponse({ ok: true, ...(await fetchProductImage(message.url)) });
          return;
        }
        if (message.type === "CODELUMA_GET_CHECKPOINT_THUMBNAIL") {
          const logo = await fetch(
            chrome.runtime.getURL("icons/mindx-og-logo.png")
          );
          sendResponse({
            ok: true,
            contentB64: arrayBufferToBase64(await logo.arrayBuffer()),
            mimeType: "image/png",
          });
          return;
        }
        sendResponse(
          await withServiceWorkerKeepAlive(() =>
            executeStudentProductRequest(
              message.payload || {},
              sender?.tab?.id ?? null
            )
          )
        );
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Không lấy được dữ liệu.",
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
        const res = await withServiceWorkerKeepAlive(() =>
          executeSingleHomeworkGrade(
            message.payload || {},
            sender?.tab?.id ?? null
          )
        );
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
