"use client";

import { ArrowUpDown, Building2, Coins, ShoppingBag, X } from "lucide-react";

import type {
  BuildingElevatorDef,
  BuildingFloorOption,
  CityIndoorStoreDef,
  MallShopOfferItem,
} from "@/lib/classroom3d/city-buildings";

export interface BuildingElevatorDialogProps {
  elevator: BuildingElevatorDef | null;
  currentPlayerY: number;
  onClose: () => void;
  onSelectFloor: (
    elevator: BuildingElevatorDef,
    floor: BuildingFloorOption
  ) => void;
}

/** 🛗 Bảng Điều Khiển Thang Máy Kính Toàn Cảnh (Chuyển tầng êm ái trong Trung Tâm Thương Mại & Tòa Cao Tầng SkyTower). */
export function BuildingElevatorDialog({
  elevator,
  currentPlayerY,
  onClose,
  onSelectFloor,
}: BuildingElevatorDialogProps) {
  if (!elevator) return null;

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-cyan-400/35 bg-slate-900/95 p-5 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex size-10 items-center justify-center rounded-2xl text-xl shadow-inner"
              style={{
                backgroundColor: `${elevator.accentHex}28`,
                border: `1px solid ${elevator.accentHex}66`,
              }}
            >
              🛗
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                Thang Máy Kính · {elevator.emoji} {elevator.buildingName}
              </h3>
              <p className="text-xs text-slate-300">
                Chọn tầng để di chuyển tức thì (hoặc đi bộ bằng thang cuốn / cầu thang bộ!)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/15 hover:text-white"
            aria-label="Đóng bảng thang máy"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {[...elevator.floors].reverse().map((fl) => {
            const isCurrent = Math.abs(currentPlayerY - fl.y) < 1.8;
            return (
              <button
                key={fl.floorIndex}
                type="button"
                onClick={() => onSelectFloor(elevator, fl)}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                  isCurrent
                    ? "border-cyan-400 bg-cyan-500/20 shadow-md"
                    : "border-white/12 bg-white/5 hover:border-cyan-300/50 hover:bg-white/10"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-cyan-400/20 px-2 py-0.5 text-xs font-black text-cyan-200">
                      {fl.shortLabel}
                    </span>
                    <span className="truncate text-sm font-bold text-white">
                      {fl.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{fl.desc}</p>
                </div>

                <div className="shrink-0 text-right">
                  {isCurrent ? (
                    <span className="rounded-full bg-emerald-400/25 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                      ● Đang ở đây
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500 px-3 py-1 text-xs font-extrabold text-slate-950">
                      <ArrowUpDown className="size-3.5" />
                      Đi tới
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface IndoorMallStoreDialogProps {
  store: CityIndoorStoreDef | null;
  coins: number;
  onClose: () => void;
  onClaimOffer: (store: CityIndoorStoreDef, offer: MallShopOfferItem) => void;
}

/** 🏬 Gian Hàng Tương Tác bên trong Trung Tâm Thương Mại, Sân Thượng SkyTower & Cửa Hàng Tiện Lợi 24/7. */
export function IndoorMallStoreDialog({
  store,
  coins,
  onClose,
  onClaimOffer,
}: IndoorMallStoreDialogProps) {
  if (!store) return null;

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-pink-400/35 bg-slate-900/95 p-5 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex size-10 items-center justify-center rounded-2xl text-xl"
              style={{
                backgroundColor: `${store.accentHex}28`,
                border: `1px solid ${store.accentHex}66`,
              }}
            >
              {store.emoji}
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                {store.name}
              </h3>
              <p className="flex items-center gap-1.5 text-xs text-slate-300">
                <Building2 className="size-3.5 text-cyan-300" />
                <span>{store.subtitle}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-amber-200">
              <Coins className="size-3.5 text-amber-300" />
              {coins} Xu
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/15 hover:text-white"
              aria-label="Đóng cửa hàng"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {store.offers.map((offer) => {
            const isFree = offer.priceCoins === 0;
            const canAfford = coins >= offer.priceCoins;
            return (
              <div
                key={offer.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/5 p-3.5 transition hover:border-white/25"
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{offer.emoji}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        {offer.name}
                      </span>
                      {isFree ? (
                        <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-black text-emerald-200">
                          MIỄN PHÍ 0 XU
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          {offer.priceCoins} Xu
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">{offer.desc}</p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onClaimOffer(store, offer)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    canAfford
                      ? "bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 shadow hover:brightness-110"
                      : "cursor-not-allowed bg-slate-800 text-slate-500"
                  }`}
                >
                  <ShoppingBag className="size-3.5" />
                  {isFree ? "Nhận ngay" : "Mua cầm tay"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
