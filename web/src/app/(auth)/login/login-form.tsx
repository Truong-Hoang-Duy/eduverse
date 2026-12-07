"use client";

import {
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Lock,
  Sparkles,
  User,
} from "lucide-react";
import { useActionState, useState } from "react";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/types";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    login,
    {}
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary dark:border-primary/30 dark:bg-primary/20">
          <Sparkles className="size-3.5" />
          Chào mừng trở lại
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Đăng nhập</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Nhập tên tài khoản và mật khẩu giáo viên đã cấp để vào lớp học của bạn.
        </p>
      </div>

      <form action={formAction} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="username" className="text-sm font-semibold">
            Tên tài khoản
          </Label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="VD: minh2014"
              autoComplete="username"
              className="h-11 rounded-xl pl-10"
              required
              autoFocus
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm font-semibold">
            Mật khẩu
          </Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
              className="h-11 rounded-xl pr-11 pl-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute top-1/2 right-2.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </div>

        <FormMessage result={state} />

        <Button
          type="submit"
          size="lg"
          className="h-11 w-full rounded-xl text-sm font-semibold"
          disabled={pending}
        >
          {pending ? (
            "Đang đăng nhập..."
          ) : (
            <>
              <span>Đăng nhập vào lớp học</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      <div className="flex items-start gap-2.5 rounded-2xl border border-border/80 bg-card/80 p-3.5 text-xs leading-relaxed text-muted-foreground shadow-2xs dark:border-white/10">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          Tài khoản học viên được <strong className="font-semibold text-foreground">giáo viên tạo sẵn</strong>.
          Nếu chưa có tài khoản hoặc quên mật khẩu, em hãy nhắn thầy để được cấp
          lại nhé.
        </p>
      </div>
    </div>
  );
}
