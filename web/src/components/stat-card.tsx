import type { ReactNode } from "react";

import { AnimatedNumber } from "@/components/motion/studio-motion";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type StatTone = "indigo" | "emerald" | "amber" | "violet" | "sky";

const TONE_STYLES: Record<
  StatTone,
  { icon: string; glow: string; labelHover: string }
> = {
  indigo: {
    icon: "bg-indigo-500/12 text-indigo-600 ring-1 ring-indigo-500/20 dark:bg-indigo-400/15 dark:text-indigo-300 dark:ring-indigo-400/25",
    glow: "from-indigo-500/10 via-transparent to-transparent",
    labelHover: "group-hover:text-indigo-600 dark:group-hover:text-indigo-300",
  },
  emerald: {
    icon: "bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/25",
    glow: "from-emerald-500/10 via-transparent to-transparent",
    labelHover: "group-hover:text-emerald-600 dark:group-hover:text-emerald-300",
  },
  amber: {
    icon: "bg-amber-500/12 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/25",
    glow: "from-amber-500/10 via-transparent to-transparent",
    labelHover: "group-hover:text-amber-600 dark:group-hover:text-amber-300",
  },
  violet: {
    icon: "bg-violet-500/12 text-violet-600 ring-1 ring-violet-500/20 dark:bg-violet-400/15 dark:text-violet-300 dark:ring-violet-400/25",
    glow: "from-violet-500/10 via-transparent to-transparent",
    labelHover: "group-hover:text-violet-600 dark:group-hover:text-violet-300",
  },
  sky: {
    icon: "bg-sky-500/12 text-sky-600 ring-1 ring-sky-500/20 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/25",
    glow: "from-sky-500/10 via-transparent to-transparent",
    labelHover: "group-hover:text-sky-600 dark:group-hover:text-sky-300",
  },
};

/** Thẻ số liệu Bento: nhãn viết hoa, icon medallion, số lớn có hiệu ứng đếm, chú thích hoặc thanh tiến độ. */
export function StatCard({
  label,
  value,
  hint,
  progress,
  icon,
  tone = "indigo",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  /** 0-100; có giá trị thì hiện thanh tiến độ kèm hint. */
  progress?: number;
  icon?: ReactNode;
  tone?: StatTone;
}) {
  const styles = TONE_STYLES[tone];

  return (
    <div className="glass-card group relative flex flex-col justify-between overflow-hidden p-4.5 hover:-translate-y-0.5">
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-300 group-hover:opacity-100",
          styles.glow
        )}
      />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <p
          className={cn(
            "text-xs font-semibold tracking-wider text-muted-foreground uppercase transition-colors",
            styles.labelHover
          )}
        >
          {label}
        </p>
        {icon ? (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
              styles.icon
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="relative z-10 mt-2">
        <p className="text-3xl font-bold tracking-tight tabular-nums">
          {typeof value === "number" ? <AnimatedNumber value={value} /> : value}
        </p>
        {progress !== undefined ? (
          <Progress value={progress} className="mt-3 h-1.5" />
        ) : null}
        {hint ? (
          <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}
