/**
 * Content script chạy trên trang CodeLuma (codeluma.vercel.app / localhost:3000).
 * Cầu nối 2 chiều giữa giao diện CodeLuma (window.postMessage) và background.js:
 * - Đẩy nhận xét buổi học & kéo danh sách lớp Dạy thay / Tạo lớp Buổi 1.
 * - Đồng bộ danh mục Đề bài, nhận gói bài nộp hàng loạt từ LMS, đẩy điểm về LMS,
 *   và tiếp nhận yêu cầu chấm ngầm 1-Click trực tiếp từ popup Mark Submission trên LMS.
 */

(function initCodeLumaBridge() {
  const BRIDGE_VERSION = "1.4.1";

  // Đánh dấu cho web CodeLuma biết Extension đã được cài sẵn
  document.documentElement.dataset.codelumaLmsBridge = BRIDGE_VERSION;
  window.dispatchEvent(
    new CustomEvent("codeluma-lms-bridge-ready", {
      detail: { version: BRIDGE_VERSION },
    })
  );

  // 1. Lắng nghe yêu cầu từ background.js (dùng cho chấm ngầm 1-Click từ popup LMS)
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message !== "object") return false;

    if (message.type === "CODELUMA_PING_WORKER") {
      const ready =
        document.documentElement.dataset.codelumaGradingWorker === "ready";
      sendResponse({ ok: true, ready, version: BRIDGE_VERSION });
      return false;
    }

    if (message.type === "CODELUMA_EXEC_GRADE") {
      const ready =
        document.documentElement.dataset.codelumaGradingWorker === "ready";
      if (!ready) {
        sendResponse({
          ok: false,
          error: "Trang Chấm bài CodeLuma chưa sẵn sàng.",
        });
        return false;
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
          payload: message.payload || {},
        },
        "*"
      );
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
