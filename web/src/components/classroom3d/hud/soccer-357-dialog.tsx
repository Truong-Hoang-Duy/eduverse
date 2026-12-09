"use client";

import { Megaphone, RotateCcw, Share2, Trophy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { SOCCER_357_GOAL_RECT } from "@/lib/classroom3d/minigames";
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

interface MiniPitchAgent {
  team: "blue" | "orange";
  role: "gk" | "field" | "captain";
  homeX: number;
  homeY: number;
  x: number;
  y: number;
}

function createPitchAgents(w: number, h: number): MiniPitchAgent[] {
  const cy = h / 2;
  const blueCoords: { role: MiniPitchAgent["role"]; rx: number; ry: number }[] = [
    { role: "gk", rx: 0.08, ry: 0.5 },
    { role: "field", rx: 0.23, ry: 0.3 },
    { role: "field", rx: 0.23, ry: 0.7 },
    { role: "field", rx: 0.37, ry: 0.36 },
    { role: "captain", rx: 0.42, ry: 0.62 },
  ];

  const agents: MiniPitchAgent[] = [];
  for (const b of blueCoords) {
    const hx = b.rx * w;
    const hy = b.ry * h;
    agents.push({
      team: "blue",
      role: b.role,
      homeX: hx,
      homeY: hy,
      x: hx,
      y: hy,
    });
  }
  for (const b of blueCoords) {
    const hx = (1 - b.rx) * w;
    const hy = cy + (cy - b.ry * h);
    agents.push({
      team: "orange",
      role: b.role === "captain" ? "field" : b.role,
      homeX: hx,
      homeY: hy,
      x: hx,
      y: hy,
    });
  }
  return agents;
}

/**
 * Hộp thoại Sân Bóng Đá duy nhất (gọn gàng, không tách chế độ 3/5/7 người):
 * - Tab 1: Đá giao hữu trực tiếp với Đội AI (mỗi pha lập công = 1 bàn thắng, chạm 3 bàn vô địch).
 * - Tab 2: Sút Luân Lưu 11m 5 lượt đấu Thủ môn AI (tính theo số Bàn thắng 0–5).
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
  const [tab, setTab] = useState<"match" | "shootout">("match");

  // ===================== TAB 1: TRẬN ĐẤU GIAO HỮU TÍNH BÀN THẮNG THẬT =====================
  const matchCanvasRef = useRef<HTMLCanvasElement>(null);
  const MW = 440;
  const MH = 264;
  const M_GOAL_TOP = 88;
  const M_GOAL_BOT = 176;

  const [blueGoals, setBlueGoals] = useState(0);
  const [orangeGoals, setOrangeGoals] = useState(0);
  const [matchFinished, setMatchFinished] = useState<"blue" | "orange" | null>(
    null
  );
  const [matchBanner, setMatchBanner] = useState(
    "Di chuột để dẫn cầu thủ ★ của bạn, Click chuột trái để SÚT / CHUYỀN ghi bàn!"
  );

  const agentsRef = useRef<MiniPitchAgent[]>(createPitchAgents(MW, MH));
  const mBallRef = useRef({ x: MW / 2, y: MH / 2, vx: 0, vy: 0 });
  const cursorRef = useRef({ x: MW * 0.44, y: MH / 2 });
  const blueGoalsRef = useRef(0);
  const orangeGoalsRef = useRef(0);
  const kickCooldownRef = useRef(0);

  const resetMiniMatch = () => {
    agentsRef.current = createPitchAgents(MW, MH);
    mBallRef.current = { x: MW / 2, y: MH / 2, vx: 0, vy: 0 };
    blueGoalsRef.current = 0;
    orangeGoalsRef.current = 0;
    setBlueGoals(0);
    setOrangeGoals(0);
    setMatchFinished(null);
    setMatchBanner(
      "Trận đấu bắt đầu — đội nào chạm 3 Bàn thắng trước sẽ giành chiến thắng!"
    );
  };

  useEffect(() => {
    if (!open) return;
    agentsRef.current = createPitchAgents(MW, MH);
    mBallRef.current = { x: MW / 2, y: MH / 2, vx: 0, vy: 0 };
    blueGoalsRef.current = 0;
    orangeGoalsRef.current = 0;
    setBlueGoals(0);
    setOrangeGoals(0);
    setMatchFinished(null);
    setMatchBanner(
      "Hai đội đã vào sân — di chuột dẫn bóng, Click chuột trái để sút ghi bàn!"
    );
  }, [open]);

  useEffect(() => {
    if (!open || tab !== "match" || matchFinished) return undefined;
    let raf = 0;

    const loop = () => {
      const ctx = matchCanvasRef.current?.getContext("2d");
      if (!ctx) return;

      const ball = mBallRef.current;
      const agents = agentsRef.current;
      if (kickCooldownRef.current > 0) kickCooldownRef.current -= 1;

      // 1) Cập nhật di chuyển của 2 đội (3v3, 5v5 hoặc 7v7 người)
      for (const ag of agents) {
        if (ag.role === "captain") {
          ag.x += (cursorRef.current.x - ag.x) * 0.18;
          ag.y += (cursorRef.current.y - ag.y) * 0.18;
        } else if (ag.role === "gk") {
          const targetY = Math.max(
            M_GOAL_TOP + 12,
            Math.min(M_GOAL_BOT - 12, ball.y)
          );
          ag.x += (ag.homeX - ag.x) * 0.12;
          ag.y += (targetY - ag.y) * 0.13;
        } else {
          const distBall = Math.hypot(ball.x - ag.x, ball.y - ag.y);
          const chase = distBall < 92;
          const tx = chase
            ? ball.x + (ag.team === "blue" ? -8 : 8)
            : ag.homeX + (ball.x - MW / 2) * 0.22;
          const ty = chase
            ? ball.y
            : ag.homeY + (ball.y - MH / 2) * 0.22;
          const spd = ag.team === "orange" ? 2.15 : 2.05;
          const dx = tx - ag.x;
          const dy = ty - ag.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > 1.5) {
            ag.x += (dx / d) * Math.min(spd, d);
            ag.y += (dy / d) * Math.min(spd, d);
          }
        }
        ag.x = Math.max(16, Math.min(MW - 16, ag.x));
        ag.y = Math.max(16, Math.min(MH - 16, ag.y));

        // Tương tác chân cầu thủ với bóng
        const db = Math.hypot(ball.x - ag.x, ball.y - ag.y);
        if (db < 15.5) {
          if (ag.role === "captain") {
            const nx = (ball.x - ag.x) / (db || 1);
            const ny = (ball.y - ag.y) / (db || 1);
            ball.x = ag.x + nx * 16;
            ball.y = ag.y + ny * 16;
            ball.vx = nx * 2.8;
            ball.vy = ny * 2.8;
          } else if (kickCooldownRef.current === 0) {
            kickCooldownRef.current = 12;
            const goalX = ag.team === "blue" ? MW - 12 : 12;
            const goalY =
              MH / 2 + (Math.sin(ag.homeY + ball.x * 0.1) * 26);
            const ang = Math.atan2(goalY - ball.y, goalX - ball.x);
            const pwr = ag.role === "gk" ? 5.6 : ag.team === "orange" ? 4.6 : 4.2;
            ball.vx = Math.cos(ang) * pwr;
            ball.vy = Math.sin(ang) * pwr;
            playArcadeTone(ag.team === "blue" ? 420 : 280, "triangle", 0.06, 0.06);
          }
        }
      }

      // 2) Vật lý bóng lăn & kiểm tra Bàn thắng (+1 bàn/quả)
      ball.x += ball.vx;
      ball.y += ball.vy;
      ball.vx *= 0.965;
      ball.vy *= 0.965;

      if (ball.y < 14) {
        ball.y = 14;
        ball.vy = Math.abs(ball.vy) * 0.82;
      } else if (ball.y > MH - 14) {
        ball.y = MH - 14;
        ball.vy = -Math.abs(ball.vy) * 0.82;
      }

      const inGoalMouth = ball.y >= M_GOAL_TOP && ball.y <= M_GOAL_BOT;
      if (ball.x >= MW - 12 && inGoalMouth) {
        // ĐỘI XANH GHI 1 BÀN THẮNG!
        const nextB = blueGoalsRef.current + 1;
        blueGoalsRef.current = nextB;
        setBlueGoals(nextB);
        playArcadeTone(880, "triangle", 0.24, 0.14);
        onLiveScore?.(
          "arcade:soccer_match",
          "Sân Bóng Đá",
          "⚽",
          nextB * 100
        );
        if (nextB >= 3) {
          setMatchFinished("blue");
          setMatchBanner(
            `🏆 CHIẾN THẮNG ${nextB}–${orangeGoalsRef.current} TRÊN SÂN BÓNG ĐÁ!`
          );
        } else {
          setMatchBanner(
            `⚽ VÀO RỒI!! +1 Bàn cho Đội Xanh (Tỉ số ${nextB} – ${orangeGoalsRef.current})`
          );
        }
        agentsRef.current = createPitchAgents(MW, MH);
        mBallRef.current = { x: MW / 2, y: MH / 2, vx: 0, vy: 0 };
      } else if (ball.x <= 12 && inGoalMouth) {
        // ĐỘI CAM AI GHI 1 BÀN THẮNG!
        const nextO = orangeGoalsRef.current + 1;
        orangeGoalsRef.current = nextO;
        setOrangeGoals(nextO);
        playArcadeTone(190, "sawtooth", 0.22, 0.11);
        if (nextO >= 3) {
          setMatchFinished("orange");
          setMatchBanner(
            `😅 Đội Cam thắng ${blueGoalsRef.current}–${nextO}. Đá lại phục thù ngay nhé!`
          );
        } else {
          setMatchBanner(
            `🥅 Đội Cam vừa gỡ 1 bàn (Tỉ số ${blueGoalsRef.current} – ${nextO})!`
          );
        }
        agentsRef.current = createPitchAgents(MW, MH);
        mBallRef.current = { x: MW / 2, y: MH / 2, vx: 0, vy: 0 };
      } else {
        if (ball.x < 14) {
          ball.x = 14;
          ball.vx = Math.abs(ball.vx) * 0.82;
        } else if (ball.x > MW - 14) {
          ball.x = MW - 14;
          ball.vx = -Math.abs(ball.vx) * 0.82;
        }
      }

      // 3) Vẽ mặt sân cỏ sọc & đội hình 3v3 / 5v5 / 7v7
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#248F46" : "#2AA150";
        ctx.fillRect((MW / 8) * i, 0, MW / 8 + 1, MH);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 10, MW - 24, MH - 20);
      ctx.beginPath();
      ctx.moveTo(MW / 2, 10);
      ctx.lineTo(MW / 2, MH - 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(MW / 2, MH / 2, 32, 0, Math.PI * 2);
      ctx.stroke();

      // Vòng cấm & 2 Khung thành
      ctx.strokeRect(12, M_GOAL_TOP - 18, 44, M_GOAL_BOT - M_GOAL_TOP + 36);
      ctx.strokeRect(
        MW - 56,
        M_GOAL_TOP - 18,
        44,
        M_GOAL_BOT - M_GOAL_TOP + 36
      );
      ctx.fillStyle = "rgba(56,189,248,0.35)";
      ctx.fillRect(2, M_GOAL_TOP, 10, M_GOAL_BOT - M_GOAL_TOP);
      ctx.fillStyle = "rgba(251,146,60,0.35)";
      ctx.fillRect(MW - 12, M_GOAL_TOP, 10, M_GOAL_BOT - M_GOAL_TOP);

      // Cầu thủ 2 đội
      for (const ag of agentsRef.current) {
        ctx.beginPath();
        ctx.arc(ag.x, ag.y, ag.role === "captain" ? 10.5 : 9, 0, Math.PI * 2);
        ctx.fillStyle =
          ag.team === "blue"
            ? ag.role === "gk"
              ? "#06B6D4"
              : "#2563EB"
            : ag.role === "gk"
              ? "#FACC15"
              : "#EA580C";
        ctx.fill();
        ctx.lineWidth = ag.role === "captain" ? 2.6 : 1.6;
        ctx.strokeStyle = ag.role === "captain" ? "#FDE047" : "#FFFFFF";
        ctx.stroke();

        if (ag.role === "captain") {
          ctx.fillStyle = "#FEF08A";
          ctx.font = "bold 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("★", ag.x, ag.y + 3.5);
        }
      }

      // Trái bóng
      const bNow = mBallRef.current;
      ctx.beginPath();
      ctx.arc(bNow.x, bNow.y, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#0F172A";
      ctx.stroke();

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [matchFinished, onLiveScore, open, tab]);

  const handleMatchKick = () => {
    if (matchFinished) return;
    const captain = agentsRef.current.find((a) => a.role === "captain");
    const ball = mBallRef.current;
    if (!captain) return;
    const d = Math.hypot(ball.x - captain.x, ball.y - captain.y);
    if (d <= 36) {
      const ang = Math.atan2(MH / 2 - ball.y, MW - 8 - ball.x);
      ball.vx = Math.cos(ang) * 7.6;
      ball.vy = Math.sin(ang) * 7.6 + (cursorRef.current.y - captain.y) * 0.04;
      playArcadeTone(640, "triangle", 0.1, 0.11);
    }
  };

  // ===================== TAB 2: SÚT LUÂN LƯU 11M (5 LƯỢT — TÍNH SỐ BÀN THẮNG THẬT 0–5) =====================
  const penCanvasRef = useRef<HTMLCanvasElement>(null);
  const [penGoals, setPenGoals] = useState(0);
  const [shotsLeft, setShotsLeft] = useState(5);
  const [banner, setBanner] = useState(
    "Di chuột chọn góc sút hiểm (góc chữ A khó bị bắt hơn) rồi Click SÚT!"
  );

  const aimRef = useRef({ x: 210, y: 105 });
  const keeperXRef = useRef(210);
  const keeperTargetXRef = useRef(210);
  const shotRef = useRef<PenaltyShot | null>(null);
  const penGoalsRef = useRef(0);
  const shotsLeftRef = useRef(5);

  const W = 420;
  const H = 276;
  const GOAL_LEFT = SOCCER_357_GOAL_RECT.left;
  const GOAL_RIGHT = SOCCER_357_GOAL_RECT.right;
  const GOAL_TOP = SOCCER_357_GOAL_RECT.top;
  const GOAL_BOTTOM = SOCCER_357_GOAL_RECT.bottom;

  const resetShootout = () => {
    shotRef.current = null;
    penGoalsRef.current = 0;
    shotsLeftRef.current = 5;
    setPenGoals(0);
    setShotsLeft(5);
    setBanner("Loạt 5 quả luân lưu 11m chuẩn bóng đá — mỗi quả vào lưới = 1 Bàn thắng!");
  };

  useEffect(() => {
    if (!open || tab !== "shootout") return undefined;
    let raf = 0;
    let tick = 0;

    const loop = () => {
      const ctx = penCanvasRef.current?.getContext("2d");
      if (!ctx) return;
      tick += 0.04;

      if (!shotRef.current) {
        keeperTargetXRef.current = 210 + Math.sin(tick * 1.45) * 85;
      }
      keeperXRef.current +=
        (keeperTargetXRef.current - keeperXRef.current) * 0.14;

      if (shotRef.current) {
        const s = shotRef.current;
        s.progress += 0.065;
        if (s.progress >= 1) {
          const hitX = s.tx;
          const hitY = s.ty;
          const insideGoal =
            hitX >= GOAL_LEFT &&
            hitX <= GOAL_RIGHT &&
            hitY >= GOAL_TOP &&
            hitY <= GOAL_BOTTOM;
          const saved =
            insideGoal &&
            Math.abs(hitX - keeperXRef.current) < 34 &&
            hitY > GOAL_TOP + 20;

          if (!insideGoal) {
            setBanner("💨 Bóng vọt xà / chệch cột dọc mất rồi!");
            playArcadeTone(160, "sawtooth", 0.18, 0.1);
          } else if (saved) {
            setBanner("🧤 THỦ MÔN BAY NGƯỜI CẢN PHÁ XUẤT SẮC!");
            playArcadeTone(200, "sawtooth", 0.2, 0.11);
          } else {
            const nextGoals = penGoalsRef.current + 1;
            penGoalsRef.current = nextGoals;
            setPenGoals(nextGoals);
            const isTopCorner =
              hitY <= GOAL_TOP + 48 &&
              (hitX <= GOAL_LEFT + 62 || hitX >= GOAL_RIGHT - 62);
            onLiveScore?.(
              "arcade:penalty_11m",
              "Luân Lưu 11m",
              "🧤",
              nextGoals * 100
            );
            setBanner(
              isTopCorner
                ? `🔥 SIÊU PHẨM GÓC CHỮ A! +1 Bàn thắng (${nextGoals}/5 bàn)`
                : `⚽ VÀO LƯỚI!! +1 Bàn thắng (${nextGoals}/5 bàn)`
            );
            playArcadeTone(isTopCorner ? 920 : 740, "triangle", 0.24, 0.14);
          }

          shotRef.current = null;
          shotsLeftRef.current = Math.max(0, shotsLeftRef.current - 1);
          setShotsLeft(shotsLeftRef.current);
        }
      }

      ctx.fillStyle = "#164E63";
      ctx.fillRect(0, 0, W, GOAL_BOTTOM - 8);
      ctx.fillStyle = "#248F46";
      ctx.fillRect(0, GOAL_BOTTOM - 8, W, H - (GOAL_BOTTOM - 8));

      const goalW = GOAL_RIGHT - GOAL_LEFT;
      const goalH = GOAL_BOTTOM - GOAL_TOP;
      ctx.fillStyle = "rgba(15,23,42,0.55)";
      ctx.fillRect(GOAL_LEFT, GOAL_TOP, goalW, goalH);

      // Mắt lưới đan chéo thực tế (không còn chia ô 3Đ / 5Đ / 7Đ)
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1;
      for (let gx = GOAL_LEFT + 20; gx < GOAL_RIGHT; gx += 20) {
        ctx.beginPath();
        ctx.moveTo(gx, GOAL_TOP);
        ctx.lineTo(gx, GOAL_BOTTOM);
        ctx.stroke();
      }
      for (let gy = GOAL_TOP + 18; gy < GOAL_BOTTOM; gy += 18) {
        ctx.beginPath();
        ctx.moveTo(GOAL_LEFT, gy);
        ctx.lineTo(GOAL_RIGHT, gy);
        ctx.stroke();
      }

      // 2 Vòng ngắm gợi ý Góc Chữ A hiểm hóc
      ctx.strokeStyle = "rgba(250,204,21,0.45)";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(GOAL_LEFT + 28, GOAL_TOP + 26, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(GOAL_RIGHT - 28, GOAL_TOP + 26, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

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

      if (!shotRef.current && shotsLeftRef.current > 0) {
        const ax = aimRef.current.x;
        const ay = aimRef.current.y;
        ctx.strokeStyle = "#FDE047";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ax, ay, 13, 0, Math.PI * 2);
        ctx.stroke();
      }

      const bx = shotRef.current
        ? shotRef.current.x +
          (shotRef.current.tx - shotRef.current.x) * shotRef.current.progress
        : W / 2;
      const by = shotRef.current
        ? shotRef.current.y +
          (shotRef.current.ty - shotRef.current.y) * shotRef.current.progress -
          Math.sin(shotRef.current.progress * Math.PI) * 32
        : H - 28;
      const br = shotRef.current ? 14 - shotRef.current.progress * 3.5 : 14;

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
  }, [GOAL_BOTTOM, GOAL_LEFT, GOAL_RIGHT, GOAL_TOP, onLiveScore, open, tab]);

  if (!open) return null;

  const fireShot = () => {
    if (shotRef.current || shotsLeftRef.current <= 0) return;
    keeperTargetXRef.current =
      GOAL_LEFT + 35 + Math.random() * (GOAL_RIGHT - GOAL_LEFT - 70);
    shotRef.current = {
      x: W / 2,
      y: H - 28,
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
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-emerald-400/30 bg-[#0D1E2A] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Sân Bóng Đá */}
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-emerald-700/85 to-teal-800/85 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-black/20 text-xl">
              ⚽
            </span>
            <div>
              <h2 className="text-base font-black">Sân Bóng Đá CodeLuma</h2>
              <p className="text-xs text-emerald-100">
                Tỉ số sân cỏ 3D: 🔵 Đội Xanh {soccerBall.scoreLeft} –{" "}
                {soccerBall.scoreRight} Đội Cam 🟠 (1 quả vào gôn = 1 bàn thắng)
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

        {/* 2 Chế độ thi đấu */}
        <div className="flex gap-1.5 border-b border-white/10 bg-slate-950/40 p-2">
          <button
            type="button"
            onClick={() => setTab("match")}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition-colors ${
              tab === "match"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:bg-white/10"
            }`}
          >
            🏟️ Đá Giao Hữu (Chạm 3 Bàn)
          </button>
          <button
            type="button"
            onClick={() => setTab("shootout")}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition-colors ${
              tab === "shootout"
                ? "bg-emerald-600 text-white"
                : "text-slate-300 hover:bg-white/10"
            }`}
          >
            🧤 Sút Luân Lưu 11m (5 Lượt)
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === "match" ? (
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full max-w-[440px] items-center justify-between rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 text-xs">
                <span className="font-black text-sky-300">
                  🔵 Đội Xanh: {blueGoals} bàn
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                  Chạm 3 bàn thắng
                </span>
                <span className="font-black text-orange-300">
                  {orangeGoals} bàn : Đội Cam 🟠
                </span>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-emerald-400/35 shadow-xl">
                <canvas
                  ref={matchCanvasRef}
                  width={MW}
                  height={MH}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    cursorRef.current = {
                      x: ((e.clientX - rect.left) / rect.width) * MW,
                      y: ((e.clientY - rect.top) / rect.height) * MH,
                    };
                  }}
                  onClick={handleMatchKick}
                  className="block max-w-full cursor-pointer"
                />
                {matchFinished && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-950/84 p-4 text-center">
                    <Trophy className="size-8 text-amber-300" />
                    <div className="text-base font-black text-white">
                      {matchFinished === "blue"
                        ? `CHIẾN THẮNG SÂN BÓNG ĐÁ (${blueGoals} – ${orangeGoals})!`
                        : `KẾT THÚC TRẬN ĐẤU (${blueGoals} – ${orangeGoals})`}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={resetMiniMatch}
                        className="bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
                      >
                        Đá trận mới
                      </Button>
                      {matchFinished === "blue" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            onShareAchievement(
                              `⚽ Vừa giành chiến thắng ${blueGoals}–${orangeGoals} trên Sân Bóng Đá CodeLuma!`
                            )
                          }
                          className="gap-1 border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                        >
                          <Share2 className="size-3.5" /> Khoe cả lớp
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex w-full max-w-[440px] items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-amber-200">
                  {matchBanner}
                </span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={resetMiniMatch}
                  className="shrink-0 gap-1 text-slate-300 hover:bg-white/10"
                >
                  <RotateCcw className="size-3.5" /> Giao bóng lại
                </Button>
              </div>

              {/* Thanh điều khiển Sân cỏ 3D bên ngoài Thành phố */}
              <div className="flex w-full max-w-[440px] flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <Button
                  size="xs"
                  onClick={() => {
                    onAnnounceFormat("⚽ Mời cả lớp ra Sân Bóng Đá làm trận cầu giao hữu!");
                    onClose();
                  }}
                  className="gap-1.5 bg-emerald-600 font-bold text-white hover:bg-emerald-500"
                >
                  <Megaphone className="size-3.5" />
                  Rủ cả lớp ra Sân Bóng Đá 3D
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    onResetPitchBall();
                    onClose();
                  }}
                  className="gap-1.5 border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                >
                  <RotateCcw className="size-3.5" />
                  Đặt lại bóng & tỉ số 0–0 sân 3D
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full max-w-[420px] items-center justify-between text-xs">
                <span className="font-bold text-emerald-300">
                  ⚽ Bàn thắng ghi được: {penGoals} / 5 bàn
                </span>
                <span className="font-bold text-amber-200">
                  🧤 Lượt sút còn: {shotsLeft}/5
                </span>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-emerald-400/35 shadow-xl">
                <canvas
                  ref={penCanvasRef}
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
                      KẾT QUẢ LOẠT LUÂN LƯU: {penGoals} / 5 BÀN THẮNG!
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={resetShootout}
                        className="bg-emerald-500 font-bold text-slate-950 hover:bg-emerald-400"
                      >
                        Sút loạt 5 quả mới
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          onShareAchievement(
                            `⚽ Vừa sút thành công ${penGoals}/5 bàn thắng ở loạt Luân Lưu 11m trên Sân Bóng Đá!`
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
          )}
        </div>
      </div>
    </div>
  );
}
