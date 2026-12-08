"use client";

import { Download, Eraser, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { drawWhiteboardCanvas } from "@/components/classroom3d/canvas-textures";
import type { WhiteboardStroke } from "@/lib/classroom3d/types";

const COLORS = [
  "#1E293B",
  "#4F46E5",
  "#EF4444",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#0EA5E9",
];

/**
 * Bảng trắng tương tác dùng chung 3D (Phase 6 Shared Whiteboard):
 * Vẽ sơ đồ hoặc ký tên kỷ niệm buổi 14 — đồng bộ realtime lên tường 3D và xuất ảnh PNG.
 */
export function WhiteboardDialog({
  open,
  classCode,
  currentUserId,
  isTeacher,
  strokes,
  onAddStroke,
  onClear,
  onClose,
}: {
  open: boolean;
  classCode: string;
  currentUserId: string;
  isTeacher: boolean;
  strokes: WhiteboardStroke[];
  onAddStroke: (stroke: WhiteboardStroke) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(COLORS[1]);
  const [width, setWidth] = useState(5);
  const [isEraser, setIsEraser] = useState(false);
  const drawingPointsRef = useRef<[number, number][] | null>(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    drawWhiteboardCanvas(canvasRef.current, strokes, classCode);
  }, [classCode, open, strokes]);

  if (!open) return null;

  const getRelativePoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    ];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingPointsRef.current = [getRelativePoint(e)];
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingPointsRef.current || !canvasRef.current) return;
    const pt = getRelativePoint(e);
    drawingPointsRef.current.push(pt);
    const previewStroke: WhiteboardStroke = {
      id: "preview",
      color: isEraser ? "#F8FAFC" : color,
      width: isEraser ? 22 : width,
      points: drawingPointsRef.current,
      authorId: currentUserId,
    };
    drawWhiteboardCanvas(canvasRef.current, [...strokes, previewStroke], classCode);
  };

  const handlePointerUp = () => {
    const pts = drawingPointsRef.current;
    drawingPointsRef.current = null;
    if (!pts || pts.length < 2) return;
    // Giảm mẫu nhẹ để gói tin realtime nhỏ gọn
    const sampled = pts.filter(
      (_, i) => i === 0 || i === pts.length - 1 || i % 2 === 0
    );
    onAddStroke({
      id: `${currentUserId}-${Date.now()}`,
      color: isEraser ? "#F8FAFC" : color,
      width: isEraser ? 22 : width,
      points: sampled,
      authorId: currentUserId,
    });
  };

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `bang-trang-lop-${classCode}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
    >
      <div className="flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3">
          <div>
            <h2 className="text-base font-bold">✏️ Bảng Trắng Tương tác 3D · Lớp {classCode}</h2>
            <p className="text-xs text-slate-400">
              Mọi nét vẽ được đồng bộ trực tiếp lên bảng tường trong phòng 3D của cả lớp
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleDownloadPng}
              className="gap-1.5 border-white/20 bg-white/5 text-white hover:bg-white/15"
            >
              <Download className="size-3.5" />
              Xuất PNG
            </Button>
            {isTeacher && (
              <Button
                size="sm"
                variant="outline"
                onClick={onClear}
                className="gap-1.5 border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/30"
              >
                <Trash2 className="size-3.5" />
                Xóa bảng
              </Button>
            )}
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={onClose}
              className="rounded-full text-slate-300 hover:bg-white/10"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Thanh công cụ màu & nét bút */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-950/50 px-5 py-2.5">
          <div className="flex items-center gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  setIsEraser(false);
                }}
                className={`size-7 rounded-full border-2 transition-transform ${
                  !isEraser && color === c
                    ? "scale-110 border-white ring-2 ring-indigo-400"
                    : "border-white/25"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
            <button
              type="button"
              onClick={() => setIsEraser((v) => !v)}
              className={`ml-1 inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold ${
                isEraser
                  ? "border-indigo-400 bg-indigo-500/30 text-white"
                  : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Eraser className="size-3.5" />
              Tẩy
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span>Cỡ bút:</span>
            {[3, 6, 11].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWidth(w)}
                className={`rounded-lg px-2 py-0.5 font-semibold ${
                  width === w ? "bg-indigo-600 text-white" : "bg-white/10 text-slate-300"
                }`}
              >
                {w === 3 ? "Mảnh" : w === 6 ? "Vừa" : "Đậm"}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-950 p-3">
          <canvas
            ref={canvasRef}
            width={1024}
            height={576}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="aspect-video w-full cursor-crosshair touch-none rounded-2xl border border-white/15 bg-slate-50 shadow-inner"
          />
        </div>
      </div>
    </div>
  );
}
