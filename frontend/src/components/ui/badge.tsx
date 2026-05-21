import type { ReactNode } from "react";

type Variant =
  | "neutral"
  | "success"
  | "warning"
  | "outline"
  | "solid"
  | "yellow";

const variants: Record<Variant, string> = {
  neutral: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  warning: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400",
  outline: "border border-zinc-200 text-zinc-700 dark:border-zinc-800 dark:text-zinc-300",
  solid: "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950",
  yellow: "bg-yellow-100 text-yellow-900 dark:bg-yellow-950/40 dark:text-yellow-300",
};

export function Badge({
  variant = "neutral",
  children,
  className = "",
}: {
  variant?: Variant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
