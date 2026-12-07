"use client";

import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signupTeacher } from "@/lib/actions/auth";
import type { ActionResult } from "@/lib/types";

export function TeacherSignupForm() {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    signupTeacher,
    {}
  );

  return (
    <Card className="gap-4 border-border/80 shadow-[0_20px_50px_-20px_rgba(83,70,227,0.18)]">
      <CardHeader className="space-y-1.5">
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary dark:bg-primary/20">
          <ShieldCheck className="size-3" />
          Dành cho giảng viên
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">
          Đăng ký giáo viên
        </CardTitle>
        <CardDescription>Cần mã mời để tạo tài khoản giáo viên</CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="invite_code">Mã mời *</Label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="invite_code"
                name="invite_code"
                className="h-10 pl-9"
                required
                autoFocus
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="full_name">Họ và tên *</Label>
              <Input id="full_name" name="full_name" className="h-10" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="username">Tên tài khoản *</Label>
              <Input
                id="username"
                name="username"
                placeholder="VD: thayduy"
                autoComplete="username"
                className="h-10"
                required
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="password">Mật khẩu *</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                className="h-10"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password_confirm">Nhập lại mật khẩu *</Label>
              <Input
                id="password_confirm"
                name="password_confirm"
                type="password"
                autoComplete="new-password"
                minLength={6}
                className="h-10"
                required
              />
            </div>
          </div>
          <FormMessage result={state} />
        </CardContent>
        <CardFooter className="mt-4 flex flex-col gap-3">
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? (
              "Đang đăng ký..."
            ) : (
              <>
                <span>Tạo tài khoản giáo viên</span>
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
          <p className="text-sm text-muted-foreground">
            <Link
              href="/login"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Quay lại đăng nhập
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
