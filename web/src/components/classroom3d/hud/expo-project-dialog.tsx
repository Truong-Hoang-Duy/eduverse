"use client";

import { ExternalLink, Gamepad2, Presentation, Sparkles, X } from "lucide-react";
import { useState } from "react";

import { CommentSection } from "@/components/gallery/comment-section";
import { ProjectCard } from "@/components/project-card";
import { Button } from "@/components/ui/button";
import {
  EXPO_OSCAR_CATEGORIES,
  type ExpoOscarCategory,
  type ExpoOscarVoteMap,
  countProjectOscarVotes,
  resolveEmbeddableDemoUrl,
} from "@/lib/classroom3d/pedagogy-upgrades";
import type { ClassroomProjectItem } from "@/lib/classroom3d/types";

/**
 * Popup mở thẳng sản phẩm cuối khóa thật trong Phố Triển lãm 3D:
 * - Tái sử dụng nguyên bản `ProjectCard` + `CommentSection`.
 * - Hỗ trợ **`🎮 Chơi thử Live ngay tại quầy`** (`<iframe sandbox>`) nếu sản phẩm có `demoUrl` nhúng được (Scratch, Web, Game HTML5...).
 * - Hỗ trợ **Bình chọn 3 Huy hiệu Oscar Demo Day** (`🏆 Sáng tạo`, `🎨 Giao diện`, `🧠 Thuật toán`) đồng bộ 0-DB toàn lớp!
 */
export function ExpoProjectDialog({
  project,
  classId,
  currentUserId,
  isTeacher,
  oscarVotes = {},
  onVoteOscar,
  onOpenOscarCeremony,
  onClose,
  onPresentOnStage,
}: {
  project: ClassroomProjectItem | null;
  classId: string;
  currentUserId: string;
  isTeacher: boolean;
  oscarVotes?: ExpoOscarVoteMap;
  onVoteOscar?: (projectId: string, category: ExpoOscarCategory) => void;
  onOpenOscarCeremony?: () => void;
  onClose: () => void;
  onPresentOnStage?: (project: ClassroomProjectItem) => void;
}) {
  const [livePlayOpen, setLivePlayOpen] = useState(false);

  if (!project) return null;

  const embedUrl = resolveEmbeddableDemoUrl(project.demo_url);
  const voteCounts = countProjectOscarVotes(oscarVotes, project.id);
  const myVotes = oscarVotes[currentUserId] ?? {};

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border bg-background text-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold sm:text-lg">{project.name}</h2>
            <p className="text-xs text-muted-foreground">
              Tác giả: {project.authorName} · Gian trưng bày Triển lãm 3D
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {embedUrl && (
              <Button
                size="sm"
                onClick={() => setLivePlayOpen((v) => !v)}
                className="gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white"
              >
                <Gamepad2 className="size-3.5" />
                {livePlayOpen ? "Ẩn khung chơi thử" : "🎮 Chơi thử ngay tại quầy"}
              </Button>
            )}
            {isTeacher && onPresentOnStage && (
              <Button
                size="sm"
                onClick={() => {
                  onPresentOnStage(project);
                  onClose();
                }}
                className="gap-1.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white"
              >
                <Presentation className="size-3.5" />
                Chiếu lên Sân khấu Demo Day
              </Button>
            )}
            <Button
              size="icon-sm"
              variant="outline"
              onClick={onClose}
              className="rounded-full"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Thanh Dán Huy Hiệu Bình Chọn Oscar Demo Day (0-DB Realtime) */}
          {onVoteOscar && (
            <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/10 via-fuchsia-500/10 to-cyan-500/10 p-3.5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Sparkles className="size-4 text-amber-500" />
                  <span>
                    Bình chọn Huy hiệu Oscar Demo Day ({voteCounts.total} phiếu)
                  </span>
                </div>
                {onOpenOscarCeremony && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOscarCeremony();
                    }}
                    className="rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-700 transition hover:bg-amber-500/30 dark:text-amber-200"
                  >
                    🏆 Xem Bảng Vàng Oscar Lớp
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {EXPO_OSCAR_CATEGORIES.map((cat) => {
                  const votedHere = myVotes[cat.id] === project.id;
                  const count = voteCounts[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onVoteOscar(project.id, cat.id)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all ${
                        votedHere
                          ? "border-amber-400 bg-amber-500/25 ring-2 ring-amber-400/40"
                          : "border-border/80 bg-background/80 hover:bg-accent"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="text-base">{cat.emoji}</span>
                        <span>{cat.shortLabel}</span>
                      </span>
                      <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-[11px] font-black">
                        {votedHere ? `✓ ${count}` : count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Máy Thùng Arcade / Khung Chơi Thử Live Sản Phẩm Ngay Tại Quầy */}
          {livePlayOpen && embedUrl && (
            <div className="overflow-hidden rounded-2xl border-2 border-teal-500/50 bg-slate-950 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 bg-slate-900 px-4 py-2 text-xs text-white">
                <span className="font-bold text-teal-300">
                  🕹️ TRẠM CHƠI THỬ TRỰC TIẾP · {project.name}
                </span>
                <a
                  href={project.demo_url ?? embedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-white/20"
                >
                  <ExternalLink className="size-3" />
                  Mở toàn màn hình
                </a>
              </div>
              <iframe
                title={`Demo ${project.name}`}
                src={embedUrl}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                referrerPolicy="no-referrer"
                className="h-[420px] w-full border-0 bg-white"
              />
            </div>
          )}

          <ProjectCard project={project} hideHeading twoColumn />
          <div className="border-t border-border/80 pt-4">
            <CommentSection
              projectId={project.id}
              classId={classId}
              comments={project.comments}
              currentUserId={currentUserId}
              canModerate={isTeacher}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
