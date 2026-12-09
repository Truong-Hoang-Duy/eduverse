"use client";

import {
  CheckCircle2,
  Code2,
  FileCode2,
  FilePlus2,
  FileText,
  FolderOpen,
  GitBranch,
  Globe,
  Play,
  RotateCcw,
  Share2,
  Terminal as TerminalIcon,
  Trophy,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { classroomAudio } from "@/lib/classroom3d/audio";
import {
  createStarterDronePyCode,
  parseCodedDroneFlightPlan,
} from "@/lib/classroom3d/pedagogy-upgrades";
import {
  IDE_CHALLENGES,
  type IdeFile,
  type IdeLanguage,
  type TerminalLine,
  buildSandboxedPreviewHtml,
  createStarterIdeFiles,
  detectLanguageFromFilename,
  runMiniPython,
  runTerminalCommand,
} from "@/lib/classroom3d/vscode-sandbox";
import type { CourseTrackKey } from "@/lib/course-theme";

type IdeThemeId = "dark_plus" | "dracula" | "night_owl";

const IDE_THEMES: Record<
  IdeThemeId,
  {
    label: string;
    bg: string;
    sidebar: string;
    activity: string;
    tabActive: string;
    status: string;
    border: string;
  }
> = {
  dark_plus: {
    label: "Dark+ (VS Code)",
    bg: "#1E1E1E",
    sidebar: "#252526",
    activity: "#333333",
    tabActive: "#1E1E1E",
    status: "#007ACC",
    border: "#3C3C3C",
  },
  dracula: {
    label: "Dracula",
    bg: "#282A36",
    sidebar: "#21222C",
    activity: "#191A21",
    tabActive: "#282A36",
    status: "#6272A4",
    border: "#44475A",
  },
  night_owl: {
    label: "Night Owl",
    bg: "#011627",
    sidebar: "#01111D",
    activity: "#010E17",
    tabActive: "#011627",
    status: "#5346E3",
    border: "#1D3B53",
  },
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Tô màu cú pháp VS Code gọn nhẹ, 0 dependency, an toàn tuyệt đối (escape HTML trước). */
function highlightCodeHtml(code: string, lang: IdeLanguage): string {
  const escaped = escapeHtml(code);
  if (lang === "markdown") {
    return escaped
      .replace(/^(#{1,3}\s.*)$/gm, '<span style="color:#569CD6;font-weight:700">$1</span>')
      .replace(/`([^`]+)`/g, '<span style="color:#CE9178">`$1`</span>');
  }

  if (lang === "python") {
    return escaped.replace(
      /(#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(def|for|in|range|if|elif|else|while|return|print|True|False|and|or|not|pass|import|from)\b|\b(\d+(?:\.\d+)?)\b/g,
      (match, comment, str, kw, num) => {
        if (comment) return `<span style="color:#6A9955">${comment}</span>`;
        if (str) return `<span style="color:#CE9178">${str}</span>`;
        if (kw) return `<span style="color:#C586C0;font-weight:600">${kw}</span>`;
        if (num) return `<span style="color:#B5CEA8">${num}</span>`;
        return match;
      }
    );
  }

  if (lang === "javascript") {
    return escaped.replace(
      /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|true|false|new|console|Math|document|window)\b|\b(\d+(?:\.\d+)?)\b/g,
      (match, comment, str, kw, num) => {
        if (comment) return `<span style="color:#6A9955">${comment}</span>`;
        if (str) return `<span style="color:#CE9178">${str}</span>`;
        if (kw) return `<span style="color:#569CD6;font-weight:600">${kw}</span>`;
        if (num) return `<span style="color:#B5CEA8">${num}</span>`;
        return match;
      }
    );
  }

  // HTML
  return escaped.replace(
    /(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?[a-zA-Z0-9-]+)|(\/?&gt;)|("(?:[^"\\]|\\.)*")/g,
    (match, comment, tagOpen, tagClose, str) => {
      if (comment) return `<span style="color:#6A9955">${comment}</span>`;
      if (tagOpen) return `<span style="color:#569CD6">${tagOpen}</span>`;
      if (tagClose) return `<span style="color:#808080">${tagClose}</span>`;
      if (str) return `<span style="color:#CE9178">${str}</span>`;
      return match;
    }
  );
}

function fileBadgeColor(lang: IdeLanguage): string {
  if (lang === "python") return "text-amber-300";
  if (lang === "javascript") return "text-yellow-300";
  if (lang === "html") return "text-orange-400";
  return "text-sky-300";
}

export function VSCodeIdeDialog({
  open,
  classId,
  classCode,
  courseName,
  trackKey,
  studentName,
  deskLabel,
  onClose,
  onShareResult,
  onChallengeCompleted,
  onLaunchDroneShow,
}: {
  open: boolean;
  classId: string;
  classCode: string;
  courseName: string;
  trackKey: CourseTrackKey;
  studentName: string;
  deskLabel: string;
  onClose: () => void;
  onShareResult: (fileName: string) => void;
  onChallengeCompleted: (challengeTitle: string) => void;
  onLaunchDroneShow?: (code: string) => void;
}) {
  const storageKey = `codeluma_vscode_files_${classId}`;

  const starterFiles = useMemo(
    () =>
      createStarterIdeFiles({
        studentName,
        classCode,
        courseName,
        trackKey,
      }),
    [classCode, courseName, studentName, trackKey]
  );

  const [files, setFiles] = useState<IdeFile[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as IdeFile[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            if (!parsed.some((f) => f.name === "drone_3d.py")) {
              return [
                ...parsed,
                {
                  id: "drone-3d-py",
                  name: "drone_3d.py",
                  language: "python",
                  content: createStarterDronePyCode(studentName, classCode),
                },
              ];
            }
            return parsed;
          }
        }
      } catch {
        // ignore storage parse error
      }
    }
    return starterFiles;
  });

  const [activeFileId, setActiveFileId] = useState<string>(
    () => files[0]?.id ?? starterFiles[0].id
  );
  const [sidebarTab, setSidebarTab] = useState<"explorer" | "challenges">("explorer");
  const [themeId, setThemeId] = useState<IdeThemeId>("dark_plus");
  const [showTerminal, setShowTerminal] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [creatingFile, setCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [terminalInput, setTerminalInput] = useState("");
  const [completedChallenges, setCompletedChallenges] = useState<string[]>([]);
  const [lastPyStdout, setLastPyStdout] = useState<string[]>([]);

  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>(() => [
    {
      id: "init-1",
      kind: "info",
      text: `✦ CodeLuma VS Code Sandbox — Lớp ${classCode} (${deskLabel})`,
    },
    {
      id: "init-2",
      kind: "info",
      text: "Bấm ▶ Chạy (hoặc Ctrl+Enter) để chạy code, hoặc gõ 'neofetch' / 'help' bên dưới!",
    },
  ]);

  const [previewDoc, setPreviewDoc] = useState<string>("");
  const [previewRunKey, setPreviewRunKey] = useState(0);
  const runTokenRef = useRef<string>("tok-init");
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const activeFile = files.find((f) => f.id === activeFileId) ?? files[0];
  const theme = IDE_THEMES[themeId];

  const appendTerminal = useCallback(
    (entries: Omit<TerminalLine, "id">[]) => {
      const now = Date.now();
      setTerminalLines((prev) => [
        ...prev.slice(-80),
        ...entries.map((e, i) => ({ ...e, id: `${now}-${i}-${Math.random()}` })),
      ]);
    },
    []
  );

  // Lưu file tự động vào localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(files));
    } catch {
      // ignore
    }
  }, [files, storageKey]);

  // Cuộn cuối Terminal tự động
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalLines]);

  // Nhận console.log từ iframe Preview cô lập (sandbox="allow-scripts")
  useEffect(() => {
    if (!open) return undefined;
    const onMessage = (e: MessageEvent) => {
      const data = e.data as
        | { source?: string; token?: string; kind?: string; text?: string }
        | null;
      if (
        !data ||
        data.source !== "codeluma-ide" ||
        data.token !== runTokenRef.current ||
        typeof data.text !== "string"
      ) {
        return;
      }
      appendTerminal([
        {
          kind: data.kind === "stderr" ? "stderr" : "stdout",
          text: data.text,
        },
      ]);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [appendTerminal, open]);

  // Tự kiểm tra các Thử thách vui khi học viên chạy code
  const evaluateChallenges = useCallback(
    (curFiles: IdeFile[], pyOut: string[]) => {
      for (const ch of IDE_CHALLENGES) {
        if (!completedChallenges.includes(ch.id) && ch.check(curFiles, pyOut)) {
          setCompletedChallenges((prev) => [...prev, ch.id]);
          classroomAudio.play("quiz_win");
          appendTerminal([
            {
              kind: "success",
              text: `🏆 Hoàn thành thử thách: "${ch.title}"!`,
            },
          ]);
          onChallengeCompleted(ch.title);
        }
      }
    },
    [appendTerminal, completedChallenges, onChallengeCompleted]
  );

  const runFile = useCallback(
    (targetFile: IdeFile) => {
      const t0 = performance.now();
      setShowTerminal(true);

      if (targetFile.language === "python") {
        appendTerminal([{ kind: "cmd", text: `$ python ${targetFile.name}` }]);
        const res = runMiniPython(targetFile.content);
        const ms = Math.max(1, Math.round(performance.now() - t0));
        const nextLines: Omit<TerminalLine, "id">[] = res.stdout.map((line) => ({
          kind: "stdout",
          text: line,
        }));
        if (res.error) {
          nextLines.push({ kind: "stderr", text: `❌ ${res.error}` });
          classroomAudio.play("quiz_wrong");
        } else {
          nextLines.push({
            kind: "success",
            text: `✓ Chạy xong trong ${ms}ms (${res.stdout.length} dòng output)`,
          });
          classroomAudio.play("gem_pickup");
        }
        appendTerminal(nextLines);
        setLastPyStdout(res.stdout);
        evaluateChallenges(files, res.stdout);
        return;
      }

      if (targetFile.language === "html" || targetFile.language === "javascript") {
        const token = `tok-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        runTokenRef.current = token;
        setShowPreview(true);
        setPreviewDoc(buildSandboxedPreviewHtml(targetFile, token));
        setPreviewRunKey((k) => k + 1);
        appendTerminal([
          {
            kind: "cmd",
            text:
              targetFile.language === "javascript"
                ? `$ node ${targetFile.name}`
                : `$ live-server ${targetFile.name}`,
          },
          {
            kind: "success",
            text: `✓ Đã cập nhật khung Live Preview (${targetFile.name})`,
          },
        ]);
        classroomAudio.play("gem_pickup");
        evaluateChallenges(files, lastPyStdout);
        return;
      }

      appendTerminal([
        { kind: "info", text: `📄 Đang xem tài liệu ${targetFile.name}` },
      ]);
    },
    [appendTerminal, evaluateChallenges, files, lastPyStdout]
  );

  // Tự nạp Live Preview lần đầu khi mở IDE với file HTML
  useEffect(() => {
    if (!open || !activeFile) return;
    if (activeFile.language === "html" && !previewDoc) {
      const token = `tok-init-${Date.now()}`;
      runTokenRef.current = token;
      setPreviewDoc(buildSandboxedPreviewHtml(activeFile, token));
      setPreviewRunKey((k) => k + 1);
    }
  }, [activeFile, open, previewDoc]);

  if (!open || !activeFile) return null;

  const lineCount = activeFile.content.split("\n").length;
  const highlightedHtml = highlightCodeHtml(
    `${activeFile.content}\n`,
    activeFile.language
  );

  const updateActiveContent = (nextContent: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === activeFile.id ? { ...f, content: nextContent } : f
      )
    );
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+Enter hoặc Cmd+Enter → Chạy code ngay!
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      runFile(activeFile);
      return;
    }
    // Tab → chèn 2 dấu cách chuẩn VS Code
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next =
        activeFile.content.slice(0, start) +
        "  " +
        activeFile.content.slice(end);
      updateActiveContent(next);
      window.requestAnimationFrame(() => {
        el.selectionStart = start + 2;
        el.selectionEnd = start + 2;
      });
      return;
    }
    // Âm thanh gõ phím cơ siêu êm khi gõ ký tự thật
    if (e.key.length === 1) {
      classroomAudio.play("key_tap");
    }
  };

  const updateCursor = (el: HTMLTextAreaElement) => {
    const before = el.value.slice(0, el.selectionStart);
    const lines = before.split("\n");
    setCursorPos({
      line: lines.length,
      col: (lines[lines.length - 1]?.length ?? 0) + 1,
    });
  };

  const handleCreateFile = () => {
    const cleaned = newFileName.trim().replace(/[^a-zA-Z0-9._-]/g, "");
    if (!cleaned) {
      setCreatingFile(false);
      return;
    }
    const finalName = cleaned.includes(".") ? cleaned : `${cleaned}.py`;
    const lang = detectLanguageFromFilename(finalName);
    const created: IdeFile = {
      id: `file-${Date.now()}`,
      name: finalName,
      language: lang,
      content:
        lang === "python"
          ? `# Tệp mới ${finalName}\nprint("Xin chào từ ${finalName}!")\n`
          : lang === "javascript"
            ? `// Tệp mới ${finalName}\nconsole.log("Xin chào từ ${finalName}!");\n`
            : `<!DOCTYPE html>\n<html><body style="background:#1e1b4b;color:#fff;font-family:sans-serif;padding:20px">\n  <h1>Xin chào từ ${finalName}!</h1>\n</body></html>`,
    };
    setFiles((prev) => [...prev, created]);
    setActiveFileId(created.id);
    setNewFileName("");
    setCreatingFile(false);
  };

  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = terminalInput.trim();
    if (!raw) return;
    setTerminalInput("");
    appendTerminal([{ kind: "cmd", text: `$ ${raw}` }]);

    const result = runTerminalCommand(raw, {
      studentName,
      classCode,
      courseName,
      files,
    });
    if (result.action === "clear") {
      setTerminalLines([]);
      return;
    }
    if (result.action === "run") {
      const target =
        files.find((f) => f.name.toLowerCase() === result.fileName?.toLowerCase()) ??
        activeFile;
      runFile(target);
      return;
    }
    appendTerminal(result.lines.map((text) => ({ kind: "stdout", text })));
  };

  const handleResetStarter = () => {
    setFiles(starterFiles);
    setActiveFileId(starterFiles[0].id);
    appendTerminal([
      { kind: "info", text: "↺ Đã khôi phục các tệp mẫu ban đầu." },
    ]);
  };

  const showLivePreviewSplit =
    showPreview &&
    (activeFile.language === "html" || activeFile.language === "javascript");

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-xs sm:p-5"
    >
      <div
        className="flex h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{ backgroundColor: theme.bg, borderColor: theme.border }}
      >
        {/* 1. VS CODE TITLE BAR */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-xs text-slate-200"
          style={{ backgroundColor: theme.activity, borderColor: theme.border }}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                title="Đóng VS Code"
                className="size-3 rounded-full bg-rose-500 hover:brightness-110"
              />
              <span className="size-3 rounded-full bg-amber-400" />
              <span className="size-3 rounded-full bg-emerald-400" />
            </div>
            <Code2 className="size-4 text-sky-400" />
            <span className="font-semibold text-white">
              {activeFile.name} — CodeLuma VS Code
            </span>
            <span className="hidden rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300 md:inline">
              {deskLabel} · Lớp {classCode}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Đổi theme VS Code */}
            <select
              aria-label="Chọn giao diện VS Code"
              value={themeId}
              onChange={(e) => setThemeId(e.target.value as IdeThemeId)}
              className="rounded-md border border-white/15 bg-black/30 px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
            >
              {Object.entries(IDE_THEMES).map(([id, t]) => (
                <option key={id} value={id} className="bg-slate-900">
                  {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => runFile(activeFile)}
              className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-xs hover:bg-emerald-500"
            >
              <Play className="size-3.5 fill-current" />
              <span>Chạy</span>
              <span className="hidden rounded bg-black/25 px-1 font-mono text-[10px] sm:inline">
                Ctrl+↵
              </span>
            </button>

            {onLaunchDroneShow && (
              <button
                type="button"
                onClick={() => {
                  const target =
                    parseCodedDroneFlightPlan(activeFile.content).hasDroneCommands
                      ? activeFile
                      : files.find((f) => f.name === "drone_3d.py");
                  if (target) {
                    setActiveFileId(target.id);
                    runFile(target);
                    onLaunchDroneShow(target.content);
                  } else {
                    const freshCode = createStarterDronePyCode(
                      studentName,
                      classCode
                    );
                    onLaunchDroneShow(freshCode);
                  }
                }}
                title="Chạy code Python điều khiển Drone 3D bay thật ngoài bầu trời Thành phố!"
                className="flex items-center gap-1 rounded-md bg-gradient-to-r from-cyan-500 to-sky-600 px-2.5 py-1 text-xs font-bold text-white shadow-xs hover:brightness-110"
              >
                <span>🚁</span>
                <span>Bay Drone 3D</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onShareResult(activeFile.name)}
              title="Khoe kết quả code lên bóng thoại phòng 3D"
              className="flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Share2 className="size-3.5" />
              <span className="hidden sm:inline">Khoe lớp</span>
            </button>

            <button
              type="button"
              onClick={handleResetStarter}
              title="Khôi phục code mẫu ban đầu"
              className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="size-3.5" />
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Đóng VS Code (Esc)"
              className="rounded-md p-1 text-slate-300 hover:bg-rose-500/30 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* 2. WORKSPACE CHÍNH: ACTIVITY BAR + SIDEBAR + EDITOR + LIVE PREVIEW + TERMINAL */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Activity Bar bên trái */}
          <div
            className="flex w-11 shrink-0 flex-col items-center gap-2 border-r py-2.5 text-slate-400"
            style={{ backgroundColor: theme.activity, borderColor: theme.border }}
          >
            <button
              type="button"
              onClick={() => setSidebarTab("explorer")}
              title="Explorer (Tệp dự án)"
              className={`rounded-lg p-2 transition-colors ${
                sidebarTab === "explorer"
                  ? "bg-white/10 text-white"
                  : "hover:text-white"
              }`}
            >
              <FolderOpen className="size-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab("challenges")}
              title="Thử thách lập trình vui"
              className={`relative rounded-lg p-2 transition-colors ${
                sidebarTab === "challenges"
                  ? "bg-white/10 text-amber-300"
                  : "hover:text-amber-200"
              }`}
            >
              <Trophy className="size-4.5" />
              {completedChallenges.length > 0 && (
                <span className="absolute top-1 right-1 flex size-3.5 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-black text-white">
                  {completedChallenges.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              title="Bật/tắt Live Preview"
              className={`rounded-lg p-2 transition-colors ${
                showPreview ? "text-sky-400" : "hover:text-white"
              }`}
            >
              <Globe className="size-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowTerminal((v) => !v)}
              title="Bật/tắt Terminal"
              className={`rounded-lg p-2 transition-colors ${
                showTerminal ? "text-emerald-400" : "hover:text-white"
              }`}
            >
              <TerminalIcon className="size-4.5" />
            </button>
          </div>

          {/* Sidebar: Explorer hoặc Thử thách vui */}
          <div
            className="hidden w-52 shrink-0 flex-col border-r text-xs text-slate-300 sm:flex"
            style={{ backgroundColor: theme.sidebar, borderColor: theme.border }}
          >
            {sidebarTab === "explorer" ? (
              <>
                <div className="flex items-center justify-between px-3 py-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  <span>EXPLORER · {classCode}</span>
                  <button
                    type="button"
                    onClick={() => setCreatingFile(true)}
                    title="Tạo tệp mới"
                    className="rounded p-0.5 text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    <FilePlus2 className="size-3.5" />
                  </button>
                </div>

                {creatingFile && (
                  <div className="px-2 pb-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={newFileName}
                      onChange={(e) => setNewFileName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleCreateFile();
                        if (e.key === "Escape") setCreatingFile(false);
                      }}
                      onBlur={handleCreateFile}
                      placeholder="vd: demo.py hoặc web.html"
                      className="w-full rounded border border-sky-500 bg-black/40 px-2 py-1 text-xs text-white focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex-1 space-y-0.5 overflow-y-auto px-1.5">
                  {files.map((f) => {
                    const active = f.id === activeFile.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setActiveFileId(f.id)}
                        className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? "bg-white/12 font-semibold text-white"
                            : "text-slate-300 hover:bg-white/6"
                        }`}
                      >
                        {f.language === "markdown" ? (
                          <FileText
                            className={`size-3.5 shrink-0 ${fileBadgeColor(f.language)}`}
                          />
                        ) : (
                          <FileCode2
                            className={`size-3.5 shrink-0 ${fileBadgeColor(f.language)}`}
                          />
                        )}
                        <span className="truncate">{f.name}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
                <div className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  🏆 Thử thách nghịch code ({completedChallenges.length}/
                  {IDE_CHALLENGES.length})
                </div>
                {IDE_CHALLENGES.map((ch) => {
                  const done = completedChallenges.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        const target = files.find((f) => f.name === ch.fileName);
                        if (target) setActiveFileId(target.id);
                      }}
                      className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                        done
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-100"
                          : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5 font-semibold">
                        <span>{ch.title}</span>
                        {done && (
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{ch.hint}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Khu Editor + Live Preview + Terminal */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {/* File Tabs */}
            <div
              className="flex items-center gap-0.5 overflow-x-auto border-b px-1"
              style={{ backgroundColor: theme.sidebar, borderColor: theme.border }}
            >
              {files.map((f) => {
                const active = f.id === activeFile.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveFileId(f.id)}
                    className={`flex items-center gap-1.5 border-t-2 px-3 py-1.5 text-xs whitespace-nowrap transition-colors ${
                      active
                        ? "border-sky-400 font-semibold text-white"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                    style={{
                      backgroundColor: active ? theme.tabActive : "transparent",
                    }}
                  >
                    <FileCode2 className={`size-3.5 ${fileBadgeColor(f.language)}`} />
                    <span>{f.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Split Editor + Live Preview */}
            <div className="flex min-h-0 flex-1 overflow-hidden">
              {/* Code Editor với Line Numbers + Syntax Highlighting chuẩn VS Code */}
              <div className="relative flex min-h-0 flex-1 overflow-hidden font-mono text-[13px] leading-6">
                {/* Cột số dòng */}
                <div
                  ref={gutterRef}
                  aria-hidden
                  className="w-11 shrink-0 overflow-hidden border-r bg-black/15 py-3 pr-2.5 text-right text-xs leading-6 text-slate-500 select-none"
                  style={{ borderColor: theme.border }}
                >
                  {Array.from({ length: lineCount }, (_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>

                {/* Vùng gõ code đồng bộ cuộn với lớp tô màu cú pháp */}
                <div className="relative min-h-0 flex-1 overflow-hidden">
                  <pre
                    ref={preRef}
                    aria-hidden
                    className="pointer-events-none absolute inset-0 m-0 overflow-hidden p-3 font-mono text-[13px] leading-6 whitespace-pre text-slate-100"
                    dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                  />
                  <textarea
                    value={activeFile.content}
                    onChange={(e) => {
                      updateActiveContent(e.target.value);
                      updateCursor(e.target);
                    }}
                    onKeyDown={handleTextareaKeyDown}
                    onClick={(e) => updateCursor(e.currentTarget)}
                    onKeyUp={(e) => updateCursor(e.currentTarget)}
                    onScroll={(e) => {
                      const top = e.currentTarget.scrollTop;
                      const left = e.currentTarget.scrollLeft;
                      if (preRef.current) {
                        preRef.current.scrollTop = top;
                        preRef.current.scrollLeft = left;
                      }
                      if (gutterRef.current) {
                        gutterRef.current.scrollTop = top;
                      }
                    }}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    className="absolute inset-0 h-full w-full resize-none overflow-auto bg-transparent p-3 font-mono text-[13px] leading-6 whitespace-pre text-transparent caret-sky-300 focus:outline-none"
                  />
                </div>
              </div>

              {/* Khung Live Preview cô lập (sandbox="allow-scripts") cho HTML/JS */}
              {showLivePreviewSplit && (
                <div
                  className="hidden w-[42%] shrink-0 flex-col border-l bg-slate-950 lg:flex"
                  style={{ borderColor: theme.border }}
                >
                  <div
                    className="flex items-center justify-between border-b px-3 py-1.5 text-[11px] font-semibold text-sky-300"
                    style={{
                      backgroundColor: theme.sidebar,
                      borderColor: theme.border,
                    }}
                  >
                    <span className="flex items-center gap-1.5">
                      <Globe className="size-3.5" />
                      LIVE PREVIEW · {activeFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => runFile(activeFile)}
                      className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-white hover:bg-white/20"
                    >
                      ↺ Chạy lại
                    </button>
                  </div>
                  <iframe
                    key={previewRunKey}
                    title={`Live Preview ${activeFile.name}`}
                    sandbox="allow-scripts"
                    srcDoc={
                      previewDoc ||
                      buildSandboxedPreviewHtml(activeFile, runTokenRef.current)
                    }
                    className="h-full w-full flex-1 border-0 bg-slate-950"
                  />
                </div>
              )}
            </div>

            {/* Integrated VS Code Terminal */}
            {showTerminal && (
              <div
                className="flex h-40 shrink-0 flex-col border-t bg-black/45 font-mono text-xs"
                style={{ borderColor: theme.border }}
              >
                <div
                  className="flex items-center justify-between border-b px-3 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase"
                  style={{ borderColor: theme.border }}
                >
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <TerminalIcon className="size-3 text-emerald-400" />
                    TERMINAL · bash
                  </span>
                  <button
                    type="button"
                    onClick={() => setTerminalLines([])}
                    className="text-slate-400 hover:text-white"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex-1 space-y-0.5 overflow-y-auto px-3 py-1.5 leading-5">
                  {terminalLines.map((line) => (
                    <div
                      key={line.id}
                      className={`whitespace-pre-wrap ${
                        line.kind === "cmd"
                          ? "font-bold text-sky-300"
                          : line.kind === "stderr"
                            ? "text-rose-400"
                            : line.kind === "success"
                              ? "text-emerald-400"
                              : line.kind === "info"
                                ? "text-slate-400"
                                : "text-slate-100"
                      }`}
                    >
                      {line.text}
                    </div>
                  ))}
                  <div ref={terminalEndRef} />
                </div>

                <form
                  onSubmit={handleTerminalSubmit}
                  className="flex items-center gap-2 border-t px-3 py-1"
                  style={{ borderColor: theme.border }}
                >
                  <span className="font-bold text-emerald-400">
                    codeluma@{classCode.toLowerCase()}:~$
                  </span>
                  <input
                    type="text"
                    value={terminalInput}
                    onChange={(e) => setTerminalInput(e.target.value)}
                    placeholder="Gõ lệnh: help, neofetch, ls, python main.py, clear..."
                    className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </form>
              </div>
            )}
          </div>
        </div>

        {/* 3. VS CODE STATUS BAR */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-1 text-[11px] font-medium text-white"
          style={{ backgroundColor: theme.status }}
        >
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <GitBranch className="size-3" />
              main
            </span>
            <span>✓ 0 Errors</span>
          </div>
          <div className="flex items-center gap-3">
            <span>
              Ln {cursorPos.line}, Col {cursorPos.col}
            </span>
            <span className="hidden sm:inline">Spaces: 2</span>
            <span className="hidden sm:inline">UTF-8</span>
            <span className="uppercase">{activeFile.language}</span>
            <span className="font-bold">CodeLuma VS Code ✦</span>
          </div>
        </div>
      </div>
    </div>
  );
}
