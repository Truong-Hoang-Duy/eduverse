"use client";

import { BookOpen, CheckCircle2, Trophy, Wrench, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  BUGDEX_SPECIES_CATALOG,
  EXPO_OSCAR_CATEGORIES,
  type CityBugMonster,
  type ExpoOscarVoteMap,
  computeExpoOscarStandings,
} from "@/lib/classroom3d/pedagogy-upgrades";
import type {
  ClassroomProjectItem,
  ServerRackTask,
} from "@/lib/classroom3d/types";

/** 1. Hộp thoại Bắt & Fix Quái Vật Bug ngoài Thành phố 3D! */
export function BugCatchQuizDialog({
  bug,
  onClose,
  onSolved,
}: {
  bug: CityBugMonster | null;
  onClose: () => void;
  onSolved: (bug: CityBugMonster) => void;
}) {
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);

  if (!bug) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-rose-400/40 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-rose-600/90 to-orange-600/90 px-5 py-3.5">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-amber-200 uppercase">
              🐛 Săn Bug Thực Tế Ảo · {bug.districtLabel}
            </div>
            <h3 className="text-base font-black">{bug.name}</h3>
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

        <div className="space-y-4 p-5">
          <p className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-sm font-semibold leading-relaxed text-slate-100">
            {bug.question}
          </p>

          <div className="space-y-2">
            {bug.options.map((opt, idx) => {
              const isWrong = wrongIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (idx === bug.correctIndex) {
                      setWrongIndex(null);
                      onSolved(bug);
                    } else {
                      setWrongIndex(idx);
                    }
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-xs font-bold transition-all ${
                    isWrong
                      ? "border-rose-500 bg-rose-500/25 text-rose-200"
                      : "border-white/15 bg-white/5 text-white hover:border-teal-400 hover:bg-teal-500/20"
                  }`}
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-[11px] font-black">
                    {idx + 1}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {wrongIndex !== null && (
            <p className="text-center text-xs font-semibold text-rose-300">
              Chưa chuẩn rồi, đọc kỹ đề và chọn phương án Fix Bug khác nhé!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** 2. Sổ Bách Khoa BugDex 10 Loài Quái Vật Bug Lập Trình! */
export function BugDexCollectionDialog({
  open,
  unlockedSpecies,
  activeHuntCount,
  onClose,
}: {
  open: boolean;
  unlockedSpecies: string[];
  activeHuntCount: number;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-teal-400/40 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-teal-700/90 to-indigo-800/90 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="size-5 text-amber-300" />
            <div>
              <h3 className="text-base font-black">
                📖 Sổ Bách Khoa BugDex ({unlockedSpecies.length}/
                {BUGDEX_SPECIES_CATALOG.length} loài)
              </h3>
              <p className="text-xs text-slate-200">
                {activeHuntCount > 0
                  ? `Đang có ${activeHuntCount} Quái Vật Bug lẩn trốn ngoài 12 khu phố!`
                  : "Nhờ thầy bấm '🐛 Thả 10 Bug Bài Hôm Nay' để đi săn khắp thành phố!"}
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

        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {BUGDEX_SPECIES_CATALOG.map((spec) => {
            const caught = unlockedSpecies.includes(spec.species);
            return (
              <div
                key={spec.species}
                className={`rounded-2xl border p-3.5 transition ${
                  caught
                    ? "border-emerald-400/45 bg-emerald-500/12"
                    : "border-white/10 bg-white/5 opacity-75"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black">
                    {caught ? `${spec.emoji} ${spec.name}` : `❓ ??? (${spec.districtLabel})`}
                  </span>
                  {caught && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="size-3" />
                      Đã thu phục
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-300">
                  {caught
                    ? spec.lore
                    : `Nơi xuất hiện: ${spec.districtLabel} — Bắn tia [F] hoặc nhấn [E] để bắt!`}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** 3. Lễ Trao Giải Oscar Demo Day CodeLuma (Top 3 Bục Vàng + 3 Giải Chuyên Môn)! */
export function OscarCeremonyDialog({
  open,
  projects,
  votes,
  classCode,
  onClose,
  onSelectProject,
}: {
  open: boolean;
  projects: ClassroomProjectItem[];
  votes: ExpoOscarVoteMap;
  classCode: string;
  onClose: () => void;
  onSelectProject?: (project: ClassroomProjectItem) => void;
}) {
  if (!open) return null;
  const { podiumTop3, categoryWinners } = computeExpoOscarStandings(
    projects,
    votes
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-amber-400/50 bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-amber-400/25 bg-gradient-to-r from-amber-500/25 via-fuchsia-600/25 to-amber-500/25 px-6 py-4">
          <div className="flex items-center gap-3">
            <Trophy className="size-7 text-amber-300" />
            <div>
              <div className="text-[11px] font-black tracking-widest text-amber-300 uppercase">
                ✦ GALA VINH DANH SẢN PHẨM CUỐI KHÓA · LỚP {classCode} ✦
              </div>
              <h2 className="text-lg font-black">
                🏆 Lễ Trao Giải Oscar Demo Day CodeLuma
              </h2>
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

        <div className="space-y-5 overflow-y-auto p-6">
          {/* Bục Vàng Top 3 Chung Cuộc */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {podiumTop3.length === 0 ? (
              <p className="col-span-3 py-8 text-center text-sm text-slate-300">
                Lớp chưa có sản phẩm nào trong Phố Triển lãm để bình chọn.
              </p>
            ) : (
              podiumTop3.map((item, idx) => {
                const medals = ["🥇 QUÁN QUÂN", "🥈 Á QUÂN", "🥉 QUÝ QUÂN"];
                return (
                  <button
                    key={item.project.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectProject?.(item.project);
                    }}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition hover:scale-[1.02] ${
                      idx === 0
                        ? "border-amber-300 bg-gradient-to-b from-amber-500/30 to-amber-900/20 shadow-lg"
                        : "border-white/15 bg-white/8"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black text-amber-300">
                        {medals[idx]}
                      </div>
                      <div className="mt-1 line-clamp-2 text-sm font-black text-white">
                        {item.project.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-300">
                        {item.project.authorName}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-xs font-bold text-amber-200">
                      <span>Tổng bình chọn</span>
                      <span>⭐ {item.totalVotes} phiếu</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* 3 Giải Chuyên Môn */}
          <div className="space-y-2">
            <h4 className="text-xs font-black tracking-wider text-slate-300 uppercase">
              🎖️ Các Giải Thưởng Chuyên Môn Xuất Sắc
            </h4>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {EXPO_OSCAR_CATEGORIES.map((cat) => {
                const win = categoryWinners[cat.id];
                return (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-white/12 bg-white/5 p-3.5"
                  >
                    <div className="text-xs font-bold text-amber-200">
                      {cat.emoji} {cat.label}
                    </div>
                    {win ? (
                      <div className="mt-1.5">
                        <div className="text-sm font-black text-white">
                          {win.project.name}
                        </div>
                        <div className="text-xs text-slate-300">
                          {win.project.authorName} · {win.votes} huy hiệu
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 text-xs text-slate-400">
                        Chưa có phiếu — mở quầy Triển lãm để dán huy hiệu!
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 4. Hộp thoại Vá Lỗi Tủ Server khẩn cấp trong Mini-Game Giải Cứu Trạm Server! */
export function ServerRackPatchDialog({
  rack,
  onClose,
  onPatched,
}: {
  rack: ServerRackTask | null;
  onClose: () => void;
  onPatched: (rackId: string) => void;
}) {
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  if (!rack) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-rose-400/50 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-rose-700/90 px-5 py-3">
          <span className="flex items-center gap-2 text-sm font-black">
            <Wrench className="size-4" />
            Vá Khẩn Cấp · {rack.label}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 hover:bg-white/15"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-3 p-5">
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 p-3 text-xs font-bold text-rose-100">
            {rack.bugPrompt}
          </div>
          <div className="space-y-2">
            {rack.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (idx === rack.correctIndex) {
                    setWrongIdx(null);
                    onPatched(rack.id);
                  } else {
                    setWrongIdx(idx);
                  }
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                  wrongIdx === idx
                    ? "border-rose-500 bg-rose-500/30 text-rose-200"
                    : "border-white/15 bg-white/5 hover:border-emerald-400 hover:bg-emerald-500/20"
                }`}
              >
                <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px]">
                  {idx + 1}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
