"use client";

import Link from "next/link";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { AuthShell } from "@/components/auth-shell";
import { Field, Input } from "@/components/ui/field";
import {
  CircleNotch,
  WarningCircle,
  EnvelopeSimple,
  CheckCircle,
} from "@/components/ui/icon";

interface ForgotResponse {
  resetToken?: string;
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post<ForgotResponse>("/auth/forgot-password", {
        email,
      });
      setSent(true);
      if (res?.resetToken) setDevToken(res.resetToken);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Quên mật khẩu"
      title="Đặt lại mật khẩu"
      subtitle="Nhập email tài khoản, chúng tôi sẽ gửi link đặt lại mật khẩu."
      footer={
        <Link
          href="/login"
          className="text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
        >
          ← Quay lại đăng nhập
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/30">
            <CheckCircle
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-emerald-600"
            />
            <div className="text-sm text-emerald-900 dark:text-emerald-200">
              <p className="font-medium">Đã gửi link đặt lại</p>
              <p className="mt-1 text-emerald-700/90 dark:text-emerald-300/80">
                Nếu email tồn tại trong hệ thống, link đặt lại đã được gửi tới
                hộp thư. Kiểm tra mục Spam nếu chưa thấy.
              </p>
            </div>
          </div>
          {devToken && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
              <p className="font-semibold uppercase tracking-wider">
                DEV mode
              </p>
              <code className="mt-1 block break-all font-mono text-[11px]">
                reset_token = {devToken}
              </code>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Email" required>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="ban@email.com"
              autoComplete="email"
              invalid={!!error}
            />
          </Field>
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
              <WarningCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-yellow-400 text-[15px] font-semibold text-zinc-950 transition-all hover:bg-yellow-500 active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none shadow-[0_8px_24px_-6px_rgba(234,179,8,0.5)]"
          >
            {loading ? (
              <CircleNotch size={16} className="animate-spin" />
            ) : (
              <EnvelopeSimple size={16} />
            )}
            {loading ? "Đang gửi…" : "Gửi link đặt lại"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
