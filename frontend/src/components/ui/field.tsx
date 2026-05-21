import type { ComponentPropsWithoutRef, ReactNode } from "react";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
}

export function Field({ label, hint, error, required, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {label}
        {required && <span className="text-zinc-400 ml-0.5">*</span>}
      </span>
      {children}
      {error ? (
        <span className="text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="text-xs text-zinc-500">{hint}</span>
      ) : null}
    </label>
  );
}

interface InputProps extends ComponentPropsWithoutRef<"input"> {
  invalid?: boolean;
}

export function Input({ invalid, className = "", ...props }: InputProps) {
  return (
    <input
      className={`h-11 w-full rounded-lg border bg-white px-3.5 text-[15px] outline-none transition-[border-color,box-shadow] placeholder:text-zinc-400 dark:bg-zinc-900 ${
        invalid
          ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
          : "border-zinc-200 focus:border-zinc-950 focus:ring-2 focus:ring-yellow-400/30 dark:border-zinc-800 dark:focus:border-zinc-100"
      } ${className}`}
      {...props}
    />
  );
}

interface TextareaProps extends ComponentPropsWithoutRef<"textarea"> {
  invalid?: boolean;
}

export function Textarea({ invalid, className = "", ...props }: TextareaProps) {
  return (
    <textarea
      className={`w-full rounded-lg border bg-white px-3.5 py-3 text-[15px] outline-none transition-[border-color,box-shadow] placeholder:text-zinc-400 dark:bg-zinc-900 ${
        invalid
          ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
          : "border-zinc-200 focus:border-zinc-950 focus:ring-2 focus:ring-yellow-400/30 dark:border-zinc-800 dark:focus:border-zinc-100"
      } ${className}`}
      {...props}
    />
  );
}
