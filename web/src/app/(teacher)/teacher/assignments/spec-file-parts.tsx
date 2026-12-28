"use client";

import {
  AlertCircle,
  Check,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  File as FileIcon,
  FileArchive,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type DragEvent, type ReactNode } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { CsvTableView } from "@/components/csv-table-view";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/spec-storage";
import { cn } from "@/lib/utils";

/** Một file hiển thị trong hộp thoại xem đề (đề chính hoặc tệp đính kèm). */
export interface ViewFile {
  path: string;
  fileName: string;
  kind: "text" | "image" | "pdf" | "download";
  content?: string;
  totalBytes?: number;
  url?: string;
  shortPath?: string;
}

interface FileTypeMeta {
  label: string;
  Icon: LucideIcon;
  /** Màu ô icon + chữ nhãn. */
  tone: string;
}

const CODE_EXTS = ["py", "sql", "js", "ts", "tsx", "jsx", "json", "html", "css", "ipynb", "java", "c", "cpp", "cs"];

export function fileTypeMeta(fileName: string, kind?: ViewFile["kind"]): FileTypeMeta {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (kind === "pdf" || ext === "pdf") {
    return { label: "PDF", Icon: FileText, tone: "bg-rose-500/10 text-rose-600 dark:text-rose-400" };
  }
  if (["csv", "tsv", "xlsx"].includes(ext)) {
    return {
      label: ext.toUpperCase(),
      Icon: FileSpreadsheet,
      tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    };
  }
  if (ext === "docx") {
    return { label: "Word", Icon: FileText, tone: "bg-blue-500/10 text-blue-600 dark:text-blue-400" };
  }
  if (CODE_EXTS.includes(ext)) {
    return {
      label: ext.toUpperCase(),
      Icon: FileCode,
      tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    };
  }
  if (kind === "image" || ["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) {
    return { label: "Ảnh", Icon: FileImage, tone: "bg-purple-500/10 text-purple-600 dark:text-purple-400" };
  }
  if (["zip", "rar", "7z"].includes(ext)) {
    return { label: ext.toUpperCase(), Icon: FileArchive, tone: "bg-slate-500/10 text-slate-600 dark:text-slate-300" };
  }
  if (["txt", "md"].includes(ext)) {
    return { label: ext.toUpperCase(), Icon: FileText, tone: "bg-sky-500/10 text-sky-600 dark:text-sky-400" };
  }
  return { label: ext ? ext.toUpperCase() : "File", Icon: FileIcon, tone: "bg-muted text-muted-foreground" };
}

/** Ô icon vuông màu theo loại file. */
export function FileTypeTile({
  fileName,
  kind,
  size = "md",
}: {
  fileName: string;
  kind?: ViewFile["kind"];
  size?: "sm" | "md";
}) {
  const { Icon, tone } = fileTypeMeta(fileName, kind);
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" ? "size-8" : "size-10",
        tone
      )}
    >
      <Icon className={size === "sm" ? "size-4" : "size-5"} />
    </span>
  );
}

const ACTION_LINK =
  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors";

/** Thanh thông tin + thao tác của file đang xem. */
export function FileToolbar({
  file,
  canCopy,
  copied,
  onCopy,
  onReplace,
  deleteTitle,
  deleteDescription,
  onDelete,
}: {
  file: ViewFile;
  canCopy: boolean;
  copied: boolean;
  onCopy: () => void;
  onReplace?: () => void;
  deleteTitle: string;
  deleteDescription: string;
  onDelete: () => void;
}) {
  const meta = fileTypeMeta(file.fileName, file.kind);
  const openHref = file.shortPath || file.url;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-3 py-2.5 shadow-xs">
      <FileTypeTile fileName={file.fileName} kind={file.kind} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground" title={file.fileName}>
          {file.fileName}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {meta.label}
          {file.totalBytes ? ` · ${formatBytes(file.totalBytes)}` : ""}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1">
        {canCopy && (
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={onCopy}>
            {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
            {copied ? "Đã chép" : "Sao chép"}
          </Button>
        )}
        {openHref && (
          <a
            href={openHref}
            target="_blank"
            rel="noreferrer"
            className={cn(ACTION_LINK, "text-foreground hover:bg-accent")}
            title="Mở trên tab mới"
          >
            <ExternalLink className="size-3.5" />
            Mở
          </a>
        )}
        {file.url && (
          <a
            href={file.url}
            download={file.fileName}
            target="_blank"
            rel="noreferrer"
            className={cn(ACTION_LINK, "bg-primary text-primary-foreground hover:bg-primary/90")}
          >
            <Download className="size-3.5" />
            Tải về
          </a>
        )}
        {onReplace && (
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={onReplace}>
            <RefreshCw className="size-3.5" />
            Thay file
          </Button>
        )}
        <ConfirmDialog
          title={deleteTitle}
          description={deleteDescription}
          action={onDelete}
          fields={{}}
          trigger={
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              title="Xóa file"
              aria-label="Xóa file"
            >
              <Trash2 className="size-3.5" />
            </Button>
          }
        />
      </div>
    </div>
  );
}

/** Khung xem nội dung file theo loại. */
export function FilePreview({ file }: { file: ViewFile }) {
  const isCsv =
    file.fileName.toLowerCase().endsWith(".csv") &&
    file.kind === "text" &&
    typeof file.content === "string";

  let body: ReactNode;
  if (file.kind === "pdf") {
    body = file.url ? (
      <div className="overflow-hidden rounded-xl border bg-card shadow-inner">
        <iframe
          src={`${file.url}#view=FitH`}
          title={file.fileName}
          className="h-[62vh] min-h-[480px] w-full border-none"
        />
      </div>
    ) : (
      <EmptyState icon={<Loader2 className="size-6 animate-spin" />} title="Đang chuẩn bị bản xem PDF..." />
    );
  } else if (isCsv) {
    body = (
      <CsvTableView
        content={file.content as string}
        fileName={file.fileName}
        downloadUrl={file.url}
        hideGuide={true}
      />
    );
  } else if (file.kind === "text") {
    body = (
      <pre className="max-h-[62vh] overflow-auto rounded-xl border bg-muted/30 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
        {file.content}
      </pre>
    );
  } else if (file.kind === "image" && file.url) {
    body = (
      <div className="overflow-hidden rounded-xl border bg-muted/30 p-3 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={file.url}
          alt={file.fileName}
          className="mx-auto max-h-[62vh] rounded-lg object-contain shadow-sm"
        />
      </div>
    );
  } else {
    body = (
      <EmptyState
        icon={<FileTypeTile fileName={file.fileName} kind={file.kind} />}
        title="Không xem trước được loại file này"
        description="Tải về máy để mở bằng ứng dụng phù hợp."
        action={
          file.url ? (
            <a
              href={file.url}
              download={file.fileName}
              className={cn(ACTION_LINK, "bg-primary text-primary-foreground hover:bg-primary/90")}
            >
              <Download className="size-3.5" />
              Tải {file.fileName}
            </a>
          ) : null
        }
      />
    );
  }

  return (
    <div className="space-y-2">
      {file.kind === "text" && file.totalBytes ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Đang xem trước{" "}
            <strong>{formatBytes(new TextEncoder().encode(file.content ?? "").length)}</strong> đầu
            của file <strong>{formatBytes(file.totalBytes)}</strong> — bấm{" "}
            <strong>Tải về</strong> để lấy đủ dữ liệu.
          </span>
        </div>
      ) : null}
      {body}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-muted/20 px-6 py-12 text-center text-muted-foreground">
      {icon}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description && <p className="max-w-sm text-xs">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export interface UploadProgress {
  current: number;
  total: number;
  label: string;
  /** Có khi upload chia nhỏ (TUS): tiến độ theo byte trên tổng mọi file. */
  bytesSent?: number;
  bytesTotal?: number;
  /** VD "85 KB/s · còn ~18 phút". */
  detail?: string;
}

/**
 * Ô kéo-thả chọn file + danh sách file đã chọn + tiến độ tải. Chỉ chọn/kiểm
 * dung lượng; việc tải do `onSubmit` của component cha.
 */
export function FileDropZone({
  title,
  hint,
  accept,
  multiple,
  maxBytes,
  submitLabel,
  pending,
  progress,
  error,
  onSubmit,
  onCancel,
  onAbort,
}: {
  title: string;
  hint: string;
  accept: string;
  multiple: boolean;
  /** Bỏ trống = không giới hạn dung lượng (tệp đính kèm upload thẳng lên Storage). */
  maxBytes?: number;
  submitLabel: (count: number) => string;
  pending: boolean;
  progress: UploadProgress | null;
  error: string;
  onSubmit: (files: File[]) => void;
  onCancel: () => void;
  /** Có thì nút "Hủy" thành "Dừng tải" trong lúc đang tải. */
  onAbort?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);

  function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const incoming = Array.from(list).filter((f) => f.size > 0);
    setPicked((prev) => {
      if (!multiple) return incoming.slice(0, 1);
      const names = new Set(prev.map((f) => f.name));
      return [...prev, ...incoming.filter((f) => !names.has(f.name))];
    });
  }

  function handleDrop(e: DragEvent<HTMLButtonElement>) {
    e.preventDefault();
    setDragOver(false);
    if (!pending) addFiles(e.dataTransfer.files);
  }

  const isTooBig = (f: File) => maxBytes !== undefined && f.size > maxBytes;
  const oversized = picked.filter(isTooBig);
  const canSubmit = picked.length > 0 && oversized.length === 0 && !pending;

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
          aria-label="Đóng"
        >
          <X className="size-4" />
        </button>
      </div>

      <button
        type="button"
        disabled={pending}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          dragOver
            ? "border-primary bg-primary/10"
            : "border-border hover:border-primary/50 hover:bg-primary/5"
        )}
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CloudUpload className="size-5" />
        </span>
        <span className="text-sm font-medium text-foreground">
          Kéo thả file vào đây hoặc <span className="text-primary underline-offset-2 hover:underline">bấm để chọn</span>
        </span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {picked.length > 0 && (
        <ul className="divide-y rounded-xl border">
          {picked.map((f) => {
            const tooBig = isTooBig(f);
            return (
              <li key={f.name} className="flex items-center gap-3 px-3 py-2">
                <FileTypeTile fileName={f.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground" title={f.name}>
                    {f.name}
                  </p>
                  <p className={cn("text-[11px]", tooBig ? "font-medium text-destructive" : "text-muted-foreground")}>
                    {formatBytes(f.size)}
                    {tooBig && maxBytes !== undefined && ` — vượt giới hạn ${formatBytes(maxBytes)}, hãy nén .zip`}
                  </p>
                </div>
                {!pending && (
                  <button
                    type="button"
                    onClick={() => setPicked((prev) => prev.filter((p) => p !== f))}
                    className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label={`Bỏ ${f.name}`}
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {progress && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex min-w-0 items-center gap-1.5 text-primary">
              <Loader2 className="size-3.5 shrink-0 animate-spin" />
              <span className="truncate">{progress.label}</span>
            </span>
            <span className="shrink-0 text-muted-foreground">
              {progress.bytesTotal !== undefined
                ? `${formatBytes(progress.bytesSent ?? 0)} / ${formatBytes(progress.bytesTotal)}`
                : `${Math.min(progress.current, progress.total)}/${progress.total}`}
            </span>
          </div>
          <Progress
            value={
              progress.bytesTotal
                ? ((progress.bytesSent ?? 0) / progress.bytesTotal) * 100
                : (progress.current / Math.max(1, progress.total)) * 100
            }
          />
          {(progress.detail || (progress.bytesTotal !== undefined && progress.total > 1)) && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{progress.detail}</span>
              {progress.total > 1 && (
                <span>
                  Tệp {Math.min(progress.current + 1, progress.total)}/{progress.total}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex justify-end gap-2">
        {pending && onAbort ? (
          <Button variant="ghost" size="sm" onClick={onAbort}>
            Dừng tải
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={pending}>
            Hủy
          </Button>
        )}
        <Button size="sm" disabled={!canSubmit} onClick={() => onSubmit(picked)} className="gap-1.5">
          {pending && <Loader2 className="size-3.5 animate-spin" />}
          {submitLabel(picked.length)}
        </Button>
      </div>
    </div>
  );
}
