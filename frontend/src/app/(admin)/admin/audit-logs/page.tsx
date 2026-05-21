"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { AuditLogEntry } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";

export default function AuditLogsPage() {
  const [items, setItems] = useState<AuditLogEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AuditLogEntry[]>("/admin/audit-logs?limit=100")
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, []);

  return (
    <>
      <PageHeader
        title="Audit log"
        description="100 thao tác admin gần nhất (write methods)."
      />
      <div className="p-6">
        {error && <div className="text-red-600">{error}</div>}
        {!items && !error && <div>Đang tải…</div>}
        {items && (
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Thời gian</th>
                  <th className="text-left px-3 py-2 font-medium">Method</th>
                  <th className="text-left px-3 py-2 font-medium">Path</th>
                  <th className="text-left px-3 py-2 font-medium">Action</th>
                  <th className="text-left px-3 py-2 font-medium">Status</th>
                  <th className="text-left px-3 py-2 font-medium">Actor</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr
                    key={e.id}
                    className="border-t border-zinc-100 dark:border-zinc-800 align-top"
                  >
                    <td className="px-3 py-2 text-xs text-zinc-500 whitespace-nowrap">
                      {new Date(e.createdAt).toLocaleString("vi-VN")}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{e.method}</td>
                    <td className="px-3 py-2 font-mono text-xs break-all">{e.path}</td>
                    <td className="px-3 py-2 text-xs">{e.action}</td>
                    <td className="px-3 py-2 text-xs">
                      <span
                        className={
                          e.statusCode >= 400
                            ? "text-red-600"
                            : "text-emerald-700 dark:text-emerald-400"
                        }
                      >
                        {e.statusCode}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs text-zinc-500 font-mono">
                      {e.actorId?.slice(-8) ?? "—"}
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-zinc-500">
                      Chưa có log nào.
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
