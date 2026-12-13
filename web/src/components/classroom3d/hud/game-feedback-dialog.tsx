"use client";

import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  Send,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  deleteRoom3DFeedbackAction,
  listRoom3DFeedbacksAction,
  submitRoom3DFeedbackAction,
  updateRoom3DFeedbackStatusAction,
} from "@/lib/actions/room3d-feedback";
import {
  ROOM3D_FEEDBACK_CATEGORIES,
  ROOM3D_FEEDBACK_CATEGORY_BY_ID,
  ROOM3D_FEEDBACK_STATUS_META,
  type Room3DFeedbackCategory,
  type Room3DFeedbackItem,
  type Room3DFeedbackStatus,
  buildTeacherFeedbackImprovementSummary,
  computeRoom3DFeedbackStats,
} from "@/lib/classroom3d/game-feedback";

/**
 * Hộp thoại Góp Ý & Cải Tiến Trò Chơi 3D dùng chung cho:
 * 1) Học viên gửi ý tưởng mới / báo lỗi / nhận xét đồ họa & câu cá ngay trong Phòng 3D
 * 2) Giáo viên xem lại toàn bộ góp ý (theo lớp hoặc tất cả các lớp), lọc theo chủ đề/trạng thái,
 *    đánh dấu `Mới -> Ghi nhận làm -> Đã cải tiến`, phản hồi cho học viên và 1-Click Copy bản tổng hợp để cải tiến!
 */
export function GameFeedbackDialog({
  open,
  classId,
  classCode,
  isTeacher,
  contextBadge = null,
  defaultView = "auto",
  onClose,
  onNewCountChange,
}: {
  open: boolean;
  classId: string;
  classCode: string;
  isTeacher: boolean;
  contextBadge?: string | null;
  defaultView?: "auto" | "submit" | "review";
  onClose: () => void;
  onNewCountChange?: (newCount: number) => void;
}) {
  const [activeTab, setActiveTab] = useState<"submit" | "review">(
    defaultView === "auto" ? (isTeacher ? "review" : "submit") : defaultView
  );
  const [includeAllMyClasses, setIncludeAllMyClasses] = useState(false);
  const [items, setItems] = useState<Room3DFeedbackItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Form gửi góp ý mới
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState<Room3DFeedbackCategory>("idea");
  const [content, setContent] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [isSubmitting, startSubmitTransition] = useTransition();

  // Bộ lọc & Copy tổng hợp của Giáo viên
  const [filterCategory, setFilterCategory] = useState<
    Room3DFeedbackCategory | "all"
  >("all");
  const [filterStatus, setFilterStatus] = useState<
    Room3DFeedbackStatus | "all"
  >("all");
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [pendingUpdateId, setPendingUpdateId] = useState<string | null>(null);

  const loadFeedbacks = useCallback(async () => {
    setLoading(true);
    const res = await listRoom3DFeedbacksAction(
      classId,
      isTeacher && includeAllMyClasses
    );
    setLoading(false);
    if (res.ok) {
      setItems(res.items);
      onNewCountChange?.(res.stats.newCount);
    }
  }, [classId, includeAllMyClasses, isTeacher, onNewCountChange]);

  useEffect(() => {
    if (!open) return;
    setActiveTab(
      defaultView === "auto" ? (isTeacher ? "review" : "submit") : defaultView
    );
    void loadFeedbacks();
  }, [defaultView, isTeacher, loadFeedbacks, open]);

  const stats = useMemo(() => computeRoom3DFeedbackStats(items), [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterCategory !== "all" && item.category !== filterCategory) {
        return false;
      }
      if (filterStatus !== "all" && item.status !== filterStatus) {
        return false;
      }
      return true;
    });
  }, [filterCategory, filterStatus, items]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitSuccess(false);

    startSubmitTransition(async () => {
      const res = await submitRoom3DFeedbackAction({
        classId,
        category,
        rating,
        content,
        contextBadge,
      });
      if (!res.ok) {
        setFormError(res.error ?? "Không gửi được góp ý.");
        return;
      }
      setContent("");
      setSubmitSuccess(true);
      if (res.item) {
        setItems((prev) => {
          const next = [res.item!, ...prev];
          onNewCountChange?.(computeRoom3DFeedbackStats(next).newCount);
          return next;
        });
      } else {
        await loadFeedbacks();
      }
    });
  };

  const handleTeacherStatusChange = async (
    item: Room3DFeedbackItem,
    nextStatus: Room3DFeedbackStatus,
    nextNote?: string | null
  ) => {
    setPendingUpdateId(item.id);
    const resolvedNote =
      nextNote !== undefined ? nextNote : item.teacherNote;
    const res = await updateRoom3DFeedbackStatusAction({
      feedbackId: item.id,
      classId: item.classId,
      status: nextStatus,
      teacherNote: resolvedNote,
    });
    setPendingUpdateId(null);
    if (res.ok) {
      setItems((prev) => {
        const next = prev.map((x) =>
          x.id === item.id
            ? { ...x, status: nextStatus, teacherNote: resolvedNote ?? null }
            : x
        );
        onNewCountChange?.(computeRoom3DFeedbackStats(next).newCount);
        return next;
      });
      setEditingNoteId(null);
    }
  };

  const handleConfirmDeleteForm = async (formData: FormData) => {
    const feedbackId = String(formData.get("feedbackId") ?? "");
    const itemClassId = String(formData.get("classId") ?? classId);
    const authorId = String(formData.get("authorId") ?? "");
    if (!feedbackId) return;

    const res = await deleteRoom3DFeedbackAction({
      feedbackId,
      classId: itemClassId,
      authorId,
    });
    if (res.ok) {
      setItems((prev) => {
        const next = prev.filter((x) => x.id !== feedbackId);
        onNewCountChange?.(computeRoom3DFeedbackStats(next).newCount);
        return next;
      });
    }
  };

  const handleCopyImprovementBrief = async () => {
    const scopeLabel = includeAllMyClasses
      ? "Tất cả các lớp"
      : `Lớp ${classCode}`;
    const text = buildTeacherFeedbackImprovementSummary(items, scopeLabel);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBrief(true);
      window.setTimeout(() => setCopiedBrief(false), 2600);
    } catch {
      // ignore clipboard restriction
    }
  };

  const selectedCatMeta = ROOM3D_FEEDBACK_CATEGORY_BY_ID[category];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-teal-400/40 bg-slate-900 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-teal-800/90 via-cyan-900/90 to-slate-900 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/40">
              <Lightbulb className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-black sm:text-lg">
                {isTeacher
                  ? `Hộp Thư Góp Ý & Cải Tiến Trò Chơi 3D — Lớp ${classCode}`
                  : `Góp Ý Cải Tiến Thành Phố 3D — Lớp ${classCode}`}
              </h3>
              <p className="text-xs text-cyan-100/90">
                {isTeacher
                  ? "Xem đề xuất của học viên, đánh dấu lộ trình nâng cấp và sao chép bản tổng hợp cải tiến"
                  : "Mọi ý tưởng hay & báo lỗi của em đều được thầy giáo đọc để nâng cấp trò chơi thú vị hơn!"}
              </p>
            </div>
          </div>

          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            className="rounded-full text-white hover:bg-white/15"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Thanh chuyển Tab cho Giáo viên (Duyệt góp ý HS <-> Tự ghi chú nhanh) */}
        {isTeacher && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/60 px-4 py-2">
            <div className="inline-flex gap-1 rounded-xl bg-white/5 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("review")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeTab === "review"
                    ? "bg-teal-500 text-slate-950"
                    : "text-slate-300 hover:bg-white/10"
                }`}
              >
                📬 Danh sách góp ý ({stats.totalCount})
                {stats.newCount > 0 ? ` · ${stats.newCount} mới` : ""}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("submit")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeTab === "submit"
                    ? "bg-teal-500 text-slate-950"
                    : "text-slate-300 hover:bg-white/10"
                }`}
              >
                ✍️ Ghi chú ý tưởng của GV
              </button>
            </div>

            {activeTab === "review" && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIncludeAllMyClasses((v) => !v)}
                  className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    includeAllMyClasses
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-100"
                      : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {includeAllMyClasses
                    ? "🌐 Đang xem: Tất cả lớp"
                    : `🏫 Chỉ lớp ${classCode}`}
                </button>

                <Button
                  size="xs"
                  onClick={handleCopyImprovementBrief}
                  disabled={items.length === 0}
                  className="gap-1.5 rounded-xl bg-amber-400 font-black text-slate-950 hover:bg-amber-300"
                >
                  {copiedBrief ? (
                    <>
                      <Check className="size-3.5" />
                      <span>Đã copy bản tổng hợp!</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="size-3.5" />
                      <span>Copy tổng hợp để cải tiến</span>
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Nội dung chính */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === "submit" ? (
            <div className="space-y-5">
              <form
                onSubmit={handleSubmit}
                className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4"
              >
                {/* 1. Chọn số sao yêu thích */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200">
                    1. Trải nghiệm Phòng 3D hiện tại:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} sao`}
                        className="rounded-lg p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`size-6 ${
                            star <= rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-600"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-1.5 text-xs font-black text-amber-300">
                      {rating}/5
                    </span>
                  </div>
                </div>

                {/* 2. Chọn chủ đề */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-200">
                    2. Chủ đề muốn góp ý / cải tiến:
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {ROOM3D_FEEDBACK_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                          category === cat.id
                            ? "border-teal-400 bg-teal-500/25 text-white"
                            : "border-white/10 bg-black/25 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        <span>{cat.emoji}</span>
                        <span className="truncate">{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Nội dung chi tiết */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="room3d-feedback-content"
                      className="text-xs font-bold text-slate-200"
                    >
                      3. Nội dung đề xuất hoặc mô tả lỗi:
                    </label>
                    {contextBadge && (
                      <span className="rounded-full border border-cyan-400/35 bg-cyan-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
                        📍 Vị trí đính kèm: {contextBadge}
                      </span>
                    )}
                  </div>
                  <textarea
                    id="room3d-feedback-content"
                    rows={3}
                    maxLength={800}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={selectedCatMeta.placeholder}
                    className="w-full resize-none rounded-2xl border border-white/15 bg-slate-950/80 p-3 text-sm text-white placeholder:text-slate-400 focus:border-teal-400 focus:outline-none"
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Ngôn từ lịch sự, rõ ràng để thầy dễ nâng cấp</span>
                    <span>{content.length}/800</span>
                  </div>
                </div>

                {formError && (
                  <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
                    {formError}
                  </div>
                )}

                {submitSuccess && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span>
                      Đã gửi góp ý thành công! Cảm ơn đóng góp của bạn cho Thành
                      phố 3D CodeLuma.
                    </span>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isSubmitting || content.trim().length < 3}
                  className="w-full gap-2 rounded-2xl bg-gradient-to-r from-teal-500 to-cyan-500 py-5 text-sm font-black text-slate-950 hover:brightness-105"
                >
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                  <span>
                    {isTeacher
                      ? "Lưu ghi chú cải tiến"
                      : "Gửi góp ý cho Thầy giáo"}
                  </span>
                </Button>
              </form>

              {/* Lịch sử góp ý đã gửi của học viên (kèm phản hồi & trạng thái duyệt của thầy!) */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold tracking-wide text-slate-300 uppercase">
                  {isTeacher
                    ? "Góp ý gần đây trong lớp"
                    : `Góp ý em đã gửi (${items.length})`}
                </h4>
                {loading ? (
                  <div className="flex items-center justify-center py-6 text-xs text-slate-400">
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Đang tải...
                  </div>
                ) : items.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-white/10 py-6 text-center text-xs text-slate-400">
                    Chưa có góp ý nào được gửi.
                  </p>
                ) : (
                  items.slice(0, 15).map((item) => {
                    const cat = ROOM3D_FEEDBACK_CATEGORY_BY_ID[item.category];
                    const st = ROOM3D_FEEDBACK_STATUS_META[item.status];
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                              {cat.emoji} {cat.label}
                            </span>
                            <span className="text-xs font-bold text-amber-300">
                              {item.rating}⭐
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.badgeClass}`}
                            >
                              {st.studentLabel}
                            </span>
                          </div>

                          <ConfirmDialog
                            title="Xóa góp ý này?"
                            description="Góp ý sẽ được xóa vĩnh viễn khỏi danh sách."
                            action={handleConfirmDeleteForm}
                            fields={{
                              feedbackId: item.id,
                              classId: item.classId,
                              authorId: item.authorId,
                            }}
                            trigger={
                              <button
                                type="button"
                                title="Xóa góp ý"
                                className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            }
                          />
                        </div>

                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-100">
                          {item.content}
                        </p>

                        {item.teacherNote && (
                          <div className="mt-2.5 rounded-xl border border-teal-400/30 bg-teal-500/12 px-3 py-2 text-xs text-teal-100">
                            <strong>💬 Phản hồi của Thầy:</strong>{" "}
                            {item.teacherNote}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* BẢNG QUẢN LÝ & DUYỆT CẢI TIẾN DÀNH CHO GIÁO VIÊN */
            <div className="space-y-4">
              {/* Thẻ thống kê nhanh */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3">
                  <div className="text-[11px] text-amber-200/80">
                    Đánh giá trung bình
                  </div>
                  <div className="mt-0.5 text-lg font-black text-amber-300">
                    {stats.totalCount > 0 ? `${stats.averageRating} / 5 ⭐` : "—"}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <div className="text-[11px] text-slate-400">🆕 Mới gửi</div>
                  <div className="mt-0.5 text-lg font-black text-amber-200">
                    {stats.newCount}
                  </div>
                </div>
                <div className="rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-3">
                  <div className="text-[11px] text-cyan-200/80">
                    🛠️ Đã ghi nhận làm
                  </div>
                  <div className="mt-0.5 text-lg font-black text-cyan-200">
                    {stats.plannedCount}
                  </div>
                </div>
                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3">
                  <div className="text-[11px] text-emerald-200/80">
                    ✅ Đã cải tiến xong
                  </div>
                  <div className="mt-0.5 text-lg font-black text-emerald-300">
                    {stats.doneCount}
                  </div>
                </div>
              </div>

              {/* Bộ lọc Chủ đề & Trạng thái */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setFilterCategory("all")}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      filterCategory === "all"
                        ? "bg-white text-slate-950"
                        : "bg-white/8 text-slate-300 hover:bg-white/15"
                    }`}
                  >
                    Tất cả chủ đề
                  </button>
                  {ROOM3D_FEEDBACK_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setFilterCategory(c.id)}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        filterCategory === c.id
                          ? "bg-teal-400 text-slate-950"
                          : "bg-white/8 text-slate-300 hover:bg-white/15"
                      }`}
                    >
                      {c.emoji} {c.label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1">
                  {(
                    [
                      ["all", "Mọi trạng thái"],
                      ["new", "Chưa duyệt"],
                      ["planned", "Đang làm"],
                      ["done", "Đã xong"],
                    ] as const
                  ).map(([stKey, stLabel]) => (
                    <button
                      key={stKey}
                      type="button"
                      onClick={() => setFilterStatus(stKey)}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-bold ${
                        filterStatus === stKey
                          ? "bg-cyan-500 text-slate-950"
                          : "bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {stLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Danh sách góp ý chi tiết */}
              {loading ? (
                <div className="flex items-center justify-center py-10 text-sm text-slate-300">
                  <Loader2 className="mr-2 size-5 animate-spin text-teal-400" />
                  Đang tải hộp thư góp ý...
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] py-12 text-center text-sm text-slate-400">
                  Chưa có góp ý nào khớp với bộ lọc hiện tại.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredItems.map((item) => {
                    const cat = ROOM3D_FEEDBACK_CATEGORY_BY_ID[item.category];
                    const stMeta = ROOM3D_FEEDBACK_STATUS_META[item.status];
                    const isUpdating = pendingUpdateId === item.id;
                    const isEditingNote = editingNoteId === item.id;

                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-white/12 bg-white/[0.04] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-white">
                              {item.authorRole === "teacher" ? "👑 " : ""}
                              {item.authorName}
                            </span>
                            {item.classCode && (
                              <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-200">
                                {item.classCode}
                              </span>
                            )}
                            <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                              {cat.emoji} {cat.label}
                            </span>
                            <span className="text-xs font-black text-amber-300">
                              {item.rating}⭐
                            </span>
                            {item.contextBadge && (
                              <span className="rounded-full border border-white/15 bg-black/30 px-2 py-0.5 text-[11px] text-slate-300">
                                📍 {item.contextBadge}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-slate-400">
                              {new Date(item.createdAt).toLocaleString("vi-VN", {
                                hour: "2-digit",
                                minute: "2-digit",
                                day: "2-digit",
                                month: "2-digit",
                              })}
                            </span>

                            <ConfirmDialog
                              title={`Xóa góp ý của ${item.authorName}?`}
                              description="Hành động này sẽ xóa vĩnh viễn góp ý khỏi hộp thư lớp học."
                              action={handleConfirmDeleteForm}
                              fields={{
                                feedbackId: item.id,
                                classId: item.classId,
                                authorId: item.authorId,
                              }}
                              trigger={
                                <button
                                  type="button"
                                  title="Xóa góp ý này"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              }
                            />
                          </div>
                        </div>

                        <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-100">
                          {item.content}
                        </p>

                        {/* Phản hồi / Ghi chú của Giáo viên */}
                        {isEditingNote ? (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              autoFocus
                              maxLength={500}
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              placeholder="Ghi chú lộ trình sửa hoặc nhắn phản hồi cho học viên..."
                              className="min-w-[220px] flex-1 rounded-xl border border-teal-400/50 bg-slate-950 px-3 py-1.5 text-xs text-white focus:outline-none"
                            />
                            <Button
                              size="xs"
                              disabled={isUpdating}
                              onClick={() =>
                                void handleTeacherStatusChange(
                                  item,
                                  item.status,
                                  noteDraft
                                )
                              }
                              className="rounded-xl bg-teal-500 font-bold text-slate-950 hover:bg-teal-400"
                            >
                              Lưu ghi chú
                            </Button>
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => setEditingNoteId(null)}
                              className="rounded-xl text-slate-300 hover:bg-white/10"
                            >
                              Hủy
                            </Button>
                          </div>
                        ) : (
                          item.teacherNote && (
                            <div className="mt-2.5 rounded-xl border border-teal-400/30 bg-teal-500/12 px-3 py-2 text-xs text-teal-100">
                              <strong>💬 Ghi chú / Phản hồi:</strong>{" "}
                              {item.teacherNote}
                            </div>
                          )
                        )}

                        {/* Thanh đổi trạng thái 1 chạm */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(["new", "planned", "done"] as const).map((st) => {
                              const m = ROOM3D_FEEDBACK_STATUS_META[st];
                              const active = item.status === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    void handleTeacherStatusChange(item, st)
                                  }
                                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
                                    active
                                      ? m.badgeClass
                                      : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                                  }`}
                                >
                                  {m.label}
                                </button>
                              );
                            })}
                            {isUpdating && (
                              <Loader2 className="size-3.5 animate-spin text-teal-400" />
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(item.id);
                              setNoteDraft(item.teacherNote ?? "");
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-white/8 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-white/15"
                          >
                            <MessageSquarePlus className="size-3.5" />
                            <span>
                              {item.teacherNote
                                ? "Sửa phản hồi"
                                : "Ghi chú / Phản hồi HS"}
                            </span>
                          </button>
                        </div>

                        <span className="sr-only">{stMeta.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Nút mở nhanh Hộp thư Góp ý Trò chơi 3D ngay trên trang Chi tiết Lớp của Giáo viên (`/teacher/classes/[id]`),
 * giúp giáo viên đọc & tổng hợp feedback sau buổi học mà không cần phải tải WebGL 3D.
 */
export function TeacherRoom3DFeedbackButton({
  classId,
  classCode,
  initialNewCount = 0,
}: {
  classId: string;
  classCode: string;
  initialNewCount?: number;
}) {
  const [open, setOpen] = useState(false);
  const [newCount, setNewCount] = useState(initialNewCount);

  useEffect(() => {
    setNewCount(initialNewCount);
  }, [initialNewCount]);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-8 gap-1.5 rounded-full border-teal-500/35 bg-teal-500/8 px-3 text-xs font-semibold text-teal-700 hover:bg-teal-500/15 dark:border-teal-400/35 dark:text-teal-300"
      >
        <Lightbulb className="size-3.5" />
        <span>Góp ý 3D</span>
        {newCount > 0 && (
          <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-black text-slate-950">
            {newCount}
          </span>
        )}
      </Button>

      <GameFeedbackDialog
        open={open}
        classId={classId}
        classCode={classCode}
        isTeacher={true}
        onClose={() => setOpen(false)}
        onNewCountChange={setNewCount}
      />
    </>
  );
}
