"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle, CircleNotch } from "@/components/ui/icon";

type State = "idle" | "submitting" | "done";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (state !== "idle" || !email) return;
    setState("submitting");
    // TODO: nối /newsletter/subscribe khi backend sẵn sàng
    await new Promise((r) => setTimeout(r, 600));
    setState("done");
  }

  if (state === "done") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-yellow-200 bg-yellow-50 px-5 py-4 dark:border-yellow-900/40 dark:bg-yellow-950/30">
        <CheckCircle
          size={20}
          weight="fill"
          className="mt-0.5 shrink-0 text-yellow-600 dark:text-yellow-400"
        />
        <div className="text-sm">
          <p className="font-medium text-zinc-900 dark:text-zinc-100">
            Cảm ơn bạn đã đăng ký!
          </p>
          <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
            Bản tin đầu tiên sẽ được gửi vào cuối tuần này.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-2 sm:flex-row sm:gap-2"
    >
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="ban@email.com"
        disabled={state === "submitting"}
        className="h-12 flex-1 rounded-lg border border-zinc-200 bg-white px-4 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-zinc-400 focus:border-zinc-950 focus:ring-2 focus:ring-yellow-400/30 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-zinc-100"
      />
      <button
        type="submit"
        disabled={state === "submitting"}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-yellow-400 px-6 text-[15px] font-semibold text-zinc-950 transition-all hover:bg-yellow-500 active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none shadow-[0_4px_16px_-4px_rgba(234,179,8,0.45)]"
      >
        {state === "submitting" ? (
          <>
            <CircleNotch size={16} className="animate-spin" />
            Đang gửi…
          </>
        ) : (
          <>
            Đăng ký
            <ArrowRight size={16} />
          </>
        )}
      </button>
    </form>
  );
}
