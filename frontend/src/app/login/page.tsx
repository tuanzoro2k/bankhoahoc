"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { EmailLoginForm } from "@/components/email-login-form";
import { PhoneOtpForm } from "@/components/phone-otp-form";

type Tab = "email" | "phone";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="px-4 py-16 text-center text-sm text-zinc-500">
          Đang tải…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") || "/dashboard";
  const [tab, setTab] = useState<Tab>("email");

  return (
    <AuthShell
      eyebrow="Đăng nhập"
      title="Chào mừng trở lại"
      subtitle="Đăng nhập để tiếp tục học từ chỗ bạn đã dừng."
      footer={
        <span>
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="font-medium text-zinc-950 underline-offset-4 hover:underline dark:text-white"
          >
            Tạo tài khoản
          </Link>
        </span>
      }
    >
      <TabSwitcher tab={tab} onChange={setTab} />
      {tab === "email" ? (
        <EmailLoginForm next={next} />
      ) : (
        <PhoneOtpForm mode="login" next={next} />
      )}
    </AuthShell>
  );
}

function TabSwitcher({
  tab,
  onChange,
}: {
  tab: Tab;
  onChange: (t: Tab) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Phương thức đăng nhập"
      className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900"
    >
      <TabButton active={tab === "email"} onClick={() => onChange("email")}>
        Email
      </TabButton>
      <TabButton active={tab === "phone"} onClick={() => onChange("phone")}>
        Số điện thoại
      </TabButton>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-md px-3 py-2 text-sm font-medium transition-all ${
        active
          ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-950 dark:text-white"
          : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
      }`}
    >
      {children}
    </button>
  );
}
