import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/** Khối nội dung thu gọn bằng `<details>` — ĐÓNG mặc định, bấm tiêu đề mới mở
 *  (`defaultOpen` để mở sẵn). Native HTML nên chạy được trong Server Component,
 *  nội dung vẫn trong DOM khi đóng nên state/action của con không mất.
 *
 *  Nút hành động (dialog...) nên đặt TRONG `children`, KHÔNG đặt ở summary —
 *  bấm bất cứ đâu trong summary đều toggle details. */
export function CollapsibleCard({
  title,
  description,
  icon,
  defaultOpen = false,
  children,
}: {
  title: ReactNode;
  description?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      className="group overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.06)] transition-colors dark:border-white/10 dark:shadow-[0_1px_0_rgba(255,255,255,0.05)_inset,0_10px_28px_-14px_rgba(0,0,0,0.5)]"
      {...(defaultOpen ? { open: true } : {})}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-accent/35 [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 items-center gap-3">
          {icon ? (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15 dark:bg-primary/18">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <p className="text-base font-semibold tracking-tight">{title}</p>
            {description ? (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border/70 bg-muted/50 text-muted-foreground transition-all duration-200 group-hover:border-primary/30 group-hover:text-foreground group-open:rotate-180 group-open:bg-primary/10 group-open:text-primary">
          <ChevronDown className="size-4" />
        </span>
      </summary>
      <div className="border-t border-border/70 p-5">{children}</div>
    </details>
  );
}
