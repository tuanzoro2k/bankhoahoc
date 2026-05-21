import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type Variant = "cta" | "primary" | "secondary" | "ghost" | "link" | "outline";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-medium select-none " +
  "transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-150 " +
  "active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400/40 " +
  "disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  cta:
    "bg-yellow-400 text-zinc-950 hover:bg-yellow-500 rounded-lg shadow-[0_4px_16px_-4px_rgba(234,179,8,0.45)] hover:shadow-[0_8px_24px_-6px_rgba(234,179,8,0.55)]",
  primary:
    "bg-zinc-950 text-white hover:bg-zinc-800 rounded-lg shadow-[0_1px_0_0_rgba(255,255,255,0.08)_inset] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100",
  secondary:
    "bg-yellow-400 text-zinc-950 hover:bg-yellow-500 rounded-lg",
  outline:
    "border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 rounded-lg text-zinc-950 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:text-zinc-100",
  ghost:
    "hover:bg-zinc-100 rounded-lg text-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800",
  link:
    "text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white underline-offset-4 hover:underline",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth,
  className = "",
  ...props
}: CommonProps & ComponentPropsWithoutRef<"button">) {
  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    />
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth,
  className = "",
  href,
  children,
  ...rest
}: CommonProps & { href: string } & Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "className" | "children">) {
  return (
    <Link
      href={href}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...rest}
    >
      {children}
    </Link>
  );
}
