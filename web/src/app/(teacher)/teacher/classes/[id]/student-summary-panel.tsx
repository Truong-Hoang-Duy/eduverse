"use client";

import {
  Check,
  Copy,
  FileDown,
  FileText,
  Loader2,
  Pencil,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  generateStudentSummary,
  refineStudentSummarySection,
  type StudentSummary,
  type StudentSummaryMeta,
} from "@/lib/actions/reviews";
import {
  downloadStudentSummaryDocx,
  formatSummaryAttendanceLine,
  printStudentSummaryPdf,
} from "@/lib/student-summary-export";

const PARENT_FRIENDLY_STORAGE_KEY = "eduverse_summary_parent_friendly";

const SECTIONS: { key: keyof StudentSummary; label: string }[] = [
  { key: "qua_trinh_hoc", label: "Trong quá trình học" },
  { key: "diem_manh", label: "Điểm mạnh" },
  { key: "diem_yeu", label: "Điểm cần cải thiện" },
  { key: "dinh_huong", label: "Định hướng sắp tới" },
  { key: "kho_khan", label: "Khó khăn cần hỗ trợ" },
];

/** Không kèm tiêu đề/tên học viên — GV dán trực tiếp vào tin nhắn phụ huynh. */
function toCopyText(summary: StudentSummary): string {
  return SECTIONS.map(
    (s) => `${s.label.toUpperCase()}:\n${summary[s.key]}`
  ).join("\n\n");
}

export interface SummaryReportContext {
  classCode?: string;
  courseCode?: string;
  courseName?: string;
  totalSessions?: number;
}

export function StudentSummaryPanel({
  classId,
  students,
  lockedStudent,
  reportContext,
}: {
  classId: string;
  students: { id: string; fullName: string }[];
  /** Trang hồ sơ 1 học viên: khóa cứng vào em này, ẩn dropdown chọn. */
  lockedStudent?: { id: string; fullName: string };
  reportContext?: SummaryReportContext;
}) {
  const [studentId, setStudentId] = useState(lockedStudent?.id ?? "");
  const [parentFriendly, setParentFriendly] = useState(true);
  const [summary, setSummary] = useState<StudentSummary | null>(null);
  const [summaryMeta, setSummaryMeta] = useState<StudentSummaryMeta | null>(
    null
  );
  const [isEditing, setIsEditing] = useState(false);
  const [refiningMap, setRefiningMap] = useState<
    Partial<Record<keyof StudentSummary, boolean>>
  >({});
  const [undoMap, setUndoMap] = useState<
    Partial<Record<keyof StudentSummary, string>>
  >({});
  const [sectionErrors, setSectionErrors] = useState<
    Partial<Record<keyof StudentSummary, string>>
  >({});
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, startGenerate] = useTransition();

  useEffect(() => {
    const saved = window.localStorage.getItem(PARENT_FRIENDLY_STORAGE_KEY);
    if (saved === "0") {
      setParentFriendly(false);
    } else if (saved === "1") {
      setParentFriendly(true);
    }
  }, []);

  function handleParentFriendlyChange(checked: boolean) {
    setParentFriendly(checked);
    window.localStorage.setItem(
      PARENT_FRIENDLY_STORAGE_KEY,
      checked ? "1" : "0"
    );
  }

  const studentName =
    lockedStudent?.fullName ??
    students.find((s) => s.id === studentId)?.fullName ??
    "Học viên";

  function resolveExportMeta(): StudentSummaryMeta {
    if (summaryMeta) {
      return {
        ...summaryMeta,
        studentName,
      };
    }
    return {
      studentName,
      classCode: reportContext?.classCode ?? "",
      courseCode: reportContext?.courseCode ?? "",
      courseName: reportContext?.courseName ?? "",
      teacherName: "",
      totalSessions: reportContext?.totalSessions ?? 0,
      reviewedSessionsCount: 0,
      attendedSessionsCount: 0,
      makeupSessionsCount: 0,
      absentUnexcusedCount: 0,
      parentFriendly,
      generatedAtIso: new Date().toISOString(),
    };
  }

  function handleGenerate() {
    setError("");
    setSummary(null);
    setSummaryMeta(null);
    setIsEditing(false);
    setRefiningMap({});
    setUndoMap({});
    setSectionErrors({});
    setCopied(false);
    startGenerate(async () => {
      const res = await generateStudentSummary({
        classId,
        studentId,
        parentFriendly,
      });
      if (res.error) {
        setError(res.error);
      } else {
        setSummary(res.summary ?? null);
        setSummaryMeta(res.meta ?? null);
      }
    });
  }

  function handleSectionChange(key: keyof StudentSummary, value: string) {
    setSummary((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSectionErrors((prev) =>
      prev[key] ? { ...prev, [key]: undefined } : prev
    );
  }

  async function handleRefineSection(key: keyof StudentSummary) {
    if (!summary || refiningMap[key]) return;
    const draftText = summary[key];
    if (!draftText.trim()) {
      setSectionErrors((prev) => ({
        ...prev,
        [key]: "Hãy nhập ý chính hoặc nội dung cần AI viết lại.",
      }));
      return;
    }

    setSectionErrors((prev) => ({ ...prev, [key]: undefined }));
    setRefiningMap((prev) => ({ ...prev, [key]: true }));
    setCopied(false);

    try {
      const currentMeta = resolveExportMeta();
      const res = await refineStudentSummarySection({
        classId,
        studentId,
        sectionKey: key,
        draftText,
        parentFriendly,
        reviewedSessionsCount: currentMeta.reviewedSessionsCount,
        totalSessions: currentMeta.totalSessions,
        currentSummary: summary,
      });
      if (res.error) {
        setSectionErrors((prev) => ({ ...prev, [key]: res.error }));
      } else if (res.refinedText) {
        setUndoMap((prev) => ({ ...prev, [key]: draftText }));
        setSummary((prev) =>
          prev ? { ...prev, [key]: res.refinedText! } : prev
        );
      }
    } finally {
      setRefiningMap((prev) => ({ ...prev, [key]: false }));
    }
  }

  function handleUndoSection(key: keyof StudentSummary) {
    const previousText = undoMap[key];
    if (previousText === undefined) return;
    setSummary((prev) => (prev ? { ...prev, [key]: previousText } : prev));
    setUndoMap((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSectionErrors((prev) => ({ ...prev, [key]: undefined }));
    setCopied(false);
  }

  async function handleCopy() {
    if (!summary) return;
    await navigator.clipboard.writeText(toCopyText(summary));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function handleDownloadDocx() {
    if (!summary) return;
    downloadStudentSummaryDocx(summary, resolveExportMeta());
  }

  function handleExportPdf() {
    if (!summary) return;
    printStudentSummaryPdf(summary, resolveExportMeta());
  }

  if (!lockedStudent && students.length === 0) {
    return null;
  }

  const activeMeta = summary ? resolveExportMeta() : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {!lockedStudent && (
          <div className="min-w-56 space-y-1.5">
            <Label>Học viên</Label>
            <Select value={studentId} onValueChange={setStudentId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Chọn học viên" />
              </SelectTrigger>
              <SelectContent>
                {students.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <Button
          onClick={handleGenerate}
          disabled={pending || !studentId}
          size="sm"
          className="cursor-pointer"
        >
          <Sparkles className="size-3.5" />
          {pending ? "AI đang tổng hợp..." : "Tổng hợp từ các buổi đã học"}
        </Button>

        <label
          className="flex cursor-pointer items-center gap-2 text-sm select-none"
          title="Không dùng thuật ngữ code khó hiểu; tập trung vào chuyên cần, thái độ trên lớp, mức độ hiểu bài, nề nếp làm bài tập và cách gia đình phối hợp cùng thầy."
        >
          <input
            type="checkbox"
            checked={parentFriendly}
            onChange={(e) => handleParentFriendlyChange(e.target.checked)}
            className="size-4 cursor-pointer rounded border-border accent-primary"
          />
          <span>
            Giảm thuật ngữ chuyên môn, tập trung tình hình học tập{" "}
            <span className="text-muted-foreground">(gửi phụ huynh)</span>
          </span>
        </label>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {summary && (
        <div className="space-y-4 rounded-xl border bg-card p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-semibold text-foreground">
                  {studentName}
                </p>
                <Badge
                  variant={activeMeta?.parentFriendly ? "secondary" : "outline"}
                  className="rounded-md text-xs font-medium"
                >
                  {activeMeta?.parentFriendly
                    ? "Bản gửi phụ huynh"
                    : "Bản chuyên môn"}
                </Badge>
              </div>
              {activeMeta && activeMeta.reviewedSessionsCount > 0 && (
                <p className="text-xs text-muted-foreground">
                  {formatSummaryAttendanceLine(activeMeta)}
                </p>
              )}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing((v) => !v)}
              className="h-8 cursor-pointer text-xs"
            >
              {isEditing ? (
                <>
                  <Check className="size-3.5" />
                  Xong chỉnh sửa
                </>
              ) : (
                <>
                  <Pencil className="size-3.5" />
                  Chỉnh sửa nội dung
                </>
              )}
            </Button>
          </div>

          {isEditing && (
            <p className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
              Gõ nhanh ý chính của thầy hoặc sửa trực tiếp nội dung ở mục cần
              đổi, sau đó bấm{" "}
              <strong className="font-medium text-foreground">
                AI viết lại đoạn này
              </strong>{" "}
              để AI tự chuẩn hóa xưng hô và diễn đạt lại mạch lạc, mượt mà.
            </p>
          )}

          <div className="divide-y">
            {SECTIONS.map((section) => {
              const isSectionRefining = Boolean(refiningMap[section.key]);
              const hasUndo = undoMap[section.key] !== undefined;
              const sectionError = sectionErrors[section.key];

              return (
                <div key={section.key} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {section.label}
                    </p>

                    <div className="flex items-center gap-1.5">
                      {hasUndo && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isSectionRefining}
                          onClick={() => handleUndoSection(section.key)}
                          title="Khôi phục lại nội dung nháp trước khi AI viết lại"
                          className="h-7 cursor-pointer px-2 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <RotateCcw className="size-3" />
                          Hoàn tác
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant={isEditing ? "outline" : "ghost"}
                        size="sm"
                        disabled={
                          isSectionRefining || !summary[section.key].trim()
                        }
                        onClick={() => handleRefineSection(section.key)}
                        title="AI bám theo ý bạn vừa nhập để viết lại thành đoạn văn mạch lạc, điềm đạm và đúng xưng hô"
                        className={
                          isEditing
                            ? "h-7 cursor-pointer border-primary/35 px-2.5 text-xs text-primary hover:bg-primary/5 hover:text-primary"
                            : "h-7 cursor-pointer px-2 text-xs text-primary hover:bg-primary/5 hover:text-primary"
                        }
                      >
                        {isSectionRefining ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <Sparkles className="size-3" />
                        )}
                        {isSectionRefining
                          ? "AI đang viết lại..."
                          : isEditing
                            ? "AI viết lại đoạn này"
                            : "AI viết lại"}
                      </Button>

                      {!isEditing && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsEditing(true)}
                          className="h-7 cursor-pointer px-2 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="size-3" />
                          Sửa
                        </Button>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <Textarea
                      rows={3}
                      disabled={isSectionRefining}
                      placeholder="Nhập ý chính ngắn gọn của thầy rồi bấm 'AI viết lại đoạn này'..."
                      value={summary[section.key]}
                      onChange={(e) =>
                        handleSectionChange(section.key, e.target.value)
                      }
                      className="mt-2 text-sm leading-relaxed"
                    />
                  ) : (
                    <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                      {summary[section.key]}
                    </p>
                  )}

                  {sectionError && (
                    <p className="mt-1.5 text-xs text-destructive">
                      {sectionError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="space-y-2 border-t pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={handleCopy}
                size="sm"
                variant="outline"
                className="cursor-pointer"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copied ? "Đã copy nội dung" : "Copy nội dung"}
              </Button>

              <Button
                type="button"
                onClick={handleDownloadDocx}
                size="sm"
                variant="outline"
                className="cursor-pointer border-primary/30 text-primary hover:bg-primary/5 hover:text-primary"
              >
                <FileText className="size-3.5" />
                Tải Word (.docx)
              </Button>

              <Button
                type="button"
                onClick={handleExportPdf}
                size="sm"
                variant="secondary"
                className="cursor-pointer"
              >
                <FileDown className="size-3.5" />
                Xuất PDF (.pdf)
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Bản Word (.docx) tải trực tiếp về máy; bản PDF (.pdf) mở chế độ
              xuất A4 chuẩn in ấn (chọn &ldquo;Save as PDF / Lưu dưới dạng
              PDF&rdquo;).
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
