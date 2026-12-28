"use client";

import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { personalizeClarificationQuestions } from "@/lib/actions/reviews";
import {
  applyPersonalizedClarifications,
  buildClarificationPriorHighlights,
  buildClarificationQuestionPayload,
  buildInitialClarificationAnswers,
  type ClarificationPriorReviewSlice,
  type ClarificationAnswerEntry,
  type CoreClarificationQuestion,
  CUSTOM_CLARIFICATION_OPTION_ID,
  clarificationPersonalizationSignature,
  formatClarificationsForAi,
  getActiveClarificationQuestions,
  type PersonalizedClarificationText,
  type StudentClarificationState,
} from "@/lib/review-clarifications";
import { cn } from "@/lib/utils";

/** Dữ liệu về học viên để AI viết lại lời câu hỏi cho sát riêng em đó. */
export interface ClarificationPersonalizationContext {
  courseName?: string;
  sessionNumber?: number;
  academicLevel?: string | null;
  observations: string[];
  gradingSummary: string;
  projectDescription?: string | null;
  priorReviews: ClarificationPriorReviewSlice[];
}

type PersonalizeStatus = "idle" | "loading" | "done" | "error";

interface ReviewClarificationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentName: string;
  isFinalPresentation: boolean;
  projectName?: string | null;
  coreQuestions: CoreClarificationQuestion[];
  personalizationContext: ClarificationPersonalizationContext;
  savedState: StudentClarificationState | null;
  isGeneratingReview: boolean;
  onConfirmGenerate: (
    clarifications: string[],
    nextState: StudentClarificationState
  ) => void;
  onSkipGenerate: () => void;
}

export function ReviewClarificationDialog({
  open,
  onOpenChange,
  studentName,
  isFinalPresentation,
  projectName,
  coreQuestions,
  personalizationContext,
  savedState,
  isGeneratingReview,
  onConfirmGenerate,
  onSkipGenerate,
}: ReviewClarificationDialogProps) {
  // AI rewrites only the wording; answers are still formatted from the
  // original `coreQuestions` so the options/scores never depend on it.
  const signature = clarificationPersonalizationSignature(coreQuestions);
  const personalizedCache = useRef(
    new Map<string, PersonalizedClarificationText[]>()
  );
  const [personalized, setPersonalized] = useState<{
    signature: string;
    items: PersonalizedClarificationText[];
  } | null>(null);
  const [personalizeStatus, setPersonalizeStatus] =
    useState<PersonalizeStatus>("idle");
  const [personalizeError, setPersonalizeError] = useState("");

  // Read the latest context inside the effect without re-running it on every
  // keystroke in the notes box — only opening the popup (or a changed set of
  // questions) triggers a rewrite.
  const contextRef = useRef(personalizationContext);
  contextRef.current = personalizationContext;
  const coreQuestionsRef = useRef(coreQuestions);
  coreQuestionsRef.current = coreQuestions;

  useEffect(() => {
    if (!open) return;
    const questions = buildClarificationQuestionPayload(
      coreQuestionsRef.current
    );
    if (questions.length === 0) return;

    const cached = personalizedCache.current.get(signature);
    if (cached) {
      setPersonalized({ signature, items: cached });
      setPersonalizeStatus("done");
      return;
    }

    let cancelled = false;
    setPersonalizeStatus("loading");
    setPersonalizeError("");
    const ctx = contextRef.current;
    personalizeClarificationQuestions({
      courseName: ctx.courseName,
      isFinalPresentation,
      sessionNumber: ctx.sessionNumber ?? null,
      academicLevel: ctx.academicLevel ?? null,
      observations: ctx.observations,
      gradingSummary: ctx.gradingSummary,
      projectName: isFinalPresentation ? (projectName ?? null) : null,
      projectDescription: isFinalPresentation
        ? (ctx.projectDescription ?? null)
        : null,
      priorHighlights: buildClarificationPriorHighlights(ctx.priorReviews),
      questions,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.error || !res.questions) {
          setPersonalizeStatus("error");
          setPersonalizeError(res.error ?? "");
          return;
        }
        personalizedCache.current.set(signature, res.questions);
        setPersonalized({ signature, items: res.questions });
        setPersonalizeStatus("done");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("personalizeClarificationQuestions failed", err);
        setPersonalizeStatus("error");
        setPersonalizeError("");
      });

    return () => {
      cancelled = true;
    };
  }, [open, signature, isFinalPresentation, projectName]);

  const displayQuestions = applyPersonalizedClarifications(
    coreQuestions,
    personalized?.signature === signature ? personalized.items : null
  );
  const isPersonalizing = personalizeStatus === "loading";

  const activeQuestions = getActiveClarificationQuestions(displayQuestions);
  const conflictQuestions = activeQuestions.filter(
    (q) => q.status === "conflict"
  );
  const missingQuestions = activeQuestions.filter(
    (q) => q.status === "missing"
  );

  const [answers, setAnswers] = useState<
    Record<string, ClarificationAnswerEntry>
  >(() => buildInitialClarificationAnswers(activeQuestions, savedState));

  useEffect(() => {
    if (!open) return;
    setAnswers(
      buildInitialClarificationAnswers(
        getActiveClarificationQuestions(coreQuestions),
        savedState
      )
    );
  }, [open, coreQuestions, savedState]);

  function toggleOption(questionId: string, optionId: string) {
    setAnswers((prev) => {
      const current = prev[questionId];
      // Bấm lại vào phương án đang chọn sẽ bỏ chọn câu đó (nếu giáo viên không muốn chốt câu này)
      if (
        current?.optionId === optionId &&
        optionId !== CUSTOM_CLARIFICATION_OPTION_ID
      ) {
        const next = { ...prev };
        delete next[questionId];
        return next;
      }
      return {
        ...prev,
        [questionId]: {
          optionId,
          customText: prev[questionId]?.customText,
        },
      };
    });
  }

  function updateCustomText(questionId: string, text: string) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        optionId: CUSTOM_CLARIFICATION_OPTION_ID,
        customText: text,
      },
    }));
  }

  function handleConfirm() {
    const nextState: StudentClarificationState = { answers };
    const formatted = formatClarificationsForAi({
      coreQuestions,
      answers,
    });
    onConfirmGenerate(formatted, nextState);
  }

  const answeredCount = activeQuestions.filter((q) => {
    const entry = answers[q.id];
    if (!entry?.optionId) return false;
    if (entry.optionId === CUSTOM_CLARIFICATION_OPTION_ID) {
      return Boolean(entry.customText?.trim());
    }
    return true;
  }).length;

  function renderQuestionCard(q: CoreClarificationQuestion) {
    const current = answers[q.id];
    const isCustomSelected =
      current?.optionId === CUSTOM_CLARIFICATION_OPTION_ID;
    const isConflict = q.status === "conflict";

    return (
      <div
        key={q.id}
        className={cn(
          "rounded-xl border p-3.5 space-y-2.5 shadow-2xs",
          isConflict
            ? "border-rose-500/45 bg-rose-500/[0.03]"
            : "border-border/80 bg-card"
        )}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
              {q.icon} {q.skillBadge}
            </span>
            {isConflict ? (
              <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-500/15 px-2 py-0.5 rounded-full">
                ⚠️ Tham số mâu thuẫn
              </span>
            ) : (
              <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full">
                Chưa truyền thông tin
              </span>
            )}
          </div>
          <p
            className={cn(
              "text-xs sm:text-[13px] font-semibold text-foreground leading-snug pt-0.5 transition-opacity",
              isPersonalizing && "animate-pulse opacity-60"
            )}
          >
            {q.question}
          </p>
          {q.statusReason && (
            <p
              className={cn(
                "text-[11px] rounded-md px-2 py-1 border",
                isConflict
                  ? "text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/25"
                  : "text-muted-foreground bg-muted/40 border-border/60"
              )}
            >
              {isConflict ? "⚠️ " : "💡 "}
              {q.statusReason}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          {q.options.map((opt) => {
            const isSelected = current?.optionId === opt.id;
            const isRecommended = q.recommendedOptionId === opt.id;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleOption(q.id, opt.id)}
                className={cn(
                  "w-full text-left rounded-lg border px-3 py-2 transition-all cursor-pointer flex items-start gap-2.5",
                  isSelected
                    ? "border-primary bg-primary/8 ring-1 ring-primary/25 shadow-2xs"
                    : "border-border/60 bg-background/80 hover:border-primary/40 hover:bg-muted/30"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/40"
                  )}
                >
                  {isSelected && (
                    <span className="size-1.5 rounded-full bg-primary-foreground" />
                  )}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "text-xs font-medium leading-snug",
                        isSelected
                          ? "text-primary font-semibold"
                          : "text-foreground"
                      )}
                    >
                      {opt.label}
                    </span>
                    {isRecommended && (
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1.5 py-0 h-4 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0 font-semibold"
                      >
                        {isConflict ? "Đề xuất dung hòa" : "Đề xuất"}
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    {opt.description}
                  </p>
                </div>
              </button>
            );
          })}

          <div
            onClick={() => {
              if (!isCustomSelected) {
                toggleOption(q.id, CUSTOM_CLARIFICATION_OPTION_ID);
              }
            }}
            className={cn(
              "rounded-lg border px-3 py-2 transition-all cursor-pointer space-y-1.5",
              isCustomSelected
                ? "border-primary bg-primary/8 ring-1 ring-primary/25 shadow-2xs"
                : "border-dashed border-border/70 bg-background/60 hover:border-primary/40"
            )}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                  isCustomSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-muted-foreground/40"
                )}
              >
                {isCustomSelected && (
                  <span className="size-1.5 rounded-full bg-primary-foreground" />
                )}
              </span>
              <span
                className={cn(
                  "text-xs font-medium",
                  isCustomSelected
                    ? "text-primary font-semibold"
                    : "text-muted-foreground"
                )}
              >
                ✏️ Khác (gõ nhanh nhận định riêng của thầy...)
              </span>
            </div>
            {isCustomSelected && (
              <Input
                autoFocus
                value={current?.customText ?? ""}
                onChange={(e) => updateCustomText(q.id, e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder={q.customPlaceholder}
                className="h-8 text-xs bg-background"
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-4 py-3.5 sm:px-5 border-b bg-muted/30 space-y-1">
          <DialogTitle className="text-sm sm:text-base font-bold flex items-center gap-2 pr-6">
            <span>🎯</span>
            <span>Làm rõ thông tin còn thiếu / mâu thuẫn — {studentName}</span>
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {isFinalPresentation && projectName
              ? `Đề tài: "${projectName}" — Hệ thống chỉ hỏi nhanh những kỹ năng/nề nếp chưa được tích chọn hoặc đang có tín hiệu trái ngược để AI chấm chuẩn 9 tiêu chí ĐNL.`
              : "Hệ thống chỉ hỏi nhanh những kỹ năng/nề nếp chưa có tham số truyền vào hoặc đang mâu thuẫn (các mục thầy đã tích rõ được giữ nguyên, không hỏi lại)."}
          </DialogDescription>
          {personalizeStatus === "loading" && (
            <p className="text-[11px] text-primary font-medium">
              <span className="animate-spin inline-block">⏳</span> AI đang viết
              lại câu hỏi cho riêng em này… (thầy vẫn chọn đáp án được ngay)
            </p>
          )}
          {personalizeStatus === "done" && (
            <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
              ✨ Câu hỏi đã được AI viết riêng theo dữ liệu của em — đáp án và
              mức điểm giữ nguyên.
            </p>
          )}
          {personalizeStatus === "error" && (
            <p className="text-[11px] text-muted-foreground">
              Đang dùng câu hỏi mặc định
              {personalizeError ? ` (${personalizeError})` : ""}.
            </p>
          )}
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {conflictQuestions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  ⚠️ Tham số đang mâu thuẫn ({conflictQuestions.length} mục)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Chọn phương án đúng thực tế nhất
                </span>
              </div>
              {conflictQuestions.map(renderQuestionCard)}
            </div>
          )}

          {missingQuestions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  📋 Thông tin chưa truyền vào ({missingQuestions.length} mục)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Chọn 1 chạm hoặc bỏ trống nếu không cần
                </span>
              </div>
              {missingQuestions.map(renderQuestionCard)}
            </div>
          )}
        </div>

        <DialogFooter className="m-0 mx-0 mb-0 px-4 py-3.5 sm:px-5 border-t bg-muted/35 flex flex-row flex-wrap items-center justify-between sm:justify-between gap-3 shrink-0 rounded-b-xl">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isGeneratingReview}
            onClick={onSkipGenerate}
            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Bỏ qua &amp; Tạo ngay
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isGeneratingReview}
              onClick={() => onOpenChange(false)}
              className="text-xs cursor-pointer"
            >
              Đóng
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isGeneratingReview}
              onClick={handleConfirm}
              className="text-xs font-semibold cursor-pointer bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
            >
              {isGeneratingReview ? (
                <span className="flex items-center gap-1.5">
                  <span className="animate-spin">⏳</span> AI đang tạo...
                </span>
              ) : answeredCount > 0 ? (
                `✨ Xác nhận (${answeredCount}) & Tạo đánh giá`
              ) : (
                "✨ Tạo đánh giá ngay"
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
