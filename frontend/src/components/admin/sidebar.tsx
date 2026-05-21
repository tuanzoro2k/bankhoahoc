"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api-client";

const NAV: Array<{ href: string; label: string }> = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/courses", label: "Khóa học" },
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/categories", label: "Danh mục" },
  { href: "/admin/users", label: "Người dùng" },
  { href: "/admin/audit-logs", label: "Audit log" },
];

export function AdminSidebar({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <aside className="w-60 shrink-0 border-r border-zinc-200 bg-white dark:bg-zinc-900 dark:border-zinc-800 flex flex-col">
      <div className="px-4 py-4 border-b border-zinc-200 dark:border-zinc-800">
        <Link href="/admin" className="font-semibold text-lg">
          bankhoahoc <span className="text-xs text-zinc-500">/ admin</span>
        </Link>
        <p className="text-xs text-zinc-500 mt-1 truncate">{adminName}</p>
      </div>
      <nav className="flex-1 p-2 space-y-1 text-sm">
        {NAV.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                "block rounded-md px-3 py-2 transition " +
                (active
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800")
              }
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1">
        <Link
          href="/"
          className="block rounded-md px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          ← Về trang public
        </Link>
        <button
          onClick={logout}
          className="block w-full text-left rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
        >
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
