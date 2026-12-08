"use client";

import { CheckCircle2, Coins, Compass, Lock, Sparkles, Trophy, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
  CITY_KNOWLEDGE_CRYSTALS,
  CITY_QUESTS,
  CITY_VEHICLES,
  computePassportLevel,
  type CityNpcPedestrian,
  type CityPassportState,
  type CityVehicleId,
  type NpcQuizQuestion,
} from "@/lib/classroom3d/city-life";

export interface CityNpcQuizDialogProps {
  npc: CityNpcPedestrian | null;
  solvedQuizIds: string[];
  onClose: () => void;
  onSolvedQuiz: (quiz: NpcQuizQuestion, npc: CityNpcPedestrian) => void;
}

/** 💬 Hộp thoại Trò chuyện & Đố vui Kiến thức Lập trình cùng Người đi bộ NPC nhận Xu + XP! */
export function CityNpcQuizDialog({
  npc,
  solvedQuizIds,
  onClose,
  onSolvedQuiz,
}: CityNpcQuizDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!npc) return;
    if (npc.quizzes && npc.quizzes.length > 0) {
      const firstUnsolved = npc.quizzes.findIndex((q) => !solvedQuizIds.includes(q.id));
      setQuizIdx(firstUnsolved >= 0 ? firstUnsolved : 0);
    } else {
      setQuizIdx(0);
    }
    setSelectedIdx(null);
  }, [npc, solvedQuizIds]);

  if (!mounted || !npc) return null;

  const quizzes = npc.quizzes ?? [];
  const activeQuiz: NpcQuizQuestion | undefined = quizzes[quizIdx];
  const alreadySolved = activeQuiz ? solvedQuizIds.includes(activeQuiz.id) : false;
  const isCorrect =
    activeQuiz && selectedIdx !== null && selectedIdx === activeQuiz.correctIndex;

  const handleChooseOption = (idx: number) => {
    if (!activeQuiz) return;
    setSelectedIdx(idx);
    if (idx === activeQuiz.correctIndex && !solvedQuizIds.includes(activeQuiz.id)) {
      onSolvedQuiz(activeQuiz, npc);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-cyan-400/30 bg-slate-900/95 p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          aria-label="Đóng hội thoại"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Thông tin Người đi bộ NPC */}
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-500/20 to-cyan-500/20 text-2xl">
            {activeQuiz ? "🧠" : "👋"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-white">{npc.name}</h3>
              <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-200">
                {npc.roleBadge}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">{npc.greeting}</p>
          </div>
        </div>

        {activeQuiz ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-700/80 bg-slate-950/70 p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-300">
                  📚 Chủ đề: {activeQuiz.topic}
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                  {alreadySolved
                    ? "✅ Đã nhận thưởng"
                    : `+${activeQuiz.rewardXp} XP · +${activeQuiz.rewardCoins} Xu`}
                </span>
              </div>
              <p className="text-sm leading-relaxed font-semibold text-white">
                {activeQuiz.question}
              </p>
            </div>

            <div className="space-y-2">
              {activeQuiz.options.map((opt, idx) => {
                const picked = selectedIdx === idx;
                const showRight = selectedIdx !== null && idx === activeQuiz.correctIndex;
                const showWrong = picked && idx !== activeQuiz.correctIndex;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleChooseOption(idx)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      showRight
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-100"
                        : showWrong
                          ? "border-rose-400 bg-rose-500/20 text-rose-100"
                          : "border-slate-700/80 bg-slate-800/70 text-slate-200 hover:border-cyan-400/60 hover:bg-slate-800"
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900/90 text-xs font-bold text-cyan-300">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>

            {selectedIdx !== null && (
              <div
                className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                  isCorrect
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                    : "border-amber-400/40 bg-amber-500/15 text-amber-100"
                }`}
              >
                {isCorrect ? (
                  <>
                    <p className="font-bold text-emerald-300">
                      🎉 Chính xác tuyệt đối!
                    </p>
                    <p className="mt-1">{activeQuiz.explanation}</p>
                  </>
                ) : (
                  <p className="font-semibold">
                    💡 Chưa chính xác rồi! Em thử đọc kỹ lại đề và chọn phương án khác nhé!
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              {quizzes.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx((prev) => (prev + 1) % quizzes.length);
                    setSelectedIdx(null);
                  }}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                >
                  Câu đố khác ({quizIdx + 1}/{quizzes.length}) ➡️
                </button>
              ) : (
                <span className="text-xs text-slate-400">
                  Mẹo: Dạo phố gặp thêm chuyên gia khác để săn đủ Xu mở Siêu xe!
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-4 py-2 text-xs font-bold text-slate-950 shadow transition hover:brightness-110"
              >
                Tiếp tục dạo phố
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-4 text-sm text-slate-200">
              “{npc.ambientQuotes[0] ?? npc.greeting}”
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
              >
                Chào tạm biệt 👋
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export interface CityPassportDialogProps {
  open: boolean;
  passport: CityPassportState;
  isDriving: boolean;
  onClose: () => void;
  onSelectVehicle: (vehicleId: CityVehicleId, startDrivingNow: boolean) => void;
  onUnlockVehicle: (vehicleId: CityVehicleId) => void;
}

/** 🎯 Hộ Chiếu Thành Phố CodeLuma: 6 Nhiệm Vụ Học Tập & Giải Trí + Gara 4 Phương Tiện Đô Thị [V] */
export function CityPassportDialog({
  open,
  passport,
  isDriving,
  onClose,
  onSelectVehicle,
  onUnlockVehicle,
}: CityPassportDialogProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !open) return null;

  const levelInfo = computePassportLevel(passport.xp);
  const xpPct = Math.min(100, Math.round((passport.xp / levelInfo.nextLevelXp) * 100));

  return createPortal(
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-cyan-400/35 bg-slate-900/95 p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          aria-label="Đóng Hộ chiếu Thành phố"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header Cấp độ Học viên + Xu + Tinh thể */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/50 p-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-cyan-500/20 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                CẤP {levelInfo.level}
              </span>
              <h2 className="text-lg font-extrabold text-white">{levelInfo.title}</h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-slate-300">
                ⭐ {passport.xp} / {levelInfo.nextLevelXp} XP
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2">
              <Coins className="h-4 w-4 text-amber-300" />
              <span className="text-sm font-extrabold text-amber-200">
                {passport.coins} Xu
              </span>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2">
              <Sparkles className="h-4 w-4 text-sky-300" />
              <span className="text-sm font-bold text-sky-200">
                💎 {passport.collectedCrystals.length}/{CITY_KNOWLEDGE_CRYSTALS.length}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {/* CỘT 1: 6 NHIỆM VỤ KHÁM PHÁ & HỌC TẬP */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold tracking-wide text-cyan-300 uppercase">
                <Trophy className="h-4 w-4" />
                Nhiệm Vụ Thành Phố ({passport.completedQuests.length}/{CITY_QUESTS.length})
              </h3>
              <span className="text-[11px] text-slate-400">Tự động lưu trên máy</span>
            </div>

            <div className="space-y-2.5">
              {CITY_QUESTS.map((q) => {
                const cur = passport.questProgress[q.id] ?? 0;
                const done = passport.completedQuests.includes(q.id);
                const pct = Math.min(100, Math.round((cur / q.target) * 100));

                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-3 transition ${
                      done
                        ? "border-emerald-400/40 bg-emerald-500/10"
                        : "border-slate-800 bg-slate-950/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-white">
                        <span className="text-base">{q.emoji}</span>
                        <span>{q.title}</span>
                      </div>
                      {done ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Xong
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                          +{q.rewardCoins} Xu
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            done ? "bg-emerald-400" : "bg-cyan-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {cur}/{q.target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CỘT 2: GARA 4 PHƯƠNG TIỆN ĐÔ THỊ [V] */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold tracking-wide text-amber-300 uppercase">
                <Compass className="h-4 w-4" />
                Gara Phương Tiện Đô Thị [V]
              </h3>
              <span className="text-[11px] text-slate-400">
                Phím [V] gọi / cất xe
              </span>
            </div>

            <div className="space-y-2.5">
              {CITY_VEHICLES.map((veh) => {
                const unlocked = passport.unlockedVehicles.includes(veh.id);
                const selected = passport.selectedVehicle === veh.id;
                const canAfford = passport.coins >= veh.costCoins;

                return (
                  <div
                    key={veh.id}
                    className={`rounded-xl border p-3 transition ${
                      selected
                        ? "border-cyan-400 bg-cyan-500/15"
                        : "border-slate-800 bg-slate-950/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{veh.emoji}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-white">
                              {veh.name}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                              {veh.speed} m/s
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">{veh.desc}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      {unlocked ? (
                        <>
                          {!selected && (
                            <button
                              type="button"
                              onClick={() => onSelectVehicle(veh.id, false)}
                              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/60"
                            >
                              Chọn xe
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onSelectVehicle(veh.id, true);
                              onClose();
                            }}
                            className="rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-500 px-3 py-1 text-xs font-bold text-slate-950 transition hover:brightness-110"
                          >
                            {selected && isDriving ? "Đang lái ngoài phố" : "Lái ngay [V]"}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUnlockVehicle(veh.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            canAfford
                              ? "bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 hover:brightness-110"
                              : "cursor-not-allowed border border-slate-700 bg-slate-800/80 text-slate-400"
                          }`}
                        >
                          <Lock className="h-3.5 w-3.5" />
                          {canAfford
                            ? `Mở khóa (${veh.costCoins} Xu)`
                            : `Cần ${veh.costCoins} Xu (thiếu ${veh.costCoins - passport.coins} Xu)`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
