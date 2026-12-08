"use client";

import { Presentation, X } from "lucide-react";

import { CommentSection } from "@/components/gallery/comment-section";
import { ProjectCard } from "@/components/project-card";
import { Button } from "@/components/ui/button";
import type { ClassroomProjectItem } from "@/lib/classroom3d/types";

/**
 * Popup mở thẳng sản phẩm cuối khóa thật (tái sử dụng nguyên bản ProjectCard + CommentSection)
 * khi đi tới gian trưng bày trong Hành lang Triển lãm 3D (Phase 4).
 */
export function ExpoProjectDialog({
  project,
  classId,
  currentUserId,
  isTeacher,
  onClose,
  onPresentOnStage,
}: {
  project: ClassroomProjectItem | null;
  classId: string;
  currentUserId: string;
  isTeacher: boolean;
  onClose: () => void;
  onPresentOnStage?: (project: ClassroomProjectItem) => void;
}) {
  if (!project) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border bg-background text-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold sm:text-lg">{project.name}</h2>
            <p className="text-xs text-muted-foreground">
              Tác giả: {project.authorName} · Hành lang Triển lãm Sản phẩm 3D
            </p>
          </div>
          <div className="flex items-center gap-2">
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
