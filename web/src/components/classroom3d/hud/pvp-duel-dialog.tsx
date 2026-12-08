"use client";

import {
  CheckCircle2,
  RotateCcw,
  Share2,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  PVP_GAME_MODES,
  checkCaroPvpWinner,
  generateCodeDuelQuestions,
  generateTypingRaceWords,
  type CaroPvpMark,
  type PvpGameKind,
  type PvpPacket,
} from "@/lib/classroom3d/live-arcade-pvp";
import type { PlayerState } from "@/lib/classroom3d/types";

import { playArcadeTone } from "./arcade-games-action";

export interface ActivePvpMatch {
  matchId: string;
  gameKind: PvpGameKind;
  seed: number;
  hostId: string;
  hostName: string;
  guestId: string;
  guestName: string;
  status: "pending_host" | "active";
  /** Caro 7x7 state */
  caroBoard: CaroPvpMark[];
  caroTurn: "X" | "O";
  lastMoveIdx: number | null;
  /** Typing Race state */
  typingByUser: Record<
    string,
    { completedCount: number; wpm: number; finishedAtMs: number | null }
  >;
  /** Code Duel 5-round state */
  duelAnswersByUser: Record<string, Record<number, { opt: number; pts: number }>>;
}

export function createInitialPvpMatch(params: {
  matchId: string;
  gameKind: PvpGameKind;
  seed: number;
  hostId: string;
  hostName: string;
  guestId: string;
  guestName: string;
  status: "pending_host" | "active";
}): ActivePvpMatch {
  return {
    ...params,
    caroBoard: Array<CaroPvpMark>(49).fill(""),
    caroTurn: "X",
    lastMoveIdx: null,
    typingByUser: {
      [params.hostId]: { completedCount: 0, wpm: 0, finishedAtMs: null },
      [params.guestId]: { completedCount: 0, wpm: 0, finishedAtMs: null },
    },
    duelAnswersByUser: {
      [params.hostId]: {},
      [params.guestId]: {},
    },
  };
}

export interface PvpDuelDialogProps {
  open: boolean;
  selfUserId: string;
  selfFullName: string;
  onlinePlayers: PlayerState[];
  match: ActivePvpMatch | null;
  onClose: () => void;
  onSendInvite: (guest: PlayerState, gameKind: PvpGameKind) => void;
  onEmitPvp: (packet: PvpPacket) => void;
  onApplyLocalPvp: (updater: (prev: ActivePvpMatch) => ActivePvpMatch) => void;
  onLeaveMatch: () => void;
  onVictoryCelebrate: (opponentName: string, modeName: string, bonusScore: number) => void;
}

// ======================= 1. CỜ CARO 7×7 PVP =======================
function Caro7x7Board({
  match,
  selfUserId,
  onEmitPvp,
  onApplyLocalPvp,
  onWin,
}: {
  match: ActivePvpMatch;
  selfUserId: string;
  onEmitPvp: (pkt: PvpPacket) => void;
  onApplyLocalPvp: (updater: (prev: ActivePvpMatch) => ActivePvpMatch) => void;
  onWin: () => void;
}) {
  const myMark: "X" | "O" = selfUserId === match.hostId ? "X" : "O";
  const result = useMemo(
    () => checkCaroPvpWinner(match.caroBoard, 7, 4),
    [match.caroBoard]
  );
  const announcedRef = useRef(false);

  useEffect(() => {
    if (result.winner === myMark && !announcedRef.current) {
      announcedRef.current = true;
      playArcadeTone(880, "triangle", 0.3, 0.14);
      onWin();
    } else if (!result.winner) {
      announcedRef.current = false;
    }
  }, [myMark, onWin, result.winner]);

  const isMyTurn = !result.winner && match.caroTurn === myMark;

  const handleClickCell = (idx: number) => {
    if (!isMyTurn || match.caroBoard[idx] !== "") return;
    playArcadeTone(580, "triangle", 0.08, 0.09);
    onApplyLocalPvp((prev) => {
      if (prev.caroBoard[idx] !== "") return prev;
      const nextBoard = [...prev.caroBoard];
      nextBoard[idx] = myMark;
      return {
        ...prev,
        caroBoard: nextBoard,
        caroTurn: myMark === "X" ? "O" : "X",
        lastMoveIdx: idx,
      };
    });
    onEmitPvp({
      action: "caro_move",
      matchId: match.matchId,
      userId: selfUserId,
      cellIndex: idx,
    });
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={`rounded-full px-4 py-1 text-xs font-bold ${
          result.winner
            ? result.winner === myMark
              ? "bg-emerald-500/25 text-emerald-200"
              : result.winner === "draw"
                ? "bg-amber-500/25 text-amber-200"
                : "bg-rose-500/25 text-rose-200"
            : isMyTurn
              ? "bg-teal-500/30 text-teal-100 ring-1 ring-teal-400"
              : "bg-white/10 text-slate-300"
        }`}
      >
        {result.winner
          ? result.winner === "draw"
            ? "🤝 HÒA CỜ!"
            : result.winner === myMark
              ? "🏆 BẠN CHIẾN THẮNG (4 QUÂN LIÊN TIẾP)!"
              : "😮 ĐỐI THỦ ĐÃ XẾP ĐỦ 4 QUÂN!"
          : isMyTurn
            ? `🎯 Đến lượt bạn đánh (${myMark}) — Click vào ô trống!`
            : "⏳ Đang chờ đối thủ đi nước tiếp theo..."}
      </div>

      <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-white/15 bg-slate-950/90 p-3">
        {match.caroBoard.map((cell, idx) => {
          const isWinLine = result.line.includes(idx);
          const isLast = match.lastMoveIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              disabled={!isMyTurn || cell !== ""}
              onClick={() => handleClickCell(idx)}
              className={`flex size-10 items-center justify-center rounded-xl border text-lg font-black transition-all sm:size-11 ${
                isWinLine
                  ? "border-amber-300 bg-amber-400/30 text-amber-200 shadow-md"
                  : isLast
                    ? "border-teal-400 bg-white/15"
                    : cell === ""
                      ? isMyTurn
                        ? "border-white/10 bg-slate-800/80 hover:border-teal-400/60 hover:bg-slate-700"
                        : "border-white/5 bg-slate-900/80"
                      : "border-white/10 bg-slate-800/90"
              } ${cell === "X" ? "text-cyan-300" : "text-orange-400"}`}
            >
              {cell}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ======================= 2. ĐUA GÕ CODE SIÊU TỐC 1v1 =======================
function TypingRace1v1({
  match,
  selfUserId,
  opponentId,
  opponentName,
  onEmitPvp,
  onApplyLocalPvp,
  onWin,
}: {
  match: ActivePvpMatch;
  selfUserId: string;
  opponentId: string;
  opponentName: string;
  onEmitPvp: (pkt: PvpPacket) => void;
  onApplyLocalPvp: (updater: (prev: ActivePvpMatch) => ActivePvpMatch) => void;
  onWin: () => void;
}) {
  const words = useMemo(
    () => generateTypingRaceWords(match.seed, 12),
    [match.seed]
  );
  const [typed, setTyped] = useState("");
  const startedAtRef = useRef<number>(0);
  const announcedRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
    announcedRef.current = false;
  }, [match.seed]);

  const myProg = match.typingByUser[selfUserId] ?? {
    completedCount: 0,
    wpm: 0,
    finishedAtMs: null,
  };
  const oppProg = match.typingByUser[opponentId] ?? {
    completedCount: 0,
    wpm: 0,
    finishedAtMs: null,
  };

  const winnerId =
    myProg.finishedAtMs !== null && oppProg.finishedAtMs !== null
      ? myProg.finishedAtMs <= oppProg.finishedAtMs
        ? selfUserId
        : opponentId
      : myProg.finishedAtMs !== null
        ? selfUserId
        : oppProg.finishedAtMs !== null
          ? opponentId
          : null;

  useEffect(() => {
    if (winnerId === selfUserId && !announcedRef.current) {
      announcedRef.current = true;
      playArcadeTone(920, "triangle", 0.3, 0.14);
      onWin();
    }
  }, [onWin, selfUserId, winnerId]);

  const currentWord = words[myProg.completedCount] ?? "";

  const handleInput = (val: string) => {
    if (winnerId) return;
    if (val === currentWord) {
      const nextCount = myProg.completedCount + 1;
      const elapsedMin = Math.max(0.05, (Date.now() - startedAtRef.current) / 60000);
      const wpm = Math.round(nextCount / elapsedMin);
      const finishedAtMs =
        nextCount >= words.length ? Date.now() - startedAtRef.current : null;

      setTyped("");
      playArcadeTone(700, "triangle", 0.1, 0.1);
      onApplyLocalPvp((prev) => ({
        ...prev,
        typingByUser: {
          ...prev.typingByUser,
          [selfUserId]: { completedCount: nextCount, wpm, finishedAtMs },
        },
      }));
      onEmitPvp({
        action: "typing_progress",
        matchId: match.matchId,
        userId: selfUserId,
        completedCount: nextCount,
        wpm,
        finishedAtMs,
      });
    } else {
      setTyped(val);
    }
  };

  const isPrefixOk = currentWord.startsWith(typed);

  return (
    <div className="space-y-4">
      {/* Đường đua 2 tên lửa trực tiếp */}
      <div className="space-y-2.5 rounded-2xl border border-sky-400/25 bg-slate-950/85 p-4">
        {[
          {
            label: "🚀 Bạn",
            prog: myProg,
            barColor: "bg-cyan-400",
          },
          {
            label: `🔥 ${opponentName}`,
            prog: oppProg,
            barColor: "bg-orange-400",
          },
        ].map((row) => {
          const pct = Math.round((row.prog.completedCount / words.length) * 100);
          return (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{row.label}</span>
                <span className="font-mono text-slate-300">
                  {row.prog.completedCount}/{words.length} từ · {row.prog.wpm} WPM
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full transition-all duration-200 ${row.barColor}`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {winnerId ? (
        <div
          className={`rounded-2xl border p-4 text-center font-black ${
            winnerId === selfUserId
              ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
              : "border-rose-400/50 bg-rose-500/20 text-rose-200"
          }`}
        >
          {winnerId === selfUserId
            ? `🏆 BẠN VỀ ĐÍCH TRƯỚC VỚI TỐC ĐỘ ${myProg.wpm} WPM!`
            : `⚡ ${opponentName} đã về đích trước (${oppProg.wpm} WPM)!`}
        </div>
      ) : (
        <div className="space-y-3 text-center">
          <div className="text-xs text-slate-400">
            Gõ chính xác cụm từ khóa lập trình bên dưới (tự qua từ ngay khi gõ đúng):
          </div>
          <div className="rounded-2xl border border-cyan-400/35 bg-cyan-950/35 px-4 py-3 font-mono text-xl font-black tracking-wide text-cyan-200">
            {currentWord}
          </div>
          <input
            type="text"
            autoFocus
            value={typed}
            onChange={(e) => handleInput(e.target.value)}
            placeholder="Gõ trực tiếp bằng bàn phím PC..."
            className={`w-full rounded-xl border bg-slate-950 px-4 py-2.5 text-center font-mono text-base font-bold text-white focus:outline-none ${
              isPrefixOk
                ? "border-cyan-400"
                : "border-rose-500 bg-rose-950/30 text-rose-200"
            }`}
          />
        </div>
      )}
    </div>
  );
}

// ======================= 3. ĐẤU TRÍ THUẬT TOÁN 5 HIỆP 1v1 =======================
function CodeDuel1v1({
  match,
  selfUserId,
  opponentId,
  opponentName,
  onEmitPvp,
  onApplyLocalPvp,
  onWin,
}: {
  match: ActivePvpMatch;
  selfUserId: string;
  opponentId: string;
  opponentName: string;
  onEmitPvp: (pkt: PvpPacket) => void;
  onApplyLocalPvp: (updater: (prev: ActivePvpMatch) => ActivePvpMatch) => void;
  onWin: () => void;
}) {
  const questions = useMemo(
    () => generateCodeDuelQuestions(match.seed, 5),
    [match.seed]
  );
  const questionShownAtRef = useRef<number>(0);
  const announcedRef = useRef(false);

  const myAnswers = useMemo(
    () => match.duelAnswersByUser[selfUserId] ?? {},
    [match.duelAnswersByUser, selfUserId]
  );
  const oppAnswers = useMemo(
    () => match.duelAnswersByUser[opponentId] ?? {},
    [match.duelAnswersByUser, opponentId]
  );

  const myAnsweredCount = Object.keys(myAnswers).length;
  const oppAnsweredCount = Object.keys(oppAnswers).length;
  const currentIdx = Math.min(questions.length - 1, myAnsweredCount);
  const finishedBoth =
    myAnsweredCount >= questions.length && oppAnsweredCount >= questions.length;

  useEffect(() => {
    questionShownAtRef.current = Date.now();
  }, [myAnsweredCount, match.seed]);

  const sumPoints = (rec: Record<number, { opt: number; pts: number }>) =>
    Object.values(rec).reduce((s, x) => s + x.pts, 0);

  const myScore = sumPoints(myAnswers);
  const oppScore = sumPoints(oppAnswers);

  useEffect(() => {
    if (!finishedBoth) {
      announcedRef.current = false;
      return;
    }
    if (myScore > oppScore && !announcedRef.current) {
      announcedRef.current = true;
      playArcadeTone(880, "triangle", 0.3, 0.14);
      onWin();
    }
  }, [finishedBoth, myScore, onWin, oppScore]);

  const submitAnswer = useCallback(
    (optIdx: number) => {
      if (myAnsweredCount >= questions.length) return;
      const qIdx = myAnsweredCount;
      const q = questions[qIdx];
      const isCorrect = optIdx === q.correctIndex;
      const elapsedSec = (Date.now() - questionShownAtRef.current) / 1000;
      const speedBonus = Math.max(0, Math.round(50 - elapsedSec * 6));
      const pts = isCorrect ? 100 + speedBonus : 0;

      playArcadeTone(isCorrect ? 740 : 180, isCorrect ? "triangle" : "sawtooth", 0.14, 0.1);
      onApplyLocalPvp((prev) => ({
        ...prev,
        duelAnswersByUser: {
          ...prev.duelAnswersByUser,
          [selfUserId]: {
            ...(prev.duelAnswersByUser[selfUserId] ?? {}),
            [qIdx]: { opt: optIdx, pts },
          },
        },
      }));
      onEmitPvp({
        action: "duel_answer",
        matchId: match.matchId,
        userId: selfUserId,
        questionIndex: qIdx,
        selectedOption: optIdx,
        pointsEarned: pts,
      });
    },
    [
      match.matchId,
      myAnsweredCount,
      onApplyLocalPvp,
      onEmitPvp,
      questions,
      selfUserId,
    ]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (myAnsweredCount >= questions.length) return;
      const m = /^Digit([1-4])$/.exec(e.code);
      if (m) {
        e.preventDefault();
        submitAnswer(Number(m[1]) - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [myAnsweredCount, questions.length, submitAnswer]);

  const q = questions[currentIdx];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-emerald-400/25 bg-slate-950/80 px-4 py-2.5 text-xs font-bold">
        <span className="text-cyan-300">
          🔵 Bạn: {myScore}đ ({myAnsweredCount}/5)
        </span>
        <span className="text-orange-300">
          🟠 {opponentName}: {oppScore}đ ({oppAnsweredCount}/5)
        </span>
      </div>

      {myAnsweredCount >= questions.length ? (
        <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-5 text-center">
          {finishedBoth ? (
            <div className="space-y-1">
              <div className="text-lg font-black text-amber-300">
                {myScore > oppScore
                  ? "🏆 BẠN CHIẾN THẮNG ĐẤU TRÍ THUẬT TOÁN!"
                  : myScore === oppScore
                    ? "🤝 KẾT QUẢ HÒA CÂN TÀI CÂN SỨC!"
                    : `👏 ${opponentName} THẮNG HIỆP NÀY!`}
              </div>
              <div className="text-xs text-slate-300">
                Tỉ số điểm: {myScore}đ — {oppScore}đ
              </div>
            </div>
          ) : (
            <div className="text-sm font-bold text-teal-200">
              ✅ Bạn đã hoàn thành 5/5 câu ({myScore}đ) — đang chờ {opponentName} trả lời nốt...
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/85 p-4">
          <div className="text-[11px] font-bold text-emerald-300">
            HIỆP {myAnsweredCount + 1} / 5 · Bấm phím 1–4 hoặc Click chuột thật nhanh:
          </div>
          <h3 className="text-sm font-bold text-white">{q.prompt}</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {q.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => submitAnswer(idx)}
                className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left text-xs font-semibold text-white transition-colors hover:border-emerald-400 hover:bg-emerald-500/20"
              >
                <kbd className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-200">
                  {idx + 1}
                </kbd>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ======================= DIALOG SONG ĐẤU 1v1 TỔNG =======================
export function PvpDuelDialog({
  open,
  selfUserId,
  onlinePlayers,
  match,
  onClose,
  onSendInvite,
  onEmitPvp,
  onApplyLocalPvp,
  onLeaveMatch,
  onVictoryCelebrate,
}: PvpDuelDialogProps) {
  const [selectedKind, setSelectedKind] = useState<PvpGameKind>("typing_race");

  if (!open) return null;

  const classmates = onlinePlayers.filter((p) => p.userId !== selfUserId);
  const opponentId = match
    ? match.hostId === selfUserId
      ? match.guestId
      : match.hostId
    : "";
  const opponentName = match
    ? match.hostId === selfUserId
      ? match.guestName
      : match.hostName
    : "";
  const activeModeMeta =
    PVP_GAME_MODES.find((m) => m.id === (match?.gameKind ?? selectedKind)) ??
    PVP_GAME_MODES[0];

  const handleRematch = (nextKind: PvpGameKind) => {
    if (!match) return;
    const newSeed = Date.now();
    onApplyLocalPvp((prev) =>
      createInitialPvpMatch({
        matchId: prev.matchId,
        gameKind: nextKind,
        seed: newSeed,
        hostId: prev.hostId,
        hostName: prev.hostName,
        guestId: prev.guestId,
        guestName: prev.guestName,
        status: "active",
      })
    );
    onEmitPvp({
      action: "rematch",
      matchId: match.matchId,
      gameKind: nextKind,
      newSeed,
      fromId: selfUserId,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0E1A28] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-teal-700/80 via-cyan-800/80 to-slate-900 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">
              <Swords className="size-4.5 text-amber-300" />
            </span>
            <div>
              <h2 className="text-base font-black">
                {match
                  ? `⚔️ Song Đấu 1v1: Bạn vs ${opponentName}`
                  : "⚔️ Đấu Trường Song Đấu 1v1 Trực Tiếp (PC)"}
              </h2>
              <p className="text-xs text-teal-100">
                {match
                  ? `${activeModeMeta.emoji} ${activeModeMeta.name} · Đồng bộ Realtime 0 lưu DB`
                  : "Chọn bộ môn và gửi lời thách đấu trực tiếp tới bạn cùng lớp đang online!"}
              </p>
            </div>
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            className="rounded-full text-white hover:bg-white/15"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {!match ? (
            <div className="space-y-4">
              {/* Chọn 1 trong 3 môn đấu 1v1 */}
              <div>
                <div className="mb-2 text-xs font-bold text-slate-300">
                  1. Chọn bộ môn thách đấu 1v1:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {PVP_GAME_MODES.map((m) => {
                    const active = selectedKind === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedKind(m.id)}
                        className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-all ${
                          active
                            ? "border-teal-400 bg-teal-500/25 text-white shadow-sm"
                            : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-2xl">{m.emoji}</span>
                          {active && (
                            <CheckCircle2 className="size-4 text-teal-300" />
                          )}
                        </div>
                        <span className="text-xs font-bold">{m.shortName}</span>
                        <span className="text-[11px] leading-snug text-slate-400">
                          {m.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chọn đối thủ đang online */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Users className="size-3.5 text-teal-300" />
                  2. Chọn bạn cùng lớp đang online ({classmates.length}):
                </div>
                {classmates.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center text-xs text-slate-400">
                    Hiện chưa có bạn nào khác đang online trong Phòng 3D. Mở thêm 1 tài khoản bạn học cùng lớp để song đấu 1v1 ngay!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {classmates.map((p) => (
                      <div
                        key={p.userId}
                        className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
                      >
                        <div className="truncate pr-2">
                          <div className="truncate text-xs font-bold text-white">
                            {p.role === "teacher" ? "👑 " : "🧑‍💻 "}
                            {p.fullName}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Đang online trong phòng 3D
                          </div>
                        </div>
                        <Button
                          size="xs"
                          onClick={() => onSendInvite(p, selectedKind)}
                          className="shrink-0 gap-1 bg-amber-400 font-bold text-slate-950 hover:bg-amber-300"
                        >
                          <Swords className="size-3" />
                          Thách đấu
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : match.status === "pending_host" ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <div className="flex size-14 animate-pulse items-center justify-center rounded-2xl bg-amber-400/20 text-3xl">
                ⚔️
              </div>
              <div className="text-sm font-bold text-white">
                Đã gửi lời thách đấu {activeModeMeta.shortName} tới {opponentName}!
              </div>
              <p className="text-xs text-slate-400">
                Đang chờ {opponentName} bấm Chấp nhận trên màn hình...
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={onLeaveMatch}
                className="border-white/15 bg-white/5 text-white hover:bg-white/15"
              >
                Hủy lời mời
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {match.gameKind === "caro_7x7" && (
                <Caro7x7Board
                  match={match}
                  selfUserId={selfUserId}
                  onEmitPvp={onEmitPvp}
                  onApplyLocalPvp={onApplyLocalPvp}
                  onWin={() =>
                    onVictoryCelebrate(opponentName, activeModeMeta.shortName, 350)
                  }
                />
              )}
              {match.gameKind === "typing_race" && (
                <TypingRace1v1
                  match={match}
                  selfUserId={selfUserId}
                  opponentId={opponentId}
                  opponentName={opponentName}
                  onEmitPvp={onEmitPvp}
                  onApplyLocalPvp={onApplyLocalPvp}
                  onWin={() =>
                    onVictoryCelebrate(opponentName, activeModeMeta.shortName, 450)
                  }
                />
              )}
              {match.gameKind === "code_duel" && (
                <CodeDuel1v1
                  match={match}
                  selfUserId={selfUserId}
                  opponentId={opponentId}
                  opponentName={opponentName}
                  onEmitPvp={onEmitPvp}
                  onApplyLocalPvp={onApplyLocalPvp}
                  onWin={() =>
                    onVictoryCelebrate(opponentName, activeModeMeta.shortName, 400)
                  }
                />
              )}

              {/* Thanh đổi môn / Tái đấu / Rời trận */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="xs"
                    onClick={() => handleRematch(match.gameKind)}
                    className="gap-1 bg-teal-600 font-bold text-white hover:bg-teal-500"
                  >
                    <RotateCcw className="size-3" />
                    Đấu ván mới
                  </Button>
                  {PVP_GAME_MODES.filter((m) => m.id !== match.gameKind).map((m) => (
                    <Button
                      key={m.id}
                      size="xs"
                      variant="outline"
                      onClick={() => handleRematch(m.id)}
                      className="border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
                    >
                      Đổi sang {m.emoji} {m.shortName}
                    </Button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      onVictoryCelebrate(opponentName, activeModeMeta.shortName, 0)
                    }
                    className="gap-1 text-amber-200 hover:bg-white/10"
                  >
                    <Trophy className="size-3" />
                    <Share2 className="size-3" />
                    Gửi lời khen
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={onLeaveMatch}
                    className="text-rose-300 hover:bg-rose-500/20"
                  >
                    Rời bàn đấu
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
