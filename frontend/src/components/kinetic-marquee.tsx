"use client";

import type { Category } from "@/lib/types";

interface Props {
  categories: Category[];
}

const fallback: { name: string }[] = [
  { name: "Lập trình web" },
  { name: "Thiết kế UI" },
  { name: "Marketing" },
  { name: "Tiếng Anh" },
  { name: "Kinh doanh" },
  { name: "AI · Machine Learning" },
  { name: "Tài chính cá nhân" },
  { name: "Nhiếp ảnh" },
];

export function KineticMarquee({ categories }: Props) {
  const items = categories.length > 0 ? categories : fallback;
  const loop = [...items, ...items, ...items];

  return (
    <div className="group relative overflow-hidden border-y border-zinc-200/70 bg-white/40 py-4 dark:border-zinc-800/70 dark:bg-zinc-950/40">
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[var(--background)] to-transparent"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[var(--background)] to-transparent"
        aria-hidden
      />
      <div className="flex w-max gap-10 animate-marquee group-hover:[animation-play-state:paused]">
        {loop.map((c, i) => (
          <span
            key={i}
            className="flex shrink-0 items-center gap-3 text-[15px] font-medium text-zinc-700 dark:text-zinc-300"
          >
            <span className="inline-block h-1 w-1 rounded-full bg-yellow-400" />
            {c.name}
          </span>
        ))}
      </div>
    </div>
  );
}
