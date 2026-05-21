"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { Category } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { useConfirm, useToast } from "@/components/admin/toast";

export default function AdminCategoriesPage() {
  const [items, setItems] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const toast = useToast();
  const confirm = useConfirm();

  const load = useCallback(() => {
    api
      .get<{ items: Category[] }>("/categories")
      .then((r) => setItems(r.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/admin/categories", {
        name: name.trim(),
        slug: slug.trim(),
        sortOrder: Number.parseInt(sortOrder, 10) || 0,
      });
      setName("");
      setSlug("");
      setSortOrder("0");
      toast.success("Đã thêm");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function rename(c: Category) {
    const newName = window.prompt("Tên danh mục:", c.name);
    if (!newName || newName === c.name) return;
    try {
      await api.patch(`/admin/categories/${c.id}`, { name: newName });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function remove(c: Category) {
    const ok = await confirm.ask({
      title: `Xóa danh mục "${c.name}"?`,
      message: "Chỉ xóa được nếu không còn khóa học liên kết.",
      danger: true,
      confirmLabel: "Xóa",
    });
    if (!ok) return;
    try {
      await api.del(`/admin/categories/${c.id}`);
      toast.success("Đã xóa");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  return (
    <>
      <PageHeader
        title="Danh mục"
        description="Danh mục dùng cho phân loại khóa học."
      />
      <div className="p-6 max-w-3xl space-y-6">
        <form
          onSubmit={add}
          className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 grid grid-cols-[1fr_1fr_80px_auto] gap-2 items-end"
        >
          <label className="block">
            <span className="block text-xs mb-1">Tên</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:bg-zinc-900 dark:border-zinc-700"
            />
          </label>
          <label className="block">
            <span className="block text-xs mb-1">Slug</span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              required
              pattern="^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$"
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm font-mono dark:bg-zinc-900 dark:border-zinc-700"
            />
          </label>
          <label className="block">
            <span className="block text-xs mb-1">Thứ tự</span>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:bg-zinc-900 dark:border-zinc-700"
            />
          </label>
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white dark:bg-white dark:text-zinc-900"
          >
            + Thêm
          </button>
        </form>

        {error && <div className="text-red-600">{error}</div>}
        {!items && !error && <div>Đang tải…</div>}
        {items && (
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Tên</th>
                  <th className="text-left px-3 py-2 font-medium">Slug</th>
                  <th className="text-left px-3 py-2 font-medium">Thứ tự</th>
                  <th className="text-right px-3 py-2 font-medium">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="px-3 py-2">{c.name}</td>
                    <td className="px-3 py-2 font-mono text-xs">/{c.slug}</td>
                    <td className="px-3 py-2">{c.sortOrder}</td>
                    <td className="px-3 py-2 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => rename(c)}
                        className="text-xs text-zinc-600 hover:underline dark:text-zinc-300"
                      >
                        Đổi tên
                      </button>
                      <button
                        onClick={() => remove(c)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-zinc-500">
                      Chưa có danh mục.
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
