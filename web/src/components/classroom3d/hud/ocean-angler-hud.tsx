"use client";

import {
  Anchor,
  ArrowUpCircle,
  Backpack,
  BookOpen,
  Coins,
  Lock,
  Sparkles,
  Store,
  Unlock,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  type AnglerInventoryState,
  type CaughtFishItem,
  FISHING_BAIT_BY_ID,
  FISHING_BAITS,
  FISHING_ROD_BY_ID,
  FISHING_RODS_20,
  type FishingBaitId,
  FISH_MUTATION_BY_ID,
  FISH_MUTATIONS,
  HABITAT_LABELS,
  MAX_ROD_UPGRADE_LEVEL,
  RARITY_META,
  REAL_FISH_BY_ID,
  REAL_WORLD_FISH_SPECIES,
  computeEffectiveRodStats,
  computeFishSaleTotal,
  computeRodRepairCost,
  computeRodUpgradeCost,
} from "@/lib/classroom3d/ocean-angler";

export type LiveCastHudPhase = "waiting" | "bite" | "reeling" | "caught";

export interface LiveFishingSessionState {
  phase: LiveCastHudPhase;
  spotLabel: string;
  bobberX: number;
  bobberY: number;
  bobberZ: number;
  caughtItems: CaughtFishItem[];
  newRecordSpeciesIds: string[];
}

/**
 * 1) Cụm Ô Phím [1] Rút/Cất Cần Câu & Nút [B] Túi Đồ Câu Cá đặt ngay trên thanh Dock đáy.
 */
export function AnglerDockButtons({
  angler,
  onToggleRodInHand,
  onOpenBackpack,
}: {
  angler: AnglerInventoryState;
  onToggleRodInHand: () => void;
  onOpenBackpack: () => void;
}) {
  const rod = FISHING_ROD_BY_ID[angler.equippedRodId] ?? FISHING_RODS_20[0];
  const owned = angler.ownedRods[rod.id] ?? {
    upgradeLevel: 0,
    durability: rod.maxDurability,
  };
  const eff = computeEffectiveRodStats(rod, owned.upgradeLevel);
  const durPct = Math.max(
    0,
    Math.min(100, Math.round((owned.durability / Math.max(1, eff.maxDurability)) * 100))
  );
  const bait = FISHING_BAIT_BY_ID[angler.selectedBaitId] ?? FISHING_BAITS[0];
  const baitCount = bait.infiniteFree ? "∞" : String(angler.baits[bait.id] ?? 0);

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onToggleRodInHand}
        title={`${rod.name} (Bậc ${rod.tier}${
          owned.upgradeLevel > 0 ? ` +${owned.upgradeLevel}` : ""
        }) — Nhấn phím [1] để Mở / Cất cần câu (Độ bền ${owned.durability}/${
          eff.maxDurability
        })`}
        className={`relative flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold transition-all ${
          angler.rodEquippedInHand
            ? "bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30 ring-2 ring-cyan-200/70"
            : "bg-cyan-500/18 text-cyan-200 hover:bg-cyan-500/30"
        }`}
      >
        <span
          className={`rounded px-1 py-0.2 font-mono text-[10px] font-black ${
            angler.rodEquippedInHand
              ? "bg-slate-950/25 text-slate-950"
              : "bg-white/15 text-cyan-100"
          }`}
        >
          1
        </span>
        <span>{rod.emoji}</span>
        <span className="hidden sm:inline">
          {angler.rodEquippedInHand ? `Bậc ${rod.tier}` : "Cần câu"}
        </span>
        <span className="text-[10px] opacity-90">
          {bait.emoji}
          {baitCount}
        </span>
        {/* Thanh độ bền mini dưới chân nút [1] */}
        <span className="pointer-events-none absolute right-2.5 bottom-0.5 left-2.5 h-0.5 overflow-hidden rounded-full bg-black/35">
          <span
            style={{ width: `${durPct}%` }}
            className={`block h-full ${
              durPct <= 20
                ? "bg-rose-400"
                : durPct <= 50
                  ? "bg-amber-300"
                  : "bg-emerald-300"
            }`}
          />
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenBackpack}
        title="Túi Đồ Câu Cá · 20 Bậc Cần · Mồi & Bán Cá"
        className="relative flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-amber-200 transition-colors hover:bg-white/20"
      >
        <Backpack className="size-3.5" />
        <span className="hidden md:inline">Túi đồ</span>
        {angler.fishBasket.length > 0 && (
          <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-black text-slate-950">
            {angler.fishBasket.length}
          </span>
        )}
      </button>
    </div>
  );
}

/**
 * 2) Thanh Trạng Thái Cầm Cần & Hành Động Quăng Cần / Kéo Cá Trực Tiếp Trên Cảnh Biển 3D!
 */
export function LiveFishingHudOverlay({
  angler,
  coins,
  canCastHere,
  waterSpotLabel,
  session,
  onCastRod,
  onHookBite,
  onReelPull,
  onCancelCast,
  onRepairEquippedRod,
  onCycleBait,
  onOpenBackpack,
}: {
  angler: AnglerInventoryState;
  coins: number;
  canCastHere: boolean;
  waterSpotLabel: string;
  session: LiveFishingSessionState | null;
  onCastRod: () => void;
  onHookBite: () => void;
  onReelPull: (accuracyScore: number) => void;
  onCancelCast: () => void;
  onRepairEquippedRod: () => void;
  onCycleBait: () => void;
  onOpenBackpack: (initialTab?: AnglerDialogTab) => void;
}) {
  const rod = FISHING_ROD_BY_ID[angler.equippedRodId] ?? FISHING_RODS_20[0];
  const owned = angler.ownedRods[rod.id] ?? {
    upgradeLevel: 0,
    durability: rod.maxDurability,
  };
  const eff = computeEffectiveRodStats(rod, owned.upgradeLevel);
  const bait = FISHING_BAIT_BY_ID[angler.selectedBaitId] ?? FISHING_BAITS[0];
  const repairCost = computeRodRepairCost(
    rod,
    owned.durability,
    eff.maxDurability
  );

  const [cursor, setCursor] = useState(50);
  const cursorRef = useRef(50);
  const dirRef = useRef(1);

  const isReeling = session?.phase === "reeling";
  // Vùng Hồng Tâm mở rộng theo Bậc cần (1..20) + Cấp nâng cấp (+0..+5)
  const bullseyeWidthPct = Math.min(34, Math.round(13 + eff.controlBonus * 28));
  const safeZoneWidthPct = Math.min(76, Math.round(44 + eff.controlBonus * 42));

  useEffect(() => {
    if (!isReeling) return undefined;
    let raf = 0;
    let pos = 50;
    cursorRef.current = 50;
    const speed = Math.max(1.1, 1.95 - eff.controlBonus * 0.72);
    const tick = () => {
      pos += dirRef.current * speed;
      if (pos >= 98) {
        pos = 98;
        dirRef.current = -1;
      } else if (pos <= 2) {
        pos = 2;
        dirRef.current = 1;
      }
      cursorRef.current = pos;
      setCursor(pos);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [eff.controlBonus, isReeling]);

  // Hỗ trợ bấm phím Space khi cá cắn câu hoặc đang kéo cá / quăng tiếp!
  useEffect(() => {
    if (!session) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        onCancelCast();
        return;
      }
      if (e.code === "Space" || e.code === "KeyE") {
        e.preventDefault();
        e.stopPropagation();
        if (session.phase === "bite") {
          onHookBite();
        } else if (session.phase === "reeling") {
          const distFromCenter = Math.abs(cursorRef.current - 50);
          const halfBullseye = bullseyeWidthPct * 0.5;
          const accuracy =
            distFromCenter <= halfBullseye
              ? 0.92 + (1 - distFromCenter / Math.max(1, halfBullseye)) * 0.08
              : Math.max(0.15, 1 - distFromCenter / 50);
          onReelPull(Math.min(1, accuracy));
        } else if (session.phase === "caught") {
          onCastRod();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [
    bullseyeWidthPct,
    onCancelCast,
    onCastRod,
    onHookBite,
    onReelPull,
    session,
  ]);

  if (!angler.rodEquippedInHand && !session) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-30 flex flex-col items-center gap-2 px-3">
      {/* A) Khi đang trong phiên Quăng Cần / Cá Đớp / Kéo Cá / Vừa Câu Trúng */}
      {session ? (
        <div className="pointer-events-auto w-full max-w-md rounded-3xl border border-cyan-300/45 bg-slate-950/90 p-4 text-white shadow-2xl backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-bold text-cyan-200">
              {rod.emoji} {rod.name}
              {owned.upgradeLevel > 0 ? ` +${owned.upgradeLevel}` : ""} ·{" "}
              <span className="text-slate-300">{session.spotLabel}</span>
            </span>
            <button
              type="button"
              onClick={onCancelCast}
              className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/20"
            >
              Thu cần [Esc]
            </button>
          </div>

          {session.phase === "waiting" && (
            <div className="space-y-2 py-2 text-center">
              <div className="text-sm font-bold text-cyan-100">
                🌊 Đang thả phao trên sóng... chờ cá đớp mồi {bait.emoji}{" "}
                {bait.name}
              </div>
              <p className="text-[11px] text-slate-400">
                Chú ý nhìn phao đỏ-trắng dưới mặt nước — vừa giật mạnh là bấm
                ngay nhé!
              </p>
            </div>
          )}

          {session.phase === "bite" && (
            <button
              type="button"
              onClick={onHookBite}
              className="w-full animate-bounce rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 py-3.5 text-center text-sm font-black text-slate-950 shadow-lg shadow-amber-500/35"
            >
              ❗ CÁ ĐỚP MỒI RỒI! BẤM [SPACE] / CLICK GIẬT CẦN!
            </button>
          )}

          {session.phase === "reeling" && (
            <div className="space-y-3">
              <p className="text-center text-xs text-cyan-100">
                Căn thanh sáng trúng <strong>Vùng Vàng ở giữa</strong> để kéo cá
                nặng kg & dễ nổ <strong>Đột Biến Rainbow / Phát Sáng</strong>!
              </p>
              <div className="relative h-7 w-full overflow-hidden rounded-full border-2 border-cyan-300/60 bg-slate-900">
                <div
                  className="absolute inset-y-0 bg-emerald-500/35"
                  style={{
                    left: `${50 - safeZoneWidthPct / 2}%`,
                    width: `${safeZoneWidthPct}%`,
                  }}
                />
                <div
                  className="absolute inset-y-0 bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 opacity-85"
                  style={{
                    left: `${50 - bullseyeWidthPct / 2}%`,
                    width: `${bullseyeWidthPct}%`,
                  }}
                />
                <div
                  className="absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-full bg-white shadow-[0_0_12px_#fff]"
                  style={{ left: `${cursor}%` }}
                />
              </div>
              <Button
                type="button"
                onClick={() => {
                  const dist = Math.abs(cursorRef.current - 50);
                  const halfBullseye = bullseyeWidthPct * 0.5;
                  const acc =
                    dist <= halfBullseye
                      ? 0.92 + (1 - dist / Math.max(1, halfBullseye)) * 0.08
                      : Math.max(0.15, 1 - dist / 50);
                  onReelPull(Math.min(1, acc));
                }}
                className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-teal-400 py-4 text-sm font-black text-slate-950 hover:brightness-110"
              >
                🎣 KÉO CÁ LÊN NGAY! (Space)
              </Button>
            </div>
          )}

          {session.phase === "caught" && (
            <div className="space-y-2.5">
              {session.caughtItems.length > 1 && (
                <div className="rounded-xl bg-amber-400/20 px-3 py-1 text-center text-xs font-black text-amber-200">
                  ⚡ DOUBLE CATCH! Kéo lên {session.caughtItems.length} con cá
                  cùng lúc!
                </div>
              )}
              {session.caughtItems.map((item) => {
                const sp = REAL_FISH_BY_ID[item.speciesId];
                const mut = FISH_MUTATION_BY_ID[item.mutationId];
                const rar = sp ? RARITY_META[sp.rarity] : RARITY_META.common;
                const isNewRecord = session.newRecordSpeciesIds.includes(
                  item.speciesId
                );
                return (
                  <div
                    key={item.uid}
                    className={`rounded-2xl border-2 bg-white/[0.06] p-3 ${
                      mut.id !== "normal"
                        ? "border-pink-300/80 shadow-[0_0_20px_rgba(236,72,153,0.3)]"
                        : rar.borderClass
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${rar.badgeClass}`}
                        >
                          {rar.short}
                        </span>
                        {mut.id !== "normal" && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black ${mut.badgeClass}`}
                          >
                            {mut.shortBadge} ×{mut.priceMultiplier}
                          </span>
                        )}
                        {isNewRecord && (
                          <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                            🏆 KỶ LỤC KG
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-black text-amber-300">
                        {item.weightKg} kg · Giá {item.sellCoins} Xu
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-2.5">
                      <span className="text-3xl">{sp?.emoji ?? "🐟"}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-black text-white">
                          {sp?.name ?? "Cá Biển"}
                          {mut.id !== "normal" ? ` (${mut.name})` : ""}
                        </div>
                        <p className="line-clamp-2 text-[11px] text-cyan-100/85">
                          {sp?.realFact}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  onClick={onCastRod}
                  className="flex-1 rounded-2xl bg-gradient-to-r from-teal-400 to-cyan-500 font-black text-slate-950 hover:brightness-105"
                >
                  🌊 Quăng Tiếp [Space]
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onCancelCast();
                    onOpenBackpack("basket");
                  }}
                  className="rounded-2xl border-amber-300/45 bg-amber-500/15 font-bold text-amber-200 hover:bg-amber-500/25"
                >
                  💰 Bán Cá ({angler.fishBasket.length})
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* B) Thanh công cụ nhỏ gọn khi đang cầm Cần Câu [1] trên tay */
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-cyan-300/35 bg-slate-950/88 px-3 py-1.5 text-xs text-white shadow-xl backdrop-blur-md">
          <span className="font-bold text-cyan-200">
            {rod.emoji} {rod.name}
            {owned.upgradeLevel > 0 ? ` +${owned.upgradeLevel}` : ""}
          </span>

          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
              owned.durability <= 0
                ? "bg-rose-500/30 text-rose-200"
                : "bg-white/10 text-emerald-200"
            }`}
          >
            🔧 {owned.durability}/{eff.maxDurability}
          </span>

          {owned.durability <= 0 && (
            <button
              type="button"
              onClick={onRepairEquippedRod}
              className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950 hover:bg-amber-300"
            >
              Sửa cần ({repairCost === 0 ? "Miễn phí" : `${repairCost} Xu`})
            </button>
          )}

          <button
            type="button"
            onClick={onCycleBait}
            title="Bấm để đổi nhanh loại mồi câu đang có trong túi"
            className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-white/20"
          >
            {bait.emoji} {bait.name} (
            {bait.infiniteFree ? "∞" : angler.baits[bait.id] ?? 0})
          </button>

          {canCastHere ? (
            <button
              type="button"
              disabled={owned.durability <= 0}
              onClick={onCastRod}
              className="flex items-center gap-1 rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 px-3 py-1 text-xs font-black text-slate-950 shadow hover:brightness-110 disabled:opacity-45"
            >
              <span>🎣 Quăng cần</span>
              <span className="rounded bg-slate-950/20 px-1 font-mono text-[10px]">
                E
              </span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-300">{waterSpotLabel}</span>
          )}

          <button
            type="button"
            onClick={() => onOpenBackpack("my_rods")}
            className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200 hover:bg-white/20"
          >
            🎒 Nâng cấp · {coins} Xu
          </button>
        </div>
      )}
    </div>
  );
}

export type AnglerDialogTab = "my_rods" | "rod_shop" | "baits" | "basket";

/**
 * 3) Popup Túi Đồ & Cửa Hàng Câu Cá 4 Tab:
 * - Cần Của Tôi & Cường Hóa (+1 -> +5) & Sửa Độ Bền
 * - Shop 20 Bậc Cần Câu (Bậc 1 -> Bậc 20)
 * - Túi Mồi & Mua Mồi (5 loại mồi)
 * - Giỏ Cá & Bán Cá Lấy Tiền Xu (+ Sổ Cá 28 Loài Thực Tế & 9 Đột Biến)
 */
export function AnglerBackpackAndShopDialog({
  open,
  initialTab = "my_rods",
  angler,
  coins,
  nearHarborBonus,
  onClose,
  onEquipRod,
  onBuyRod,
  onUpgradeRod,
  onRepairRod,
  onSelectBait,
  onBuyBaitPack,
  onSellSingleFish,
  onSellBatchFish,
  onToggleLockFish,
}: {
  open: boolean;
  initialTab?: AnglerDialogTab;
  angler: AnglerInventoryState;
  coins: number;
  nearHarborBonus: boolean;
  onClose: () => void;
  onEquipRod: (rodId: string) => void;
  onBuyRod: (rodId: string) => void;
  onUpgradeRod: (rodId: string) => void;
  onRepairRod: (rodId: string) => void;
  onSelectBait: (baitId: FishingBaitId) => void;
  onBuyBaitPack: (baitId: FishingBaitId, single?: boolean) => void;
  onSellSingleFish: (uid: string) => void;
  onSellBatchFish: (onlyNormalAndCommon: boolean) => void;
  onToggleLockFish: (uid: string) => void;
}) {
  const [tab, setTab] = useState<AnglerDialogTab>(initialTab);
  const [showEncyclopedia, setShowEncyclopedia] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setShowEncyclopedia(false);
    }
  }, [initialTab, open]);

  if (!open) return null;

  const ownedRodList = FISHING_RODS_20.filter((r) => Boolean(angler.ownedRods[r.id]));
  const allSalePreview = computeFishSaleTotal(angler.fishBasket, {
    onlyNormalAndCommon: false,
    nearHarborBonus,
  });
  const commonSalePreview = computeFishSaleTotal(angler.fishBasket, {
    onlyNormalAndCommon: true,
    nearHarborBonus,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-cyan-400/40 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-teal-800/90 via-cyan-800/90 to-slate-900 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Anchor className="size-5 text-amber-300" />
            <div>
              <h3 className="text-base font-black sm:text-lg">
                🎒 Túi Đồ Ngư Thủ & Shop 20 Bậc Cần Câu Biển
              </h3>
              <p className="text-xs text-cyan-100">
                Nhấn phím <strong>[1]</strong> để mở/cất cần trên tay · Ra biển
                hoặc lên tàu nhấn <strong>[E]</strong> để câu cá!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {nearHarborBonus && (
              <span className="rounded-full border border-emerald-300/50 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                ⚓ Bến Cảng +15% giá bán cá
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-500/20 px-3 py-1 text-xs font-black text-amber-200">
              <Coins className="size-3.5 text-amber-300" />
              <span>{coins.toLocaleString("vi-VN")} Xu</span>
            </span>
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

        {/* 4 Tabs */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-white/10 bg-slate-950/60 p-2.5 sm:grid-cols-4">
          {(
            [
              ["my_rods", `🎣 Cần Của Tôi (${ownedRodList.length})`],
              ["rod_shop", "🛒 Shop 20 Bậc Cần"],
              ["baits", "🪱 Mồi Câu (5 Loại)"],
              ["basket", `🐟 Giỏ Cá & Bán (${angler.fishBasket.length})`],
            ] as [AnglerDialogTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                tab === id
                  ? "bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 shadow"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* TAB 1: CẦN CỦA TÔI & NÂNG CẤP +1..+5 */}
          {tab === "my_rods" && (
            <div className="space-y-3">
              {ownedRodList.map((rod) => {
                const st = angler.ownedRods[rod.id] ?? {
                  upgradeLevel: 0,
                  durability: rod.maxDurability,
                };
                const eff = computeEffectiveRodStats(rod, st.upgradeLevel);
                const isEquipped = angler.equippedRodId === rod.id;
                const upgCost = computeRodUpgradeCost(rod, st.upgradeLevel);
                const repCost = computeRodRepairCost(
                  rod,
                  st.durability,
                  eff.maxDurability
                );
                const durPct = Math.round(
                  (st.durability / Math.max(1, eff.maxDurability)) * 100
                );

                return (
                  <div
                    key={rod.id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      isEquipped
                        ? "border-cyan-400 bg-cyan-500/12"
                        : "border-white/10 bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            style={{ borderColor: rod.accentHex }}
                            className="rounded-full border bg-black/30 px-2.5 py-0.5 text-[11px] font-black text-cyan-200"
                          >
                            Bậc {rod.tier}/20
                          </span>
                          <span className="text-base font-black">
                            {rod.emoji} {rod.name}
                          </span>
                          {st.upgradeLevel > 0 && (
                            <span className="rounded-full bg-amber-400/25 px-2 py-0.5 text-xs font-black text-amber-300">
                              +{st.upgradeLevel}
                            </span>
                          )}
                          {isEquipped && (
                            <span className="rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                              {angler.rodEquippedInHand
                                ? "✓ Đang cầm trên tay [1]"
                                : "✓ Đã gắn vào ô [1]"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300">{rod.description}</p>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => onEquipRod(rod.id)}
                        className={
                          isEquipped && angler.rodEquippedInHand
                            ? "rounded-xl bg-slate-700 text-white hover:bg-slate-600"
                            : "rounded-xl bg-cyan-500 font-bold text-slate-950 hover:bg-cyan-400"
                        }
                      >
                        {isEquipped && angler.rodEquippedInHand
                          ? "Cất cần [1]"
                          : "Cầm cần ra [1]"}
                      </Button>
                    </div>

                    {/* Chỉ số chi tiết */}
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                      <div className="rounded-xl bg-black/25 p-2">
                        <div className="text-[11px] text-slate-400">Độ bền</div>
                        <div className="font-bold text-emerald-300">
                          {st.durability}/{eff.maxDurability} ({durPct}%)
                        </div>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2">
                        <div className="text-[11px] text-slate-400">Tải cá tối đa</div>
                        <div className="font-bold text-white">
                          {eff.maxWeightKg.toLocaleString("vi-VN")} kg
                        </div>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2">
                        <div className="text-[11px] text-slate-400">Vùng kéo chuẩn</div>
                        <div className="font-bold text-cyan-200">
                          +{Math.round(eff.controlBonus * 100)}%
                        </div>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2">
                        <div className="text-[11px] text-slate-400">Tỉ lệ Đột biến</div>
                        <div className="font-bold text-pink-300">
                          {Math.round(eff.mutationChance * 100)}%
                        </div>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2">
                        <div className="text-[11px] text-slate-400">May mắn / X2 Cá</div>
                        <div className="font-bold text-amber-300">
                          +{Math.round(eff.luckBonus * 100)}% ·{" "}
                          {Math.round(eff.doubleCatchChance * 100)}%
                        </div>
                      </div>
                    </div>

                    {/* Sửa độ bền & Cường hóa +1..+5 */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={
                          st.durability >= eff.maxDurability || coins < repCost
                        }
                        onClick={() => onRepairRod(rod.id)}
                        className="rounded-xl border-emerald-400/40 bg-emerald-500/15 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                      >
                        <Wrench className="size-3.5" />
                        <span>
                          {st.durability >= eff.maxDurability
                            ? "Độ bền 100%"
                            : `Sửa đầy (${repCost === 0 ? "0 Xu" : `${repCost} Xu`})`}
                        </span>
                      </Button>

                      {upgCost !== null ? (
                        <Button
                          size="sm"
                          disabled={coins < upgCost}
                          onClick={() => onUpgradeRod(rod.id)}
                          className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-xs font-black text-slate-950 hover:brightness-110 disabled:opacity-45"
                        >
                          <ArrowUpCircle className="size-3.5" />
                          <span>
                            Nâng cấp +{st.upgradeLevel + 1}/{MAX_ROD_UPGRADE_LEVEL} (
                            {upgCost.toLocaleString("vi-VN")} Xu)
                          </span>
                        </Button>
                      ) : (
                        <span className="rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-black text-amber-200">
                          👑 Đã Cường Hóa Tối Đa +{MAX_ROD_UPGRADE_LEVEL}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: SHOP 20 BẬC CẦN CÂU */}
          {tab === "rod_shop" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FISHING_RODS_20.map((rod) => {
                const owned = Boolean(angler.ownedRods[rod.id]);
                const isEquipped = angler.equippedRodId === rod.id;
                const canAfford = coins >= rod.priceCoins;
                return (
                  <div
                    key={rod.id}
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 ${
                      isEquipped
                        ? "border-cyan-400 bg-cyan-500/12"
                        : owned
                          ? "border-emerald-400/35 bg-emerald-500/8"
                          : "border-white/10 bg-white/[0.04]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{ borderColor: rod.accentHex }}
                          className="rounded-full border bg-black/35 px-2.5 py-0.5 text-[10px] font-black text-cyan-200"
                        >
                          Bậc {rod.tier}/20
                        </span>
                        <span className="text-xs font-black text-amber-300">
                          {rod.priceCoins === 0
                            ? "Miễn phí"
                            : `${rod.priceCoins.toLocaleString("vi-VN")} Xu`}
                        </span>
                      </div>

                      <div className="mt-1.5 text-sm font-black text-white">
                        {rod.emoji} {rod.name}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        {rod.description}
                      </p>

                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="rounded-lg bg-black/30 px-2 py-0.5 text-emerald-300">
                          🔧 Bền {rod.maxDurability}
                        </span>
                        <span className="rounded-lg bg-black/30 px-2 py-0.5 text-sky-200">
                          ⚖️ Tải {rod.maxWeightKg.toLocaleString("vi-VN")}kg
                        </span>
                        <span className="rounded-lg bg-black/30 px-2 py-0.5 text-pink-300">
                          🌈 Đột biến {Math.round(rod.mutationChance * 100)}%
                        </span>
                        {rod.doubleCatchChance > 0 && (
                          <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 font-bold text-amber-200">
                            ⚡ X2 Cá {Math.round(rod.doubleCatchChance * 100)}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3">
                      {owned ? (
                        <Button
                          size="sm"
                          onClick={() => onEquipRod(rod.id)}
                          className={`w-full rounded-xl text-xs font-bold ${
                            isEquipped
                              ? "bg-emerald-600 text-white hover:bg-emerald-500"
                              : "bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                          }`}
                        >
                          {isEquipped ? "✓ Đang sử dụng [1]" : "Trang bị vào ô [1]"}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          disabled={!canAfford}
                          onClick={() => onBuyRod(rod.id)}
                          className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-xs font-black text-slate-950 hover:brightness-110 disabled:opacity-40"
                        >
                          <Store className="size-3.5" />
                          <span>
                            {canAfford
                              ? `Mua Cần Bậc ${rod.tier} (${rod.priceCoins.toLocaleString("vi-VN")} Xu)`
                              : `Thiếu ${(rod.priceCoins - coins).toLocaleString("vi-VN")} Xu`}
                          </span>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: TÚI MỒI & MUA MỒI */}
          {tab === "baits" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FISHING_BAITS.map((bait) => {
                const count = bait.infiniteFree ? 999 : angler.baits[bait.id] ?? 0;
                const active = angler.selectedBaitId === bait.id;
                return (
                  <div
                    key={bait.id}
                    className={`rounded-2xl border p-4 ${
                      active
                        ? "border-amber-300 bg-amber-500/12"
                        : "border-white/10 bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black">
                          {bait.emoji} {bait.name}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-300">
                          {bait.description}
                        </p>
                      </div>
                      <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-xs font-black text-amber-200">
                        {bait.infiniteFree ? "Vô hạn ∞" : `Đang có: ${count}`}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="rounded-lg bg-black/30 px-2 py-0.5 text-cyan-200">
                        ⚡ Cắn nhanh +{Math.round(bait.biteSpeedBonus * 100)}%
                      </span>
                      <span className="rounded-lg bg-black/30 px-2 py-0.5 text-amber-200">
                        🍀 May mắn +{Math.round(bait.luckBonus * 100)}%
                      </span>
                      <span className="rounded-lg bg-black/30 px-2 py-0.5 text-pink-300">
                        🌈 Đột biến +{Math.round(bait.mutationBonus * 100)}%
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        disabled={!bait.infiniteFree && count <= 0}
                        onClick={() => onSelectBait(bait.id)}
                        className={`rounded-xl text-xs font-bold ${
                          active
                            ? "bg-emerald-600 text-white"
                            : "bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                        }`}
                      >
                        {active ? "✓ Đang gắn vào lưỡi câu" : "Chọn mồi này"}
                      </Button>

                      {!bait.infiniteFree && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={coins < bait.unitPriceCoins}
                            onClick={() => onBuyBaitPack(bait.id, true)}
                            className="rounded-xl border-white/20 bg-white/5 text-xs text-white hover:bg-white/15"
                          >
                            +1 ({bait.unitPriceCoins} Xu)
                          </Button>
                          <Button
                            size="sm"
                            disabled={coins < bait.packPriceCoins}
                            onClick={() => onBuyBaitPack(bait.id, false)}
                            className="rounded-xl bg-amber-400 text-xs font-black text-slate-950 hover:bg-amber-300"
                          >
                            +{bait.packCount} ({bait.packPriceCoins} Xu)
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: GIỎ CÁ & BÁN CÁ LẤY TIỀN + SỔ BÁCH KHOA CÁ THỰC TẾ */}
          {tab === "basket" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3.5">
                <div className="space-y-0.5">
                  <div className="text-sm font-black text-amber-200">
                    🐟 Đã câu tổng cộng {angler.totalFishCaught} cá · Thu về{" "}
                    {angler.totalCoinsEarnedFromFish.toLocaleString("vi-VN")} Xu
                  </div>
                  <p className="text-xs text-slate-300">
                    {nearHarborBonus
                      ? "⚓ Bạn đang đứng ở Bến Cảng: Bán cá ngay tại đây được cộng thêm +15% Xu thưởng!"
                      : "Mẹo: Có thể bán nhanh tại đây hoặc mang cá về Quầy Hải Sản Bến Cảng để nhận thêm +15% Xu!"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowEncyclopedia((v) => !v)}
                    className="rounded-xl border-cyan-300/40 bg-cyan-500/15 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    <BookOpen className="size-3.5" />
                    <span>
                      {showEncyclopedia
                        ? `Về Giỏ Cá (${angler.fishBasket.length})`
                        : `Sổ Cá (${angler.discoveredSpeciesIds.length}/${REAL_WORLD_FISH_SPECIES.length})`}
                    </span>
                  </Button>

                  {!showEncyclopedia && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={commonSalePreview.soldUids.length === 0}
                        onClick={() => onSellBatchFish(true)}
                        className="rounded-xl border-white/20 bg-white/10 text-xs font-bold text-white hover:bg-white/20"
                      >
                        Bán cá thường (+{commonSalePreview.totalCoins} Xu)
                      </Button>
                      <Button
                        size="sm"
                        disabled={allSalePreview.soldUids.length === 0}
                        onClick={() => onSellBatchFish(false)}
                        className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-xs font-black text-slate-950 hover:brightness-110"
                      >
                        💰 Bán Tất Cả (+
                        {allSalePreview.totalCoins.toLocaleString("vi-VN")} Xu)
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {showEncyclopedia ? (
                <div className="space-y-4">
                  {/* Danh mục 9 Đột biến đã khám phá */}
                  <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-pink-200">
                      <Sparkles className="size-3.5" />
                      <span>
                        Bộ Sưu Tập Đột Biến Quý Hiếm (
                        {angler.discoveredMutations.filter((m) => m !== "normal").length}
                        /{FISH_MUTATIONS.length - 1})
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {FISH_MUTATIONS.filter((m) => m.id !== "normal").map((m) => {
                        const found = angler.discoveredMutations.includes(m.id);
                        return (
                          <span
                            key={m.id}
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                              found
                                ? m.badgeClass
                                : "border-white/10 bg-white/5 text-slate-500"
                            }`}
                          >
                            {found
                              ? `${m.emoji} ${m.name} (×${m.priceMultiplier})`
                              : `❓ Đột biến bí ẩn (×${m.priceMultiplier})`}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {REAL_WORLD_FISH_SPECIES.map((sp) => {
                      const unlocked = angler.discoveredSpeciesIds.includes(sp.id);
                      const bestKg = angler.bestWeightBySpecies[sp.id];
                      const rar = RARITY_META[sp.rarity];
                      return (
                        <div
                          key={sp.id}
                          className={`rounded-2xl border p-3 ${
                            unlocked
                              ? "border-cyan-400/35 bg-cyan-500/8"
                              : "border-white/10 bg-white/[0.03] opacity-65"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold">
                              {unlocked ? `${sp.emoji} ${sp.name}` : "❓ Loài cá chưa câu"}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${rar.badgeClass}`}
                            >
                              {rar.short}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-cyan-200/85">
                            {HABITAT_LABELS[sp.habitat]}
                            {bestKg ? ` · Kỷ lục: ${bestKg} kg` : ""}
                          </div>
                          <p className="mt-1 text-[11px] text-slate-300">
                            {unlocked
                              ? sp.realFact
                              : `Xuất hiện tại ${HABITAT_LABELS[sp.habitat]} (${sp.minWeightKg}–${sp.maxWeightKg} kg).`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : angler.fishBasket.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] py-10 text-center text-sm text-slate-300">
                  Giỏ cá đang trống. Hãy nhấn phím <strong>[1]</strong> mở cần
                  câu và ra biển nhấn <strong>[E]</strong> để săn cá thật & cá
                  đột biến Rainbow / Phát Sáng nhé!
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {angler.fishBasket.map((item) => {
                    const sp = REAL_FISH_BY_ID[item.speciesId];
                    const mut = FISH_MUTATION_BY_ID[item.mutationId];
                    const rar = sp ? RARITY_META[sp.rarity] : RARITY_META.common;
                    const finalPrice = nearHarborBonus
                      ? Math.round(item.sellCoins * 1.15)
                      : item.sellCoins;
                    return (
                      <div
                        key={item.uid}
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-3 ${
                          mut.id !== "normal"
                            ? "border-pink-400/55 bg-gradient-to-r from-slate-900 via-fuchsia-950/30 to-cyan-950/30"
                            : "border-white/10 bg-white/[0.04]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full border px-2 py-0.2 text-[10px] font-black ${rar.badgeClass}`}
                            >
                              {rar.short}
                            </span>
                            {mut.id !== "normal" && (
                              <span
                                className={`rounded-full border px-2 py-0.2 text-[10px] font-black ${mut.badgeClass}`}
                              >
                                {mut.shortBadge}
                              </span>
                            )}
                            <span className="text-[11px] font-bold text-slate-300">
                              {item.weightKg} kg
                            </span>
                          </div>
                          <div className="mt-1 truncate text-sm font-black text-white">
                            {sp?.emoji ?? "🐟"} {sp?.name ?? "Cá Biển"}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleLockFish(item.uid)}
                            title={
                              item.locked
                                ? "Đang khóa giữ làm kỷ niệm — bấm để mở khóa"
                                : "Khóa con cá này để không bị bán nhầm khi Bán Tất Cả"
                            }
                            className={`rounded-xl p-1.5 transition-colors ${
                              item.locked
                                ? "bg-amber-400/25 text-amber-300"
                                : "bg-white/8 text-slate-400 hover:text-white"
                            }`}
                          >
                            {item.locked ? (
                              <Lock className="size-3.5" />
                            ) : (
                              <Unlock className="size-3.5" />
                            )}
                          </button>

                          <Button
                            size="sm"
                            disabled={Boolean(item.locked)}
                            onClick={() => onSellSingleFish(item.uid)}
                            className="rounded-xl bg-amber-400 px-2.5 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-35"
                          >
                            +{finalPrice} Xu
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
