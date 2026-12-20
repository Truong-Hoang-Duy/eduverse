/**
 * Chạy ở MAIN world (document_start) trên trang CodeLuma để gỡ nghẽn hydration
 * khi Extension mở tab ngầm `/teacher/assignments?lms_worker=1` (`active: false`).
 *
 * Nguyên nhân gốc:
 * Next.js 15 + React 19 Streaming SSR (`loading.tsx` Suspense) dùng `requestAnimationFrame`
 * trong script inline `$RC` / `$RV` và `_reactRetry` để hoán đổi `<div hidden id="S:0">`
 * vào DOM. Trên Chrome, tab mở ngầm (`document.visibilityState === "hidden"`) bị tạm dừng
 * hoàn toàn `requestAnimationFrame`, khiến `<LmsHomeworkQueuePanel>` không bao giờ mount
 * nếu người dùng không bấm mở tab đó.
 *
 * Giải pháp an toàn & 0 tốn CPU:
 * Chỉ khi tab đang ẩn VÀ đang ở đúng `/teacher/assignments` (trước khi worker báo `ready`
 * + 1.5s ổn định), bổ sung fallback `setTimeout(16ms)` song song với `requestAnimationFrame`
 * (đảm bảo mỗi callback chỉ chạy đúng 1 lần). Không ảnh hưởng `/room-3d` hay bất kỳ trang nào khác.
 */
(function initCodeLumaHiddenWorkerUnblock() {
  if (window.__codelumaHiddenWorkerUnblockInstalled) return;
  window.__codelumaHiddenWorkerUnblockInstalled = true;

  if (
    typeof window.requestAnimationFrame !== "function" ||
    typeof window.cancelAnimationFrame !== "function"
  ) {
    return;
  }

  const nativeRAF = window.requestAnimationFrame.bind(window);
  const nativeCAF = window.cancelAnimationFrame.bind(window);
  const fallbackTimers = new Map();
  let workerReadySince = 0;

  function isAssignmentsWorkerContext() {
    try {
      const path = String(window.location.pathname || "").replace(/\/+$/, "");
      return (
        path === "/teacher/assignments" ||
        String(window.location.search || "").includes("lms_worker=1")
      );
    } catch {
      return false;
    }
  }

  function shouldUnblockHiddenWorker() {
    if (document.visibilityState !== "hidden") return false;
    if (!isAssignmentsWorkerContext()) return false;

    const isReady =
      document.documentElement?.dataset?.codelumaGradingWorker === "ready";
    if (!isReady) {
      workerReadySince = 0;
      return true;
    }
    if (workerReadySince === 0) {
      workerReadySince = Date.now();
    }
    return Date.now() - workerReadySince < 1500;
  }

  window.requestAnimationFrame = function patchedRequestAnimationFrame(
    callback
  ) {
    if (typeof callback !== "function" || !shouldUnblockHiddenWorker()) {
      return nativeRAF(callback);
    }

    let settled = false;
    let rafId = 0;

    const timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      if (rafId) {
        fallbackTimers.delete(rafId);
        try {
          nativeCAF(rafId);
        } catch {
          // Bỏ qua nếu frame đã đóng
        }
      }
      callback(performance.now());
    }, 16);

    rafId = nativeRAF((ts) => {
      if (settled) return;
      settled = true;
      fallbackTimers.delete(rafId);
      window.clearTimeout(timerId);
      callback(ts);
    });

    fallbackTimers.set(rafId, timerId);
    return rafId;
  };

  window.cancelAnimationFrame = function patchedCancelAnimationFrame(handle) {
    const timerId = fallbackTimers.get(handle);
    if (timerId !== undefined) {
      fallbackTimers.delete(handle);
      window.clearTimeout(timerId);
    }
    return nativeCAF(handle);
  };
})();
