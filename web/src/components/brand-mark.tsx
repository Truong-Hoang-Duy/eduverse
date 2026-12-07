import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * Logo CodeLuma — cặp ngoặc lập trình `< >` ôm tia sáng Luma (`✦`) 4 cánh
 * trên nền squircle xanh-tím Indigo. Dùng chung cho AppNav và trang Auth.
 */
export function BrandMark({ className }: { className?: string }) {
  // ID duy nhất cho từng instance tránh trùng `<defs>` khi render nhiều logo trên cùng trang.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const bgId = `cl-bg-${uid}`;
  const glowId = `cl-glow-${uid}`;
  const rimId = `cl-rim-${uid}`;
  const bracketId = `cl-bracket-${uid}`;
  const sparkId = `cl-spark-${uid}`;

  return (
    <span
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-[25%] shadow-xs shadow-primary/25",
        className
      )}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="size-full"
        aria-hidden
      >
        <defs>
          <linearGradient
            id={bgId}
            x1="6"
            y1="4"
            x2="58"
            y2="62"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#6D5BFF" />
            <stop offset="52%" stopColor="#5346E3" />
            <stop offset="100%" stopColor="#372AC0" />
          </linearGradient>
          <radialGradient
            id={glowId}
            cx="32"
            cy="32"
            r="24"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#818CF8" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#5346E3" stopOpacity="0" />
          </radialGradient>
          <linearGradient
            id={rimId}
            x1="8"
            y1="2"
            x2="56"
            y2="62"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient
            id={bracketId}
            x1="32"
            y1="20"
            x2="32"
            y2="44"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E0E7FF" />
          </linearGradient>
          <linearGradient
            id={sparkId}
            x1="25"
            y1="17"
            x2="40"
            y2="47"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
        <rect width="64" height="64" rx="16" fill={`url(#${glowId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="62.5"
          height="62.5"
          rx="15.25"
          stroke={`url(#${rimId})`}
          strokeWidth="1.5"
        />

        <path
          d="M22.5 19 11 32l11.5 13M41.5 19 53 32 41.5 45"
          stroke={`url(#${bracketId})`}
          strokeWidth="4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M32 17c0 6 5.4 15 11.2 15-5.8 0-11.2 9-11.2 15 0-6-5.4-15-11.2-15 5.8 0 11.2-9 11.2-15Z"
          fill={`url(#${sparkId})`}
        />
      </svg>
    </span>
  );
}

/** Wordmark chuẩn CodeLuma — "Code" đậm trung tính + "Luma" gradient Indigo-Violet. */
export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-bold tracking-tight", className)}>
      <span className="text-foreground">Code</span>
      <span className="bg-gradient-to-r from-[#5346E3] to-[#7C5CFF] bg-clip-text text-transparent dark:from-[#818CF8] dark:to-[#A78BFA]">
        Luma
      </span>
    </span>
  );
}
