import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Be Vietnam Pro: sans-serif hiện đại, thiết kế riêng cho dấu tiếng Việt nên
// các dấu (ắ, ệ, ỡ...) cân đối, không bị chồng lên chữ như font Latin thường.
// Tải trực tiếp từ source local để 100% offline, loại bỏ triệt để lỗi mạng/Turbopack.
const beVietnamPro = localFont({
  src: [
    {
      path: "./fonts/BeVietnamPro-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/BeVietnamPro-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/BeVietnamPro-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/BeVietnamPro-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

// Mono dùng cho mã lớp/mã khóa
const geistMono = localFont({
  src: "./fonts/GeistMono-Variable.ttf",
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CodeLuma",
  description: "Dashboard quản lý học viên cho lớp học lập trình",
};

// Chạy TRƯỚC khi paint để tránh nháy trắng khi đang ở chế độ tối.
//
// `/showcase` (trang phụ huynh) cố tình KHÔNG ăn theo `prefers-color-scheme`:
// phụ huynh mở link lần đầu giữa buổi lễ, điện thoại để chế độ tối là trang
// "Bảng vàng" ra tối om trong khi bản sắc của nó là giấy khen nền ngà (user
// chốt 2026-09-04). Chỉ vào tối khi người xem TỰ bấm nút đổi (lưu 'theme').
const THEME_SCRIPT = `
try {
  var t = localStorage.getItem('theme');
  var showcase = location.pathname.indexOf('/showcase') === 0;
  if (t === 'dark' || (!t && !showcase && matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
} catch (e) {}
`;

// Gỡ nghẽn React 19 Streaming Suspense ($RC/$RV dùng requestAnimationFrame) khi Chrome Extension
// mở tab ngầm /teacher/assignments?lms_worker=1 (active: false -> visibilityState === 'hidden'),
// giúp kể cả Extension v1.4.0/v1.4.1 chưa kịp Reload trên máy GV vẫn hydrate worker tức thì.
// Tự ngắt sau 1.5s kể từ khi worker báo ready (0% CPU nền, không ảnh hưởng /room-3d).
const HIDDEN_WORKER_RAF_SCRIPT = `
try {
  if (!window.__codelumaHiddenWorkerUnblockInstalled && typeof window.requestAnimationFrame === 'function' && typeof window.cancelAnimationFrame === 'function') {
    window.__codelumaHiddenWorkerUnblockInstalled = true;
    var _nRAF = window.requestAnimationFrame.bind(window);
    var _nCAF = window.cancelAnimationFrame.bind(window);
    var _timers = new Map();
    var _readyAt = 0;
    var _needFallback = function () {
      if (document.visibilityState !== 'hidden') return false;
      var p = String(location.pathname || '');
      if (p.indexOf('/teacher/assignments') !== 0 && String(location.search || '').indexOf('lms_worker=1') === -1) return false;
      if (document.documentElement.dataset.codelumaGradingWorker !== 'ready') { _readyAt = 0; return true; }
      if (!_readyAt) _readyAt = Date.now();
      return Date.now() - _readyAt < 1500;
    };
    window.requestAnimationFrame = function (cb) {
      if (typeof cb !== 'function' || !_needFallback()) return _nRAF(cb);
      var done = false, rid = 0;
      var tid = window.setTimeout(function () {
        if (done) return;
        done = true;
        if (rid) { _timers.delete(rid); try { _nCAF(rid); } catch (e) {} }
        cb(performance.now());
      }, 16);
      rid = _nRAF(function (ts) {
        if (done) return;
        done = true;
        _timers.delete(rid);
        window.clearTimeout(tid);
        cb(ts);
      });
      _timers.set(rid, tid);
      return rid;
    };
    window.cancelAnimationFrame = function (h) {
      var tid = _timers.get(h);
      if (tid !== undefined) { _timers.delete(h); window.clearTimeout(tid); }
      return _nCAF(h);
    };
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: script theme bên dưới (và các extension như
    // Grammarly) sửa attribute của <html> trước khi React hydrate.
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: HIDDEN_WORKER_RAF_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
