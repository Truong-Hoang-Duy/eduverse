"use client";

import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import {
  Blocks,
  Gamepad2,
  Globe,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

import type { CourseTrackKey } from "@/lib/course-theme";
import { cn } from "@/lib/utils";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

/** Khối hiện dần mượt mà — tự động tắt hiệu ứng khi hệ điều hành bật Reduce Motion. */
export function StudioFadeIn({
  children,
  className,
  delay = 0,
  y = 12,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Container lưới hiện lần lượt các thẻ con với nhịp ngắn, dứt khoát. */
export function StudioStagger({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.045, delayChildren: 0.03 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StudioStaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.32, ease: EASE_OUT_EXPO },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Thẻ có vệt sáng spotlight mềm bám theo con trỏ chuột khi hover (chuẩn Linear / Stripe).
 * Tự bỏ hiệu ứng trên thiết bị cảm ứng hoặc khi Reduce Motion được bật.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(83, 70, 227, 0.14)",
}: {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}) {
  const reduced = useReducedMotion();
  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const background = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 75%)`;

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      className={cn(
        "group/spot relative overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(83,70,227,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06),0_18px_36px_-14px_rgba(83,70,227,0.18)] dark:border-white/10 dark:shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_10px_28px_-12px_rgba(0,0,0,0.55)] dark:hover:border-primary/45",
        className
      )}
    >
      {!reduced && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
          style={{ background }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/** Số đếm mượt cho thẻ thống kê khi mở trang. */
export function AnimatedNumber({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reduced || !Number.isFinite(value) || value <= 0) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const duration = 420;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * value));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  return <>{display}</>;
}

const SPARK_PARTICLES = [
  { x: -46, y: -32, color: "#F59E0B", size: 7 },
  { x: 48, y: -28, color: "#6D5BFF", size: 6 },
  { x: -24, y: -52, color: "#34D399", size: 6 },
  { x: 26, y: -50, color: "#FEF08A", size: 7 },
  { x: -58, y: -4, color: "#38BDF8", size: 5 },
  { x: 56, y: -6, color: "#EC4899", size: 5 },
  { x: 0, y: -58, color: "#F59E0B", size: 8 },
  { x: -34, y: 18, color: "#818CF8", size: 5 },
  { x: 34, y: 18, color: "#34D399", size: 5 },
];

/** Pháo hoa tia sáng nhỏ khi học viên lưu sản phẩm thành công — tạo cảm giác hứng khởi. */
export function SparkBurst({ triggerKey }: { triggerKey: number }) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0 || reduced) return;
    setActive(true);
    const id = setTimeout(() => setActive(false), 900);
    return () => clearTimeout(id);
  }, [triggerKey, reduced]);

  return (
    <AnimatePresence>
      {active && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 z-30"
        >
          {SPARK_PARTICLES.map((p, i) => (
            <motion.span
              key={i}
              initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
              animate={{ x: p.x, y: p.y, scale: [0.6, 1.15, 0], opacity: [1, 1, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.78, ease: EASE_OUT_EXPO }}
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full shadow-xs"
            />
          ))}
        </span>
      )}
    </AnimatePresence>
  );
}

/** Icon vector chuẩn theo từng lộ trình môn học. */
export function TrackIcon({
  track,
  className = "size-4",
}: {
  track: CourseTrackKey;
  className?: string;
}) {
  switch (track) {
    case "scratch":
      return <Blocks className={className} />;
    case "game":
      return <Gamepad2 className={className} />;
    case "app":
      return <Smartphone className={className} />;
    case "web":
      return <Globe className={className} />;
    case "cs":
      return <Terminal className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}
