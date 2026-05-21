"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { AdminDashboardStats } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { formatVnd } from "@/lib/format";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AdminDashboardStats>("/admin/dashboard/stats")
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, []);

  return (
    <>
      <PageHeader title="Tổng quan" description="Thống kê nhanh hệ thống" />
      <div className="p-6">
        {error && <div className="text-red-600">{error}</div>}
        {!stats && !error && <div>Đang tải…</div>}
        {stats && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Học viên"
                value={stats.users.total}
                hint={`+${stats.users.new30d} trong 30 ngày`}
              />
              <StatCard
                label="Khóa học"
                value={stats.courses.total}
                hint={`${stats.courses.published} đã xuất bản · ${stats.courses.draft} nháp`}
              />
              <StatCard
                label="Tổng bài học"
                value={stats.content.lessons}
                hint={`${stats.content.chapters} chương`}
              />
              <StatCard
                label="Doanh thu 30 ngày"
                value={formatVnd(stats.revenue.total30dVnd)}
                hint={`${stats.revenue.ordersPaid30d} đơn (Sprint 4)`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
              <Panel title="Khóa học mới nhất">
                <ul className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm">
                  {stats.latestCourses.map((c) => (
                    <li key={c.id} className="py-2 flex items-center justify-between">
                      <Link
                        href={`/admin/courses/${c.id}`}
                        className="hover:underline"
                      >
                        {c.title}
                      </Link>
                      <span
                        className={
                          "text-xs rounded px-2 py-0.5 " +
                          (c.isPublished
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100"
                            : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300")
                        }
                      >
                        {c.isPublished ? "Đã xuất bản" : "Nháp"}
                      </span>
                    </li>
                  ))}
                  {stats.latestCourses.length === 0 && (
                    <li className="py-2 text-zinc-500">Chưa có khóa nào.</li>
                  )}
                </ul>
              </Panel>
              <Panel title="Người dùng mới nhất">
                <ul className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm">
                  {stats.latestUsers.map((u) => (
                    <li key={u.id} className="py-2 flex items-center justify-between">
                      <div>
                        <div>{u.fullName}</div>
                        <div className="text-xs text-zinc-500">{u.email ?? "—"}</div>
                      </div>
                      <span className="text-xs text-zinc-500">{u.role}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>

            <Panel title="Phân bố theo danh mục" className="mt-4">
              <div className="space-y-2 text-sm">
                {stats.coursesByCategory.map((row) => (
                  <div key={row.category.id} className="flex items-center gap-3">
                    <div className="w-32 truncate">{row.category.name}</div>
                    <div className="flex-1 h-2 rounded bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-zinc-900 dark:bg-white"
                        style={{
                          width: `${
                            (row.count /
                              Math.max(
                                1,
                                ...stats.coursesByCategory.map((r) => r.count),
                              )) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                    <div className="w-10 text-right text-zinc-500">{row.count}</div>
                  </div>
                ))}
              </div>
            </Panel>
          </>
        )}
      </div>
    </>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      {hint && <div className="text-xs text-zinc-500 mt-1">{hint}</div>}
    </div>
  );
}

function Panel({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={
        "rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 " +
        (className ?? "")
      }
    >
      <h2 className="text-sm font-semibold mb-3">{title}</h2>
      {children}
    </section>
  );
}
