"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api-client";
import { normalizeVnPhone } from "@/lib/phone";
import { Field, Input } from "@/components/ui/field";
import { CircleNotch, WarningCircle } from "@/components/ui/icon";

type Mode = "login" | "register";
type Step = "phone" | "otp";

export function PhoneOtpForm({
  mode,
  next,
}: {
  mode: Mode;
  next: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function startCooldown(sec: number) {
    setCooldown(sec);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }

  async function requestOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    const normalized = normalizeVnPhone(phone);
    if (!normalized) {
      setError("Số điện thoại không hợp lệ");
      return;
    }
    if (mode === "register" && fullName.trim().length < 2) {
      setError("Vui lòng nhập họ tên");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ retryAfterSec: number }>(
        "/auth/otp/request",
        { phone: normalized, purpose: mode },
      );
      setStep("otp");
      startCooldown(res.retryAfterSec ?? 60);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gửi OTP thất bại");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const normalized = normalizeVnPhone(phone);
    if (!normalized) {
      setError("Số điện thoại không hợp lệ");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError("OTP phải gồm 6 chữ số");
      return;
    }
    setLoading(true);
    try {
      if (mode === "register") {
        await api.post("/auth/otp/register", {
          phone: normalized,
          code,
          fullName: fullName.trim(),
        });
      } else {
        await api.post("/auth/otp/login", {
          phone: normalized,
          code,
        });
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xác thực thất bại");
    } finally {
      setLoading(false);
    }
  }

  if (step === "phone") {
    return (
      <form onSubmit={requestOtp} className="space-y-5">
        {mode === "register" && (
          <Field label="Họ và tên" required>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              required
              placeholder="Nguyễn Văn A"
              invalid={!!error && fullName.trim().length < 2}
            />
          </Field>
        )}
        <Field label="Số điện thoại" required>
          <Input
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            required
            placeholder="0899 666 898"
            invalid={!!error && !normalizeVnPhone(phone)}
          />
        </Field>
        {error && <ErrorBox message={error} />}
        <PrimaryButton loading={loading}>
          {loading ? "Đang gửi…" : "Gửi mã OTP"}
        </PrimaryButton>
      </form>
    );
  }

  return (
    <form onSubmit={verifyOtp} className="space-y-5">
      <div className="text-sm text-zinc-600 dark:text-zinc-400">
        Đã gửi mã OTP tới{" "}
        <span className="font-medium text-zinc-950 dark:text-zinc-100">
          {phone}
        </span>
        .{" "}
        <button
          type="button"
          onClick={() => {
            setStep("phone");
            setCode("");
            setError(null);
          }}
          className="underline underline-offset-2"
        >
          Đổi số
        </button>
      </div>
      <Field label="Mã OTP (6 chữ số)" required>
        <Input
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          required
          placeholder="••••••"
          invalid={!!error}
        />
      </Field>
      {error && <ErrorBox message={error} />}
      <PrimaryButton loading={loading}>
        {loading
          ? "Đang xác thực…"
          : mode === "register"
          ? "Tạo tài khoản"
          : "Đăng nhập"}
      </PrimaryButton>
      <div className="text-center text-sm">
        {cooldown > 0 ? (
          <span className="text-zinc-500">
            Gửi lại sau{" "}
            <span className="tabular font-medium">{cooldown}s</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => requestOtp()}
            disabled={loading}
            className="text-zinc-700 underline-offset-2 hover:text-zinc-950 hover:underline dark:text-zinc-300 dark:hover:text-white"
          >
            Gửi lại mã
          </button>
        )}
      </div>
    </form>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
      <WarningCircle size={16} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function PrimaryButton({
  loading,
  children,
}: {
  loading: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-yellow-400 text-[15px] font-semibold text-zinc-950 transition-all hover:bg-yellow-500 active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none shadow-[0_8px_24px_-6px_rgba(234,179,8,0.5)]"
    >
      {loading && <CircleNotch size={16} className="animate-spin" />}
      {children}
    </button>
  );
}
