"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Cpu,
  Fish,
  Mic,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { classroomAudio } from "@/lib/classroom3d/audio";
import {
  LIBRARY_BOOKS,
  LOUNGE_RIDDLES,
  ROBOT_LAB_LEVELS,
  ZEN_QUOTES,
  simulateRobotProgram,
  type RobotCmd,
  type SeatActivityMeta,
} from "@/lib/classroom3d/seat-activities";
import type { ClassroomSessionTopic, EmoteId } from "@/lib/classroom3d/types";

import { playArcadeTone } from "./arcade-games-action";

export interface SeatActivityDialogProps {
  open: boolean;
  classId: string;
  classCode: string;
  seatLabel: string;
  activity: SeatActivityMeta;
  recentSessions: ClassroomSessionTopic[];
  onClose: () => void;
  onTriggerEmote: (emote: EmoteId) => void;
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}

// ===================== 1. ĐỌC SÁCH LẬP TRÌNH (THƯ VIỆN) =====================
function LibraryBookActivity({
  onShareMessage,
}: {
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const [bookIdx, setBookIdx] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const [selectedAns, setSelectedAns] = useState<number | null>(null);

  const book = LIBRARY_BOOKS[bookIdx];
  const isQuizPage = pageIdx === book.pages.length;
  const page = !isQuizPage ? book.pages[pageIdx] : null;

  const selectBook = (idx: number) => {
    setBookIdx(idx);
    setPageIdx(0);
    setSelectedAns(null);
    classroomAudio.play("quiz_tick");
  };

  return (
    <div className="space-y-4">
      {/* Kệ chọn 4 cuốn sách */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LIBRARY_BOOKS.map((b, idx) => (
          <button
            key={b.id}
            type="button"
            onClick={() => selectBook(idx)}
            className={`flex flex-col items-start gap-1 rounded-2xl border p-2.5 text-left transition-all ${
              idx === bookIdx
                ? "border-amber-400 bg-amber-500/20 text-white shadow-sm"
                : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
            }`}
          >
            <span className="text-xl">{b.emoji}</span>
            <span className="line-clamp-2 text-xs font-bold leading-snug">
              {b.title}
            </span>
            <span className="text-[10px] text-slate-400">{b.category}</span>
          </button>
        ))}
      </div>

      {/* Trang sách đang mở */}
      <div className="min-h-[230px] rounded-2xl border border-amber-200/20 bg-gradient-to-br from-amber-950/35 to-slate-900 p-4">
        {page ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                <BookOpen className="size-3" />
                {book.title}
              </span>
              <span className="text-xs text-slate-400">
                Trang {pageIdx + 1} / {book.pages.length}
              </span>
            </div>
            <h3 className="text-base font-bold text-amber-100">{page.heading}</h3>
            <p className="text-sm leading-relaxed text-slate-200">{page.body}</p>
            {page.code && (
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950/90 p-3 font-mono text-xs leading-relaxed text-teal-200">
                {page.code}
              </pre>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
              <Sparkles className="size-3" />
              Câu hỏi ôn tập cuối sách
            </span>
            <h3 className="text-sm font-bold text-white">{book.quiz.question}</h3>
            <div className="space-y-2">
              {book.quiz.options.map((opt, idx) => {
                const picked = selectedAns === idx;
                const isCorrect = idx === book.quiz.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setSelectedAns(idx);
                      classroomAudio.play(isCorrect ? "quiz_win" : "quiz_tick");
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      selectedAns === null
                        ? "border-white/10 bg-white/5 text-slate-200 hover:border-amber-400/60 hover:bg-white/10"
                        : isCorrect
                          ? "border-emerald-400 bg-emerald-500/25 text-emerald-100"
                          : picked
                            ? "border-rose-400 bg-rose-500/25 text-rose-100"
                            : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    <span>{opt}</span>
                    {selectedAns !== null && isCorrect && (
                      <CheckCircle2 className="size-4 text-emerald-300" />
                    )}
                  </button>
                );
              })}
            </div>
            {selectedAns !== null && (
              <p className="rounded-xl bg-white/5 p-2.5 text-xs text-amber-200">
                💡 {book.quiz.explanation}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Lật trang & Khoe đọc xong */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={pageIdx === 0}
            onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
            className="border-white/15 bg-white/5 text-white hover:bg-white/15"
          >
            <ArrowLeft className="size-3.5" />
            Trang trước
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isQuizPage}
            onClick={() => {
              setPageIdx((p) => Math.min(book.pages.length, p + 1));
              classroomAudio.play("quiz_tick");
            }}
            className="border-white/15 bg-white/5 text-white hover:bg-white/15"
          >
            {pageIdx === book.pages.length - 1 ? "Làm câu hỏi" : "Trang sau"}
            <ArrowRight className="size-3.5" />
          </Button>
        </div>

        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              `📖 Em vừa đọc xong cuốn "${book.title}" ở Thư viện Code!`,
              "done"
            )
          }
          className="bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
        >
          🎉 Khoe đã đọc sách
        </Button>
      </div>
    </div>
  );
}

// ===================== 2. LẬP TRÌNH ROBOT MINI (PHÒNG LAB AI) =====================
const DIR_ARROWS = ["⬆️", "➡️", "⬇️", "⬅️"] as const;

function AiLabRobotActivity({
  onShareMessage,
}: {
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [commands, setCommands] = useState<RobotCmd[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const level = ROBOT_LAB_LEVELS[levelIdx];
  const sim = simulateRobotProgram(level, commands);
  const currentPos = isRunning
    ? sim.path[Math.min(stepIndex, sim.path.length - 1)]
    : sim.path[sim.path.length - 1];

  useEffect(() => {
    if (!isRunning) return undefined;
    if (stepIndex >= sim.path.length - 1) {
      const doneTimer = window.setTimeout(() => {
        setIsRunning(false);
        if (sim.reachedTarget) classroomAudio.play("quiz_win");
      }, 260);
      return () => window.clearTimeout(doneTimer);
    }
    const t = window.setTimeout(() => {
      setStepIndex((s) => s + 1);
      classroomAudio.play("quiz_tick");
    }, 240);
    return () => window.clearTimeout(t);
  }, [isRunning, sim.path.length, sim.reachedTarget, stepIndex]);

  const switchLevel = (idx: number) => {
    setLevelIdx(idx);
    setCommands([]);
    setStepIndex(0);
    setIsRunning(false);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap gap-1.5">
        {ROBOT_LAB_LEVELS.map((lv, idx) => (
          <button
            key={lv.id}
            type="button"
            onClick={() => switchLevel(idx)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
              idx === levelIdx
                ? "border-sky-400 bg-sky-500/25 text-white"
                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            {lv.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[220px_1fr]">
        {/* Lưới 5×5 điều khiển Robot */}
        <div className="grid grid-cols-5 gap-1.5 rounded-2xl border border-sky-400/25 bg-slate-950/90 p-3">
          {Array.from({ length: level.gridSize * level.gridSize }, (_, i) => {
            const gx = i % level.gridSize;
            const gy = Math.floor(i / level.gridSize);
            const isRobot = currentPos.x === gx && currentPos.y === gy;
            const isTarget = level.target.x === gx && level.target.y === gy;
            const isObs = level.obstacles.some((o) => o.x === gx && o.y === gy);
            return (
              <div
                key={i}
                className={`flex aspect-square items-center justify-center rounded-lg text-base font-bold ${
                  isObs
                    ? "bg-slate-700/80 text-slate-400"
                    : isRobot
                      ? "bg-sky-500 text-white shadow-md"
                      : isTarget
                        ? "border border-emerald-400/60 bg-emerald-500/20 text-emerald-300"
                        : "bg-white/[0.05] text-slate-600"
                }`}
              >
                {isRobot
                  ? DIR_ARROWS[currentPos.dir]
                  : isTarget
                    ? "⚡"
                    : isObs
                      ? "🧱"
                      : "·"}
              </div>
            );
          })}
        </div>

        {/* Bộ ghép khối lệnh */}
        <div className="flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">
              Thêm khối lệnh cho Robot ({commands.length}/16):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["FWD", "⬆️ Tiến 1 ô"],
                  ["LEFT", "↩️ Rẽ trái"],
                  ["RIGHT", "↪️ Rẽ phải"],
                ] as [RobotCmd, string][]
              ).map(([cmd, label]) => (
                <Button
                  key={cmd}
                  size="xs"
                  variant="outline"
                  disabled={commands.length >= 16 || isRunning}
                  onClick={() => setCommands((prev) => [...prev, cmd])}
                  className="border-sky-400/40 bg-sky-500/15 text-sky-100 hover:bg-sky-500/30"
                >
                  {label}
                </Button>
              ))}
            </div>

            <div className="min-h-16 rounded-xl border border-white/10 bg-slate-950/70 p-2">
              {commands.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  Chưa có lệnh nào — bấm các nút phía trên để lập trình đường đi tới ⚡!
                </p>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {commands.map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        !isRunning &&
                        setCommands((prev) => prev.filter((_, i) => i !== idx))
                      }
                      title="Bấm để xóa lệnh này"
                      className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-200 hover:bg-rose-500/30"
                    >
                      {c === "FWD" ? "↑" : c === "LEFT" ? "↺" : "↻"}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!isRunning && commands.length > 0 && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                  sim.reachedTarget
                    ? "bg-emerald-500/20 text-emerald-200"
                    : sim.crashed
                      ? "bg-rose-500/20 text-rose-200"
                      : "bg-white/5 text-slate-300"
                }`}
              >
                {sim.reachedTarget
                  ? "🏆 Thành công! Robot đã thu thập Lõi Năng Lượng!"
                  : sim.crashed
                    ? "💥 Robot đụng tường/vật cản — thử chỉnh lại lệnh nhé!"
                    : "🤖 Thêm lệnh để đưa Robot tới ô ⚡."}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={commands.length === 0 || isRunning}
              onClick={() => {
                setStepIndex(0);
                setIsRunning(true);
              }}
              className="gap-1.5 bg-sky-500 font-bold text-slate-950 hover:bg-sky-400"
            >
              <Play className="size-3.5" />
              Chạy mô phỏng
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setCommands([]);
                setStepIndex(0);
                setIsRunning(false);
              }}
              className="gap-1 border-white/15 bg-white/5 text-white hover:bg-white/15"
            >
              <RotateCcw className="size-3.5" />
              Xóa lệnh
            </Button>
            {sim.reachedTarget && (
              <Button
                size="sm"
                onClick={() =>
                  onShareMessage(
                    `🤖 Em vừa lập trình Robot vượt qua "${level.title}" bằng ${commands.length} lệnh!`,
                    "speed_coder"
                  )
                }
                className="ml-auto bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Cpu className="size-3.5" />
                Khoe cả lớp
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===================== 3. THẢO LUẬN NHÓM & CAFE (CAFE) =====================
interface GroupNote {
  id: string;
  text: string;
  done: boolean;
}

function CafeGroupActivity({
  classId,
  groupNumber,
  onShareMessage,
}: {
  classId: string;
  groupNumber: number;
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const storageKey = `codeluma_cafe_notes_${classId}_g${groupNumber}`;
  const [notes, setNotes] = useState<GroupNote[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) return JSON.parse(raw) as GroupNote[];
    } catch {
      // ignore
    }
    return [
      { id: "n1", text: "Chốt ý tưởng tên sản phẩm & giao diện chính", done: false },
      { id: "n2", text: "Phân công bạn code tính năng & bạn làm slide Demo", done: false },
    ];
  });
  const [draft, setDraft] = useState("");
  const [drink, setDrink] = useState("☕ Cacao Nóng");
  const [timerSec, setTimerSec] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes, storageKey]);

  useEffect(() => {
    if (timerSec <= 0) return undefined;
    const t = window.setInterval(() => {
      setTimerSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [timerSec]);

  const addNote = () => {
    const clean = draft.trim();
    if (!clean) return;
    setNotes((prev) => [
      ...prev,
      { id: `${Date.now()}`, text: clean, done: false },
    ]);
    setDraft("");
    classroomAudio.play("quiz_tick");
  };

  const mins = Math.floor(timerSec / 60);
  const secs = timerSec % 60;

  return (
    <div className="space-y-4">
      {/* Chọn đồ uống & đồng hồ họp nhanh */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-orange-400/25 bg-orange-500/10 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {["☕ Cacao Nóng", "🍵 Matcha Latte", "🧋 Trà Đào", "🥐 Bánh Sừng Bò"].map(
            (item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setDrink(item);
                  classroomAudio.play("gem_pickup");
                }}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                  drink === item
                    ? "bg-orange-500 text-slate-950"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                {item}
              </button>
            )
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="size-3.5 text-amber-300" />
          {timerSec > 0 ? (
            <button
              type="button"
              onClick={() => setTimerSec(0)}
              className="rounded-lg bg-amber-500/25 px-2.5 py-1 font-mono text-xs font-bold text-amber-200"
            >
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")} · Dừng
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setTimerSec(300)}
              className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-white/20"
            >
              ⏱️ Hẹn 5 phút họp
            </button>
          )}
        </div>
      </div>

      {/* Bảng giấy note ý tưởng nhóm */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-slate-200">
          📝 Giấy note ý tưởng Nhóm {groupNumber}:
        </div>
        <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
          {notes.map((n) => (
            <div
              key={n.id}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs"
            >
              <button
                type="button"
                onClick={() =>
                  setNotes((prev) =>
                    prev.map((x) => (x.id === n.id ? { ...x, done: !x.done } : x))
                  )
                }
                className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                  n.done
                    ? "border-emerald-400 bg-emerald-500 text-slate-950"
                    : "border-white/30"
                }`}
              >
                {n.done && <Check className="size-3" />}
              </button>
              <span
                className={`flex-1 ${
                  n.done ? "text-slate-500 line-through" : "text-slate-100"
                }`}
              >
                {n.text}
              </span>
              <button
                type="button"
                onClick={() =>
                  setNotes((prev) => prev.filter((x) => x.id !== n.id))
                }
                className="text-slate-500 hover:text-rose-400"
                aria-label="Xóa ghi chú"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addNote();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={100}
            placeholder="Thêm ý tưởng mới cho nhóm..."
            className="flex-1 rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-orange-400 focus:outline-none"
          />
          <Button
            type="submit"
            size="sm"
            className="gap-1 bg-orange-500 font-bold text-slate-950 hover:bg-orange-400"
          >
            <Plus className="size-3.5" />
            Thêm
          </Button>
        </form>
      </div>

      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              `☕ Nhóm ${groupNumber} đang thưởng thức ${drink} & chốt xong ${notes.length} ý tưởng!`,
              "boba"
            )
          }
          className="gap-1.5 bg-teal-600 font-bold text-white hover:bg-teal-500"
        >
          <Coffee className="size-3.5" />
          Báo cáo với cả lớp
        </Button>
      </div>
    </div>
  );
}

// ===================== 4. HỘI TRƯỜNG DEMO DAY (KHÁN GIẢ & BỤC DIỄN GIẢ) =====================
function TheaterAudienceActivity({
  onTriggerEmote,
  onShareMessage,
}: {
  onTriggerEmote: (emote: EmoteId) => void;
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const [stars, setStars] = useState(5);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4 text-center">
        <div className="text-xs font-semibold text-rose-200">
          Chấm điểm yêu thích cho bài thuyết trình đang chiếu:
        </div>
        <div className="mt-2.5 flex items-center justify-center gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setStars(n);
                classroomAudio.play("quiz_tick");
              }}
              className="transition-transform hover:scale-110"
            >
              <Star
                className={`size-8 ${
                  n <= stars
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-600"
                }`}
              />
            </button>
          ))}
        </div>
        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              `⭐ Tặng ${stars}/5 sao siêu đỉnh cho phần Demo Day! 👏`,
              "clap"
            )
          }
          className="mt-3 bg-amber-400 font-bold text-slate-950 hover:bg-amber-300"
        >
          Gửi đánh giá {stars}⭐ lên khán phòng
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["clap", "👏 Vỗ tay rào rào!", "👏 Tuyệt vời quá bạn ơi!"],
            ["fireworks", "🎉 Bắn pháo hoa!", "🎉 Sản phẩm quá xuất sắc!"],
            ["heart", "❤️ Thả tim ủng hộ!", "❤️ Giao diện đẹp mê ly luôn!"],
            ["boba", "🍿 Ăn bắp rang cổ vũ!", "🍿 Đang ngồi hàng ghế VIP xem Demo!"],
          ] as [EmoteId, string, string][]
        ).map(([em, label, msg]) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              onTriggerEmote(em);
              onShareMessage(msg, em);
            }}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-bold text-white transition-colors hover:border-rose-400/60 hover:bg-rose-500/20"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function TheaterPodiumActivity({
  onShareMessage,
}: {
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          classroomAudio.play("bell");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center rounded-2xl border border-rose-400/25 bg-slate-950/80 p-4">
        <span className="text-xs font-semibold text-rose-200">
          ⏱️ Đồng hồ Thuyết trình Demo Day (3 phút)
        </span>
        <div className="my-2 font-mono text-4xl font-black text-white">
          {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => setRunning((r) => !r)}
            className="bg-rose-600 font-bold text-white hover:bg-rose-500"
          >
            {running ? "Tạm dừng" : "Bắt đầu đếm ngược"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(180);
            }}
            className="border-white/15 bg-white/5 text-white hover:bg-white/15"
          >
            Đặt lại 3:00
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs text-slate-200">
        <div className="font-bold text-amber-200">📋 Dàn ý 4 bước Demo Day chuẩn:</div>
        <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-slate-300">
          <li>Giới thiệu tên em & lý do chọn ý tưởng sản phẩm.</li>
          <li>Chạy demo trực tiếp 2–3 tính năng tâm đắc nhất.</li>
          <li>Chia sẻ 1 lỗi khó từng gặp & cách em tự sửa được.</li>
          <li>Hướng phát triển tiếp theo & cảm ơn thầy cùng các bạn!</li>
        </ol>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              "🎤 Xin chào thầy và cả lớp! Em xin bắt đầu phần thuyết trình Demo Day!",
              "raise_hand"
            )
          }
          className="gap-1.5 bg-teal-600 text-white hover:bg-teal-500"
        >
          <Mic className="size-3.5" />
          Chào khán giả!
        </Button>
        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              "🎉 Cảm ơn thầy và các bạn đã lắng nghe phần trình bày của em!",
              "fireworks"
            )
          }
          className="bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
        >
          🎉 Cảm ơn & Kết thúc
        </Button>
      </div>
    </div>
  );
}

// ===================== 5. VƯỜN SÂN THƯỢNG & CÁ KOI (ROOFTOP) =====================
function RooftopZenActivity({
  classId,
  onShareMessage,
}: {
  classId: string;
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const goalKey = `codeluma_zen_goal_${classId}`;
  const [goal, setGoal] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem(goalKey) ?? "";
  });

  useEffect(() => {
    const t = window.setInterval(() => {
      setPhaseIdx((p) => (p + 1) % 3);
    }, 3500);
    return () => window.clearInterval(t);
  }, []);

  const phases = [
    { label: "Hít vào thật sâu...", scale: "scale-110 bg-teal-400/35" },
    { label: "Giữ nhẹ nhàng...", scale: "scale-110 bg-emerald-400/35" },
    { label: "Thở ra thư giãn...", scale: "scale-95 bg-sky-400/25" },
  ];
  const currentPhase = phases[phaseIdx];

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center rounded-2xl border border-teal-400/25 bg-gradient-to-b from-teal-950/60 to-slate-900 p-5 text-center">
        <div
          className={`flex size-24 items-center justify-center rounded-full border border-teal-300/50 transition-all duration-1000 ${currentPhase.scale}`}
        >
          <span className="text-3xl">🌸</span>
        </div>
        <div className="mt-3 text-sm font-bold text-teal-200">
          {currentPhase.label}
        </div>
        <p className="mt-2 max-w-md text-xs italic text-slate-300">
          “{ZEN_QUOTES[quoteIdx]}”
        </p>
        <button
          type="button"
          onClick={() => setQuoteIdx((i) => (i + 1) % ZEN_QUOTES.length)}
          className="mt-2 text-[11px] font-semibold text-teal-300 hover:underline"
        >
          ✨ Xem câu truyền cảm hứng khác
        </button>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-300">
          🌱 Mục tiêu nhỏ của em hôm nay (tự lưu trên máy):
        </label>
        <input
          type="text"
          value={goal}
          onChange={(e) => {
            setGoal(e.target.value);
            try {
              window.localStorage.setItem(goalKey, e.target.value);
            } catch {
              // ignore
            }
          }}
          placeholder="VD: Hoàn thành giao diện menu & sửa xong bug vòng lặp..."
          className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              "🐟 Em đang ngắm hoa anh đào và cho đàn cá Koi ăn trên Sân thượng!",
              "heart"
            )
          }
          className="gap-1.5 bg-teal-600 font-bold text-white hover:bg-teal-500"
        >
          <Fish className="size-3.5" />
          Rải thức ăn cho cá Koi
        </Button>
      </div>
    </div>
  );
}

// ===================== 6. SOFA GIẢI LAO & ĐỐ VUI (PLAYGROUND) =====================
function PlaygroundLoungeActivity({
  onShareMessage,
}: {
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const riddle = LOUNGE_RIDDLES[idx];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-emerald-300">
          🧩 Câu đố Công nghệ {idx + 1}/{LOUNGE_RIDDLES.length}
        </span>
        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-200">
          Điểm: {score}
        </span>
      </div>

      <div className="space-y-2.5 rounded-2xl border border-emerald-400/25 bg-slate-950/75 p-4">
        <h3 className="text-sm font-bold text-white">{riddle.question}</h3>
        <div className="space-y-1.5">
          {riddle.options.map((opt, oi) => {
            const isCorrect = oi === riddle.correctIndex;
            return (
              <button
                key={opt}
                type="button"
                disabled={picked !== null}
                onClick={() => {
                  setPicked(oi);
                  if (isCorrect) {
                    setScore((s) => s + 1);
                    classroomAudio.play("quiz_win");
                  } else {
                    classroomAudio.play("quiz_tick");
                  }
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium ${
                  picked === null
                    ? "border-white/10 bg-white/5 text-slate-200 hover:border-emerald-400/60 hover:bg-white/10"
                    : isCorrect
                      ? "border-emerald-400 bg-emerald-500/25 text-emerald-100"
                      : picked === oi
                        ? "border-rose-400 bg-rose-500/25 text-rose-100"
                        : "border-white/10 bg-white/5 text-slate-500"
                }`}
              >
                <span>{opt}</span>
                {picked !== null && isCorrect && (
                  <CheckCircle2 className="size-4 text-emerald-300" />
                )}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <p className="rounded-xl bg-white/5 p-2.5 text-xs text-emerald-200">
            ✨ {riddle.funFact}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setIdx((i) => (i + 1) % LOUNGE_RIDDLES.length);
            setPicked(null);
          }}
          className="border-white/15 bg-white/5 text-white hover:bg-white/15"
        >
          Câu đố tiếp theo →
        </Button>
        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              `🧋 Đang ngồi Sofa uống trà sữa & trả lời đúng ${score} câu đố công nghệ!`,
              "boba"
            )
          }
          className="bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
        >
          🧋 Mời cả lớp trà sữa
        </Button>
      </div>
    </div>
  );
}

// ===================== 7B. PICNIC & ĐÀN GUITAR CÔNG VIÊN =====================
function ParkPicnicActivity({
  onShareMessage,
}: {
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const chords: { name: string; notes: number[]; color: string }[] = [
    { name: "🎵 Đô Trưởng (C)", notes: [261.63, 329.63, 392.0], color: "bg-emerald-500/25 border-emerald-400" },
    { name: "🎶 Sol Trưởng (G)", notes: [196.0, 246.94, 392.0], color: "bg-amber-500/25 border-amber-400" },
    { name: "🍃 La Thứ (Am)", notes: [220.0, 261.63, 329.63], color: "bg-sky-500/25 border-sky-400" },
    { name: "🌸 Pha Trưởng (F)", notes: [174.61, 220.0, 261.63], color: "bg-pink-500/25 border-pink-400" },
  ];

  const strumChord = (notes: number[]) => {
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        playArcadeTone(freq, "triangle", 0.42, 0.12);
      }, idx * 55);
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/35 p-4 text-center">
        <div className="text-sm font-bold text-emerald-200">
          🎸 Gảy Đàn Guitar Acoustic bên Thảm Picnic Công Viên
        </div>
        <p className="mt-1 text-xs text-slate-300">
          Bấm vào từng hợp âm theo vòng C → G → Am → F để tự đệm một bản nhạc dã ngoại thật chill!
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {chords.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => strumChord(c.notes)}
              className={`rounded-xl border px-3 py-3 text-xs font-black text-white transition-transform active:scale-95 ${c.color}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              "🎸 Đang ngồi thảm Picnic gảy đàn Guitar Acoustic ở Công viên Dạo bộ, chill lắm cả lớp ơi!",
              "dance"
            )
          }
          className="bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
        >
          🎶 Mời cả lớp ra Picnic
        </Button>
      </div>
    </div>
  );
}

// ===================== 7C. GHẾ TẮM NẮNG HỒ BƠI RESORT =====================
function PoolLoungerActivity({
  onShareMessage,
}: {
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  const [selectedSnack, setSelectedSnack] = useState("🥥 Dừa Tươi Mát Lạnh");
  const snacks = [
    "🥥 Dừa Tươi Mát Lạnh",
    "🍉 Đĩa Dưa Hấu Đỏ",
    "🍹 Sinh Tố Xoài Nhiệt Đới",
    "🍦 Kem Ốc Quế Vani",
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-sky-400/25 bg-sky-950/35 p-4">
        <div className="mb-2 text-xs font-bold text-sky-200">
          🏖️ Chọn món giải khát phục vụ tận Ghế Hồ Bơi Resort:
        </div>
        <div className="grid grid-cols-2 gap-2">
          {snacks.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSelectedSnack(s);
                playArcadeTone(660, "triangle", 0.14, 0.1);
              }}
              className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                selectedSnack === s
                  ? "border-sky-300 bg-sky-500/30 text-white"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={() =>
            onShareMessage(
              `🏖️ Đang nằm ghế Resort thưởng thức ${selectedSnack} bên Hồ Bơi xanh mát!`,
              "boba"
            )
          }
          className="bg-sky-500 font-bold text-slate-950 hover:bg-sky-400"
        >
          🥥 Thưởng thức & Khoe lớp
        </Button>
      </div>
    </div>
  );
}

// ===================== 7. BÀN THẦY GIÁO (CLASSROOM) =====================
function TeacherDeskActivity({
  classCode,
  recentSessions,
  onShareMessage,
}: {
  classCode: string;
  recentSessions: ClassroomSessionTopic[];
  onShareMessage: (msg: string, emote?: EmoteId) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-xs font-bold text-teal-200">
          📚 Nội dung các buổi học gần nhất — Lớp {classCode}:
        </div>
        {recentSessions.length === 0 ? (
          <p className="rounded-xl bg-white/5 p-3 text-xs text-slate-400">
            Chưa có nội dung buổi học nào được ghi nhận.
          </p>
        ) : (
          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {recentSessions.map((s) => (
              <div
                key={s.sessionNumber}
                className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs"
              >
                <div className="font-bold text-white">
                  Buổi {s.sessionNumber}: {s.title}
                </div>
                {s.content && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-300">
                    {s.content}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          size="sm"
          onClick={() =>
            onShareMessage("📣 Cả lớp tập trung hoàn thành bài tập thật tốt nhé!", "clap")
          }
          className="bg-teal-600 font-bold text-white hover:bg-teal-500"
        >
          📣 Động viên cả lớp
        </Button>
        <Button
          size="sm"
          onClick={() =>
            onShareMessage("🎉 Hôm nay cả lớp học siêu chăm chỉ, thưởng pháo hoa!", "fireworks")
          }
          className="bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
        >
          🎉 Khen thưởng cả lớp
        </Button>
      </div>
    </div>
  );
}

// ===================== DIALOG TỔNG =====================
export function SeatActivityDialog({
  open,
  classId,
  classCode,
  seatLabel,
  activity,
  recentSessions,
  onClose,
  onTriggerEmote,
  onShareMessage,
}: SeatActivityDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{ backgroundColor: activity.accentHex }}
          className="flex items-center justify-between px-5 py-3.5"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-black/20 text-lg">
              {activity.emoji}
            </span>
            <div>
              <h2 className="text-base font-bold">{activity.dialogTitle}</h2>
              <p className="text-xs text-white/85">
                {seatLabel} · {activity.subtitle}
              </p>
            </div>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            className="rounded-full text-white hover:bg-black/20"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activity.kind === "library_book" && (
            <LibraryBookActivity onShareMessage={onShareMessage} />
          )}
          {activity.kind === "ai_lab_console" && (
            <AiLabRobotActivity onShareMessage={onShareMessage} />
          )}
          {activity.kind === "cafe_group" && (
            <CafeGroupActivity
              classId={classId}
              groupNumber={activity.groupNumber ?? 1}
              onShareMessage={onShareMessage}
            />
          )}
          {activity.kind === "theater_audience" && (
            <TheaterAudienceActivity
              onTriggerEmote={onTriggerEmote}
              onShareMessage={onShareMessage}
            />
          )}
          {activity.kind === "theater_podium" && (
            <TheaterPodiumActivity onShareMessage={onShareMessage} />
          )}
          {activity.kind === "rooftop_zen" && (
            <RooftopZenActivity
              classId={classId}
              onShareMessage={onShareMessage}
            />
          )}
          {activity.kind === "playground_lounge" && (
            <PlaygroundLoungeActivity onShareMessage={onShareMessage} />
          )}
          {activity.kind === "park_picnic" && (
            <ParkPicnicActivity onShareMessage={onShareMessage} />
          )}
          {activity.kind === "pool_resort" && (
            <PoolLoungerActivity onShareMessage={onShareMessage} />
          )}
          {activity.kind === "teacher_desk" && (
            <TeacherDeskActivity
              classCode={classCode}
              recentSessions={recentSessions}
              onShareMessage={onShareMessage}
            />
          )}
        </div>
      </div>
    </div>
  );
}
