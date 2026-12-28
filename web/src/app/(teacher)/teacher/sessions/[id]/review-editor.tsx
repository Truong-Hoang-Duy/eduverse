"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";

import { FormMessage } from "@/components/forms/form-message";
import { MultiSelect } from "@/components/multi-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ACADEMIC_LEVELS, academicLevelLabel } from "@/lib/academic-levels";
import { resolveDemoRubric } from "@/lib/demo-rubrics";
import {
  generateAiReview,
  generateFinalPresentationReview,
  type PriorReviewHistoryItem,
  saveReview,
} from "@/lib/actions/reviews";
import {
  addReviewOption,
  deleteReviewOption,
  updateReviewOption,
} from "@/lib/actions/settings";
import {
  FINAL_EVALUATION_FIELD,
  isSameFinalEvaluation,
  parseFinalEvaluation,
} from "@/lib/final-evaluation-storage";
import { buildLmsStudentPayload, pushToLmsBridge } from "@/lib/lms-bridge";
import {
  buildCoreClarificationQuestions,
  formatClarificationsForAi,
  getActiveClarificationQuestions,
  readClarificationStateFromStorage,
  type StudentClarificationState,
  writeClarificationStateToStorage,
} from "@/lib/review-clarifications";
import {
  gradingSummaryStorageKey as getGradingSummaryStorageKey,
  mergeFinalEvaluationNote,
  observationsStorageKey as getObservationsStorageKey,
  spckNotesStorageKey as getSpckNotesStorageKey,
  studentNoteStorageKey as getStudentNoteStorageKey,
  SYNC_REVIEW_DRAFTS_EVENT,
  type SyncReviewDraftsDetail,
} from "@/lib/review-drafts";
import { withSubstituteTeachingContext } from "@/lib/substitute-classes";
import {
  createDefaultFinalEvaluation,
  FINAL_EXAM_OBSERVATION_GROUPS,
  type FinalPresentationEvaluation,
  isImprovementObservation,
  type ObservationLevel,
  PRESENTATION_OBSERVATION_GROUPS,
  restoreInitialObservations,
  splitObservationsByPolarity,
} from "@/lib/presentation-evaluation";
import { PRELOADED_MINDX_LETTERS } from "@/lib/preloaded-mindx-letters";
import {
  getSpckLevel,
  getSpckSkillGroup,
  isSpckImprovement,
  resolveDefaultSpckLevel,
  restoreInitialSpckNotes,
  SPCK_LEVEL_CONFIGS,
  SPCK_OBSERVATION_BANK,
  SPCK_SKILL_GROUPS,
  splitSpckNotesByPolarity,
  type SpckLevel,
  type SpckObservationItem,
} from "@/lib/spck-evaluation";
import {
  auditSpckProject,
  type SpckProjectSnapshot,
} from "@/lib/spck-project-audit";
import type { ActionResult } from "@/lib/types";
import { cn } from "@/lib/utils";

import { LmsInstallDialog } from "./lms-install-dialog";
import { PresentationEvaluationCard } from "./presentation-evaluation-card";
import { ReviewClarificationDialog } from "./review-clarification-dialog";
import { type ExistingReview, isReviewed } from "./review-status";

export interface ReviewOptionItem {
  id: string;
  category: string;
  label: string;
  skill_group: string;
}

/** Một nguồn để copy nhanh điểm mạnh/cần cải thiện sang em đang nhận xét:
 *  bạn cùng buổi (dữ liệu đã lưu) HOẶC một buổi trước của chính em. */
export interface CopySource {
  key: string; // value duy nhất cho Select
  group: string; // nhóm hiển thị (SelectGroup)
  label: string; // nhãn hiển thị
  strengths: string[];
  improvements: string[];
}

const EXAM_LEVEL_CONFIG: {
  level: ObservationLevel;
  label: string;
  icon: string;
  activeClass: string;
}[] = [
  {
    level: "Giỏi",
    label: "Giỏi",
    icon: "🌟",
    activeClass:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 font-semibold shadow-2xs",
  },
  {
    level: "Khá",
    label: "Khá",
    icon: "👍",
    activeClass:
      "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/40 font-semibold shadow-2xs",
  },
  {
    level: "Trung bình",
    label: "Trung bình",
    icon: "⚖️",
    activeClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 font-semibold shadow-2xs",
  },
  {
    level: "Cần cố gắng",
    label: "Cần cố gắng",
    icon: "⚠️",
    activeClass:
      "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40 font-semibold shadow-2xs",
  },
];

export function ReviewEditor({
  index,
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
  project,
  allPriorReviews,
  studentId,
  studentName,
  academicLevel,
  options,
  existing,
  priorComments,
  copySources,
  saveAction,
  extraHiddenFields,
  onAcademicLevelChange,
  isSubstituteTeaching,
}: {
  index?: number;
  sessionId: string;
  sessionNumber?: number;
  sessionTitle: string;
  sessionContent: string;
  /** Bối cảnh buổi học GV gõ 1 lần (VD: hôm nay kiểm tra) — dùng chung cho
   *  mọi học viên, chỉ để AI tham khảo khi viết nhận xét. */
  sessionContext: string;
  /** Buổi có kiểm tra định kỳ — bật ô "quá trình làm bài" + tách nhận xét AI
   *  thành 2 phần (học tập / kiểm tra). */
  isPeriodicTest: boolean;
  /** Buổi có làm sản phẩm cuối khóa (SPCK) — bật ô "quan sát SPCK", quan sát
   *  được hòa vào đoạn nhận xét chung (không tách phần riêng như kiểm tra). */
  isProjectPeriod: boolean;
  /** Buổi thuyết trình sản phẩm cuối khóa & Tổng kết (Demo Day / Buổi 14). */
  isFinalPresentation?: boolean;
  /** Buổi 14 hoặc buổi cuối khóa học (dù là bài kiểm tra hay thuyết trình). */
  isFinalSession?: boolean;
  classCode?: string;
  courseName?: string;
  project?: SpckProjectSnapshot | null;
  allPriorReviews?: PriorReviewHistoryItem[];
  studentId: string;
  studentName: string;
  /** Xếp loại học lực CỦA LỚP NÀY — tích 1 lần ở bảng "Danh sách học viên",
   *  CHỈ ĐỌC ở đây (yêu cầu user 2026-08-28, thay vì chọn lại mỗi buổi). */
  academicLevel: string | null;
  options: ReviewOptionItem[];
  existing: ExistingReview | null;
  /** Nhận xét các buổi trước của học viên này — cho AI tránh lặp lời văn. */
  priorComments?: string[];
  /** Nguồn copy nhanh: bạn cùng buổi + buổi trước của chính em. */
  copySources?: CopySource[];
  /** Tùy chọn thay thế action lưu mặc định (dùng cho buổi lớp dạy thay). */
  saveAction?: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  /** Các hidden field bổ sung gửi cùng form lưu (VD: substitute_class_id). */
  extraHiddenFields?: Record<string, string>;
  /** Khi truyền vào (lớp dạy thay), cho phép chọn nhanh học lực ngay trên thẻ học viên. */
  onAcademicLevelChange?: (studentId: string, level: string | null) => Promise<void>;
  /** Gắn ngữ cảnh "giáo viên nhận dạy thay buổi này" cho AI tránh bịa lịch sử buổi cũ. */
  isSubstituteTeaching?: boolean;
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    saveAction ?? saveReview,
    {}
  );
  const [levelPending, startLevelChange] = useTransition();
  const [localAcademicLevel, setLocalAcademicLevel] = useState<string | null>(
    academicLevel
  );
  useEffect(() => {
    setLocalAcademicLevel(academicLevel);
  }, [academicLevel]);
  const effectiveAcademicLevel = onAcademicLevelChange
    ? localAcademicLevel
    : academicLevel;
  // Demo-score rubric of this class's course, as configured on MindX LMS.
  const demoRubric = useMemo(
    () => resolveDemoRubric({ classCode, courseName }),
    [classCode, courseName]
  );
  const [strengths, setStrengths] = useState<string[]>(existing?.strengths ?? []);
  const [improvements, setImprovements] = useState<string[]>(
    existing?.improvements ?? []
  );
  const [comment, setComment] = useState(existing?.ai_generated_comment ?? "");
  const [isAbsent, setIsAbsent] = useState(existing?.is_absent ?? false);
  const [isMakeupDone, setIsMakeupDone] = useState(
    Boolean(existing?.is_absent && existing?.is_makeup_done)
  );
  const studentNoteStorageKey = getStudentNoteStorageKey(sessionId, studentId);
  const spckNotesStorageKey = getSpckNotesStorageKey(sessionId, studentId);
  const observationsStorageKey = getObservationsStorageKey(
    sessionId,
    studentId
  );
  const gradingSummaryStorageKey = getGradingSummaryStorageKey(
    sessionId,
    studentId
  );

  const hasFinalEvaluation =
    Boolean(isFinalPresentation) || Boolean(isPeriodicTest);
  const isExam = Boolean(isPeriodicTest && !isFinalPresentation);
  const isPeriodicExam = Boolean(
    isPeriodicTest && !isFinalSession && !isFinalPresentation
  );
  const hideDemoScore = isExam;

  const dbStudentNote = (existing?.student_note ?? "").trim();
  const dbGradingSummary = (existing?.grading_summary ?? "").trim();
  const dbMergedFinalNote = hasFinalEvaluation
    ? mergeFinalEvaluationNote(dbGradingSummary, dbStudentNote)
    : dbGradingSummary;
  const dbStrengthsKey = (existing?.strengths ?? []).join("\u0000");
  const dbImprovementsKey = (existing?.improvements ?? []).join("\u0000");
  const dbSpckNotes = useMemo(
    () =>
      restoreInitialSpckNotes(
        dbStrengthsKey ? dbStrengthsKey.split("\u0000") : [],
        dbImprovementsKey ? dbImprovementsKey.split("\u0000") : [],
        null
      ),
    [dbStrengthsKey, dbImprovementsKey]
  );
  const dbObservations = useMemo(
    () =>
      restoreInitialObservations(
        dbStrengthsKey ? dbStrengthsKey.split("\u0000") : [],
        dbImprovementsKey ? dbImprovementsKey.split("\u0000") : [],
        null
      ),
    [dbStrengthsKey, dbImprovementsKey]
  );

  const [studentNote, setStudentNote] = useState(dbStudentNote);
  // KHÔNG lưu vào student_reviews (user chốt 2026-08-05) — chỉ dùng ngay khi
  // bấm "AI tạo nhận xét", mất khi tải lại trang, giống session_context cũ.
  const [testProcessNotes, setTestProcessNotes] = useState<string[]>([]);
  // Quan sát quá trình làm đồ án (SPCK): ưu tiên khôi phục từ DB, lùi về nháp localStorage.
  const [projectProgressNotes, setProjectProgressNotes] = useState<string[]>(
    () => (isProjectPeriod ? dbSpckNotes : [])
  );

  const [selectedObservations, setSelectedObservations] = useState<string[]>(() =>
    restoreInitialObservations(existing?.strengths, existing?.improvements, null)
  );
  // Ô gộp duy nhất cho Buổi 5, 9, 14 (Mô tả bài làm / Chấm bài AI + ghi chú riêng về sản phẩm/học viên) —
  // lưu bền vững vào DB khi bấm "Lưu nhận xét", đồng thời giữ nháp ở localStorage.
  const [gradingSummary, setGradingSummary] = useState(dbMergedFinalNote);
  const [rubricModalOpen, setRubricModalOpen] = useState(false);
  // Bảng ĐNL: ưu tiên bản đã lưu DB, lùi về nháp localStorage (xem useEffect bên dưới).
  // Memo theo NỘI DUNG (không theo tham chiếu props) — router.refresh trả object mới
  // cùng nội dung thì không được chạy lại effect khôi phục, đè mất chỗ GV đang sửa.
  const dbFinalEvaluationJson = hasFinalEvaluation
    ? JSON.stringify(existing?.final_evaluation ?? null)
    : "null";
  const dbFinalEvaluation = useMemo(
    () =>
      parseFinalEvaluation(
        JSON.parse(dbFinalEvaluationJson) as unknown,
        demoRubric
      ),
    [dbFinalEvaluationJson, demoRubric]
  );
  const [finalEvaluation, setFinalEvaluation] =
    useState<FinalPresentationEvaluation | null>(dbFinalEvaluation);
  const finalEvaluationSaved = isSameFinalEvaluation(
    finalEvaluation,
    dbFinalEvaluation
  );

  const {
    strengths: observationStrengths,
    improvements: observationImprovements,
  } = useMemo(
    () => splitObservationsByPolarity(selectedObservations),
    [selectedObservations]
  );

  const {
    strengths: spckStrengths,
    improvements: spckImprovements,
  } = useMemo(
    () => splitSpckNotesByPolarity(projectProgressNotes),
    [projectProgressNotes]
  );

  const projectAudit = useMemo(
    () =>
      isProjectPeriod || isFinalPresentation
        ? auditSpckProject(project, sessionNumber)
        : null,
    [isProjectPeriod, isFinalPresentation, project, sessionNumber]
  );

  const defaultExamLevel: ObservationLevel | "all" =
    academicLevelLabel(academicLevel) === "Giỏi"
      ? "Giỏi"
      : academicLevelLabel(academicLevel) === "Trung bình"
        ? "Trung bình"
        : academicLevelLabel(academicLevel) === "Cần cố gắng"
          ? "Cần cố gắng"
          : "Khá";

  const [selectedExamLevel, setSelectedExamLevel] = useState<
    ObservationLevel | "all"
  >(defaultExamLevel);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const activeDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeDropdown) return;

    function handleOutsidePointer(e: MouseEvent | TouchEvent) {
      const target = e.target as Node | null;
      if (
        activeDropdownRef.current &&
        target &&
        !activeDropdownRef.current.contains(target)
      ) {
        setActiveDropdown(null);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveDropdown(null);
      }
    }

    document.addEventListener("mousedown", handleOutsidePointer, true);
    document.addEventListener("touchstart", handleOutsidePointer, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsidePointer, true);
      document.removeEventListener("touchstart", handleOutsidePointer, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeDropdown]);

  function updateSelectedObservations(updater: (prev: string[]) => string[]) {
    setSelectedObservations((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(observationsStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  function updateProjectProgressNotes(updater: (prev: string[]) => string[]) {
    setProjectProgressNotes((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(spckNotesStorageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  function toggleObservation(item: string) {
    updateSelectedObservations((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  }

  function getExamLevelSelectedCount(level: ObservationLevel): number {
    return FINAL_EXAM_OBSERVATION_GROUPS.reduce((sum, grp) => {
      const sec = grp.sections?.find((s) => s.level === level);
      if (!sec) return sum;
      return sum + sec.items.filter((it) => selectedObservations.includes(it)).length;
    }, 0);
  }

  const observationGroups = isFinalPresentation
    ? PRESENTATION_OBSERVATION_GROUPS
    : FINAL_EXAM_OBSERVATION_GROUPS;

  const initialComment = existing?.ai_generated_comment ?? "";
  const hasDbObservations = Boolean(
    (existing?.strengths?.length ?? 0) > 0 ||
      (existing?.improvements?.length ?? 0) > 0
  );

  useEffect(() => {
    if (hasFinalEvaluation) return;
    try {
      if (dbStudentNote) {
        setStudentNote(dbStudentNote);
        localStorage.setItem(studentNoteStorageKey, dbStudentNote);
      } else {
        const draftNote = localStorage.getItem(studentNoteStorageKey);
        if (draftNote) {
          setStudentNote(draftNote);
        }
      }
    } catch {}
  }, [hasFinalEvaluation, dbStudentNote, studentNoteStorageKey]);

  useEffect(() => {
    if (!isProjectPeriod) return;
    try {
      if (dbSpckNotes.length > 0) {
        setProjectProgressNotes(dbSpckNotes);
        localStorage.setItem(spckNotesStorageKey, JSON.stringify(dbSpckNotes));
      } else {
        const draftSpck = localStorage.getItem(spckNotesStorageKey);
        const restoredDraft = restoreInitialSpckNotes(
          undefined,
          undefined,
          draftSpck
        );
        if (restoredDraft.length > 0) {
          setProjectProgressNotes(restoredDraft);
        }
      }
    } catch {}
  }, [isProjectPeriod, dbSpckNotes, spckNotesStorageKey]);

  useEffect(() => {
    function handleSyncDrafts(event: Event) {
      const custom = event as CustomEvent<SyncReviewDraftsDetail>;
      if (custom.detail?.sessionId !== sessionId) return;
      const nextNote = custom.detail.studentNotes?.[studentId];
      if (nextNote !== undefined) {
        setStudentNote(nextNote);
      }
      const nextSpck = custom.detail.spckNotes?.[studentId];
      if (isProjectPeriod && nextSpck) {
        setProjectProgressNotes(nextSpck);
      }
    }

    window.addEventListener(SYNC_REVIEW_DRAFTS_EVENT, handleSyncDrafts);
    return () => {
      window.removeEventListener(SYNC_REVIEW_DRAFTS_EVENT, handleSyncDrafts);
    };
  }, [sessionId, studentId, isProjectPeriod]);

  useEffect(() => {
    if (!hasFinalEvaluation) return;
    if (dbMergedFinalNote) {
      setGradingSummary(dbMergedFinalNote);
      try {
        localStorage.setItem(gradingSummaryStorageKey, dbMergedFinalNote);
      } catch {}
    } else {
      try {
        const savedSummary = localStorage.getItem(gradingSummaryStorageKey);
        const draftLegacyNote = localStorage.getItem(studentNoteStorageKey);
        const mergedDraft = mergeFinalEvaluationNote(
          savedSummary,
          draftLegacyNote
        );
        if (mergedDraft) {
          setGradingSummary(mergedDraft);
        }
      } catch {}
    }
  }, [
    hasFinalEvaluation,
    dbMergedFinalNote,
    gradingSummaryStorageKey,
    studentNoteStorageKey,
  ]);

  useEffect(() => {
    if (hasFinalEvaluation) {
      if (hasDbObservations) {
        try {
          localStorage.setItem(
            observationsStorageKey,
            JSON.stringify(dbObservations)
          );
        } catch {}
      } else {
        try {
          const draftObs = localStorage.getItem(observationsStorageKey);
          const restoredDraft = restoreInitialObservations(
            undefined,
            undefined,
            draftObs
          );
          if (restoredDraft.length > 0) {
            setSelectedObservations(restoredDraft);
          }
        } catch {}
      }

      try {
        setSavedClarifications(
          readClarificationStateFromStorage(sessionId, studentId)
        );
      } catch {}

      try {
        const rubricKey = `eduverse_rubric_${sessionId}_${studentId}`;
        const preloaded = PRELOADED_MINDX_LETTERS[studentId];
        // Bản đã lưu DB thắng nháp trình duyệt (giống ô Mô tả bài làm); đồng bộ
        // ngược xuống localStorage để nút Gửi LMS đọc cùng một bản.
        const cachedRaw = localStorage.getItem(rubricKey);
        const cached = dbFinalEvaluation
          ? null
          : parseFinalEvaluation(
              cachedRaw ? (JSON.parse(cachedRaw) as unknown) : null,
              demoRubric
            );
        if (dbFinalEvaluation) {
          const fromDb: FinalPresentationEvaluation = { ...dbFinalEvaluation };
          if (
            preloaded &&
            !fromDb.mindx_letter?.learned_from_mindx?.trim()
          ) {
            fromDb.mindx_letter = preloaded;
          }
          setFinalEvaluation(fromDb);
          try {
            localStorage.setItem(rubricKey, JSON.stringify(fromDb));
          } catch {}
        } else if (cached) {
          const parsed = cached;
          if (
            preloaded &&
            (!parsed.mindx_letter ||
              !parsed.mindx_letter.learned_from_mindx?.trim())
          ) {
            parsed.mindx_letter = preloaded;
            try {
              localStorage.setItem(
                `eduverse_rubric_${sessionId}_${studentId}`,
                JSON.stringify(parsed)
              );
            } catch {}
          }
          setFinalEvaluation(parsed);
        } else if (preloaded) {
          const initial = createDefaultFinalEvaluation(initialComment, demoRubric);
          initial.mindx_letter = preloaded;
          setFinalEvaluation(initial);
          try {
            localStorage.setItem(
              `eduverse_rubric_${sessionId}_${studentId}`,
              JSON.stringify(initial)
            );
          } catch {}
        }
      } catch {}
    }
  }, [
    hasFinalEvaluation,
    hasDbObservations,
    dbObservations,
    sessionId,
    studentId,
    initialComment,
    observationsStorageKey,
    dbFinalEvaluation,
    demoRubric,
  ]);

  const formRef = useRef<HTMLFormElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const [aiError, setAiError] = useState("");
  const [aiPending, startAi] = useTransition();
  const [aiLetterPending, startAiLetter] = useTransition();
  const [copied, setCopied] = useState(false);
  const [lmsSent, setLmsSent] = useState(false);
  const [lmsInstallOpen, setLmsInstallOpen] = useState(false);
  const [clarifyDialogOpen, setClarifyDialogOpen] = useState(false);
  const [savedClarifications, setSavedClarifications] =
    useState<StudentClarificationState | null>(null);

  const coreClarificationQuestions = useMemo(
    () =>
      hasFinalEvaluation
        ? buildCoreClarificationQuestions({
            isFinalPresentation: Boolean(isFinalPresentation),
            sessionNumber,
            academicLevel: effectiveAcademicLevel,
            selectedObservations,
            gradingSummary,
            project,
            priorReviews: allPriorReviews,
          })
        : [],
    [
      hasFinalEvaluation,
      isFinalPresentation,
      sessionNumber,
      effectiveAcademicLevel,
      selectedObservations,
      gradingSummary,
      project,
      allPriorReviews,
    ]
  );

  const activeClarificationQuestions = useMemo(
    () => getActiveClarificationQuestions(coreClarificationQuestions),
    [coreClarificationQuestions]
  );

  const activeSavedClarificationsCount = useMemo(() => {
    if (!savedClarifications) return 0;
    return activeClarificationQuestions.filter((q) =>
      Boolean(savedClarifications.answers[q.id]?.optionId)
    ).length;
  }, [activeClarificationQuestions, savedClarifications]);

  async function handlePushStudentToLms() {
    const item = buildLmsStudentPayload({
      studentName,
      isAbsent,
      comment,
      gradingSummary: hasFinalEvaluation ? gradingSummary : null,
      evaluation: hasFinalEvaluation ? finalEvaluation : null,
      includeDemoScore: Boolean(isFinalPresentation),
    });
    if (!item) return;

    const sessionFormat = isFinalPresentation
      ? "final_presentation"
      : isPeriodicTest
        ? "periodic_test"
        : isProjectPeriod
          ? "project_period"
          : "standard";

    const res = await pushToLmsBridge(
      {
        classCode: classCode ?? "",
        courseName: courseName ?? "",
        sessionId,
        sessionNumber: sessionNumber ?? null,
        sessionTitle,
        sessionFormat,
        students: [item],
      },
      { replaceAll: false, focusLmsTab: true }
    );

    if (!res.installed) {
      setLmsInstallOpen(true);
      return;
    }

    if (res.ok) {
      setLmsSent(true);
      setTimeout(() => setLmsSent(false), 3000);
    } else if (res.error) {
      setAiError(res.error);
    }
  }

  useEffect(() => {
    if (state?.error && detailsRef.current) {
      detailsRef.current.open = true;
    }
  }, [state?.error]);

  useEffect(() => {
    if (state?.success && detailsRef.current) {
      detailsRef.current.open = false;
    }
  }, [state?.success]);

  // Gộp (union, bỏ trùng không phân biệt hoa/thường) lựa chọn của bạn khác vào
  // em này — "copy vào" chứ không ghi đè, để không mất thứ GV đã tick.
  function mergeUnique(current: string[], incoming: string[]): string[] {
    const seen = new Set(current.map((s) => s.toLowerCase()));
    const merged = [...current];
    for (const item of incoming) {
      if (!seen.has(item.toLowerCase())) {
        seen.add(item.toLowerCase());
        merged.push(item);
      }
    }
    return merged;
  }

  function copyFromSource(key: string) {
    const source = copySources?.find((s) => s.key === key);
    if (!source) return;
    setStrengths((prev) => mergeUnique(prev, source.strengths));
    setImprovements((prev) => mergeUnique(prev, source.improvements));
  }

  // Gom nguồn copy theo nhóm, GIỮ thứ tự xuất hiện (bạn cùng buổi trước, rồi
  // các buổi trước của em) để SelectGroup hiển thị đúng thứ tự.
  const copyGroups: { group: string; items: CopySource[] }[] = [];
  for (const source of copySources ?? []) {
    const bucket = copyGroups.find((g) => g.group === source.group);
    if (bucket) bucket.items.push(source);
    else copyGroups.push({ group: source.group, items: [source] });
  }

  // Xóa khỏi danh mục dùng chung (review_options) — KHÔNG đụng tới các lựa
  // chọn đã tick sẵn trong review này.
  function deleteCustomOption(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    deleteReviewOption(fd).catch(() => {});
  }

  function editCustomOption(id: string, newLabel: string) {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("label", newLabel);
    updateReviewOption({}, fd).catch(() => {});
  }

  const strengthOptions = options.filter((o) => o.category === "strength");
  const improvementOptions = options.filter((o) => o.category === "improvement");
  const testProcessOptions = useMemo(
    () => options.filter((o) => o.category === "test_process"),
    [options]
  );
  const projectProgressOptions = options.filter(
    (o) => o.category === "project_progress"
  );

  // Các mục quan sát kiểm tra cứng trong code — dùng để tách riêng các mục
  // chọn từ danh mục DB `test_process` trong MultiSelect buổi kiểm tra.
  const hardcodedExamItemSet = useMemo(
    () => new Set(FINAL_EXAM_OBSERVATION_GROUPS.flatMap((g) => g.items)),
    []
  );
  const testProcessLabelSet = useMemo(
    () => new Set(testProcessOptions.map((o) => o.label)),
    [testProcessOptions]
  );
  const selectedDbTestProcess = useMemo(
    () =>
      selectedObservations.filter(
        (item) =>
          testProcessLabelSet.has(item) || !hardcodedExamItemSet.has(item)
      ),
    [selectedObservations, testProcessLabelSet, hardcodedExamItemSet]
  );

  function handleDbTestProcessChange(nextSelectedDb: string[]) {
    updateSelectedObservations((prev) => {
      const keepFromHardcoded = prev.filter(
        (item) =>
          hardcodedExamItemSet.has(item) && !testProcessLabelSet.has(item)
      );
      return mergeUnique(keepFromHardcoded, nextSelectedDb);
    });
  }

  function addDbTestProcessObservation(raw: string) {
    const value = raw.trim();
    if (!value) return;
    updateSelectedObservations((prev) => mergeUnique(prev, [value]));
    persistFreeOption("test_process", value);
  }

  function editDbTestProcessOption(
    id: string,
    newLabel: string,
    oldLabel: string
  ) {
    editCustomOption(id, newLabel);
    const trimmed = newLabel.trim();
    if (!trimmed || trimmed === oldLabel) return;
    updateSelectedObservations((prev) =>
      prev.map((item) => (item === oldLabel ? trimmed : item))
    );
  }

  const [selectedSpckLevel, setSelectedSpckLevel] = useState<SpckLevel | "all">(
    () => resolveDefaultSpckLevel(academicLevel)
  );
  const [customSpckInput, setCustomSpckInput] = useState("");

  // Tổng hợp danh sách quan sát SPCK (từ DB kết hợp ngân hàng chuẩn 44 mục)
  const spckBankItems: SpckObservationItem[] = useMemo(() => {
    const seen = new Set<string>();
    const items: SpckObservationItem[] = [];

    // Ưu tiên items trong DB (đã được giáo viên tùy biến hoặc seed)
    for (const opt of projectProgressOptions) {
      const label = opt.label.trim();
      const lower = label.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        items.push({
          label,
          level: getSpckLevel(label) ?? "trung_binh",
          skillGroup: getSpckSkillGroup(label, opt.skill_group),
        });
      }
    }

    // Bổ sung các items từ ngân hàng chuẩn nếu DB chưa có
    for (const item of SPCK_OBSERVATION_BANK) {
      const lower = item.label.trim().toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        items.push(item);
      }
    }

    return items;
  }, [projectProgressOptions]);

  function toggleProjectProgressNote(note: string) {
    updateProjectProgressNotes((prev) =>
      prev.includes(note) ? prev.filter((i) => i !== note) : [...prev, note]
    );
  }

  function handleAddCustomSpckNote() {
    const val = customSpckInput.trim();
    if (!val) return;
    updateProjectProgressNotes((prev) =>
      prev.includes(val) ? prev : [...prev, val]
    );
    persistFreeOption("project_progress", val);
    setCustomSpckInput("");
  }

  // Danh sách nhận xét các buổi trước của học viên này
  const priorSessionsWithComment = useMemo(() => {
    return (allPriorReviews ?? [])
      .filter((r) => Boolean(r.comment?.trim()))
      .sort((a, b) => b.session_number - a.session_number);
  }, [allPriorReviews]);

  const priorCommentsList = useMemo(() => {
    if (priorSessionsWithComment.length > 0) {
      return priorSessionsWithComment.map((r) => ({
        key: `prior_session_${r.session_number}`,
        label: `Buổi ${r.session_number}`,
        preview: r.comment?.slice(0, 50) ?? "",
        fullComment: r.comment ?? "",
      }));
    }
    return (priorComments ?? []).map((c, idx) => {
      const parts = c.split(":");
      const sessionLabel = parts[0]?.trim() || `Buổi trước`;
      const commentText = (parts.length > 1 ? parts.slice(1).join(":") : c).trim();
      return {
        key: `prior_cmt_${idx}`,
        label: sessionLabel,
        preview: commentText.slice(0, 50),
        fullComment: commentText,
      };
    });
  }, [priorSessionsWithComment, priorComments]);

  function applyPriorComment(key: string) {
    if (!key) return;
    const item = priorCommentsList.find((p) => p.key === key);
    if (item?.fullComment) {
      setComment(item.fullComment);
      setCopied(false);
    }
  }

  function persistFreeOption(
    category: "test_process" | "project_progress" | "strength" | "improvement",
    label: string
  ) {
    const alreadyInCatalog = options.some(
      (o) => o.category === category && o.label.toLowerCase() === label.toLowerCase()
    );
    if (alreadyInCatalog) return;
    const fd = new FormData();
    fd.set("category", category);
    fd.set("label", label);
    fd.set(
      "skill_group",
      category === "project_progress" ? getSpckSkillGroup(label) : "other"
    );
    addReviewOption({}, fd).catch(() => {});
  }

  function persistOptionWithSkillGroup(
    category: "strength" | "improvement",
    label: string,
    skillGroup?: string
  ) {
    const alreadyInCatalog = options.some(
      (o) => o.category === category && o.label.toLowerCase() === label.toLowerCase()
    );
    if (alreadyInCatalog) return;
    const fd = new FormData();
    fd.set("category", category);
    fd.set("label", label);
    fd.set("skill_group", skillGroup ?? "other");
    addReviewOption({}, fd).catch(() => {});
  }

  function addCustomStrength(raw: string, skillGroup?: string) {
    const value = raw.trim();
    if (!value) return;
    setStrengths((prev) =>
      prev.some((s) => s.toLowerCase() === value.toLowerCase()) ? prev : [...prev, value]
    );
    persistOptionWithSkillGroup("strength", value, skillGroup);
  }

  function addCustomImprovement(raw: string, skillGroup?: string) {
    const value = raw.trim();
    if (!value) return;
    setImprovements((prev) =>
      prev.some((s) => s.toLowerCase() === value.toLowerCase()) ? prev : [...prev, value]
    );
    persistOptionWithSkillGroup("improvement", value, skillGroup);
  }

  function addCustomTestProcessNote(raw: string) {
    const value = raw.trim();
    if (!value) return;
    setTestProcessNotes((prev) =>
      prev.some((s) => s.toLowerCase() === value.toLowerCase()) ? prev : [...prev, value]
    );
    persistFreeOption("test_process", value);
  }


  function runFinalEvaluationGeneration(teacherClarifications: string[]) {
    setClarifyDialogOpen(false);
    setAiError("");
    setCopied(false);
    startAi(async () => {
      try {
        const combinedNotes = selectedObservations.join(". ");

        const res = await generateFinalPresentationReview({
          studentName,
          classCode: classCode ?? "",
          courseName: courseName ?? "",
          academicLevel: academicLevelLabel(effectiveAcademicLevel) ?? undefined,
          projectName: isFinalPresentation ? project?.name : undefined,
          projectDescription: isFinalPresentation
            ? (project?.description ?? undefined)
            : undefined,
          projectFeatures: isFinalPresentation
            ? (project?.features ?? undefined)
            : undefined,
          projectRepoUrl: isFinalPresentation
            ? (project?.repo_url ?? undefined)
            : undefined,
          projectDemoUrl: isFinalPresentation
            ? (project?.demo_url ?? undefined)
            : undefined,
          projectExtraNotes: isFinalPresentation
            ? (project?.extra_notes ?? undefined)
            : undefined,
          projectImageCount: isFinalPresentation
            ? (project?.image_urls?.length ?? 0)
            : undefined,
          presentationNotes: combinedNotes || undefined,
          gradingSummary: gradingSummary.trim() || undefined,
          priorReviews: allPriorReviews ?? [],
          currentStrengths: [],
          currentImprovements: [],
          isExam: !isFinalPresentation && Boolean(isPeriodicTest),
          isPeriodicExam,
          sessionNumber,
          sessionTitle,
          sessionContent,
          sessionContext: withSubstituteTeachingContext(
            sessionContext,
            isSubstituteTeaching
          ),
          teacherClarifications,
        });
        if (res.error) {
          setAiError(res.error);
        } else if (res.evaluation) {
          setComment(res.evaluation.comment);
          setFinalEvaluation(res.evaluation);
          try {
            localStorage.setItem(
              `eduverse_rubric_${sessionId}_${studentId}`,
              JSON.stringify(res.evaluation)
            );
          } catch {}
          setRubricModalOpen(true);
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Có lỗi khi kết nối với máy chủ AI.";
        if (
          msg.includes("504") ||
          msg.includes("unexpected response") ||
          msg.includes("Failed to fetch")
        ) {
          setAiError(
            "Máy chủ AI phản hồi quá thời gian cho phép (timeout 504). Có thể dịch vụ AI trên Render đang khởi động lại từ giấc ngủ đông, vui lòng chờ 30 giây rồi bấm thử lại!"
          );
        } else {
          setAiError(msg);
        }
      }
    });
  }

  function handleGenerate() {
    if (hasFinalEvaluation) {
      if (activeClarificationQuestions.length === 0) {
        runFinalEvaluationGeneration([]);
        return;
      }
      setClarifyDialogOpen(true);
      return;
    }

    setAiError("");
    setCopied(false);
    startAi(async () => {
      try {
        const res = await generateAiReview({
          studentName,
          sessionTitle,
          sessionContent,
          strengths: isProjectPeriod ? [] : strengths,
          improvements: isProjectPeriod ? [] : improvements,
          courseName: courseName || undefined,
          sessionNumber,
          projectName: project?.name,
          projectDescription: project?.description ?? undefined,
          projectFeatures: project?.features ?? undefined,
          projectRepoUrl: project?.repo_url ?? undefined,
          projectDemoUrl: project?.demo_url ?? undefined,
          projectExtraNotes: project?.extra_notes ?? undefined,
          projectImageCount: project?.image_urls?.length ?? 0,
          sessionContext: withSubstituteTeachingContext(
            sessionContext,
            isSubstituteTeaching
          ),
          studentNote: studentNote.trim() || undefined,
          isPeriodicTest,
          testProcessNotes: isPeriodicTest ? testProcessNotes : undefined,
          isProjectPeriod,
          projectProgressNotes: isProjectPeriod ? projectProgressNotes : undefined,
          previousComment: existing?.ai_generated_comment ?? undefined,
          priorComments,
          academicLevel: academicLevelLabel(effectiveAcademicLevel) ?? undefined,
        });
        if (res.error) {
          setAiError(res.error);
        } else {
          setComment(res.comment ?? "");
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Có lỗi khi kết nối với máy chủ AI.";
        if (
          msg.includes("504") ||
          msg.includes("unexpected response") ||
          msg.includes("Failed to fetch")
        ) {
          setAiError(
            "Máy chủ AI phản hồi quá thời gian cho phép (timeout 504). Có thể dịch vụ AI trên Render đang khởi động lại từ giấc ngủ đông, vui lòng chờ 30 giây rồi bấm thử lại!"
          );
        } else {
          setAiError(msg);
        }
      }
    });
  }

  function handleGenerateMindxLetterOnly() {
    setAiError("");
    startAiLetter(async () => {
      try {
        const combinedNotes = selectedObservations.join(". ");
        const savedDirectives = savedClarifications
          ? formatClarificationsForAi({
              coreQuestions: coreClarificationQuestions,
              answers: savedClarifications.answers,
            })
          : [];

        const res = await generateFinalPresentationReview({
          studentName,
          classCode: classCode ?? "",
          courseName: courseName ?? "",
          academicLevel: academicLevelLabel(effectiveAcademicLevel) ?? undefined,
          projectName: isFinalPresentation ? project?.name : undefined,
          projectDescription: isFinalPresentation
            ? (project?.description ?? undefined)
            : undefined,
          projectFeatures: isFinalPresentation
            ? (project?.features ?? undefined)
            : undefined,
          projectRepoUrl: isFinalPresentation
            ? (project?.repo_url ?? undefined)
            : undefined,
          projectDemoUrl: isFinalPresentation
            ? (project?.demo_url ?? undefined)
            : undefined,
          projectExtraNotes: isFinalPresentation
            ? (project?.extra_notes ?? undefined)
            : undefined,
          projectImageCount: isFinalPresentation
            ? (project?.image_urls?.length ?? 0)
            : undefined,
          presentationNotes: combinedNotes || undefined,
          gradingSummary: gradingSummary.trim() || undefined,
          priorReviews: allPriorReviews ?? [],
          currentStrengths: [],
          currentImprovements: [],
          isExam: !isFinalPresentation && Boolean(isPeriodicTest),
          isPeriodicExam,
          sessionNumber,
          sessionTitle,
          sessionContent,
          sessionContext: withSubstituteTeachingContext(
            sessionContext,
            isSubstituteTeaching
          ),
          teacherClarifications: savedDirectives,
        });

        if (res.error) {
          setAiError(res.error);
        } else if (res.evaluation?.mindx_letter) {
          setFinalEvaluation((prev) => {
            const base = prev ?? createDefaultFinalEvaluation(comment, demoRubric);
            const updated = {
              ...base,
              mindx_letter: res.evaluation!.mindx_letter,
            };
            try {
              localStorage.setItem(
                `eduverse_rubric_${sessionId}_${studentId}`,
                JSON.stringify(updated)
              );
            } catch {}
            return updated;
          });
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Có lỗi khi kết nối với máy chủ AI.";
        if (
          msg.includes("504") ||
          msg.includes("unexpected response") ||
          msg.includes("Failed to fetch")
        ) {
          setAiError(
            "Máy chủ AI phản hồi quá thời gian cho phép (timeout 504). Vui lòng đợi 30 giây rồi bấm thử lại!"
          );
        } else {
          setAiError(msg);
        }
      }
    });
  }

  /**
   * Tick "Vắng" là LƯU LUÔN, không đợi bấm nút Lưu (user chốt 2026-08-03).
   *
   * Vì sao: tick xong thì form ẩn sạch phần nhận xét, trông như đã xong việc nên
   * rất dễ bỏ qua nút Lưu — em ở lại trong bộ lọc "Chưa hoàn thành" mà GV không
   * hiểu vì sao. Bỏ tick cũng lưu lại ngay, để hai chiều đối xứng.
   *
   * Dựng FormData từ CHÍNH form (không tự ghép tay) để mọi thứ GV đang chọn dở
   * đi theo, rồi ghi đè `is_absent` — state React cập nhật bất đồng bộ nên input
   * ẩn chưa kịp mang giá trị mới.
   */
  function toggleAbsent(next: boolean) {
    setIsAbsent(next);
    // Bỏ vắng thì bỏ luôn "đã học bù" — học bù chỉ có nghĩa khi vắng.
    if (!next) setIsMakeupDone(false);
    saveAttendance(next, next && isMakeupDone);
  }

  /** Tick "Đã học bù" cũng lưu luôn — cùng lý do với tick "Vắng". */
  function toggleMakeupDone(next: boolean) {
    setIsMakeupDone(next);
    saveAttendance(true, next);
  }

  function saveAttendance(absent: boolean, makeupDone: boolean) {
    const form = formRef.current;
    if (!form) return;

    const data = new FormData(form);
    data.set("is_absent", String(absent));
    data.set("is_makeup_done", String(makeupDone));
    // PHẢI bọc trong transition: React 19 chỉ cho gọi thẳng hàm của
    // `useActionState` bên trong một transition (ngoài ra thì chỉ được truyền
    // qua prop `action`). Thiếu chỗ này là lỗi đỏ ngay khi bấm, và `pending`
    // cũng không cập nhật đúng.
    startTransition(() => formAction(data));
  }

  async function handleCopyComment() {
    await navigator.clipboard.writeText(comment);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const reviewed = isReviewed(existing);
  const levelLabel = academicLevelLabel(effectiveAcademicLevel);

  const formattedIndex =
    typeof index === "number"
      ? index < 10
        ? `0${index}`
        : String(index)
      : undefined;

  // Số cột grid Điểm mạnh/Cải thiện/Quá trình làm bài/SPCK — tùy 2 cờ buổi.
  const extraCols = (isPeriodicTest ? 1 : 0) + (isProjectPeriod ? 1 : 0);
  const gridColsClass =
    extraCols === 0
      ? "grid gap-4 sm:grid-cols-2"
      : extraCols === 1
        ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        : "grid gap-4 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <details
      ref={detailsRef}
      className={cn(
        "review-editor-item group rounded-xl border-2 transition-all duration-200 shadow-xs overflow-hidden open:overflow-visible",
        isAbsent
          ? "border-amber-500/70 dark:border-amber-500/60 bg-card"
          : state?.success || reviewed
          ? "border-emerald-600/70 dark:border-emerald-500/70 bg-card hover:border-emerald-600 dark:hover:border-emerald-400"
          : "border-slate-300 dark:border-slate-700 bg-card hover:border-primary/80 hover:shadow-sm"
      )}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3.5 sm:p-4 [&::-webkit-details-marker]:hidden select-none hover:bg-muted/30 transition-colors">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold shadow-xs transition-colors",
              isAbsent
                ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                : state?.success || reviewed
                ? "bg-emerald-600 text-white dark:bg-emerald-500"
                : "bg-muted text-muted-foreground"
            )}
            title={`Học viên số ${formattedIndex ?? ""}`}
          >
            {isAbsent ? "🚫" : state?.success || reviewed ? "✓" : formattedIndex ?? "•"}
          </span>

          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="text-sm font-bold tracking-tight text-foreground">
              {studentName}
            </span>

            {levelLabel && (
              <Badge
                variant="secondary"
                className="text-[10px] font-medium border border-border/60 bg-muted/80 text-foreground/80 px-1.5 py-0.5"
              >
                🏷️ {levelLabel}
              </Badge>
            )}

            {isAbsent ? (
              <Badge
                variant="secondary"
                className={cn(
                  "text-[10px] font-medium border px-2",
                  isMakeupDone
                    ? "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                )}
              >
                {isMakeupDone ? "Vắng · Đã học bù" : "Vắng mặt"}
              </Badge>
            ) : state?.success ? (
              <Badge className="text-[10px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/40 px-2">
                ✓ {state.success}
              </Badge>
            ) : reviewed ? (
              <Badge
                variant="secondary"
                className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-medium border border-emerald-500/40 px-2"
              >
                ✓ Đã nhận xét
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="text-[10px] text-muted-foreground border-slate-300 dark:border-slate-700 border-dashed px-1.5"
              >
                ⏳ Chưa xong
              </Badge>
            )}

            {!isAbsent &&
              projectAudit &&
              projectAudit.badges
                .filter((b) => b.tone === "warn")
                .slice(0, 2)
                .map((b) => (
                  <Badge
                    key={b.label}
                    variant="outline"
                    title={b.title}
                    className="text-[10px] font-medium border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 px-1.5 py-0.5"
                  >
                    {b.label}
                  </Badge>
                ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {comment.trim() && !isAbsent && (
            <Button
              type="button"
              variant={copied ? "default" : "outline"}
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                handleCopyComment();
              }}
              className={cn(
                "h-7 px-2.5 text-xs font-medium cursor-pointer transition-all shadow-2xs",
                copied
                  ? "bg-emerald-600 hover:bg-emerald-600 text-white border-transparent"
                  : "border-slate-300 dark:border-slate-700 hover:bg-muted text-muted-foreground hover:text-foreground"
              )}
              title="Copy nhanh nhận xét của em này"
            >
              {copied ? (
                <span className="flex items-center gap-1 font-semibold">
                  <span>✓</span> Đã copy
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <span>📋</span> Copy
                </span>
              )}
            </Button>
          )}

          <ChevronDown className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
        </div>
      </summary>

      <form
        ref={formRef}
        action={formAction}
        onSubmit={() => {
          if (detailsRef.current) {
            detailsRef.current.open = false;
          }
        }}
        className="space-y-4 border-t-2 border-slate-200 dark:border-slate-800 bg-muted/5 p-4 sm:p-5"
      >
        <input type="hidden" name="session_id" value={sessionId} />
        <input type="hidden" name="student_id" value={studentId} />
        <input type="hidden" name="is_absent" value={String(isAbsent)} />
        <input
          type="hidden"
          name="is_makeup_done"
          value={String(isAbsent && isMakeupDone)}
        />
        {extraHiddenFields &&
          Object.entries(extraHiddenFields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        {/* Bảng ĐNL lưu cùng nhận xét vào student_reviews.final_evaluation.
            Chưa khởi tạo → không gửi field, giữ nguyên cột DB. */}
        {hasFinalEvaluation && finalEvaluation && (
          <input
            type="hidden"
            name={FINAL_EVALUATION_FIELD}
            value={JSON.stringify(finalEvaluation)}
          />
        )}

        {/* Đánh vắng + Copy điểm mạnh/cải thiện (hoặc nhận xét buổi trước) + Học lực (lớp dạy thay) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <label
            className={cn(
              "flex flex-1 min-w-[230px] cursor-pointer items-center justify-between rounded-lg p-2.5 sm:px-3 text-xs sm:text-sm font-medium transition-all shadow-2xs",
              isAbsent
                ? "bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/60"
                : "bg-background/80 hover:bg-background text-muted-foreground hover:text-foreground border border-slate-300 dark:border-slate-700"
            )}
          >
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isAbsent}
                onChange={(e) => toggleAbsent(e.target.checked)}
                disabled={pending}
                className="size-4 rounded accent-primary cursor-pointer"
              />
              <span>🚫 Vắng mặt buổi này (không cần nhận xét)</span>
            </div>
            {isAbsent && (
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded">
                ✓ Đã tự động lưu
              </span>
            )}
          </label>

          {!isAbsent &&
            !hasFinalEvaluation &&
            !isProjectPeriod &&
            (copySources?.length ?? 0) > 0 && (
              <Select value="" onValueChange={copyFromSource}>
                <SelectTrigger
                  size="sm"
                  className="h-10 min-w-[235px] sm:w-auto text-xs bg-background/80 hover:bg-background border-slate-300 dark:border-slate-700 shadow-2xs cursor-pointer"
                  aria-label="Copy lựa chọn từ bạn khác hoặc buổi trước"
                >
                  <SelectValue placeholder="📋 Copy điểm mạnh/cải thiện..." />
                </SelectTrigger>
                <SelectContent>
                  {copyGroups.map(({ group, items }) => (
                    <SelectGroup key={group}>
                      <SelectLabel>{group}</SelectLabel>
                      {items.map((s) => (
                        <SelectItem key={s.key} value={s.key}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            )}

          {!isAbsent &&
            !hasFinalEvaluation &&
            isProjectPeriod &&
            priorCommentsList.length > 0 && (
              <Select value="" onValueChange={applyPriorComment}>
                <SelectTrigger
                  size="sm"
                  className="h-10 min-w-[220px] sm:w-auto text-xs bg-background/80 hover:bg-background border-slate-300 dark:border-slate-700 shadow-2xs cursor-pointer"
                  aria-label="Xem và copy nhận xét buổi trước"
                >
                  <SelectValue placeholder="📋 Nhận xét buổi trước..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>📅 Nhận xét các buổi trước của em</SelectLabel>
                    {priorCommentsList.map((item) => (
                      <SelectItem key={item.key} value={item.key}>
                        <span className="font-semibold text-foreground">
                          {item.label}:
                        </span>{" "}
                        <span className="text-muted-foreground truncate max-w-[280px]">
                          {item.preview}...
                        </span>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}

          {onAcademicLevelChange && !isAbsent && (
            <div className="flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-background/80 px-2.5 py-1.5">
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                🏷️ Học lực:
              </span>
              <Select
                value={effectiveAcademicLevel ?? "__none__"}
                disabled={levelPending}
                onValueChange={(val) => {
                  const next = val === "__none__" ? null : val;
                  setLocalAcademicLevel(next);
                  startLevelChange(async () => {
                    await onAcademicLevelChange(studentId, next);
                  });
                }}
              >
                <SelectTrigger className="h-7 w-36 text-xs">
                  <SelectValue placeholder="Chưa chọn" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Chưa chọn</SelectItem>
                  {ACADEMIC_LEVELS.map((lv) => (
                    <SelectItem key={lv.value} value={lv.value}>
                      {lv.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {isAbsent && (
          <label
            className={cn(
              "flex cursor-pointer items-center justify-between gap-2 rounded-lg p-2.5 sm:px-3 text-xs sm:text-sm font-medium transition-all shadow-2xs",
              isMakeupDone
                ? "bg-sky-500/15 text-sky-900 dark:text-sky-200 border border-sky-500/60"
                : "bg-background/80 hover:bg-background text-muted-foreground hover:text-foreground border border-slate-300 dark:border-slate-700"
            )}
          >
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isMakeupDone}
                onChange={(e) => toggleMakeupDone(e.target.checked)}
                disabled={pending}
                className="size-4 rounded accent-primary cursor-pointer"
              />
              <span>📚 Đã học bù buổi này (không cần nhận xét)</span>
            </div>
            {isMakeupDone && (
              <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-500/20 px-2 py-0.5 rounded">
                ✓ Đã tự động lưu
              </span>
            )}
          </label>
        )}

        {isAbsent && (
          <p className="rounded-lg border border-dashed border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-800 dark:text-amber-300">
            {isMakeupDone
              ? "Đã đánh dấu vắng có học bù và tự động lưu — bỏ qua khi tổng hợp tin Zalo. Ở các buổi checkpoint/cuối khóa, AI sẽ ghi em có xin phép nghỉ và đã đi học bù đầy đủ."
              : "Đã đánh dấu vắng và tự động lưu — bỏ qua khi tổng hợp tin Zalo. Nếu em đã học bù vào ngày khác, tick thêm ô \"Đã học bù\" ở trên. Bỏ chọn nếu đánh nhầm."}
          </p>
        )}

        {!isAbsent && (
          <>
            {!hasFinalEvaluation && !isProjectPeriod && (
              <>
                {strengths.map((s) => (
                  <input key={s} type="hidden" name="strengths" value={s} />
                ))}
                {improvements.map((s) => (
                  <input key={s} type="hidden" name="improvements" value={s} />
                ))}
              </>
            )}

            {!hasFinalEvaluation && isProjectPeriod && (
              <>
                {spckStrengths.map((s) => (
                  <input key={s} type="hidden" name="strengths" value={s} />
                ))}
                {spckImprovements.map((i) => (
                  <input key={i} type="hidden" name="improvements" value={i} />
                ))}
              </>
            )}

            {hasFinalEvaluation && (
              <>
                {observationStrengths.map((s) => (
                  <input key={s} type="hidden" name="strengths" value={s} />
                ))}
                {observationImprovements.map((i) => (
                  <input key={i} type="hidden" name="improvements" value={i} />
                ))}
              </>
            )}

            {/* --- BUỔI 14 (TỔNG KẾT): THUYẾT TRÌNH HOẶC BÀI KIỂM TRA CUỐI KHÓA --- */}
            {hasFinalEvaluation && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3.5">
                {/* Tiêu đề & Thông tin Buổi kiểm tra / Buổi 14 */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 pb-2.5">
                  <span className="text-sm font-bold text-primary flex items-center gap-2">
                    {isFinalPresentation ? "🎓" : "📝"} {sessionTitle}:{" "}
                    {isFinalPresentation
                      ? "Thuyết trình sản phẩm cuối khóa & Tổng kết"
                      : isPeriodicExam
                        ? "Bài kiểm tra định kỳ & Đánh giá năng lực"
                        : "Bài kiểm tra cuối khóa & Đánh giá năng lực"}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className="text-xs bg-background text-muted-foreground border-border/70"
                      title="AI tự động tổng hợp nhận xét & chuyên cần của toàn bộ các buổi trước"
                    >
                      📚 Lịch sử {allPriorReviews?.length ?? 0} buổi trước
                    </Badge>
                    {isFinalPresentation ? (
                      project ? (
                        <Badge variant="outline" className="text-xs bg-background">
                          💻 Đề tài: {project.name}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-xs text-muted-foreground bg-background"
                        >
                          Chưa nộp đề tài trên hệ thống
                        </Badge>
                      )
                    ) : isPeriodicExam ? (
                      <Badge
                        variant="outline"
                        className="text-xs bg-background text-primary border-primary/30"
                      >
                        Kiểm tra định kỳ
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-xs bg-background text-primary border-primary/30"
                      >
                        Tổng kết toàn khóa
                      </Badge>
                    )}
                  </div>
                </div>

                {isFinalPresentation && projectAudit && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {projectAudit.badges.map((b) => (
                      <Badge
                        key={b.label}
                        variant="outline"
                        title={b.title}
                        className={cn(
                          "text-[11px] font-medium px-2 py-0.5",
                          b.tone === "ok"
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : b.tone === "warn"
                              ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                              : "border-border/70 bg-background text-muted-foreground"
                        )}
                      >
                        {b.label}
                      </Badge>
                    ))}
                  </div>
                )}

                {isFinalPresentation && project && (
                  <div className="text-xs text-muted-foreground space-y-1 bg-background/80 rounded-lg p-2.5 border border-border/50">
                    {project.description && (
                      <p>
                        <strong className="text-foreground">Mô tả:</strong>{" "}
                        {project.description}
                      </p>
                    )}
                    {project.features && project.features.length > 0 && (
                      <p>
                        <strong className="text-foreground">Tính năng:</strong>{" "}
                        {project.features.join(" • ")}
                      </p>
                    )}
                  </div>
                )}

                {/* Khối tích chọn quan sát Buổi 14 (Thuyết trình hoặc Bài kiểm tra) */}
                {/* Khối tích chọn quan sát (Thuyết trình hoặc Bài kiểm tra) */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <span>{isFinalPresentation ? "🎤" : "📝"}</span>
                      <span>
                        {isFinalPresentation
                          ? "Tích chọn quan sát buổi thuyết trình & sản phẩm của em:"
                          : isPeriodicExam
                            ? "Tích chọn quan sát bài kiểm tra định kỳ của em:"
                            : "Tích chọn quan sát bài kiểm tra cuối khóa của em:"}
                      </span>
                    </Label>
                    {selectedObservations.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-muted-foreground">
                          Đã chọn:{" "}
                          <strong className="text-primary font-medium">
                            {selectedObservations.length}
                          </strong>{" "}
                          mục
                        </span>
                        <button
                          type="button"
                          onClick={() => updateSelectedObservations(() => [])}
                          className="text-[11px] text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                        >
                          ✕ Bỏ chọn tất cả
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Thanh lọc theo cấp bậc học lực cho Bài kiểm tra */}
                  {!isFinalPresentation && (
                    <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 rounded-lg bg-muted/40 border border-border/50">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[11px] font-medium text-muted-foreground px-1 hidden sm:inline">
                          Mức đánh giá:
                        </span>
                        {EXAM_LEVEL_CONFIG.map((lvl) => {
                          const count = getExamLevelSelectedCount(lvl.level);
                          const isActive = selectedExamLevel === lvl.level;
                          return (
                            <button
                              key={lvl.level}
                              type="button"
                              onClick={() => setSelectedExamLevel(lvl.level)}
                              className={cn(
                                "px-2.5 py-1 text-xs rounded-md border transition-all flex items-center gap-1.5 cursor-pointer select-none",
                                isActive
                                  ? lvl.activeClass
                                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/80"
                              )}
                            >
                              <span>{lvl.icon}</span>
                              <span>{lvl.label}</span>
                              {count > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-primary/20 text-primary">
                                  {count}
                                </span>
                              )}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setSelectedExamLevel("all")}
                          className={cn(
                            "px-2.5 py-1 text-xs rounded-md border transition-all flex items-center gap-1 cursor-pointer select-none",
                            selectedExamLevel === "all"
                              ? "bg-background text-foreground border-border shadow-2xs font-semibold"
                              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/80"
                          )}
                        >
                          <span>📋 Xem tất cả</span>
                        </button>
                      </div>

                      {academicLevel && (
                        <span className="text-[11px] text-muted-foreground px-2 py-0.5 rounded bg-background/70 border border-border/40">
                          Xếp loại học lực:{" "}
                          <strong className="text-foreground font-medium">
                            {academicLevelLabel(academicLevel)}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Danh sách các nhóm quan sát dạng DROPDOWN độc lập */}
                  <div
                    className={cn(
                      "grid gap-2.5",
                      isFinalPresentation
                        ? "grid-cols-1 md:grid-cols-3"
                        : "grid-cols-1 sm:grid-cols-2"
                    )}
                  >
                    {observationGroups.map((grp, grpIdx) => {
                      const groupSelectedItems = grp.items.filter((it) =>
                        selectedObservations.includes(it)
                      );
                      const groupSelectedCount = groupSelectedItems.length;
                      const isOpen = activeDropdown === grp.group;

                      return (
                        <div
                          key={grp.group}
                          ref={isOpen ? activeDropdownRef : undefined}
                          className={cn("relative", isOpen && "z-50")}
                        >
                          {/* Thanh Header Dropdown Trigger - Chiều cao CỐ ĐỊNH h-11, KHÔNG hiển thị ra ngoài làm giật giao diện */}
                          <button
                            type="button"
                            onClick={() =>
                              setActiveDropdown((prev) =>
                                prev === grp.group ? null : grp.group
                              )
                            }
                            title={grp.group}
                            className={cn(
                              "w-full h-11 px-3 flex items-center justify-between rounded-lg border transition-all cursor-pointer select-none bg-background",
                              isOpen
                                ? "border-primary shadow-xs ring-1 ring-primary/25"
                                : groupSelectedCount > 0
                                  ? "border-primary/50 bg-primary/5 hover:border-primary"
                                  : "border-border/70 hover:border-border hover:bg-muted/20"
                            )}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-sm shrink-0">{grp.icon}</span>
                              <span className="text-xs font-semibold text-foreground truncate">
                                {grp.group}
                              </span>
                              {groupSelectedCount > 0 && (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] px-1.5 py-0 h-4 bg-primary/15 text-primary border border-primary/30 font-semibold shrink-0"
                                >
                                  ✓ {groupSelectedCount}
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-1 text-muted-foreground shrink-0 ml-1.5">
                              <ChevronDown
                                className={cn(
                                  "size-3.5 text-primary transition-transform duration-200",
                                  isOpen && "rotate-180"
                                )}
                              />
                            </div>
                          </button>

                          {/* DROPDOWN NỔI LÊN BỀ MẶT (FLOATING OVERLAY) - Không chiếm vị trí, không đẩy các phần tử khác */}
                          {isOpen && (
                              <div
                                className={cn(
                                  "absolute top-full mt-1.5 z-50 rounded-xl border border-border bg-popover/95 backdrop-blur-md text-popover-foreground shadow-2xl ring-1 ring-black/10 dark:ring-white/10 p-3 space-y-2.5 animate-in fade-in-0 zoom-in-95 duration-150",
                                  "w-[calc(100vw-3rem)] sm:w-[450px] md:w-[480px] max-w-[520px]",
                                  grpIdx === 0
                                    ? "left-0"
                                    : grpIdx === observationGroups.length - 1
                                      ? "right-0"
                                      : "left-0 sm:left-1/2 sm:-translate-x-1/2"
                                )}
                              >
                                {/* Header của Menu nổi */}
                                <div className="flex items-center justify-between border-b border-border/50 pb-2">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="text-sm shrink-0">{grp.icon}</span>
                                    <span className="text-xs font-semibold text-foreground truncate">
                                      {grp.group}
                                    </span>
                                    {groupSelectedCount > 0 && (
                                      <Badge
                                        variant="secondary"
                                        className="text-[10px] px-1.5 py-0 h-4 bg-primary/15 text-primary border-0 font-medium shrink-0"
                                      >
                                        Đã chọn {groupSelectedCount}
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {groupSelectedCount > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          updateSelectedObservations((prev) =>
                                            prev.filter((it) => !grp.items.includes(it))
                                          );
                                        }}
                                        className="text-[11px] text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                                      >
                                        ✕ Bỏ chọn nhóm
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setActiveDropdown(null)}
                                      className="text-xs font-medium text-primary hover:text-primary/90 px-2.5 py-0.5 rounded-md bg-primary/10 hover:bg-primary/15 transition-colors cursor-pointer"
                                    >
                                      ✓ Xong
                                    </button>
                                  </div>
                                </div>

                                {/* Chỉ hiện mục đã chọn bị ẩn ở mức đánh giá khác (tránh trùng lặp với danh sách bên dưới) */}
                                {(() => {
                                  if (!grp.sections || selectedExamLevel === "all") return null;
                                  const activeSec = grp.sections.find(
                                    (s) => s.level === selectedExamLevel
                                  );
                                  const visibleSet = new Set(activeSec?.items ?? []);
                                  const hiddenSelectedItems = groupSelectedItems.filter(
                                    (it) => !visibleSet.has(it)
                                  );
                                  if (hiddenSelectedItems.length === 0) return null;
                                  return (
                                    <div className="rounded-lg border border-primary/25 bg-primary/5 p-2 space-y-1.5">
                                      <span className="text-[10px] font-semibold text-primary flex items-center gap-1">
                                        <span>✓</span> Đã chọn ở mức khác ({hiddenSelectedItems.length}) — bấm để bỏ chọn:
                                      </span>
                                      <div className="flex flex-wrap gap-1 max-h-[80px] overflow-y-auto pr-0.5">
                                        {hiddenSelectedItems.map((item) => {
                                          const isImp = isImprovementObservation(item);
                                          return (
                                            <button
                                              key={`hidden-selected-${item}`}
                                              type="button"
                                              onClick={() => toggleObservation(item)}
                                              className={cn(
                                                "text-[11px] px-2 py-0.5 rounded-full border transition-all text-left flex items-center gap-1 cursor-pointer select-none leading-tight font-medium",
                                                isImp
                                                  ? "border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200 hover:bg-amber-500/25"
                                                  : "border-primary/60 bg-primary/10 text-primary hover:bg-primary/20"
                                              )}
                                              title="Bấm để bỏ chọn mục này"
                                            >
                                              <span>{item}</span>
                                              <span className="text-[10px] opacity-75 ml-0.5">✕</span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })()}

                                {/* Nội dung danh sách tiêu chí quan sát cuộn mượt */}
                                <div className="space-y-2">
                                  {grp.sections && grp.sections.length > 0 ? (
                                    selectedExamLevel === "all" ? (
                                      <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                                        {grp.sections.map((sec) => {
                                          const levelColorClass =
                                            sec.level === "Giỏi"
                                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                                              : sec.level === "Khá"
                                                ? "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30"
                                                : sec.level === "Trung bình"
                                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                                                  : "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30";

                                          const strengths = sec.items.filter(
                                            (it) => !isImprovementObservation(it)
                                          );
                                          const improvements = sec.items.filter(
                                            isImprovementObservation
                                          );

                                          return (
                                            <div key={sec.level} className="space-y-1.5">
                                              <div className="flex items-center gap-1.5">
                                                <span className="text-xs">{sec.icon}</span>
                                                <span
                                                  className={cn(
                                                    "text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border",
                                                    levelColorClass
                                                  )}
                                                >
                                                  {sec.level}
                                                </span>
                                              </div>

                                              {/* Ưu điểm */}
                                              {strengths.length > 0 && (
                                                <div className="flex flex-wrap gap-1">
                                                  {strengths.map((item) => {
                                                    const isSelected =
                                                      selectedObservations.includes(item);
                                                    return (
                                                      <button
                                                        key={item}
                                                        type="button"
                                                        onClick={() => toggleObservation(item)}
                                                        className={cn(
                                                          "text-[11px] px-2 py-0.5 rounded-full border transition-all text-left flex items-center gap-1 cursor-pointer select-none leading-tight",
                                                          isSelected
                                                            ? "border-primary bg-primary/10 text-primary font-medium shadow-2xs ring-1 ring-primary/25"
                                                            : "border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground hover:bg-muted/30"
                                                        )}
                                                      >
                                                        <span className="text-[10px] font-bold">
                                                          {isSelected ? "✓" : "+"}
                                                        </span>
                                                        <span>{item}</span>
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                              )}

                                              {/* Cải thiện */}
                                              {improvements.length > 0 && (
                                                <div className="flex flex-wrap gap-1 pt-0.5">
                                                  {improvements.map((item) => {
                                                    const isSelected =
                                                      selectedObservations.includes(item);
                                                    return (
                                                      <button
                                                        key={item}
                                                        type="button"
                                                        onClick={() => toggleObservation(item)}
                                                        className={cn(
                                                          "text-[11px] px-2 py-0.5 rounded-full border transition-all text-left flex items-center gap-1 cursor-pointer select-none leading-tight",
                                                          isSelected
                                                            ? "border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200 font-medium shadow-2xs ring-1 ring-amber-500/30"
                                                            : "border-amber-500/30 bg-amber-500/5 text-muted-foreground hover:border-amber-500/50 hover:text-foreground hover:bg-amber-500/10"
                                                        )}
                                                      >
                                                        <span className="text-[10px] font-bold">
                                                          {isSelected ? "✓" : "💡"}
                                                        </span>
                                                        <span>{item}</span>
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                        {(() => {
                                          const activeSec = grp.sections.find(
                                            (s) => s.level === selectedExamLevel
                                          );
                                          if (!activeSec) return null;

                                          const strengths = activeSec.items.filter(
                                            (it) => !isImprovementObservation(it)
                                          );
                                          const improvements = activeSec.items.filter(
                                            isImprovementObservation
                                          );

                                          return (
                                            <>
                                              {/* Ưu điểm / Điểm làm tốt */}
                                              {strengths.length > 0 && (
                                                <div className="space-y-1">
                                                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                                    <span>✨</span> Điểm làm tốt ({strengths.length})
                                                  </span>
                                                  <div className="flex flex-wrap gap-1">
                                                    {strengths.map((item) => {
                                                      const isSelected =
                                                        selectedObservations.includes(item);
                                                      return (
                                                        <button
                                                          key={item}
                                                          type="button"
                                                          onClick={() => toggleObservation(item)}
                                                          className={cn(
                                                            "text-[11px] px-2 py-0.5 rounded-full border transition-all text-left flex items-center gap-1 cursor-pointer select-none leading-tight",
                                                            isSelected
                                                              ? "border-primary bg-primary/10 text-primary font-medium shadow-2xs ring-1 ring-primary/25"
                                                              : "border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground hover:bg-muted/30"
                                                          )}
                                                        >
                                                          <span className="text-[10px] font-bold">
                                                            {isSelected ? "✓" : "+"}
                                                          </span>
                                                          <span>{item}</span>
                                                        </button>
                                                      );
                                                    })}
                                                  </div>
                                                </div>
                                              )}

                                              {/* Cần cải thiện / Lưu ý */}
                                              {improvements.length > 0 && (
                                                <div className="space-y-1 pt-1.5 border-t border-border/30">
                                                  <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                                                    <span>💡</span> Cần lưu ý & cải thiện ({improvements.length})
                                                  </span>
                                                  <div className="flex flex-wrap gap-1">
                                                    {improvements.map((item) => {
                                                      const isSelected =
                                                        selectedObservations.includes(item);
                                                      return (
                                                        <button
                                                          key={item}
                                                          type="button"
                                                          onClick={() => toggleObservation(item)}
                                                          className={cn(
                                                            "text-[11px] px-2 py-0.5 rounded-full border transition-all text-left flex items-center gap-1 cursor-pointer select-none leading-tight",
                                                            isSelected
                                                              ? "border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200 font-medium shadow-2xs ring-1 ring-amber-500/30"
                                                              : "border-amber-500/30 bg-amber-500/5 text-muted-foreground hover:border-amber-500/50 hover:text-foreground hover:bg-amber-500/10"
                                                          )}
                                                        >
                                                          <span className="text-[10px] font-bold">
                                                            {isSelected ? "✓" : "💡"}
                                                          </span>
                                                          <span>{item}</span>
                                                        </button>
                                                      );
                                                    })}
                                                  </div>
                                                </div>
                                              )}
                                            </>
                                          );
                                        })()}
                                      </div>
                                    )
                                  ) : (() => {
                                    const strengths = grp.items.filter(
                                      (it) => !isImprovementObservation(it)
                                    );
                                    const improvements = grp.items.filter(
                                      isImprovementObservation
                                    );
                                    return (
                                      <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                                        {strengths.length > 0 && (
                                          <div className="space-y-1">
                                            <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                              <span>✨</span> Điểm làm tốt & khá ({strengths.length})
                                            </span>
                                            <div className="flex flex-wrap gap-1">
                                              {strengths.map((item) => {
                                                const isSelected =
                                                  selectedObservations.includes(item);
                                                return (
                                                  <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => toggleObservation(item)}
                                                    className={cn(
                                                      "text-[11px] px-2 py-0.5 rounded-full border transition-all text-left flex items-center gap-1 cursor-pointer select-none leading-tight",
                                                      isSelected
                                                        ? "border-primary bg-primary/10 text-primary font-medium shadow-2xs ring-1 ring-primary/25"
                                                        : "border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground hover:bg-muted/30"
                                                    )}
                                                  >
                                                    <span className="text-[10px] font-bold">
                                                      {isSelected ? "✓" : "+"}
                                                    </span>
                                                    <span>{item}</span>
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        )}

                                        {improvements.length > 0 && (
                                          <div className="space-y-1 pt-1.5 border-t border-border/30">
                                            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                                              <span>💡</span> Cần lưu ý & cải thiện ({improvements.length})
                                            </span>
                                            <div className="flex flex-wrap gap-1">
                                              {improvements.map((item) => {
                                                const isSelected =
                                                  selectedObservations.includes(item);
                                                return (
                                                  <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => toggleObservation(item)}
                                                    className={cn(
                                                      "text-[11px] px-2 py-0.5 rounded-full border transition-all text-left flex items-center gap-1 cursor-pointer select-none leading-tight",
                                                      isSelected
                                                        ? "border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200 font-medium shadow-2xs ring-1 ring-amber-500/30"
                                                        : "border-amber-500/30 bg-amber-500/5 text-muted-foreground hover:border-amber-500/50 hover:text-foreground hover:bg-amber-500/10"
                                                    )}
                                                  >
                                                    <span className="text-[10px] font-bold">
                                                      {isSelected ? "✓" : "💡"}
                                                    </span>
                                                    <span>{item}</span>
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Danh mục "Quá trình làm bài kiểm tra" từ DB (Cài đặt) */}
                  {!isFinalPresentation && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <span>🗂️</span>
                          <span>Quá trình làm bài kiểm tra (Danh mục của thầy)</span>
                        </Label>
                        <span className="text-[11px] text-muted-foreground">
                          {testProcessOptions.length} mục từ Cài đặt
                        </span>
                      </div>
                      <MultiSelect
                        options={testProcessOptions}
                        selected={selectedDbTestProcess}
                        onChange={handleDbTestProcessChange}
                        onCreate={addDbTestProcessObservation}
                        onEdit={editDbTestProcessOption}
                        onDelete={deleteCustomOption}
                        grouped={false}
                        placeholder="Tìm, chọn hoặc gõ thêm quan sát quá trình làm bài kiểm tra..."
                        emptyText="Chưa có lựa chọn — gõ trực tiếp vào ô tìm kiếm hoặc thêm ở trang Cài đặt."
                      />
                    </div>
                  )}
                </div>

                  {/* Ô gộp duy nhất cho Buổi 5, 9, 14: Mô tả bài làm / Chấm bài AI + Ghi chú riêng về em */}
                  <div className="pt-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label
                        htmlFor={`grading-summary-${studentId}`}
                        className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                      >
                        <span>📋</span>
                        <span>
                          {isFinalPresentation
                            ? "Mô tả bài làm / Ghi chú riêng về sản phẩm & phần thuyết trình của em (tùy chọn)"
                            : "Mô tả bài làm / Kết quả từ mục Chấm bài AI & ghi chú riêng về em (tùy chọn)"}
                        </span>
                      </Label>
                      {gradingSummary.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setGradingSummary("");
                            setStudentNote("");
                            try {
                              localStorage.removeItem(gradingSummaryStorageKey);
                              localStorage.removeItem(studentNoteStorageKey);
                            } catch {}
                          }}
                          className="text-[11px] text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                        >
                          ✕ Xóa nội dung
                        </button>
                      )}
                    </div>
                    <Textarea
                      id={`grading-summary-${studentId}`}
                      name="grading_summary"
                      rows={4}
                      value={gradingSummary}
                      onChange={(e) => {
                        const next = e.target.value;
                        setGradingSummary(next);
                        try {
                          if (next.trim()) {
                            localStorage.setItem(gradingSummaryStorageKey, next);
                          } else {
                            localStorage.removeItem(gradingSummaryStorageKey);
                            localStorage.removeItem(studentNoteStorageKey);
                          }
                        } catch {}
                      }}
                      placeholder={
                        isFinalPresentation
                          ? "Ghi chú thêm về sản phẩm, bản demo hoặc phong thái thuyết trình của em (VD: Có website demo định giá thẻ, tự làm web thuyết trình thay vì slide truyền thống nhưng chữ còn nhỏ, đôi lúc nói hơi vấp...) — AI sẽ tự chuyển hóa thành nhận xét tự nhiên cho phụ huynh."
                          : "Dán kết quả từ mục Chấm bài AI và/hoặc gõ ghi chú riêng về em (VD: THỰC HÀNH: 85/100..., Chưa làm BTVN 0/4 bài, hôm nay vào lớp muộn...) — AI sẽ tự chuyển hóa thuật ngữ kỹ thuật & phản ánh đúng vào nhận xét + 9 tiêu chí ĐNL."
                      }
                      className="text-xs leading-relaxed bg-background resize-y min-h-[84px]"
                    />
                    <p className="text-[11px] text-muted-foreground/85 italic flex items-start gap-1">
                      <span>💡</span>
                      <span>
                        {(allPriorReviews?.length ?? 0) > 0
                          ? `Lưu kèm buổi học — AI sẽ tự tổng hợp tình hình học tập của cả ${allPriorReviews?.length} buổi trước kết hợp toàn bộ mô tả bài làm & ghi chú riêng ở trên để viết nhận xét tự nhiên, giàu ý cho phụ huynh.`
                          : "Lưu kèm buổi học — dán kết quả từ Chấm bài AI hoặc gõ ghi chú riêng vào ô trên để AI kết hợp với lịch sử các buổi trước viết nhận xét tự nhiên cho phụ huynh."}
                      </span>
                    </p>
                  </div>
                </div>
              )}

            {/* --- CÁC BUỔI THƯỜNG (BUỔI 1 - 13): ĐIỂM MẠNH, CẦN CẢI THIỆN HOẶC SPCK --- */}
            {!hasFinalEvaluation && (
              <>
                {/* Khung quan sát: Buổi SPCK thì ẩn Điểm mạnh / Cần cải thiện, hiển thị Quan sát SPCK chia theo kỹ năng & cấp độ */}
                {isProjectPeriod ? (
                  <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-card p-4 space-y-3.5 shadow-2xs">
                    {projectAudit && (
                      <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-foreground">
                            {projectAudit.hasProject
                              ? `💻 Đề tài: ${projectAudit.cleanName}`
                              : "📋 Hồ sơ sản phẩm cuối khóa:"}
                          </span>
                          {projectAudit.badges.map((b) => (
                            <Badge
                              key={b.label}
                              variant="outline"
                              title={b.title}
                              className={cn(
                                "text-[11px] font-medium px-2 py-0.5",
                                b.tone === "ok"
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : b.tone === "warn"
                                    ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                                    : "border-border/70 bg-background text-muted-foreground"
                              )}
                            >
                              {b.label}
                            </Badge>
                          ))}
                        </div>
                        {!projectAudit.hasProject && (
                          <p className="text-[11px] text-muted-foreground">
                            Học viên chưa khai báo sản phẩm trên hệ thống — AI sẽ tự động ẩn dòng đề tài và nhắc khéo cập nhật hồ sơ dự án (thầy có thể gõ nhanh tên đề tài vào ô Ghi chú riêng nếu cần).
                          </p>
                        )}
                      </div>
                    )}

                    {/* Header & Bộ lọc cấp độ học lực */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/50 pb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <span>🎓</span> Quan sát quá trình làm đồ án (SPCK)
                        </span>
                        {projectProgressNotes.length > 0 && (
                          <Badge
                            variant="secondary"
                            className="text-xs bg-primary/15 text-primary border border-primary/25 font-semibold"
                          >
                            ✓ Đã chọn {projectProgressNotes.length}
                          </Badge>
                        )}
                      </div>

                      {/* Filter cấp độ */}
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedSpckLevel("all")}
                          className={cn(
                            "text-xs px-2.5 py-1 rounded-md border font-medium transition-all cursor-pointer",
                            selectedSpckLevel === "all"
                              ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                              : "bg-background text-muted-foreground hover:text-foreground border-border/70"
                          )}
                        >
                          Tất cả
                        </button>
                        {SPCK_LEVEL_CONFIGS.map((cfg) => {
                          const isMatch = cfg.academicLevelMatch.includes(
                            academicLevel ?? ""
                          );
                          const isSelected = selectedSpckLevel === cfg.level;
                          return (
                            <button
                              key={cfg.level}
                              type="button"
                              onClick={() => setSelectedSpckLevel(cfg.level)}
                              className={cn(
                                "text-xs px-2.5 py-1 rounded-md border transition-all cursor-pointer flex items-center gap-1",
                                isSelected
                                  ? `${cfg.badgeClass} font-semibold shadow-2xs ring-1 ring-primary/25`
                                  : "bg-background text-muted-foreground hover:text-foreground border-border/70"
                              )}
                            >
                              <span>{cfg.icon}</span>
                              <span>{cfg.label}</span>
                              {isMatch && (
                                <span className="text-[10px] ml-0.5 opacity-85 font-normal">
                                  (khớp học lực)
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Danh sách các nhóm kỹ năng */}
                    <div className="space-y-3">
                      {SPCK_SKILL_GROUPS.map((skill) => {
                        const items = spckBankItems.filter(
                          (item) =>
                            item.skillGroup === skill.value &&
                            (selectedSpckLevel === "all" ||
                              item.level === selectedSpckLevel)
                        );
                        if (items.length === 0) return null;

                        return (
                          <div key={skill.value} className="space-y-1.5">
                            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                              <span>{skill.icon}</span>
                              <span>{skill.label}</span>
                              <span className="text-[10px] text-muted-foreground font-normal">
                                ({items.length})
                              </span>
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {items.map((item) => {
                                const isSelected = projectProgressNotes.includes(
                                  item.label
                                );
                                const isImprovement = isSpckImprovement(
                                  item.label
                                );
                                return (
                                  <button
                                    key={item.label}
                                    type="button"
                                    onClick={() =>
                                      toggleProjectProgressNote(item.label)
                                    }
                                    className={cn(
                                      "text-xs px-2.5 py-1 rounded-full border transition-all text-left flex items-center gap-1.5 cursor-pointer select-none leading-tight",
                                      isSelected
                                        ? "border-primary bg-primary/10 text-primary font-medium shadow-2xs ring-1 ring-primary/25"
                                        : isImprovement
                                        ? "border-amber-500/30 bg-amber-500/5 text-muted-foreground hover:border-amber-500/50 hover:text-foreground hover:bg-amber-500/10"
                                        : "border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground hover:bg-muted/30"
                                    )}
                                  >
                                    <span className="text-[10px] font-bold">
                                      {isSelected
                                        ? "✓"
                                        : isImprovement
                                        ? "💡"
                                        : "+"}
                                    </span>
                                    <span>{item.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Danh sách đã chọn tóm tắt (nếu có) */}
                    {projectProgressNotes.length > 0 && (
                      <div className="rounded-lg border border-primary/20 bg-primary/5 p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-primary flex items-center gap-1">
                            <span>✓</span> Đã chọn {projectProgressNotes.length} quan sát SPCK:
                          </span>
                          <button
                            type="button"
                            onClick={() => updateProjectProgressNotes(() => [])}
                            className="text-[11px] text-muted-foreground hover:text-destructive underline cursor-pointer"
                          >
                            Xóa tất cả
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {projectProgressNotes.map((note) => (
                            <span
                              key={note}
                              className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                            >
                              <span>{note}</span>
                              <button
                                type="button"
                                onClick={() => toggleProjectProgressNote(note)}
                                className="hover:text-destructive cursor-pointer ml-0.5 font-bold"
                                aria-label={`Bỏ chọn ${note}`}
                              >
                                ✕
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Gõ thêm quan sát tự do */}
                    <div className="pt-1 flex gap-2">
                      <Input
                        value={customSpckInput}
                        onChange={(e) => setCustomSpckInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustomSpckNote();
                          }
                        }}
                        placeholder="Gõ thêm quan sát khác về đồ án của em rồi nhấn Thêm hoặc Enter..."
                        className="h-8 text-xs bg-background flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddCustomSpckNote}
                        disabled={!customSpckInput.trim()}
                        className="h-8 text-xs cursor-pointer"
                      >
                        Thêm
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* Giao diện chuẩn cho các buổi khác: Điểm mạnh & Cần cải thiện */
                  <div className={gridColsClass}>
                    <div className="space-y-1.5">
                      <p className="flex h-7 items-center text-sm font-medium">💪 Điểm mạnh</p>
                      <MultiSelect
                        options={strengthOptions}
                        selected={strengths}
                        onChange={setStrengths}
                        onCreate={addCustomStrength}
                        onEdit={editCustomOption}
                        onDelete={deleteCustomOption}
                        placeholder="Chọn hoặc gõ điểm mạnh..."
                        emptyText="Chưa có lựa chọn — thêm trong trang Cài đặt."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <p className="flex h-7 items-center text-sm font-medium">🎯 Cần cải thiện</p>
                      <MultiSelect
                        options={improvementOptions}
                        selected={improvements}
                        onChange={setImprovements}
                        onCreate={addCustomImprovement}
                        onEdit={editCustomOption}
                        onDelete={deleteCustomOption}
                        placeholder="Chọn hoặc gõ điểm cần cải thiện..."
                        emptyText="Chưa có lựa chọn — thêm trong trang Cài đặt."
                      />
                    </div>
                    {isPeriodicTest && (
                      <div className="space-y-1.5">
                        <div className="flex h-7 items-center">
                          <Label>📝 Quá trình làm bài kiểm tra</Label>
                        </div>
                        <MultiSelect
                          options={testProcessOptions}
                          selected={testProcessNotes}
                          onChange={setTestProcessNotes}
                          onCreate={addCustomTestProcessNote}
                          onEdit={editCustomOption}
                          onDelete={deleteCustomOption}
                          placeholder="Chọn hoặc gõ quan sát về bài kiểm tra..."
                          emptyText="Chưa có lựa chọn — thêm trong trang Cài đặt."
                        />
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Ghi chú riêng cho từng em (chỉ hiển thị ở buổi thường & buổi SPCK — ở Buổi 5, 9, 14 đã gộp chung vào ô trên) */}
            {!hasFinalEvaluation && (
              <div className="space-y-1.5 rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label
                    htmlFor={`student-note-${studentId}`}
                    className="text-xs font-semibold text-foreground flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>📝</span>
                    <span>Ghi chú riêng về em (khi ô tích chưa có)</span>
                  </Label>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] text-muted-foreground italic">
                      Lưu kèm buổi học &amp; chỉ gửi cho AI hiểu bối cảnh khi tạo nhận xét
                    </span>
                    {studentNote.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setStudentNote("");
                          try {
                            localStorage.removeItem(studentNoteStorageKey);
                          } catch {}
                        }}
                        className="text-[11px] text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                      >
                        ✕ Xóa
                      </button>
                    )}
                  </div>
                </div>
                <Textarea
                  id={`student-note-${studentId}`}
                  name="student_note"
                  rows={3}
                  value={studentNote}
                  onChange={(e) => {
                    const next = e.target.value;
                    setStudentNote(next);
                    try {
                      if (next.trim()) {
                        localStorage.setItem(studentNoteStorageKey, next);
                      } else {
                        localStorage.removeItem(studentNoteStorageKey);
                      }
                    } catch {}
                  }}
                  placeholder="VD: Em tự làm thêm giao diện đẹp, hôm nay hơi mệt nhưng vẫn cố gắng nghe giảng, em quên chuột nên thao tác chậm..."
                  className="min-h-[76px] max-h-[220px] resize-y overflow-y-auto text-xs leading-relaxed bg-background"
                />
              </div>
            )}

            {/* --- NHẬN XÉT GỬI PHỤ HUYNH --- */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label
                  htmlFor={`comment-${studentId}`}
                  className="text-sm font-bold text-foreground flex items-center gap-1.5"
                >
                  <span>💬</span> Lời nhận xét
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant={lmsSent ? "default" : "outline"}
                    size="sm"
                    onClick={handlePushStudentToLms}
                    disabled={!comment.trim() && !finalEvaluation}
                    className={cn(
                      "h-8 px-2.5 text-xs font-semibold cursor-pointer transition-all shadow-2xs",
                      lmsSent
                        ? "bg-emerald-600 hover:bg-emerald-600 text-white border-transparent"
                        : "border-indigo-500/40 bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300"
                    )}
                    title="Gửi nhận xét của em này sang giao diện MindX LMS (bạn tự soát và bấm Save)"
                  >
                    {lmsSent ? "✓ Đã gửi LMS" : "🚀 Gửi LMS"}
                  </Button>
                  <Button
                    type="button"
                    variant={copied ? "default" : "outline"}
                    size="sm"
                    onClick={handleCopyComment}
                    disabled={!comment}
                    className={cn(
                      "h-8 px-2.5 text-xs font-medium cursor-pointer transition-all shadow-2xs",
                      copied
                        ? "bg-emerald-600 hover:bg-emerald-600 text-white border-transparent"
                        : "border-border/70 hover:bg-muted text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {copied ? "✓ Đã copy" : "📋 Copy"}
                  </Button>
                  {hasFinalEvaluation && activeSavedClarificationsCount > 0 && (
                    <Badge
                      variant="secondary"
                      onClick={() => setClarifyDialogOpen(true)}
                      className="h-7 px-2 text-[11px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 cursor-pointer hover:bg-emerald-500/25"
                      title="Đã lưu câu trả lời làm rõ cho em này — bấm để xem hoặc sửa lại trước khi tạo"
                    >
                      ✓ Đã làm rõ ({activeSavedClarificationsCount})
                    </Badge>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleGenerate}
                    disabled={aiPending}
                    className="h-8 px-3 text-xs font-semibold cursor-pointer bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs transition-all flex items-center gap-1.5"
                  >
                    {aiPending ? (
                      <span className="flex items-center gap-1.5">
                        <span className="animate-spin">⏳</span> AI đang viết...
                      </span>
                    ) : isFinalPresentation ? (
                      "✨ AI tổng kết Buổi 14 & Đánh giá năng lực"
                    ) : isPeriodicExam ? (
                      "✨ AI đánh giá bài kiểm tra & Năng lực"
                    ) : (
                      "✨ AI tạo nhận xét"
                    )}
                  </Button>
                </div>
              </div>
              <div className="relative">
                <Textarea
                  id={`comment-${studentId}`}
                  name="ai_comment"
                  rows={hasFinalEvaluation ? 7 : 4}
                  value={comment}
                  onChange={(e) => {
                    setComment(e.target.value);
                    setCopied(false);
                  }}
                  placeholder={
                    hasFinalEvaluation
                      ? hideDemoScore
                        ? isPeriodicExam
                          ? "Bấm 'AI đánh giá bài kiểm tra' để sinh nhận xét bài kiểm tra định kỳ và bảng Đánh Giá Năng Lực..."
                          : "Bấm 'AI tổng kết bài thi' để sinh nhận xét toàn khóa và bảng Đánh Giá Năng Lực..."
                        : "Bấm 'AI tổng kết Buổi 14' để sinh nhận xét toàn khóa và bảng ĐNL / Demo Score..."
                      : "Bấm 'AI tạo nhận xét' rồi chỉnh sửa lại theo ý bạn..."
                  }
                  className="text-sm leading-relaxed text-foreground bg-background border border-slate-300 dark:border-slate-700 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary rounded-lg p-3 min-h-[110px] shadow-2xs resize-y"
                />
                {comment.trim() && (
                  <span className="absolute bottom-2 right-2.5 text-[10px] text-muted-foreground/60 pointer-events-none">
                    {comment.length} ký tự
                  </span>
                )}
              </div>
              {aiError && <p className="text-sm text-destructive">{aiError}</p>}

              {/* Banner & Popup Modal Bảng Đánh Giá Năng Lực & Tổng Điểm */}
              {hasFinalEvaluation && (
                <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-card p-3.5 shadow-2xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="text-xl leading-none pt-0.5">📊</span>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-foreground">
                            Bảng Đánh Giá Năng Lực {hideDemoScore ? "(9 tiêu chí)" : "& Điểm Tổng Kết"}
                          </span>
                          {finalEvaluation && finalEvaluationSaved ? (
                            <Badge
                              variant="secondary"
                              className="text-[10px] h-4.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-medium"
                            >
                              ✓ Đã lưu
                            </Badge>
                          ) : finalEvaluation ? (
                            <Badge
                              variant="secondary"
                              className="text-[10px] h-4.5 bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20 font-medium"
                              title="Bảng đánh giá mới nằm trên trình duyệt này — bấm Lưu nhận xét để lưu lên hệ thống."
                            >
                              ● Chưa lưu
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] h-4.5 text-muted-foreground">
                              Chưa khởi tạo
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {finalEvaluation
                            ? hideDemoScore
                              ? isPeriodicExam
                                ? "Đã đánh giá 9 tiêu chí ĐNL bài kiểm tra định kỳ. Bấm để xem hoặc chỉnh sửa chi tiết."
                                : "Đã đánh giá 9 tiêu chí ĐNL chuẩn Denise LMS. Bấm để xem hoặc chỉnh sửa chi tiết."
                              : `Tổng điểm: ${finalEvaluation.demo_score.total.toFixed(1)}/10 (Demo: ${finalEvaluation.demo_score.demo_total.toFixed(1)}, Kiến thức: ${finalEvaluation.demo_score.knowledge_score.toFixed(1)}). Bấm để xem hoặc chỉnh sửa.`
                            : "Khung điểm và 9 tiêu chí ĐNL sẽ được AI tự động tạo khi sinh nhận xét, hoặc bạn có thể mở popup để chấm thủ công."}
                        </p>
                      </div>
                    </div>

                    <Dialog open={rubricModalOpen} onOpenChange={setRubricModalOpen}>
                      <DialogTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const preloaded = PRELOADED_MINDX_LETTERS[studentId];
                            if (!finalEvaluation) {
                              const initial = createDefaultFinalEvaluation(comment, demoRubric);
                              if (preloaded) {
                                initial.mindx_letter = preloaded;
                              }
                              setFinalEvaluation(initial);
                              try {
                                localStorage.setItem(
                                  `eduverse_rubric_${sessionId}_${studentId}`,
                                  JSON.stringify(initial)
                                );
                              } catch {}
                            } else if (
                              preloaded &&
                              (!finalEvaluation.mindx_letter ||
                                !finalEvaluation.mindx_letter.learned_from_mindx?.trim())
                            ) {
                              const updated = {
                                ...finalEvaluation,
                                mindx_letter: preloaded,
                              };
                              setFinalEvaluation(updated);
                              try {
                                localStorage.setItem(
                                  `eduverse_rubric_${sessionId}_${studentId}`,
                                  JSON.stringify(updated)
                                );
                              } catch {}
                            }
                            setRubricModalOpen(true);
                          }}
                          className="text-xs font-medium cursor-pointer border-primary/30 text-primary hover:bg-primary/10 hover:text-primary shrink-0"
                        >
                          {finalEvaluation ? "📝 Mở Bảng Đánh Giá (Popup)" : "📊 Khởi tạo & Mở Bảng Đánh Giá"}
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-4xl max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden">
                        <DialogHeader className="p-4 border-b bg-muted/30">
                          <DialogTitle className="text-base font-semibold flex items-center gap-2">
                            <span>📊</span> Bảng Đánh Giá Năng Lực {hideDemoScore ? "" : "& Tổng Điểm"} — {studentName}
                          </DialogTitle>
                          <DialogDescription className="text-xs">
                            {hideDemoScore
                              ? isPeriodicExam
                                ? "Khung 9 tiêu chí Đánh Giá Năng Lực (chuẩn Denise LMS) áp dụng cho bài kiểm tra định kỳ."
                                : "Khung 9 tiêu chí Đánh Giá Năng Lực (chuẩn Denise LMS) áp dụng cho bài kiểm tra cuối khóa."
                              : "Khung 9 tiêu chí Đánh Giá Năng Lực và Điểm Demo Thuyết Trình chuẩn Denise LMS."}
                          </DialogDescription>
                        </DialogHeader>

                        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                          {finalEvaluation && (
                            <PresentationEvaluationCard
                              demoRubric={demoRubric}
                              studentName={studentName}
                              data={finalEvaluation}
                              hideDemoScore={hideDemoScore}
                              isPeriodicExam={isPeriodicExam}
                              onGenerateMindxLetter={
                                isFinalPresentation
                                  ? handleGenerateMindxLetterOnly
                                  : undefined
                              }
                              isGeneratingMindxLetter={aiLetterPending}
                              onChange={(updated) => {
                                setFinalEvaluation(updated);
                                try {
                                  localStorage.setItem(
                                    `eduverse_rubric_${sessionId}_${studentId}`,
                                    JSON.stringify(updated)
                                  );
                                } catch {}
                              }}
                            />
                          )}
                        </div>

                        <DialogFooter className="m-0 mx-0 mb-0 px-4 py-3 border-t bg-muted/30 flex flex-row items-center justify-between sm:justify-between gap-3 shrink-0 rounded-b-xl">
                          {finalEvaluationSaved ? (
                            <span className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                              <span>✓</span>
                              <span>Đã lưu lên hệ thống — mở trên máy khác vẫn thấy.</span>
                            </span>
                          ) : (
                            <span className="text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                              <span>💾</span>
                              <span>
                                Chưa lưu lên hệ thống (mới nháp trên trình duyệt này) — bấm{" "}
                                <strong>Lưu nhận xét</strong> để lưu.
                              </span>
                            </span>
                          )}
                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              type="button"
                              variant={lmsSent ? "default" : "outline"}
                              size="sm"
                              onClick={handlePushStudentToLms}
                              className={cn(
                                "text-xs font-semibold cursor-pointer",
                                lmsSent
                                  ? "bg-emerald-600 hover:bg-emerald-600 text-white border-transparent"
                                  : "border-indigo-500/40 bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300"
                              )}
                            >
                              {lmsSent ? "✓ Đã gửi sang LMS" : "🚀 Gửi em này sang LMS"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setRubricModalOpen(false)}
                              className="text-xs cursor-pointer shrink-0"
                            >
                              Đóng
                            </Button>
                          </div>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Đánh vắng đã tự lưu lúc tick nên không còn gì để bấm — giấu nút đi
            thay vì để một nút không có việc gì làm. */}
        <div className="flex items-center gap-3 pt-1">
          {!isAbsent && (
            <Button
              type="submit"
              size="sm"
              disabled={pending}
              className="h-9 px-4 text-xs font-semibold cursor-pointer bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs flex items-center gap-1.5"
            >
              {pending ? (
                <span className="flex items-center gap-1.5">
                  <span className="animate-spin">⏳</span> Đang lưu...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <span>💾</span> Lưu nhận xét
                </span>
              )}
            </Button>
          )}
          <FormMessage result={state} />
        </div>
      </form>
      <LmsInstallDialog
        open={lmsInstallOpen}
        onOpenChange={setLmsInstallOpen}
      />
      {hasFinalEvaluation && (
        <ReviewClarificationDialog
          open={clarifyDialogOpen}
          onOpenChange={setClarifyDialogOpen}
          studentName={studentName}
          isFinalPresentation={Boolean(isFinalPresentation)}
          projectName={project?.name}
          coreQuestions={coreClarificationQuestions}
          personalizationContext={{
            courseName: courseName ?? "",
            sessionNumber,
            academicLevel: academicLevelLabel(effectiveAcademicLevel) ?? null,
            observations: selectedObservations,
            gradingSummary,
            projectDescription: project?.description ?? null,
            priorReviews: allPriorReviews ?? [],
          }}
          savedState={savedClarifications}
          isGeneratingReview={aiPending}
          onConfirmGenerate={(directives, nextState) => {
            setSavedClarifications(nextState);
            writeClarificationStateToStorage(sessionId, studentId, nextState);
            runFinalEvaluationGeneration(directives);
          }}
          onSkipGenerate={() => runFinalEvaluationGeneration([])}
        />
      )}
    </details>
  );
}
