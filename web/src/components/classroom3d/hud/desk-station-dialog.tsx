"use client";

import { Code2, Gamepad2, Share2, Swords, Trophy, X } from "lucide-react";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import type { DeskStationMeta } from "@/lib/classroom3d/desk-stations";

import {
  BreakoutGame,
  FlappyGame,
  ParticleSandboxApp,
  SnakeGame,
  SpaceShooterGame,
  TetrisGame,
} from "./desk-games-arcade";
import {
  CaroAiGame,
  Game2048,
  MazeRobotGame,
  MemoryMatchGame,
  PianoSynthApp,
  PixelArtStudio,
  SimonSaysGame,
  TypingRaceGame,
  WhackABugGame,
} from "./desk-games-puzzle";

export interface DeskStationDialogProps {
  open: boolean;
  deskNumber: number;
  station: DeskStationMeta;
  onClose: () => void;
  onSwitchToVSCode: () => void;
  onOpenArcadeVault?: () => void;
  onOpenPvpDuel?: () => void;
  onLiveScore?: (
    gameKey: string,
    gameLabel: string,
    gameEmoji: string,
    score: number
  ) => void;
  onShareAchievement: (message: string) => void;
}

function loadBestScore(stationId: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(`codeluma_desk_best_${stationId}`);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function DeskStationDialog({
  open,
  deskNumber,
  station,
  onClose,
  onSwitchToVSCode,
  onOpenArcadeVault,
  onOpenPvpDuel,
  onLiveScore,
  onShareAchievement,
}: DeskStationDialogProps) {
  const [sessionScore, setSessionScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() =>
    loadBestScore(station.id)
  );

  const handleScoreUpdate = useCallback(
    (nextScore: number) => {
      setSessionScore(nextScore);
      if (nextScore > 0) {
        onLiveScore?.(
          `desk:${station.id}`,
          station.shortName,
          station.emoji,
          nextScore
        );
      }
      setBestScore((prev) => {
        const updated = Math.max(prev, nextScore);
        if (updated > prev && typeof window !== "undefined") {
          try {
            window.localStorage.setItem(
              `codeluma_desk_best_${station.id}`,
              String(updated)
            );
          } catch {
            // Bỏ qua nếu localStorage bị giới hạn
          }
        }
        return updated;
      });
    },
    [onLiveScore, station.emoji, station.id, station.shortName]
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/78 p-2 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0F1B26] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Thanh tiêu đề kiểu màn hình máy tính CodeLuma OS */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3"
          style={{
            background: `linear-gradient(90deg, ${station.accentHex}38 0%, rgba(15,27,38,0.95) 68%)`,
          }}
        >
          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 sm:flex">
              <span className="size-2.5 rounded-full bg-rose-400" />
              <span className="size-2.5 rounded-full bg-amber-400" />
              <span className="size-2.5 rounded-full bg-emerald-400" />
            </div>
            <span className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-xl">
              {station.emoji}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal-200">
                  MÁY #{deskNumber}
                </span>
                <h2 className="text-sm font-black sm:text-base">{station.name}</h2>
              </div>
              <p className="text-[11px] text-slate-300">{station.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {bestScore > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                <Trophy className="size-3" />
                {bestScore}
              </span>
            )}
            {onOpenPvpDuel && (
              <Button
                size="xs"
                variant="ghost"
                onClick={onOpenPvpDuel}
                title="Thách đấu 1v1 trực tiếp với bạn cùng lớp"
                className="gap-1 rounded-full bg-rose-500/25 font-bold text-rose-100 hover:bg-rose-500/40"
              >
                <Swords className="size-3.5 text-amber-300" />
                <span className="hidden sm:inline">Đấu 1v1</span>
              </Button>
            )}
            {onOpenArcadeVault && (
              <Button
                size="xs"
                variant="ghost"
                onClick={onOpenArcadeVault}
                title="Mở thêm 8 máy Phòng Game Arcade & Bảng Vàng 24 Game"
                className="gap-1 rounded-full bg-amber-500/20 text-amber-200 hover:bg-amber-500/35"
              >
                <Gamepad2 className="size-3.5" />
                <span className="hidden sm:inline">Kho 24 Game</span>
              </Button>
            )}
            <Button
              size="xs"
              variant="ghost"
              onClick={onSwitchToVSCode}
              title="Chuyển sang lập trình VS Code trên máy này"
              className="gap-1 rounded-full bg-[#007ACC]/85 text-white hover:bg-[#0b8ce0]"
            >
              <Code2 className="size-3.5" />
              <span className="hidden sm:inline">VS Code</span>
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

        {/* Nội dung Game / Ứng dụng riêng của máy này */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {station.id === "snake" && <SnakeGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "flappy" && <FlappyGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "breakout" && <BreakoutGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "memory" && <MemoryMatchGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "typing" && <TypingRaceGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "game2048" && <Game2048 onScoreUpdate={handleScoreUpdate} />}
          {station.id === "whack" && <WhackABugGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "tetris" && <TetrisGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "pixel_art" && <PixelArtStudio onScoreUpdate={handleScoreUpdate} />}
          {station.id === "piano" && <PianoSynthApp onScoreUpdate={handleScoreUpdate} />}
          {station.id === "space_shooter" && <SpaceShooterGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "maze" && <MazeRobotGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "caro" && <CaroAiGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "simon" && <SimonSaysGame onScoreUpdate={handleScoreUpdate} />}
          {station.id === "particles" && <ParticleSandboxApp onScoreUpdate={handleScoreUpdate} />}
        </div>

        {/* Footer mẹo điều khiển + Khoe thành tích lên lớp 3D */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/60 px-4 py-2.5 text-[11px]">
          <span className="text-slate-400">
            🎮 {station.controlsHint} · Khám phá 16 bàn máy khác nhau trong lớp!
          </span>
          <Button
            size="xs"
            onClick={() => {
              const displayPts = Math.max(sessionScore, bestScore);
              const msg =
                displayPts > 0
                  ? `${station.emoji} Em vừa đạt ${displayPts} điểm ở ${station.shortName} trên Máy #${deskNumber}!`
                  : `${station.emoji} Em đang chơi ${station.shortName} trên Máy #${deskNumber}!`;
              onShareAchievement(msg);
            }}
            className="gap-1.5 rounded-full bg-teal-600 px-3 text-white hover:bg-teal-500"
          >
            <Share2 className="size-3" />
            Khoe với cả lớp
          </Button>
        </div>
      </div>
    </div>
  );
}
