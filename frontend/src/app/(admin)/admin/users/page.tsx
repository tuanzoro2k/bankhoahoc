"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { AdminUserRow, AdminUsersResponse, Role } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { useConfirm, useToast } from "@/components/admin/toast";

export default function AdminUsersPage() {
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "">("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (roleFilter) params.set("role", roleFilter);
    api
      .get<AdminUsersResponse>(`/admin/users?${params.toString()}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, [q, roleFilter]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function changeRole(u: AdminUserRow, role: Role) {
    if (role === u.role) return;
    const ok = await confirm.ask({
      title: `Đổi role của ${u.email ?? u.fullName}?`,
      message: `Từ ${u.role} → ${role}`,
      confirmLabel: "Đổi role",
    });
    if (!ok) return;
    try {
      await api.patch(`/admin/users/${u.id}`, { role });
      toast.success("Đã đổi role");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function remove(u: AdminUserRow) {
    const ok = await confirm.ask({
      title: `Xóa user ${u.email ?? u.fullName}?`,
      message: "Hành động này không hoàn tác và sẽ xóa toàn bộ progress của user.",
      danger: true,
      confirmLabel: "Xóa",
    });
    if (!ok) return;
    try {
      await api.del(`/admin/users/${u.id}`);
      toast.success("Đã xóa");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  return (
    <>
      <PageHeader title="Người dùng" description="Quản lý tài khoản & phân quyền." />
      <div className="p-6">
        <div className="mb-4 flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm email / tên…"
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:bg-zinc-900 dark:border-zinc-700"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as Role | "")}
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:bg-zinc-900 dark:border-zinc-700"
          >
            <option value="">Mọi role</option>
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </div>

        {error && <div className="text-red-600">{error}</div>}
        {!data && !error && <div>Đang tải…</div>}
        {data && (
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Email</th>
                  <th className="text-left px-3 py-2 font-medium">Họ tên</th>
                  <th className="text-left px-3 py-2 font-medium">Role</th>
                  <th className="text-left px-3 py-2 font-medium">Verified</th>
                  <th className="text-left px-3 py-2 font-medium">Tạo lúc</th>
                  <th className="text-right px-3 py-2 font-medium">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr
                    key={u.id}
                    className="border-t border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="px-3 py-2 font-mono text-xs">{u.email ?? "—"}</td>
                    <td className="px-3 py-2">{u.fullName}</td>
                    <td className="px-3 py-2">
                      <select
                        value={u.role}
                        onChange={(e) => changeRole(u, e.target.value as Role)}
                        className="rounded border border-zinc-300 bg-white px-2 py-0.5 text-xs dark:bg-zinc-900 dark:border-zinc-700"
                      >
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      {u.emailVerified ? (
                        <span className="text-xs text-emerald-700 dark:text-emerald-400">
                          ✓
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-500">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs text-zinc-500">
                      {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={() => remove(u)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-zinc-500">
                      Không có user nào khớp.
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
