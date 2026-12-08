"use client";

import { Download, Eraser, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  type CaroCell,
  type Grid2048,
  type MemoryCard,
  type MoveDir,
  createEmpty2048Grid,
  createMemoryDeck,
  findCaroAiMove,
  findCaroWinner,
  generateSolvableMaze,
  has2048Moves,
  slide2048Grid,
  spawn2048Tile,
} from "@/lib/classroom3d/desk-stations";

import type { DeskAppProps } from "./desk-games-arcade";

// Helper phát âm WebAudio nhỏ gọn cho Piano & Simon
let sharedSynthCtx: AudioContext | null = null;
function playTone(
  freq: number,
  type: OscillatorType = "triangle",
  durationSec: number = 0.28,
  volume: number = 0.14
) {
  if (typeof window === "undefined") return;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return;
  if (!sharedSynthCtx) sharedSynthCtx = new Ctx();
  if (sharedSynthCtx.state === "suspended") {
    void sharedSynthCtx.resume();
  }
  const now = sharedSynthCtx.currentTime;
  const osc = sharedSynthCtx.createOscillator();
  const gain = sharedSynthCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
  osc.connect(gain);
  gain.connect(sharedSynthCtx.destination);
  osc.start(now);
  osc.stop(now + durationSec);
}

// ======================= 7. MEMORY MATCH (MÁY #5) =======================
export function MemoryMatchGame({ onScoreUpdate }: DeskAppProps) {
  const [cards, setCards] = useState<MemoryCard[]>(() => createMemoryDeck(101));
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const matchedPairs = cards.filter((c) => c.matched).length / 2;
  const won = matchedPairs === 8;

  const reset = () => {
    setCards(createMemoryDeck(Date.now()));
    setSelected([]);
    setMoves(0);
    setLocked(false);
  };

  const handleFlip = (idx: number) => {
    if (locked || cards[idx].flipped || cards[idx].matched) return;
    const nextCards = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextSel = [...selected, idx];
    setCards(nextCards);
    setSelected(nextSel);

    if (nextSel.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextSel;
      if (nextCards[a].symbol === nextCards[b].symbol) {
        const updated = nextCards.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : c
        );
        setCards(updated);
        setSelected([]);
        playTone(660, "triangle", 0.16, 0.1);
        const totalMatched = updated.filter((c) => c.matched).length / 2;
        if (totalMatched === 8) {
          onScoreUpdate(Math.max(120, 1000 - nextMoves * 25));
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c))
          );
          setSelected([]);
          setLocked(false);
        }, 620);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[360px] items-center justify-between text-xs">
        <span className="font-bold text-teal-300">🃏 Đã ghép: {matchedPairs}/8 · Lượt: {moves}</span>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Xáo bài
        </Button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((card, idx) => {
          const open = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(idx)}
              className={`flex size-[74px] flex-col items-center justify-center rounded-2xl border text-2xl font-bold transition-all ${
                card.matched
                  ? "border-emerald-400/50 bg-emerald-500/20"
                  : open
                    ? "border-teal-300 bg-teal-600/40"
                    : "border-white/15 bg-slate-800 hover:border-teal-400/60 hover:bg-slate-700"
              }`}
            >
              {open ? (
                <>
                  <span>{card.symbol}</span>
                  <span className="text-[9px] font-semibold text-teal-100">{card.label}</span>
                </>
              ) : (
                <span className="text-lg text-teal-300/70">?</span>
              )}
            </button>
          );
        })}
      </div>
      {won && (
        <div className="rounded-xl bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200">
          🎉 Tuyệt vời! Bạn ghép xong 8 cặp sau {moves} lượt!
        </div>
      )}
    </div>
  );
}

// ======================= 8. TYPING RACE (MÁY #6) =======================
const CODE_WORDS = [
  "python", "function", "return", "canvas", "import", "sprite", "vector", "matrix",
  "async", "await", "pixel", "deploy", "github", "server", "debug", "boolean",
  "string", "object", "render", "shader", "arcade", "script", "module", "export",
  "filter", "random", "screen", "button", "switch", "coding",
];

export function TypingRaceGame({ onScoreUpdate }: DeskAppProps) {
  const [word, setWord] = useState(CODE_WORDS[0]);
  const [typed, setTyped] = useState("");
  const [timeLeft, setTimeLeft] = useState(45);
  const [running, setRunning] = useState(false);
  const [wordsDone, setWordsDone] = useState(0);
  const [combo, setCombo] = useState(0);

  const pickNextWord = (prev: string) => {
    let next = CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)];
    if (next === prev) next = CODE_WORDS[(CODE_WORDS.indexOf(prev) + 3) % CODE_WORDS.length];
    return next;
  };

  useEffect(() => {
    if (!running || timeLeft <= 0) return;
    const t = window.setInterval(() => {
      setTimeLeft((sec) => {
        if (sec <= 1) {
          setRunning(false);
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, timeLeft]);

  const reset = () => {
    setWord(CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)]);
    setTyped("");
    setTimeLeft(45);
    setRunning(false);
    setWordsDone(0);
    setCombo(0);
  };

  const handleChange = (val: string) => {
    if (timeLeft <= 0) return;
    if (!running) setRunning(true);
    const clean = val.trim().toLowerCase();
    setTyped(clean);
    if (clean === word) {
      const nextWords = wordsDone + 1;
      const nextCombo = combo + 1;
      setWordsDone(nextWords);
      setCombo(nextCombo);
      setTyped("");
      setWord(pickNextWord(word));
      playTone(580 + Math.min(300, nextCombo * 20), "triangle", 0.1, 0.08);
      onScoreUpdate(nextWords * 20);
    } else if (!word.startsWith(clean)) {
      setCombo(0);
    }
  };

  const elapsed = Math.max(1, 45 - timeLeft);
  const wpm = Math.round((wordsDone / elapsed) * 60);

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col items-center gap-4">
      <div className="grid w-full grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
          <div className="text-slate-400">Thời gian</div>
          <div className="text-lg font-black text-amber-300">{timeLeft}s</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
          <div className="text-slate-400">Từ đã gõ</div>
          <div className="text-lg font-black text-sky-300">{wordsDone}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
          <div className="text-slate-400">Tốc độ</div>
          <div className="text-lg font-black text-emerald-300">{running || timeLeft === 0 ? wpm : 0} WPM</div>
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-2 rounded-2xl border border-sky-400/30 bg-[#0C1A29] px-6 py-7">
        <div className="font-mono text-3xl font-black tracking-wider">
          {word.split("").map((ch, idx) => {
            const isOk = idx < typed.length && typed[idx] === ch;
            const isBad = idx < typed.length && typed[idx] !== ch;
            return (
              <span
                key={idx}
                className={
                  isOk
                    ? "text-emerald-400"
                    : isBad
                      ? "bg-rose-500/40 text-rose-200"
                      : "text-slate-200"
                }
              >
                {ch}
              </span>
            );
          })}
        </div>
        {combo >= 3 && (
          <span className="rounded-full bg-amber-500/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
            🔥 Combo x{combo}
          </span>
        )}
      </div>

      <input
        type="text"
        autoFocus
        disabled={timeLeft <= 0}
        value={typed}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={timeLeft > 0 ? "Gõ từ khóa ở trên để bắt đầu bấm giờ..." : "Hết giờ rồi!"}
        className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-center font-mono text-base text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
      />

      <Button size="sm" variant="ghost" onClick={reset} className="gap-1.5 text-slate-300 hover:bg-white/10">
        <RotateCcw className="size-3.5" /> Đua lại từ đầu
      </Button>
    </div>
  );
}

// ======================= 9. 2048 LOGIC (MÁY #7) =======================
const TILE_COLORS: Record<number, string> = {
  0: "bg-slate-800/70 text-transparent",
  2: "bg-[#EEE4DA] text-slate-800",
  4: "bg-[#EDE0C8] text-slate-800",
  8: "bg-[#F2B179] text-white",
  16: "bg-[#F59563] text-white",
  32: "bg-[#F67C5F] text-white",
  64: "bg-[#F65E3B] text-white",
  128: "bg-[#EDCF72] text-slate-900",
  256: "bg-[#EDCC61] text-slate-900",
  512: "bg-[#EDC850] text-slate-900",
  1024: "bg-[#EDC53F] text-slate-900",
  2048: "bg-[#EAB308] text-slate-950 ring-2 ring-amber-200",
};

function makeInitial2048(): Grid2048 {
  return spawn2048Tile(spawn2048Tile(createEmpty2048Grid()));
}

export function Game2048({ onScoreUpdate }: DeskAppProps) {
  const [grid, setGrid] = useState<Grid2048>(() => makeInitial2048());
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<"playing" | "won" | "over">("playing");

  const doSlide = useCallback(
    (dir: MoveDir) => {
      setGrid((prev) => {
        const res = slide2048Grid(prev, dir);
        if (!res.moved) return prev;
        const spawned = spawn2048Tile(res.grid);
        if (res.scoreDelta > 0) {
          setScore((sc) => {
            const next = sc + res.scoreDelta;
            onScoreUpdate(next);
            return next;
          });
        }
        if (res.won) setStatus("won");
        else if (!has2048Moves(spawned)) setStatus("over");
        return spawned;
      });
    },
    [onScoreUpdate]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        doSlide("up");
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        doSlide("down");
      } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        doSlide("left");
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        doSlide("right");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doSlide]);

  const reset = () => {
    setGrid(makeInitial2048());
    setScore(0);
    setStatus("playing");
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[300px] items-center justify-between text-xs">
        <span className="font-bold text-amber-300">🔢 Điểm: {score}</span>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Ván mới
        </Button>
      </div>
      <div className="grid grid-cols-4 gap-2 rounded-2xl border border-amber-400/30 bg-[#2A241E] p-2.5 shadow-xl">
        {grid.flat().map((val, idx) => (
          <div
            key={idx}
            className={`flex size-16 items-center justify-center rounded-xl text-xl font-black transition-all ${
              TILE_COLORS[val] ?? "bg-amber-400 text-slate-950"
            }`}
          >
            {val || ""}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <Button size="xs" variant="outline" onClick={() => doSlide("left")} className="border-white/20 bg-white/5 text-white">←</Button>
        <Button size="xs" variant="outline" onClick={() => doSlide("up")} className="border-white/20 bg-white/5 text-white">↑</Button>
        <Button size="xs" variant="outline" onClick={() => doSlide("down")} className="border-white/20 bg-white/5 text-white">↓</Button>
        <Button size="xs" variant="outline" onClick={() => doSlide("right")} className="border-white/20 bg-white/5 text-white">→</Button>
      </div>
      {status !== "playing" && (
        <div className="text-xs font-bold text-amber-300">
          {status === "won" ? "🏆 Chúc mừng bạn chạm mốc 2048!" : "Hết nước đi rồi — bấm Ván mới nhé!"}
        </div>
      )}
    </div>
  );
}

// ======================= 10. WHACK-A-BUG (MÁY #8) =======================
type MoleKind = "none" | "bug" | "gold" | "duck";

export function WhackABugGame({ onScoreUpdate }: DeskAppProps) {
  const [holes, setHoles] = useState<MoleKind[]>(() => Array(9).fill("none"));
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [running, setRunning] = useState(false);

  const start = () => {
    setScore(0);
    setTimeLeft(30);
    setRunning(true);
    setHoles(Array(9).fill("none"));
  };

  useEffect(() => {
    if (!running) return;
    const secTimer = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setRunning(false);
          setHoles(Array(9).fill("none"));
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const spawnTimer = window.setInterval(() => {
      setHoles(() => {
        const next: MoleKind[] = Array(9).fill("none");
        const count = Math.random() < 0.45 ? 2 : 1;
        for (let k = 0; k < count; k += 1) {
          const idx = Math.floor(Math.random() * 9);
          const r = Math.random();
          next[idx] = r < 0.62 ? "bug" : r < 0.82 ? "gold" : "duck";
        }
        return next;
      });
    }, 640);

    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(spawnTimer);
    };
  }, [running]);

  const whack = (idx: number) => {
    if (!running) return;
    const kind = holes[idx];
    if (kind === "none") return;
    setHoles((prev) => prev.map((v, i) => (i === idx ? "none" : v)));
    const delta = kind === "gold" ? 30 : kind === "bug" ? 10 : -10;
    playTone(delta > 0 ? 640 : 220, "square", 0.12, 0.08);
    setScore((sc) => {
      const next = Math.max(0, sc + delta);
      onScoreUpdate(next);
      return next;
    });
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[330px] items-center justify-between text-xs">
        <span className="font-bold text-rose-300">🔨 Điểm: {score}</span>
        <span className="font-bold text-amber-300">⏱ {timeLeft}s</span>
        <Button size="xs" onClick={start} className="rounded-full bg-rose-600 text-white hover:bg-rose-500">
          {running ? "Chơi lại" : "Bắt đầu 30s"}
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-3 rounded-2xl border border-rose-400/25 bg-slate-900/80 p-4">
        {holes.map((kind, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => whack(idx)}
            className={`flex size-20 items-center justify-center rounded-2xl border-2 text-3xl transition-transform active:scale-90 ${
              kind === "bug"
                ? "border-rose-400 bg-rose-500/25"
                : kind === "gold"
                  ? "border-amber-300 bg-amber-400/25"
                  : kind === "duck"
                    ? "border-sky-300 bg-sky-500/20"
                    : "border-white/10 bg-slate-950/70"
            }`}
          >
            {kind === "bug" ? "🐛" : kind === "gold" ? "🌟" : kind === "duck" ? "🦆" : "🕳️"}
          </button>
        ))}
      </div>
      <div className="text-[11px] text-slate-400">
        🐛 +10đ · 🌟 +30đ · 🦆 Tránh đập Vịt (-10đ)
      </div>
    </div>
  );
}

// ======================= 11. PIXEL ART STUDIO (MÁY #10) =======================
const PIXEL_PALETTE = [
  "#E07A5F", "#F59E0B", "#FACC15", "#22C55E",
  "#2B8A9C", "#38BDF8", "#EC4899", "#FAF7F0",
  "#94A3B8", "#334155", "#0F172A", "#D5B594",
];

function buildPixelTemplate(kind: "heart" | "robot" | "sword"): string[] {
  const grid = Array<string>(256).fill("");
  const paint = (r: number, c: number, col: string) => {
    if (r >= 0 && r < 16 && c >= 0 && c < 16) grid[r * 16 + c] = col;
  };
  if (kind === "heart") {
    const rows = [
      "....111..111....",
      "...1111111111...",
      "..111111111111..",
      "..111111111111..",
      "..111111111111..",
      "...1111111111...",
      "....11111111....",
      ".....111111.....",
      "......1111......",
      ".......11.......",
    ];
    rows.forEach((row, r) =>
      row.split("").forEach((ch, c) => {
        if (ch === "1") paint(r + 3, c, "#EC4899");
      })
    );
  } else if (kind === "robot") {
    for (let r = 4; r <= 11; r += 1) {
      for (let c = 4; c <= 11; c += 1) paint(r, c, "#38BDF8");
    }
    paint(2, 7, "#FACC15");
    paint(3, 7, "#94A3B8");
    paint(2, 8, "#FACC15");
    paint(3, 8, "#94A3B8");
    paint(6, 6, "#0F172A");
    paint(6, 9, "#0F172A");
    paint(9, 6, "#FAF7F0");
    paint(9, 7, "#FAF7F0");
    paint(9, 8, "#FAF7F0");
    paint(9, 9, "#FAF7F0");
  } else {
    for (let i = 2; i <= 11; i += 1) {
      paint(14 - i, i, "#38BDF8");
      paint(13 - i, i, "#FAF7F0");
    }
    paint(11, 3, "#F59E0B");
    paint(12, 4, "#F59E0B");
    paint(10, 2, "#F59E0B");
    paint(13, 5, "#F59E0B");
    paint(13, 2, "#D5B594");
    paint(14, 1, "#E07A5F");
  }
  return grid;
}

export function PixelArtStudio({ onScoreUpdate }: DeskAppProps) {
  const [pixels, setPixels] = useState<string[]>(() => buildPixelTemplate("robot"));
  const [color, setColor] = useState(PIXEL_PALETTE[0]);
  const [eraser, setEraser] = useState(false);
  const drawingRef = useRef(false);

  const paintCell = (idx: number) => {
    setPixels((prev) => {
      const next = [...prev];
      next[idx] = eraser ? "" : color;
      const filled = next.filter(Boolean).length;
      onScoreUpdate(filled);
      return next;
    });
  };

  const downloadPng = () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, 0, 256, 256);
    pixels.forEach((col, i) => {
      if (!col) return;
      const r = Math.floor(i / 16);
      const colIdx = i % 16;
      ctx.fillStyle = col;
      ctx.fillRect(colIdx * 16, r * 16, 16, 16);
    });
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = "codeluma-pixel-art.png";
    a.click();
  };

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:justify-center sm:gap-5">
      <div
        onMouseUp={() => {
          drawingRef.current = false;
        }}
        onMouseLeave={() => {
          drawingRef.current = false;
        }}
        className="grid grid-cols-[repeat(16,minmax(0,1fr))] overflow-hidden rounded-xl border border-white/15 bg-slate-900 select-none"
      >
        {pixels.map((col, idx) => (
          <div
            key={idx}
            onMouseDown={() => {
              drawingRef.current = true;
              paintCell(idx);
            }}
            onMouseEnter={() => {
              if (drawingRef.current) paintCell(idx);
            }}
            style={{ backgroundColor: col || (idx % 2 === Math.floor(idx / 16) % 2 ? "#1E293B" : "#172030") }}
            className="size-4.5 cursor-crosshair border-[0.5px] border-white/[0.04]"
          />
        ))}
      </div>

      <div className="flex w-48 flex-col gap-2.5 text-xs">
        <div className="grid grid-cols-4 gap-1.5">
          {PIXEL_PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => {
                setColor(hex);
                setEraser(false);
              }}
              style={{ backgroundColor: hex }}
              className={`size-8 rounded-lg border-2 ${
                !eraser && color === hex ? "scale-105 border-white" : "border-transparent"
              }`}
            />
          ))}
        </div>
        <div className="flex gap-1.5">
          <Button
            size="xs"
            variant="outline"
            onClick={() => setEraser((v) => !v)}
            className={`flex-1 gap-1 border-white/20 ${eraser ? "bg-rose-500/30 text-rose-200" : "bg-white/5 text-white"}`}
          >
            <Eraser className="size-3.5" /> Tẩy
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => setPixels(Array(256).fill(""))}
            className="border-white/20 bg-white/5 text-white"
          >
            Xóa hết
          </Button>
        </div>
        <div className="space-y-1">
          <div className="text-[10px] font-bold text-slate-400">MẪU GỢI Ý NHANH:</div>
          <div className="grid grid-cols-3 gap-1">
            <button type="button" onClick={() => setPixels(buildPixelTemplate("heart"))} className="rounded-lg bg-white/8 py-1 hover:bg-white/15">❤️ Tim</button>
            <button type="button" onClick={() => setPixels(buildPixelTemplate("robot"))} className="rounded-lg bg-white/8 py-1 hover:bg-white/15">🤖 Bot</button>
            <button type="button" onClick={() => setPixels(buildPixelTemplate("sword"))} className="rounded-lg bg-white/8 py-1 hover:bg-white/15">⚔️ Kiếm</button>
          </div>
        </div>
        <Button size="xs" onClick={downloadPng} className="gap-1.5 rounded-xl bg-teal-600 text-white hover:bg-teal-500">
          <Download className="size-3.5" /> Tải ảnh PNG
        </Button>
      </div>
    </div>
  );
}

// ======================= 12. PIANO SYNTH 8-BIT (MÁY #11) =======================
const PIANO_KEYS = [
  { note: "C4", key: "A", freq: 261.63, black: false },
  { note: "C#4", key: "W", freq: 277.18, black: true },
  { note: "D4", key: "S", freq: 293.66, black: false },
  { note: "D#4", key: "E", freq: 311.13, black: true },
  { note: "E4", key: "D", freq: 329.63, black: false },
  { note: "F4", key: "F", freq: 349.23, black: false },
  { note: "F#4", key: "T", freq: 369.99, black: true },
  { note: "G4", key: "G", freq: 392.0, black: false },
  { note: "G#4", key: "Y", freq: 415.3, black: true },
  { note: "A4", key: "H", freq: 440.0, black: false },
  { note: "A#4", key: "U", freq: 466.16, black: true },
  { note: "B4", key: "J", freq: 493.88, black: false },
  { note: "C5", key: "K", freq: 523.25, black: false },
];

const SONGS: { name: string; keys: string[] }[] = [
  { name: "⭐ Twinkle Star", keys: ["A", "A", "G", "G", "H", "H", "G", "F", "F", "D", "D", "S", "S", "A"] },
  { name: "🎂 Happy Birthday", keys: ["A", "A", "S", "A", "F", "D", "A", "A", "S", "A", "G", "F"] },
  { name: "🔔 Jingle Bells", keys: ["D", "D", "D", "D", "D", "D", "D", "G", "A", "S", "D"] },
  { name: "✨ CodeLuma Intro", keys: ["A", "D", "G", "K", "G", "H", "K"] },
];

export function PianoSynthApp({ onScoreUpdate }: DeskAppProps) {
  const [wave, setWave] = useState<OscillatorType>("triangle");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [songIdx, setSongIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [notesPlayed, setNotesPlayed] = useState(0);

  const song = SONGS[songIdx];
  const expectedKey = song.keys[stepIdx] ?? null;

  const hitKey = useCallback(
    (kChar: string) => {
      const def = PIANO_KEYS.find((k) => k.key === kChar);
      if (!def) return;
      playTone(def.freq, wave, 0.36, 0.16);
      setActiveKey(kChar);
      window.setTimeout(() => setActiveKey((cur) => (cur === kChar ? null : cur)), 180);
      setNotesPlayed((n) => {
        const next = n + 1;
        onScoreUpdate(next * 5);
        return next;
      });
      if (kChar === expectedKey) {
        setStepIdx((s) => (s + 1 >= song.keys.length ? 0 : s + 1));
      }
    },
    [expectedKey, onScoreUpdate, song.keys.length, wave]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ch = e.key.toUpperCase();
      if (PIANO_KEYS.some((k) => k.key === ch)) {
        e.preventDefault();
        hitKey(ch);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hitKey]);

  const whiteKeys = PIANO_KEYS.filter((k) => !k.black);
  const blackKeys = PIANO_KEYS.filter((k) => k.black);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
        {(
          [
            ["triangle", "🎹 Piano Ấm"],
            ["square", "👾 8-Bit Game"],
            ["sine", "🔔 Chuông Mềm"],
          ] as const
        ).map(([w, label]) => (
          <button
            key={w}
            type="button"
            onClick={() => setWave(w)}
            className={`rounded-full px-3 py-1 font-bold ${
              wave === w ? "bg-emerald-500 text-slate-950" : "bg-white/10 text-slate-200 hover:bg-white/20"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Chọn bài hát mẫu hướng dẫn bấm */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
        {SONGS.map((s, idx) => (
          <button
            key={s.name}
            type="button"
            onClick={() => {
              setSongIdx(idx);
              setStepIdx(0);
            }}
            className={`rounded-lg px-2.5 py-1 font-semibold ${
              songIdx === idx ? "bg-teal-600 text-white" : "bg-white/8 text-slate-300 hover:bg-white/15"
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="text-xs text-emerald-200">
        Bấm theo phím sáng: <span className="rounded bg-emerald-500/30 px-2 py-0.5 font-mono font-black">{expectedKey}</span> · Đã gõ {notesPlayed} nốt
      </div>

      {/* Bàn phím đàn */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-1.5">
          {blackKeys.map((k) => (
            <button
              key={k.note}
              type="button"
              onMouseDown={() => hitKey(k.key)}
              className={`flex h-16 w-11 flex-col items-center justify-end rounded-b-xl border pb-1.5 text-[10px] font-bold transition-transform active:scale-95 ${
                activeKey === k.key
                  ? "border-emerald-300 bg-emerald-500 text-slate-950"
                  : expectedKey === k.key
                    ? "border-amber-300 bg-slate-700 text-amber-200 ring-2 ring-amber-400"
                    : "border-slate-600 bg-slate-950 text-slate-300"
              }`}
            >
              <span>{k.key}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {whiteKeys.map((k) => (
            <button
              key={k.note}
              type="button"
              onMouseDown={() => hitKey(k.key)}
              className={`flex h-28 w-12 flex-col items-center justify-end rounded-b-xl border pb-2 text-xs font-black transition-transform active:scale-95 ${
                activeKey === k.key
                  ? "border-emerald-400 bg-emerald-300 text-slate-950"
                  : expectedKey === k.key
                    ? "border-amber-400 bg-amber-100 text-slate-950 ring-2 ring-amber-400"
                    : "border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
              }`}
            >
              <span>{k.key}</span>
              <span className="text-[9px] font-medium text-slate-500">{k.note}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ======================= 13. MAZE ROBOT (MÁY #13) =======================
export function MazeRobotGame({ onScoreUpdate }: DeskAppProps) {
  const [level, setLevel] = useState(1);
  const [maze, setMaze] = useState(() => generateSolvableMaze(13, 11, 2026));
  const [pos, setPos] = useState({ x: 1, y: 1 });
  const [collected, setCollected] = useState<string[]>([]);
  const [score, setScore] = useState(0);

  const loadLevel = useCallback((nextLvl: number, seed: number) => {
    const m = generateSolvableMaze(13, 11, seed);
    setLevel(nextLvl);
    setMaze(m);
    setPos(m.start);
    setCollected([]);
  }, []);

  const stepMove = useCallback(
    (dx: number, dy: number) => {
      setPos((cur) => {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (
          nx < 0 ||
          ny < 0 ||
          nx >= maze.cols ||
          ny >= maze.rows ||
          maze.cells[ny][nx] === 1
        ) {
          return cur;
        }
        const key = `${nx},${ny}`;
        const isStar = maze.stars.some((s) => s.x === nx && s.y === ny);
        if (isStar && !collected.includes(key)) {
          setCollected((prev) => [...prev, key]);
          playTone(720, "triangle", 0.14, 0.1);
          setScore((sc) => {
            const next = sc + 50;
            onScoreUpdate(next);
            return next;
          });
        }
        if (nx === maze.exit.x && ny === maze.exit.y) {
          playTone(880, "triangle", 0.25, 0.12);
          setScore((sc) => {
            const next = sc + 150;
            onScoreUpdate(next);
            return next;
          });
          window.setTimeout(() => loadLevel(level + 1, Date.now()), 120);
        }
        return { x: nx, y: ny };
      });
    },
    [collected, level, loadLevel, maze, onScoreUpdate]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        stepMove(0, -1);
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        stepMove(0, 1);
      } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        stepMove(-1, 0);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        stepMove(1, 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stepMove]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[360px] items-center justify-between text-xs">
        <span className="font-bold text-teal-300">🧭 Màn {level} · ⭐ {collected.length}/{maze.stars.length} · Điểm: {score}</span>
        <Button size="xs" variant="ghost" onClick={() => loadLevel(level, Date.now())} className="gap-1 text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Đổi mê cung
        </Button>
      </div>
      <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-0.5 rounded-2xl border border-teal-400/35 bg-slate-950 p-2 shadow-xl">
        {maze.cells.flatMap((row, y) =>
          row.map((cell, x) => {
            const isPlayer = pos.x === x && pos.y === y;
            const isExit = maze.exit.x === x && maze.exit.y === y;
            const isStar =
              maze.stars.some((s) => s.x === x && s.y === y) &&
              !collected.includes(`${x},${y}`);
            return (
              <div
                key={`${x}-${y}`}
                className={`flex size-6 items-center justify-center rounded-xs text-sm ${
                  cell === 1
                    ? "bg-teal-800/90"
                    : isExit
                      ? "bg-emerald-500/30"
                      : "bg-slate-900"
                }`}
              >
                {isPlayer ? "🤖" : isExit ? "🏁" : isStar ? "⭐" : ""}
              </div>
            );
          })
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <Button size="xs" variant="outline" onClick={() => stepMove(-1, 0)} className="border-white/20 bg-white/5 text-white">←</Button>
        <Button size="xs" variant="outline" onClick={() => stepMove(0, -1)} className="border-white/20 bg-white/5 text-white">↑</Button>
        <Button size="xs" variant="outline" onClick={() => stepMove(0, 1)} className="border-white/20 bg-white/5 text-white">↓</Button>
        <Button size="xs" variant="outline" onClick={() => stepMove(1, 0)} className="border-white/20 bg-white/5 text-white">→</Button>
      </div>
    </div>
  );
}

// ======================= 14. CARO 5x5 AI (MÁY #14) =======================
export function CaroAiGame({ onScoreUpdate }: DeskAppProps) {
  const [board, setBoard] = useState<CaroCell[]>(() => Array(25).fill(""));
  const [wins, setWins] = useState(0);
  const [botWins, setBotWins] = useState(0);

  const result = findCaroWinner(board, 5, 4);
  const isDraw = !result && board.every((c) => c !== "");

  const reset = () => setBoard(Array(25).fill(""));

  const playCell = (idx: number) => {
    if (board[idx] !== "" || result || isDraw) return;
    const afterPlayer = [...board];
    afterPlayer[idx] = "X";
    const pWin = findCaroWinner(afterPlayer, 5, 4);
    if (pWin) {
      setBoard(afterPlayer);
      playTone(760, "triangle", 0.25, 0.12);
      setWins((w) => {
        const next = w + 1;
        onScoreUpdate(next * 100);
        return next;
      });
      return;
    }
    const aiIdx = findCaroAiMove(afterPlayer, 5, 4);
    if (aiIdx >= 0) {
      afterPlayer[aiIdx] = "O";
      if (findCaroWinner(afterPlayer, 5, 4)?.winner === "O") {
        setBotWins((b) => b + 1);
      }
    }
    setBoard(afterPlayer);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[310px] items-center justify-between text-xs">
        <span className="font-bold text-orange-300">❌ Bạn: {wins}</span>
        <span className="font-bold text-sky-300">⭕ Bot AI: {botWins}</span>
        <Button size="xs" variant="ghost" onClick={reset} className="gap-1 text-slate-200 hover:bg-white/10">
          <RotateCcw className="size-3.5" /> Ván mới
        </Button>
      </div>
      <div className="grid grid-cols-5 gap-1.5 rounded-2xl border border-white/15 bg-slate-900 p-2.5">
        {board.map((cell, idx) => {
          const inWin = result?.line.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => playCell(idx)}
              className={`flex size-13 items-center justify-center rounded-xl border text-2xl font-black transition-colors ${
                inWin
                  ? "border-amber-300 bg-amber-400/30"
                  : "border-white/10 bg-slate-800 hover:bg-slate-700"
              } ${cell === "X" ? "text-orange-400" : "text-sky-400"}`}
            >
              {cell}
            </button>
          );
        })}
      </div>
      <div className="text-xs font-bold text-slate-200">
        {result
          ? result.winner === "X"
            ? "🏆 Xuất sắc! Bạn đã thắng Bot AI!"
            : "🤖 Bot AI thắng ván này — phục thù ngay!"
          : isDraw
            ? "🤝 Hòa nhau kịch tính!"
            : "Xếp đủ 4 quân X liên tiếp (ngang/dọc/chéo) để thắng!"}
      </div>
    </div>
  );
}

// ======================= 15. SIMON SAYS (MÁY #15) =======================
const SIMON_PADS = [
  { id: 0, label: "Xanh Lá", bg: "bg-emerald-600", glow: "bg-emerald-300 scale-105 ring-4 ring-emerald-200", freq: 330 },
  { id: 1, label: "San Hô", bg: "bg-[#E07A5F]", glow: "bg-orange-300 scale-105 ring-4 ring-orange-200", freq: 440 },
  { id: 2, label: "Xanh Biển", bg: "bg-sky-600", glow: "bg-sky-300 scale-105 ring-4 ring-sky-200", freq: 554 },
  { id: 3, label: "Vàng Mật", bg: "bg-amber-500", glow: "bg-amber-200 scale-105 ring-4 ring-amber-100", freq: 659 },
];

export function SimonSaysGame({ onScoreUpdate }: DeskAppProps) {
  const [sequence, setSequence] = useState<number[]>([]);
  const [userIdx, setUserIdx] = useState(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [phase, setPhase] = useState<"idle" | "showing" | "input" | "fail">("idle");
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playSequence = (seq: number[]) => {
    clearTimers();
    setPhase("showing");
    setUserIdx(0);
    seq.forEach((padId, i) => {
      const t1 = window.setTimeout(() => {
        setLitPad(padId);
        playTone(SIMON_PADS[padId].freq, "sine", 0.28, 0.14);
      }, 400 + i * 560);
      const t2 = window.setTimeout(() => setLitPad(null), 400 + i * 560 + 340);
      timersRef.current.push(t1, t2);
    });
    const tDone = window.setTimeout(() => setPhase("input"), 400 + seq.length * 560);
    timersRef.current.push(tDone);
  };

  const start = () => {
    const first = [Math.floor(Math.random() * 4)];
    setSequence(first);
    playSequence(first);
  };

  const pressPad = (padId: number) => {
    if (phase !== "input") return;
    playTone(SIMON_PADS[padId].freq, "sine", 0.22, 0.14);
    setLitPad(padId);
    window.setTimeout(() => setLitPad(null), 180);

    if (sequence[userIdx] !== padId) {
      playTone(170, "sawtooth", 0.3, 0.1);
      setPhase("fail");
      return;
    }
    const nextIdx = userIdx + 1;
    if (nextIdx >= sequence.length) {
      onScoreUpdate(sequence.length * 25);
      const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
      setSequence(nextSeq);
      const t = window.setTimeout(() => playSequence(nextSeq), 550);
      timersRef.current.push(t);
    } else {
      setUserIdx(nextIdx);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[300px] items-center justify-between text-xs">
        <span className="font-bold text-amber-300">
          🌈 Vòng: {sequence.length} · Điểm: {Math.max(0, (sequence.length - (phase === "fail" ? 1 : 0)) * 25)}
        </span>
        <Button size="xs" onClick={start} className="rounded-full bg-teal-600 text-white hover:bg-teal-500">
          {phase === "idle" ? "Bắt đầu" : "Chơi lại"}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {SIMON_PADS.map((pad) => (
          <button
            key={pad.id}
            type="button"
            disabled={phase !== "input"}
            onClick={() => pressPad(pad.id)}
            className={`flex size-28 items-center justify-center rounded-3xl font-bold text-white shadow-lg transition-all ${
              litPad === pad.id ? pad.glow : `${pad.bg} opacity-85 hover:opacity-100`
            }`}
          >
            {pad.label}
          </button>
        ))}
      </div>
      <div className="text-xs font-semibold text-slate-200">
        {phase === "idle" && "Bấm Bắt đầu rồi xem các ô màu phát sáng!"}
        {phase === "showing" && "👀 Hãy quan sát kỹ thứ tự màu sáng lên..."}
        {phase === "input" && `🎯 Đến lượt bạn! (${userIdx}/${sequence.length})`}
        {phase === "fail" && "😅 Sai mất 1 nốt rồi — bấm Chơi lại phá kỷ lục nhé!"}
      </div>
    </div>
  );
}
