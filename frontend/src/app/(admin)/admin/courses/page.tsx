"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { AdminCourseRow } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { useConfirm, useToast } from "@/components/admin/toast";
import { formatVnd } from "@/lib/format";

export default function AdminCoursesPage() {
  const [rows, setRows] = useState<AdminCourseRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = useCallback(() => {
    api
      .get<AdminCourseRow[]>("/admin/courses")
      .then(setRows)
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function togglePublish(c: AdminCourseRow) {
    try {
      await api.post(`/admin/courses/${c.id}/publish`);
      toast.success(c.isPublished ? "Đã ẩn" : "Đã xuất bản");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function remove(c: AdminCourseRow) {
    const ok = await confirm.ask({
      title: `Xóa "${c.title}"?`,
      message: "Hành động này không hoàn tác. Chapter/lesson bên trong cũng sẽ bị xóa.",
      danger: true,
      confirmLabel: "Xóa",
    });
    if (!ok) return;
    try {
      await api.del(`/admin/courses/${c.id}`);
      toast.success("Đã xóa");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  const filtered =
    rows && q
      ? rows.filter((r) =>
          (r.title + " " + r.slug).toLowerCase().includes(q.toLowerCase()),
        )
      : rows;

  return (
    <>
      <PageHeader
        title="Khóa học"
        description="Quản lý tất cả khóa học."
        actions={
          <Link
            href="/admin/courses/new"
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white dark:bg-white dark:text-zinc-900"
          >
            + Thêm khóa học
          </Link>
        }
      />
      <div className="p-6">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm theo tên / slug…"
          className="mb-4 w-full max-w-xs rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:bg-zinc-900 dark:border-zinc-700"
        />
        {error && <div className="text-red-600">{error}</div>}
        {!rows && !error && <div>Đang tải…</div>}
        {filtered && (
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Tên</th>
                  <th className="text-left px-3 py-2 font-medium">Danh mục</th>
                  <th className="text-right px-3 py-2 font-medium">Giá</th>
                  <th className="text-center px-3 py-2 font-medium">Trạng thái</th>
                  <th className="text-right px-3 py-2 font-medium">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="px-3 py-2">
                      <div className="font-medium">{c.title}</div>
                      <div className="text-xs text-zinc-500">/{c.slug}</div>
                    </td>
                    <td className="px-3 py-2">{c.category.name}</td>
                    <td className="px-3 py-2 text-right">
                      {formatVnd(c.discountVnd ?? c.priceVnd)}
                    </td>
                    <td className="px-3 py-2 text-center">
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
                    </td>
                    <td className="px-3 py-2 text-right space-x-2 whitespace-nowrap">
                      <Link
                        href={`/admin/courses/${c.id}/chapters`}
                        className="text-zinc-600 hover:underline dark:text-zinc-300"
                      >
                        Nội dung
                      </Link>
                      <Link
                        href={`/admin/courses/${c.id}`}
                        className="text-zinc-600 hover:underline dark:text-zinc-300"
                      >
                        Sửa
                      </Link>
                      <button
                        onClick={() => togglePublish(c)}
                        className="text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        {c.isPublished ? "Ẩn" : "Xuất bản"}
                      </button>
                      <button
                        onClick={() => remove(c)}
                        className="text-red-600 hover:underline"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-zinc-500">
                      Không có khóa học nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
