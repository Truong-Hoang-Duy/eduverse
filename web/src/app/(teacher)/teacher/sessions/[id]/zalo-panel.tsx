"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";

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
  generateSessionGreeting,
  generateZaloSummary,
} from "@/lib/actions/zalo";
import { SESSION_FORMATS, type SessionFormat } from "@/lib/session-format";
import { zaloMarkupToHtml, zaloMarkupToPlainText } from "@/lib/zalo-format";
import { findBestMatchingZaloTemplate } from "@/lib/zalo-template-matcher";

// Nhớ lựa chọn văn phong giữa các buổi/lớp — GV thường dùng cố định một kiểu.
const NARRATIVE_STYLE_STORAGE_KEY = "eduverse_zalo_narrative_style";

export interface TemplateChoice {
  id: string;
  name: string;
}

export function ZaloPanel({
  sessionId,
  sessionNumber,
  sessionFormat = "standard",
  classCode,
  courseName,
  teacherName,
  templates,
  customGenerateSummary,
}: {
  sessionId: string;
  sessionNumber?: number;
  sessionFormat?: SessionFormat;
  classCode?: string;
  courseName?: string;
  teacherName?: string;
  templates: TemplateChoice[];
  /** Tùy chọn thay thế hàm tổng hợp mặc định (dùng cho buổi lớp dạy thay). */
  customGenerateSummary?: (
    templateId: string,
    narrativeStyle: boolean
  ) => Promise<{ message?: string; error?: string }>;
}) {
  const bestTemplate = useMemo(
    () => findBestMatchingZaloTemplate(templates, sessionFormat),
    [templates, sessionFormat]
  );

  const [templateId, setTemplateId] = useState(
    () => bestTemplate?.id ?? templates[0]?.id ?? ""
  );
  const [narrativeStyle, setNarrativeStyle] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, startGenerate] = useTransition();
  const [pendingGreeting, startGenerateGreeting] = useTransition();

  // Tự động chuyển mẫu phù hợp khi mở buổi học hoặc khi hình thức buổi học thay đổi
  useEffect(() => {
    if (bestTemplate?.id) {
      setTemplateId(bestTemplate.id);
    }
  }, [sessionId, sessionFormat, bestTemplate?.id]);

  // Đọc sau khi mount (không đọc trong useState) để tránh lệch hydration SSR.
  useEffect(() => {
    setNarrativeStyle(
      window.localStorage.getItem(NARRATIVE_STYLE_STORAGE_KEY) === "1"
    );
  }, []);

  function handleNarrativeStyleChange(checked: boolean) {
    setNarrativeStyle(checked);
    window.localStorage.setItem(NARRATIVE_STYLE_STORAGE_KEY, checked ? "1" : "0");
  }

  function handleGenerate() {
    setError("");
    setCopied(false);
    startGenerate(async () => {
      const res = customGenerateSummary
        ? await customGenerateSummary(templateId, narrativeStyle)
        : await generateZaloSummary({ sessionId, templateId, narrativeStyle });
      if (res.error) {
        setError(res.error);
      } else {
        setMessage(res.message ?? "");
      }
    });
  }

  function handleGenerateGreeting() {
    setError("");
    setCopied(false);
    startGenerateGreeting(async () => {
      const res = await generateSessionGreeting({
        classCode: classCode ?? "",
        courseName: courseName ?? "",
        teacherName: teacherName ?? "",
      });
      if (res.error) {
        setError(res.error);
      } else {
        setMessage(res.greeting ?? "");
      }
    });
  }

  async function handleCopy() {
    const plain = zaloMarkupToPlainText(message);
    try {
      // Ghi cả text/html lẫn text/plain: khung chat Zalo PC (contenteditable)
      // đọc text/html khi dán nên đậm/nghiêng/bullet lên đúng — xem
      // .claude/docs/DECISIONS.md (nghiên cứu 2026-09-04).
      const item = new ClipboardItem({
        "text/html": new Blob([zaloMarkupToHtml(message)], { type: "text/html" }),
        "text/plain": new Blob([plain], { type: "text/plain" }),
      });
      await navigator.clipboard.write([item]);
    } catch {
      // Trình duyệt không hỗ trợ ClipboardItem đa định dạng → copy chữ thường.
      await navigator.clipboard.writeText(plain);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  if (templates.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Chưa có mẫu tin nào —{" "}
        <Link href="/teacher/settings" className="text-primary underline">
          tạo mẫu trong trang Cài đặt
        </Link>{" "}
        trước nhé.
      </p>
    );
  }

  const formatConfig = SESSION_FORMATS[sessionFormat];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-60 space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <Label>Mẫu tin</Label>
            <span
              className="text-[11px] text-muted-foreground"
              title={`Tự động chọn theo hình thức: ${formatConfig.label}`}
            >
              Theo {formatConfig.shortLabel}
            </span>
          </div>
          <Select value={templateId} onValueChange={setTemplateId}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Chọn mẫu" />
            </SelectTrigger>
            <SelectContent>
              {templates.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {sessionNumber === 1 && (
          <Button onClick={handleGenerateGreeting} disabled={pendingGreeting} variant="secondary" size="sm">
            {pendingGreeting ? "AI đang viết..." : "🌟 Tạo lời chào (Buổi 1)"}
          </Button>
        )}
        <Button onClick={handleGenerate} disabled={pending || !templateId} size="sm">
          {pending ? "AI đang tổng hợp..." : "✨ Tạo tin nhắn Zalo"}
        </Button>
        <label
          className="flex h-8 items-center gap-2 text-sm"
          title="Lời nhận xét kể theo mạch: nề nếp & thái độ → tương tác với thầy → nhờ vậy nắm được gì → liên hệ kiến thức cũ. Buổi thuyết trình: điểm tốt và điểm cần nâng cấp tách riêng. Bỏ tick để dùng kiểu cũ."
        >
          <input
            type="checkbox"
            checked={narrativeStyle}
            onChange={(e) => handleNarrativeStyleChange(e.target.checked)}
            className="size-4 cursor-pointer rounded border-border accent-primary"
          />
          Văn phong quan sát lớp học
        </label>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {message && (
        <div className="space-y-2">
          <Textarea
            rows={10}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Gõ {"**đậm**"}, {"_nghiêng_"}, dòng bắt đầu bằng {'"- "'} thành gạch đầu
            dòng — sửa trực tiếp ở đây nếu AI viết sai.
          </p>
          <Button onClick={handleCopy} size="sm" variant="outline">
            {copied ? "✓ Đã copy — dán vào nhóm Zalo" : "📋 Copy tin nhắn"}
          </Button>
        </div>
      )}
    </div>
  );
}
