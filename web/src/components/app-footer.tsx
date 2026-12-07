import { BrandMark, BrandWordmark } from "@/components/brand-mark";

const VERSION = "v2.0";

export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-border/60 bg-card/40">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-muted-foreground sm:px-6">
        <div className="flex items-center gap-2">
          <BrandMark className="size-5 shadow-none" />
          <p>
            © {new Date().getFullYear()} <BrandWordmark className="text-xs" /> — Không gian học tập &amp; quản lý lập trình
          </p>
        </div>
        <span className="rounded-full border border-border/80 bg-card px-2.5 py-0.5 font-mono text-[11px]">
          {VERSION}
        </span>
      </div>
    </footer>
  );
}
