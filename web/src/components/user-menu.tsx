"use client";

import { ChevronDown, LogOut, Settings, User } from "lucide-react";
import Link from "next/link";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logout } from "@/lib/actions/auth";
import type { Profile } from "@/lib/types";

export function UserMenu({ profile }: { profile: Profile }) {
  const initial = profile.full_name.trim().charAt(0).toUpperCase() || "?";
  const roleLabel = profile.role === "teacher" ? "Giáo viên" : "Học viên";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border border-transparent py-1 pr-2.5 pl-1 transition-all outline-none hover:border-border/80 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring">
        <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#6D5BFF] to-[#4338CA] text-sm font-bold text-white shadow-xs shadow-primary/30 ring-2 ring-primary/15">
          {initial}
        </span>
        <div className="hidden text-left leading-tight sm:block">
          <p className="max-w-[130px] truncate text-sm font-semibold">
            {profile.full_name}
          </p>
          <p className="text-[11px] font-medium text-muted-foreground">
            {roleLabel}
          </p>
        </div>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-xl p-1.5">
        <DropdownMenuLabel className="px-2.5 py-2">
          <p className="font-semibold">{profile.full_name}</p>
          <p className="text-xs font-normal text-muted-foreground">
            {roleLabel} · @{profile.username}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {profile.role === "teacher" && (
          <DropdownMenuItem asChild className="rounded-lg">
            <Link href="/teacher/settings" className="flex items-center gap-2">
              <Settings className="size-4 text-muted-foreground" />
              <span>Cài đặt</span>
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild className="rounded-lg">
          <Link href="/profile" className="flex items-center gap-2">
            <User className="size-4 text-muted-foreground" />
            <span>Hồ sơ cá nhân</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="rounded-lg"
          onSelect={() => {
            void logout();
          }}
        >
          <LogOut className="size-4" />
          <span>Đăng xuất</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
