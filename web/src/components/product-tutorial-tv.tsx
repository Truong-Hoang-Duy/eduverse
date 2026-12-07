"use client";

import { PlayCircle, X } from "lucide-react";
import { useState } from "react";

import { ProductTutorialPlayer } from "@/components/product-tutorial-player";
import {
  TvOverlay,
  enterBrowserFullscreen,
  exitBrowserFullscreen,
} from "@/components/tv-overlay";
import { Button } from "@/components/ui/button";

/**
 * Nút chiếu toàn màn hình Video hướng dẫn nhập sản phẩm cuối khóa trên TV/máy chiếu.
 * Dùng chung cho MỌI lớp (gắn ở trang danh sách lớp `/teacher` và trang chi tiết lớp `/teacher/classes/[id]`).
 */
export function ProductTutorialTv({ classCode }: { classCode?: string }) {
  const [open, setOpen] = useState(false);

  function enter() {
    setOpen(true);
    enterBrowserFullscreen();
  }

  function exit() {
    setOpen(false);
    exitBrowserFullscreen();
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={enter}
        className="gap-1.5 border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
      >
        <PlayCircle className="size-4" />
        <span>Video HD nhập SP</span>
      </Button>

      {open && (
        <TvOverlay onClose={exit} fullBleed>
          <div className="flex h-full w-full flex-col overflow-hidden bg-gradient-to-br from-[#0F0C2E] via-[#151240] to-[#0B0920] text-white">
            <div className="mx-auto flex h-full w-full max-w-7xl flex-col gap-3 px-5 py-4 sm:px-8">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                      <PlayCircle className="size-3.5" />
                      {classCode
                        ? `Chiếu lớp học · Lớp ${classCode}`
                        : "Chiếu lớp học · Dùng chung mọi lớp"}
                    </span>
                    <span className="hidden text-xs text-indigo-200/75 sm:inline">
                      Phím 1–7: nhảy bước · Space: tạm dừng/phát · ←/→: tua 5s ·
                      Esc: thoát
                    </span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold tracking-tight sm:text-xl">
                    Video hướng dẫn nhập sản phẩm cuối khóa
                  </h2>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={exit}
                  className="gap-1.5 border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  aria-label="Thoát chế độ chiếu video hướng dẫn"
                >
                  <X className="size-4" />
                  <span>Thoát</span>
                </Button>
              </div>

              <ProductTutorialPlayer mode="tv" />
            </div>
          </div>
        </TvOverlay>
      )}
    </>
  );
}
