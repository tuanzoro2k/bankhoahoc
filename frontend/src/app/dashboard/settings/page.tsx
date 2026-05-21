"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api-client";
import type { PublicUser } from "@/lib/types";
import { Container, Eyebrow } from "@/components/ui/section";
import { Field, Input } from "@/components/ui/field";
import {
  ArrowRight,
  CircleNotch,
  WarningCircle,
  Check,
} from "@/components/ui/icon";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ user: PublicUser }>("/users/me")
      .then((res) => {
        if (!cancelled) setUser(res.user);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login?next=/dashboard/settings");
          return;
        }
        setLoadError(
          err instanceof Error ? err.message : "Lỗi tải thông tin tài khoản",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (loadError) {
    return (
      <Container className="py-20">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <WarningCircle size={32} className="text-red-500" />
          <p className="text-sm text-zinc-500">{loadError}</p>
        </div>
      </Container>
    );
  }

  if (!user) {
    return (
      <Container className="py-16">
        <div className="h-6 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      </Container>
    );
  }

  return (
    <Container className="py-12 sm:py-16 max-w-2xl">
      <div className="mb-2 flex items-center gap-3 text-sm text-zinc-500">
        <Link href="/dashboard" className="hover:text-zinc-950 dark:hover:text-zinc-100">
          Bảng điều khiển
        </Link>
        <ArrowRight size={12} />
        <span>Cài đặt</span>
      </div>
      <Eyebrow>Tài khoản</Eyebrow>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Cài đặt
      </h1>

      <ProfileSection user={user} onUpdated={setUser} />
      <ContactSection user={user} />
      {user.email && <ChangePasswordSection />}
    </Container>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-5">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-zinc-500">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function ProfileSection({
  user,
  onUpdated,
}: {
  user: PublicUser;
  onUpdated: (u: PublicUser) => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await api.patch<{ user: PublicUser }>("/users/me", {
        fullName,
      });
      onUpdated(res.user);
      setMsg({ ok: true, text: "Đã lưu" });
    } catch (err) {
      setMsg({
        ok: false,
        text: err instanceof ApiError ? err.message : "Lưu thất bại",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section title="Hồ sơ" description="Thông tin hiển thị trong tài khoản.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Họ và tên" required>
          <Input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            minLength={2}
            maxLength={120}
          />
        </Field>
        <SaveRow loading={saving} msg={msg} />
      </form>
    </Section>
  );
}

function ContactSection({ user }: { user: PublicUser }) {
  return (
    <Section
      title="Thông tin liên hệ"
      description="Email và số điện thoại đăng nhập."
    >
      <dl className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
        <Row
          label="Email"
          value={user.email ?? "Chưa có"}
          badge={
            user.email
              ? user.emailVerified
                ? { label: "Đã xác thực", ok: true }
                : { label: "Chưa xác thực", ok: false }
              : null
          }
        />
        <Row
          label="Số điện thoại"
          value={user.phone ?? "Chưa có"}
          badge={
            user.phone
              ? user.phoneVerified
                ? { label: "Đã xác thực", ok: true }
                : { label: "Chưa xác thực", ok: false }
              : null
          }
        />
      </dl>
      <p className="mt-4 text-xs text-zinc-500">
        Chức năng thêm/đổi email và SĐT sẽ ra mắt sau.
      </p>
    </Section>
  );
}

function Row({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge: { label: string; ok: boolean } | null;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div>
        <dt className="text-xs uppercase tracking-wider text-zinc-500">
          {label}
        </dt>
        <dd className="mt-0.5 tabular">{value}</dd>
      </div>
      {badge && (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
            badge.ok
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
          }`}
        >
          {badge.ok && <Check size={12} weight="bold" />}
          {badge.label}
        </span>
      )}
    </div>
  );
}

function ChangePasswordSection() {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await api.post("/users/me/change-password", form);
      setMsg({ ok: true, text: "Đã đổi mật khẩu" });
      setForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setMsg({
        ok: false,
        text: err instanceof ApiError ? err.message : "Đổi mật khẩu thất bại",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      title="Đổi mật khẩu"
      description="Sau khi đổi mật khẩu, mọi phiên đăng nhập khác sẽ bị đăng xuất."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Mật khẩu hiện tại" required>
          <Input
            type="password"
            value={form.currentPassword}
            onChange={(e) =>
              setForm((f) => ({ ...f, currentPassword: e.target.value }))
            }
            required
            autoComplete="current-password"
          />
        </Field>
        <Field
          label="Mật khẩu mới"
          required
          hint="Tối thiểu 8 ký tự, có chữ và số"
        >
          <Input
            type="password"
            value={form.newPassword}
            onChange={(e) =>
              setForm((f) => ({ ...f, newPassword: e.target.value }))
            }
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>
        <SaveRow loading={saving} msg={msg} label="Đổi mật khẩu" />
      </form>
    </Section>
  );
}

function SaveRow({
  loading,
  msg,
  label = "Lưu thay đổi",
}: {
  loading: boolean;
  msg: { ok: boolean; text: string } | null;
  label?: string;
}) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-950 px-4 text-sm font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
      >
        {loading && <CircleNotch size={14} className="animate-spin" />}
        {label}
      </button>
      {msg && (
        <span
          className={`text-sm ${
            msg.ok
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-red-600 dark:text-red-400"
          }`}
        >
          {msg.text}
        </span>
      )}
    </div>
  );
}
