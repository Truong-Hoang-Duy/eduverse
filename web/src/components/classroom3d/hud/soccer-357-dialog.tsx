"use client";

import { Flame, RotateCcw, Share2, Trophy, Users, X, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { evaluateGoalZonePoints } from "@/lib/classroom3d/minigames";
import type { SoccerBallState } from "@/lib/classroom3d/types";

import { playArcadeTone } from "./arcade-games-action";

export interface Soccer357DialogProps {
  open: boolean;
  soccerBall: SoccerBallState;
  onClose: () => void;
  onResetPitchBall: () => void;
  onAnnounceFormat: (formatLabel: string) => void;
  onLiveScore?: (
    gameKey: string,
    gameLabel: string,
    gameEmoji: string,
    score: number
  ) => void;
  onShareAchievement: (msg: string) => void;
}

interface PenaltyShot {
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
}

/**
 * Hộp thoại kép của Sân Bóng Đá 3-5-7:
 * 1) Sút Phạt Đền "Đá Banh 3-5-7" (Khung thành chia vùng 3đ · 5đ · 7đ góc chữ A đấu Thủ môn AI!)
 * 2) Chia kèo Sân 3v3 · Sân 5v5 · Sân 7v7 & điều khiển trái bóng trên sân cỏ 3D.
 */
export function Soccer357Dialog({
  open,
  soccerBall,
  onClose,
  onResetPitchBall,
  onAnnounceFormat,
  onLiveScore,
  onShareAchievement,
}: Soccer357DialogProps) {
  const [tab, setTab] = useState<"shootout" | "pitch">("shootout");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [shotsLeft, setShotsLeft] = useState(7);
  const [streak, setStreak] = useState(0);
  const [banner, setBanner] = useState("Di chuột vào khung thành để nhắm góc 3đ · 5đ · 7đ rồi Click SÚT!");

  const aimRef = useRef({ x: 210, y: 105 });
  const keeperXRef = useRef(210);
  const keeperTargetXRef = useRef(210);
  const shotRef = useRef<PenaltyShot | null>(null);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const shotsLeftRef = useRef(7);

  const W = 420;
  const H = 290;
  const GOAL_LEFT = 70;
  const GOAL_RIGHT = 350;
  const GOAL_TOP = 46;
  const GOAL_BOTTOM = 176;

  const resetShootout = () => {
    shotRef.current = null;
    scoreRef.current = 0;
    streakRef.current = 0;
    shotsLeftRef.current = 7;
    setScore(0);
    setStreak(0);
    setShotsLeft(7);
    setBanner("Loạt 7 quả phạt đền mới — nhắm góc chữ A ăn 7 điểm!");
  };

  useEffect(() => {
    if (!open || tab !== "shootout") return undefined;
    let raf = 0;
    let tick = 0;

    const loop = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      tick += 0.04;

      // Thủ môn di chuyển bắt bài
      if (!shotRef.current) {
        keeperTargetXRef.current = 210 + Math.sin(tick * 1.45) * 85;
      }
      keeperXRef.current += (keeperTargetXRef.current - keeperXRef.current) * 0.14;

      // Cập nhật đường bay cú sút
      if (shotRef.current) {
        const s = shotRef.current;
        s.progress += 0.065;
        if (s.progress >= 1) {
          const hitX = s.tx;
          const hitY = s.ty;
          const saved =
            Math.abs(hitX - keeperXRef.current) < 34 && hitY > GOAL_TOP + 18;
          const zonePoints = evaluateGoalZonePoints(hitX, hitY);

          if (zonePoints === 0) {
            streakRef.current = 0;
            setStreak(0);
            setBanner("💨 Bóng vọt xà / chệch cột dọc mất rồi!");
            playArcadeTone(160, "sawtooth", 0.18, 0.1);
          } else if (saved) {
            streakRef.current = 0;
            setStreak(0);
            setBanner("🧤 THỦ MÔN BAY NGƯỜI CẢN PHÁ XUẤT SẮC!");
            playArcadeTone(200, "sawtooth", 0.2, 0.11);
          } else {
            // Tính vùng điểm 3 - 5 - 7!
            const basePts = zonePoints;
            const isTopBin = basePts === 7;
            const isCornerX = basePts === 5;
            const nextStreak = streakRef.current + 1;
            streakRef.current = nextStreak;
            const fireMult = nextStreak >= 3 ? 2 : 1;
            const gained = basePts * 10 * fireMult;
            scoreRef.current += gained;
            setStreak(nextStreak);
            setScore(scoreRef.current);
            onLiveScore?.(
              "arcade:soccer_357",
              "Sút Phạt 3-5-7",
              "⚽",
              scoreRef.current
            );
            setBanner(
              isTopBin
                ? `🔥 GÓC CHỮ A ĐỈNH CAO (Vùng 7)! +${gained}đ`
                : isCornerX
                  ? `⚡ GÓC HIỂM (Vùng 5)! +${gained}đ`
                  : `⚽ VÀO GÔN (Vùng 3)! +${gained}đ`
            );
            playArcadeTone(isTopBin ? 920 : 740, "triangle", 0.24, 0.14);
          }

          shotRef.current = null;
          shotsLeftRef.current = Math.max(0, shotsLeftRef.current - 1);
          setShotsLeft(shotsLeftRef.current);
        }
      }

      // Vẽ sân cỏ & bầu trời vận động trường
      ctx.fillStyle = "#164E63";
      ctx.fillRect(0, 0, W, GOAL_BOTTOM - 8);
      ctx.fillStyle = "#2E9E4F";
      ctx.fillRect(0, GOAL_BOTTOM - 8, W, H - (GOAL_BOTTOM - 8));

      // Lưới khung thành & các ô thưởng 3 - 5 - 7 điểm
      const goalW = GOAL_RIGHT - GOAL_LEFT;
      const goalH = GOAL_BOTTOM - GOAL_TOP;
      ctx.fillStyle = "rgba(15,23,42,0.55)";
      ctx.fillRect(GOAL_LEFT, GOAL_TOP, goalW, goalH);

      // Vùng 5đ hai bên
      ctx.fillStyle = "rgba(56,189,248,0.24)";
      ctx.fillRect(GOAL_LEFT, GOAL_TOP + 54, 62, goalH - 54);
      ctx.fillRect(GOAL_RIGHT - 62, GOAL_TOP + 54, 62, goalH - 54);

      // Vùng 7đ hai góc chữ A trên cùng
      ctx.fillStyle = "rgba(250,204,21,0.34)";
      ctx.fillRect(GOAL_LEFT, GOAL_TOP, 62, 54);
      ctx.fillRect(GOAL_RIGHT - 62, GOAL_TOP, 62, 54);

      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#FDE047";
      ctx.fillText("7Đ", GOAL_LEFT + 31, GOAL_TOP + 33);
      ctx.fillText("7Đ", GOAL_RIGHT - 31, GOAL_TOP + 33);
      ctx.fillStyle = "#7DD3FC";
      ctx.fillText("5Đ", GOAL_LEFT + 31, GOAL_TOP + 98);
      ctx.fillText("5Đ", GOAL_RIGHT - 31, GOAL_TOP + 98);
      ctx.fillStyle = "#CBD5E1";
      ctx.fillText("3Đ", W / 2, GOAL_TOP + 82);

      // Cột dọc & xà ngang trắng
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 6;
      ctx.strokeRect(GOAL_LEFT, GOAL_TOP, goalW, goalH);

      // Thủ môn AI
      const kx = keeperXRef.current;
      ctx.fillStyle = "#FB923C";
      ctx.fillRect(kx - 22, GOAL_BOTTOM - 72, 44, 48);
      ctx.fillStyle = "#FED7AA";
      ctx.beginPath();
      ctx.arc(kx, GOAL_BOTTOM - 84, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(kx - 34, GOAL_BOTTOM - 68, 12, 14);
      ctx.fillRect(kx + 22, GOAL_BOTTOM - 68, 12, 14);

      // Tâm ngắm của cầu thủ
      if (!shotRef.current && shotsLeftRef.current > 0) {
        const ax = aimRef.current.x;
        const ay = aimRef.current.y;
        ctx.strokeStyle = "#FDE047";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ax, ay, 13, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Trái bóng ở chấm 11m hoặc đang bay
      const bx = shotRef.current
        ? shotRef.current.x + (shotRef.current.tx - shotRef.current.x) * shotRef.current.progress
        : W / 2;
      const by = shotRef.current
        ? shotRef.current.y +
          (shotRef.current.ty - shotRef.current.y) * shotRef.current.progress -
          Math.sin(shotRef.current.progress * Math.PI) * 32
        : H - 32;
      const br = shotRef.current ? 15 - shotRef.current.progress * 4 : 15;

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2;
      ctx.stroke();

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [onLiveScore, open, tab]);

  if (!open) return null;

  const fireShot = () => {
    if (shotRef.current || shotsLeftRef.current <= 0) return;
    keeperTargetXRef.current =
      GOAL_LEFT + 35 + Math.random() * (GOAL_RIGHT - GOAL_LEFT - 70);
    shotRef.current = {
      x: W / 2,
      y: H - 32,
      tx: aimRef.current.x,
      ty: aimRef.current.y,
      progress: 0,
    };
    playArcadeTone(320, "triangle", 0.1, 0.11);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-emerald-400/30 bg-[#0D1E2A] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-emerald-700/85 to-teal-800/85 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-black/20 text-xl">
              ⚽
            </span>
            <div>
              <h2 className="text-base font-black">
                Sân Bóng Đá Cỏ Nhân Tạo 3-5-7
              </h2>
              <p className="text-xs text-emerald-100">
                Tỉ số trên sân 3D: 🔵 Đội Xanh {soccerBall.scoreLeft} –{" "}
                {soccerBall.scoreRight} Đội Cam 🟠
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

        <div className="flex gap-1.5 border-b border-white/10 bg-slate-950/50 p-2">
          <button
            type="button"
            onClick={() => setTab("shootout")}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition-colors ${
              tab === "shootout"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:bg-white/10"
            }`}
          >
            🎯 Sút Phạt Đền 3-5-7 Điểm
          </button>
          <button
            type="button"
            onClick={() => setTab("pitch")}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition-colors ${
              tab === "pitch"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:bg-white/10"
            }`}
          >
            🏟️ Chia Kèo Sân 3 · Sân 5 · Sân 7
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === "shootout" ? (
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full max-w-[420px] items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold text-emerald-300">
                  🏆 Điểm: {score}
                  {streak >= 3 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/25 px-2 py-0.5 text-[10px] text-amber-200">
                      <Flame className="size-3" /> Chuỗi x2 ({streak})
                    </span>
                  )}
                </span>
                <span className="font-bold text-amber-200">
                  ⚽ Lượt sút còn: {shotsLeft}/7
                </span>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-emerald-400/35 shadow-xl">
                <canvas
                  ref={canvasRef}
                  width={W}
                  height={H}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    aimRef.current = {
                      x: ((e.clientX - rect.left) / rect.width) * W,
                      y: ((e.clientY - rect.top) / rect.height) * H,
                    };
                  }}
                  onClick={fireShot}
                  className="block max-w-full cursor-crosshair"
                />
                {shotsLeft === 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-950/84 p-4 text-center">
                    <Trophy className="size-8 text-amber-300" />
                    <div className="text-base font-black text-white">
                      HOÀN THÀNH LOẠT SÚT 3-5-7: {score} ĐIỂM!
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={resetShootout}
                        className="bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
                      >
                        Sút loạt mới
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          onShareAchievement(
                            `⚽ Vừa ghi ${score} điểm ở loạt Sút Phạt Đá Banh 3-5-7!`
                          )
                        }
                        className="gap-1 border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                      >
                        <Share2 className="size-3.5" /> Khoe cả lớp
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex w-full max-w-[420px] items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-amber-200">
                  {banner}
                </span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={resetShootout}
                  className="shrink-0 gap-1 text-slate-300 hover:bg-white/10"
                >
                  <RotateCcw className="size-3.5" /> Đặt lại
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/30 p-4 text-xs leading-relaxed text-slate-200">
                <div className="mb-1 flex items-center gap-1.5 font-bold text-emerald-300">
                  <Zap className="size-4" /> Kỹ năng đá bóng trên mặt sân cỏ 3D:
                </div>
                <ul className="list-disc space-y-1 pl-4">
                  <li>
                    <strong>Dẫn bóng & Đệm bóng:</strong> Chạy chạm trực tiếp vào quả bóng trên sân.
                  </li>
                  <li>
                    <strong>⚡ Cú Sút Sấm Sét (Phím F):</strong> Khi đứng gần quả bóng (&le; 2m), bấm phím{" "}
                    <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-bold text-amber-200">
                      F
                    </kbd>{" "}
                    để tung cú sút xa uy lực theo hướng mặt nhân vật!
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Users className="size-3.5 text-emerald-300" />
                  Kêu gọi đồng đội lập kèo trên Sân Bóng 3-5-7:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    ["Sân 3 (3v3 Tốc Độ)", "⚡ Kèo Sân 3v3 tốc độ cao"],
                    ["Sân 5 (5v5 Futsal)", "🔥 Kèo Sân 5v5 kỹ thuật Futsal"],
                    ["Sân 7 (7v7 Giải Đấu)", "🏟️ Kèo Sân 7v7 đại chiến cả lớp"],
                  ].map(([title, announce]) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => {
                        onAnnounceFormat(announce);
                        onClose();
                      }}
                      className="rounded-2xl border border-white/10 bg-white/5 p-3 text-left text-xs font-bold text-white transition-colors hover:border-emerald-400 hover:bg-emerald-500/20"
                    >
                      <div>⚽ {title}</div>
                      <div className="mt-1 text-[10px] font-normal text-slate-400">
                        Bấm để hô hào cả lớp ra sân!
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end border-t border-white/10 pt-3">
                <Button
                  size="sm"
                  onClick={() => {
                    onResetPitchBall();
                    onClose();
                  }}
                  className="gap-1.5 bg-amber-400 font-bold text-slate-950 hover:bg-amber-300"
                >
                  <RotateCcw className="size-3.5" />
                  Đặt lại bóng giữa sân 3D
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
