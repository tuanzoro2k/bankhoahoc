"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api-client";
import type { CourseListResponse, PublicUser } from "@/lib/types";
import { CourseCard } from "@/components/course-card";
import { UserMenu } from "@/components/user-menu";
import { Container, Eyebrow } from "@/components/ui/section";
import {
  ArrowRight,
  Books,
  Trophy,
  Clock,
  Sparkle,
  WarningCircle,
} from "@/components/ui/icon";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [suggestions, setSuggestions] = useState<CourseListResponse | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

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
          router.replace("/login?next=/dashboard");
          return;
        }
        setError(err instanceof Error ? err.message : "Lỗi tải tài khoản");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<CourseListResponse>("/courses?take=3&featured=true")
      .then((res) => {
        if (!cancelled) setSuggestions(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  if (error) {
    return (
      <Container className="py-20">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
          <WarningCircle size={32} className="text-red-500" />
          <h1 className="text-lg font-semibold">Lỗi tải tài khoản</h1>
          <p className="text-sm text-zinc-500">{error}</p>
        </div>
      </Container>
    );
  }
  if (!user) {
    return <DashboardSkeleton />;
  }

  const initials = user.fullName
    .split(" ")
    .map((s) => s[0])
    .slice(-2)
    .join("")
    .toUpperCase();

  return (
    <Container className="py-10 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-yellow-300 to-yellow-500 text-base font-semibold text-zinc-950 shadow-[0_8px_24px_-12px_rgba(234,179,8,0.5)]">
            {initials || "U"}
          </div>
          <div>
            <Eyebrow>Bảng điều khiển</Eyebrow>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Xin chào, {user.fullName.split(" ").slice(-1)[0]}
            </h1>
            <p className="text-sm text-zinc-500">{user.email ?? user.phone ?? ""}</p>
          </div>
        </div>
        <UserMenu
          fullName={user.fullName}
          email={user.email ?? user.phone ?? ""}
          onLogout={logout}
        />
      </div>

      {/* Stats row — dividers not cards */}
      <div className="mt-10 grid grid-cols-3 divide-x divide-zinc-200 rounded-2xl border border-zinc-200/70 bg-white py-6 dark:divide-zinc-800 dark:border-zinc-800/70 dark:bg-zinc-900">
        <StatCell
          icon={<Books size={16} weight="duotone" />}
          label="Đang học"
          value="0"
        />
        <StatCell
          icon={<Trophy size={16} weight="duotone" />}
          label="Đã hoàn thành"
          value="0"
        />
        <StatCell
          icon={<Clock size={16} weight="duotone" />}
          label="Thời gian học"
          value="0h"
        />
      </div>

      {/* Empty state composed */}
      <section className="mt-14">
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-white/60 p-10 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300">
            <Sparkle size={22} weight="duotone" />
          </div>
          <h2 className="mt-5 text-xl font-semibold tracking-tight">
            Bắt đầu khóa học đầu tiên
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
            Bạn chưa ghi danh khóa nào. Chọn một khóa phù hợp bên dưới hoặc xem
            toàn bộ thư viện.
          </p>
          <Link
            href="/courses"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-yellow-400 px-5 text-sm font-semibold text-zinc-950 transition-all hover:bg-yellow-500 active:scale-[0.98] shadow-[0_8px_24px_-6px_rgba(234,179,8,0.5)]"
          >
            Xem thư viện khóa học
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* Suggestions */}
      {suggestions && suggestions.items.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <Eyebrow>Gợi ý cho bạn</Eyebrow>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                Khóa học đáng thử
              </h2>
            </div>
            <Link
              href="/courses"
              className="group inline-flex items-center gap-1 text-sm font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              Xem tất cả
              <ArrowRight
                size={14}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.items.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}

function StatCell({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="px-6 text-center">
      <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
        <span className="text-yellow-600 dark:text-yellow-400">{icon}</span>
        {label}
      </div>
      <p className="mt-2 tabular text-2xl font-semibold">{value}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <Container className="py-14">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="space-y-2">
          <div className="h-3 w-32 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-6 w-48 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
      </div>
      <div className="mt-10 h-24 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
      <div className="mt-12 h-64 animate-pulse rounded-3xl bg-zinc-100 dark:bg-zinc-900" />
    </Container>
  );
}
