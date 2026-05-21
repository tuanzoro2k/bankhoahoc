"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Field, Input } from "@/components/ui/field";
import { CircleNotch, WarningCircle } from "@/components/ui/icon";

export function EmailRegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post("/auth/register", form);
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Đăng ký thất bại");
    } finally {
      setLoading(false);
    }
  }

  const set = (k: keyof typeof form) => (v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label="Họ và tên" required>
        <Input
          type="text"
          value={form.fullName}
          onChange={(e) => set("fullName")(e.target.value)}
          required
          placeholder="Nguyễn Văn A"
          autoComplete="name"
        />
      </Field>
      <Field label="Email" required>
        <Input
          type="email"
          value={form.email}
          onChange={(e) => set("email")(e.target.value)}
          required
          placeholder="ban@email.com"
          autoComplete="email"
          invalid={!!error}
        />
      </Field>
      <Field
        label="Mật khẩu"
        required
        hint="Tối thiểu 8 ký tự, có chữ và số"
      >
        <Input
          type="password"
          value={form.password}
          onChange={(e) => set("password")(e.target.value)}
          required
          placeholder="••••••••"
          autoComplete="new-password"
          minLength={8}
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
        {loading && <CircleNotch size={16} className="animate-spin" />}
        {loading ? "Đang xử lý…" : "Tạo tài khoản"}
      </button>
      <p className="text-center text-xs text-zinc-500">
        Bằng cách tạo tài khoản, bạn đồng ý với Điều khoản và Chính sách bảo
        mật.
      </p>
    </form>
  );
}
