"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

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
  createClassFromLms,
  type CreateClassFromLmsResult,
} from "@/lib/actions/classes";
import {
  clearLmsRosterImport,
  type LmsRosterImportPayload,
  readLmsRosterImport,
} from "@/lib/lms-bridge";
import { extractShortClassCodeFromLms } from "@/lib/lms-class-import";
import { parseBulkStudentNames } from "@/lib/substitute-classes";

import type { CourseOption } from "./class-form";

export interface CurriculumClassChoice {
  id: string;
  classCode: string;
  courseId: string;
  courseCode: string;
  totalSessions: number;
  filledSessionsCount: number;
}

const NO_CURRICULUM_VALUE = "__none__";

export function LmsImportClassDialog({
  courses,
  curriculumClasses,
  existingClassCodes,
  autoImportFromLms = false,
}: {
  courses: CourseOption[];
  curriculumClasses: CurriculumClassChoice[];
  existingClassCodes: string[];
  autoImportFromLms?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [roster, setRoster] = useState<LmsRosterImportPayload | null>(null);
  const [loadNotice, setLoadNotice] = useState("");

  // Form state
  const [courseId, setCourseId] = useState("");
  const [classCode, setClassCode] = useState("");
  const [totalSessions, setTotalSessions] = useState("14");
  const [curriculumClassId, setCurriculumClassId] =
    useState<string>(NO_CURRICULUM_VALUE);
  const [description, setDescription] = useState("");
  const [rawStudentNames, setRawStudentNames] = useState("");
  const [defaultPassword, setDefaultPassword] = useState("123456");

  const [formError, setFormError] = useState("");
  const [result, setResult] = useState<CreateClassFromLmsResult | null>(null);
  const [copiedAccounts, setCopiedAccounts] = useState(false);
  const [creating, startCreate] = useTransition();
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const existingCodeSet = useMemo(
    () => new Set(existingClassCodes.map((c) => c.trim().toUpperCase())),
    [existingClassCodes]
  );

  const pickBestCurriculumForCourse = useCallback(
    (targetCourseId: string): string => {
      if (!targetCourseId) return NO_CURRICULUM_VALUE;
      const sameCourse = curriculumClasses
        .filter((c) => c.courseId === targetCourseId && c.filledSessionsCount > 0)
        .sort(
          (a, b) =>
            b.filledSessionsCount - a.filledSessionsCount ||
            b.classCode.localeCompare(a.classCode, "vi", { numeric: true })
        );
      return sameCourse[0]?.id ?? NO_CURRICULUM_VALUE;
    },
    [curriculumClasses]
  );

  const guessCourseId = useCallback(
    (payload: LmsRosterImportPayload): string => {
      const sorted = [...courses].sort((a, b) => b.code.length - a.code.length);
      const haystacks = [
        payload.classCode || "",
        payload.courseShortName || "",
        payload.courseName || "",
      ]
        .join(" ")
        .toUpperCase();
      const hit = sorted.find((c) => haystacks.includes(c.code.toUpperCase()));
      return hit?.id ?? courses[0]?.id ?? "";
    },
    [courses]
  );

  const loadFromExtension = useCallback(async () => {
    setLoadNotice("");
    setFormError("");
    setResult(null);
    const res = await readLmsRosterImport();
    if (!res.installed || !res.ok || !res.roster) {
      setLoadNotice(
        res.error ||
          "Chưa đọc được dữ liệu lớp từ Extension. Hãy reload Chrome Extension lên v1.3.0 rồi bấm lại nút ➕ Tạo lớp ở Buổi 1 trên MindX LMS."
      );
      setOpen(true);
      return;
    }

    const r = res.roster;
    setRoster(r);

    const matchedCourseId = guessCourseId(r);
    setCourseId(matchedCourseId);

    const extracted = extractShortClassCodeFromLms(
      r.classCode,
      courses.map((c) => c.code)
    );
    const matchedCourse = courses.find((c) => c.id === matchedCourseId);
    if (extracted && !existingCodeSet.has(extracted)) {
      setClassCode(extracted);
    } else if (matchedCourse?.suggestedCode) {
      setClassCode(matchedCourse.suggestedCode);
    } else {
      setClassCode(extracted || "");
    }

    const inferredTotal =
      r.totalSessions && r.totalSessions > 0
        ? r.totalSessions
        : r.sessions && r.sessions.length > 0
          ? Math.max(...r.sessions.map((s) => s.sessionNumber))
          : 14;
    setTotalSessions(String(inferredTotal));

    setCurriculumClassId(pickBestCurriculumForCourse(matchedCourseId));
    setDescription(r.classCode ? `Mã LMS: ${r.classCode}` : "");
    setRawStudentNames(r.students.map((s) => s.fullName).join("\n"));
    setDefaultPassword("123456");
    setOpen(true);
  }, [courses, existingCodeSet, guessCourseId, pickBestCurriculumForCourse]);

  useEffect(() => {
    if (!autoImportFromLms) return;
    const timer = setTimeout(() => {
      void loadFromExtension();
    }, 250);
    return () => clearTimeout(timer);
  }, [autoImportFromLms, loadFromExtension]);

  function handleCourseChange(nextCourseId: string) {
    setCourseId(nextCourseId);
    const course = courses.find((c) => c.id === nextCourseId);
    const extracted = roster
      ? extractShortClassCodeFromLms(
          roster.classCode,
          course ? [course.code] : courses.map((c) => c.code)
        )
      : "";
    if (extracted && !existingCodeSet.has(extracted)) {
      setClassCode(extracted);
    } else if (course?.suggestedCode) {
      setClassCode(course.suggestedCode);
    }
    setCurriculumClassId(pickBestCurriculumForCourse(nextCourseId));
  }

  const parsedStudents = useMemo(
    () => parseBulkStudentNames(rawStudentNames),
    [rawStudentNames]
  );

  // Sắp lớp cùng khóa lên đầu, ưu tiên lớp nhiều buổi có nội dung nhất
  const sortedCurriculumClasses = useMemo(() => {
    return [...curriculumClasses].sort((a, b) => {
      const aSame = a.courseId === courseId ? 1 : 0;
      const bSame = b.courseId === courseId ? 1 : 0;
      if (aSame !== bSame) return bSame - aSame;
      if (a.filledSessionsCount !== b.filledSessionsCount) {
        return b.filledSessionsCount - a.filledSessionsCount;
      }
      return b.classCode.localeCompare(a.classCode, "vi", { numeric: true });
    });
  }, [curriculumClasses, courseId]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    startCreate(async () => {
      const res = await createClassFromLms({
        courseId,
        classCode,
        totalSessions: Number(totalSessions) || 14,
        description,
        curriculumClassId:
          curriculumClassId === NO_CURRICULUM_VALUE ? null : curriculumClassId,
        lmsSessions: roster?.sessions ?? [],
        studentNames: parsedStudents,
        defaultPassword,
      });

      if (res.error && !res.classId) {
        setFormError(res.error);
        return;
      }

      clearLmsRosterImport();
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", "/teacher");
      }
      setResult(res);
      router.refresh();
    });
  }

  async function handleCopyAccounts() {
    if (!result?.createdAccounts?.length) return;
    const lines = [
      `Thông tin đăng nhập CodeLuma — Lớp ${result.classCode ?? classCode}:`,
      ...result.createdAccounts.map(
        (acc, idx) =>
          `${idx + 1}. ${acc.fullName} — Tài khoản: ${acc.username} | Mật khẩu: ${acc.password}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedAccounts(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedAccounts(false), 2500);
    } catch {}
  }

  function handleClose(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen && typeof window !== "undefined") {
      if (window.location.search.includes("import=lms")) {
        window.history.replaceState({}, "", "/teacher");
      }
    }
  }

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {result?.classId ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <span>✅</span>
                <span>Đã tạo lớp {result.classCode} thành công!</span>
              </DialogTitle>
              <DialogDescription>
                Đã khởi tạo đủ {result.sessionsUpdated ?? totalSessions} buổi học
                (kèm giáo án &amp; ngày học từ LMS).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {result.error && (
                <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                  ⚠️ {result.error}
                </p>
              )}

              {result.createdAccounts && result.createdAccounts.length > 0 && (
                <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      🆕 Tài khoản mới tạo ({result.createdAccounts.length} học
                      viên)
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant={copiedAccounts ? "default" : "outline"}
                      onClick={handleCopyAccounts}
                      className={
                        copiedAccounts
                          ? "h-7 cursor-pointer bg-emerald-600 text-xs text-white hover:bg-emerald-600"
                          : "h-7 cursor-pointer text-xs"
                      }
                    >
                      {copiedAccounts
                        ? "✓ Đã sao chép"
                        : "📋 Copy danh sách tài khoản"}
                    </Button>
                  </div>
                  <div className="max-h-56 overflow-y-auto rounded-md border bg-background">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 border-b bg-muted/60 text-muted-foreground">
                        <tr>
                          <th className="px-2.5 py-1.5 font-medium">Họ tên</th>
                          <th className="px-2.5 py-1.5 font-medium">
                            Tài khoản
                          </th>
                          <th className="px-2.5 py-1.5 font-medium">
                            Mật khẩu
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {result.createdAccounts.map((acc) => (
                          <tr key={acc.username}>
                            <td className="px-2.5 py-1.5 font-medium">
                              {acc.fullName}
                            </td>
                            <td className="px-2.5 py-1.5 font-mono text-primary">
                              {acc.username}
                            </td>
                            <td className="px-2.5 py-1.5 font-mono">
                              {acc.password}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {result.matchedStudents && result.matchedStudents.length > 0 && (
                <div className="space-y-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                    ✓ Đã tự thêm {result.matchedStudents.length} học viên đã có
                    tài khoản sẵn:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.matchedStudents.map((s) => (
                      <Badge
                        key={`${s.fullName}-${s.username ?? ""}`}
                        variant="secondary"
                        className="text-[11px] font-normal"
                      >
                        {s.fullName}
                        {s.username ? ` (@${s.username})` : ""}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {result.failedStudents && result.failedStudents.length > 0 && (
                <div className="space-y-1 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                  <p className="font-semibold">
                    ⚠️ Không thêm được {result.failedStudents.length} học viên:
                  </p>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {result.failedStudents.map((f) => (
                      <li key={f.fullName}>
                        {f.fullName}: {f.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <DialogFooter className="mt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
              >
                Đóng
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const targetId = result.classId;
                  setOpen(false);
                  if (targetId) {
                    router.push(`/teacher/classes/${targetId}`);
                  }
                }}
              >
                → Mở lớp {result.classCode}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>➕ Tạo lớp mới từ MindX LMS</DialogTitle>
              <DialogDescription>
                Tự động chép giáo án từ lớp cùng khóa trên CodeLuma, điền lịch
                học từ LMS và thêm/tạo tài khoản học viên trong 1 bước.
              </DialogDescription>
            </DialogHeader>

            {loadNotice ? (
              <div className="space-y-3">
                <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
                  {loadNotice}
                </p>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleClose(false)}
                  >
                    Đóng
                  </Button>
                </DialogFooter>
              </div>
            ) : courses.length === 0 ? (
              <div className="space-y-3">
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  Bạn chưa tạo khóa học nào trên CodeLuma. Hãy bấm{" "}
                  <strong>+ Tạo khóa học</strong> trước rồi tạo lớp nhé.
                </p>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleClose(false)}
                  >
                    Đóng
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {roster && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                    <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                      📥 LMS: {roster.classCode || "Chưa rõ mã"}
                      {roster.courseName ? ` · ${roster.courseName}` : ""}
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {roster.students.length} HV ·{" "}
                      {roster.sessions?.length || roster.totalSessions || 14}{" "}
                      buổi
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label>Khóa học trên CodeLuma *</Label>
                  <Select value={courseId} onValueChange={handleCourseChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Chọn khóa học" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map((course) => (
                        <SelectItem key={course.id} value={course.id}>
                          {course.code} — {course.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="lms-import-class-code">
                      Mã lớp CodeLuma *
                    </Label>
                    <Input
                      id="lms-import-class-code"
                      value={classCode}
                      onChange={(e) =>
                        setClassCode(e.target.value.toUpperCase())
                      }
                      placeholder="VD: PTB36, CSA29"
                      className="uppercase"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lms-import-sessions">Số buổi *</Label>
                    <Input
                      id="lms-import-sessions"
                      type="number"
                      min={1}
                      max={100}
                      value={totalSessions}
                      onChange={(e) => setTotalSessions(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Chép giáo án (nội dung &amp; hình thức buổi) từ lớp</Label>
                  <Select
                    value={curriculumClassId}
                    onValueChange={setCurriculumClassId}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Chọn lớp mẫu giáo án" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_CURRICULUM_VALUE}>
                        Không chép từ lớp cũ (chỉ dùng nội dung &amp; lịch từ LMS)
                      </SelectItem>
                      {sortedCurriculumClasses.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.classCode} ({cls.courseCode} ·{" "}
                          {cls.filledSessionsCount}/{cls.totalSessions} buổi có
                          nội dung)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    Ưu tiên nội dung &amp; hình thức buổi (kiểm tra, SPCK, Demo
                    Day) từ lớp mẫu; buổi nào còn trống sẽ tự bổ sung từ LMS và
                    điền ngày học theo lịch MindX LMS.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="lms-import-desc">Mô tả lớp</Label>
                    <Input
                      id="lms-import-desc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="VD: Mã LMS: BH-C4K-PTB36-ONL-HB"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lms-import-password">
                      Mật khẩu mặc định (HV mới) *
                    </Label>
                    <Input
                      id="lms-import-password"
                      value={defaultPassword}
                      onChange={(e) => setDefaultPassword(e.target.value)}
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="lms-import-students">
                      Danh sách học viên ({parsedStudents.length} em)
                    </Label>
                    <span className="text-[11px] text-muted-foreground">
                      1 học viên / dòng — tự khớp tài khoản cũ hoặc tạo mới
                    </span>
                  </div>
                  <Textarea
                    id="lms-import-students"
                    rows={5}
                    value={rawStudentNames}
                    onChange={(e) => setRawStudentNames(e.target.value)}
                    placeholder="Nguyễn Văn A&#10;Trần Thị B"
                  />
                </div>

                {formError && (
                  <p className="text-sm font-medium text-destructive">
                    {formError}
                  </p>
                )}

                <DialogFooter className="mt-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleClose(false)}
                    disabled={creating}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    disabled={creating || !courseId || !classCode.trim()}
                  >
                    {creating
                      ? "⏳ Đang tạo lớp & học viên..."
                      : `➕ Tạo lớp (${parsedStudents.length} HV)`}
                  </Button>
                </DialogFooter>
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
