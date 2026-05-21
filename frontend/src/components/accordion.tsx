"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { CaretDown, Lock, Play } from "@/components/ui/icon";
import { Badge } from "@/components/ui/badge";
import type { ChapterDetail } from "@/lib/types";

interface Props {
  chapters: ChapterDetail[];
  courseSlug: string;
}

export function ChapterAccordion({ chapters, courseSlug }: Props) {
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(chapters.slice(0, 2).map((c) => c.id)),
  );

  function toggle(id: string) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (chapters.length === 0) {
    return <p className="text-sm text-zinc-500">Chưa có bài học.</p>;
  }

  return (
    <div className="space-y-2.5">
      {chapters.map((ch, idx) => {
        const isOpen = open.has(ch.id);
        const totalMin = ch.lessons.reduce(
          (s, l) => s + (l.videoDurMin ?? 0),
          0,
        );
        return (
          <div
            key={ch.id}
            className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-900"
          >
            <button
              type="button"
              onClick={() => toggle(ch.id)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="tabular text-xs font-medium text-zinc-400">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{ch.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    <span className="tabular">{ch.lessons.length}</span> bài
                    {totalMin > 0 && (
                      <>
                        {" · "}
                        <span className="tabular">{totalMin}</span> phút
                      </>
                    )}
                  </p>
                </div>
              </div>
              <motion.div
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 22 }}
                className="text-zinc-400"
              >
                <CaretDown size={16} />
              </motion.div>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="content"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 180, damping: 26 }}
                  className="overflow-hidden border-t border-zinc-100 dark:border-zinc-800"
                >
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {ch.lessons.map((l, i) => (
                      <li
                        key={l.id}
                        className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800">
                            {l.isFreePreview ? (
                              <Play size={11} weight="fill" />
                            ) : (
                              <Lock size={11} />
                            )}
                          </span>
                          <span className="truncate">
                            <span className="tabular text-zinc-400 mr-2">
                              {i + 1}.
                            </span>
                            {l.isFreePreview ? (
                              <a
                                href={`/learn/${courseSlug}/${l.slug}`}
                                className="hover:underline"
                              >
                                {l.title}
                              </a>
                            ) : (
                              l.title
                            )}
                          </span>
                          {l.isFreePreview && (
                            <Badge variant="yellow">Xem thử</Badge>
                          )}
                        </div>
                        {l.videoDurMin != null && (
                          <span className="tabular shrink-0 text-xs text-zinc-500">
                            {l.videoDurMin}m
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
