// E2E đính kèm tệp dữ liệu vào đề bằng đường UPLOAD THẲNG lên Storage.
//
// Bối cảnh: tệp đính kèm từng đi qua Server Action — Vercel chặn body > 4.5MB
// nên file train_data.csv 100MB làm sập cả trang. Giờ trình duyệt upload thẳng
// (phiên GV, policy `storage_teacher_all`) theo path server cấp, rồi gọi
// `finalizeAttachmentUploads`. Các ca dưới đây kiểm:
//   - server chỉ nhận path do chính nó cấp cho đúng khóa, và file phải có thật;
//   - dọn file tải dở không bao giờ đụng tới tệp đã thuộc đề;
//   - GV khóa khác không xin được path / không ghi được vào đề;
//   - xem trước file lớn chỉ đọc phần đầu (trang GV + trang công khai), và
//     link tải file > 4MB chuyển sang link ký của Storage thay vì stream.
//
// Chạy: pnpm test:e2e (cần .env.local + mạng).
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  createAssignment,
  discardAttachmentUploads,
  finalizeAttachmentUploads,
  getAssignmentSpec,
  prepareAttachmentUploads,
} from "@/lib/actions/grading";
import { extractAttachmentPaths } from "@/lib/assignment-utils";
import { loadPublicCheckpoint, resolveShortSpecRequest } from "@/lib/checkpoint-data";
import { PREVIEW_MAX_BYTES } from "@/lib/spec-storage";
import { resumableUploadEndpoint, tusUpload } from "@/lib/tus-upload";

import {
  admin,
  cleanupAll,
  clientFor,
  createUser,
  runAs,
  trackCourseCode,
  trackFile,
  uniqueSuffix,
  type TestUser,
} from "./_harness";

const ts = uniqueSuffix();
const CODE = `AU${String(ts).slice(-4)}`;
const SESSION = 9;

let gv: TestUser;
let otherGv: TestUser;
let courseId: string;
let assignmentId: string;

/** CSV ~`rows` dòng, mỗi dòng cố định 32 byte để biết chính xác kích thước. */
/** Per-test timeout for the case that must upload a real > 4MB object. */
const LARGE_UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;

function makeCsv(rows: number): string {
  const lines = ["id,text,label".padEnd(31, " ")];
  for (let i = 1; i < rows; i++) lines.push(`${i},hello world,1`.padEnd(31, " "));
  return `${lines.join("\n")}\n`;
}

/**
 * Danh sách tệp đính kèm đúng như app đọc: cột `attachment_file_paths` nếu DB
 * đã có (migration 20261022220000), không thì marker trong `instructions`.
 */
async function storedPaths(): Promise<string[]> {
  const { data, error } = await admin()
    .from("assignments")
    .select("*")
    .eq("id", assignmentId)
    .single();
  if (error) throw new Error(`Đọc đề: ${error.message}`);
  const row = data as { instructions: string | null; attachment_file_paths?: string[] | null };
  return extractAttachmentPaths(row.instructions, row.attachment_file_paths ?? null);
}

async function existsInStorage(path: string): Promise<boolean> {
  const slash = path.indexOf("/");
  const { data } = await admin()
    .storage.from("assignment-specs")
    .list(path.slice(0, slash), { search: path.slice(slash + 1) });
  return (data ?? []).some((o) => o.name === path.slice(slash + 1));
}

/** Đi trọn 3 bước như trình duyệt: xin path → upload bằng phiên GV → xác nhận. */
async function attach(name: string, body: string): Promise<string> {
  const prep = await runAs(gv, () =>
    prepareAttachmentUploads(assignmentId, [{ name, size: body.length }])
  );
  if (prep.error || !prep.slots) throw new Error(`prepare: ${prep.error}`);
  const path = prep.slots[0].path;
  trackFile(path);

  // Same route as the browser: TUS resumable upload with the teacher's own
  // session, so Storage RLS (`storage_teacher_all`) still applies.
  await tusAs(gv, path, body);

  const fin = await runAs(gv, () => finalizeAttachmentUploads(assignmentId, [path]));
  if (fin.error) throw new Error(`finalize: ${fin.error}`);
  return path;
}

async function tusAs(user: TestUser, path: string, body: string): Promise<void> {
  const client = await clientFor(user);
  const { data } = await client.auth.getSession();
  if (!data.session) throw new Error("no session");
  await tusUpload({
    endpoint: resumableUploadEndpoint(process.env.NEXT_PUBLIC_SUPABASE_URL!),
    accessToken: data.session.access_token,
    apiKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    bucket: "assignment-specs",
    objectName: path,
    file: new Blob([body], { type: "text/csv" }),
    contentType: "text/csv",
  });
}

beforeAll(async () => {
  gv = await createUser(`au.gv.${ts}`, { full_name: "GV Dinh Kem", role: "teacher" });
  otherGv = await createUser(`au.gv2.${ts}`, { full_name: "GV Khac", role: "teacher" });

  const teacher = await clientFor(gv);
  const { data: course, error: courseErr } = await teacher
    .from("courses")
    .insert({ code: CODE, name: "Khoa Dinh Kem", teacher_id: gv.id })
    .select("id")
    .single();
  if (courseErr) throw new Error(`Tạo khóa: ${courseErr.message}`);
  courseId = course.id;
  trackCourseCode(CODE);

  const form = new FormData();
  form.set("course_id", courseId);
  form.set("session_number", String(SESSION));
  form.set("title", `[${CODE} - Checkpoints] Buổi ${SESSION} Đề bài`);
  form.set(
    "spec_file",
    new File(["THỰC HÀNH\nDùng train_data.csv để huấn luyện."], "de.txt", {
      type: "text/plain",
    })
  );
  const res = await runAs(gv, () => createAssignment({}, form));
  if (res.error) throw new Error(`Tạo đề: ${res.error}`);

  const { data: row } = await admin()
    .from("assignments")
    .select("id, spec_file_path")
    .eq("course_id", courseId)
    .eq("session_number", SESSION)
    .single();
  assignmentId = row!.id;
  if (row!.spec_file_path) trackFile(row!.spec_file_path);
});

afterAll(cleanupAll);

describe("prepareAttachmentUploads — kiểm trước khi upload", () => {
  it("should hand out a path for a file over 50MB — the app sets no size cap", async () => {
    const res = await runAs(gv, () =>
      prepareAttachmentUploads(assignmentId, [
        { name: "train_data.csv", size: 100 * 1024 * 1024 },
      ])
    );
    expect(res.error).toBeUndefined();
    expect(res.slots).toHaveLength(1);
    expect(res.slots![0].path.startsWith(`${courseId}/`)).toBe(true);
  });

  it("should give paths inside the assignment's own course folder", async () => {
    const res = await runAs(gv, () =>
      prepareAttachmentUploads(assignmentId, [
        { name: "train_data.csv", size: 10 },
        { name: "test_data.csv", size: 10 },
      ])
    );
    expect(res.slots).toHaveLength(2);
    for (const s of res.slots!) expect(s.path.startsWith(`${courseId}/`)).toBe(true);
    expect(res.slots![0].path).not.toBe(res.slots![1].path);
  });

  it("should not hand out paths to a teacher of another course", async () => {
    const res = await runAs(otherGv, () =>
      prepareAttachmentUploads(assignmentId, [{ name: "x.csv", size: 10 }])
    );
    expect(res.error).toBe("Không tìm thấy đề bài.");
  });
});

describe("finalizeAttachmentUploads — ghi tệp đã upload vào đề", () => {
  it("should attach a file uploaded straight to Storage", async () => {
    const path = await attach("test_data.csv", makeCsv(50));
    expect(await storedPaths()).toContain(path);

    const spec = await runAs(gv, () => getAssignmentSpec(assignmentId));
    const file = spec.files?.find((f) => f.path === path);
    expect(file?.kind).toBe("text");
    expect(file?.content).toContain("hello world");
    expect(file?.totalBytes).toBeUndefined();
  });

  it("should refuse a path that was never uploaded and leave the assignment unchanged", async () => {
    const before = await storedPaths();
    const ghost = `${courseId}/${Date.now()}-att-ghost.csv`;
    const res = await runAs(gv, () => finalizeAttachmentUploads(assignmentId, [ghost]));
    expect(res.error).toContain("chưa tải lên xong");
    expect(await storedPaths()).toEqual(before);
  });

  it("should refuse a path outside this course even if the file exists", async () => {
    // File THẬT nằm ở thư mục khác — nếu chỉ kiểm "có tồn tại" thì sẽ lọt.
    const foreign = `${otherGv.id}/${Date.now()}-att-foreign.csv`;
    trackFile(foreign);
    await admin()
      .storage.from("assignment-specs")
      .upload(foreign, new TextEncoder().encode("a,b\n"), { contentType: "text/csv" });

    const before = await storedPaths();
    const res = await runAs(gv, () => finalizeAttachmentUploads(assignmentId, [foreign]));
    expect(res.error).toBe("Đường dẫn tệp đính kèm không hợp lệ.");
    expect(await storedPaths()).toEqual(before);
  });
});

describe("discardAttachmentUploads — dọn tệp tải dở", () => {
  it("should delete an uploaded-but-unattached file", async () => {
    const prep = await runAs(gv, () =>
      prepareAttachmentUploads(assignmentId, [{ name: "half.csv", size: 4 }])
    );
    const path = prep.slots![0].path;
    trackFile(path);
    const teacher = await clientFor(gv);
    await teacher.storage
      .from("assignment-specs")
      .upload(path, new TextEncoder().encode("a,b\n"), { contentType: "text/csv" });
    expect(await existsInStorage(path)).toBe(true);

    await runAs(gv, () => discardAttachmentUploads(assignmentId, [path]));
    expect(await existsInStorage(path)).toBe(false);
  });

  it("should never delete a file that already belongs to the assignment", async () => {
    const [attached] = await storedPaths();
    expect(attached).toBeTruthy();
    await runAs(gv, () => discardAttachmentUploads(assignmentId, [attached]));
    expect(await existsInStorage(attached)).toBe(true);
    expect(await storedPaths()).toContain(attached);
  });
});

describe("Xem trước file lớn — chỉ đọc phần đầu", () => {
  let bigPath: string;
  const bigCsv = makeCsv(40_000); // 1.28MB > PREVIEW_MAX_BYTES

  beforeAll(async () => {
    bigPath = await attach("train_data.csv", bigCsv);
  });

  it("should show only the head of a large CSV to the teacher, cut at a whole row", async () => {
    const spec = await runAs(gv, () => getAssignmentSpec(assignmentId));
    const file = spec.files?.find((f) => f.path === bigPath);
    expect(file?.totalBytes).toBe(bigCsv.length);
    expect(file!.content!.length).toBeLessThanOrEqual(PREVIEW_MAX_BYTES);
    expect(file!.content!.startsWith("id,text,label")).toBe(true);
    // Mỗi dòng đủ 31 ký tự — không có bản ghi bị cắt dở ở cuối.
    expect(file!.content!.split("\n").every((l) => l.length === 31)).toBe(true);
  });

  it("should show only the head on the public checkpoint page too", async () => {
    const payload = await loadPublicCheckpoint(assignmentId);
    const file = payload?.files.find((f) => f.path === bigPath);
    expect(file?.totalBytes).toBe(bigCsv.length);
    expect(file!.content!.length).toBeLessThanOrEqual(PREVIEW_MAX_BYTES);
  });

  it("should stream a small file directly from the short link", async () => {
    const paths = await storedPaths();
    const idx = paths.findIndex((p) => p.endsWith("-att-test_data.csv")) + 1;
    const res = await resolveShortSpecRequest([assignmentId, String(idx)]);
    expect(res.kind).toBe("stream");
  });

  // The app learns a file is > 4MB only from Storage's real object size, so a
  // real > 4MB object has to be uploaded. Keep it just over the threshold, and
  // give this case its own timeout: on a slow uplink (~30KB/s measured
  // 2026-12-28) the upload alone outlasts the suite-wide 180s.
  it(
    "should redirect a file over 4MB to a signed Storage link instead of streaming",
    async () => {
      const justOver4Mb = Math.ceil((4 * 1024 * 1024 + 1024) / 32) + 1; // 32-byte rows (31 + newline)
      const hugePath = await attach("huge.csv", makeCsv(justOver4Mb));
      const paths = await storedPaths();
      const res = await resolveShortSpecRequest([
        assignmentId,
        String(paths.indexOf(hugePath) + 1),
      ]);
      expect(res.kind).toBe("redirect");
      if (res.kind === "redirect") {
        expect(res.targetPathOrUrl).toContain("/storage/v1/object/sign/");
      }
    },
    LARGE_UPLOAD_TIMEOUT_MS
  );
});
