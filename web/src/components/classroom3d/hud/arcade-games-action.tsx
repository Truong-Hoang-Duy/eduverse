"use client";

import { Flame, RotateCcw, Sparkles, Trophy, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  GACHA_PLUSHIES,
  RHYTHM_TRACKS,
  judgeRhythmHit,
  rollGachaPrize,
  type GachaPlushie,
  type RhythmJudgement,
} from "@/lib/classroom3d/arcade-machines";

export interface ArcadeGameProps {
  onScoreUpdate: (score: number) => void;
}

// WebAudio helper cho hiệu ứng âm thanh Arcade sống động (0 file MP3 ngoài)
let arcadeAudioCtx: AudioContext | null = null;
export function playArcadeTone(
  freq: number,
  type: OscillatorType = "triangle",
  durationSec: number = 0.16,
  volume: number = 0.11
) {
  if (typeof window === "undefined") return;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return;
  if (!arcadeAudioCtx) arcadeAudioCtx = new Ctx();
  if (arcadeAudioCtx.state === "suspended") {
    void arcadeAudioCtx.resume();
  }
  const now = arcadeAudioCtx.currentTime;
  const osc = arcadeAudioCtx.createOscillator();
  const gain = arcadeAudioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
  osc.connect(gain);
  gain.connect(arcadeAudioCtx.destination);
  osc.start(now);
  osc.stop(now + durationSec);
}

// ======================= 1. ĐUA XE TURBO OUTRUN (MÁY #1) =======================
interface TrafficEntity {
  lane: number;
  y: number;
  kind: "car" | "nitro" | "coin";
  color: string;
  speed: number;
}

export function TurboRacerGame({ onScoreUpdate }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(140);
  const [status, setStatus] = useState<"playing" | "crashed">("playing");

  const laneRef = useRef(1);
  const playerXRef = useRef(135);
  const nitroRef = useRef(false);
  const nitroFuelRef = useRef(100);
  const entitiesRef = useRef<TrafficEntity[]>([]);
  const roadOffsetRef = useRef(0);
  const scoreRef = useRef(0);
  const statusRef = useRef<"playing" | "crashed">("playing");

  const W = 380;
  const H = 360;
  const ROAD_LEFT = 50;
  const ROAD_W = 280;
  const LANE_W = ROAD_W / 4;
  const laneCenter = useCallback(
    (l: number) => ROAD_LEFT + l * LANE_W + LANE_W / 2,
    [LANE_W]
  );

  const reset = useCallback(() => {
    laneRef.current = 1;
    playerXRef.current = laneCenter(1);
    nitroRef.current = false;
    nitroFuelRef.current = 100;
    entitiesRef.current = [];
    scoreRef.current = 0;
    statusRef.current = "playing";
    setScore(0);
    setSpeedKmh(140);
    setStatus("playing");
  }, [laneCenter]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        laneRef.current = Math.max(0, laneRef.current - 1);
        playArcadeTone(340, "sine", 0.06, 0.06);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        laneRef.current = Math.min(3, laneRef.current + 1);
        playArcadeTone(390, "sine", 0.06, 0.06);
      } else if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        if (statusRef.current === "crashed") {
          reset();
        } else {
          nitroRef.current = true;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        nitroRef.current = false;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [reset]);

  useEffect(() => {
    let raf = 0;
    let spawnTick = 0;
    let hudTick = 0;
    const carColors = ["#38BDF8", "#F59E0B", "#10B981", "#FB7185", "#E2E8F0"];

    const loop = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      if (statusRef.current === "playing") {
        const usingNitro = nitroRef.current && nitroFuelRef.current > 2;
        if (usingNitro) {
          nitroFuelRef.current = Math.max(0, nitroFuelRef.current - 0.55);
        } else {
          nitroFuelRef.current = Math.min(100, nitroFuelRef.current + 0.18);
        }

        const baseSpeed = 4.6 + Math.min(4.2, scoreRef.current / 550);
        const worldSpeed = usingNitro ? baseSpeed * 1.55 : baseSpeed;
        roadOffsetRef.current = (roadOffsetRef.current + worldSpeed * 2.2) % 44;

        // Lerp xe mượt sang làn đích
        const targetX = laneCenter(laneRef.current);
        playerXRef.current += (targetX - playerXRef.current) * 0.24;

        spawnTick += worldSpeed;
        if (spawnTick >= 68) {
          spawnTick = 0;
          const lane = Math.floor(Math.random() * 4);
          const roll = Math.random();
          const kind: TrafficEntity["kind"] =
            roll > 0.86 ? "nitro" : roll > 0.68 ? "coin" : "car";
          entitiesRef.current.push({
            lane,
            y: -48,
            kind,
            color: carColors[Math.floor(Math.random() * carColors.length)],
            speed: kind === "car" ? 1.5 + Math.random() * 1.4 : 0,
          });
        }

        const py = H - 64;
        const nextEntities: TrafficEntity[] = [];
        for (const ent of entitiesRef.current) {
          ent.y += worldSpeed - ent.speed * 0.45;
          const ex = laneCenter(ent.lane);
          const hit =
            Math.abs(ex - playerXRef.current) < 26 && Math.abs(ent.y - py) < 42;

          if (hit) {
            if (ent.kind === "coin") {
              scoreRef.current += 45;
              playArcadeTone(780, "triangle", 0.12, 0.1);
              continue;
            }
            if (ent.kind === "nitro") {
              nitroFuelRef.current = Math.min(100, nitroFuelRef.current + 45);
              scoreRef.current += 60;
              playArcadeTone(920, "sawtooth", 0.15, 0.1);
              continue;
            }
            statusRef.current = "crashed";
            setStatus("crashed");
            playArcadeTone(130, "sawtooth", 0.35, 0.16);
            onScoreUpdate(Math.floor(scoreRef.current));
          }

          if (ent.y < H + 60) {
            nextEntities.push(ent);
          } else if (ent.kind === "car") {
            scoreRef.current += usingNitro ? 22 : 12;
          }
        }
        entitiesRef.current = nextEntities;
        scoreRef.current += usingNitro ? 0.65 : 0.32;

        hudTick += 1;
        if (hudTick % 6 === 0) {
          const rounded = Math.floor(scoreRef.current);
          setScore(rounded);
          setSpeedKmh(Math.round(worldSpeed * 32));
          onScoreUpdate(rounded);
        }
      }

      // Vẽ cảnh đường đua Neon Outrun
      ctx.fillStyle = "#0B1926";
      ctx.fillRect(0, 0, W, H);

      // Cỏ & dải phân cách đỏ-trắng hai bên đường
      ctx.fillStyle = "#13333E";
      ctx.fillRect(0, 0, ROAD_LEFT, H);
      ctx.fillRect(ROAD_LEFT + ROAD_W, 0, W - (ROAD_LEFT + ROAD_W), H);

      for (let y = -44; y < H + 44; y += 44) {
        const ry = y + roadOffsetRef.current;
        ctx.fillStyle = Math.floor((y + 44) / 44) % 2 === 0 ? "#EF4444" : "#F8FAFC";
        ctx.fillRect(ROAD_LEFT - 8, ry, 8, 22);
        ctx.fillRect(ROAD_LEFT + ROAD_W, ry, 8, 22);
      }

      // Mặt đường nhựa
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(ROAD_LEFT, 0, ROAD_W, H);

      // Vạch kẻ 4 làn
      ctx.fillStyle = "rgba(248,250,252,0.55)";
      for (let l = 1; l < 4; l += 1) {
        const lx = ROAD_LEFT + l * LANE_W;
        for (let y = -44; y < H + 44; y += 44) {
          ctx.fillRect(lx - 2, y + roadOffsetRef.current, 4, 22);
        }
      }

      // Vật thể trên đường
      for (const ent of entitiesRef.current) {
        const ex = laneCenter(ent.lane);
        if (ent.kind === "coin") {
          ctx.fillStyle = "#FACC15";
          ctx.beginPath();
          ctx.arc(ex, ent.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#78350F";
          ctx.font = "bold 12px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("★", ex, ent.y + 4);
        } else if (ent.kind === "nitro") {
          ctx.fillStyle = "#38BDF8";
          ctx.fillRect(ex - 11, ent.y - 14, 22, 28);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 13px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("⚡", ex, ent.y + 5);
        } else {
          ctx.fillStyle = ent.color;
          ctx.fillRect(ex - 16, ent.y - 24, 32, 48);
          ctx.fillStyle = "#0F172A";
          ctx.fillRect(ex - 12, ent.y - 12, 24, 14);
          ctx.fillStyle = "#FDE047";
          ctx.fillRect(ex - 13, ent.y + 19, 7, 4);
          ctx.fillRect(ex + 6, ent.y + 19, 7, 4);
        }
      }

      // Siêu xe của người chơi
      const px = playerXRef.current;
      const py = H - 64;
      if (nitroRef.current && nitroFuelRef.current > 2 && statusRef.current === "playing") {
        ctx.fillStyle = "#38BDF8";
        ctx.beginPath();
        ctx.moveTo(px - 9, py + 26);
        ctx.lineTo(px + 9, py + 26);
        ctx.lineTo(px, py + 48 + Math.random() * 10);
        ctx.fill();
      }
      ctx.fillStyle = "#EF4444";
      ctx.fillRect(px - 17, py - 26, 34, 52);
      ctx.fillStyle = "#FCA5A5";
      ctx.fillRect(px - 12, py - 22, 24, 8);
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(px - 13, py - 10, 26, 16);
      // Thanh Nitro trên góc
      ctx.fillStyle = "rgba(15,23,42,0.85)";
      ctx.fillRect(12, 12, 114, 14);
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(14, 14, Math.round(nitroFuelRef.current * 1.1), 10);

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [LANE_W, laneCenter, onScoreUpdate]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[380px] items-center justify-between text-xs">
        <span className="font-bold text-rose-300">
          🏎️ Điểm: {score} · {speedKmh} km/h
        </span>
        <Button
          size="xs"
          variant="ghost"
          onClick={reset}
          className="gap-1 text-slate-200 hover:bg-white/10"
        >
          <RotateCcw className="size-3.5" /> Đua lại
        </Button>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-rose-400/30 shadow-xl">
        <canvas ref={canvasRef} width={W} height={H} className="block max-w-full" />
        {status === "crashed" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/82 p-4 text-center">
            <div className="text-lg font-black text-rose-300">💥 VA CHẠM CAO TỐC!</div>
            <div className="text-xs text-slate-300">Quãng đường kỷ lục: {score} điểm</div>
            <Button
              size="sm"
              onClick={reset}
              className="mt-1 bg-rose-500 font-bold text-white hover:bg-rose-400"
            >
              Nhấn Space hoặc Bấm Đua tiếp
            </Button>
          </div>
        )}
      </div>

      {/* Nút cảm ứng cho laptop/tablet */}
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            laneRef.current = Math.max(0, laneRef.current - 1);
          }}
          className="border-white/15 bg-white/5 text-white hover:bg-white/15"
        >
          ⬅️ Làn trái
        </Button>
        <Button
          size="sm"
          onMouseDown={() => {
            nitroRef.current = true;
          }}
          onMouseUp={() => {
            nitroRef.current = false;
          }}
          onMouseLeave={() => {
            nitroRef.current = false;
          }}
          className="gap-1 bg-sky-500 font-bold text-slate-950 hover:bg-sky-400"
        >
          <Zap className="size-3.5" /> Giữ NITRO
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            laneRef.current = Math.min(3, laneRef.current + 1);
          }}
          className="border-white/15 bg-white/5 text-white hover:bg-white/15"
        >
          Làn phải ➡️
        </Button>
      </div>
    </div>
  );
}

// ======================= 2. MÁY GẮP THÚ GACHA 3D (MÁY #2) =======================
const GACHA_STORAGE_KEY = "codeluma_arcade_gacha_collection";

interface CapsuleItem {
  id: number;
  x: number;
  y: number;
  plushie: GachaPlushie;
}

export function ClawGachaGame({ onScoreUpdate }: ArcadeGameProps) {
  const [clawX, setClawX] = useState(50); // 10..90 %
  const [phase, setPhase] = useState<"aim" | "dropping" | "lifting">("aim");
  const [clawDepth, setClawDepth] = useState(0); // 0..100 %
  const [caughtPrize, setCaughtPrize] = useState<GachaPlushie | null>(null);
  const [lastBanner, setLastBanner] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [collection, setCollection] = useState<Record<string, number>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(GACHA_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const makeCapsules = useCallback(
    (): CapsuleItem[] =>
      Array.from({ length: 7 }, (_, i) => ({
        id: Date.now() + i,
        x: 14 + i * 12,
        y: 74 + (i % 2) * 7,
        plushie: rollGachaPrize(Math.random(), Math.random()),
      })),
    []
  );

  const [capsules, setCapsules] = useState<CapsuleItem[]>(makeCapsules);

  const dropClaw = useCallback(() => {
    if (phase !== "aim") return;
    setPhase("dropping");
    setLastBanner(null);
    playArcadeTone(440, "sine", 0.14, 0.08);
  }, [phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "aim") return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        setClawX((x) => Math.max(12, x - 6));
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        setClawX((x) => Math.min(88, x + 6));
      } else if (e.code === "Space") {
        e.preventDefault();
        dropClaw();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dropClaw, phase]);

  useEffect(() => {
    if (phase === "aim") return undefined;
    const t = window.setInterval(() => {
      if (phase === "dropping") {
        setClawDepth((d) => {
          if (d >= 72) {
            // Kiểm tra viên thú bông gần nhất dưới càng gắp!
            let nearest: CapsuleItem | null = null;
            let bestDist = 999;
            for (const c of capsules) {
              const dist = Math.abs(c.x - clawX);
              if (dist < bestDist) {
                bestDist = dist;
                nearest = c;
              }
            }
            if (nearest && bestDist <= 8.5) {
              setCaughtPrize(nearest.plushie);
              setCapsules((prev) =>
                prev.length <= 2
                  ? makeCapsules()
                  : prev.filter((item) => item.id !== nearest.id)
              );
              playArcadeTone(660, "triangle", 0.18, 0.12);
            } else {
              setCaughtPrize(null);
              playArcadeTone(200, "sawtooth", 0.14, 0.09);
            }
            setPhase("lifting");
            return 72;
          }
          return d + 6;
        });
      } else if (phase === "lifting") {
        setClawDepth((d) => {
          if (d <= 0) {
            if (caughtPrize) {
              const nextScore = score + caughtPrize.points;
              setScore(nextScore);
              onScoreUpdate(nextScore);
              setLastBanner(
                `🎉 Gắp trúng [${caughtPrize.rarity}] ${caughtPrize.emoji} ${caughtPrize.name} (+${caughtPrize.points}đ)!`
              );
              playArcadeTone(880, "triangle", 0.25, 0.14);
              setCollection((prev) => {
                const updated = {
                  ...prev,
                  [caughtPrize.id]: (prev[caughtPrize.id] ?? 0) + 1,
                };
                try {
                  window.localStorage.setItem(
                    GACHA_STORAGE_KEY,
                    JSON.stringify(updated)
                  );
                } catch {
                  // ignore
                }
                return updated;
              });
            } else {
              setLastBanner("😅 Trượt mất rồi — căn đúng tâm quả cầu thú bông nhé!");
            }
            setCaughtPrize(null);
            setPhase("aim");
            return 0;
          }
          return d - 6;
        });
      }
    }, 36);
    return () => window.clearInterval(t);
  }, [capsules, caughtPrize, clawX, makeCapsules, onScoreUpdate, phase, score]);

  const unlockedCount = Object.keys(collection).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-pink-300">
          🧸 Điểm Gacha: {score} · Bộ sưu tập: {unlockedCount}/{GACHA_PLUSHIES.length}
        </span>
        <Button
          size="xs"
          variant="ghost"
          onClick={() => setCapsules(makeCapsules())}
          className="gap-1 text-slate-300 hover:bg-white/10"
        >
          <RotateCcw className="size-3.5" /> Đổ thêm thú mới
        </Button>
      </div>

      {/* Lồng kính Máy Gắp Thú */}
      <div className="relative h-60 w-full overflow-hidden rounded-2xl border-2 border-pink-400/40 bg-gradient-to-b from-[#1E1533] via-[#152238] to-[#1E293B]">
        {/* Thanh ray cơ khí trên nóc */}
        <div className="absolute inset-x-3 top-2 h-2 rounded-full bg-slate-700" />

        {/* Càng gắp di chuyển */}
        <div
          style={{ left: `${clawX}%` }}
          className="absolute top-2 -translate-x-1/2 transition-[left] duration-75"
        >
          <div className="mx-auto h-3 w-6 rounded-sm bg-pink-400" />
          <div
            style={{ height: `${18 + clawDepth * 1.85}px` }}
            className="mx-auto w-1 bg-slate-300"
          />
          <div className="relative mx-auto flex w-10 items-start justify-between">
            <span className="h-5 w-1.5 -rotate-12 rounded-full bg-amber-300" />
            {caughtPrize && (
              <span className="absolute top-1 left-1/2 -translate-x-1/2 text-2xl">
                {caughtPrize.emoji}
              </span>
            )}
            <span className="h-5 w-1.5 rotate-12 rounded-full bg-amber-300" />
          </div>
        </div>

        {/* Các viên thú bông trong lồng kính */}
        {capsules.map((c) => (
          <div
            key={c.id}
            style={{
              left: `${c.x}%`,
              top: `${c.y}%`,
              borderColor: c.plushie.colorHex,
            }}
            className="absolute flex size-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 bg-white/10 shadow-lg backdrop-blur-xs"
          >
            <span className="text-xl leading-none">{c.plushie.emoji}</span>
            <span className="text-[8px] font-black text-amber-200">
              {c.plushie.rarity}
            </span>
          </div>
        ))}
      </div>

      {lastBanner && (
        <div className="rounded-xl border border-pink-400/30 bg-pink-500/15 px-3 py-2 text-center text-xs font-bold text-pink-100">
          {lastBanner}
        </div>
      )}

      {/* Nút điều khiển máy gắp */}
      <div className="flex items-center justify-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={phase !== "aim"}
          onClick={() => setClawX((x) => Math.max(12, x - 7))}
          className="border-white/15 bg-white/5 text-white hover:bg-white/15"
        >
          ⬅️ Dịch trái
        </Button>
        <Button
          size="sm"
          disabled={phase !== "aim"}
          onClick={dropClaw}
          className="gap-1.5 bg-pink-500 px-5 font-black text-white hover:bg-pink-400"
        >
          <Sparkles className="size-4" /> THẢ GẮP (Space)
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={phase !== "aim"}
          onClick={() => setClawX((x) => Math.min(88, x + 7))}
          className="border-white/15 bg-white/5 text-white hover:bg-white/15"
        >
          Dịch phải ➡️
        </Button>
      </div>

      {/* Sổ sưu tập 12 Linh vật */}
      <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-2.5">
        <div className="mb-1.5 text-[11px] font-bold text-slate-300">
          📒 Tủ Sưu Tập Linh Vật CodeLuma ({unlockedCount}/12):
        </div>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {GACHA_PLUSHIES.map((p) => {
            const count = collection[p.id] ?? 0;
            return (
              <div
                key={p.id}
                title={`${p.name} (${p.rarity}) · Đã gắp: ${count}`}
                className={`flex flex-col items-center rounded-xl border p-1 text-center ${
                  count > 0
                    ? "border-pink-400/40 bg-pink-500/15"
                    : "border-white/5 bg-white/[0.02] opacity-35 grayscale"
                }`}
              >
                <span className="text-base">{p.emoji}</span>
                <span className="text-[8px] font-bold text-amber-200">
                  {count > 0 ? `×${count}` : p.rarity}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ======================= 3. SÀN NHẢY RHYTHM 4 PHÍM DDR (MÁY #3) =======================
const LANE_ARROWS = ["⬅️", "⬇️", "⬆️", "➡️"] as const;
const LANE_COLORS = ["#F43F5E", "#38BDF8", "#10B981", "#F59E0B"] as const;

export function RhythmDdrGame({ onScoreUpdate }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [trackIdx, setTrackIdx] = useState(0);
  const [status, setStatus] = useState<"ready" | "playing" | "finished">("ready");
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [judgementText, setJudgementText] = useState<string>("");

  const startTimeRef = useRef(0);
  const hitIdsRef = useRef<Set<number>>(new Set());
  const missedIdsRef = useRef<Set<number>>(new Set());
  const laneFlashRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);

  const track = RHYTHM_TRACKS[trackIdx];
  const W = 360;
  const H = 340;
  const TARGET_Y = H - 54;

  const startGame = useCallback(() => {
    hitIdsRef.current = new Set();
    missedIdsRef.current = new Set();
    scoreRef.current = 0;
    comboRef.current = 0;
    startTimeRef.current = performance.now();
    setScore(0);
    setCombo(0);
    setJudgementText("SẴN SÀNG!");
    setStatus("playing");
  }, []);

  const triggerLane = useCallback(
    (lane: 0 | 1 | 2 | 3) => {
      if (status !== "playing") return;
      const elapsed = performance.now() - startTimeRef.current;
      laneFlashRef.current[lane] = performance.now();

      let candidate = null;
      let bestDelta = 9999;
      for (const note of track.notes) {
        if (note.lane !== lane || hitIdsRef.current.has(note.id) || missedIdsRef.current.has(note.id)) {
          continue;
        }
        const delta = Math.abs(note.timeMs - elapsed);
        if (delta < bestDelta) {
          bestDelta = delta;
          candidate = note;
        }
      }

      if (!candidate || bestDelta > 210) {
        playArcadeTone(150, "sine", 0.07, 0.05);
        return;
      }

      const j: RhythmJudgement = judgeRhythmHit(bestDelta);
      if (j === "miss") {
        missedIdsRef.current.add(candidate.id);
        comboRef.current = 0;
        setCombo(0);
        setJudgementText("MISS!");
        return;
      }

      hitIdsRef.current.add(candidate.id);
      playArcadeTone(candidate.freq, "triangle", 0.18, 0.13);
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      const basePts = j === "perfect" ? 100 : j === "great" ? 65 : 35;
      const mult = Math.min(4, 1 + Math.floor(nextCombo / 8) * 0.5);
      const nextScore = Math.round(scoreRef.current + basePts * mult);
      scoreRef.current = nextScore;
      setCombo(nextCombo);
      setScore(nextScore);
      setJudgementText(
        j === "perfect"
          ? `✨ PERFECT!! x${nextCombo}`
          : j === "great"
            ? `🔥 GREAT! x${nextCombo}`
            : "👍 GOOD"
      );
      onScoreUpdate(nextScore);
    },
    [onScoreUpdate, status, track.notes]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (status !== "playing") return;
      if (e.code === "ArrowLeft" || e.code === "KeyD" || e.code === "KeyA") {
        e.preventDefault();
        triggerLane(0);
      } else if (e.code === "ArrowDown" || e.code === "KeyF" || e.code === "KeyS") {
        e.preventDefault();
        triggerLane(1);
      } else if (e.code === "ArrowUp" || e.code === "KeyJ" || e.code === "KeyW") {
        e.preventDefault();
        triggerLane(2);
      } else if (e.code === "ArrowRight" || e.code === "KeyK") {
        e.preventDefault();
        triggerLane(3);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, triggerLane]);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      const now = performance.now();
      const elapsed = status === "playing" ? now - startTimeRef.current : 0;

      ctx.fillStyle = "#0D1726";
      ctx.fillRect(0, 0, W, H);

      const laneW = W / 4;
      for (let l = 0; l < 4; l += 1) {
        const x = l * laneW;
        const flashAge = now - laneFlashRef.current[l];
        if (flashAge < 120) {
          ctx.fillStyle = `${LANE_COLORS[l]}33`;
          ctx.fillRect(x, 0, laneW, H);
        }
        ctx.strokeStyle = "rgba(255,255,255,0.07)";
        ctx.strokeRect(x, 0, laneW, H);

        // Vòng mục tiêu dưới đáy
        ctx.strokeStyle = LANE_COLORS[l];
        ctx.lineWidth = flashAge < 120 ? 4 : 2;
        ctx.beginPath();
        ctx.arc(x + laneW / 2, TARGET_Y, 22, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = "20px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(LANE_ARROWS[l], x + laneW / 2, TARGET_Y + 7);
      }

      if (status === "playing") {
        const speedPxPerMs = 0.24;
        for (const note of track.notes) {
          if (hitIdsRef.current.has(note.id)) continue;
          const dt = note.timeMs - elapsed;
          if (dt < -200 && !missedIdsRef.current.has(note.id)) {
            missedIdsRef.current.add(note.id);
            comboRef.current = 0;
            setCombo(0);
            setJudgementText("MISS");
          }
          const y = TARGET_Y - dt * speedPxPerMs;
          if (y < -30 || y > H + 30) continue;

          const cx = note.lane * laneW + laneW / 2;
          ctx.fillStyle = LANE_COLORS[note.lane];
          ctx.beginPath();
          ctx.arc(cx, y, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = "18px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(LANE_ARROWS[note.lane], cx, y + 6);
        }

        const lastNote = track.notes[track.notes.length - 1];
        if (lastNote && elapsed > lastNote.timeMs + 900) {
          setStatus("finished");
          onScoreUpdate(scoreRef.current);
        }
      }

      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [TARGET_Y, onScoreUpdate, status, track.notes]);

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Chọn bản nhạc */}
      <div className="flex w-full max-w-[380px] flex-wrap gap-1.5">
        {RHYTHM_TRACKS.map((t, idx) => (
          <button
            key={t.id}
            type="button"
            disabled={status === "playing"}
            onClick={() => {
              setTrackIdx(idx);
              setStatus("ready");
            }}
            className={`flex-1 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-bold transition-colors ${
              idx === trackIdx
                ? "border-cyan-400 bg-cyan-500/25 text-white"
                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <div className="truncate">{t.name}</div>
            <div className="text-[10px] font-normal text-slate-400">{t.difficulty}</div>
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-[360px] items-center justify-between text-xs">
        <span className="font-bold text-cyan-300">
          💃 Điểm: {score} · Combo: x{combo}
        </span>
        <span className="font-black text-amber-300">{judgementText}</span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-cyan-400/35 shadow-xl">
        <canvas ref={canvasRef} width={W} height={H} className="block max-w-full" />
        {status !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-950/82 p-4 text-center">
            {status === "finished" ? (
              <>
                <Trophy className="size-8 text-amber-300" />
                <div className="text-base font-black text-white">
                  HOÀN THÀNH BÀI NHẢY: {score} ĐIỂM!
                </div>
              </>
            ) : (
              <div className="text-sm font-bold text-cyan-200">
                Bấm phím ← ↓ ↑ → (hoặc D F J K) đúng nhịp mũi tên chạm vòng tròn!
              </div>
            )}
            <Button
              size="sm"
              onClick={startGame}
              className="bg-cyan-500 font-black text-slate-950 hover:bg-cyan-400"
            >
              {status === "finished" ? "Nhảy lại bài này" : "🎵 Bắt đầu Nhảy!"}
            </Button>
          </div>
        )}
      </div>

      {/* 4 Bàn đạp cảm ứng */}
      <div className="grid w-full max-w-[360px] grid-cols-4 gap-2">
        {LANE_ARROWS.map((arr, idx) => (
          <button
            key={arr}
            type="button"
            onMouseDown={() => triggerLane(idx as 0 | 1 | 2 | 3)}
            className="rounded-xl border border-white/15 bg-white/10 py-2.5 text-lg shadow-sm active:scale-95"
          >
            {arr}
          </button>
        ))}
      </div>
    </div>
  );
}

// ======================= 4. BÓNG RỔ SIÊU XẠ THỦ ARCADE (MÁY #4) =======================
interface FlyingBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scored: boolean;
  rimTouched: boolean;
}

export function HoopShotGame({ onScoreUpdate }: ArcadeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [status, setStatus] = useState<"playing" | "finished">("playing");

  const aimRef = useRef<{ x: number; y: number }>({ x: 270, y: 110 });
  const ballsRef = useRef<FlyingBall[]>([]);
  const hoopXRef = useRef(295);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const bannerRef = useRef<string>("");

  const W = 400;
  const H = 320;
  const LAUNCH_X = 72;
  const LAUNCH_Y = 248;
  const HOOP_Y = 118;

  const restart = () => {
    ballsRef.current = [];
    scoreRef.current = 0;
    streakRef.current = 0;
    bannerRef.current = "";
    setScore(0);
    setStreak(0);
    setTimeLeft(45);
    setStatus("playing");
  };

  useEffect(() => {
    if (status !== "playing") return undefined;
    const t = window.setInterval(() => {
      setTimeLeft((sec) => {
        if (sec <= 1) {
          setStatus("finished");
          onScoreUpdate(scoreRef.current);
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [onScoreUpdate, status]);

  const shootBall = () => {
    if (status !== "playing" || ballsRef.current.length >= 3) return;
    const dx = aimRef.current.x - LAUNCH_X;
    const dy = aimRef.current.y - LAUNCH_Y;
    const power = Math.min(16.5, Math.max(8.5, Math.hypot(dx, dy) * 0.058));
    const angle = Math.atan2(dy, dx);
    ballsRef.current.push({
      x: LAUNCH_X,
      y: LAUNCH_Y,
      vx: Math.cos(angle) * power,
      vy: Math.sin(angle) * power,
      scored: false,
      rimTouched: false,
    });
    playArcadeTone(320, "sine", 0.08, 0.08);
  };

  useEffect(() => {
    let raf = 0;
    let tick = 0;
    const loop = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      tick += 0.035;

      // Rổ di chuyển nhẹ khi điểm >= 80!
      if (scoreRef.current >= 80 && status === "playing") {
        hoopXRef.current = 285 + Math.sin(tick * 1.4) * 38;
      } else {
        hoopXRef.current = 295;
      }
      const hx = hoopXRef.current;

      // Vật lý bóng bay
      const nextBalls: FlyingBall[] = [];
      for (const b of ballsRef.current) {
        const prevY = b.y;
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.36; // trọng lực

        // Va chạm bảng rổ phía sau
        if (b.x > hx + 24 && b.x < hx + 36 && b.y > HOOP_Y - 48 && b.y < HOOP_Y + 12) {
          b.x = hx + 24;
          b.vx = -Math.abs(b.vx) * 0.55;
          b.rimTouched = true;
        }
        // Va chạm vành rổ trái/phải
        for (const rimX of [hx - 22, hx + 22]) {
          const dist = Math.hypot(b.x - rimX, b.y - HOOP_Y);
          if (dist < 14) {
            b.vx = (b.x - rimX) * 0.35;
            b.vy = -Math.abs(b.vy) * 0.48;
            b.rimTouched = true;
            playArcadeTone(220, "triangle", 0.06, 0.06);
          }
        }

        // Kiểm tra bóng lọt qua lưới từ trên xuống!
        if (!b.scored && prevY <= HOOP_Y && b.y > HOOP_Y && Math.abs(b.x - hx) < 19) {
          b.scored = true;
          const nextStreak = streakRef.current + 1;
          streakRef.current = nextStreak;
          const onFire = nextStreak >= 3;
          const swishBonus = !b.rimTouched ? 15 : 0;
          const pts = (onFire ? 35 : 20) + swishBonus;
          scoreRef.current += pts;
          bannerRef.current = !b.rimTouched
            ? `🔥 SWISH KHÔNG CHẠM VÀNH! +${pts}đ`
            : onFire
              ? `☄️ BÓNG LỬA ON-FIRE x${nextStreak}! +${pts}đ`
              : `🏀 VÀO RỔ! +${pts}đ`;
          setStreak(nextStreak);
          setScore(scoreRef.current);
          onScoreUpdate(scoreRef.current);
          playArcadeTone(740, "triangle", 0.2, 0.13);
        }

        if (b.y < H + 30 && b.x < W + 40) {
          nextBalls.push(b);
        } else if (!b.scored) {
          streakRef.current = 0;
          setStreak(0);
        }
      }
      ballsRef.current = nextBalls;

      // Vẽ sân bóng rổ Arcade
      ctx.fillStyle = "#121E2C";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#854D0E";
      ctx.fillRect(0, H - 32, W, 32);

      // Đường chấm ngắm bắn parabol
      if (status === "playing") {
        const dx = aimRef.current.x - LAUNCH_X;
        const dy = aimRef.current.y - LAUNCH_Y;
        const power = Math.min(16.5, Math.max(8.5, Math.hypot(dx, dy) * 0.058));
        const angle = Math.atan2(dy, dx);
        let sx = LAUNCH_X;
        let sy = LAUNCH_Y;
        const svx = Math.cos(angle) * power;
        let svy = Math.sin(angle) * power;
        ctx.fillStyle = "rgba(251,191,36,0.55)";
        for (let i = 0; i < 16; i += 1) {
          sx += svx;
          sy += svy;
          svy += 0.36;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cột, bảng rổ & vành rổ
      ctx.fillStyle = "#475569";
      ctx.fillRect(hx + 28, HOOP_Y - 30, 8, H - HOOP_Y);
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(hx + 24, HOOP_Y - 52, 6, 62);
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx - 20, HOOP_Y);
      ctx.lineTo(hx - 13, HOOP_Y + 28);
      ctx.lineTo(hx + 13, HOOP_Y + 28);
      ctx.lineTo(hx + 20, HOOP_Y);
      ctx.stroke();
      ctx.strokeStyle = "#F97316";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(hx - 22, HOOP_Y);
      ctx.lineTo(hx + 22, HOOP_Y);
      ctx.stroke();

      // Quả bóng chờ ở điểm ném
      ctx.fillStyle = streakRef.current >= 3 ? "#EF4444" : "#F97316";
      ctx.beginPath();
      ctx.arc(LAUNCH_X, LAUNCH_Y, 13, 0, Math.PI * 2);
      ctx.fill();

      // Các quả bóng đang bay
      for (const b of ballsRef.current) {
        if (streakRef.current >= 3) {
          ctx.fillStyle = "rgba(251,146,60,0.4)";
          ctx.beginPath();
          ctx.arc(b.x - b.vx, b.y - b.vy, 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#F97316";
        ctx.beginPath();
        ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      if (bannerRef.current) {
        ctx.font = "bold 14px system-ui, sans-serif";
        ctx.fillStyle = "#FDE047";
        ctx.textAlign = "center";
        ctx.fillText(bannerRef.current, W / 2, 28);
      }

      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [onScoreUpdate, status]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full max-w-[400px] items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-bold text-orange-300">
          🏀 Điểm: {score}
          {streak >= 3 && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/25 px-2 py-0.5 text-[10px] text-rose-200">
              <Flame className="size-3" /> ON-FIRE x{streak}
            </span>
          )}
        </span>
        <span className="font-mono font-bold text-amber-200">⏱ {timeLeft}s</span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-orange-400/35 shadow-xl">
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
          onClick={shootBall}
          className="block max-w-full cursor-crosshair"
        />
        {status === "finished" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/82 p-4 text-center">
            <div className="text-lg font-black text-amber-300">
              🏀 HẾT GIỜ! TỔNG ĐIỂM: {score}
            </div>
            <Button
              size="sm"
              onClick={restart}
              className="bg-orange-500 font-bold text-slate-950 hover:bg-orange-400"
            >
              Chơi hiệp mới (45s)
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
