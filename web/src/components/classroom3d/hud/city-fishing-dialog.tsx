"use client";

import { Anchor, BookOpen, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { classroomAudio } from "@/lib/classroom3d/audio";
import {
  CODING_SEA_CREATURES,
  type CodingSeaCreature,
  rollFishingCatch,
} from "@/lib/classroom3d/world-life-upgrades";

const RARITY_STYLE: Record<
  CodingSeaCreature["rarity"],
  { badge: string; border: string }
> = {
  R: {
    badge: "bg-sky-500/25 text-sky-200 border-sky-400/40",
    border: "border-sky-400/35",
  },
  SR: {
    badge: "bg-emerald-500/25 text-emerald-200 border-emerald-400/40",
    border: "border-emerald-400/40",
  },
  SSR: {
    badge: "bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/50",
    border: "border-fuchsia-400/50",
  },
  UR: {
    badge: "bg-amber-500/30 text-amber-200 border-amber-300",
    border: "border-amber-300/70",
  },
};

export function CityFishingDialog({
  open,
  spotLabel,
  caughtIds,
  onClose,
  onCaughtCreature,
}: {
  open: boolean;
  spotLabel: string;
  caughtIds: string[];
  onClose: () => void;
  onCaughtCreature: (creature: CodingSeaCreature) => void;
}) {
  const [tab, setTab] = useState<"fish" | "codex">("fish");
  const [cursor, setCursor] = useState(50);
  const [isCasting, setIsCasting] = useState(true);
  const [lastCatch, setLastCatch] = useState<CodingSeaCreature | null>(null);
  const dirRef = useRef(1);

  useEffect(() => {
    if (!open || !isCasting || tab !== "fish") return undefined;
    let raf = 0;
    let pos = 50;
    const loop = () => {
      pos += dirRef.current * 1.85;
      if (pos >= 98) {
        pos = 98;
        dirRef.current = -1;
      } else if (pos <= 2) {
        pos = 2;
        dirRef.current = 1;
      }
      setCursor(pos);
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [isCasting, open, tab]);

  if (!open) return null;

  const handlePullRod = () => {
    if (!isCasting) {
      setLastCatch(null);
      setIsCasting(true);
      return;
    }
    setIsCasting(false);
    // Hồng tâm vàng ở vị trí 50 (càng gần 50 độ chính xác càng đạt 1.0 -> dễ trúng SSR / UR!)
    const accuracy = Math.max(0, 1 - Math.abs(cursor - 50) / 50);
    const creature = rollFishingCatch(accuracy, Date.now() + cursor);
    setLastCatch(creature);
    classroomAudio.play(
      creature.rarity === "UR" || creature.rarity === "SSR"
        ? "fireworks"
        : "gem_pickup"
    );
    onCaughtCreature(creature);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/78 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-cyan-400/40 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-cyan-700/90 to-teal-800/90 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Anchor className="size-5 text-amber-300" />
            <div>
              <h3 className="text-base font-black">🎣 Câu Cá Thuật Toán Đại Dương</h3>
              <p className="text-xs text-cyan-100">{spotLabel}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab(tab === "fish" ? "codex" : "fish")}
              className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold hover:bg-white/25"
            >
              <BookOpen className="size-3.5" />
              <span>
                {tab === "fish"
                  ? `Thủy cung (${caughtIds.length}/${CODING_SEA_CREATURES.length})`
                  : "Quay lại câu cá"}
              </span>
            </button>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={onClose}
              className="rounded-full text-white hover:bg-white/15"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {tab === "fish" ? (
          <div className="space-y-5 p-6">
            <div className="space-y-2 text-center">
              <p className="text-xs text-slate-300">
                Căn kim trượt vào đúng <strong>Vùng Hoàng Kim ở giữa</strong> để kéo lên sinh vật biển hiếm <strong>SSR / UR</strong>!
              </p>

              {/* Thanh căn lực kéo cần câu */}
              <div className="relative mx-auto h-8 w-full overflow-hidden rounded-full border-2 border-cyan-400/50 bg-slate-950">
                <div
                  className="absolute inset-y-0 bg-emerald-500/30"
                  style={{ left: "26%", width: "48%" }}
                />
                <div
                  className="absolute inset-y-0 bg-amber-400/65"
                  style={{ left: "43%", width: "14%" }}
                />
                <div
                  className="absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-full bg-white shadow-[0_0_12px_#fff]"
                  style={{ left: `${cursor}%` }}
                />
              </div>
            </div>

            {lastCatch && (
              <div
                className={`rounded-2xl border-2 bg-white/5 p-4 text-center ${
                  RARITY_STYLE[lastCatch.rarity].border
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                      RARITY_STYLE[lastCatch.rarity].badge
                    }`}
                  >
                    Hạng {lastCatch.rarity}
                  </span>
                  <span className="text-xs font-bold text-amber-300">
                    +{lastCatch.coins} Xu · {lastCatch.weightKg}
                  </span>
                </div>
                <div className="mt-2 text-3xl">{lastCatch.emoji}</div>
                <div className="mt-1 text-base font-black text-white">
                  {lastCatch.name}
                </div>
                <p className="mt-1.5 flex items-center justify-center gap-1 text-xs text-cyan-200">
                  <Sparkles className="size-3.5 shrink-0 text-amber-300" />
                  <span>{lastCatch.codingTip}</span>
                </p>
              </div>
            )}

            <Button
              onClick={handlePullRod}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-5 text-sm font-black text-slate-950 hover:brightness-110"
            >
              {isCasting ? "🎣 GIẬT CẦN CÂU NGAY! (Space)" : "🌊 Thả Cần Câu Lượt Tiếp Theo"}
            </Button>
          </div>
        ) : (
          <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto p-5 sm:grid-cols-2">
            {CODING_SEA_CREATURES.map((c) => {
              const unlocked = caughtIds.includes(c.id);
              return (
                <div
                  key={c.id}
                  className={`rounded-2xl border p-3 ${
                    unlocked
                      ? "border-cyan-400/40 bg-cyan-500/10"
                      : "border-white/10 bg-white/5 opacity-60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">
                      {unlocked ? `${c.emoji} ${c.name}` : "❓ Sinh vật bí ẩn"}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${
                        RARITY_STYLE[c.rarity].badge
                      }`}
                    >
                      {c.rarity}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {unlocked ? c.codingTip : "Hãy căn trúng vùng vàng để câu lên nhé!"}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
