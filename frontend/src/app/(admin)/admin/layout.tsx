import { redirect } from "next/navigation";
import { serverFetch } from "@/lib/server-api";
import type { PublicUser } from "@/lib/types";
import { AdminSidebar } from "@/components/admin/sidebar";
import { AdminProviders } from "@/components/admin/providers";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user: PublicUser | null = null;
  try {
    const res = await serverFetch<{ user: PublicUser }>("/users/me", {
      forwardCookies: true,
    });
    user = res.user;
  } catch {
    redirect("/login?next=/admin");
  }

  if (!user || user.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <AdminProviders>
      <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <AdminSidebar adminName={user.fullName} />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </AdminProviders>
  );
}
