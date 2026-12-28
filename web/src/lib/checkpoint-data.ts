// Đọc dữ liệu đề bài Checkpoints & link rút gọn `/d/<slug>` dành cho học viên — không cần đăng nhập.
// Chỉ server — trang học viên xem đề là Server Component / Route Handler, dùng createAdminClient.
import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import {
  buildPublicCheckpointShortPath,
  buildShortSpecSlug,
  cleanInstructionsForDisplay,
  extractAttachmentPaths,
  getDisplayFileName,
  isCheckpointAssignment,
  parseCourseSessionAlias,
} from "@/lib/assignment-utils";
import { docxToText } from "@/lib/docx-text";
import { looksEncrypted } from "@/lib/file-check";
import { ipynbToText } from "@/lib/ipynb-text";
import {
  PREVIEW_MAX_BYTES,
  readSpecHead,
  SPEC_BUCKET,
  SPEC_MAX_BYTES,
  trimToWholeLines,
} from "@/lib/spec-storage";
import { createAdminClient } from "@/lib/supabase/admin";

/** Giới hạn 4MB cho stream trực tiếp từ Vercel Serverless (trần hạ tầng Vercel là 4.5MB). */
const DIRECT_STREAM_MAX_BYTES = 4 * 1024 * 1024;

/** Bảng chữ cái không chứa ký tự dễ nhìn nhầm (bỏ 0, o, 1, l, i) để học viên gõ tay không sai. */
const HUMAN_SAFE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

export interface AssignmentSpecFile {
  path: string;
  fileName: string;
  isMain: boolean;
  kind: "text" | "image" | "pdf" | "download";
  content?: string;
  /** Có khi `content` chỉ là PHẦN ĐẦU của file lớn: kích thước thật (byte). */
  totalBytes?: number;
  url?: string;
  shortPath?: string;
}

export interface PublicCheckpointPayload {
  id: string;
  title: string;
  sessionNumber: number;
  courseCode: string;
  courseName: string;
  shortPath: string;
  instructions: string;
  files: AssignmentSpecFile[];
}

const TEXT_EXTENSIONS = [
  "txt",
  "md",
  "markdown",
  "json",
  "csv",
  "sql",
  "ipynb",
  "js",
  "jsx",
  "ts",
  "tsx",
  "py",
  "java",
  "c",
  "cpp",
  "cs",
  "html",
  "css",
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSpecShareSecret(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.AI_SERVICE_API_KEY ||
    "codeluma-spec-share-v1"
  );
}

/**
 * Tạo chữ ký ngắn 6 ký tự (không chứa 0/o/1/l/i) cho đề bài thường (không phải Checkpoint)
 * khi giáo viên chủ động bấm "Copy link gửi học sinh", vừa ngắn dễ gõ vừa chặn đoán mò buổi khác.
 */
export function createSpecShareToken(assignmentId: string): string {
  const digest = createHmac("sha256", getSpecShareSecret())
    .update(`spec-share:${assignmentId}`)
    .digest();
  let token = "";
  for (let i = 0; i < 6; i++) {
    token += HUMAN_SAFE_ALPHABET[digest[i] % HUMAN_SAFE_ALPHABET.length];
  }
  return token;
}

export function verifySpecShareToken(
  assignmentId: string,
  candidateToken: string
): boolean {
  const clean = String(candidateToken ?? "")
    .trim()
    .toLowerCase();
  if (clean.length !== 6) return false;
  const expected = createSpecShareToken(assignmentId);
  const a = Buffer.from(clean, "utf-8");
  const b = Buffer.from(expected, "utf-8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Sinh đường dẫn rút gọn `/d/...` cho bất kỳ đề bài hoặc tệp đính kèm nào:
 * - Đề Checkpoint công khai: `/d/ptb5` (hoặc `/d/ptb5/1` cho tệp đính kèm thứ 1)
 * - Đề bài thường có chữ ký: `/d/ptb1.k8m2x9` (hoặc `/d/ptb1.k8m2x9/1`)
 */
export function buildSignedSpecShortPath(input: {
  assignmentId: string;
  courseCode?: string | null;
  sessionNumber?: number | null;
  isCheckpoint: boolean;
  fileIndex?: number;
}): string {
  if (input.isCheckpoint) {
    return buildPublicCheckpointShortPath(
      input.courseCode,
      input.sessionNumber,
      input.assignmentId,
      input.fileIndex
    );
  }
  const baseSlug =
    buildShortSpecSlug(input.courseCode, input.sessionNumber) ||
    input.assignmentId;
  const token = createSpecShareToken(input.assignmentId);
  const signedSlug = `${baseSlug}.${token}`;
  return typeof input.fileIndex === "number" &&
    Number.isInteger(input.fileIndex) &&
    input.fileIndex >= 0
    ? `/d/${signedSlug}/${input.fileIndex}`
    : `/d/${signedSlug}`;
}

function getSafeContentTypeAndInlineMode(ext: string): {
  contentType: string;
  inlineSafe: boolean;
} {
  switch (ext) {
    case "pdf":
      return { contentType: "application/pdf", inlineSafe: true };
    case "png":
      return { contentType: "image/png", inlineSafe: true };
    case "jpg":
    case "jpeg":
      return { contentType: "image/jpeg", inlineSafe: true };
    case "gif":
      return { contentType: "image/gif", inlineSafe: true };
    case "webp":
      return { contentType: "image/webp", inlineSafe: true };
    case "csv":
      return { contentType: "text/csv; charset=utf-8", inlineSafe: true };
    case "json":
      return {
        contentType: "application/json; charset=utf-8",
        inlineSafe: true,
      };
    case "txt":
    case "md":
    case "markdown":
    case "py":
    case "sql":
    case "js":
    case "jsx":
    case "ts":
    case "tsx":
    case "java":
    case "c":
    case "cpp":
    case "cs":
    case "css":
      return { contentType: "text/plain; charset=utf-8", inlineSafe: true };
    // Tuyệt đối KHÔNG mở inline HTML/SVG/XML trên cùng origin để chặn Stored XSS
    case "html":
    case "htm":
    case "svg":
    case "xml":
    case "ipynb":
    case "docx":
    default:
      return { contentType: "application/octet-stream", inlineSafe: false };
  }
}

async function loadFileContent(
  admin: ReturnType<typeof createAdminClient>,
  path: string,
  isMain: boolean,
  shortFilePath: string
): Promise<AssignmentSpecFile | null> {
  const fileName = getDisplayFileName(path);
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";

  const isText = TEXT_EXTENSIONS.includes(ext);
  if (isText || ext === "docx") {
    // Chỉ đọc PHẦN ĐẦU: file dữ liệu CSV có thể vài chục MB, nhúng trọn vào
    // trang là vượt trần response 4.5MB của Vercel.
    const head = await readSpecHead(
      admin,
      path,
      isText ? PREVIEW_MAX_BYTES : SPEC_MAX_BYTES
    );
    // Notebook/Word cắt dở không đọc được → để dạng tải về.
    const readable =
      head && !(head.truncated && (ext === "ipynb" || ext === "docx"));

    if (head && readable && !looksEncrypted(head.bytes)) {
      if (ext === "docx") {
        const text = docxToText(head.bytes);
        if (text) {
          return {
            path,
            fileName,
            isMain,
            kind: "text",
            content: text,
            url: shortFilePath,
            shortPath: shortFilePath,
          };
        }
      } else {
        const decoded = new TextDecoder().decode(head.bytes);
        const content =
          ext === "ipynb"
            ? ipynbToText(decoded)
            : head.truncated
              ? trimToWholeLines(decoded)
              : decoded;
        return {
          path,
          fileName,
          isMain,
          kind: "text",
          content,
          totalBytes: head.truncated ? head.totalBytes : undefined,
          url: shortFilePath,
          shortPath: shortFilePath,
        };
      }
    }
  }

  const isImg = /^(png|jpe?g|gif|webp|svg)$/i.test(ext);
  const kind: AssignmentSpecFile["kind"] =
    ext === "pdf" ? "pdf" : isImg ? "image" : "download";

  return {
    path,
    fileName,
    isMain,
    kind,
    url: shortFilePath,
    shortPath: shortFilePath,
  };
}

/**
 * Tìm đề bài theo UUID hoặc các định dạng alias thân thiện (`ptb5`, `ptb10`, `csa-5`, `c4k-5`, `csa`, `5`...).
 */
export async function findAssignmentRecord(
  admin: ReturnType<typeof createAdminClient>,
  identifier: string
) {
  const clean = String(identifier ?? "").trim();
  if (!clean) return null;

  async function querySingle(id: string) {
    const { data } = await admin
      .from("assignments")
      .select(
        "id, course_id, session_number, title, spec_file_path, instructions, courses(id, code, name)"
      )
      .eq("id", id)
      .maybeSingle();

    return data ?? null;
  }

  // 1. Nếu là UUID trực tiếp
  if (UUID_PATTERN.test(clean)) {
    return querySingle(clean);
  }

  // 2. Alias dạng [Mã khóa][Số buổi]: ptb5, ptb10, csa14, c4k-5, csa-buoi-5...
  const parsedAlias = parseCourseSessionAlias(clean);
  if (parsedAlias) {
    const { data: courses } = await admin
      .from("courses")
      .select("id")
      .ilike("code", parsedAlias.courseCode);

    if (courses && courses.length > 0) {
      const courseIds = courses.map((c) => c.id);
      const { data: assignments } = await admin
        .from("assignments")
        .select(
          "id, course_id, session_number, title, spec_file_path, instructions, courses(id, code, name)"
        )
        .in("course_id", courseIds)
        .eq("session_number", parsedAlias.sessionNumber);

      if (assignments && assignments.length > 0) {
        const found =
          assignments.find((a) => isCheckpointAssignment(a.title)) ??
          assignments[0];
        return found;
      }
    }
  }

  // 3. Alias chỉ có số buổi hoặc kèm từ khóa: "5", "buoi-5", "checkpoint-5", "cp-5"
  const sessionOnlyMatch = clean.match(
    /^(?:checkpoint[-_]?|check[-_]?point[-_]?|cp[-_]?|buoi[-_]?|session[-_]?)?(\d+)$/i
  );
  if (sessionOnlyMatch) {
    const session = Number(sessionOnlyMatch[1]);
    const { data: fbList } = await admin
      .from("assignments")
      .select(
        "id, course_id, session_number, title, spec_file_path, instructions, courses(id, code, name)"
      )
      .eq("session_number", session);

    if (fbList && fbList.length > 0) {
      const checkpoints = fbList.filter((a) =>
        isCheckpointAssignment(a.title)
      );
      if (checkpoints.length > 0) {
        const found =
          checkpoints.find(
            (a) =>
              (Array.isArray(a.courses)
                ? a.courses[0]
                : a.courses
              )?.code?.toUpperCase() === "CSA"
          ) ?? checkpoints[0];
        return found;
      }
    }
  }

  // 4. Alias chỉ có mã khóa: "csa", "csb"
  const { data: courses } = await admin
    .from("courses")
    .select("id")
    .ilike("code", clean);

  if (courses && courses.length > 0) {
    const courseIds = courses.map((c) => c.id);
    const { data: fbList } = await admin
      .from("assignments")
      .select(
        "id, course_id, session_number, title, spec_file_path, instructions, courses(id, code, name)"
      )
      .in("course_id", courseIds)
      .order("session_number", { ascending: false });

    if (fbList && fbList.length > 0) {
      const checkpoints = fbList.filter((a) =>
        isCheckpointAssignment(a.title)
      );
      if (checkpoints.length > 0) return checkpoints[0];
    }
  }

  return null;
}

/**
 * Chỉ lấy tiêu đề của đề bài Checkpoint để phục vụ generateMetadata (siêu nhẹ, không tải file).
 */
export async function loadCheckpointTitle(
  identifier: string
): Promise<string | null> {
  if (!identifier) return null;
  const admin = createAdminClient();
  const data = await findAssignmentRecord(admin, identifier);
  if (!data || !isCheckpointAssignment(data.title)) return null;
  return data.title;
}

/**
 * Đọc dữ liệu đề bài Checkpoint công khai dành cho học viên (không cần đăng nhập).
 * Bắt buộc tiêu đề đề bài phải chứa từ khóa 'checkpoint' hoặc 'checkpoints'.
 */
export async function loadPublicCheckpoint(
  identifier: string
): Promise<PublicCheckpointPayload | null> {
  if (!identifier) return null;

  const admin = createAdminClient();
  const data = await findAssignmentRecord(admin, identifier);

  if (!data || !isCheckpointAssignment(data.title)) {
    return null;
  }

  const course = Array.isArray(data.courses) ? data.courses[0] : data.courses;
  const courseCode = course?.code ?? "";
  const shortPath = buildPublicCheckpointShortPath(
    courseCode,
    data.session_number,
    data.id
  );

  const attachmentPaths = extractAttachmentPaths(
    data.instructions,
    (data as { attachment_file_paths?: string[] | null }).attachment_file_paths
  );

  const pathsToLoad: Array<{
    path: string;
    isMain: boolean;
    fileIndex: number;
  }> = [
    ...(data.spec_file_path
      ? [{ path: data.spec_file_path, isMain: true, fileIndex: 0 }]
      : []),
    ...attachmentPaths.map((p, idx) => ({
      path: p,
      isMain: false,
      fileIndex: idx + 1,
    })),
  ];

  const files: AssignmentSpecFile[] = [];
  for (const item of pathsToLoad) {
    const fileShortPath = buildPublicCheckpointShortPath(
      courseCode,
      data.session_number,
      data.id,
      item.fileIndex
    );
    const f = await loadFileContent(
      admin,
      item.path,
      item.isMain,
      fileShortPath
    );
    if (f) files.push(f);
  }

  return {
    id: data.id,
    title: data.title,
    sessionNumber: data.session_number,
    courseCode,
    courseName: course?.name ?? "",
    shortPath,
    instructions: cleanInstructionsForDisplay(data.instructions),
    files,
  };
}

export type ShortSpecResolution =
  | { kind: "not_found" }
  | { kind: "encrypted"; fileName: string }
  | { kind: "redirect"; targetPathOrUrl: string }
  | {
      kind: "stream";
      bytes: Uint8Array;
      contentType: string;
      fileName: string;
      disposition: "inline" | "attachment";
      isPublicCheckpoint: boolean;
    };

/**
 * Giải mã đường dẫn ngắn `/d/[...slug]` (VD `/d/ptb5`, `/d/ptb5/1`, `/d/ptb1.k8m2x9`):
 * - Nếu đề là Checkpoint 1 file PDF/ảnh duy nhất -> trả trực tiếp bytes PDF/ảnh (`inline`) để giữ nguyên URL ngắn trên thanh địa chỉ Chrome.
 * - Nếu đề Checkpoint có nhiều tệp đính kèm (CSV/code...) hoặc đề dạng Markdown/Word/CSV -> chuyển sang giao diện `/checkpoints/<slug>` để học viên xem/tải đủ mọi tệp.
 * - Nếu truy cập đích danh chỉ số tệp (`/d/ptb5/0`, `/d/ptb5/1`) -> trả trực tiếp tệp đó.
 */
export async function resolveShortSpecRequest(
  slugSegments: string[],
  options: { forceDownload?: boolean; viewWeb?: boolean } = {}
): Promise<ShortSpecResolution> {
  if (!Array.isArray(slugSegments) || slugSegments.length === 0 || slugSegments.length > 2) {
    return { kind: "not_found" };
  }

  const rawKey = decodeURIComponent(slugSegments[0] ?? "").trim();
  if (!rawKey) return { kind: "not_found" };

  let identifier = rawKey;
  let shareToken = "";
  const dotIdx = rawKey.lastIndexOf(".");
  if (dotIdx > 0) {
    const maybeToken = rawKey.slice(dotIdx + 1).trim();
    if (/^[a-z0-9]{6}$/i.test(maybeToken)) {
      identifier = rawKey.slice(0, dotIdx);
      shareToken = maybeToken;
    }
  }

  let requestedFileIndex: number | null = null;
  if (slugSegments.length === 2) {
    const rawIdx = String(slugSegments[1] ?? "").trim();
    if (!/^\d{1,2}$/.test(rawIdx)) {
      return { kind: "not_found" };
    }
    requestedFileIndex = Number(rawIdx);
  }

  const admin = createAdminClient();
  const data = await findAssignmentRecord(admin, identifier);
  if (!data) {
    return { kind: "not_found" };
  }

  const isCheckpoint = isCheckpointAssignment(data.title);
  const hasValidToken = shareToken
    ? verifySpecShareToken(data.id, shareToken)
    : false;

  if (!isCheckpoint && !hasValidToken) {
    return { kind: "not_found" };
  }

  const course = Array.isArray(data.courses) ? data.courses[0] : data.courses;
  const shortSlug =
    buildShortSpecSlug(course?.code ?? "", data.session_number) || data.id;

  const mainPath = data.spec_file_path;
  const attachmentPaths = extractAttachmentPaths(
    data.instructions,
    (data as { attachment_file_paths?: string[] | null }).attachment_file_paths
  );

  // Khi truy cập `/d/ptb5` (không chỉ định index tệp):
  if (requestedFileIndex === null) {
    const mainExt =
      getDisplayFileName(mainPath ?? "")
        .split(".")
        .pop()
        ?.toLowerCase() ?? "";
    const isDirectBinarySingleFile =
      Boolean(mainPath) &&
      attachmentPaths.length === 0 &&
      /^(pdf|png|jpe?g|gif|webp)$/i.test(mainExt);

    if (
      isCheckpoint &&
      !options.forceDownload &&
      (options.viewWeb || !isDirectBinarySingleFile)
    ) {
      return {
        kind: "redirect",
        targetPathOrUrl: `/checkpoints/${shortSlug}${options.viewWeb ? "?view=web" : ""}`,
      };
    }
  }

  const targetPath =
    requestedFileIndex === null || requestedFileIndex === 0
      ? mainPath
      : attachmentPaths[requestedFileIndex - 1] ?? null;

  if (!targetPath) {
    return { kind: "not_found" };
  }

  const fileName = getDisplayFileName(targetPath) || "de-bai";
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  const { contentType, inlineSafe } = getSafeContentTypeAndInlineMode(ext);

  // Chỉ đọc tối đa 4MB đầu: file lớn hơn thì chuyển sang link ký của Storage
  // (tránh vượt trần response 4.5MB của Vercel và không kéo cả file dữ liệu
  // vài chục MB về server chỉ để biết nó lớn).
  const head = await readSpecHead(admin, targetPath, DIRECT_STREAM_MAX_BYTES);

  if (!head) {
    return { kind: "not_found" };
  }

  if (head.truncated) {
    const { data: signed } = await admin.storage
      .from(SPEC_BUCKET)
      .createSignedUrl(
        targetPath,
        3600,
        options.forceDownload ? { download: fileName } : undefined
      );
    if (!signed?.signedUrl) {
      return { kind: "not_found" };
    }
    return { kind: "redirect", targetPathOrUrl: signed.signedUrl };
  }

  const bytes = head.bytes;
  if (looksEncrypted(bytes)) {
    return { kind: "encrypted", fileName };
  }

  return {
    kind: "stream",
    bytes,
    contentType,
    fileName,
    disposition: options.forceDownload || !inlineSafe ? "attachment" : "inline",
    isPublicCheckpoint: isCheckpoint,
  };
}


