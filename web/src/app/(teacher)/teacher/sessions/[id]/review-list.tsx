"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { academicLevelLabel } from "@/lib/academic-levels";
import {
  generateAiReview,
  generateFinalPresentationReview,
  type PriorReviewHistoryItem,
  saveReview,
} from "@/lib/actions/reviews";
import {
  buildReviewSaveFormData,
  resolveBatchStudentInputs,
  shouldStopBatchOnError,
} from "@/lib/batch-review";
import {
  buildCoreClarificationQuestions,
  formatClarificationsForAi,
  readClarificationStateFromStorage,
} from "@/lib/review-clarifications";
import {
  collectSessionReviewDrafts,
  mergeFinalEvaluationNote,
} from "@/lib/review-drafts";
import type { FinalPresentationEvaluation } from "@/lib/presentation-evaluation";
import type { SpckProjectSnapshot } from "@/lib/spck-project-audit";
import { withSubstituteTeachingContext } from "@/lib/substitute-classes";
import type { ActionResult } from "@/lib/types";
import {
  buildLmsStudentPayload,
  type LmsStudentReviewPayload,
  pushToLmsBridge,
  readCachedGradingSummaryFromStorage,
  readCachedRubricFromStorage,
} from "@/lib/lms-bridge";
import { cn } from "@/lib/utils";

import { LmsInstallDialog } from "./lms-install-dialog";
import {
  type CopySource,
  ReviewEditor,
  type ReviewOptionItem,
} from "./review-editor";
import {
  type ExistingReview,
  isHandled,
  type PriorSelection,
  reviewSignature,
} from "./review-status";

type StatusFilter = "all" | "done" | "pending";

export interface StudentForReview {
  id: string;
  full_name: string;
  /** Xếp loại học lực CỦA LỚP NÀY, tích 1 lần ở bảng "Danh sách học viên" —
   *  chỉ đọc ở đây, không sửa được trong trang buổi học nữa. */
  academic_level: string | null;
}

/** Danh sách nhận xét từng học viên trong buổi + bộ lọc theo trạng thái + thanh tiến độ trực quan. */
export function ReviewList({
  sessionId,
  sessionNumber,
  sessionTitle,
  sessionContent,
  sessionContext,
  isPeriodicTest,
  isProjectPeriod,
  isFinalPresentation,
  isFinalSession,
  classCode,
  courseName,
  students,
  options,
  reviewByStudentId,
  priorCommentsByStudentId,
  priorSelectionsByStudentId,
  allPriorReviewsByStudentId,
  projectsByStudentId,
  saveAction,
  extraHiddenFields,
  onAcademicLevelChange,
  isSubstituteTeaching,
}: {
  sessionId: string;
  sessionNumber?: number;
  sessionTitle: string;
  sessionContent: string;
  sessionContext: string;
  isPeriodicTest: boolean;
  isProjectPeriod: boolean;
  isFinalPresentation?: boolean;
  isFinalSession?: boolean;
  classCode?: string;
  courseName?: string;
  students: StudentForReview[];
  options: ReviewOptionItem[];
  reviewByStudentId: Map<string, ExistingReview>;
  priorCommentsByStudentId: Map<string, string[]>;
  priorSelectionsByStudentId: Map<string, PriorSelection[]>;
  allPriorReviewsByStudentId?: Map<string, PriorReviewHistoryItem[]>;
  projectsByStudentId?: Map<string, SpckProjectSnapshot>;
  saveAction?: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  extraHiddenFields?: Record<string, string>;
  onAcademicLevelChange?: (studentId: string, level: string | null) => Promise<void>;
  isSubstituteTeaching?: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusFilter>("all");
  const [lmsSending, setLmsSending] = useState(false);
  const [lmsNotice, setLmsNotice] = useState("");
  const [lmsInstallOpen, setLmsInstallOpen] = useState(false);
  const [batchConfirmOpen, setBatchConfirmOpen] = useState(false);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    done: number;
    total: number;
    currentName: string;
  } | null>(null);
  const [batchNotice, setBatchNotice] = useState<{
    tone: "ok" | "warn";
    text: string;
  } | null>(null);
  const cancelBatchRef = useRef(false);

  const totalCount = students.length;
  const doneCount = students.filter((s) =>
    isHandled(reviewByStudentId.get(s.id) ?? null)
  ).length;
  const pendingCount = totalCount - doneCount;
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const presentStudents = students.filter(
    (s) => !reviewByStudentId.get(s.id)?.is_absent
  );
  const absentCount = totalCount - presentStudents.length;
  const pendingPresentStudents = presentStudents.filter(
    (s) => !isHandled(reviewByStudentId.get(s.id) ?? null)
  );
  const hasFinalEvaluation =
    Boolean(isFinalPresentation) || Boolean(isPeriodicTest);
  const isExam = Boolean(isPeriodicTest && !isFinalPresentation);
  const isPeriodicExam = Boolean(
    isPeriodicTest && !isFinalSession && !isFinalPresentation
  );

  // Map số thứ tự cố định theo danh sách lớp
  const studentIndexMap = new Map<string, number>();
  students.forEach((s, idx) => {
    studentIndexMap.set(s.id, idx + 1);
  });

  const filtered = students.filter((student) => {
    if (status === "all") return true;
    const done = isHandled(reviewByStudentId.get(student.id) ?? null);
    return status === "done" ? done : !done;
  });

  // Ứng viên "bạn cùng buổi": em KHÁC đã lưu điểm mạnh/cải thiện (không vắng).
  const classmateCandidates = students
    .map((student) => {
      const review = reviewByStudentId.get(student.id);
      return review &&
        !review.is_absent &&
        (review.strengths.length > 0 || review.improvements.length > 0)
        ? {
            id: student.id,
            name: student.full_name,
            strengths: review.strengths,
            improvements: review.improvements,
          }
        : null;
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  /** Nguồn copy cho một em: bạn cùng buổi (trừ chính em) + buổi trước của em. */
  function copySourcesFor(studentId: string): CopySource[] {
    const mates: CopySource[] = classmateCandidates
      .filter((c) => c.id !== studentId)
      .map((c) => ({
        key: `mate:${c.id}`,
        group: "👥 Bạn cùng buổi",
        label: c.name,
        strengths: c.strengths,
        improvements: c.improvements,
      }));
    const priors: CopySource[] = (
      priorSelectionsByStudentId.get(studentId) ?? []
    ).map((p) => ({
      key: `prior:${p.sessionNumber}`,
      group: "📅 Buổi trước của em",
      label: `Buổi ${p.sessionNumber} (${p.strengths.length}+${p.improvements.length})`,
      strengths: p.strengths,
      improvements: p.improvements,
    }));
    return [...mates, ...priors];
  }

  function handleExpandAll(open: boolean) {
    const detailsEls = document.querySelectorAll<HTMLDetailsElement>("details.review-editor-item");
    detailsEls.forEach((el) => {
      el.open = open;
    });
  }

  async function handlePushClassToLms() {
    setLmsNotice("");
    const includeDemoScore = Boolean(isFinalPresentation);
    const sessionFormat = isFinalPresentation
      ? "final_presentation"
      : isPeriodicTest
        ? "periodic_test"
        : isProjectPeriod
          ? "project_period"
          : "standard";

    const payloads: LmsStudentReviewPayload[] = [];
    for (const student of students) {
      const review = reviewByStudentId.get(student.id);
      if (review?.is_absent) continue;
      const cachedEval =
        isPeriodicTest || isFinalPresentation
          ? (readCachedRubricFromStorage(sessionId, student.id) ??
            review?.final_evaluation ??
            null)
          : null;
      const cachedGrading =
        isPeriodicTest || isFinalPresentation
          ? mergeFinalEvaluationNote(
              readCachedGradingSummaryFromStorage(sessionId, student.id).trim() ||
                (review?.grading_summary ?? "").trim(),
              review?.student_note
            )
          : "";
      const item = buildLmsStudentPayload({
        studentName: student.full_name,
        isAbsent: review?.is_absent,
        comment: review?.ai_generated_comment ?? null,
        gradingSummary: cachedGrading,
        evaluation: cachedEval,
        includeDemoScore,
      });
      if (item) payloads.push(item);
    }

    if (payloads.length === 0) {
      setLmsNotice("Chưa có nhận xét nào đã lưu để gửi sang LMS.");
      return;
    }

    setLmsSending(true);
    const res = await pushToLmsBridge(
      {
        classCode: classCode ?? "",
        courseName: courseName ?? "",
        sessionId,
        sessionNumber: sessionNumber ?? null,
        sessionTitle,
        sessionFormat,
        students: payloads,
      },
      { replaceAll: true, focusLmsTab: true }
    );
    setLmsSending(false);

    if (!res.installed) {
      setLmsInstallOpen(true);
      return;
    }

    if (!res.ok) {
      setLmsNotice(res.error || "Không gửi được sang MindX LMS.");
      return;
    }

    setLmsNotice(
      res.focusedTab
        ? `✓ Đã gửi ${res.count} em sang tab MindX LMS!`
        : `✓ Đã gửi ${res.count} em vào hàng đợi LMS — hãy chuyển sang tab MindX LMS để điền.`
    );
    setTimeout(() => setLmsNotice(""), 5000);
  }

  async function runBatchRegenerate(targets: StudentForReview[]) {
    setBatchConfirmOpen(false);
    if (targets.length === 0 || batchRunning) return;

    cancelBatchRef.current = false;
    setBatchRunning(true);
    setBatchNotice(null);

    const draftsMap =
      typeof window !== "undefined"
        ? collectSessionReviewDrafts(sessionId, window.localStorage)
        : {};
    const effectiveSaveAction = saveAction ?? saveReview;
    const effectiveContext = withSubstituteTeachingContext(
      sessionContext,
      isSubstituteTeaching
    );

    let succeeded = 0;
    const failedNames: string[] = [];
    let stopReason = "";

    for (let i = 0; i < targets.length; i++) {
      if (cancelBatchRef.current) {
        stopReason = "Đã dừng theo yêu cầu của thầy.";
        break;
      }

      const student = targets[i];
      setBatchProgress({
        done: i,
        total: targets.length,
        currentName: student.full_name,
      });

      const saved = reviewByStudentId.get(student.id) ?? null;
      const draft = draftsMap[student.id];
      const inputs = resolveBatchStudentInputs({
        saved,
        draft,
        isProjectPeriod,
        hasFinalEvaluation,
      });
      const proj = projectsByStudentId?.get(student.id) ?? null;
      const level = academicLevelLabel(student.academic_level) ?? undefined;

      try {
        let generatedComment = "";
        let aiErrorMsg: string | undefined;
        let generatedEvaluation: FinalPresentationEvaluation | undefined;

        if (hasFinalEvaluation) {
          const gradingSummary =
            inputs.gradingSummary ||
            readCachedGradingSummaryFromStorage(sessionId, student.id).trim();
          const savedClarify = readClarificationStateFromStorage(
            sessionId,
            student.id
          );
          const priorForStudent =
            allPriorReviewsByStudentId?.get(student.id) ?? [];
          const teacherClarifications = savedClarify
            ? formatClarificationsForAi({
                coreQuestions: buildCoreClarificationQuestions({
                  isFinalPresentation: Boolean(isFinalPresentation),
                  sessionNumber,
                  academicLevel: student.academic_level,
                  selectedObservations: [
                    ...inputs.saveStrengths,
                    ...inputs.saveImprovements,
                  ],
                  gradingSummary,
                  project: proj,
                  priorReviews: priorForStudent,
                }),
                answers: savedClarify.answers,
              })
            : [];
          const res = await generateFinalPresentationReview({
            studentName: student.full_name,
            classCode: classCode ?? "",
            courseName: courseName ?? "",
            academicLevel: level,
            projectName: isFinalPresentation ? proj?.name : undefined,
            projectDescription: isFinalPresentation
              ? (proj?.description ?? undefined)
              : undefined,
            projectFeatures: isFinalPresentation
              ? (proj?.features ?? undefined)
              : undefined,
            projectRepoUrl: isFinalPresentation
              ? (proj?.repo_url ?? undefined)
              : undefined,
            projectDemoUrl: isFinalPresentation
              ? (proj?.demo_url ?? undefined)
              : undefined,
            projectExtraNotes: isFinalPresentation
              ? (proj?.extra_notes ?? undefined)
              : undefined,
            projectImageCount: isFinalPresentation
              ? (proj?.image_urls?.length ?? 0)
              : undefined,
            presentationNotes: inputs.presentationNotes || undefined,
            gradingSummary: gradingSummary || undefined,
            priorReviews: priorForStudent,
            currentStrengths: [],
            currentImprovements: [],
            isExam,
            isPeriodicExam,
            sessionNumber,
            sessionTitle,
            sessionContent,
            sessionContext: effectiveContext,
            teacherClarifications,
          });
          aiErrorMsg = res.error;
          if (res.evaluation?.comment) {
            generatedComment = res.evaluation.comment;
            generatedEvaluation = res.evaluation;
            if (typeof window !== "undefined") {
              try {
                window.localStorage.setItem(
                  `eduverse_rubric_${sessionId}_${student.id}`,
                  JSON.stringify(res.evaluation)
                );
              } catch {}
            }
          }
        } else {
          const res = await generateAiReview({
            studentName: student.full_name,
            sessionTitle,
            sessionContent,
            strengths: isProjectPeriod ? [] : inputs.saveStrengths,
            improvements: isProjectPeriod ? [] : inputs.saveImprovements,
            courseName: courseName || undefined,
            sessionNumber,
            projectName: proj?.name,
            projectDescription: proj?.description ?? undefined,
            projectFeatures: proj?.features ?? undefined,
            projectRepoUrl: proj?.repo_url ?? undefined,
            projectDemoUrl: proj?.demo_url ?? undefined,
            projectExtraNotes: proj?.extra_notes ?? undefined,
            projectImageCount: proj?.image_urls?.length ?? 0,
            sessionContext: effectiveContext,
            studentNote: inputs.studentNote || undefined,
            isPeriodicTest,
            isProjectPeriod,
            projectProgressNotes: isProjectPeriod
              ? inputs.projectProgressNotes
              : undefined,
            previousComment: undefined,
            priorComments: priorCommentsByStudentId.get(student.id) ?? [],
            academicLevel: level,
          });
          aiErrorMsg = res.error;
          generatedComment = res.comment?.trim() ?? "";
        }

        if (aiErrorMsg || !generatedComment) {
          const reason = aiErrorMsg || "AI không trả về nội dung nhận xét.";
          failedNames.push(student.full_name);
          if (shouldStopBatchOnError(reason)) {
            stopReason = reason;
            break;
          }
          continue;
        }

        const fd = buildReviewSaveFormData({
          sessionId,
          studentId: student.id,
          strengths: inputs.saveStrengths,
          improvements: inputs.saveImprovements,
          studentNote: inputs.studentNote,
          gradingSummary: hasFinalEvaluation ? inputs.gradingSummary : undefined,
          aiComment: generatedComment,
          finalEvaluation: generatedEvaluation,
          extraHiddenFields,
        });
        const saveRes = await effectiveSaveAction({}, fd);
        if (saveRes?.error) {
          failedNames.push(student.full_name);
          if (shouldStopBatchOnError(saveRes.error)) {
            stopReason = saveRes.error;
            break;
          }
          continue;
        }

        succeeded += 1;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Lỗi kết nối máy chủ AI.";
        failedNames.push(student.full_name);
        if (shouldStopBatchOnError(msg)) {
          stopReason = msg;
          break;
        }
      }
    }

    setBatchProgress(null);
    setBatchRunning(false);
    router.refresh();

    if (succeeded === targets.length && failedNames.length === 0 && !stopReason) {
      setBatchNotice({
        tone: "ok",
        text: `✓ Đã nhận xét lại và lưu thành công ${succeeded}/${targets.length} học viên!`,
      });
    } else {
      const parts: string[] = [
        `Đã nhận xét lại ${succeeded}/${targets.length} học viên`,
      ];
      if (stopReason) {
        parts.push(stopReason);
      } else if (failedNames.length > 0) {
        parts.push(`Chưa tạo được cho: ${failedNames.join(", ")}`);
      }
      setBatchNotice({
        tone: "warn",
        text: `${parts.join(" — ")}.`,
      });
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar thông minh: Thống kê tiến độ + Tabs lọc 1 chạm + Thao tác Bung/Thu gọn */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/40 p-3 sm:px-4 border border-slate-300 dark:border-slate-700 shadow-2xs">
        {/* Khối tiến độ */}
        <div className="flex items-center gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">
                Tiến độ nhận xét:
              </span>
              <span className="text-xs font-bold text-primary">
                {doneCount}/{totalCount} học viên ({percent}%)
              </span>
              {percent === 100 && totalCount > 0 && (
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                  ✓ Hoàn thành
                </span>
              )}
            </div>
            {/* Thanh Progress Bar trực quan */}
            <div className="h-1.5 w-32 sm:w-44 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Bộ lọc Tabs Pills 1 chạm */}
          <div className="flex items-center gap-1 bg-background/90 dark:bg-background/40 p-1 rounded-lg border border-slate-300 dark:border-slate-700 shadow-2xs">
            <button
              type="button"
              onClick={() => setStatus("all")}
              className={cn(
                "px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer select-none",
                status === "all"
                  ? "bg-primary text-primary-foreground font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              Tất cả ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setStatus("done")}
              className={cn(
                "px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer flex items-center gap-1 select-none",
                status === "done"
                  ? "bg-emerald-600 text-white font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <span>✓</span> Đã xong ({doneCount})
            </button>
            <button
              type="button"
              onClick={() => setStatus("pending")}
              className={cn(
                "px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer flex items-center gap-1 select-none",
                status === "pending"
                  ? "bg-amber-600 text-white font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              )}
            >
              <span>⏳</span> Chưa xong ({pendingCount})
            </button>
          </div>

          {/* Thao tác Nhận xét lại tất cả, Gửi LMS, Bung / Thu gọn */}
          <div className="flex flex-wrap items-center gap-1.5 border-l border-border/50 pl-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={batchRunning || lmsSending || presentStudents.length === 0}
              onClick={() => setBatchConfirmOpen(true)}
              className="h-7 px-2.5 text-xs font-semibold border-violet-500/40 bg-violet-500/10 text-violet-700 hover:bg-violet-500/20 hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200 cursor-pointer"
              title="Dùng AI viết lại và tự động lưu nhận xét cho toàn bộ học viên có mặt trong buổi này"
            >
              {batchRunning && batchProgress
                ? `⏳ Đang nhận xét ${batchProgress.done + 1}/${batchProgress.total}...`
                : "✨ Nhận xét lại tất cả"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={lmsSending || batchRunning}
              onClick={handlePushClassToLms}
              className="h-7 px-2.5 text-xs font-semibold border-indigo-500/40 bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200 cursor-pointer"
              title="Đưa toàn bộ nhận xét đã tạo của lớp sang giao diện MindX LMS (bạn sẽ soát lại và tự bấm Save)"
            >
              {lmsSending ? "⏳ Đang gửi..." : "🚀 Gửi cả lớp sang LMS"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleExpandAll(true)}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              title="Bung mở tất cả thẻ nhận xét"
            >
              📂 Mở hết
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleExpandAll(false)}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              title="Thu gọn tất cả thẻ nhận xét"
            >
              📁 Thu gọn
            </Button>
          </div>
        </div>
      </div>

      {batchRunning && batchProgress && (
        <div className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-3.5 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-violet-800 dark:text-violet-200">
              ✨ Đang tạo và lưu nhận xét ({batchProgress.done + 1}/{batchProgress.total}):{" "}
              <span className="underline decoration-violet-400/60 underline-offset-2">
                {batchProgress.currentName}
              </span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                cancelBatchRef.current = true;
              }}
              className="h-6 px-2 text-[11px] border-violet-500/40 text-violet-800 dark:text-violet-200 hover:bg-violet-500/20 cursor-pointer"
            >
              ⏹ Dừng sau em này
            </Button>
          </div>
          <div className="h-1.5 w-full rounded-full bg-violet-500/20 overflow-hidden">
            <div
              className="h-full bg-violet-600 dark:bg-violet-400 transition-all duration-300 rounded-full"
              style={{
                width: `${Math.max(
                  6,
                  Math.round(
                    ((batchProgress.done + 0.5) / batchProgress.total) * 100
                  )
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {batchNotice && !batchRunning && (
        <div
          className={cn(
            "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
            batchNotice.tone === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
          )}
        >
          <span>{batchNotice.text}</span>
          <button
            type="button"
            onClick={() => setBatchNotice(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer px-1"
            aria-label="Đóng thông báo"
          >
            ✕
          </button>
        </div>
      )}

      {lmsNotice && (
        <div
          className={cn(
            "rounded-lg border px-3 py-2 text-xs font-medium",
            lmsNotice.startsWith("✓")
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
          )}
        >
          {lmsNotice}
        </div>
      )}

      <Dialog open={batchConfirmOpen} onOpenChange={setBatchConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>✨ Nhận xét lại tất cả học viên</DialogTitle>
            <DialogDescription>
              AI sẽ viết lại lần lượt từng học viên dựa trên tích chọn, ghi chú riêng
              và thông tin sản phẩm mới nhất rồi tự động lưu vào hệ thống.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground space-y-1">
            <p>
              • Phạm vi:{" "}
              <strong className="text-foreground">
                {presentStudents.length} học viên có mặt
              </strong>
              {absentCount > 0 && ` (tự động bỏ qua ${absentCount} em vắng)`}.
            </p>
            <p>
              • Nhận xét cũ của các em được chọn sẽ thay bằng bản mới; tự động dừng nếu gặp lỗi hết lượt AI để tránh lãng phí.
            </p>
          </div>
          <DialogFooter className="flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBatchConfirmOpen(false)}
              className="cursor-pointer"
            >
              Hủy
            </Button>
            {pendingPresentStudents.length > 0 &&
              pendingPresentStudents.length < presentStudents.length && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => runBatchRegenerate(pendingPresentStudents)}
                  className="cursor-pointer"
                >
                  Chỉ {pendingPresentStudents.length} em chưa xong
                </Button>
              )}
            <Button
              type="button"
              onClick={() => runBatchRegenerate(presentStudents)}
              className="cursor-pointer"
            >
              ✨ Nhận xét lại tất cả ({presentStudents.length} em)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <LmsInstallDialog
        open={lmsInstallOpen}
        onOpenChange={setLmsInstallOpen}
      />

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground bg-muted/10">
          Không có học viên nào khớp bộ lọc &ldquo;
          {status === "done"
            ? "Đã hoàn thành"
            : status === "pending"
            ? "Chưa hoàn thành"
            : "Tất cả"}
          &rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((student) => {
            const studentIndex = studentIndexMap.get(student.id) ?? 1;
            return (
              <ReviewEditor
                // Chữ ký dữ liệu đã lưu nằm trong key — xem `reviewSignature`.
                key={`${student.id}:${reviewSignature(
                  reviewByStudentId.get(student.id) ?? null
                )}`}
                index={studentIndex}
                sessionId={sessionId}
                sessionNumber={sessionNumber}
                sessionTitle={sessionTitle}
                sessionContent={sessionContent}
                sessionContext={sessionContext}
                isPeriodicTest={isPeriodicTest}
                isProjectPeriod={isProjectPeriod}
                isFinalPresentation={isFinalPresentation}
                isFinalSession={isFinalSession}
                classCode={classCode}
                courseName={courseName}
                project={projectsByStudentId?.get(student.id) ?? null}
                allPriorReviews={allPriorReviewsByStudentId?.get(student.id) ?? []}
                studentId={student.id}
                studentName={student.full_name}
                academicLevel={student.academic_level}
                options={options}
                existing={reviewByStudentId.get(student.id) ?? null}
                priorComments={priorCommentsByStudentId.get(student.id) ?? []}
                copySources={copySourcesFor(student.id)}
                saveAction={saveAction}
                extraHiddenFields={extraHiddenFields}
                onAcademicLevelChange={onAcademicLevelChange}
                isSubstituteTeaching={isSubstituteTeaching}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
