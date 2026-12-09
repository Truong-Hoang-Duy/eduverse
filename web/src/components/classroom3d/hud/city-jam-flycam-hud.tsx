"use client";

import { Clock, Download, Music, Play, Square, Video, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  JAM_INSTRUMENTS,
  JAM_INSTRUMENT_BY_ID,
  type JamInstrumentId,
  evaluateBreakTimerStatus,
} from "@/lib/classroom3d/jam-flycam-director";

const KEY_BINDINGS = ["A", "S", "D", "F", "G"] as const;

/** 1. Thanh Đàn Hòa Tấu Nổi Gọn Nhẹ (không che không gian 3D để nhìn thấy cả ban nhạc đang biểu diễn!). */
export function JamBandFloatingDock({
  activeInstrument,
  onChangeInstrument,
  onTriggerNote,
  onClose,
}: {
  activeInstrument: JamInstrumentId | null;
  onChangeInstrument: (inst: JamInstrumentId) => void;
  onTriggerNote: (inst: JamInstrumentId, noteIdx: number) => void;
  onClose: () => void;
}) {
  const [autoGroove, setAutoGroove] = useState(false);

  useEffect(() => {
    if (!activeInstrument) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const upper = e.key.toUpperCase();
      const idx = KEY_BINDINGS.indexOf(upper as (typeof KEY_BINDINGS)[number]);
      if (idx >= 0) {
        e.preventDefault();
        e.stopPropagation();
        onTriggerNote(activeInstrument, idx);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [activeInstrument, onTriggerNote]);

  useEffect(() => {
    if (!activeInstrument || !autoGroove) return undefined;
    let step = 0;
    const pattern = [0, 2, 3, 2, 4, 3, 1, 2];
    const timer = window.setInterval(() => {
      onTriggerNote(activeInstrument, pattern[step % pattern.length]);
      step += 1;
    }, 500);
    return () => window.clearInterval(timer);
  }, [activeInstrument, autoGroove, onTriggerNote]);

  if (!activeInstrument) return null;
  const inst = JAM_INSTRUMENT_BY_ID[activeInstrument];

  return (
    <div className="pointer-events-auto fixed bottom-20 left-1/2 z-30 w-[560px] max-w-[95vw] -translate-x-1/2 rounded-2xl border border-amber-400/45 bg-slate-950/92 p-3 text-white shadow-2xl backdrop-blur-md">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-black">
          <Music className="size-4 text-amber-300" />
          <span>
            {inst.emoji} {inst.name} · Hòa Tấu Trực Tiếp 120 BPM
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {JAM_INSTRUMENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeInstrument(item.id)}
              title={item.name}
              className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                item.id === activeInstrument
                  ? "bg-amber-500 text-slate-950"
                  : "bg-white/10 text-slate-200 hover:bg-white/20"
              }`}
            >
              {item.emoji}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setAutoGroove((v) => !v)}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              autoGroove
                ? "bg-emerald-500 text-slate-950"
                : "bg-white/10 text-emerald-300 hover:bg-white/20"
            }`}
          >
            {autoGroove ? <Square className="size-3" /> : <Play className="size-3" />}
            <span>{autoGroove ? "Dừng đệm" : "Đệm tự động"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAutoGroove(false);
              onClose();
            }}
            className="rounded-lg bg-white/10 p-1 text-slate-300 hover:bg-rose-500/30 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {inst.noteLabels.map((label, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onTriggerNote(activeInstrument, idx)}
            className="flex flex-col items-center rounded-xl border border-white/15 bg-gradient-to-b from-white/12 to-white/5 py-2.5 transition hover:border-amber-300 hover:bg-amber-500/20 active:scale-95"
          >
            <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-300">
              Phím {KEY_BINDINGS[idx]}
            </span>
            <span className="mt-1 text-xs font-bold text-white">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** 2. Đồng Hồ Đếm Ngược Giờ Giải Lao Tự Động Khóa Phòng 3D! */
export function BreakTimerBanner({
  breakEndsAt,
  isTeacher,
  onCancelBreak,
}: {
  breakEndsAt: number | null | undefined;
  isTeacher: boolean;
  onCancelBreak?: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!breakEndsAt) return undefined;
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [breakEndsAt]);

  const status = evaluateBreakTimerStatus(breakEndsAt, now);
  if (!status.active) return null;

  return (
    <div
      className={`pointer-events-auto fixed top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-full border px-4 py-1.5 text-xs font-black text-white shadow-xl backdrop-blur-md transition ${
        status.isUrgentLast30s
          ? "animate-pulse border-rose-300 bg-rose-700/92"
          : "border-emerald-300/50 bg-slate-950/88"
      }`}
    >
      <Clock className="size-3.5 text-amber-300" />
      <span>
        ☕ Giờ giải lao Phòng 3D: còn{" "}
        <span className="font-mono text-amber-300">{status.formattedMmSs}</span>
      </span>
      {isTeacher && onCancelBreak && (
        <button
          type="button"
          onClick={onCancelBreak}
          className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold hover:bg-white/25"
        >
          Huỷ hẹn giờ
        </button>
      )}
    </div>
  );
}

/** 3. Banner đang bay Drone Flycam & Modal Xem/Tải Video Kỷ Yếu Flycam (.webm) gửi Zalo! */
export function FlycamTourHudAndModal({
  recordingCaption,
  recordingProgressPct,
  recordedVideoUrl,
  classCode,
  onCloseVideo,
}: {
  recordingCaption: string | null;
  recordingProgressPct: number;
  recordedVideoUrl: string | null;
  classCode: string;
  onCloseVideo: () => void;
}) {
  const handleDownloadVideo = () => {
    if (!recordedVideoUrl) return;
    const a = document.createElement("a");
    a.href = recordedVideoUrl;
    a.download = `flycam-ky-yeu-3d-lop-${classCode}.webm`;
    a.click();
  };

  return (
    <>
      {recordingCaption !== null && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-40 w-[500px] max-w-[92vw] -translate-x-1/2 space-y-1.5 rounded-2xl border border-rose-400/60 bg-slate-950/88 px-5 py-3 text-center text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-center gap-2 text-xs font-black text-rose-300">
            <span className="size-2.5 animate-ping rounded-full bg-rose-500" />
            <span>DRONE FLYCAM ĐANG QUAY VIDEO KỶ YẾU · {recordingProgressPct}%</span>
          </div>
          <div className="text-xs font-semibold text-amber-200">
            {recordingCaption}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-cyan-400 transition-all"
              style={{ width: `${recordingProgressPct}%` }}
            />
          </div>
        </div>
      )}

      {recordedVideoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm"
          onClick={onCloseVideo}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-slate-900 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <Video className="size-5 text-rose-400" />
                <div>
                  <h3 className="text-base font-black">
                    🎥 Video Flycam Kỷ Yếu 3D · Lớp {classCode}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Quay trực tiếp bằng GPU trình duyệt (0 tải server) — Tải về gửi nhóm Zalo phụ huynh!
                  </p>
                </div>
              </div>
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={onCloseVideo}
                className="rounded-full text-slate-300 hover:bg-white/10"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="bg-slate-950 p-3">
              <video
                src={recordedVideoUrl}
                controls
                autoPlay
                loop
                playsInline
                className="max-h-[62dvh] w-full rounded-2xl border border-white/15 object-contain"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-white/10 px-5 py-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={onCloseVideo}
                className="text-slate-300 hover:bg-white/10"
              >
                Đóng
              </Button>
              <Button
                size="sm"
                onClick={handleDownloadVideo}
                className="gap-1.5 bg-gradient-to-r from-rose-600 to-amber-600 font-bold text-white hover:brightness-110"
              >
                <Download className="size-4" />
                Tải Video Flycam (.webm)
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
