import Link from "next/link";
import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui/section";
import { Quotes } from "@/components/ui/icon";

interface Props {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ eyebrow, title, subtitle, children, footer }: Props) {
  return (
    <div className="grid min-h-[calc(100vh-57px)] lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Eyebrow>Tài khoản · {eyebrow}</Eyebrow>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">
              {subtitle}
            </p>
          )}
          <div className="mt-8">{children}</div>
          {footer && (
            <div className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
              {footer}
            </div>
          )}
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-zinc-950 lg:block">
        <div
          aria-hidden
          className="absolute -top-32 -right-20 h-96 w-96 rounded-full bg-yellow-400/30 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-20 -left-10 h-96 w-96 rounded-full bg-yellow-400/15 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.04),transparent_60%)]"
        />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-white"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
            <span className="font-semibold tracking-tight">bankhoahoc</span>
          </Link>
          <div className="max-w-md text-white">
            <Quotes
              size={28}
              weight="fill"
              className="text-yellow-400"
              aria-hidden
            />
            <p className="font-serif-display mt-4 text-[22px] leading-snug text-zinc-100">
              Mình xong khóa Figma trong hai cuối tuần, từ chỗ chưa biết design
              system là gì đến chỗ tự build một bộ component cho startup của
              mình. Nội dung tiếng Việt nên dễ ngấm.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 text-sm font-semibold text-zinc-950">
                TB
              </div>
              <div className="text-sm">
                <p className="font-medium text-white">Trần Quốc Bảo</p>
                <p className="text-zinc-400">Product designer · Hà Nội</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs text-zinc-500">
            <span>
              <span className="tabular text-zinc-300">47</span> khóa
            </span>
            <span>
              <span className="tabular text-zinc-300">1.247</span> học viên
            </span>
            <span>
              <span className="tabular text-zinc-300">4.7</span>/5 hài lòng
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
