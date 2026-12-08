"use client";

import { Flag, Lightbulb, RotateCcw, Shield, Trophy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  createBlankMineBoard,
  revealMineCell,
  toggleMineFlag,
  type MineBoardState,
} from "@/lib/classroom3d/arcade-machines";

import { playArcadeTone, type ArcadeGameProps } from "./arcade-games-action";

// ======================= 5. ĐẤU TRƯỜNG AIR HOCKEY AI (MÁY #5) =======================
export function AirHockeyGame({ onScoreUpdate }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [difficulty, setDifficulty] = useState<"easy" | "pro" | "master">("pro");
  const [playerGoals, setPlayerGoals] = useState(0);
  const [aiGoals, setAiGoals] = useState(0);
  const [winner, setWinner] = useState<"player" | "ai" | null>(null);

  const puckRef = useRef({ x: 170, y: 190, vx: 3.4, vy: -4.2 });
  const playerPadRef = useRef({ x: 170, y: 325, vx: 0, vy: 0 });
  const aiPadRef = useRef({ x: 170, y: 55 });
  const goalsRef = useRef({ player: 0, ai: 0 });

  const W = 340;
  const H = 380;
  const GOAL_W = 116;
  const PAD_R = 21;
  const PUCK_R = 12;

  const resetMatch = useCallback(() => {
    puckRef.current = { x: W / 2, y: H / 2, vx: 3.4, vy: -4.2 };
    playerPadRef.current = { x: W / 2, y: H - 55, vx: 0, vy: 0 };
    aiPadRef.current = { x: W / 2, y: 55 };
    goalsRef.current = { player: 0, ai: 0 };
    setPlayerGoals(0);
    setAiGoals(0);
    setWinner(null);
  }, []);

  useEffect(() => {
    let raf = 0;
    const aiSpeed = difficulty === "easy" ? 2.7 : difficulty === "pro" ? 4.3 : 6.1;
    const diffMult = difficulty === "easy" ? 1 : difficulty === "pro" ? 1.5 : 2.2;

    const resetPuck = (towardPlayer: boolean) => {
      puckRef.current = {
        x: W / 2,
        y: H / 2,
        vx: (Math.random() - 0.5) * 5,
        vy: towardPlayer ? 4.2 : -4.2,
      };
    };

    const loop = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      if (!winner) {
        const puck = puckRef.current;
        const ai = aiPadRef.current;
        const pl = playerPadRef.current;

        // AI điều khiển tay đỡ phía trên
        const targetX = puck.y < H * 0.62 ? puck.x : W / 2;
        const targetY = puck.y < 135 && puck.vy >= -1 ? Math.min(145, puck.y - 10) : 52;
        const dxAi = targetX - ai.x;
        const dyAi = targetY - ai.y;
        ai.x += Math.max(-aiSpeed, Math.min(aiSpeed, dxAi * 0.18));
        ai.y += Math.max(-aiSpeed * 0.8, Math.min(aiSpeed * 0.8, dyAi * 0.15));
        ai.x = Math.max(PAD_R + 8, Math.min(W - PAD_R - 8, ai.x));
        ai.y = Math.max(PAD_R + 8, Math.min(H / 2 - PAD_R - 4, ai.y));

        puck.x += puck.vx;
        puck.y += puck.vy;
        puck.vx *= 0.996;
        puck.vy *= 0.996;

        // Tường trái / phải
        if (puck.x < PUCK_R + 6) {
          puck.x = PUCK_R + 6;
          puck.vx = Math.abs(puck.vx);
          playArcadeTone(280, "sine", 0.05, 0.05);
        } else if (puck.x > W - PUCK_R - 6) {
          puck.x = W - PUCK_R - 6;
          puck.vx = -Math.abs(puck.vx);
          playArcadeTone(280, "sine", 0.05, 0.05);
        }

        const inGoalMouth = Math.abs(puck.x - W / 2) < GOAL_W / 2 - PUCK_R * 0.4;

        // Bàn thắng hoặc bật tường trên/dưới
        if (puck.y < PUCK_R + 4) {
          if (inGoalMouth) {
            goalsRef.current.player += 1;
            setPlayerGoals(goalsRef.current.player);
            const pts = Math.round(
              (goalsRef.current.player * 140 +
                Math.max(0, goalsRef.current.player - goalsRef.current.ai) * 60) *
                diffMult
            );
            onScoreUpdate(pts);
            playArcadeTone(780, "triangle", 0.24, 0.14);
            if (goalsRef.current.player >= 7) {
              setWinner("player");
            } else {
              resetPuck(true);
            }
          } else {
            puck.y = PUCK_R + 4;
            puck.vy = Math.abs(puck.vy);
          }
        } else if (puck.y > H - PUCK_R - 4) {
          if (inGoalMouth) {
            goalsRef.current.ai += 1;
            setAiGoals(goalsRef.current.ai);
            playArcadeTone(160, "sawtooth", 0.22, 0.12);
            if (goalsRef.current.ai >= 7) {
              setWinner("ai");
            } else {
              resetPuck(false);
            }
          } else {
            puck.y = H - PUCK_R - 4;
            puck.vy = -Math.abs(puck.vy);
          }
        }

        // Va chạm tròn đàn hồi với tay cầm Người chơi & AI
        const collidePad = (px: number, py: number, pvx: number, pvy: number) => {
          const dx = puck.x - px;
          const dy = puck.y - py;
          const dist = Math.hypot(dx, dy);
          const minDist = PAD_R + PUCK_R;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            puck.x = px + nx * (minDist + 1);
            puck.y = py + ny * (minDist + 1);
            const speed = Math.min(11.5, Math.max(5.5, Math.hypot(puck.vx, puck.vy) * 1.05));
            puck.vx = nx * speed + pvx * 0.35;
            puck.vy = ny * speed + pvy * 0.35;
            playArcadeTone(520, "triangle", 0.07, 0.09);
          }
        };
        collidePad(pl.x, pl.y, pl.vx, pl.vy);
        collidePad(ai.x, ai.y, 0, 1.5);
        pl.vx *= 0.6;
        pl.vy *= 0.6;
      }

      // Vẽ bàn Air Hockey phản quang
      ctx.fillStyle = "#0B1E2D";
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, W - 8, H - 8);

      // Khung thành 2 đầu
      ctx.fillStyle = "#F43F5E";
      ctx.fillRect((W - GOAL_W) / 2, 0, GOAL_W, 7);
      ctx.fillStyle = "#10B981";
      ctx.fillRect((W - GOAL_W) / 2, H - 7, GOAL_W, 7);

      // Vạch giữa sân & vòng tròn trung tâm
      ctx.strokeStyle = "rgba(56,189,248,0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, H / 2);
      ctx.lineTo(W - 6, H / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 42, 0, Math.PI * 2);
      ctx.stroke();

      // Tay đỡ AI (Đỏ san hô)
      ctx.fillStyle = "#F43F5E";
      ctx.beginPath();
      ctx.arc(aiPadRef.current.x, aiPadRef.current.y, PAD_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFE4E6";
      ctx.beginPath();
      ctx.arc(aiPadRef.current.x, aiPadRef.current.y, 8, 0, Math.PI * 2);
      ctx.fill();

      // Tay đỡ Người chơi (Xanh Ngọc)
      ctx.fillStyle = "#10B981";
      ctx.beginPath();
      ctx.arc(playerPadRef.current.x, playerPadRef.current.y, PAD_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#D1FAE5";
      ctx.beginPath();
      ctx.arc(playerPadRef.current.x, playerPadRef.current.y, 8, 0, Math.PI * 2);
      ctx.fill();

      // Đĩa Puck phát sáng
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(puckRef.current.x, puckRef.current.y, PUCK_R, 0, Math.PI * 2);
      ctx.fill();

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [difficulty, onScoreUpdate, winner]);

  const movePlayerPad = (clientX: number, clientY: number, rect: DOMRect) => {
    const nx = ((clientX - rect.left) / rect.width) * W;
    const ny = ((clientY - rect.top) / rect.height) * H;
    const clampedX = Math.max(PAD_R + 8, Math.min(W - PAD_R - 8, nx));
    const clampedY = Math.max(H / 2 + PAD_R + 4, Math.min(H - PAD_R - 8, ny));
    playerPadRef.current.vx = clampedX - playerPadRef.current.x;
    playerPadRef.current.vy = clampedY - playerPadRef.current.y;
    playerPadRef.current.x = clampedX;
    playerPadRef.current.y = clampedY;
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[340px] items-center justify-between text-xs">
        <div className="flex gap-1">
          {(
            [
              ["easy", "Tập sự"],
              ["pro", "Cao thủ"],
              ["master", "Siêu cấp"],
            ] as const
          ).map(([lv, label]) => (
            <button
              key={lv}
              type="button"
              onClick={() => {
                setDifficulty(lv);
                resetMatch();
              }}
              className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                difficulty === lv
                  ? "bg-sky-500 text-slate-950"
                  : "bg-white/10 text-slate-300 hover:bg-white/20"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-sm font-black text-white">
          <span className="text-emerald-300">{playerGoals}</span> :{" "}
          <span className="text-rose-300">{aiGoals}</span>
        </span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-sky-400/35 shadow-xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) =>
            movePlayerPad(
              e.clientX,
              e.clientY,
              e.currentTarget.getBoundingClientRect()
            )
          }
          onTouchMove={(e) => {
            const t = e.touches[0];
            if (t) {
              movePlayerPad(
                t.clientX,
                t.clientY,
                e.currentTarget.getBoundingClientRect()
              );
            }
          }}
          className="block max-w-full cursor-none touch-none"
        />
        {winner && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/84 p-4 text-center">
            <Trophy className="size-8 text-amber-300" />
            <div className="text-base font-black text-white">
              {winner === "player"
                ? "🏆 BẠN THẮNG ÁP ĐẢO AIR HOCKEY!"
                : "🤖 BOT AI THẮNG HIỆP NÀY!"}
            </div>
            <Button
              size="sm"
              onClick={resetMatch}
              className="bg-sky-500 font-bold text-slate-950 hover:bg-sky-400"
            >
              Đấu hiệp mới (Chạm 7)
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ======================= 6. DÒ MÌN LOGIC PRO (MÁY #6) =======================
const NUM_COLORS = [
  "",
  "text-sky-300",
  "text-emerald-300",
  "text-rose-300",
  "text-amber-300",
  "text-orange-400",
  "text-cyan-300",
  "text-pink-300",
  "text-white",
];

const MINE_PRESETS = [
  { id: "basic", label: "9×9 (10 mìn)", cols: 9, rows: 9, mines: 10, bonus: 300 },
  { id: "medium", label: "11×9 (16 mìn)", cols: 11, rows: 9, mines: 16, bonus: 650 },
  { id: "expert", label: "13×10 (24 mìn)", cols: 13, rows: 10, mines: 24, bonus: 1200 },
] as const;

export function MinesweeperProGame({ onScoreUpdate }: ArcadeGameProps) {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = MINE_PRESETS[presetIdx];
  const [board, setBoard] = useState<MineBoardState>(() =>
    createBlankMineBoard(preset.cols, preset.rows, preset.mines)
  );
  const [flagMode, setFlagMode] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(2);

  const startBoard = (idx: number) => {
    const p = MINE_PRESETS[idx];
    setPresetIdx(idx);
    setBoard(createBlankMineBoard(p.cols, p.rows, p.mines));
    setElapsedSec(0);
    setHintsLeft(2);
  };

  useEffect(() => {
    if (!board.planted || board.status !== "playing") return undefined;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [board.planted, board.status]);

  const handleCellClick = (x: number, y: number) => {
    if (board.status !== "playing") return;
    if (flagMode) {
      setBoard((prev) => toggleMineFlag(prev, x, y));
      playArcadeTone(480, "sine", 0.06, 0.06);
      return;
    }
    const next = revealMineCell(board, x, y);
    setBoard(next);
    if (next.status === "lost") {
      playArcadeTone(130, "sawtooth", 0.3, 0.14);
    } else if (next.status === "won") {
      playArcadeTone(880, "triangle", 0.3, 0.14);
      const timeBonus = Math.max(0, 300 - elapsedSec * 2);
      onScoreUpdate(preset.bonus + timeBonus);
    } else {
      playArcadeTone(580, "triangle", 0.06, 0.07);
      let safeOpened = 0;
      for (const r of next.cells) {
        for (const c of r) if (c.revealed && !c.mine) safeOpened += 1;
      }
      onScoreUpdate(safeOpened * 8);
    }
  };

  const useRadarHint = () => {
    if (hintsLeft <= 0 || board.status !== "playing") return;
    for (let y = 0; y < board.rows; y += 1) {
      for (let x = 0; x < board.cols; x += 1) {
        const c = board.cells[y][x];
        if (!c.mine && !c.revealed && !c.flagged) {
          setHintsLeft((h) => h - 1);
          handleCellClick(x, y);
          return;
        }
      }
    }
  };

  let flagsUsed = 0;
  for (const row of board.cells) {
    for (const c of row) if (c.flagged) flagsUsed += 1;
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {MINE_PRESETS.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => startBoard(idx)}
            className={`rounded-xl border px-2.5 py-1 text-xs font-bold ${
              idx === presetIdx
                ? "border-emerald-400 bg-emerald-500/25 text-white"
                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-[440px] items-center justify-between text-xs">
        <span className="font-bold text-amber-300">
          💣 Mìn còn: {Math.max(0, board.mineCount - flagsUsed)} · ⏱ {elapsedSec}s
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant="outline"
            disabled={hintsLeft <= 0 || board.status !== "playing"}
            onClick={useRadarHint}
            className="gap-1 border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
          >
            <Lightbulb className="size-3" /> Gợi ý ({hintsLeft})
          </Button>
          <Button
            size="xs"
            onClick={() => setFlagMode((v) => !v)}
            className={`gap-1 ${
              flagMode
                ? "bg-rose-500 text-white hover:bg-rose-400"
                : "bg-white/10 text-slate-200 hover:bg-white/20"
            }`}
          >
            <Flag className="size-3" /> {flagMode ? "Đang Cắm cờ" : "Chế độ Mở ô"}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => startBoard(presetIdx)}
            className="text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        </div>
      </div>

      <div
        style={{
          gridTemplateColumns: `repeat(${board.cols}, minmax(0, 1fr))`,
        }}
        className="grid gap-1 rounded-2xl border border-emerald-400/30 bg-slate-950/90 p-2.5"
      >
        {board.cells.flatMap((row) =>
          row.map((cell) => (
            <button
              key={`${cell.x}-${cell.y}`}
              type="button"
              onClick={() => handleCellClick(cell.x, cell.y)}
              onContextMenu={(e) => {
                e.preventDefault();
                setBoard((prev) => toggleMineFlag(prev, cell.x, cell.y));
              }}
              className={`flex size-7 items-center justify-center rounded-md font-mono text-xs font-black transition-colors sm:size-8 ${
                cell.revealed
                  ? cell.mine
                    ? "bg-rose-600 text-white"
                    : "bg-slate-800/80 " + NUM_COLORS[cell.adjacent]
                  : cell.flagged
                    ? "border border-amber-400/60 bg-amber-500/20 text-amber-300"
                    : "border border-white/10 bg-slate-700/80 hover:bg-teal-600/40"
              }`}
            >
              {cell.revealed
                ? cell.mine
                  ? "💣"
                  : cell.adjacent > 0
                    ? cell.adjacent
                    : ""
                : cell.flagged
                  ? "🚩"
                  : ""}
            </button>
          ))
        )}
      </div>

      {board.status !== "playing" && (
        <div
          className={`flex items-center gap-3 rounded-xl border px-4 py-2 text-xs font-bold ${
            board.status === "won"
              ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100"
              : "border-rose-400/50 bg-rose-500/20 text-rose-100"
          }`}
        >
          <span>
            {board.status === "won"
              ? "🏆 QUÉT SẠCH BÃI MÌN THÀNH CÔNG!"
              : "💥 Trúng mìn mất rồi — phát đầu tiên luôn an toàn, thử lại nhé!"}
          </span>
          <Button
            size="xs"
            onClick={() => startBoard(presetIdx)}
            className="bg-white text-slate-950 hover:bg-slate-200"
          >
            Ván mới
          </Button>
        </div>
      )}
    </div>
  );
}

// ======================= 7. THỦ THÀNH DIỆT BUG (MÁY #7) =======================
type TowerKind = "laser" | "frost" | "plasma";
interface Tower {
  gx: number;
  gy: number;
  kind: TowerKind;
  level: number;
  cooldown: number;
}
interface EnemyBug {
  id: number;
  pathIdx: number;
  progress: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowTimer: number;
  reward: number;
  color: string;
}

const TD_PATH: [number, number][] = [
  [0, 1],
  [1, 1],
  [2, 1],
  [3, 1],
  [3, 2],
  [3, 3],
  [2, 3],
  [1, 3],
  [1, 4],
  [1, 5],
  [2, 5],
  [3, 5],
  [4, 5],
  [5, 5],
  [5, 4],
  [5, 3],
  [5, 2],
  [6, 2],
  [7, 2],
  [7, 3],
  [7, 4],
  [8, 4],
  [9, 4],
];

const TOWER_SPECS: Record<
  TowerKind,
  { label: string; cost: number; range: number; dmg: number; cd: number; color: string }
> = {
  laser: { label: "🔫 Laser (50🪙)", cost: 50, range: 2.3, dmg: 18, cd: 16, color: "#38BDF8" },
  frost: { label: "❄️ Băng (65🪙)", cost: 65, range: 2.1, dmg: 10, cd: 22, color: "#2DD4BF" },
  plasma: { label: "💥 Pháo (90🪙)", cost: 90, range: 2.7, dmg: 38, cd: 36, color: "#F59E0B" },
};

export function BugDefenseGame({ onScoreUpdate }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedKind, setSelectedKind] = useState<TowerKind>("laser");
  const [coins, setCoins] = useState(140);
  const [lives, setLives] = useState(10);
  const [wave, setWave] = useState(1);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");

  const towersRef = useRef<Tower[]>([]);
  const bugsRef = useRef<EnemyBug[]>([]);
  const beamsRef = useRef<{ x1: number; y1: number; x2: number; y2: number; color: string; ttl: number }[]>([]);
  const coinsRef = useRef(140);
  const livesRef = useRef(10);
  const waveRef = useRef(1);
  const scoreRef = useRef(0);
  const spawnQueueRef = useRef(8);

  const COLS = 10;
  const ROWS = 7;
  const CELL = 38;
  const pathSet = new Set(TD_PATH.map(([x, y]) => `${x},${y}`));

  const reset = () => {
    towersRef.current = [];
    bugsRef.current = [];
    beamsRef.current = [];
    coinsRef.current = 140;
    livesRef.current = 10;
    waveRef.current = 1;
    scoreRef.current = 0;
    spawnQueueRef.current = 8;
    setCoins(140);
    setLives(10);
    setWave(1);
    setScore(0);
    setStatus("playing");
  };

  useEffect(() => {
    let raf = 0;
    let tick = 0;
    let nextId = 1;

    const loop = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      if (status === "playing") {
        tick += 1;
        // Sinh Bug theo đợt
        if (spawnQueueRef.current > 0 && tick % 42 === 0) {
          spawnQueueRef.current -= 1;
          const w = waveRef.current;
          const isBoss = spawnQueueRef.current === 0 && w >= 3;
          const maxHp = isBoss ? 180 + w * 70 : 42 + w * 24;
          bugsRef.current.push({
            id: nextId++,
            pathIdx: 0,
            progress: 0,
            hp: maxHp,
            maxHp,
            speed: isBoss ? 0.024 : 0.038 + (w % 2) * 0.008,
            slowTimer: 0,
            reward: isBoss ? 45 : 16,
            color: isBoss ? "#F43F5E" : w % 2 === 0 ? "#FB923C" : "#EF4444",
          });
        }

        // Cập nhật di chuyển Bug
        const survivingBugs: EnemyBug[] = [];
        for (const bug of bugsRef.current) {
          const effSpeed = bug.slowTimer > 0 ? bug.speed * 0.5 : bug.speed;
          if (bug.slowTimer > 0) bug.slowTimer -= 1;
          bug.progress += effSpeed;
          while (bug.progress >= 1 && bug.pathIdx < TD_PATH.length - 1) {
            bug.progress -= 1;
            bug.pathIdx += 1;
          }
          if (bug.pathIdx >= TD_PATH.length - 1) {
            livesRef.current = Math.max(0, livesRef.current - 1);
            setLives(livesRef.current);
            playArcadeTone(150, "sawtooth", 0.16, 0.1);
            if (livesRef.current <= 0) {
              setStatus("lost");
              onScoreUpdate(scoreRef.current);
            }
          } else {
            survivingBugs.push(bug);
          }
        }
        bugsRef.current = survivingBugs;

        const bugPos = (b: EnemyBug) => {
          const [x1, y1] = TD_PATH[b.pathIdx];
          const [x2, y2] = TD_PATH[Math.min(TD_PATH.length - 1, b.pathIdx + 1)];
          return {
            x: x1 + (x2 - x1) * b.progress,
            y: y1 + (y2 - y1) * b.progress,
          };
        };

        // Tháp bắn tự động
        for (const tw of towersRef.current) {
          if (tw.cooldown > 0) {
            tw.cooldown -= 1;
            continue;
          }
          const spec = TOWER_SPECS[tw.kind];
          let target: EnemyBug | null = null;
          let bestIdx = -1;
          for (const b of bugsRef.current) {
            const p = bugPos(b);
            if (Math.hypot(p.x - tw.gx, p.y - tw.gy) <= spec.range) {
              if (b.pathIdx > bestIdx) {
                bestIdx = b.pathIdx;
                target = b;
              }
            }
          }
          if (target) {
            tw.cooldown = spec.cd;
            const tp = bugPos(target);
            const dmg = spec.dmg * (1 + (tw.level - 1) * 0.55);
            target.hp -= dmg;
            if (tw.kind === "frost") target.slowTimer = 70;
            if (tw.kind === "plasma") {
              for (const other of bugsRef.current) {
                if (other.id === target.id) continue;
                const op = bugPos(other);
                if (Math.hypot(op.x - tp.x, op.y - tp.y) <= 1.2) {
                  other.hp -= dmg * 0.6;
                }
              }
            }
            beamsRef.current.push({
              x1: tw.gx * CELL + CELL / 2,
              y1: tw.gy * CELL + CELL / 2,
              x2: tp.x * CELL + CELL / 2,
              y2: tp.y * CELL + CELL / 2,
              color: spec.color,
              ttl: 6,
            });
          }
        }

        // Xóa Bug hết máu & cộng xu
        const afterShot: EnemyBug[] = [];
        for (const b of bugsRef.current) {
          if (b.hp <= 0) {
            coinsRef.current += b.reward;
            scoreRef.current += b.reward * 8;
            setCoins(coinsRef.current);
            setScore(scoreRef.current);
            onScoreUpdate(scoreRef.current);
            playArcadeTone(640, "sine", 0.06, 0.06);
          } else {
            afterShot.push(b);
          }
        }
        bugsRef.current = afterShot;

        // Qua đợt mới
        if (spawnQueueRef.current === 0 && bugsRef.current.length === 0 && livesRef.current > 0) {
          if (waveRef.current >= 6) {
            scoreRef.current += livesRef.current * 60;
            setScore(scoreRef.current);
            onScoreUpdate(scoreRef.current);
            setStatus("won");
            playArcadeTone(880, "triangle", 0.3, 0.14);
          } else {
            waveRef.current += 1;
            spawnQueueRef.current = 7 + waveRef.current * 2;
            coinsRef.current += 35;
            setWave(waveRef.current);
            setCoins(coinsRef.current);
          }
        }
      }

      // Vẽ bản đồ Thủ Thành
      ctx.fillStyle = "#102833";
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

      for (let y = 0; y < ROWS; y += 1) {
        for (let x = 0; x < COLS; x += 1) {
          ctx.strokeStyle = "rgba(255,255,255,0.06)";
          ctx.strokeRect(x * CELL, y * CELL, CELL, CELL);
        }
      }

      // Đường mạch điện
      for (const [px, py] of TD_PATH) {
        ctx.fillStyle = "#1E3A4C";
        ctx.fillRect(px * CELL + 1, py * CELL + 1, CELL - 2, CELL - 2);
      }
      const [endX, endY] = TD_PATH[TD_PATH.length - 1];
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🖥️", endX * CELL + CELL / 2, endY * CELL + 26);

      // Tháp
      for (const tw of towersRef.current) {
        const spec = TOWER_SPECS[tw.kind];
        ctx.fillStyle = spec.color;
        ctx.beginPath();
        ctx.arc(tw.gx * CELL + CELL / 2, tw.gy * CELL + CELL / 2, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0F172A";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(`L${tw.level}`, tw.gx * CELL + CELL / 2, tw.gy * CELL + 23);
      }

      // Tia đạn
      beamsRef.current = beamsRef.current.filter((bm) => {
        ctx.strokeStyle = bm.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
        bm.ttl -= 1;
        return bm.ttl > 0;
      });

      // Quái Bug
      for (const b of bugsRef.current) {
        const [x1, y1] = TD_PATH[b.pathIdx];
        const [x2, y2] = TD_PATH[Math.min(TD_PATH.length - 1, b.pathIdx + 1)];
        const bx = (x1 + (x2 - x1) * b.progress) * CELL + CELL / 2;
        const by = (y1 + (y2 - y1) * b.progress) * CELL + CELL / 2;
        ctx.fillStyle = b.slowTimer > 0 ? "#67E8F9" : b.color;
        ctx.beginPath();
        ctx.arc(bx, by, 11, 0, Math.PI * 2);
        ctx.fill();
        // Thanh máu
        ctx.fillStyle = "#0F172A";
        ctx.fillRect(bx - 12, by - 17, 24, 4);
        ctx.fillStyle = "#34D399";
        ctx.fillRect(bx - 12, by - 17, Math.max(2, (b.hp / b.maxHp) * 24), 4);
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [onScoreUpdate, status]);

  const handleBoardClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (status !== "playing") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return;
    if (pathSet.has(`${gx},${gy}`)) return;

    const existing = towersRef.current.find((t) => t.gx === gx && t.gy === gy);
    if (existing) {
      const upCost = 45 * existing.level;
      if (existing.level < 3 && coinsRef.current >= upCost) {
        coinsRef.current -= upCost;
        existing.level += 1;
        setCoins(coinsRef.current);
        playArcadeTone(740, "triangle", 0.14, 0.1);
      }
      return;
    }

    const spec = TOWER_SPECS[selectedKind];
    if (coinsRef.current < spec.cost) return;
    coinsRef.current -= spec.cost;
    towersRef.current.push({
      gx,
      gy,
      kind: selectedKind,
      level: 1,
      cooldown: 0,
    });
    setCoins(coinsRef.current);
    playArcadeTone(520, "triangle", 0.12, 0.1);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[380px] items-center justify-between text-xs">
        <span className="font-bold text-teal-200">
          🏰 Đợt {wave}/6 · 🪙 {coins} · ❤️ {lives} · Điểm: {score}
        </span>
        <Button size="xs" variant="ghost" onClick={reset} className="text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" />
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(TOWER_SPECS) as TowerKind[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setSelectedKind(k)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
              selectedKind === k
                ? "border-teal-300 bg-teal-500/30 text-white"
                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            {TOWER_SPECS[k].label}
          </button>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-teal-400/35 shadow-xl">
        <canvas
          ref={canvasRef}
          width={COLS * CELL}
          height={ROWS * CELL}
          onClick={handleBoardClick}
          className="block max-w-full cursor-pointer"
        />
        {status !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/84 p-4 text-center">
            <Shield className="size-8 text-teal-300" />
            <div className="text-base font-black text-white">
              {status === "won"
                ? `🏆 BẢO VỆ SERVER THÀNH CÔNG! (${score}đ)`
                : `💥 SERVER BỊ TRÀN BUG Ở ĐỢT ${wave}!`}
            </div>
            <Button size="sm" onClick={reset} className="bg-teal-500 font-bold text-slate-950 hover:bg-teal-400">
              Chơi trận mới
            </Button>
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-400">
        Mẹo: Click lần nữa vào tháp đã xây để nâng cấp lên L2 / L3 mạnh gấp rưỡi!
      </p>
    </div>
  );
}

// ======================= 8. PAC-CODER SĂN NGỌC (MÁY #8) =======================
const PAC_MAP = [
  "###############",
  "#o.....#.....o#",
  "#.##.#.#.#.##.#",
  "#.............#",
  "#.##.#.#.#.##.#",
  ".....#...#.....",
  "#.##.#####.##.#",
  "#.............#",
  "#.##.#####.##.#",
  "#o...........o#",
  "###############",
];

export function PacCoderGame({ onScoreUpdate }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<"playing" | "won" | "gameover">("playing");

  const COLS = 15;
  const ROWS = 11;
  const CELL = 26;

  const buildDots = () => {
    const dots = new Set<string>();
    const pills = new Set<string>();
    PAC_MAP.forEach((row, y) => {
      row.split("").forEach((ch, x) => {
        if (ch === ".") dots.add(`${x},${y}`);
        if (ch === "o") pills.add(`${x},${y}`);
      });
    });
    return { dots, pills };
  };

  const pacRef = useRef({ x: 7, y: 7, dx: 1, dy: 0, nextDx: 1, nextDy: 0 });
  const ghostsRef = useRef([
    { x: 6, y: 5, dx: 0, dy: -1, color: "#EF4444" },
    { x: 7, y: 5, dx: 1, dy: 0, color: "#38BDF8" },
    { x: 8, y: 5, dx: -1, dy: 0, color: "#F472B6" },
    { x: 7, y: 3, dx: 1, dy: 0, color: "#FB923C" },
  ]);
  const itemsRef = useRef(buildDots());
  const powerTicksRef = useRef(0);
  const scoreRef = useRef(0);
  const statusRef = useRef<"playing" | "won" | "gameover">("playing");

  const reset = useCallback(() => {
    pacRef.current = { x: 7, y: 7, dx: 1, dy: 0, nextDx: 1, nextDy: 0 };
    ghostsRef.current = [
      { x: 6, y: 5, dx: 0, dy: -1, color: "#EF4444" },
      { x: 7, y: 5, dx: 1, dy: 0, color: "#38BDF8" },
      { x: 8, y: 5, dx: -1, dy: 0, color: "#F472B6" },
      { x: 7, y: 3, dx: 1, dy: 0, color: "#FB923C" },
    ];
    itemsRef.current = buildDots();
    powerTicksRef.current = 0;
    scoreRef.current = 0;
    statusRef.current = "playing";
    setScore(0);
    setStatus("playing");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        pacRef.current.nextDx = 0;
        pacRef.current.nextDy = -1;
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        pacRef.current.nextDx = 0;
        pacRef.current.nextDy = 1;
      } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        pacRef.current.nextDx = -1;
        pacRef.current.nextDy = 0;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        pacRef.current.nextDx = 1;
        pacRef.current.nextDy = 0;
      } else if (e.code === "Space" && statusRef.current !== "playing") {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reset]);

  useEffect(() => {
    const isWall = (x: number, y: number) => {
      const wx = (x + COLS) % COLS;
      if (y < 0 || y >= ROWS) return true;
      return PAC_MAP[y][wx] === "#";
    };

    const draw = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#091322";
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

      for (let y = 0; y < ROWS; y += 1) {
        for (let x = 0; x < COLS; x += 1) {
          if (PAC_MAP[y][x] === "#") {
            ctx.fillStyle = "#1D4ED8";
            ctx.fillRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4);
          } else if (itemsRef.current.dots.has(`${x},${y}`)) {
            ctx.fillStyle = "#FDE68A";
            ctx.beginPath();
            ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, 3, 0, Math.PI * 2);
            ctx.fill();
          } else if (itemsRef.current.pills.has(`${x},${y}`)) {
            ctx.fillStyle = "#38BDF8";
            ctx.beginPath();
            ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Pac-Coder
      const p = pacRef.current;
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(p.x * CELL + CELL / 2, p.y * CELL + CELL / 2, 10, 0.25, Math.PI * 1.75);
      ctx.lineTo(p.x * CELL + CELL / 2, p.y * CELL + CELL / 2);
      ctx.fill();

      // 4 Ghost Bugs
      for (const g of ghostsRef.current) {
        ctx.fillStyle = powerTicksRef.current > 0 ? "#2563EB" : g.color;
        ctx.beginPath();
        ctx.arc(g.x * CELL + CELL / 2, g.y * CELL + CELL / 2, 10, Math.PI, 0);
        ctx.lineTo(g.x * CELL + CELL - 3, g.y * CELL + CELL - 4);
        ctx.lineTo(g.x * CELL + 3, g.y * CELL + CELL - 4);
        ctx.closePath();
        ctx.fill();
      }
    };

    draw();
    const timer = window.setInterval(() => {
      if (statusRef.current !== "playing") {
        draw();
        return;
      }
      const p = pacRef.current;
      if (!isWall(p.x + p.nextDx, p.y + p.nextDy)) {
        p.dx = p.nextDx;
        p.dy = p.nextDy;
      }
      if (!isWall(p.x + p.dx, p.y + p.dy)) {
        p.x = (p.x + p.dx + COLS) % COLS;
        p.y += p.dy;
      }

      const key = `${p.x},${p.y}`;
      if (itemsRef.current.dots.delete(key)) {
        scoreRef.current += 20;
        setScore(scoreRef.current);
        onScoreUpdate(scoreRef.current);
        playArcadeTone(520, "sine", 0.04, 0.04);
      }
      if (itemsRef.current.pills.delete(key)) {
        powerTicksRef.current = 28;
        scoreRef.current += 80;
        setScore(scoreRef.current);
        onScoreUpdate(scoreRef.current);
        playArcadeTone(760, "triangle", 0.16, 0.1);
      }
      if (powerTicksRef.current > 0) powerTicksRef.current -= 1;

      if (itemsRef.current.dots.size === 0 && itemsRef.current.pills.size === 0) {
        scoreRef.current += 400;
        setScore(scoreRef.current);
        onScoreUpdate(scoreRef.current);
        statusRef.current = "won";
        setStatus("won");
        playArcadeTone(920, "triangle", 0.28, 0.14);
        draw();
        return;
      }

      const checkCollision = () => {
        for (const g of ghostsRef.current) {
          if (g.x === p.x && g.y === p.y) {
            if (powerTicksRef.current > 0) {
              g.x = 7;
              g.y = 5;
              scoreRef.current += 250;
              setScore(scoreRef.current);
              onScoreUpdate(scoreRef.current);
              playArcadeTone(840, "triangle", 0.16, 0.12);
            } else {
              statusRef.current = "gameover";
              setStatus("gameover");
              playArcadeTone(140, "sawtooth", 0.28, 0.14);
            }
          }
        }
      };

      checkCollision();

      // Ghost di chuyển
      const dirs: [number, number][] = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const g of ghostsRef.current) {
        const valid = dirs.filter(
          ([dx, dy]) =>
            !isWall(g.x + dx, g.y + dy) && !(dx === -g.dx && dy === -g.dy)
        );
        const pick =
          valid[Math.floor(Math.random() * valid.length)] ?? [-g.dx, -g.dy];
        g.dx = pick[0];
        g.dy = pick[1];
        g.x = (g.x + g.dx + COLS) % COLS;
        g.y += g.dy;
      }
      checkCollision();
      draw();
    }, 185);

    return () => window.clearInterval(timer);
  }, [onScoreUpdate]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[390px] items-center justify-between text-xs">
        <span className="font-bold text-amber-300">👻 Điểm Pac-Coder: {score}</span>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Chơi lại
        </Button>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-amber-400/35 shadow-xl">
        <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} className="block max-w-full" />
        {status !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/84 p-4 text-center">
            <div className="text-base font-black text-amber-300">
              {status === "won"
                ? `🏆 DỌN SẠCH MÊ CUNG PAC-CODER! (${score}đ)`
                : "👻 BỊ GHOST BUG BẮT MẤT RỒI!"}
            </div>
            <Button size="sm" onClick={reset} className="bg-amber-400 font-bold text-slate-950 hover:bg-amber-300">
              Chơi ván mới (Space)
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
