"use client";

import {
  ArrowRight,
  CheckCircle2,
  ListVideo,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  PRODUCT_TUTORIAL_CHAPTERS,
  PRODUCT_TUTORIAL_DURATION_SECONDS,
  PRODUCT_TUTORIAL_POSTER_URL,
  PRODUCT_TUTORIAL_TITLE,
  PRODUCT_TUTORIAL_VIDEO_URL,
  PRODUCT_TUTORIAL_VTT_URL,
  TUTORIAL_PLAYBACK_RATES,
  findActiveTutorialChapter,
  formatTutorialTimestamp,
} from "@/lib/product-tutorial";
import { cn } from "@/lib/utils";

export function ProductTutorialPlayer({
  mode = "fixed",
  ctaHref,
  ctaLabel = "Vào nhập sản phẩm",
}: {
  /** "fixed": khóa khít chiều cao khung hình không cuộn trang (tab Hướng dẫn học viên); "tv": chiếu màn hình lớn cho giáo viên. */
  mode?: "fixed" | "tv";
  /** Link hành động nhanh (VD: nhảy thẳng sang trang nhập sản phẩm lớp gần nhất). */
  ctaHref?: string;
  ctaLabel?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(PRODUCT_TUTORIAL_DURATION_SECONDS);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  const activeChapter = useMemo(
    () => findActiveTutorialChapter(currentTime),
    [currentTime]
  );

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const seekBy = useCallback((deltaSeconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const maxTime = Number.isFinite(video.duration)
      ? video.duration
      : PRODUCT_TUTORIAL_DURATION_SECONDS;
    const next = Math.min(maxTime, Math.max(0, video.currentTime + deltaSeconds));
    video.currentTime = next;
    setCurrentTime(next);
  }, []);

  const jumpToChapter = useCallback((startSeconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = startSeconds;
    setCurrentTime(startSeconds);
    void video.play().catch(() => {});
  }, []);

  const changeRate = useCallback((rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  }, []);

  const requestVideoFullscreen = useCallback(() => {
    videoRef.current?.requestFullscreen?.().catch(() => {});
  }, []);

  // Phím tắt tiện dụng cho cả chế độ chiếu TV và học viên xem tập trung:
  // Space: tạm dừng/phát, ←/→: tua ±5s, 1–7: nhảy thẳng bước tương ứng.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekBy(-5);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seekBy(5);
      } else if (e.key >= "1" && e.key <= "7") {
        const ch = PRODUCT_TUTORIAL_CHAPTERS[Number(e.key) - 1];
        if (ch) {
          e.preventDefault();
          jumpToChapter(ch.startSeconds);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, seekBy, jumpToChapter]);

  const isTv = mode === "tv";

  const videoCard = (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-slate-950 shadow-lg",
        isTv
          ? "min-h-0 flex-1 border-white/15 shadow-2xl"
          : "border-border/80 dark:border-white/12 lg:min-h-0 lg:flex-1"
      )}
    >
      {/* Thanh cửa sổ trình chiếu mỏng gọn */}
      <div
        className={cn(
          "flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2",
          isTv
            ? "border-white/10 bg-slate-900/95 text-slate-200"
            : "border-border/70 bg-muted/60 text-muted-foreground"
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="size-2.5 rounded-full bg-rose-400/85" />
            <span className="size-2.5 rounded-full bg-amber-400/85" />
            <span className="size-2.5 rounded-full bg-emerald-400/85" />
          </div>
          <span className="truncate font-mono text-xs">
            {activeChapter
              ? `Bước ${activeChapter.code}/07 · ${activeChapter.title}`
              : PRODUCT_TUTORIAL_TITLE}
          </span>
        </div>
        <span className="shrink-0 font-mono text-xs tabular-nums opacity-80">
          {formatTutorialTimestamp(currentTime)} /{" "}
          {formatTutorialTimestamp(duration)}
        </span>
      </div>

      {/* Khung video tự co khít chiều cao còn lại (không bao giờ tràn tạo scroll!) */}
      <div
        className={cn(
          "relative flex w-full items-center justify-center overflow-hidden bg-slate-950",
          isTv
            ? "min-h-0 flex-1"
            : "aspect-video lg:aspect-auto lg:min-h-0 lg:flex-1"
        )}
      >
        <video
          ref={videoRef}
          src={PRODUCT_TUTORIAL_VIDEO_URL}
          poster={PRODUCT_TUTORIAL_POSTER_URL}
          controls
          playsInline
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration)) {
              setDuration(e.currentTarget.duration);
            }
          }}
          className="h-full w-full bg-slate-950 object-contain"
        >
          <track
            kind="subtitles"
            src={PRODUCT_TUTORIAL_VTT_URL}
            srcLang="vi"
            label="Tiếng Việt"
          />
          Trình duyệt của bạn không hỗ trợ phát video MP4.
        </video>
      </div>

      {/* Thanh điều khiển nhanh gọn */}
      <div
        className={cn(
          "flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2",
          isTv
            ? "border-white/10 bg-slate-900/95 text-slate-100"
            : "border-border/70 bg-card text-foreground"
        )}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={isTv ? "secondary" : "default"}
            onClick={togglePlay}
            className="h-8 gap-1.5 px-3 text-xs"
          >
            {isPlaying ? (
              <>
                <Pause className="size-3.5" />
                <span>Tạm dừng</span>
              </>
            ) : (
              <>
                <Play className="size-3.5" />
                <span>{currentTime > 1 ? "Tiếp tục" : "Bắt đầu xem"}</span>
              </>
            )}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => seekBy(-10)}
            className={cn(
              "h-8 gap-1 px-2.5 text-xs",
              isTv &&
                "border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white"
            )}
            title="Lùi lại 10 giây"
          >
            <RotateCcw className="size-3.5" />
            <span>-10s</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => seekBy(10)}
            className={cn(
              "h-8 gap-1 px-2.5 text-xs",
              isTv &&
                "border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white"
            )}
            title="Tua tới 10 giây"
          >
            <RotateCw className="size-3.5" />
            <span>+10s</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "text-xs font-medium",
              isTv ? "text-slate-300" : "text-muted-foreground"
            )}
          >
            Tốc độ:
          </span>
          {TUTORIAL_PLAYBACK_RATES.map((rate) => {
            const active = playbackRate === rate;
            return (
              <button
                key={rate}
                type="button"
                onClick={() => changeRate(rate)}
                className={cn(
                  "rounded-lg px-2 py-1 font-mono text-xs font-semibold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : isTv
                      ? "bg-white/10 text-slate-200 hover:bg-white/20"
                      : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {rate}x
              </button>
            );
          })}
          {!isTv && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={requestVideoFullscreen}
              className="h-8 gap-1 px-2.5 text-xs"
              title="Phóng to toàn màn hình"
            >
              <Maximize2 className="size-3.5" />
              <span className="hidden sm:inline">Toàn màn hình</span>
            </Button>
          )}
          {ctaHref && (
            <Button asChild size="sm" className="h-8 gap-1 px-3 text-xs">
              <Link href={ctaHref}>
                <span>{ctaLabel}</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  // Chế độ chiếu TV: chiếm trọn màn hình không cuộn, video tự co khít + dải 7 nút nhảy bước bên dưới.
  if (isTv) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {videoCard}

        <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {PRODUCT_TUTORIAL_CHAPTERS.map((ch) => {
            const isActive = activeChapter?.index === ch.index;
            const isPast = currentTime >= ch.endSeconds;
            return (
              <button
                key={ch.index}
                type="button"
                onClick={() => jumpToChapter(ch.startSeconds)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-2 text-left transition-all",
                  isActive
                    ? "border-amber-400/80 bg-indigo-500/30 text-white shadow-md ring-1 ring-amber-300/40"
                    : isPast
                      ? "border-emerald-400/30 bg-emerald-500/12 text-emerald-100 hover:bg-emerald-500/20"
                      : "border-white/12 bg-white/6 text-slate-200 hover:border-white/30 hover:bg-white/12"
                )}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold",
                      isActive
                        ? "bg-amber-400 text-slate-950"
                        : isPast
                          ? "bg-emerald-500/30 text-emerald-200"
                          : "bg-white/12 text-slate-200"
                    )}
                  >
                    B{ch.code}
                  </span>
                  <span className="font-mono text-[11px] opacity-75 tabular-nums">
                    {formatTutorialTimestamp(ch.startSeconds)}
                  </span>
                </div>
                <span className="line-clamp-2 text-xs font-semibold leading-snug">
                  {ch.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Chế độ cố định không scroll ở tab Hướng dẫn học viên: 2 cột khớp 100% chiều cao còn lại.
  return (
    <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
      <div className="flex flex-col lg:col-span-8 lg:min-h-0">{videoCard}</div>

      <aside className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs dark:border-white/10 lg:col-span-4 lg:min-h-0">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-muted/40 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <ListVideo className="size-4 text-primary" />
            <h2 className="text-sm font-bold tracking-tight">
              Mục lục 7 bước chi tiết
            </h2>
          </div>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
            05:14
          </span>
        </div>

        <div className="flex flex-1 flex-col divide-y divide-border/60 overflow-y-auto scrollbar-slim lg:min-h-0">
          {PRODUCT_TUTORIAL_CHAPTERS.map((ch) => {
            const isActive = activeChapter?.index === ch.index;
            const isPast = currentTime >= ch.endSeconds;
            return (
              <button
                key={ch.index}
                type="button"
                onClick={() => jumpToChapter(ch.startSeconds)}
                className={cn(
                  "group flex flex-1 items-center gap-2.5 px-3.5 py-2 text-left transition-colors",
                  isActive
                    ? "bg-primary/10 dark:bg-primary/18"
                    : "hover:bg-accent/50"
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : isPast
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-muted text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary"
                  )}
                >
                  {isPast && !isActive ? (
                    <CheckCircle2 className="size-4" />
                  ) : (
                    ch.code
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "truncate text-[13px] font-semibold leading-snug",
                        isActive ? "text-primary" : "text-foreground"
                      )}
                    >
                      {ch.title}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formatTutorialTimestamp(ch.startSeconds)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                    {ch.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
