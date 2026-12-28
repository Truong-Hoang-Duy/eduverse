"use client";

import {
  AlertCircle,
  BookOpen,
  Check,
  ExternalLink,
  FileText,
  Link2,
  Paperclip,
  Plus,
} from "lucide-react";
import { useRef, useState, useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  discardAttachmentUploads,
  finalizeAttachmentUploads,
  getAssignmentSpec,
  prepareAttachmentUploads,
  removeAssignmentAttachment,
  removeAssignmentMainFile,
  replaceAssignmentSpecFile,
  type AssignmentSpec,
  type AssignmentSpecFile,
} from "@/lib/actions/grading";
import { isCheckpointAssignment } from "@/lib/assignment-utils";
import { checkFileReadable } from "@/lib/file-check";
import {
  CREATE_FORM_MAX_BYTES,
  describeAttachmentUploadError,
  SPEC_BUCKET,
} from "@/lib/spec-storage";
import { createClient } from "@/lib/supabase/client";
import {
  formatEta,
  formatTransferRate,
  resumableUploadEndpoint,
  tusUpload,
  TusUploadAbortedError,
  TusUploadError,
} from "@/lib/tus-upload";
import { cn } from "@/lib/utils";

import {
  EmptyState,
  FileDropZone,
  FilePreview,
  FileToolbar,
  FileTypeTile,
  fileTypeMeta,
  type UploadProgress,
  type ViewFile,
} from "./spec-file-parts";

const ATTACHMENT_ACCEPT =
  ".csv,.tsv,.json,.sql,.py,.ipynb,.txt,.md,.pdf,.png,.jpg,.jpeg,.docx,.xlsx,.pptx,.zip";
const SPEC_ACCEPT = ".txt,.md,.pdf,.png,.jpg,.jpeg,.docx,.ipynb";

type Tab = "main" | "attachments";

export function ViewSpecDialog({
  assignmentId,
  sessionNumber,
  title,
  variant = "icon",
}: {
  assignmentId: string;
  sessionNumber: number;
  title: string;
  /** "icon": nút 👁 trong thẻ đề. "link": chữ "Xem đề" cạnh ô chọn khi chấm. */
  variant?: "icon" | "link";
}) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("main");
  const [selectedAttachmentIdx, setSelectedAttachmentIdx] = useState(0);

  const [spec, setSpec] = useState<AssignmentSpec | null>(null);
  const [files, setFiles] = useState<AssignmentSpecFile[]>([]);
  const [assignmentShortPath, setAssignmentShortPath] = useState("");
  const [error, setError] = useState("");
  const [pending, startLoad] = useTransition();

  const [copiedContent, setCopiedContent] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Thêm tệp đính kèm
  const [showAddForm, setShowAddForm] = useState(false);
  const [addPending, startAdd] = useTransition();
  const [addMsg, setAddMsg] = useState("");
  const [addProgress, setAddProgress] = useState<UploadProgress | null>(null);
  const addAbortRef = useRef<AbortController | null>(null);

  // Thay file đề chính
  const [showReplaceMainForm, setShowReplaceMainForm] = useState(false);
  const [replacePending, startReplace] = useTransition();
  const [replaceMsg, setReplaceMsg] = useState("");

  function loadSpecData() {
    startLoad(async () => {
      const res = await getAssignmentSpec(assignmentId);
      if (res.error) {
        setError(res.error);
      } else {
        setError("");
        setSpec(res.spec ?? null);
        setFiles(res.files ?? []);
        setAssignmentShortPath(res.assignmentShortPath ?? "");
      }
    });
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      // Closing the dialog stops an upload in progress; TUS only creates the
      // object once the last chunk lands, so nothing half-written is left.
      addAbortRef.current?.abort();
      return;
    }
    setActiveTab("main");
    setSelectedAttachmentIdx(0);
    setSpec(null);
    setFiles([]);
    setAssignmentShortPath("");
    setError("");
    setShowAddForm(false);
    setShowReplaceMainForm(false);
    setAddMsg("");
    setReplaceMsg("");
    setCopiedLink(false);
    setCopiedContent(false);
    loadSpecData();
  }

  function switchTab(tab: Tab) {
    setActiveTab(tab);
    setCopiedContent(false);
  }

  // Upload thêm tệp dữ liệu vào đề hiện tại: trình duyệt đẩy THẲNG lên Storage
  // (không qua Server Action — Vercel chặn body > 4.5MB và làm sập cả trang).
  function handleAddFiles(picked: File[]) {
    setAddMsg("");
    startAdd(async () => {
      const uploaded: string[] = [];
      try {
        for (const f of picked) {
          const unreadable = await checkFileReadable(f);
          if (unreadable) {
            setAddMsg(unreadable);
            return;
          }
        }

        const prep = await prepareAttachmentUploads(
          assignmentId,
          picked.map((f) => ({ name: f.name, size: f.size }))
        );
        if (prep.error || !prep.slots) {
          setAddMsg(prep.error ?? "Không chuẩn bị được việc tải lên.");
          return;
        }

        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          setAddMsg("Phiên đăng nhập hết hạn — hãy tải lại trang rồi thử lại.");
          return;
        }

        // Upload in 6MB chunks (TUS) for byte-level progress, per-chunk retry
        // and an immediate error when a file is over the project's limit.
        const controller = new AbortController();
        addAbortRef.current = controller;
        const bytesTotal = picked.reduce((sum, f) => sum + f.size, 0);
        const startedAt = Date.now();
        let bytesBefore = 0;
        let lastPaint = 0;

        for (let i = 0; i < prep.slots.length; i++) {
          const slot = prep.slots[i];
          const file = picked[i];
          const paint = (sentInFile: number, force = false) => {
            const now = Date.now();
            if (!force && now - lastPaint < 250) return;
            lastPaint = now;
            const sent = bytesBefore + sentInFile;
            const elapsed = (now - startedAt) / 1000;
            const rate = elapsed > 1 ? sent / elapsed : 0;
            const detail =
              rate > 0
                ? `${formatTransferRate(rate)} · còn ${formatEta((bytesTotal - sent) / rate)}`
                : "Đang kết nối…";
            setAddProgress({
              current: i,
              total: prep.slots!.length,
              label: `Đang tải ${file.name}...`,
              bytesSent: sent,
              bytesTotal,
              detail,
            });
          };
          paint(0, true);
          try {
            await tusUpload({
              endpoint: resumableUploadEndpoint(process.env.NEXT_PUBLIC_SUPABASE_URL!),
              // getSession() refreshes an expiring JWT, so a long upload
              // keeps a valid token on every chunk.
              accessToken: async () =>
                (await supabase.auth.getSession()).data.session?.access_token ??
                session.access_token,
              apiKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
              bucket: SPEC_BUCKET,
              objectName: slot.path,
              file,
              contentType: file.type || "application/octet-stream",
              signal: controller.signal,
              onProgress: (sent) => paint(sent),
            });
          } catch (uploadErr) {
            await discardAttachmentUploads(assignmentId, uploaded);
            if (uploadErr instanceof TusUploadAbortedError) {
              setAddMsg("Đã dừng tải lên — chưa có tệp nào được thêm vào đề.");
              return;
            }
            const message =
              uploadErr instanceof TusUploadError
                ? uploadErr.message
                : uploadErr instanceof Error
                  ? uploadErr.message
                  : String(uploadErr);
            setAddMsg(describeAttachmentUploadError(file.name, message));
            return;
          }
          uploaded.push(slot.path);
          bytesBefore += file.size;
        }

        setAddProgress({
          current: prep.slots.length,
          total: prep.slots.length,
          label: "Đang lưu vào đề bài...",
        });
        const res = await finalizeAttachmentUploads(assignmentId, uploaded);
        if (res.error) {
          await discardAttachmentUploads(assignmentId, uploaded);
          setAddMsg(res.error);
          return;
        }

        setShowAddForm(false);
        // Chọn sẵn tệp vừa thêm (nằm cuối danh sách).
        setSelectedAttachmentIdx(attachmentFiles.length);
        loadSpecData();
        setActiveTab("attachments");
      } catch (err) {
        console.error("Tải tệp đính kèm thất bại:", err);
        if (uploaded.length > 0) {
          await discardAttachmentUploads(assignmentId, uploaded).catch(
            (cleanupErr: unknown) =>
              console.error("Không dọn được tệp tải dở:", cleanupErr)
          );
        }
        setAddMsg("Không tải lên được — kiểm tra kết nối mạng rồi thử lại.");
      } finally {
        addAbortRef.current = null;
        setAddProgress(null);
      }
    });
  }

  // Thay thế file đề chính (đi qua Server Action nên giới hạn ~4MB).
  function handleReplaceMainFile(picked: File[]) {
    const file = picked[0];
    if (!file) return;
    setReplaceMsg("");
    startReplace(async () => {
      try {
        const formData = new FormData();
        formData.set("spec_file", file);
        const res = await replaceAssignmentSpecFile(assignmentId, formData);
        if (res.error) {
          setReplaceMsg(res.error);
        } else {
          setShowReplaceMainForm(false);
          loadSpecData();
        }
      } catch (err) {
        // File quá lớn bị Vercel chặn trước khi tới Server Action → báo lỗi
        // thay vì để cả trang sập.
        console.error("Thay file đề thất bại:", err);
        setReplaceMsg(
          "Không tải lên được file đề — file có thể quá lớn (tối đa khoảng 4MB) hoặc mất kết nối mạng."
        );
      }
    });
  }

  function handleRemoveMainFile() {
    startLoad(async () => {
      const res = await removeAssignmentMainFile(assignmentId);
      if (res.error) {
        setError(res.error);
      } else {
        loadSpecData();
      }
    });
  }

  function handleRemoveAttachment(filePath: string) {
    startLoad(async () => {
      const res = await removeAssignmentAttachment(assignmentId, filePath);
      if (res.error) {
        setError(res.error);
      } else {
        setSelectedAttachmentIdx(0);
        loadSpecData();
      }
    });
  }

  const mainFile: ViewFile | null =
    files.find((f) => f.isMain) ?? (spec ? { ...spec, path: "" } : null);
  const attachmentFiles = files.filter((f) => !f.isMain);
  const activeAttachment =
    attachmentFiles[selectedAttachmentIdx] ?? attachmentFiles[0] ?? null;
  const activeFile = activeTab === "main" ? mainFile : activeAttachment;
  const isCheckpoint = isCheckpointAssignment(title);

  // Link ngắn nhất (`/d/ptb5`...) để học viên dễ nhìn & gõ tay lên Chrome.
  const shareShortPath =
    activeTab === "main"
      ? assignmentShortPath || mainFile?.shortPath
      : activeAttachment?.shortPath;
  const shareUrl =
    shareShortPath ||
    activeFile?.url ||
    (isCheckpoint ? assignmentShortPath || `/checkpoints/${assignmentId}` : "");

  function handleCopyFileLink() {
    const resolved = shareShortPath
      ? `${window.location.origin}${shareShortPath}`
      : activeFile?.url || `${window.location.origin}/checkpoints/${assignmentId}`;
    navigator.clipboard.writeText(resolved);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  }

  function handleCopyContent(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedContent(true);
    setTimeout(() => setCopiedContent(false), 2000);
  }

  function canCopyText(file: ViewFile): boolean {
    return (
      file.kind === "text" &&
      Boolean(file.content) &&
      !file.fileName.toLowerCase().endsWith(".csv")
    );
  }

  const totalFiles = (mainFile ? 1 : 0) + attachmentFiles.length;

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          aria-label={`Xem đề buổi ${sessionNumber}`}
          title="Xem nội dung đề & tệp dữ liệu"
          onClick={() => handleOpenChange(true)}
          className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-primary cursor-pointer"
        >
          👁
        </button>
      ) : (
        <button
          type="button"
          onClick={() => handleOpenChange(true)}
          className="text-xs font-medium text-primary transition-colors hover:underline cursor-pointer"
        >
          👁 Xem đề & tệp dữ liệu
        </button>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
          {/* ---------- Header ---------- */}
          <DialogHeader className="gap-0 border-b bg-gradient-to-b from-primary/[0.06] to-transparent px-6 pt-5 text-left">
            <div className="flex items-start gap-3 pr-8">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <BookOpen className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-lg font-semibold leading-snug">
                  {title}
                </DialogTitle>
                <DialogDescription asChild>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground/80">
                      Buổi {sessionNumber}
                    </span>
                    {isCheckpoint && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-400">
                        Checkpoint
                      </span>
                    )}
                    {!pending && totalFiles > 0 && (
                      <span className="text-muted-foreground">· {totalFiles} tệp</span>
                    )}
                  </div>
                </DialogDescription>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <div className="-mb-px flex gap-1" role="tablist">
                <TabButton
                  active={activeTab === "main"}
                  onClick={() => switchTab("main")}
                  icon={<FileText className="size-4" />}
                  label="Đề bài chính"
                />
                <TabButton
                  active={activeTab === "attachments"}
                  onClick={() => switchTab("attachments")}
                  icon={<Paperclip className="size-4" />}
                  label="Tệp đính kèm"
                  count={attachmentFiles.length}
                />
              </div>

              {shareUrl && (
                <div className="flex items-center gap-1.5 pb-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyFileLink}
                    className={cn(
                      "h-8 gap-1.5 text-xs",
                      copiedLink &&
                        "border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    )}
                    title={
                      shareShortPath
                        ? `Copy link ngắn gửi học viên (${shareShortPath})`
                        : "Copy link file để gửi học viên"
                    }
                  >
                    {copiedLink ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
                    {copiedLink
                      ? shareShortPath
                        ? `Đã chép ${shareShortPath}`
                        : "Đã chép link"
                      : "Copy link gửi học viên"}
                  </Button>
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                    title="Mở trang học viên sẽ thấy trên tab mới"
                  >
                    <ExternalLink className="size-3.5" />
                    Xem như học viên
                  </a>
                </div>
              )}
            </div>
          </DialogHeader>

          {/* ---------- Body ---------- */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {pending ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-[45vh] w-full rounded-xl" />
              </div>
            ) : error ? (
              <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <div className="space-y-2">
                  <p>{error}</p>
                  <Button variant="outline" size="sm" onClick={loadSpecData}>
                    Thử lại
                  </Button>
                </div>
              </div>
            ) : activeTab === "main" ? (
              <div className="space-y-4">
                {showReplaceMainForm && (
                  <FileDropZone
                    title={mainFile ? "Thay file đề bài chính" : "Tải file đề bài lên"}
                    hint="PDF, Word, ảnh, .txt/.md, .ipynb · tối đa 4MB"
                    accept={SPEC_ACCEPT}
                    multiple={false}
                    maxBytes={CREATE_FORM_MAX_BYTES}
                    submitLabel={() => (mainFile ? "Tải lên & ghi đè" : "Tải lên")}
                    pending={replacePending}
                    progress={
                      replacePending
                        ? { current: 0, total: 1, label: "Đang tải file đề..." }
                        : null
                    }
                    error={replaceMsg}
                    onSubmit={handleReplaceMainFile}
                    onCancel={() => {
                      setShowReplaceMainForm(false);
                      setReplaceMsg("");
                    }}
                  />
                )}

                {mainFile ? (
                  <>
                    <FileToolbar
                      file={mainFile}
                      canCopy={canCopyText(mainFile)}
                      copied={copiedContent}
                      onCopy={() => handleCopyContent(mainFile.content ?? "")}
                      onReplace={() => {
                        setShowReplaceMainForm((v) => !v);
                        setReplaceMsg("");
                      }}
                      deleteTitle="Xóa file đề bài chính?"
                      deleteDescription={`File "${mainFile.fileName}" sẽ bị xóa khỏi đề và kho lưu trữ. Tệp đính kèm vẫn giữ nguyên.`}
                      onDelete={handleRemoveMainFile}
                    />
                    <FilePreview file={mainFile} />
                  </>
                ) : (
                  !showReplaceMainForm && (
                    <EmptyState
                      icon={<FileText className="size-8 text-muted-foreground/60" />}
                      title="Chưa có file đề bài chính"
                      description="Tải file đề lên để học viên xem và AI dùng khi chấm bài."
                      action={
                        <Button size="sm" onClick={() => setShowReplaceMainForm(true)} className="gap-1.5">
                          <Plus className="size-3.5" />
                          Tải file đề lên
                        </Button>
                      }
                    />
                  )
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {showAddForm && (
                  <FileDropZone
                    title="Thêm tệp đính kèm"
                    hint="CSV, JSON, Python, PDF, Slide, ZIP… · không giới hạn dung lượng"
                    accept={ATTACHMENT_ACCEPT}
                    multiple
                    submitLabel={(n) => (n > 1 ? `Tải lên ${n} tệp` : "Tải lên")}
                    pending={addPending}
                    progress={addProgress}
                    error={addMsg}
                    onSubmit={handleAddFiles}
                    onAbort={() => addAbortRef.current?.abort()}
                    onCancel={() => {
                      setShowAddForm(false);
                      setAddMsg("");
                    }}
                  />
                )}

                {attachmentFiles.length === 0 ? (
                  !showAddForm && (
                    <EmptyState
                      icon={<Paperclip className="size-8 text-muted-foreground/60" />}
                      title="Chưa có tệp đính kèm nào"
                      description="Thêm file dữ liệu (CSV, JSON, code mẫu…) để học viên tải về và AI đối chiếu khi chấm."
                      action={
                        <Button size="sm" onClick={() => setShowAddForm(true)} className="gap-1.5">
                          <Plus className="size-3.5" />
                          Thêm tệp đính kèm
                        </Button>
                      }
                    />
                  )
                ) : (
                  <div className="grid gap-4 md:grid-cols-[230px_minmax(0,1fr)]">
                    {/* Danh sách tệp */}
                    <aside className="space-y-2">
                      <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {attachmentFiles.length} tệp
                      </p>
                      <ul className="space-y-1">
                        {attachmentFiles.map((file, idx) => {
                          const selected = file === activeAttachment;
                          return (
                            <li key={`${file.path}-${idx}`}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAttachmentIdx(idx);
                                  setCopiedContent(false);
                                }}
                                className={cn(
                                  "flex w-full items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left transition-colors cursor-pointer",
                                  selected
                                    ? "border-primary/40 bg-primary/5 shadow-xs"
                                    : "border-transparent hover:bg-muted/60"
                                )}
                              >
                                <FileTypeTile fileName={file.fileName} kind={file.kind} size="sm" />
                                <span className="min-w-0 flex-1">
                                  <span
                                    className={cn(
                                      "block truncate text-xs",
                                      selected ? "font-semibold text-foreground" : "font-medium text-foreground/80"
                                    )}
                                    title={file.fileName}
                                  >
                                    {file.fileName}
                                  </span>
                                  <span className="block text-[10px] text-muted-foreground">
                                    {fileTypeMeta(file.fileName, file.kind).label}
                                  </span>
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      {!showAddForm && (
                        <button
                          type="button"
                          onClick={() => setShowAddForm(true)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed px-2 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary cursor-pointer"
                        >
                          <Plus className="size-3.5" />
                          Thêm tệp
                        </button>
                      )}
                    </aside>

                    {/* Nội dung tệp đang chọn */}
                    {activeAttachment && (
                      <section className="min-w-0 space-y-3">
                        <FileToolbar
                          file={activeAttachment}
                          canCopy={canCopyText(activeAttachment)}
                          copied={copiedContent}
                          onCopy={() => handleCopyContent(activeAttachment.content ?? "")}
                          deleteTitle="Xóa tệp đính kèm?"
                          deleteDescription={`Tệp "${activeAttachment.fileName}" sẽ bị xóa khỏi đề và kho lưu trữ.`}
                          onDelete={() => handleRemoveAttachment(activeAttachment.path)}
                        />
                        <FilePreview file={activeAttachment} />
                      </section>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-1 text-sm font-medium transition-colors cursor-pointer",
        active
          ? "border-primary text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground"
      )}
    >
      {icon}
      {label}
      {count ? (
        <span
          className={cn(
            "rounded-full px-1.5 py-px text-[10px] font-semibold",
            active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}
