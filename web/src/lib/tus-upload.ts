/**
 * Upload chia nhỏ (giao thức TUS 1.0.0) lên Supabase Storage — tự viết, không
 * thêm dependency (yêu cầu user 2026-12-28: file dữ liệu 98MB treo mãi ở "0/1").
 *
 * Vì sao không dùng `storage.upload()`:
 * - Một request duy nhất cho cả file → không báo được tiến độ theo byte, mạng
 *   chậm (~30KB/s đo được) thì treo hàng chục phút không biết còn sống không.
 * - Vượt trần upload của project Supabase chỉ bị báo SAU khi gửi xong. TUS báo
 *   ngay ở bước tạo upload (server đọc `Upload-Length`).
 *
 * Object chỉ xuất hiện trong bucket khi gửi XONG phần cuối, nên dừng/lỗi giữa
 * chừng không để lại file mồ côi (Supabase tự hủy upload dở sau 24h).
 */

/** Supabase bắt buộc mọi phần (trừ phần cuối) đúng 6MB. */
export const TUS_CHUNK_BYTES = 6 * 1024 * 1024;

const TUS_VERSION = "1.0.0";
const MAX_CHUNK_RETRIES = 3;

export class TusUploadError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "TusUploadError";
    this.status = status;
  }
}

export class TusUploadAbortedError extends Error {
  constructor() {
    super("Upload aborted");
    this.name = "TusUploadAbortedError";
  }
}

function base64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/** `Upload-Metadata`: "key base64(value),key2 base64(value2)" theo đặc tả TUS. */
export function encodeTusMetadata(meta: Record<string, string>): string {
  return Object.entries(meta)
    .map(([k, v]) => `${k} ${base64Utf8(v)}`)
    .join(",");
}

/** Endpoint resumable của Storage từ `NEXT_PUBLIC_SUPABASE_URL`. */
export function resumableUploadEndpoint(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/upload/resumable`;
}

/** `Location` có thể là URL tuyệt đối hoặc path tương đối với endpoint. */
export function resolveUploadUrl(endpoint: string, location: string): string {
  return new URL(location, endpoint).toString();
}

/** Byte/giây → "85 KB/s" / "1.2 MB/s". */
export function formatTransferRate(bytesPerSecond: number): string {
  if (bytesPerSecond >= 1024 * 1024) {
    return `${(bytesPerSecond / 1024 / 1024).toFixed(1)} MB/s`;
  }
  return `${Math.max(1, Math.round(bytesPerSecond / 1024))} KB/s`;
}

/** Giây còn lại → "~45 giây" / "~18 phút" / "~1 giờ 5 phút". */
export function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "";
  if (seconds < 60) return `~${Math.max(1, Math.round(seconds))} giây`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `~${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `~${h} giờ ${m} phút` : `~${h} giờ`;
}

interface ChunkResult {
  status: number;
  offset: number | null;
  body: string;
}

type ChunkSender = (args: {
  url: string;
  headers: Record<string, string>;
  body: Blob;
  signal?: AbortSignal;
  onChunkProgress: (sentInChunk: number) => void;
}) => Promise<ChunkResult>;

function parseOffset(value: string | null): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Trình duyệt: XHR để có `upload.onprogress` giữa một phần 6MB. */
const sendChunkWithXhr: ChunkSender = ({ url, headers, body, signal, onChunkProgress }) =>
  new Promise<ChunkResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PATCH", url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => onChunkProgress(e.loaded);
    xhr.onload = () =>
      resolve({
        status: xhr.status,
        offset: parseOffset(xhr.getResponseHeader("Upload-Offset")),
        body: xhr.responseText,
      });
    xhr.onerror = () => reject(new TypeError("Network error"));
    xhr.onabort = () => reject(new TusUploadAbortedError());
    if (signal) {
      if (signal.aborted) {
        reject(new TusUploadAbortedError());
        return;
      }
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }
    xhr.send(body);
  });

/** Node (e2e) không có XHR: fetch, tiến độ chỉ cập nhật cuối mỗi phần. */
function sendChunkWithFetch(fetchImpl: typeof fetch): ChunkSender {
  return async ({ url, headers, body, signal }) => {
    const res = await fetchImpl(url, { method: "PATCH", headers, body, signal });
    return {
      status: res.status,
      offset: parseOffset(res.headers.get("Upload-Offset")),
      body: await res.text(),
    };
  };
}

function isAbortError(err: unknown): boolean {
  return (
    err instanceof TusUploadAbortedError ||
    (err instanceof Error && err.name === "AbortError")
  );
}

function errorMessage(status: number, body: string): string {
  try {
    const parsed: unknown = JSON.parse(body);
    if (parsed && typeof parsed === "object") {
      const rec = parsed as Record<string, unknown>;
      const msg = rec.message ?? rec.error;
      if (typeof msg === "string" && msg) return `${status}: ${msg}`;
    }
  } catch {
    // Body is not JSON — fall through to the raw text.
  }
  return `${status}: ${body.trim() || "upload failed"}`;
}

export interface TusUploadOptions {
  endpoint: string;
  /**
   * JWT phiên đăng nhập — RLS Storage (`storage_teacher_all`) áp như upload
   * thường. Truyền hàm để lấy token MỚI mỗi phần: file lớn trên mạng chậm có
   * thể tải lâu hơn hạn 1 giờ của JWT.
   */
  accessToken: string | (() => Promise<string>);
  apiKey: string;
  bucket: string;
  objectName: string;
  file: Blob;
  contentType: string;
  /** Gọi mỗi khi có thêm byte được server nhận (hoặc XHR báo đã gửi). */
  onProgress?: (bytesSent: number, bytesTotal: number) => void;
  signal?: AbortSignal;
  chunkSize?: number;
  /** Mặc định `fetch` toàn cục — test truyền vào để giả lập server. */
  fetchImpl?: typeof fetch;
  /** Mặc định: XHR nếu có (trình duyệt), không thì fetch. */
  sendChunk?: ChunkSender;
}

/**
 * Tải `file` lên `bucket/objectName` theo từng phần 6MB. Lỗi mạng/5xx ở một
 * phần → hỏi lại offset (HEAD) và gửi tiếp, tối đa 3 lần liên tiếp.
 * Ném `TusUploadError` (kèm status) hoặc `TusUploadAbortedError`.
 */
export async function tusUpload(opts: TusUploadOptions): Promise<void> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const chunkSize = opts.chunkSize ?? TUS_CHUNK_BYTES;
  const total = opts.file.size;
  const sendChunk =
    opts.sendChunk ??
    (typeof XMLHttpRequest !== "undefined"
      ? sendChunkWithXhr
      : sendChunkWithFetch(fetchImpl));
  const authHeaders = async (): Promise<Record<string, string>> => ({
    Authorization: `Bearer ${
      typeof opts.accessToken === "string" ? opts.accessToken : await opts.accessToken()
    }`,
    apikey: opts.apiKey,
    "Tus-Resumable": TUS_VERSION,
  });

  if (opts.signal?.aborted) throw new TusUploadAbortedError();

  const created = await fetchImpl(opts.endpoint, {
    method: "POST",
    headers: {
      ...(await authHeaders()),
      "Upload-Length": String(total),
      "Upload-Metadata": encodeTusMetadata({
        bucketName: opts.bucket,
        objectName: opts.objectName,
        contentType: opts.contentType,
        cacheControl: "3600",
      }),
      "x-upsert": "false",
    },
    signal: opts.signal,
  });
  if (created.status !== 201) {
    throw new TusUploadError(created.status, errorMessage(created.status, await created.text()));
  }
  const location = created.headers.get("Location");
  if (!location) {
    throw new TusUploadError(500, "500: server did not return an upload URL");
  }
  const uploadUrl = resolveUploadUrl(opts.endpoint, location);

  let offset = 0;
  let failures = 0;
  opts.onProgress?.(0, total);

  while (offset < total) {
    if (opts.signal?.aborted) throw new TusUploadAbortedError();
    const end = Math.min(offset + chunkSize, total);
    const chunkStart = offset;
    let result: ChunkResult | null = null;
    try {
      result = await sendChunk({
        url: uploadUrl,
        headers: {
          ...(await authHeaders()),
          "Upload-Offset": String(offset),
          "Content-Type": "application/offset+octet-stream",
        },
        body: opts.file.slice(offset, end),
        signal: opts.signal,
        onChunkProgress: (sent) =>
          opts.onProgress?.(Math.min(total, chunkStart + sent), total),
      });
    } catch (err) {
      if (isAbortError(err)) throw new TusUploadAbortedError();
      result = null;
    }

    if (result && result.status === 204 && result.offset !== null) {
      offset = result.offset;
      failures = 0;
      opts.onProgress?.(offset, total);
      continue;
    }

    // 4xx (except 409 offset mismatch) will not fix itself on retry.
    if (result && result.status >= 400 && result.status < 500 && result.status !== 409) {
      throw new TusUploadError(result.status, errorMessage(result.status, result.body));
    }

    failures += 1;
    if (failures > MAX_CHUNK_RETRIES) {
      throw new TusUploadError(
        result?.status ?? 0,
        result ? errorMessage(result.status, result.body) : "Network error"
      );
    }
    // Ask the server how far it actually got, then resume from there.
    try {
      const head = await fetchImpl(uploadUrl, {
        method: "HEAD",
        headers: await authHeaders(),
        signal: opts.signal,
      });
      const serverOffset = parseOffset(head.headers.get("Upload-Offset"));
      if (head.ok && serverOffset !== null) offset = serverOffset;
    } catch (err) {
      if (isAbortError(err)) throw new TusUploadAbortedError();
      // Keep the last known offset and retry the chunk.
    }
  }
}
