"use client";

import { ShoppingBag, Sparkles, UtensilsCrossed, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  STREET_FOOD_BY_ID,
  STREET_FOOD_MENU,
  type CityFoodStallDef,
  type RoamingStreetVendorDef,
  type StreetFoodDishDef,
} from "@/lib/classroom3d/city-street-food";

/**
 * Thực Đơn Tại Cửa Tiệm / Gánh Hàng Rong:
 * - Chỉ mở khi nhân vật trực tiếp đứng tại cửa tiệm ẩm thực, xe Food-Truck hoặc gánh hàng rong và nhấn [E] / Click.
 * - Mỗi cửa tiệm bán đúng thực đơn đặc sản riêng của tiệm đó (không hiện thanh dịch chuyển dư thừa).
 */
export function StreetFoodMenuDialog({
  open,
  activeStall,
  activeVendor,
  coins,
  onClose,
  onOrderDish,
}: {
  open: boolean;
  activeStall: CityFoodStallDef | null;
  activeVendor: RoamingStreetVendorDef | null;
  coins: number;
  onClose: () => void;
  onOrderDish: (dish: StreetFoodDishDef) => void;
}) {
  if (!open) return null;

  const title = activeStall
    ? `${activeStall.emoji} ${activeStall.name}`
    : activeVendor
      ? `${activeVendor.emoji} ${activeVendor.name}`
      : "🍜 Cửa Tiệm Ẩm Thực";
  const subtitle = activeStall
    ? `📍 ${activeStall.streetLabel} — ${activeStall.cryText}`
    : activeVendor
      ? `🚲 Hàng Rong Phố — ${activeVendor.cryBanner}`
      : "Chọn món ngon tại quầy để cầm trực tiếp trên tay!";

  const shopDishIds = activeStall?.dishIds ?? activeVendor?.dishIds ?? [];
  const shopDishes = shopDishIds
    .map((id) => STREET_FOOD_BY_ID[id])
    .filter((d): d is StreetFoodDishDef => Boolean(d));
  const menuToShow = shopDishes.length > 0 ? shopDishes : STREET_FOOD_MENU.slice(0, 4);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/78 p-4 backdrop-blur-sm select-none"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-amber-400/45 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-red-800/95 via-amber-800/95 to-orange-900/95 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/40">
              <UtensilsCrossed className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-amber-100">{title}</h3>
              <p className="text-xs text-amber-200/90">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-amber-300/50 bg-black/30 px-3 py-1 text-xs font-black text-amber-300">
              🪙 {coins} Xu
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

        <div className="space-y-2.5 overflow-y-auto p-5">
          {menuToShow.map((dish, idx) => {
            const isFree = dish.priceCoins === 0;
            const canAfford = isFree || coins >= dish.priceCoins;
            return (
              <div
                key={dish.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-white/5 p-3.5 transition hover:border-amber-300/60"
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{dish.emoji}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-white">
                        {dish.name}
                      </span>
                      {idx === 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          <Sparkles className="size-2.5" /> Món tủ của tiệm
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                          isFree
                            ? "bg-emerald-500/25 text-emerald-300"
                            : "bg-amber-500/20 text-amber-200"
                        }`}
                      >
                        {isFree ? "Miễn phí" : `${dish.priceCoins} Xu`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {dish.desc}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onOrderDish(dish)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                    canAfford
                      ? "bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow hover:brightness-110"
                      : "cursor-not-allowed bg-slate-800 text-slate-500"
                  }`}
                >
                  <ShoppingBag className="size-3.5" />
                  <span>{isFree ? "Nhận món" : "Mua ngay"}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
