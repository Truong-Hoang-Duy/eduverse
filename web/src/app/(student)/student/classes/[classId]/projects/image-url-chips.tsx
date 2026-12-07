"use client";

import {
  ChevronDown,
  ClipboardPaste,
  ImagePlus,
  Link2,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { useRef, useState } from "react";

import { ImageLightbox } from "@/components/gallery/image-lightbox";
import { SafeImage } from "@/components/safe-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  uploadProjectImage,
  type UploadProjectImageResult,
} from "@/lib/actions/project-image-upload";
import { IMAGE_URL_MAX, imageUrlError, imageUrlWarning } from "@/lib/image-url";
import {
  PROJECT_IMAGE_ACCEPT,
  validateProjectImageFile,
} from "@/lib/project-image-upload";
import { cn } from "@/lib/utils";

const CLIENT_OPTIMIZE_THRESHOLD_BYTES = 2.5 * 1024 * 1024;
const CLIENT_MAX_DIMENSION = 1920;

/**
 * Thu gọn ảnh quá lớn (>2.5 MB, VD ảnh chụp màn hình 4K) bằng Canvas trước khi
 * gửi lên server để tải nhanh trong ~1 giây và luôn nằm gọn trong giới hạn 8 MB.
 * Không đụng ảnh GIF (giữ ảnh động) và tự lùi về file gốc nếu trình duyệt không hỗ trợ.
 */
async function optimizeImageIfLarge(file: File): Promise<File> {
  if (
    file.type === "image/gif" ||
    file.size <= CLIENT_OPTIMIZE_THRESHOLD_BYTES ||
    typeof window === "undefined"
  ) {
    return file;
  }

  let objectUrl = "";
  try {
    objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode-failed"));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      CLIENT_MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight, 1)
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.88)
    );
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "screenshot";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Tải ảnh sản phẩm trực tiếp qua ImgBB Official API (chọn file / kéo thả / Ctrl+V)
 * kèm tùy chọn dán đường dẫn ảnh thủ công dự phòng.
 *
 * Ảnh được lưu ngoài hệ thống (0 tốn Supabase Storage, không có file mồ côi),
 * chỉ lưu mảng Direct link vào `projects.image_urls`.
 */
export function ImageUrlChips({
  urls,
  onChange,
  max,
  onUploadFile,
}: {
  urls: string[];
  onChange: (next: string[]) => void;
  max: number;
  /** Cho phép ghi đè uploader khi kiểm thử hoặc chạy demo. */
  onUploadFile?: (file: File) => Promise<UploadProjectImageResult>;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const remaining = Math.max(0, max - urls.length);
  const atMax = remaining === 0;
  const uploading = uploadStatus !== null;

  async function uploadFiles(rawFiles: File[]) {
    if (uploading || rawFiles.length === 0) return;
    if (atMax) {
      setError(`Đã đủ tối đa ${max} ảnh. Hãy bỏ bớt ảnh cũ nếu muốn thêm mới.`);
      return;
    }

    const accepted = rawFiles.slice(0, remaining);
    const skippedCount = rawFiles.length - accepted.length;

    setError("");
    setWarning(
      skippedCount > 0
        ? `Chỉ tải ${accepted.length} ảnh đầu tiên vì tối đa được ${max} ảnh.`
        : ""
    );

    const nextUrls = [...urls];
    const errors: string[] = [];

    for (let i = 0; i < accepted.length; i++) {
      const original = accepted[i];
      setUploadStatus(
        accepted.length > 1
          ? `Đang tải ảnh ${i + 1}/${accepted.length} lên...`
          : "Đang tải ảnh lên..."
      );

      const prepared = await optimizeImageIfLarge(original);
      const problem = validateProjectImageFile({
        name: prepared.name,
        type: prepared.type,
        size: prepared.size,
      });
      if (problem) {
        errors.push(`${original.name || "Ảnh"}: ${problem}`);
        continue;
      }

      try {
        let result: UploadProjectImageResult;
        if (onUploadFile) {
          result = await onUploadFile(prepared);
        } else {
          const formData = new FormData();
          formData.append("file", prepared);
          result = await uploadProjectImage(formData);
        }

        if (result.error || !result.url) {
          errors.push(result.error ?? "Không tải được ảnh lên.");
          continue;
        }

        if (!nextUrls.includes(result.url)) {
          nextUrls.push(result.url);
          onChange([...nextUrls]);
        }
      } catch {
        errors.push("Mất kết nối khi tải ảnh. Hãy thử lại.");
      }
    }

    setUploadStatus(null);
    if (errors.length > 0) {
      setError(errors[0]);
    }
  }

  function handlePasteImages(e: React.ClipboardEvent) {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      void uploadFiles(imageFiles);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    if (atMax || uploading) return;
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length > 0) {
      void uploadFiles(files);
    }
  }

  function addManualLink() {
    if (atMax) return;
    const value = draft.trim();
    const problem = imageUrlError(value);
    if (problem) {
      setError(problem);
      setWarning("");
      return;
    }
    if (urls.includes(value)) {
      setError("Ảnh này đã có trong danh sách rồi.");
      setWarning("");
      return;
    }
    setError("");
    setWarning(imageUrlWarning(value) ?? "");
    onChange([...urls, value]);
    setDraft("");
  }

  function remove(url: string) {
    onChange(urls.filter((u) => u !== url));
  }

  return (
    <div className="space-y-3" onPaste={handlePasteImages}>
      {/* Vùng tải ảnh trực tiếp: bấm chọn, kéo thả, hoặc dán ảnh chụp màn hình (Ctrl+V) */}
      <input
        ref={fileInputRef}
        type="file"
        accept={PROJECT_IMAGE_ACCEPT}
        multiple
        disabled={atMax || uploading}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length > 0) {
            void uploadFiles(files);
          }
        }}
      />

      <div
        role="button"
        tabIndex={atMax || uploading ? -1 : 0}
        data-tour="image-dropzone"
        aria-disabled={atMax || uploading}
        onClick={() => {
          if (!atMax && !uploading) fileInputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !atMax && !uploading) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!atMax && !uploading) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={cn(
          "group relative flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          atMax
            ? "cursor-not-allowed border-border/60 bg-muted/30 opacity-75"
            : uploading
              ? "cursor-wait border-primary/45 bg-primary/5"
              : isDragging
                ? "scale-[1.01] border-primary bg-primary/10 shadow-sm"
                : "cursor-pointer border-primary/30 bg-primary/[0.025] hover:border-primary/55 hover:bg-primary/[0.055]"
        )}
      >
        <div
          className={cn(
            "flex size-11 items-center justify-center rounded-2xl transition-transform duration-200",
            uploading
              ? "bg-primary/15 text-primary"
              : isDragging
                ? "scale-105 bg-primary text-primary-foreground shadow-sm"
                : "bg-primary/12 text-primary group-hover:scale-105"
          )}
        >
          {uploading ? (
            <Loader2 className="size-5 animate-spin" />
          ) : isDragging ? (
            <UploadCloud className="size-5" />
          ) : (
            <ImagePlus className="size-5" />
          )}
        </div>

        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            {uploading
              ? uploadStatus
              : atMax
                ? `Đã thêm đủ ${max}/${max} ảnh sản phẩm`
                : isDragging
                  ? "Thả ảnh vào đây để tải lên ngay"
                  : "Bấm chọn ảnh, kéo thả vào đây hoặc nhấn Ctrl+V để dán ảnh chụp"}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
            <span>PNG, JPG, WebP, GIF (tối đa 8 MB/ảnh)</span>
            <span aria-hidden>•</span>
            <span className="inline-flex items-center gap-1 font-medium text-primary/90">
              <ClipboardPaste className="size-3" />
              Hỗ trợ dán trực tiếp từ Windows + Shift + S
            </span>
          </div>
        </div>

        {!atMax && !uploading && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-tour="image-upload-btn"
            className="mt-1 h-8 gap-1.5 border-primary/30 bg-card text-xs font-semibold text-primary hover:bg-primary/10"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            <UploadCloud className="size-3.5" />
            <span>Chọn ảnh từ máy ({urls.length}/{max})</span>
          </Button>
        )}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {warning && (
        <p className="text-xs text-amber-600 dark:text-amber-400">⚠️ {warning}</p>
      )}

      {/* Khung xem trước ảnh đã tải lên */}
      {urls.length > 0 && (
        <>
          <div className="flex flex-wrap gap-3 pt-1">
            {urls.map((url, i) => (
              <div key={url} className="relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPreviewIndex(i);
                  }}
                  className="group relative block cursor-zoom-in overflow-hidden rounded-lg border border-border/70 bg-muted text-left transition-all duration-200 hover:scale-[1.03] hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label={`Bấm để xem ảnh ${i + 1} kích thước đầy đủ`}
                >
                  <SafeImage
                    src={url}
                    alt={`Ảnh ${i + 1} của sản phẩm`}
                    className="h-24 w-32 object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 flex items-end bg-black/0 p-1.5 transition-colors group-hover:bg-black/25">
                    <span className="flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white opacity-0 shadow-xs backdrop-blur-xs transition-opacity group-hover:opacity-100">
                      🔍 Xem ảnh
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(url);
                  }}
                  title="Bỏ ảnh này"
                  className="absolute -top-2 -right-2 z-10 flex size-6 items-center justify-center rounded-full border bg-background text-xs shadow-sm transition-colors hover:bg-destructive hover:text-white"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <ImageLightbox
            images={urls}
            currentIndex={previewIndex}
            onClose={() => setPreviewIndex(null)}
            onNavigate={setPreviewIndex}
          />
        </>
      )}

      {/* Tùy chọn phụ: dán link ảnh trực tiếp nếu học viên đã có sẵn đường dẫn */}
      <details className="group rounded-xl border border-border/70 bg-muted/25 px-3 py-2 text-xs">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-medium text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-1.5">
            <Link2 className="size-3.5" />
            <span>Hoặc dán đường dẫn ảnh có sẵn (tùy chọn)</span>
          </span>
          <ChevronDown className="size-3.5 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="mt-2.5 space-y-2">
          <div className="flex gap-2">
            <Input
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  // Đừng submit cả form khi thêm link ảnh.
                  e.preventDefault();
                  addManualLink();
                }
              }}
              placeholder={
                atMax
                  ? `Đã đủ ${max} ảnh`
                  : "Dán link ảnh trực tiếp (.png / .jpg) rồi bấm Thêm"
              }
              maxLength={IMAGE_URL_MAX}
              disabled={atMax}
            />
            <Button
              type="button"
              variant="outline"
              onClick={addManualLink}
              disabled={!draft.trim() || atMax}
            >
              Thêm ảnh
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Nếu tải ảnh qua{" "}
            <a
              href="https://postimages.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              postimages.org ↗
            </a>
            , hãy chọn đúng dòng{" "}
            <span className="font-medium text-foreground">&quot;Direct link&quot;</span>{" "}
            (đuôi .png / .jpg) — không dán link Google Drive.
          </p>
        </div>
      </details>
    </div>
  );
}
