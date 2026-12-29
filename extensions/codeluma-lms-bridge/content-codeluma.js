/**
 * Content script chạy trên trang CodeLuma (codeluma.vercel.app / localhost:3000).
 * Cầu nối 2 chiều giữa giao diện CodeLuma (window.postMessage / same-origin API) và background.js:
 * - Đẩy nhận xét buổi học & kéo danh sách lớp Dạy thay / Tạo lớp Buổi 1.
 * - Đồng bộ danh mục Đề bài, nhận gói bài nộp hàng loạt từ LMS, đẩy điểm về LMS,
 *   và tiếp nhận yêu cầu chấm ngầm 1-Click trực tiếp từ popup Mark Submission trên LMS.
 */

(function initCodeLumaBridge() {
  const BRIDGE_VERSION = "1.5.0";

  // Đánh dấu cho web CodeLuma biết Extension đã được cài sẵn
  document.documentElement.dataset.codelumaLmsBridge = BRIDGE_VERSION;
  window.dispatchEvent(
    new CustomEvent("codeluma-lms-bridge-ready", {
      detail: { version: BRIDGE_VERSION },
    })
  );

  async function tryDirectSameOriginGrade(payload) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 68000);
    try {
      const resp = await fetch("/api/lms/grade-homework", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload || {}),
        signal: controller.signal,
      });

      if (resp.redirected && String(resp.url || "").includes("/login")) {
        return {
          handled: true,
          result: {
            ok: false,
            authError: "unauthenticated",
            error:
              "Bạn chưa đăng nhập CodeLuma — hãy đăng nhập tài khoản Giáo viên trên tab CodeLuma rồi bấm chấm lại.",
          },
        };
      }

      if (resp.status === 404) {
        return { handled: false };
      }

      const data = await resp.json().catch(() => null);
      if (data && typeof data === "object" && typeof data.ok === "boolean") {
        if (data.catalog) {
          chrome.runtime.sendMessage(
            {
              type: "CODELUMA_SYNC_CATALOG",
              catalog: data.catalog,
            },
            () => {}
          );
        }
        return { handled: true, result: data };
      }

      if (!resp.ok) {
        return {
          handled: true,
          result: {
            ok: false,
            error:
              resp.status === 504
                ? "Máy chủ AI đang khởi động lại nên quá thời gian chờ (HTTP 504) — hãy bấm Chấm lại AI sau vài giây."
                : `Máy chủ CodeLuma trả lỗi HTTP ${resp.status} khi chấm bài.`,
          },
        };
      }

      return { handled: false };
    } catch (err) {
      if (err && typeof err === "object" && err.name === "AbortError") {
        return {
          handled: true,
          result: {
            ok: false,
            error:
              "Quá thời gian chờ AI chấm bài (68s) — hãy thử bấm chấm lại.",
          },
        };
      }
      return { handled: false };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /** Đọc sản phẩm cuối khóa (hoặc bình luận AI) của 1 học viên cho nút "Điền sản phẩm". */
  async function fetchStudentProduct(payload) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 62000);
    try {
      const resp = await fetch("/api/lms/student-product", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (resp.status === 404) {
        return {
          ok: false,
          error:
            "Bản CodeLuma đang mở chưa hỗ trợ Điền sản phẩm — cần cập nhật (deploy) web trước.",
        };
      }
      const data = await resp.json().catch(() => null);
      if (data && typeof data.ok === "boolean") return data;
      return {
        ok: false,
        error: `CodeLuma trả lỗi HTTP ${resp.status} khi đọc sản phẩm.`,
      };
    } catch (err) {
      return {
        ok: false,
        error:
          err?.name === "AbortError"
            ? "CodeLuma phản hồi quá lâu — hãy thử lại."
            : "Không kết nối được CodeLuma — hãy kiểm tra mạng rồi thử lại.",
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function execDomWorkerGrade(payload, sendResponse) {
    const ready =
      document.documentElement.dataset.codelumaGradingWorker === "ready";
    if (!ready) {
      sendResponse({
        ok: false,
        fallbackNeeded: true,
        error: "Trang Chấm bài CodeLuma chưa sẵn sàng.",
      });
      return;
    }

    const requestId = `exec-grade-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let settled = false;

    function finish(result) {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onWorkerReply);
      clearTimeout(timer);
      sendResponse(result);
    }

    function onWorkerReply(event) {
      if (event.source !== window) return;
      const data = event.data;
      if (
        !data ||
        data.source !== "codeluma-app" ||
        data.type !== "EXEC_SINGLE_HOMEWORK_GRADE_RESULT" ||
        data.requestId !== requestId
      ) {
        return;
      }
      finish(
        data.result || {
          ok: false,
          error: "Không nhận được kết quả từ AI.",
        }
      );
    }

    window.addEventListener("message", onWorkerReply);
    // AI chấm bài trên Render có thể cần tới 65s nếu vừa cold-start
    const timer = setTimeout(() => {
      finish({
        ok: false,
        error: "Quá thời gian chờ AI chấm bài (70s) — hãy thử bấm chấm lại.",
      });
    }, 70000);

    window.postMessage(
      {
        source: "codeluma-lms-bridge",
        type: "EXEC_SINGLE_HOMEWORK_GRADE",
        requestId,
        payload: payload || {},
      },
      "*"
    );
  }

  // 1. Lắng nghe yêu cầu từ background.js (dùng cho chấm ngầm 1-Click từ popup LMS)
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message !== "object") return false;

    if (message.type === "CODELUMA_PING_WORKER") {
      const ready =
        document.documentElement.dataset.codelumaGradingWorker === "ready";
      sendResponse({
        ok: true,
        bridgeAlive: true,
        ready,
        pathname: window.location.pathname || "",
        version: BRIDGE_VERSION,
      });
      return false;
    }

    if (message.type === "CODELUMA_NOTIFY_NEW_HW_BATCH") {
      window.dispatchEvent(
        new CustomEvent("codeluma-lms-hw-batch-available", {
          detail: { batchId: message.batchId || "" },
        })
      );
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === "CODELUMA_FETCH_CATALOG_DIRECT") {
      (async () => {
        try {
          const resp = await fetch("/api/lms/grade-homework", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
          });
          if (resp.status === 404) {
            sendResponse({ ok: false, fallbackNeeded: true });
            return;
          }
          const data = await resp.json().catch(() => null);
          if (!data || typeof data !== "object") {
            sendResponse({ ok: false, fallbackNeeded: true });
            return;
          }
          if (data.ok && data.catalog) {
            chrome.runtime.sendMessage(
              {
                type: "CODELUMA_SYNC_CATALOG",
                catalog: data.catalog,
              },
              () => {}
            );
          }
          sendResponse(data);
        } catch {
          sendResponse({ ok: false, fallbackNeeded: true });
        }
      })();
      return true;
    }

    if (message.type === "CODELUMA_EXEC_STUDENT_PRODUCT") {
      fetchStudentProduct(message.payload || {}).then(sendResponse);
      return true;
    }

    if (message.type === "CODELUMA_EXEC_GRADE") {
      (async () => {
        // Ưu tiên gọi thẳng API cùng origin (/api/lms/grade-homework) để không phụ thuộc
        // React <Suspense> hydration và chạy được ngay trên mọi tab CodeLuma đang mở.
        if (!message.forceDomWorker) {
          const direct = await tryDirectSameOriginGrade(message.payload || {});
          if (direct.handled) {
            sendResponse(direct.result);
            return;
          }
        }
        // Fallback tương thích 100% với bản web chưa có route /api/lms/grade-homework
        execDomWorkerGrade(message.payload || {}, sendResponse);
      })();
      return true;
    }

    return false;
  });

  // 2. Lắng nghe yêu cầu từ web CodeLuma chuyển về background.js
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.source !== "codeluma-app") return;

    if (data.type === "PING") {
      window.postMessage(
        {
          source: "codeluma-lms-bridge",
          type: "PONG",
          requestId: data.requestId,
          version: BRIDGE_VERSION,
        },
        "*"
      );
      return;
    }

    if (data.type === "PUSH_TO_LMS") {
      chrome.runtime.sendMessage(
        {
          type: "CODELUMA_PUSH_REVIEWS",
          payload: data.payload,
          replaceAll: Boolean(data.replaceAll),
          focusLmsTab: Boolean(data.focusLmsTab),
        },
        (response) => {
          const runtimeError = chrome.runtime.lastError?.message;
          window.postMessage(
            {
              source: "codeluma-lms-bridge",
              type: "PUSH_RESULT",
              requestId: data.requestId,
              ok: Boolean(!runtimeError && response?.ok),
              count: response?.count ?? 0,
              focusedTab: Boolean(response?.focusedTab),
              error: runtimeError || response?.error || "",
            },
            "*"
          );
        }
      );
      return;
    }

    if (data.type === "GET_LMS_ROSTER") {
      chrome.runtime.sendMessage({ type: "CODELUMA_GET_ROSTER" }, (response) => {
        const runtimeError = chrome.runtime.lastError?.message;
        window.postMessage(
          {
            source: "codeluma-lms-bridge",
            type: "LMS_ROSTER_RESULT",
            requestId: data.requestId,
            ok: Boolean(!runtimeError && response?.ok),
            roster: response?.roster || null,
            error: runtimeError || response?.error || "",
          },
          "*"
        );
      });
      return;
    }

    if (data.type === "CLEAR_LMS_ROSTER") {
      chrome.runtime.sendMessage({ type: "CODELUMA_CLEAR_ROSTER" }, () => {});
      return;
    }

    if (data.type === "SYNC_ASSIGNMENT_CATALOG") {
      chrome.runtime.sendMessage(
        {
          type: "CODELUMA_SYNC_CATALOG",
          catalog: data.catalog || {},
        },
        () => {}
      );
      return;
    }

    if (data.type === "GET_LMS_HW_BATCH") {
      chrome.runtime.sendMessage(
        { type: "CODELUMA_GET_HW_BATCH" },
        (response) => {
          const runtimeError = chrome.runtime.lastError?.message;
          window.postMessage(
            {
              source: "codeluma-lms-bridge",
              type: "LMS_HW_BATCH_RESULT",
              requestId: data.requestId,
              ok: Boolean(!runtimeError && response?.ok),
              batch: response?.batch || null,
              error: runtimeError || response?.error || "",
            },
            "*"
          );
        }
      );
      return;
    }

    if (data.type === "CLEAR_LMS_HW_BATCH") {
      chrome.runtime.sendMessage({ type: "CODELUMA_CLEAR_HW_BATCH" }, () => {});
      return;
    }

    if (data.type === "PUSH_LMS_HW_RESULTS") {
      chrome.runtime.sendMessage(
        {
          type: "CODELUMA_PUSH_HW_RESULTS",
          payload: data.payload || {},
          replaceAll: data.replaceAll !== false,
          focusLmsTab: Boolean(data.focusLmsTab),
        },
        (response) => {
          const runtimeError = chrome.runtime.lastError?.message;
          window.postMessage(
            {
              source: "codeluma-lms-bridge",
              type: "PUSH_LMS_HW_RESULTS_DONE",
              requestId: data.requestId,
              ok: Boolean(!runtimeError && response?.ok),
              count: response?.count ?? 0,
              focusedTab: Boolean(response?.focusedTab),
              error: runtimeError || response?.error || "",
            },
            "*"
          );
        }
      );
      return;
    }

    if (data.type === "CLEAR_LMS_HW_RESULTS") {
      chrome.runtime.sendMessage(
        { type: "CODELUMA_CLEAR_HW_RESULTS" },
        () => {}
      );
    }
  });
})();
