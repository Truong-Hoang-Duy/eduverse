"use client";

import { Crown, Gamepad2, Share2, Swords, Trophy, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  ARCADE_MACHINES,
  ARCADE_MACHINE_BY_ID,
  computeArcadeRank,
  type ArcadeMachineId,
} from "@/lib/classroom3d/arcade-machines";
import { DESK_STATIONS, type DeskStationId } from "@/lib/classroom3d/desk-stations";
import {
  computeOverallSessionChampions,
  type SessionLeaderboardMap,
} from "@/lib/classroom3d/live-arcade-pvp";

import {
  ClawGachaGame,
  HoopShotGame,
  RhythmDdrGame,
  TurboRacerGame,
} from "./arcade-games-action";
import {
  AirHockeyGame,
  BugDefenseGame,
  MinesweeperProGame,
  PacCoderGame,
} from "./arcade-games-tactical";

export interface ArcadeMachineDialogProps {
  open: boolean;
  initialMachineId: ArcadeMachineId;
  initialShowHallOfFame?: boolean;
  sessionLeaderboard?: SessionLeaderboardMap;
  onClose: () => void;
  onLaunchDeskStation?: (stationId: DeskStationId) => void;
  onOpenPvpDuel?: () => void;
  onLiveScore?: (
    gameKey: string,
    gameLabel: string,
    gameEmoji: string,
    score: number
  ) => void;
  onShareAchievement: (message: string) => void;
}

function readBestScore(storageKey: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function loadArcadeBestScore(machineId: ArcadeMachineId): number {
  return readBestScore(`codeluma_arcade_best_${machineId}`);
}

export function ArcadeMachineDialog({
  open,
  initialMachineId,
  initialShowHallOfFame = false,
  sessionLeaderboard = {},
  onClose,
  onLaunchDeskStation,
  onOpenPvpDuel,
  onLiveScore,
  onShareAchievement,
}: ArcadeMachineDialogProps) {
  const [machineId, setMachineId] = useState<ArcadeMachineId>(initialMachineId);
  const [showHallOfFame, setShowHallOfFame] = useState(initialShowHallOfFame);
  const [sessionScore, setSessionScore] = useState(0);
  const [bestByMachine, setBestByMachine] = useState<Record<ArcadeMachineId, number>>(
    () =>
      Object.fromEntries(
        ARCADE_MACHINES.map((m) => [m.id, loadArcadeBestScore(m.id)])
      ) as Record<ArcadeMachineId, number>
  );

  const machine = ARCADE_MACHINE_BY_ID[machineId];
  const bestScore = bestByMachine[machineId] ?? 0;
  const rank = computeArcadeRank(machineId, Math.max(bestScore, sessionScore));

  const handleScoreUpdate = useCallback(
    (nextScore: number) => {
      setSessionScore(nextScore);
      const m = ARCADE_MACHINE_BY_ID[machineId];
      if (nextScore > 0) {
        onLiveScore?.(`arcade:${machineId}`, m.shortName, m.emoji, nextScore);
      }
      setBestByMachine((prev) => {
        const currentBest = prev[machineId] ?? 0;
        if (nextScore <= currentBest) return prev;
        try {
          window.localStorage.setItem(
            `codeluma_arcade_best_${machineId}`,
            String(nextScore)
          );
        } catch {
          // ignore
        }
        return { ...prev, [machineId]: nextScore };
      });
    },
    [machineId, onLiveScore]
  );

  const overallChampions = useMemo(
    () => computeOverallSessionChampions(sessionLeaderboard),
    [sessionLeaderboard]
  );

  if (!open) return null;

  const totalArcadePoints = ARCADE_MACHINES.reduce(
    (sum, m) => sum + (bestByMachine[m.id] ?? 0),
    0
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0D1824] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Máy Game Arcade */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3"
          style={{
            background: `linear-gradient(90deg, ${machine.accentHex}40 0%, rgba(13,24,36,0.96) 72%)`,
          }}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-white/10 text-2xl shadow-inner">
              {showHallOfFame ? "🏆" : machine.emoji}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal-200">
                  {showHallOfFame
                    ? "HALL OF FAME"
                    : `ARCADE #${machine.machineNumber}`}
                </span>
                <h2 className="text-sm font-black sm:text-base">
                  {showHallOfFame
                    ? "Bảng Vàng Kỷ Lục & Kho 24 Game"
                    : machine.name}
                </h2>
                {!showHallOfFame && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${rank.colorClass}`}
                  >
                    {rank.emoji} {rank.label}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300">
                {showHallOfFame
                  ? `Tổng điểm kỷ lục Phòng Game của bạn: ${totalArcadePoints.toLocaleString("vi-VN")} XP`
                  : machine.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!showHallOfFame && bestScore > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                <Trophy className="size-3" />
                {bestScore}
              </span>
            )}
            {onOpenPvpDuel && (
              <Button
                size="xs"
                onClick={onOpenPvpDuel}
                className="gap-1 rounded-full bg-rose-500/25 font-bold text-rose-100 hover:bg-rose-500/40"
              >
                <Swords className="size-3.5 text-amber-300" />
                <span>Đấu 1v1</span>
              </Button>
            )}
            <Button
              size="xs"
              onClick={() => setShowHallOfFame((v) => !v)}
              className={`gap-1 rounded-full font-bold ${
                showHallOfFame
                  ? "bg-teal-500 text-slate-950 hover:bg-teal-400"
                  : "bg-amber-400/20 text-amber-200 hover:bg-amber-400/35"
              }`}
            >
              <Crown className="size-3.5" />
              <span>{showHallOfFame ? "Quay lại chơi" : "Kho 24 Game"}</span>
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={onClose}
              className="rounded-full text-slate-300 hover:bg-white/15 hover:text-white"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Dải chọn nhanh 8 Máy Arcade */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-white/10 bg-slate-950/60 px-3 py-2 scrollbar-slim">
          {ARCADE_MACHINES.map((m) => {
            const active = !showHallOfFame && m.id === machineId;
            const mBest = bestByMachine[m.id] ?? 0;
            const mRank = computeArcadeRank(m.id, mBest);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMachineId(m.id);
                  setSessionScore(0);
                  setShowHallOfFame(false);
                }}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? "border-teal-400 bg-teal-500/30 text-white shadow-xs"
                    : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                }`}
              >
                <span>{m.emoji}</span>
                <span>{m.shortName}</span>
                {mBest > 0 && (
                  <span className="text-[10px]">{mRank.emoji}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Khu hiển thị Game hoặc Bảng Vàng Kho 24 Game */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {showHallOfFame ? (
            <div className="space-y-4">
              {/* Bảng Tổng Sắp Cao Thủ Trực Tiếp Trong Buổi Học (0 DB) */}
              <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-500/15 via-teal-500/10 to-slate-900 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-black tracking-wide text-amber-300 uppercase">
                    <Trophy className="size-3.5" /> Bảng Vàng Cao Thủ Phiên Học Trực Tiếp
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Realtime trong buổi học · 0 lưu DB
                  </span>
                </div>
                {overallChampions.length === 0 ? (
                  <p className="text-xs text-slate-300">
                    Chưa có điểm nào trong phiên học này — hãy chơi 1 ván bất kỳ để lên Top 1 ngay!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                    {overallChampions.slice(0, 6).map((ch, idx) => (
                      <div
                        key={ch.userId}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                          idx === 0
                            ? "border-amber-300/60 bg-amber-400/20 text-amber-100"
                            : "border-white/10 bg-white/5 text-slate-200"
                        }`}
                      >
                        <span className="truncate font-bold">
                          {idx === 0 ? "👑 " : idx === 1 ? "🥈 " : idx === 2 ? "🥉 " : `#${idx + 1} `}
                          {ch.fullName}
                        </span>
                        <span className="ml-2 shrink-0 font-mono text-[11px] font-black text-amber-300">
                          {ch.totalPoints}đ
                          {ch.crownsCount > 0 ? ` · ${ch.crownsCount}👑` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-black tracking-wide text-amber-300 uppercase">
                  <Crown className="size-3.5" /> 8 Máy Thùng Phòng Game Arcade
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ARCADE_MACHINES.map((m) => {
                    const b = bestByMachine[m.id] ?? 0;
                    const r = computeArcadeRank(m.id, b);
                    const liveTop = sessionLeaderboard[`arcade:${m.id}`]?.[0];
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setMachineId(m.id);
                          setSessionScore(0);
                          setShowHallOfFame(false);
                        }}
                        className="flex flex-col items-start gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left transition-all hover:border-teal-400/60 hover:bg-white/10"
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-2xl">{m.emoji}</span>
                          <span
                            className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${r.colorClass}`}
                          >
                            {r.emoji} {r.label}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white">
                          {m.shortName}
                        </div>
                        <div className="text-[11px] font-semibold text-amber-300">
                          Của bạn: {b}đ
                        </div>
                        {liveTop && (
                          <div className="w-full truncate rounded-md bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                            👑 {liveTop.fullName}: {liveTop.score}đ
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {onLaunchDeskStation && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-black tracking-wide text-teal-300 uppercase">
                    <Gamepad2 className="size-3.5" /> 16 Game & Ứng Dụng Dàn Máy Vi Tính
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {DESK_STATIONS.map((st) => {
                      const dBest = readBestScore(`codeluma_desk_best_${st.id}`);
                      const liveTop = sessionLeaderboard[`desk:${st.id}`]?.[0];
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onLaunchDeskStation(st.id)}
                          className="flex flex-col gap-0.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left text-xs transition-colors hover:border-sky-400/50 hover:bg-white/10"
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="flex items-center gap-1.5 truncate font-semibold">
                              <span>{st.emoji}</span>
                              <span className="truncate">{st.shortName}</span>
                            </span>
                            {dBest > 0 && (
                              <span className="ml-1 shrink-0 font-mono text-[10px] font-bold text-emerald-300">
                                {dBest}
                              </span>
                            )}
                          </div>
                          {liveTop && (
                            <div className="w-full truncate text-[10px] font-semibold text-amber-300">
                              👑 {liveTop.fullName}: {liveTop.score}đ
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {machineId === "turbo_racer" && (
                <TurboRacerGame onScoreUpdate={handleScoreUpdate} />
              )}
              {machineId === "claw_gacha" && (
                <ClawGachaGame onScoreUpdate={handleScoreUpdate} />
              )}
              {machineId === "rhythm_ddr" && (
                <RhythmDdrGame onScoreUpdate={handleScoreUpdate} />
              )}
              {machineId === "hoop_shot" && (
                <HoopShotGame onScoreUpdate={handleScoreUpdate} />
              )}
              {machineId === "air_hockey" && (
                <AirHockeyGame onScoreUpdate={handleScoreUpdate} />
              )}
              {machineId === "minesweeper" && (
                <MinesweeperProGame onScoreUpdate={handleScoreUpdate} />
              )}
              {machineId === "bug_defense" && (
                <BugDefenseGame onScoreUpdate={handleScoreUpdate} />
              )}
              {machineId === "pac_coder" && (
                <PacCoderGame onScoreUpdate={handleScoreUpdate} />
              )}
            </>
          )}
        </div>

        {/* Footer điều khiển & Khoe thành tích */}
        {!showHallOfFame && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/75 px-4 py-2.5 text-xs">
            <span className="text-[11px] text-slate-300">
              🎮 {machine.controlsHint}
            </span>
            <Button
              size="xs"
              onClick={() => {
                const top = Math.max(sessionScore, bestScore);
                const msg =
                  top > 0
                    ? `${machine.emoji} Đạt ${top} điểm (${rank.emoji} ${rank.label}) ở máy ${machine.shortName} tại Phòng Game!`
                    : `${machine.emoji} Đang chiến máy ${machine.shortName} cực cuốn ở Phòng Game Arcade!`;
                onShareAchievement(msg);
              }}
              className="gap-1.5 rounded-full bg-teal-600 text-white hover:bg-teal-500"
            >
              <Share2 className="size-3.5" />
              Khoe với cả lớp
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
