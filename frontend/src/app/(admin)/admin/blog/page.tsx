"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { AdminBlogPostRow } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { useConfirm, useToast } from "@/components/admin/toast";

export default function AdminBlogPage() {
  const [rows, setRows] = useState<AdminBlogPostRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = useCallback(() => {
    api
      .get<AdminBlogPostRow[]>("/admin/blog")
      .then(setRows)
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function togglePublish(p: AdminBlogPostRow) {
    try {
      await api.post(`/admin/blog/${p.id}/publish`);
      toast.success(p.isPublished ? "Đã ẩn" : "Đã xuất bản");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function remove(p: AdminBlogPostRow) {
    const ok = await confirm.ask({
      title: `Xóa "${p.title}"?`,
      message: "Hành động này không hoàn tác.",
      danger: true,
      confirmLabel: "Xóa",
    });
    if (!ok) return;
    try {
      await api.del(`/admin/blog/${p.id}`);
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
        title="Blog"
        description="Quản lý bài viết blog."
        actions={
          <Link
            href="/admin/blog/new"
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white dark:bg-white dark:text-zinc-900"
          >
            + Thêm bài viết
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
                  <th className="text-left px-3 py-2 font-medium">Tiêu đề</th>
                  <th className="text-left px-3 py-2 font-medium">Danh mục</th>
                  <th className="text-left px-3 py-2 font-medium">Tác giả</th>
                  <th className="text-right px-3 py-2 font-medium">Lượt xem</th>
                  <th className="text-center px-3 py-2 font-medium">Trạng thái</th>
                  <th className="text-right px-3 py-2 font-medium">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="border-t border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="px-3 py-2">
                      <div className="font-medium">{p.title}</div>
                      <div className="text-xs text-zinc-500">/{p.slug}</div>
                    </td>
                    <td className="px-3 py-2">{p.category?.name ?? "—"}</td>
                    <td className="px-3 py-2 text-zinc-600 dark:text-zinc-300">
                      {p.author.fullName}
                    </td>
                    <td className="px-3 py-2 text-right tabular">
                      {p.viewCount}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <span
                        className={
                          "text-xs rounded px-2 py-0.5 " +
                          (p.isPublished
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100"
                            : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300")
                        }
                      >
                        {p.isPublished ? "Đã xuất bản" : "Nháp"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right space-x-2 whitespace-nowrap">
                      <Link
                        href={`/admin/blog/${p.id}`}
                        className="text-zinc-600 hover:underline dark:text-zinc-300"
                      >
                        Sửa
                      </Link>
                      <button
                        onClick={() => togglePublish(p)}
                        className="text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        {p.isPublished ? "Ẩn" : "Xuất bản"}
                      </button>
                      <button
                        onClick={() => remove(p)}
                        className="text-red-600 hover:underline"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-zinc-500">
                      Chưa có bài viết nào.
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
