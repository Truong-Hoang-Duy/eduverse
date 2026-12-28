"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createAssignment } from "@/lib/actions/grading";
import {
  formatTitleFromFileName,
  getNextSessionNumber,
  isCheckpointAssignment,
} from "@/lib/assignment-utils";
import { checkFileReadable } from "@/lib/file-check";
import { CREATE_FORM_MAX_BYTES } from "@/lib/spec-storage";
import type { ActionResult } from "@/lib/types";

export interface CourseChoice {
  id: string;
  code: string;
  name: string;
}

export interface ExistingAssignmentBrief {
  courseId: string;
  sessionNumber: number;
}

export interface AssignmentFormProps {
  courses: CourseChoice[];
  defaultCourseId?: string;
  defaultSessionNumber?: number;
  existingAssignments?: ExistingAssignmentBrief[];
  trigger?: React.ReactNode;
}

export function AssignmentForm({
  courses,
  defaultCourseId,
  defaultSessionNumber,
  existingAssignments,
  trigger,
}: AssignmentFormProps) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    createAssignment,
    {}
  );
  const [open, setOpen] = useState(false);
  const [courseId, setCourseId] = useState(defaultCourseId ?? "");
  const [sessionNumber, setSessionNumber] = useState(
    defaultSessionNumber != null ? String(defaultSessionNumber) : ""
  );
  const [title, setTitle] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState("");
  const [previewModalFile, setPreviewModalFile] = useState<{
    name: string;
    content?: string;
    url?: string;
    isPdf?: boolean;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const attachmentRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function handlePreviewLocalFile(file: File) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (ext === "pdf") {
      const url = URL.createObjectURL(file);
      setPreviewModalFile({ name: file.name, url, isPdf: true });
    } else if (["txt", "md", "csv", "json", "py", "sql", "js", "ts"].includes(ext)) {
      const text = await file.text();
      setPreviewModalFile({ name: file.name, content: text });
    } else if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) {
      const url = URL.createObjectURL(file);
      setPreviewModalFile({ name: file.name, url });
    } else {
      setPreviewModalFile({ name: file.name });
    }
  }

  function syncAttachmentFiles(files: File[]) {
    setAttachmentFiles(files);
    if (attachmentRef.current) {
      const dt = new DataTransfer();
      files.forEach((f) => dt.items.add(f));
      attachmentRef.current.files = dt.files;
    }
  }

  function handleAddAttachments(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const newFiles = Array.from(fileList);
    const existingNames = new Set(attachmentFiles.map((f) => f.name));
    const merged = [...attachmentFiles];
    // Form tạo đề gửi file qua Server Action — Vercel chặn body > 4.5MB và
    // làm sập trang. File lớn phải thêm sau ở 👁 → Tệp đính kèm (upload thẳng).
    let total =
      (fileRef.current?.files?.[0]?.size ?? 0) +
      merged.reduce((sum, f) => sum + f.size, 0);
    const tooBig: string[] = [];
    for (const f of newFiles) {
      if (existingNames.has(f.name)) continue;
      if (total + f.size > CREATE_FORM_MAX_BYTES) {
        tooBig.push(f.name);
        continue;
      }
      merged.push(f);
      existingNames.add(f.name);
      total += f.size;
    }
    setAttachmentError(
      tooBig.length > 0
        ? `Bỏ qua ${tooBig.join(", ")}: form tạo đề chỉ gửi được tổng khoảng 4MB. Hãy tạo đề trước, rồi bấm 👁 → Tệp đính kèm để tải file lớn (không giới hạn dung lượng).`
        : ""
    );
    syncAttachmentFiles(merged);
  }

  function handleRemoveAttachment(indexToRemove: number) {
    const next = attachmentFiles.filter((_, idx) => idx !== indexToRemove);
    syncAttachmentFiles(next);
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // Khi mở popup, tự động điền khóa học và số buổi phù hợp
  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      const targetCourse =
        defaultCourseId ?? (courses.length === 1 ? courses[0].id : "");
      setCourseId(targetCourse);

      if (defaultSessionNumber != null) {
        setSessionNumber(String(defaultSessionNumber));
      } else if (targetCourse && existingAssignments) {
        const courseSessions = existingAssignments
          .filter((a) => a.courseId === targetCourse)
          .map((a) => a.sessionNumber);
        setSessionNumber(String(getNextSessionNumber(courseSessions)));
      } else {
        setSessionNumber("");
      }

      setTitle("");
      setFileName("");
      setFileError("");
      syncAttachmentFiles([]);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  // Khi người dùng đổi khóa trong popup, tự động gợi ý số buổi tiếp theo của khóa đó
  function handleCourseChange(selectedId: string) {
    setCourseId(selectedId);
    if (existingAssignments) {
      const courseSessions = existingAssignments
        .filter((a) => a.courseId === selectedId)
        .map((a) => a.sessionNumber);
      setSessionNumber(String(getNextSessionNumber(courseSessions)));
    }
  }

  // Tạo xong thì đóng popup và dọn form cho lần tạo sau.
  useEffect(() => {
    if (state.success) {
      setOpen(false);
      setFileName("");
      setTitle("");
      setCourseId(defaultCourseId ?? "");
      setSessionNumber(
        defaultSessionNumber != null ? String(defaultSessionNumber) : ""
      );
      setFileError("");
      setAttachmentError("");
      syncAttachmentFiles([]);
      if (fileRef.current) fileRef.current.value = "";
      formRef.current?.reset();
    }
  }, [state.success, defaultCourseId, defaultSessionNumber]);

  /**
   * Chỉ kiểm file tại chỗ để báo lỗi ngay; file lên Storage khi bấm "Tạo đề bài"
   * (trong createAssignment) nên bỏ dở giữa chừng không để lại rác.
   * Đồng thời tự động trích xuất tiêu đề đề bài từ tên file.
   */
  async function handleFileChange(file: File | undefined) {
    setFileError("");
    setFileName("");
    if (!file) return;

    const unreadable = await checkFileReadable(file);
    if (unreadable) {
      setFileError(unreadable);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    const attachmentsTotal = attachmentFiles.reduce((sum, f) => sum + f.size, 0);
    if (file.size + attachmentsTotal > CREATE_FORM_MAX_BYTES) {
      setFileError(
        `File "${file.name}" (${formatFileSize(file.size)}) quá lớn: form tạo đề chỉ gửi được tổng khoảng 4MB. Hãy dùng bản .txt/.md hoặc nén nhỏ file đề lại.`
      );
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setFileName(file.name);

    // Tự động lấy tiêu đề đề bài theo tên file upload
    const autoTitle = formatTitleFromFileName(file.name);
    if (autoTitle) {
      setTitle(autoTitle);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? <Button size="sm">+ Tạo đề bài mới</Button>}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tạo đề bài mới</DialogTitle>
          <DialogDescription>
            Đề thuộc khóa học, mỗi buổi một đề
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={formAction}>
          <input type="hidden" name="course_id" value={courseId} />
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <div className="space-y-1.5">
                <Label>Khóa học *</Label>
                <Select value={courseId} onValueChange={handleCourseChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Chọn khóa" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.code} — {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="session_number">Buổi số *</Label>
                <Input
                  id="session_number"
                  name="session_number"
                  type="number"
                  min={1}
                  max={100}
                  value={sessionNumber}
                  onChange={(e) => setSessionNumber(e.target.value)}
                  placeholder="VD: 1"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="spec-file">
                File đề (PDF / Word / ảnh / text / md) *
              </Label>
              <Input
                id="spec-file"
                ref={fileRef}
                name="spec_file"
                type="file"
                accept=".pdf,.docx,.png,.jpg,.jpeg,.txt,.md,.ipynb"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
              <p className="text-xs text-muted-foreground">
                Nên dùng .txt/.md — file gõ trong Notepad chắc chắn đọc được.
              </p>
              {fileName && (
                <div className="flex items-center justify-between text-xs text-green-600 dark:text-green-400">
                  <span className="truncate">✓ {fileName}</span>
                  {fileRef.current?.files?.[0] && (
                    <button
                      type="button"
                      onClick={() =>
                        fileRef.current?.files?.[0] &&
                        handlePreviewLocalFile(fileRef.current.files[0])
                      }
                      className="shrink-0 font-medium text-primary hover:underline"
                    >
                      👁 Xem thử nội dung đề
                    </button>
                  )}
                </div>
              )}
              {fileError && <p className="text-xs text-destructive">{fileError}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="attachment-files">
                  File dữ liệu / đính kèm bổ sung (tùy chọn)
                </Label>
                <span className="text-xs text-muted-foreground">
                  (CSV, JSON, code mẫu...)
                </span>
              </div>
              <Input
                id="attachment-files"
                ref={attachmentRef}
                name="attachment_files"
                type="file"
                multiple
                accept=".csv,.json,.sql,.py,.ipynb,.txt,.md,.pdf,.png,.jpg,.jpeg,.docx"
                onChange={(e) => {
                  handleAddAttachments(e.target.files);
                  e.target.value = "";
                }}
              />
              <p className="text-xs text-muted-foreground">
                Đính kèm tệp dữ liệu (như file .csv) để học viên tải về và AI đối chiếu khi chấm hoặc hướng dẫn.
              </p>
              {attachmentError && (
                <p className="text-xs text-destructive">{attachmentError}</p>
              )}
              {attachmentFiles.length > 0 && (
                <div className="mt-2 space-y-1.5 rounded-lg border bg-muted/30 p-2.5">
                  <p className="text-xs font-medium text-foreground">
                    Đã chọn {attachmentFiles.length} file đính kèm:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {attachmentFiles.map((f, idx) => (
                      <span
                        key={`${f.name}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs"
                      >
                        <span className="text-muted-foreground">📄</span>
                        <button
                          type="button"
                          onClick={() => handlePreviewLocalFile(f)}
                          className="max-w-[170px] truncate text-left font-medium hover:text-primary hover:underline"
                          title={`Xem thử nội dung ${f.name}`}
                        >
                          {f.name}
                        </button>
                        <span className="text-[10px] text-muted-foreground">
                          ({formatFileSize(f.size)})
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePreviewLocalFile(f)}
                          className="ml-0.5 text-muted-foreground hover:text-primary"
                          title="Xem trước tệp này"
                        >
                          👁
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(idx)}
                          className="ml-0.5 text-muted-foreground hover:text-destructive"
                          title="Bỏ file này"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="assignment-title">Tiêu đề đề bài *</Label>
                <span className="text-xs text-muted-foreground">
                  (Tự động điền theo tên file)
                </span>
              </div>
              <Input
                id="assignment-title"
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: [CSB - Homework] Buổi 1 (tự điền khi chọn file)"
                required
              />
            </div>

            {isCheckpointAssignment(title) && (
              <div className="space-y-1.5">
                <Label htmlFor="quiz_answer_key">Đáp án trắc nghiệm (tùy chọn)</Label>
                <Input
                  id="quiz_answer_key"
                  name="quiz_answer_key"
                  placeholder="VD: 1B 2A 3C 4D 5A 6B 7A 8B 9C 10D"
                  autoComplete="off"
                />
                <p className="text-[11px] text-muted-foreground">
                  Chỉ giáo viên thấy — không hiện trên link đề công khai. Bỏ trống thì AI tự giải từ đề khi chấm.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="instructions">Hướng dẫn chấm (tùy chọn)</Label>
              <Textarea
                id="instructions"
                name="instructions"
                rows={2}
                placeholder="VD: Ưu tiên đúng logic vòng lặp; không trừ điểm lỗi chính tả trong chuỗi..."
              />
            </div>
            <FormMessage result={state} />
          </div>
          <DialogFooter className="mt-4">
            <Button
              type="submit"
              disabled={
                pending ||
                !courseId ||
                !sessionNumber ||
                !title.trim() ||
                !fileName
              }
            >
              {pending ? "Đang tải lên & tạo..." : "Tạo đề bài"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    {previewModalFile && (
      <Dialog
        open={!!previewModalFile}
        onOpenChange={(next) => {
          if (!next && previewModalFile.url) {
            URL.revokeObjectURL(previewModalFile.url);
          }
          if (!next) setPreviewModalFile(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">
              Xem trước: {previewModalFile.name}
            </DialogTitle>
            <DialogDescription>
              Xem trước nội dung tệp trước khi tải lên
            </DialogDescription>
          </DialogHeader>

          {previewModalFile.isPdf && previewModalFile.url ? (
            <div className="space-y-2">
              <div className="relative overflow-hidden rounded-xl border border-border/80 bg-muted/10 shadow-inner">
                <iframe
                  src={`${previewModalFile.url}#view=FitH`}
                  title={previewModalFile.name}
                  className="h-[65vh] min-h-[450px] w-full border-none"
                />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                <span>💡 Trình xem trước file PDF trước khi upload lên máy chủ.</span>
                <a
                  href={previewModalFile.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary hover:underline"
                >
                  Mở tab mới ↗
                </a>
              </div>
            </div>
          ) : previewModalFile.content != null ? (
            <pre className="max-h-[60vh] overflow-auto rounded-lg border bg-muted/20 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
              {previewModalFile.content}
            </pre>
          ) : previewModalFile.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewModalFile.url}
              alt={previewModalFile.name}
              className="max-h-[60vh] w-full rounded-lg border bg-muted/20 object-contain"
            />
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Tệp định dạng nhị phân, sẽ được lưu và tải về khi cần.
            </p>
          )}
        </DialogContent>
      </Dialog>
    )}
    </>
  );
}
