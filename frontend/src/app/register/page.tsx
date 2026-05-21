"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { EmailRegisterForm } from "@/components/email-register-form";
import { PhoneOtpForm } from "@/components/phone-otp-form";

type Tab = "email" | "phone";

export default function RegisterPage() {
  const [tab, setTab] = useState<Tab>("email");
  const next = "/dashboard";

  return (
    <AuthShell
      eyebrow="Đăng ký"
      title="Bắt đầu học cuối tuần này"
      subtitle="Tạo tài khoản miễn phí. Xem thử bài đầu của mọi khóa."
      footer={
        <span>
          Đã có tài khoản?{" "}
          <Link
            href="/login"
            className="font-medium text-zinc-950 underline-offset-4 hover:underline dark:text-white"
          >
            Đăng nhập
          </Link>
        </span>
      }
    >
      <TabSwitcher tab={tab} onChange={setTab} />
      {tab === "email" ? (
        <EmailRegisterForm next={next} />
      ) : (
        <PhoneOtpForm mode="register" next={next} />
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
      aria-label="Phương thức đăng ký"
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
