"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

export interface DeskAppProps {
  onScoreUpdate: (score: number) => void;
}

// ======================= 1. SNAKE (MÁY #2) =======================
export function SnakeGame({ onScoreUpdate }: DeskAppProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<"playing" | "gameover">("playing");
  const dirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 });
  const nextDirRef = useRef<{ x: number; y: number }>({ x: 1, y: 0 });
  const snakeRef = useRef<{ x: number; y: number }[]>([
    { x: 6, y: 7 },
    { x: 5, y: 7 },
    { x: 4, y: 7 },
  ]);
  const appleRef = useRef<{ x: number; y: number }>({ x: 14, y: 7 });
  const scoreRef = useRef(0);
  const statusRef = useRef<"playing" | "gameover">("playing");

  const COLS = 20;
  const ROWS = 14;
  const CELL = 24;

  const spawnApple = useCallback((body: { x: number; y: number }[]) => {
    for (let tries = 0; tries < 80; tries += 1) {
      const ax = Math.floor(Math.random() * COLS);
      const ay = Math.floor(Math.random() * ROWS);
      if (!body.some((s) => s.x === ax && s.y === ay)) {
        return { x: ax, y: ay };
      }
    }
    return { x: 10, y: 7 };
  }, []);

  const reset = useCallback(() => {
    const start = [
      { x: 6, y: 7 },
      { x: 5, y: 7 },
      { x: 4, y: 7 },
    ];
    snakeRef.current = start;
    dirRef.current = { x: 1, y: 0 };
    nextDirRef.current = { x: 1, y: 0 };
    appleRef.current = spawnApple(start);
    scoreRef.current = 0;
    statusRef.current = "playing";
    setScore(0);
    setStatus("playing");
  }, [spawnApple]);

  const setDir = useCallback((dx: number, dy: number) => {
    const cur = dirRef.current;
    if (cur.x + dx === 0 && cur.y + dy === 0) return;
    nextDirRef.current = { x: dx, y: dy };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        setDir(0, -1);
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        setDir(0, 1);
      } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        setDir(-1, 0);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        setDir(1, 0);
      } else if (e.code === "Space" && statusRef.current === "gameover") {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reset, setDir]);

  useEffect(() => {
    const draw = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#0B1F1A";
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

      ctx.strokeStyle = "rgba(34,197,94,0.1)";
      for (let x = 0; x <= COLS; x += 1) {
        ctx.beginPath();
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, ROWS * CELL);
        ctx.stroke();
      }
      for (let y = 0; y <= ROWS; y += 1) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL);
        ctx.lineTo(COLS * CELL, y * CELL);
        ctx.stroke();
      }

      // Apple
      const a = appleRef.current;
      ctx.fillStyle = "#EF4444";
      ctx.beginPath();
      ctx.arc(a.x * CELL + CELL / 2, a.y * CELL + CELL / 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4ADE80";
      ctx.fillRect(a.x * CELL + CELL / 2 - 1, a.y * CELL + 2, 4, 4);

      // Snake
      snakeRef.current.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? "#86EFAC" : idx % 2 === 0 ? "#22C55E" : "#16A34A";
        ctx.fillRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4);
      });
    };

    draw();
    const timer = window.setInterval(() => {
      if (statusRef.current !== "playing") {
        draw();
        return;
      }
      dirRef.current = nextDirRef.current;
      const body = snakeRef.current;
      const head = {
        x: body[0].x + dirRef.current.x,
        y: body[0].y + dirRef.current.y,
      };
      if (
        head.x < 0 ||
        head.x >= COLS ||
        head.y < 0 ||
        head.y >= ROWS ||
        body.some((s) => s.x === head.x && s.y === head.y)
      ) {
        statusRef.current = "gameover";
        setStatus("gameover");
        draw();
        return;
      }
      const nextBody = [head, ...body];
      if (head.x === appleRef.current.x && head.y === appleRef.current.y) {
        scoreRef.current += 10;
        setScore(scoreRef.current);
        onScoreUpdate(scoreRef.current);
        appleRef.current = spawnApple(nextBody);
      } else {
        nextBody.pop();
      }
      snakeRef.current = nextBody;
      draw();
    }, 120);

    return () => window.clearInterval(timer);
  }, [onScoreUpdate, spawnApple]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[480px] items-center justify-between text-xs">
        <span className="font-bold text-emerald-300">🐍 Điểm: {score}</span>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Chơi lại
        </Button>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/35 shadow-xl">
        <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} className="block max-w-full" />
        {status === "gameover" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 backdrop-blur-xs">
            <div className="text-lg font-black text-rose-300">Hết lượt rồi!</div>
            <div className="text-xs text-slate-200">Điểm của bạn: {score}</div>
            <Button size="sm" onClick={reset} className="rounded-full bg-emerald-600 text-white hover:bg-emerald-500">
              Chơi lại (Space)
            </Button>
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <Button size="xs" variant="outline" onClick={() => setDir(-1, 0)} className="border-white/20 bg-white/5 text-white">←</Button>
        <Button size="xs" variant="outline" onClick={() => setDir(0, -1)} className="border-white/20 bg-white/5 text-white">↑</Button>
        <Button size="xs" variant="outline" onClick={() => setDir(0, 1)} className="border-white/20 bg-white/5 text-white">↓</Button>
        <Button size="xs" variant="outline" onClick={() => setDir(1, 0)} className="border-white/20 bg-white/5 text-white">→</Button>
      </div>
    </div>
  );
}

// ======================= 2. FLAPPY BUG (MÁY #3) =======================
export function FlappyGame({ onScoreUpdate }: DeskAppProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<"ready" | "playing" | "gameover">("ready");
  const phaseRef = useRef<"ready" | "playing" | "gameover">("ready");
  const birdYRef = useRef(155);
  const birdVyRef = useRef(0);
  const scoreRef = useRef(0);
  const pipesRef = useRef<{ x: number; gapY: number; passed: boolean }[]>([]);

  const W = 480;
  const H = 330;
  const GAP = 104;

  const reset = useCallback(() => {
    birdYRef.current = 155;
    birdVyRef.current = 0;
    pipesRef.current = [
      { x: 340, gapY: 140, passed: false },
      { x: 560, gapY: 185, passed: false },
    ];
    scoreRef.current = 0;
    phaseRef.current = "playing";
    setScore(0);
    setPhase("playing");
  }, []);

  const flap = useCallback(() => {
    if (phaseRef.current !== "playing") {
      reset();
    }
    birdVyRef.current = -5.6;
  }, [reset]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flap]);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        if (phaseRef.current === "playing") {
          birdVyRef.current += 0.27;
          birdYRef.current += birdVyRef.current;

          for (const p of pipesRef.current) {
            p.x -= 2.45;
            if (!p.passed && p.x + 48 < 96) {
              p.passed = true;
              scoreRef.current += 10;
              setScore(scoreRef.current);
              onScoreUpdate(scoreRef.current);
            }
          }
          if (pipesRef.current.length > 0 && pipesRef.current[0].x < -60) {
            pipesRef.current.shift();
            pipesRef.current.push({
              x: pipesRef.current[pipesRef.current.length - 1].x + 215,
              gapY: 75 + Math.random() * 175,
              passed: false,
            });
          }

          // Va chạm trần/đất hoặc cột
          const hitPipe = pipesRef.current.some(
            (p) =>
              96 + 12 > p.x &&
              96 - 12 < p.x + 48 &&
              (birdYRef.current - 12 < p.gapY - GAP / 2 ||
                birdYRef.current + 12 > p.gapY + GAP / 2)
          );
          if (birdYRef.current < 12 || birdYRef.current > H - 24 || hitPipe) {
            phaseRef.current = "gameover";
            setPhase("gameover");
          }
        }

        // Vẽ bầu trời & cột tường lửa
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#1E6F9F");
        sky.addColorStop(1, "#7DD3FC");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        for (const p of pipesRef.current) {
          ctx.fillStyle = "#16A34A";
          ctx.fillRect(p.x, 0, 48, p.gapY - GAP / 2);
          ctx.fillRect(p.x, p.gapY + GAP / 2, 48, H - (p.gapY + GAP / 2));
          ctx.fillStyle = "#22C55E";
          ctx.fillRect(p.x - 4, p.gapY - GAP / 2 - 14, 56, 14);
          ctx.fillRect(p.x - 4, p.gapY + GAP / 2, 56, 14);
        }

        // Mặt đất
        ctx.fillStyle = "#D5B594";
        ctx.fillRect(0, H - 18, W, 18);

        // Chú chim Flappy Bug
        ctx.fillStyle = "#FACC15";
        ctx.beginPath();
        ctx.arc(96, birdYRef.current, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#F97316";
        ctx.fillRect(108, birdYRef.current - 3, 10, 6);
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.arc(101, birdYRef.current - 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [onScoreUpdate]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[480px] items-center justify-between text-xs">
        <span className="font-bold text-amber-300">🐦 Điểm: {score}</span>
        <span className="text-slate-400">Click màn hình hoặc Space để vỗ cánh</span>
      </div>
      <div
        onClick={flap}
        className="relative cursor-pointer overflow-hidden rounded-2xl border border-sky-400/35 shadow-xl"
      >
        <canvas ref={canvasRef} width={W} height={H} className="block max-w-full" />
        {phase !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/60 backdrop-blur-xs">
            <div className="text-lg font-black text-amber-300">
              {phase === "ready" ? "🐦 Sẵn sàng cất cánh!" : `💥 Va chạm! Điểm: ${score}`}
            </div>
            <Button size="sm" onClick={(e) => { e.stopPropagation(); flap(); }} className="rounded-full bg-amber-500 text-slate-950 hover:bg-amber-400">
              {phase === "ready" ? "Bay ngay (Space)" : "Bay lại"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ======================= 3. BREAKOUT (MÁY #4) =======================
export function BreakoutGame({ onScoreUpdate }: DeskAppProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [phase, setPhase] = useState<"playing" | "won" | "lost">("playing");

  const W = 480;
  const H = 330;
  const paddleXRef = useRef(200);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const ballRef = useRef({ x: 240, y: 260, vx: 3.1, vy: -3.2 });
  const bricksRef = useRef<{ x: number; y: number; w: number; h: number; color: string; alive: boolean }[]>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const phaseRef = useRef<"playing" | "won" | "lost">("playing");

  const makeBricks = () => {
    const colors = ["#E07A5F", "#F59E0B", "#2A9D8F", "#38BDF8", "#84CC16"];
    const list: { x: number; y: number; w: number; h: number; color: string; alive: boolean }[] = [];
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        list.push({
          x: 16 + c * 56,
          y: 26 + r * 22,
          w: 50,
          h: 15,
          color: colors[r],
          alive: true,
        });
      }
    }
    return list;
  };

  const reset = useCallback(() => {
    bricksRef.current = makeBricks();
    paddleXRef.current = 195;
    ballRef.current = { x: 240, y: 265, vx: 3.1, vy: -3.2 };
    scoreRef.current = 0;
    livesRef.current = 3;
    phaseRef.current = "playing";
    setScore(0);
    setLives(3);
    setPhase("playing");
  }, []);

  useEffect(() => {
    bricksRef.current = makeBricks();
    const down = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") keysRef.current.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") keysRef.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") keysRef.current.left = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") keysRef.current.right = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        if (phaseRef.current === "playing") {
          if (keysRef.current.left) paddleXRef.current -= 6;
          if (keysRef.current.right) paddleXRef.current += 6;
          paddleXRef.current = Math.max(4, Math.min(W - 94, paddleXRef.current));

          const b = ballRef.current;
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < 7 || b.x > W - 7) b.vx *= -1;
          if (b.y < 7) b.vy *= -1;

          // Paddle bounce
          if (
            b.vy > 0 &&
            b.y >= H - 28 &&
            b.y <= H - 14 &&
            b.x >= paddleXRef.current - 6 &&
            b.x <= paddleXRef.current + 96
          ) {
            const rel = (b.x - (paddleXRef.current + 45)) / 45;
            b.vx = rel * 4.6;
            b.vy = -Math.abs(b.vy);
          }

          // Brick hit
          for (const br of bricksRef.current) {
            if (!br.alive) continue;
            if (b.x > br.x - 5 && b.x < br.x + br.w + 5 && b.y > br.y - 5 && b.y < br.y + br.h + 5) {
              br.alive = false;
              b.vy *= -1;
              scoreRef.current += 15;
              setScore(scoreRef.current);
              onScoreUpdate(scoreRef.current);
              break;
            }
          }

          if (bricksRef.current.every((br) => !br.alive)) {
            phaseRef.current = "won";
            setPhase("won");
          } else if (b.y > H + 12) {
            livesRef.current -= 1;
            setLives(livesRef.current);
            if (livesRef.current <= 0) {
              phaseRef.current = "lost";
              setPhase("lost");
            } else {
              ballRef.current = { x: paddleXRef.current + 45, y: 265, vx: 3.0, vy: -3.2 };
            }
          }
        }

        ctx.fillStyle = "#132230";
        ctx.fillRect(0, 0, W, H);

        for (const br of bricksRef.current) {
          if (!br.alive) continue;
          ctx.fillStyle = br.color;
          ctx.fillRect(br.x, br.y, br.w, br.h);
        }

        ctx.fillStyle = "#38BDF8";
        ctx.fillRect(paddleXRef.current, H - 22, 90, 10);

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ballRef.current.x, ballRef.current.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [onScoreUpdate]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[480px] items-center justify-between text-xs">
        <span className="font-bold text-orange-300">🧱 Điểm: {score}</span>
        <span className="text-rose-300">{"❤️".repeat(Math.max(0, lives))}</span>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Chơi lại
        </Button>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-orange-400/35 shadow-xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * W;
            paddleXRef.current = Math.max(4, Math.min(W - 94, relX - 45));
          }}
          className="block max-w-full cursor-ew-resize"
        />
        {phase !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 backdrop-blur-xs">
            <div className="text-lg font-black text-amber-300">
              {phase === "won" ? "🏆 Phá sạch tất cả gạch!" : "Hết bóng rồi!"}
            </div>
            <div className="text-xs text-slate-200">Điểm: {score}</div>
            <Button size="sm" onClick={reset} className="rounded-full bg-teal-600 text-white hover:bg-teal-500">
              Chơi lại
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ======================= 4. TETRIS BLOCK DROP (MÁY #9) =======================
const TETROMINOES: { shape: number[][]; color: string }[] = [
  { shape: [[1, 1, 1, 1]], color: "#06B6D4" },
  { shape: [[1, 1], [1, 1]], color: "#F59E0B" },
  { shape: [[0, 1, 0], [1, 1, 1]], color: "#EC4899" },
  { shape: [[0, 1, 1], [1, 1, 0]], color: "#22C55E" },
  { shape: [[1, 1, 0], [0, 1, 1]], color: "#EF4444" },
  { shape: [[1, 0, 0], [1, 1, 1]], color: "#3B82F6" },
  { shape: [[0, 0, 1], [1, 1, 1]], color: "#E07A5F" },
];

function rotateMatrix(m: number[][]): number[][] {
  return m[0].map((_, c) => m.map((row) => row[c]).reverse());
}

export function TetrisGame({ onScoreUpdate }: DeskAppProps) {
  const COLS = 10;
  const ROWS = 16;
  const CELL = 20;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const boardRef = useRef<(string | null)[][]>(
    Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null))
  );
  const pieceRef = useRef<{ shape: number[][]; color: string; x: number; y: number }>({
    ...TETROMINOES[0],
    x: 3,
    y: 0,
  });
  const scoreRef = useRef(0);
  const linesRef = useRef(0);
  const overRef = useRef(false);

  const collides = useCallback(
    (shape: number[][], px: number, py: number) => {
      for (let r = 0; r < shape.length; r += 1) {
        for (let c = 0; c < shape[r].length; c += 1) {
          if (!shape[r][c]) continue;
          const nx = px + c;
          const ny = py + r;
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
          if (ny >= 0 && boardRef.current[ny][nx]) return true;
        }
      }
      return false;
    },
    []
  );

  const spawnPiece = useCallback(() => {
    const def = TETROMINOES[Math.floor(Math.random() * TETROMINOES.length)];
    const next = { shape: def.shape, color: def.color, x: 3, y: 0 };
    if (collides(next.shape, next.x, next.y)) {
      overRef.current = true;
      setGameOver(true);
    }
    pieceRef.current = next;
  }, [collides]);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0B1622";
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

    ctx.strokeStyle = "rgba(148,163,184,0.1)";
    for (let x = 0; x <= COLS; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * CELL, 0);
      ctx.lineTo(x * CELL, ROWS * CELL);
      ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL);
      ctx.lineTo(COLS * CELL, y * CELL);
      ctx.stroke();
    }

    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const col = boardRef.current[r][c];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
      }
    }

    const p = pieceRef.current;
    ctx.fillStyle = p.color;
    for (let r = 0; r < p.shape.length; r += 1) {
      for (let c = 0; c < p.shape[r].length; c += 1) {
        if (p.shape[r][c]) {
          ctx.fillRect((p.x + c) * CELL + 1, (p.y + r) * CELL + 1, CELL - 2, CELL - 2);
        }
      }
    }
  }, []);

  const lockPiece = useCallback(() => {
    const p = pieceRef.current;
    for (let r = 0; r < p.shape.length; r += 1) {
      for (let c = 0; c < p.shape[r].length; c += 1) {
        if (p.shape[r][c] && p.y + r >= 0) {
          boardRef.current[p.y + r][p.x + c] = p.color;
        }
      }
    }
    let cleared = 0;
    const kept = boardRef.current.filter((row) => {
      const full = row.every((cell) => cell !== null);
      if (full) cleared += 1;
      return !full;
    });
    while (kept.length < ROWS) {
      kept.unshift(Array.from({ length: COLS }, () => null));
    }
    boardRef.current = kept;
    if (cleared > 0) {
      const bonus = [0, 100, 300, 500, 800][cleared] ?? cleared * 200;
      scoreRef.current += bonus;
      linesRef.current += cleared;
      setScore(scoreRef.current);
      setLines(linesRef.current);
      onScoreUpdate(scoreRef.current);
    }
    spawnPiece();
  }, [onScoreUpdate, spawnPiece]);

  const move = useCallback(
    (dx: number, dy: number) => {
      if (overRef.current) return;
      const p = pieceRef.current;
      if (!collides(p.shape, p.x + dx, p.y + dy)) {
        p.x += dx;
        p.y += dy;
      } else if (dy > 0) {
        lockPiece();
      }
      draw();
    },
    [collides, draw, lockPiece]
  );

  const rotate = useCallback(() => {
    if (overRef.current) return;
    const p = pieceRef.current;
    const nextShape = rotateMatrix(p.shape);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collides(nextShape, p.x + kick, p.y)) {
        p.shape = nextShape;
        p.x += kick;
        draw();
        return;
      }
    }
  }, [collides, draw]);

  const hardDrop = useCallback(() => {
    if (overRef.current) return;
    const p = pieceRef.current;
    while (!collides(p.shape, p.x, p.y + 1)) {
      p.y += 1;
    }
    lockPiece();
    draw();
  }, [collides, draw, lockPiece]);

  const reset = useCallback(() => {
    boardRef.current = Array.from({ length: ROWS }, () =>
      Array.from({ length: COLS }, () => null)
    );
    scoreRef.current = 0;
    linesRef.current = 0;
    overRef.current = false;
    setScore(0);
    setLines(0);
    setGameOver(false);
    spawnPiece();
    draw();
  }, [draw, spawnPiece]);

  useEffect(() => {
    spawnPiece();
    draw();
    const timer = window.setInterval(() => move(0, 1), 460);
    return () => window.clearInterval(timer);
  }, [draw, move, spawnPiece]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        move(-1, 0);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        move(1, 0);
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        move(0, 1);
      } else if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        rotate();
      } else if (e.code === "Space") {
        e.preventDefault();
        hardDrop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hardDrop, move, rotate]);

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:justify-center sm:gap-5">
      <div className="relative overflow-hidden rounded-2xl border border-cyan-400/35 shadow-xl">
        <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} className="block" />
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/80">
            <div className="text-base font-black text-rose-300">Chạm nóc rồi!</div>
            <Button size="sm" onClick={reset} className="rounded-full bg-cyan-600 text-white hover:bg-cyan-500">
              Chơi lại
            </Button>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2.5 text-xs">
        <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5">
          <div className="text-slate-400">Điểm số</div>
          <div className="text-xl font-black text-cyan-300">{score}</div>
          <div className="mt-1 text-slate-400">Đã xóa: {lines} hàng</div>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <Button size="xs" variant="outline" onClick={() => move(-1, 0)} className="border-white/20 bg-white/5 text-white">←</Button>
          <Button size="xs" variant="outline" onClick={rotate} className="border-white/20 bg-white/5 text-white">↻</Button>
          <Button size="xs" variant="outline" onClick={() => move(1, 0)} className="border-white/20 bg-white/5 text-white">→</Button>
          <Button size="xs" variant="outline" onClick={() => move(0, 1)} className="col-span-1 border-white/20 bg-white/5 text-white">↓</Button>
          <Button size="xs" variant="outline" onClick={hardDrop} className="col-span-2 border-cyan-400/40 bg-cyan-500/20 text-cyan-200">Rơi thẳng</Button>
        </div>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-300 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Làm mới
        </Button>
      </div>
    </div>
  );
}

// ======================= 5. SPACE SHOOTER (MÁY #12) =======================
export function SpaceShooterGame({ onScoreUpdate }: DeskAppProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [over, setOver] = useState(false);

  const W = 480;
  const H = 330;
  const shipXRef = useRef(240);
  const keysRef = useRef({ left: false, right: false });
  const bulletsRef = useRef<{ x: number; y: number }[]>([]);
  const enemiesRef = useRef<{ x: number; y: number; color: string; alive: boolean }[]>([]);
  const enemyDirRef = useRef(1);
  const fireTickRef = useRef(0);
  const scoreRef = useRef(0);
  const waveRef = useRef(1);
  const overRef = useRef(false);

  const spawnWave = useCallback((wNum: number) => {
    const colors = ["#F43F5E", "#F59E0B", "#38BDF8"];
    const list: { x: number; y: number; color: string; alive: boolean }[] = [];
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        list.push({
          x: 56 + c * 56,
          y: 34 + r * 34 + Math.min(24, (wNum - 1) * 6),
          color: colors[r],
          alive: true,
        });
      }
    }
    enemiesRef.current = list;
    enemyDirRef.current = 1;
  }, []);

  const reset = useCallback(() => {
    shipXRef.current = 240;
    bulletsRef.current = [];
    scoreRef.current = 0;
    waveRef.current = 1;
    overRef.current = false;
    setScore(0);
    setWave(1);
    setOver(false);
    spawnWave(1);
  }, [spawnWave]);

  useEffect(() => {
    spawnWave(1);
    const down = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") keysRef.current.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") keysRef.current.right = true;
      if (e.code === "Space" && !overRef.current) {
        e.preventDefault();
        bulletsRef.current.push({ x: shipXRef.current, y: H - 40 });
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") keysRef.current.left = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") keysRef.current.right = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [spawnWave]);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        if (!overRef.current) {
          if (keysRef.current.left) shipXRef.current -= 5;
          if (keysRef.current.right) shipXRef.current += 5;
          shipXRef.current = Math.max(22, Math.min(W - 22, shipXRef.current));

          fireTickRef.current += 1;
          if (fireTickRef.current % 18 === 0) {
            bulletsRef.current.push({ x: shipXRef.current, y: H - 40 });
          }

          bulletsRef.current = bulletsRef.current
            .map((b) => ({ x: b.x, y: b.y - 6.5 }))
            .filter((b) => b.y > -10);

          const speed = 1.0 + waveRef.current * 0.25;
          let hitEdge = false;
          for (const en of enemiesRef.current) {
            if (!en.alive) continue;
            en.x += enemyDirRef.current * speed;
            if (en.x < 24 || en.x > W - 24) hitEdge = true;
          }
          if (hitEdge) {
            enemyDirRef.current *= -1;
            for (const en of enemiesRef.current) {
              if (en.alive) en.y += 14;
            }
          }

          for (const b of bulletsRef.current) {
            for (const en of enemiesRef.current) {
              if (en.alive && Math.abs(b.x - en.x) < 18 && Math.abs(b.y - en.y) < 14) {
                en.alive = false;
                b.y = -99;
                scoreRef.current += 20;
                setScore(scoreRef.current);
                onScoreUpdate(scoreRef.current);
                break;
              }
            }
          }

          if (enemiesRef.current.some((en) => en.alive && en.y >= H - 46)) {
            overRef.current = true;
            setOver(true);
          } else if (enemiesRef.current.every((en) => !en.alive)) {
            waveRef.current += 1;
            setWave(waveRef.current);
            spawnWave(waveRef.current);
          }
        }

        ctx.fillStyle = "#0B1526";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        for (let i = 0; i < 24; i += 1) {
          ctx.fillRect((i * 73) % W, (i * 53) % H, 2, 2);
        }

        for (const en of enemiesRef.current) {
          if (!en.alive) continue;
          ctx.fillStyle = en.color;
          ctx.fillRect(en.x - 14, en.y - 9, 28, 18);
          ctx.fillStyle = "#0F172A";
          ctx.fillRect(en.x - 8, en.y - 3, 5, 5);
          ctx.fillRect(en.x + 3, en.y - 3, 5, 5);
        }

        ctx.fillStyle = "#FACC15";
        for (const b of bulletsRef.current) {
          ctx.fillRect(b.x - 2, b.y - 8, 4, 14);
        }

        // Starship
        const sx = shipXRef.current;
        ctx.fillStyle = "#38BDF8";
        ctx.beginPath();
        ctx.moveTo(sx, H - 40);
        ctx.lineTo(sx - 18, H - 14);
        ctx.lineTo(sx + 18, H - 14);
        ctx.closePath();
        ctx.fill();
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [onScoreUpdate, spawnWave]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[480px] items-center justify-between text-xs">
        <span className="font-bold text-sky-300">🚀 Điểm: {score} · Đợt {wave}</span>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Chơi lại
        </Button>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-sky-400/35 shadow-xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            shipXRef.current = Math.max(
              22,
              Math.min(W - 22, ((e.clientX - rect.left) / rect.width) * W)
            );
          }}
          className="block max-w-full cursor-crosshair"
        />
        {over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75">
            <div className="text-lg font-black text-rose-300">Tàu Bug đã đổ bộ!</div>
            <div className="text-xs text-slate-200">Điểm: {score} (Đợt {wave})</div>
            <Button size="sm" onClick={reset} className="rounded-full bg-sky-600 text-white hover:bg-sky-500">
              Xuất kích lại
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ======================= 6. PARTICLE FIREWORKS LAB (MÁY #16) =======================
interface ParticleItem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

const PARTICLE_COLORS = [
  "#F97316",
  "#38BDF8",
  "#FACC15",
  "#2DD4BF",
  "#FB7185",
  "#4ADE80",
];

export function ParticleSandboxApp({ onScoreUpdate }: DeskAppProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<ParticleItem[]>([]);
  const [mode, setMode] = useState<"fireworks" | "rainbow" | "vortex">("fireworks");
  const [gravity, setGravity] = useState(true);
  const [autoShow, setAutoShow] = useState(true);
  const [launched, setLaunched] = useState(0);
  const modeRef = useRef(mode);
  const gravityRef = useRef(gravity);
  const autoRef = useRef(autoShow);
  const draggingRef = useRef(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    gravityRef.current = gravity;
  }, [gravity]);
  useEffect(() => {
    autoRef.current = autoShow;
  }, [autoShow]);

  const W = 500;
  const H = 320;

  const emitAt = useCallback(
    (x: number, y: number, count: number = 34) => {
      const m = modeRef.current;
      const baseColor =
        PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
      for (let i = 0; i < count; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = m === "rainbow" ? 1 + Math.random() * 2.5 : 1.5 + Math.random() * 4.2;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (m === "fireworks" ? 1.4 : 0),
          life: 48 + Math.random() * 40,
          color: m === "rainbow" ? PARTICLE_COLORS[i % PARTICLE_COLORS.length] : baseColor,
          size: 2.2 + Math.random() * 2.6,
        });
      }
      if (particlesRef.current.length > 600) {
        particlesRef.current = particlesRef.current.slice(-600);
      }
      setLaunched((prev) => {
        const next = prev + 1;
        onScoreUpdate(next * 5);
        return next;
      });
    },
    [onScoreUpdate]
  );

  useEffect(() => {
    let raf = 0;
    let tick = 0;
    const step = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        tick += 1;
        if (autoRef.current && tick % 55 === 0) {
          emitAt(90 + Math.random() * (W - 180), 60 + Math.random() * 140, 28);
        }

        ctx.fillStyle = "rgba(13, 24, 36, 0.22)";
        ctx.fillRect(0, 0, W, H);

        const next: ParticleItem[] = [];
        for (const p of particlesRef.current) {
          if (modeRef.current === "vortex") {
            const dx = W / 2 - p.x;
            const dy = H / 2 - p.y;
            p.vx += (dx * 0.0008 - dy * 0.0014);
            p.vy += (dy * 0.0008 + dx * 0.0014);
          } else if (gravityRef.current) {
            p.vy += 0.08;
          }
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.985;
          p.vy *= 0.985;
          p.life -= 1;
          if (p.life > 0) {
            ctx.globalAlpha = Math.min(1, p.life / 30);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            next.push(p);
          }
        }
        ctx.globalAlpha = 1;
        particlesRef.current = next;
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [emitAt]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
        {(
          [
            ["fireworks", "🎆 Pháo hoa"],
            ["rainbow", "🌈 Cầu vồng"],
            ["vortex", "🌀 Xoáy trọng lực"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`rounded-full px-3 py-1 font-bold transition-colors ${
              mode === id ? "bg-orange-500 text-slate-950" : "bg-white/10 text-slate-200 hover:bg-white/20"
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setGravity((v) => !v)}
          className={`rounded-full px-2.5 py-1 font-semibold ${
            gravity ? "bg-teal-500/30 text-teal-200" : "bg-white/10 text-slate-400"
          }`}
        >
          Trọng lực: {gravity ? "Bật" : "Tắt"}
        </button>
        <button
          type="button"
          onClick={() => setAutoShow((v) => !v)}
          className={`rounded-full px-2.5 py-1 font-semibold ${
            autoShow ? "bg-amber-500/30 text-amber-200" : "bg-white/10 text-slate-400"
          }`}
        >
          Tự bắn: {autoShow ? "Bật" : "Tắt"}
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onMouseDown={(e) => {
          draggingRef.current = true;
          const rect = e.currentTarget.getBoundingClientRect();
          emitAt(
            ((e.clientX - rect.left) / rect.width) * W,
            ((e.clientY - rect.top) / rect.height) * H,
            40
          );
        }}
        onMouseUp={() => {
          draggingRef.current = false;
        }}
        onMouseLeave={() => {
          draggingRef.current = false;
        }}
        onMouseMove={(e) => {
          if (!draggingRef.current) return;
          const rect = e.currentTarget.getBoundingClientRect();
          emitAt(
            ((e.clientX - rect.left) / rect.width) * W,
            ((e.clientY - rect.top) / rect.height) * H,
            10
          );
        }}
        className="block max-w-full cursor-crosshair rounded-2xl border border-orange-400/35 bg-[#0D1824] shadow-xl"
      />
      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
        <Sparkles className="size-3.5 text-orange-300" />
        Click hoặc kéo chuột để vẽ pháo hoa · Đã phóng {launched} chùm hạt
      </div>
    </div>
  );
}
