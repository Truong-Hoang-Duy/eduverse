"use client";

import { Send, Sparkles, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  extractZipForGrading,
  gradeFiles,
  type GradeInputFile,
  type GradingMode,
} from "@/lib/actions/grading";
import { isCheckpointAssignment } from "@/lib/assignment-utils";
import {
  hasFileExtension,
  looksEncrypted,
  unsupportedSubmissionReason,
  withSniffedExtension,
} from "@/lib/file-check";
import {
  cleanSubmissionAttachmentName,
  clearLmsBatchDraftFromLocalStorage,
  clearLmsHomeworkIncomingBatch,
  clearLmsHomeworkResultsFromBridge,
  formatGradeForLmsSubmission,
  formatTargetTaskBadge,
  inferLmsTargetTask,
  LMS_REDO_SCORE_THRESHOLD,
  LMS_TASK_SCOPE_OPTIONS,
  matchLmsHomeworkAssignment,
  pushLmsHomeworkResultsToBridge,
  readLmsBatchDraftFromLocalStorage,
  readLmsHomeworkBatchFromBridge,
  saveLmsBatchDraftToLocalStorage,
  syncAssignmentCatalogToLmsBridge,
  syncLmsNoteForScoreThreshold,
  type LmsBatchHomeworkPayload,
  type LmsHomeworkFetchedFile,
  type LmsHomeworkGradePayload,
  type LmsHomeworkLocalDraft,
  type LmsHomeworkLocalDraftRow,
} from "@/lib/lms-homework-bridge";
import { GRADING_BUDGET } from "@/lib/submission-files";

import type { AssignmentChoice, CourseChoice } from "./grading-tool";
import { ViewSpecDialog } from "./view-spec-dialog";

interface SingleGradeWorkerRequest {
  assignmentId?: string;
  mode?: GradingMode;
  targetTask?: string;
  taskTitle?: string;
  totalTasks?: number;
  files?: LmsHomeworkFetchedFile[];
  autoMatch?: {
    classCode?: string;
    courseName?: string;
    courseShortName?: string;
    sessionNumber?: number | null;
    taskTitle?: string;
    totalTasks?: number;
  };
}

function base64HeadBytes(b64: string, maxChars = 768): Uint8Array {
  const slice = b64.slice(0, maxChars);
  const aligned = slice.slice(0, slice.length - (slice.length % 4));
  if (!aligned) return new Uint8Array(0);
  try {
    const bin = window.atob(aligned);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  } catch {
    return new Uint8Array(0);
  }
}

/**
 * Chuẩn bị danh sách file bài làm trong RAM để gửi sang `gradeFiles`:
 * - Kiểm tra đuôi file bị chặn (.rar, .7z, .doc...) và dấu hiệu mã hóa DLP.
 * - Nếu là file `.zip` -> tự động giải nén trong RAM qua `extractZipForGrading`.
 */
async function unpackFetchedFilesInRam(
  rawFiles: LmsHomeworkFetchedFile[]
): Promise<{ files?: GradeInputFile[]; error?: string }> {
  if (rawFiles.length === 0) {
    return { error: "Không có file bài nộp nào để chấm." };
  }

  const unpacked: GradeInputFile[] = [];

  for (const item of rawFiles) {
    const rawName = cleanSubmissionAttachmentName(item.name);
    const cleanName = hasFileExtension(rawName)
      ? rawName
      : withSniffedExtension(
          rawName,
          item.mimeType || "",
          base64HeadBytes(item.contentB64, Infinity)
        );
    const blockedReason = unsupportedSubmissionReason(cleanName);
    if (blockedReason) {
      return { error: blockedReason };
    }

    const head = base64HeadBytes(item.contentB64);
    if (head.length > 0 && looksEncrypted(head)) {
      return {
        error: `File "${cleanName}" của học viên đang bị phần mềm bảo mật (DLP) mã hóa từ lúc học viên nộp lên LMS nên không đọc được nội dung thật.`,
      };
    }

    if (/\.zip$/i.test(cleanName)) {
      const zipRes = await extractZipForGrading({ zipB64: item.contentB64 });
      if (zipRes.error) {
        return { error: zipRes.error };
      }
      if (zipRes.files && zipRes.files.length > 0) {
        unpacked.push(...zipRes.files);
      }
    } else {
      unpacked.push({
        name: cleanName,
        mimeType: item.mimeType || "",
        contentB64: item.contentB64,
        size: item.size,
      });
    }
  }

  if (unpacked.length === 0) {
    return { error: "Không tìm thấy file bài làm hợp lệ sau khi giải nén." };
  }

  const limited = unpacked.slice(0, GRADING_BUDGET.maxFiles);
  const totalBytes = limited.reduce((sum, f) => sum + f.size, 0);
  if (totalBytes > GRADING_BUDGET.maxTotalBytes) {
    return {
      error: "Tổng dung lượng bài nộp vượt quá 6MB sau khi giải nén.",
    };
  }

  return { files: limited };
}

function scoreBadgeTone(score: number | null): string {
  if (score === null) return "border-border bg-muted text-muted-foreground";
  if (score >= 80) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  }
  if (score >= 50) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400";
  }
  return "border-destructive/30 bg-destructive/10 text-destructive";
}

export function LmsHomeworkQueuePanel({
  courses,
  assignments,
}: {
  courses: CourseChoice[];
  assignments: AssignmentChoice[];
}) {
  /** Bytes file bài nộp chỉ nằm trong RAM của phiên hiện tại — KHÔNG ghi xuống localStorage hay DB. */
  const ramFilesByKeyRef = useRef<Map<string, LmsHomeworkFetchedFile[]>>(
    new Map()
  );
  const cancelBatchRef = useRef(false);
  /** Batch ID đã thực sự nạp đủ bytes file vào `ramFilesByKeyRef` của trang hiện tại. */
  const ingestedRamBatchIdRef = useRef("");
  /** Batch ID mới chỉ khôi phục tạm phần khung metadata từ localStorage (chưa có bytes file). */
  const restoredDraftBatchIdRef = useRef("");

  const [batchId, setBatchId] = useState("");
  const [classCode, setClassCode] = useState("");
  const [rows, setRows] = useState<LmsHomeworkLocalDraftRow[]>([]);
  const rowsRef = useRef<LmsHomeworkLocalDraftRow[]>([]);
  rowsRef.current = rows;
  const [gradePractice, setGradePractice] = useState(true);
  const [gradeQuiz, setGradeQuiz] = useState(false);
  const [batchGrading, setBatchGrading] = useState(false);
  const [progressInfo, setProgressInfo] = useState<{
    done: number;
    total: number;
    currentStudent: string;
  } | null>(null);
  const [pushing, setPushing] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const mode: GradingMode | null =
    gradeQuiz && gradePractice
      ? "both"
      : gradeQuiz
        ? "quiz"
        : gradePractice
          ? "practice"
          : null;

  const persistDraft = useCallback(
    (
      nextRows: LmsHomeworkLocalDraftRow[],
      nextBatchId: string,
      nextClassCode: string,
      nextMode: GradingMode
    ) => {
      if (nextRows.length === 0) {
        clearLmsBatchDraftFromLocalStorage();
        return;
      }
      const draft: LmsHomeworkLocalDraft = {
        batchId: nextBatchId || "draft",
        classCode: nextClassCode,
        updatedAt: new Date().toISOString(),
        mode: nextMode,
        rows: nextRows,
      };
      saveLmsBatchDraftToLocalStorage(draft);
    },
    []
  );

  const ingestIncomingBatch = useCallback(
    (batch: LmsBatchHomeworkPayload) => {
      if (!batch || !Array.isArray(batch.items) || batch.items.length === 0) {
        return;
      }
      if (
        ingestedRamBatchIdRef.current === batch.batchId &&
        ramFilesByKeyRef.current.size > 0
      ) {
        return;
      }

      // Nếu người dùng vừa F5 trang khi đang chấm dở cùng batchId, giữ lại điểm/nhận xét đã chấm
      const existingDraft = readLmsBatchDraftFromLocalStorage();
      const prevRowsByKey = new Map<string, LmsHomeworkLocalDraftRow>();
      if (existingDraft && existingDraft.batchId === batch.batchId) {
        for (const r of existingDraft.rows) {
          prevRowsByKey.set(r.key, r);
        }
      }

      const nextRamMap = new Map<string, LmsHomeworkFetchedFile[]>();
      const nextRows: LmsHomeworkLocalDraftRow[] = batch.items.map((item) => {
        const files = Array.isArray(item.fetchedFiles) ? item.fetchedFiles : [];
        if (files.length > 0) {
          nextRamMap.set(item.key, files);
        }

        const siblingTaskTitles = batch.items
          .filter((other) => other.sessionNumber === item.sessionNumber)
          .map((other) => other.taskTitle);
        const matched = matchLmsHomeworkAssignment({
          classCode: item.classCode || batch.classCode,
          courseShortName: item.courseShortName || batch.courseShortName,
          courseName: item.courseName || batch.courseName,
          sessionNumber: item.sessionNumber,
          courses,
          assignments,
        });
        // Checkpoint: thực hành chỉ có 1 đề bài → luôn "Cả đề", kể cả khi ô LMS
        // hiện "(2/2)" (trắc nghiệm + thực hành), tránh chọn nhầm "Câu 2".
        const isCheckpointRow = isCheckpointAssignment(
          assignments.find((a) => a.id === matched.assignmentId)?.title ??
            item.taskTitle ??
            item.rawTitle
        );
        const inferredTargetTask = isCheckpointRow
          ? ""
          : typeof item.targetTask === "string"
            ? item.targetTask.trim()
            : inferLmsTargetTask({
                taskTitle: item.taskTitle,
                totalTasks: item.totalTasks,
                siblingTaskTitles,
              });

        const hasFiles = files.length > 0;
        const attachmentNames =
          files.length > 0
            ? files.map((f) => cleanSubmissionAttachmentName(f.name))
            : (item.attachments ?? []).map((a) =>
                cleanSubmissionAttachmentName(a.name)
              );

        const prevRow = prevRowsByKey.get(item.key);
        if (prevRow && prevRow.status === "graded" && prevRow.score !== null) {
          return {
            ...prevRow,
            attachmentNames,
            courseId: prevRow.courseId || matched.courseId,
            assignmentId: prevRow.assignmentId || matched.assignmentId,
            targetTask: prevRow.targetTask ?? inferredTargetTask,
            totalTasks: prevRow.totalTasks ?? item.totalTasks,
            error: undefined,
          };
        }

        return {
          key: item.key,
          studentLessonKey: item.studentLessonKey,
          submissionId: item.submissionId,
          rawTitle: item.rawTitle,
          classCode: item.classCode || batch.classCode,
          courseName: item.courseName || batch.courseName,
          courseShortName: item.courseShortName || batch.courseShortName,
          sessionNumber: item.sessionNumber,
          studentName: item.studentName || "Học viên",
          taskTitle: item.taskTitle,
          totalTasks: item.totalTasks,
          targetTask: prevRow?.targetTask ?? inferredTargetTask,
          submittedLate: item.submittedLate,
          attachmentNames,
          courseId: prevRow?.courseId || matched.courseId,
          assignmentId: prevRow?.assignmentId || matched.assignmentId,
          status: item.fetchError
            ? "error"
            : hasFiles
              ? "ready"
              : "pending_files",
          score: null,
          noteText: "",
          error: item.fetchError || undefined,
        };
      });

      ramFilesByKeyRef.current = nextRamMap;
      ingestedRamBatchIdRef.current = batch.batchId;
      restoredDraftBatchIdRef.current = batch.batchId;
      // Giữ nguyên gói bài tạm trong bộ nhớ phiên (chrome.storage.session) của Extension
      // để chống mất file khi tab chuyển URL hoặc người dùng bấm F5; chỉ xóa khi bấm Đẩy sang LMS hoặc Xóa tạm.

      // Lô mới: đề Checkpoint → chấm cả trắc nghiệm + thực hành; homework → thực hành.
      const batchHasCheckpoint = nextRows.some((r) =>
        isCheckpointAssignment(
          assignments.find((a) => a.id === r.assignmentId)?.title ?? r.taskTitle
        )
      );
      const restoredMode: GradingMode =
        existingDraft && existingDraft.batchId === batch.batchId
          ? existingDraft.mode
          : batchHasCheckpoint
            ? "both"
            : "practice";
      setGradeQuiz(restoredMode === "quiz" || restoredMode === "both");
      setGradePractice(restoredMode === "practice" || restoredMode === "both");
      setBatchId(batch.batchId);
      setClassCode(batch.classCode);
      setRows(nextRows);
      rowsRef.current = nextRows;
      setBannerMessage(null);
      persistDraft(nextRows, batch.batchId, batch.classCode, restoredMode);
    },
    [assignments, courses, persistDraft]
  );

  // 1. Đồng bộ danh mục Khóa học & Đề bài sang Chrome Extension
  useEffect(() => {
    const pushCatalog = () => {
      syncAssignmentCatalogToLmsBridge({ courses, assignments });
    };
    pushCatalog();
    window.addEventListener("codeluma-lms-bridge-ready", pushCatalog);
    return () => {
      window.removeEventListener("codeluma-lms-bridge-ready", pushCatalog);
    };
  }, [courses, assignments]);

  // 2. Nạp gói bài nộp hàng loạt từ Extension (hoặc khôi phục nháp điểm nhẹ từ localStorage nếu đã đóng trình duyệt)
  useEffect(() => {
    // Tab worker nền (?lms_worker=1) chỉ phục vụ chấm lẻ 1-Click, tuyệt đối không đụng vào hàng đợi batch
    if (
      typeof window !== "undefined" &&
      window.location.search.includes("lms_worker=1")
    ) {
      return;
    }

    let cancelled = false;
    let draftFallbackTimer: number | null = null;

    function restoreMetadataOnlyDraftIfNeeded() {
      if (
        cancelled ||
        ingestedRamBatchIdRef.current ||
        restoredDraftBatchIdRef.current
      ) {
        return;
      }
      const savedDraft = readLmsBatchDraftFromLocalStorage();
      if (savedDraft && savedDraft.rows.length > 0) {
        restoredDraftBatchIdRef.current = savedDraft.batchId;
        setBatchId(savedDraft.batchId);
        setClassCode(savedDraft.classCode);
        setGradeQuiz(
          savedDraft.mode === "quiz" || savedDraft.mode === "both"
        );
        setGradePractice(
          savedDraft.mode === "practice" || savedDraft.mode === "both"
        );
        const fallbackRows: LmsHomeworkLocalDraftRow[] = savedDraft.rows.map(
          (r) =>
            r.status === "graded"
              ? r
              : {
                  ...r,
                  status: "pending_files",
                  error:
                    "Phiên trình duyệt trước đã kết thúc nên file tạm trong RAM đã được dọn — bạn vẫn có thể đẩy các bài đã chấm sang LMS, nhập điểm tay, hoặc bấm Mở trên CodeLuma lại từ LMS.",
                }
        );
        setRows(fallbackRows);
        rowsRef.current = fallbackRows;
      }
    }

    async function checkIncomingFromBridge() {
      const res = await readLmsHomeworkBatchFromBridge();
      if (cancelled) return;
      if (res.ok && res.batch && res.batch.items.length > 0) {
        if (draftFallbackTimer !== null) {
          window.clearTimeout(draftFallbackTimer);
          draftFallbackTimer = null;
        }
        ingestIncomingBatch(res.batch);
        return;
      }

      if (ingestedRamBatchIdRef.current) return;

      // Nếu content script của Extension chưa kịp nạp xong ở document_idle, chờ 450ms trước khi rơi về nháp localStorage
      if (!res.installed) {
        if (draftFallbackTimer === null) {
          draftFallbackTimer = window.setTimeout(() => {
            draftFallbackTimer = null;
            restoreMetadataOnlyDraftIfNeeded();
          }, 450);
        }
        return;
      }

      restoreMetadataOnlyDraftIfNeeded();
    }

    void checkIncomingFromBridge();

    const onBridgeReadyOrFocus = () => {
      void checkIncomingFromBridge();
    };
    window.addEventListener("codeluma-lms-bridge-ready", onBridgeReadyOrFocus);
    window.addEventListener(
      "codeluma-lms-hw-batch-available",
      onBridgeReadyOrFocus
    );
    window.addEventListener("focus", onBridgeReadyOrFocus);

    return () => {
      cancelled = true;
      if (draftFallbackTimer !== null) {
        window.clearTimeout(draftFallbackTimer);
      }
      window.removeEventListener(
        "codeluma-lms-bridge-ready",
        onBridgeReadyOrFocus
      );
      window.removeEventListener(
        "codeluma-lms-hw-batch-available",
        onBridgeReadyOrFocus
      );
      window.removeEventListener("focus", onBridgeReadyOrFocus);
    };
  }, [ingestIncomingBatch]);

  // 3. Worker xử lý yêu cầu chấm 1-Click trực tiếp từ popup Mark Submission trên MindX LMS
  useEffect(() => {
    document.documentElement.dataset.codelumaGradingWorker = "ready";

    async function handleBridgeMessage(event: MessageEvent) {
      if (event.source !== window) return;
      const data = event.data as
        | {
            source?: string;
            type?: string;
            requestId?: string;
            payload?: SingleGradeWorkerRequest;
          }
        | undefined;
      if (
        !data ||
        data.source !== "codeluma-lms-bridge" ||
        data.type !== "EXEC_SINGLE_HOMEWORK_GRADE" ||
        !data.requestId
      ) {
        return;
      }

      const requestId = data.requestId;
      const req = data.payload ?? {};

      const reply = (result: Record<string, unknown>) => {
        window.postMessage(
          {
            source: "codeluma-app",
            type: "EXEC_SINGLE_HOMEWORK_GRADE_RESULT",
            requestId,
            result: {
              ...result,
              catalog: { courses, assignments },
            },
          },
          "*"
        );
      };

      try {
        if (courses.length === 0 || assignments.length === 0) {
          reply({
            ok: false,
            error:
              "CodeLuma chưa có đề bài nào — hãy tạo khóa học và đề bài trên trang Chấm bài trước.",
          });
          return;
        }

        let targetAssignmentId = (req.assignmentId ?? "").trim();
        let matchedCourseId = "";

        if (!targetAssignmentId && req.autoMatch) {
          const matched = matchLmsHomeworkAssignment({
            classCode: req.autoMatch.classCode ?? "",
            courseShortName: req.autoMatch.courseShortName,
            courseName: req.autoMatch.courseName,
            sessionNumber: req.autoMatch.sessionNumber ?? null,
            courses,
            assignments,
          });
          matchedCourseId = matched.courseId;
          targetAssignmentId = matched.assignmentId;
        }

        if (!targetAssignmentId) {
          const matchedCourse = courses.find((c) => c.id === matchedCourseId);
          const sessLabel = req.autoMatch?.sessionNumber
            ? `Buổi ${req.autoMatch.sessionNumber}`
            : "buổi này";
          reply({
            ok: false,
            error: matchedCourse
              ? `Khóa ${matchedCourse.code} chưa có đề cho ${sessLabel} trên CodeLuma — hãy chọn đề buổi khác trong dropdown trên popup hoặc tạo đề mới.`
              : "Không tự khớp được Khóa/Đề bài — hãy chọn đề bài cụ thể trong dropdown trên popup.",
          });
          return;
        }

        const targetAssignment = assignments.find(
          (a) => a.id === targetAssignmentId
        );
        if (!targetAssignment) {
          reply({
            ok: false,
            error: "Không tìm thấy đề bài đã chọn trên CodeLuma.",
          });
          return;
        }

        const unpacked = await unpackFetchedFilesInRam(req.files ?? []);
        if (unpacked.error || !unpacked.files) {
          reply({
            ok: false,
            error: unpacked.error ?? "Không đọc được file bài nộp.",
          });
          return;
        }

        const effectiveTargetTask =
          typeof req.targetTask === "string"
            ? req.targetTask.trim()
            : inferLmsTargetTask({
                taskTitle: req.taskTitle ?? req.autoMatch?.taskTitle,
                totalTasks: req.totalTasks ?? req.autoMatch?.totalTasks,
              });

        const gradeRes = await gradeFiles({
          assignmentId: targetAssignmentId,
          files: unpacked.files,
          mode: req.mode ?? "practice",
          targetTask: effectiveTargetTask || undefined,
        });

        if (gradeRes.error || !gradeRes.grade) {
          reply({
            ok: false,
            error: gradeRes.error ?? "AI không trả về kết quả chấm.",
          });
          return;
        }

        const formatted = formatGradeForLmsSubmission(gradeRes.grade);
        const taskBadge = formatTargetTaskBadge(effectiveTargetTask);
        reply({
          ok: true,
          score: formatted.score,
          requestRedo: formatted.requestRedo,
          noteText: formatted.noteText,
          assignmentTitle: `[${targetAssignment.courseCode}] Buổi ${targetAssignment.sessionNumber} — ${targetAssignment.title}${taskBadge ? ` · ${taskBadge}` : ""}`,
        });
      } catch (err) {
        reply({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Có lỗi không xác định khi chấm bài.",
        });
      }
    }

    window.addEventListener("message", handleBridgeMessage);
    return () => {
      delete document.documentElement.dataset.codelumaGradingWorker;
      window.removeEventListener("message", handleBridgeMessage);
    };
  }, [courses, assignments]);

  function updateRows(
    updater: (prev: LmsHomeworkLocalDraftRow[]) => LmsHomeworkLocalDraftRow[]
  ) {
    setRows((prev) => {
      const next = updater(prev);
      rowsRef.current = next;
      persistDraft(next, batchId, classCode, mode ?? "practice");
      return next;
    });
  }

  async function gradeSingleRow(rowKey: string): Promise<{
    ok: boolean;
    fatalQuotaError?: boolean;
  }> {
    const currentRow = rowsRef.current.find((r) => r.key === rowKey);
    if (!currentRow) return { ok: false };

    if (!currentRow.assignmentId) {
      updateRows((prev) =>
        prev.map((r) =>
          r.key === rowKey
            ? {
                ...r,
                status: "error",
                error: "Chưa chọn đề bài CodeLuma cho bài nộp này.",
              }
            : r
        )
      );
      return { ok: false };
    }

    if (!mode) {
      updateRows((prev) =>
        prev.map((r) =>
          r.key === rowKey
            ? {
                ...r,
                status: "error",
                error: "Hãy tick ít nhất 1 phần (Thực hành hoặc Trắc nghiệm).",
              }
            : r
        )
      );
      return { ok: false };
    }

    const ramFiles = ramFilesByKeyRef.current.get(rowKey);
    if (!ramFiles || ramFiles.length === 0) {
      updateRows((prev) =>
        prev.map((r) =>
          r.key === rowKey
            ? {
                ...r,
                status: "pending_files",
                error:
                  "Không còn dữ liệu file tạm trong RAM — hãy gom lại từ LMS hoặc nhập điểm tay.",
              }
            : r
        )
      );
      return { ok: false };
    }

    updateRows((prev) =>
      prev.map((r) =>
        r.key === rowKey ? { ...r, status: "grading", error: undefined } : r
      )
    );

    const unpacked = await unpackFetchedFilesInRam(ramFiles);
    if (unpacked.error || !unpacked.files) {
      updateRows((prev) =>
        prev.map((r) =>
          r.key === rowKey
            ? {
                ...r,
                status: "error",
                error: unpacked.error ?? "Không đọc được file bài nộp.",
              }
            : r
        )
      );
      return { ok: false };
    }

    const res = await gradeFiles({
      assignmentId: currentRow.assignmentId,
      files: unpacked.files,
      mode,
      targetTask: currentRow.targetTask || undefined,
    });

    if (res.error || !res.grade) {
      const msg = res.error ?? "Chấm bài thất bại.";
      const isQuotaOrSystem =
        /hết lượt|quota|AI đang bận|không kết nối được AI|API key/i.test(msg);
      updateRows((prev) =>
        prev.map((r) =>
          r.key === rowKey ? { ...r, status: "error", error: msg } : r
        )
      );
      return { ok: false, fatalQuotaError: isQuotaOrSystem };
    }

    const formatted = formatGradeForLmsSubmission(res.grade);
    updateRows((prev) =>
      prev.map((r) =>
        r.key === rowKey
          ? {
              ...r,
              status: "graded",
              score: formatted.score,
              noteText: formatted.noteText,
              error: undefined,
            }
          : r
      )
    );

    return { ok: true };
  }

  async function handleGradeAll() {
    if (batchGrading || !mode) return;

    const candidates = rows.filter(
      (r) =>
        r.status !== "graded" &&
        Boolean(r.assignmentId) &&
        (ramFilesByKeyRef.current.get(r.key)?.length ?? 0) > 0
    );
    if (candidates.length === 0) return;

    cancelBatchRef.current = false;
    setBatchGrading(true);
    setBannerMessage(null);

    try {
      for (let idx = 0; idx < candidates.length; idx++) {
        if (cancelBatchRef.current) break;
        const target = candidates[idx];
        setProgressInfo({
          done: idx,
          total: candidates.length,
          currentStudent: target.studentName,
        });

        const outcome = await gradeSingleRow(target.key);
        if (outcome.fatalQuotaError) {
          setBannerMessage({
            tone: "error",
            text: "Đã tạm dừng chấm hàng loạt do lỗi kết nối / hạn mức AI để tránh tốn thêm lượt.",
          });
          break;
        }
      }
    } finally {
      setBatchGrading(false);
      setProgressInfo(null);
      cancelBatchRef.current = false;
    }
  }

  function handleClearAll() {
    cancelBatchRef.current = true;
    ramFilesByKeyRef.current.clear();
    ingestedRamBatchIdRef.current = "";
    restoredDraftBatchIdRef.current = "";
    clearLmsBatchDraftFromLocalStorage();
    clearLmsHomeworkIncomingBatch();
    clearLmsHomeworkResultsFromBridge();
    setRows([]);
    rowsRef.current = [];
    setBatchId("");
    setClassCode("");
    setProgressInfo(null);
  }

  function handleRemoveRow(rowKey: string) {
    ramFilesByKeyRef.current.delete(rowKey);
    const remainingCount = rowsRef.current.filter((r) => r.key !== rowKey).length;
    if (remainingCount === 0) {
      ingestedRamBatchIdRef.current = "";
      restoredDraftBatchIdRef.current = "";
      clearLmsHomeworkIncomingBatch();
    }
    updateRows((prev) => prev.filter((r) => r.key !== rowKey));
  }

  async function handlePushResultsToLms() {
    const readyRows = rows.filter(
      (r) => r.score !== null && Number.isFinite(r.score)
    );
    if (readyRows.length === 0 || pushing) return;

    setPushing(true);
    setBannerMessage(null);

    try {
      const results: LmsHomeworkGradePayload[] = readyRows.map((r) => {
        const asg = assignments.find((a) => a.id === r.assignmentId);
        const clampedScore = Math.min(100, Math.max(0, Math.round(r.score ?? 0)));
        const requestRedo = clampedScore < LMS_REDO_SCORE_THRESHOLD;
        return {
          key: r.key,
          studentLessonKey: r.studentLessonKey,
          submissionId: r.submissionId,
          classCode: r.classCode || classCode,
          sessionNumber: r.sessionNumber,
          studentName: r.studentName,
          taskTitle: r.taskTitle,
          score: clampedScore,
          requestRedo,
          noteText: syncLmsNoteForScoreThreshold(r.noteText, clampedScore),
          assignmentTitle: asg
            ? `[${asg.courseCode}] Buổi ${asg.sessionNumber} — ${asg.title}${
                r.targetTask
                  ? ` · ${formatTargetTaskBadge(r.targetTask)}`
                  : ""
              }`
            : undefined,
          gradedAt: new Date().toISOString(),
        };
      });

      const res = await pushLmsHomeworkResultsToBridge(
        {
          classCode,
          results,
        },
        { focusLmsTab: true, replaceAll: true }
      );

      if (!res.ok) {
        setBannerMessage({
          tone: "error",
          text: res.error ?? "Không đẩy được kết quả sang Chrome Extension.",
        });
        return;
      }

      // Đẩy xong -> XÓA SẠCH hoàn toàn dữ liệu tạm trên CodeLuma (cả RAM lẫn localStorage)
      ramFilesByKeyRef.current.clear();
      ingestedRamBatchIdRef.current = "";
      restoredDraftBatchIdRef.current = "";
      clearLmsBatchDraftFromLocalStorage();
      clearLmsHomeworkIncomingBatch();
      setRows([]);
      rowsRef.current = [];
      setBatchId("");
      setClassCode("");
      setBannerMessage({
        tone: "success",
        text: `Đã chuyển ${res.count} kết quả chấm sang MindX LMS và xóa sạch dữ liệu tạm trên CodeLuma! Mở từng bài có nhãn ⚡ trên LMS để tự điền điểm & bấm Save.`,
      });
    } finally {
      setPushing(false);
    }
  }

  // Nếu không có hàng đợi lẫn thông báo thì ẩn hoàn toàn (0px ảnh hưởng bố cục cũ)
  if (rows.length === 0 && !bannerMessage) {
    return null;
  }

  const gradableRemainingCount = rows.filter(
    (r) =>
      r.status !== "graded" &&
      Boolean(r.assignmentId) &&
      (ramFilesByKeyRef.current.get(r.key)?.length ?? 0) > 0
  ).length;
  const gradedReadyCount = rows.filter(
    (r) => r.score !== null && Number.isFinite(r.score)
  ).length;

  return (
    <div className="space-y-4">
      {bannerMessage && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-sm ${
            bannerMessage.tone === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          <span>{bannerMessage.text}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="shrink-0 rounded-md p-1 opacity-75 hover:opacity-100"
            aria-label="Đóng thông báo"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {rows.length > 0 && (
        <Card className="border-primary/30 shadow-sm">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/20 dark:bg-primary/20">
                  <Sparkles className="size-5" />
                </span>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base font-semibold">
                      Hàng đợi chấm bài từ MindX LMS
                    </CardTitle>
                    {classCode && (
                      <Badge variant="secondary" className="font-mono text-xs">
                        {classCode}
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      {gradedReadyCount}/{rows.length} bài đã có điểm
                    </Badge>
                  </div>
                  <CardDescription>
                    Dữ liệu chỉ giữ tạm trên trình duyệt (0 lưu DB) — khi bấm
                    Đẩy sang LMS sẽ tự xóa sạch ngay lập tức
                  </CardDescription>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {batchGrading ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      cancelBatchRef.current = true;
                    }}
                  >
                    ⏹ Dừng chấm
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleGradeAll}
                    disabled={!mode || gradableRemainingCount === 0 || pushing}
                  >
                    <Sparkles className="mr-1.5 size-3.5" />
                    Chấm tất cả ({gradableRemainingCount})
                  </Button>
                )}

                <Button
                  size="sm"
                  variant="default"
                  onClick={handlePushResultsToLms}
                  disabled={gradedReadyCount === 0 || batchGrading || pushing}
                  className="bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <Send className="mr-1.5 size-3.5" />
                  {pushing
                    ? "Đang chuyển..."
                    : `Đẩy điểm sang LMS (${gradedReadyCount})`}
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleClearAll}
                  disabled={pushing}
                >
                  <Trash2 className="mr-1.5 size-3.5" />
                  Xóa tạm
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm">
              <span className="text-xs font-medium text-muted-foreground">
                Phần cần chấm:
              </span>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={gradePractice}
                  onChange={(e) => setGradePractice(e.target.checked)}
                  className="size-4 shrink-0"
                />
                Thực hành
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={gradeQuiz}
                  onChange={(e) => setGradeQuiz(e.target.checked)}
                  className="size-4 shrink-0"
                />
                Trắc nghiệm
              </label>
            </div>

            {progressInfo && (
              <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>
                    ⏳ Đang chấm {progressInfo.done + 1}/{progressInfo.total}:{" "}
                    <strong>{progressInfo.currentStudent}</strong>
                  </span>
                  <span>
                    {Math.round(
                      (progressInfo.done / Math.max(1, progressInfo.total)) *
                        100
                    )}
                    %
                  </span>
                </div>
                <Progress
                  value={Math.round(
                    (progressInfo.done / Math.max(1, progressInfo.total)) * 100
                  )}
                />
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-3">
            {rows.map((row) => {
              const selectedAsg = assignments.find(
                (a) => a.id === row.assignmentId
              );
              const prioritizedAssignments = [
                ...assignments.filter((a) => a.courseId === row.courseId),
                ...assignments.filter((a) => a.courseId !== row.courseId),
              ];
              const hasRamFiles =
                (ramFilesByKeyRef.current.get(row.key)?.length ?? 0) > 0;
              const isRowGrading = row.status === "grading";

              return (
                <div
                  key={row.key}
                  className="space-y-3 rounded-xl border bg-card/60 p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{row.studentName}</span>
                        {row.sessionNumber && (
                          <Badge variant="secondary" className="text-xs">
                            Buổi {row.sessionNumber}
                          </Badge>
                        )}
                        {row.taskTitle && (
                          <span className="text-xs text-muted-foreground">
                            · {row.taskTitle}
                          </span>
                        )}
                        {row.submittedLate && (
                          <Badge
                            variant="outline"
                            className="border-amber-500/40 text-xs text-amber-700 dark:text-amber-400"
                          >
                            Nộp muộn
                          </Badge>
                        )}
                      </div>

                      {row.attachmentNames.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span>📎</span>
                          {row.attachmentNames.map((name, idx) => (
                            <span
                              key={`${name}-${idx}`}
                              className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]"
                            >
                              {name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${scoreBadgeTone(
                          row.score
                        )}`}
                      >
                        {isRowGrading
                          ? "⏳ AI đang chấm..."
                          : row.score !== null
                            ? row.score < LMS_REDO_SCORE_THRESHOLD
                              ? `🔄 ${row.score}/100 · Yêu cầu làm lại`
                              : `${row.score}/100`
                            : "Chưa chấm"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.key)}
                        disabled={batchGrading || isRowGrading}
                        className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                        title="Bỏ bài này khỏi hàng đợi"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_170px_auto]">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs text-muted-foreground">
                          Đề bài đối chiếu trên CodeLuma
                        </Label>
                        {selectedAsg && (
                          <ViewSpecDialog
                            assignmentId={selectedAsg.id}
                            sessionNumber={selectedAsg.sessionNumber}
                            title={selectedAsg.title}
                            variant="link"
                          />
                        )}
                      </div>
                      <Select
                        value={row.assignmentId}
                        onValueChange={(nextId) => {
                          const found = assignments.find(
                            (a) => a.id === nextId
                          );
                          updateRows((prev) =>
                            prev.map((r) =>
                              r.key === row.key
                                ? {
                                    ...r,
                                    assignmentId: nextId,
                                    courseId: found?.courseId ?? r.courseId,
                                    error: undefined,
                                  }
                                : r
                            )
                          );
                        }}
                        disabled={batchGrading || isRowGrading}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Chọn đề bài để chấm" />
                        </SelectTrigger>
                        <SelectContent>
                          {prioritizedAssignments.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              [{a.courseCode}] Buổi {a.sessionNumber} —{" "}
                              {a.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        Phạm vi câu chấm
                      </Label>
                      <Select
                        value={row.targetTask ? row.targetTask : "all"}
                        onValueChange={(val) => {
                          const nextTarget = val === "all" ? "" : val;
                          updateRows((prev) =>
                            prev.map((r) =>
                              r.key === row.key
                                ? {
                                    ...r,
                                    targetTask: nextTarget,
                                    error: undefined,
                                  }
                                : r
                            )
                          );
                        }}
                        disabled={batchGrading || isRowGrading}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Toàn bộ đề" />
                        </SelectTrigger>
                        <SelectContent>
                          {LMS_TASK_SCOPE_OPTIONS.map((opt) => (
                            <SelectItem
                              key={opt.value || "all"}
                              value={opt.value || "all"}
                            >
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-end gap-2">
                      <Button
                        size="sm"
                        variant={row.score !== null ? "outline" : "default"}
                        disabled={
                          !hasRamFiles ||
                          !row.assignmentId ||
                          !mode ||
                          batchGrading ||
                          isRowGrading
                        }
                        onClick={() => void gradeSingleRow(row.key)}
                      >
                        {isRowGrading
                          ? "Đang chấm..."
                          : row.score !== null
                            ? "↻ Chấm lại"
                            : "✨ Chấm AI"}
                      </Button>

                      {row.score === null && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={batchGrading || isRowGrading}
                          onClick={() => {
                            updateRows((prev) =>
                              prev.map((r) =>
                                r.key === row.key
                                  ? {
                                      ...r,
                                      status: "graded",
                                      score: 80,
                                      noteText: r.noteText || "- ",
                                    }
                                  : r
                              )
                            );
                          }}
                        >
                          Nhập tay
                        </Button>
                      )}
                    </div>
                  </div>

                  {row.error && (
                    <p className="text-xs text-destructive">{row.error}</p>
                  )}

                  {row.score !== null && (
                    <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-[140px_1fr]">
                      <div className="space-y-1">
                        <Label className="text-xs">
                          {row.score < LMS_REDO_SCORE_THRESHOLD
                            ? "Điểm AI (< 50 → Làm lại)"
                            : "Score (0–100)"}
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={row.score}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const num =
                              raw === ""
                                ? 0
                                : Math.min(
                                    100,
                                    Math.max(0, Math.round(Number(raw) || 0))
                                  );
                            updateRows((prev) =>
                              prev.map((r) =>
                                r.key === row.key
                                  ? {
                                      ...r,
                                      score: num,
                                      noteText: syncLmsNoteForScoreThreshold(
                                        r.noteText,
                                        num
                                      ),
                                      status: "graded",
                                    }
                                  : r
                              )
                            );
                          }}
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">
                          {row.score < LMS_REDO_SCORE_THRESHOLD
                            ? "Lý do yêu cầu làm lại (tự chọn Request redo submission trên LMS, không điền điểm)"
                            : "Note điền vào LMS (gạch đầu dòng nhận xét)"}
                        </Label>
                        <Textarea
                          rows={3}
                          value={row.noteText}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateRows((prev) =>
                              prev.map((r) =>
                                r.key === row.key
                                  ? { ...r, noteText: val, status: "graded" }
                                  : r
                              )
                            );
                          }}
                          placeholder="- Nhận xét bài làm..."
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
