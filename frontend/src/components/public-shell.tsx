"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MobileNav } from "@/components/mobile-nav";
import { UtilityBar } from "@/components/utility-bar";
import { FloatingZalo } from "@/components/floating-zalo";
import { NewsletterForm } from "@/components/newsletter-form";
import { UserMenu } from "@/components/user-menu";
import { SignIn } from "@/components/ui/icon";
import { Eyebrow } from "@/components/ui/section";
import { api, ApiError } from "@/lib/api-client";
import type { PublicUser } from "@/lib/types";

const navLinks = [
  { href: "/courses", label: "Khóa học" },
  { href: "/blog", label: "Blog" },
  { href: "/dashboard", label: "Của tôi" },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) {
    return <>{children}</>;
  }

  const isLearn = pathname.startsWith("/learn/");
  const authSlot = <AuthSlot />;

  return (
    <>
      {!isLearn && <UtilityBar />}
      <header
        className={`sticky top-0 z-30 border-b border-zinc-200/70 backdrop-blur-md transition-colors dark:border-zinc-800/70 ${
          isLearn
            ? "bg-zinc-950 text-white border-zinc-800/70"
            : "bg-white/85 dark:bg-zinc-950/85"
        }`}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight"
          >
            <span
              aria-hidden
              className="inline-block h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_0_3px_rgba(250,204,21,0.18)]"
            />
            <span className="text-[17px]">bankhoahoc</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm">
            {navLinks.map((l) => {
              const active =
                l.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`relative rounded-lg px-3 py-1.5 transition-colors ${
                    active
                      ? isLearn
                        ? "text-white"
                        : "text-zinc-950 dark:text-white"
                      : isLearn
                      ? "text-zinc-400 hover:text-white"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  {l.label}
                  {active && (
                    <span
                      aria-hidden
                      className="absolute -bottom-3.5 left-3 right-3 h-px bg-yellow-400"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">{authSlot}</div>
            <MobileNav />
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {!isLearn && <Footer />}
      <FloatingZalo />
    </>
  );
}

type AuthState = "loading" | "guest" | "user";

function AuthSlot() {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<AuthState>("loading");
  const [user, setUser] = useState<PublicUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ user: PublicUser }>("/users/me")
      .then((res) => {
        if (cancelled) return;
        setUser(res.user);
        setState("user");
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          setState("guest");
        } else {
          setState("guest");
        }
      });
    return () => {
      cancelled = true;
    };
    // refetch khi route đổi (login/logout xong là navigate)
  }, [pathname]);

  async function logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
      setState("guest");
      router.replace("/");
      router.refresh();
    }
  }

  if (state === "loading") {
    return (
      <div
        aria-hidden
        className="h-9 w-24 rounded-lg bg-zinc-100 dark:bg-zinc-900"
      />
    );
  }

  if (state === "user" && user) {
    return (
      <UserMenu
        fullName={user.fullName}
        email={user.email ?? user.phone ?? ""}
        onLogout={logout}
      />
    );
  }

  return (
    <Link
      href="/login"
      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-yellow-400 px-3.5 text-sm font-semibold text-zinc-950 transition-all hover:bg-yellow-500 active:scale-[0.98] shadow-[0_4px_14px_-4px_rgba(234,179,8,0.5)]"
    >
      <SignIn size={16} weight="bold" />
      Đăng nhập
    </Link>
  );
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-zinc-200/70 bg-white/40 dark:border-zinc-800/70 dark:bg-zinc-950/40">
      {/* Newsletter signup row */}
      <div className="border-b border-zinc-200/60 dark:border-zinc-800/60">
        <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-14">
          <div>
            <Eyebrow>Bản tin tuần</Eyebrow>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[28px]">
              Khóa mới mỗi cuối tuần,
              <br className="hidden sm:block" /> gửi thẳng vào hộp thư.
            </h3>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              1 email mỗi tuần. Không spam. Hủy bất cứ lúc nào.
            </p>
          </div>
          <div className="flex items-center">
            <div className="w-full">
              <NewsletterForm />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-3 lg:col-span-2">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
            bankhoahoc
          </Link>
          <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
            Học kỹ năng mới, một khóa học mỗi cuối tuần. Nội dung tiếng Việt,
            tự học theo nhịp của bạn.
          </p>
          <div className="pt-2 text-sm">
            <p className="text-zinc-500">Hỗ trợ học viên</p>
            <a
              href="tel:0899666898"
              className="tabular text-base font-semibold hover:text-yellow-700 dark:hover:text-yellow-400"
            >
              0899 666 898
            </a>
          </div>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Khám phá
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/courses" className="hover:underline">
                Tất cả khóa học
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:underline">
                Khóa của tôi
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:underline">
                Tạo tài khoản
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Hỗ trợ
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <a
                href="mailto:hello@bankhoahoc.vn"
                className="hover:underline"
              >
                hello@bankhoahoc.vn
              </a>
            </li>
            <li>
              <a
                href="https://zalo.me/0899666898"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Chat Zalo
              </a>
            </li>
            <li>
              <span className="text-zinc-400">Điều khoản · Sắp ra mắt</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-zinc-200/60 dark:border-zinc-800/60">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© 2026 bankhoahoc · Học mỗi cuối tuần</span>
          <span className="tabular text-zinc-400">v0.2 · self-hosted</span>
        </div>
      </div>
    </footer>
  );
}
