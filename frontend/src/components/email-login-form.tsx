"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { Field, Input } from "@/components/ui/field";
import { CircleNotch, WarningCircle } from "@/components/ui/icon";

export function EmailLoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post("/auth/login", { email, password });
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label="Email" required>
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          placeholder="ban@email.com"
          invalid={!!error}
        />
      </Field>
      <Field label="Mật khẩu" required>
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
          placeholder="••••••••"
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
        {loading ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
      <div className="text-center text-sm">
        <Link
          href="/forgot-password"
          className="text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
        >
          Quên mật khẩu?
        </Link>
      </div>
    </form>
  );
}
