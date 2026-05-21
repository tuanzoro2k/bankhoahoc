"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api-client";
import { VideoPlayer } from "@/components/video-player";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/field";
import {
  CaretLeft,
  CaretRight,
  CheckCircle,
  Circle,
  Lock,
  WarningCircle,
  PlayCircle,
  Notebook,
} from "@/components/ui/icon";
import type { CourseDetail, ProgressRow } from "@/lib/types";

interface PageProps {
  params: Promise<{ courseSlug: string; lessonSlug: string }>;
}

export default function LearnPage({ params }: PageProps) {
  const { courseSlug, lessonSlug } = use(params);
  const router = useRouter();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [progress, setProgress] = useState<ProgressRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<CourseDetail>(`/courses/${courseSlug}`);
        if (cancelled) return;
        setCourse(data);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          router.replace(`/courses/${courseSlug}`);
          return;
        }
        setLoadError(err instanceof Error ? err.message : "Lỗi tải khóa học");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseSlug, router]);

  const lessonsFlat = useMemo(() => {
    if (!course) return [];
    return course.chapters.flatMap((ch) =>
      ch.lessons.map((l) => ({ chapter: ch, lesson: l })),
    );
  }, [course]);

  const current = useMemo(
    () => lessonsFlat.find((x) => x.lesson.slug === lessonSlug),
    [lessonsFlat, lessonSlug],
  );

  const currentIdx = useMemo(
    () => lessonsFlat.findIndex((x) => x.lesson.slug === lessonSlug),
    [lessonsFlat, lessonSlug],
  );

  const prevLesson = currentIdx > 0 ? lessonsFlat[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < lessonsFlat.length - 1
      ? lessonsFlat[currentIdx + 1]
      : null;

  useEffect(() => {
    if (!course || !current) return;
    let cancelled = false;
    api
      .get<{ items: ProgressRow[] }>(`/progress/courses/${course.id}`)
      .then((res) => {
        if (!cancelled) setProgress(res.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [course, current]);

  const initialPosition = useMemo(() => {
    if (!current) return 0;
    return progress.find((p) => p.lessonId === current.lesson.id)?.lastPositionSec ?? 0;
  }, [current, progress]);

  // Debounce 10s — buffer last position rồi flush.
  const pendingRef = useRef<{ positionSec: number; watchedDeltaSec: number } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    const pending = pendingRef.current;
    if (!pending || !current) return;
    pendingRef.current = null;
    try {
      await api.post(`/progress/lessons/${current.lesson.id}`, {
        watchedSec: pending.watchedDeltaSec,
        lastPositionSec: pending.positionSec,
      });
    } catch {
      // bỏ qua; lần tick sau sẽ thử lại
    }
  }, [current]);

  const handleProgress = useCallback(
    (info: { positionSec: number; watchedDeltaSec: number }) => {
      const prev = pendingRef.current;
      pendingRef.current = {
        positionSec: info.positionSec,
        watchedDeltaSec: (prev?.watchedDeltaSec ?? 0) + info.watchedDeltaSec,
      };
      if (timerRef.current) return;
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        void flush();
      }, 10_000);
    },
    [flush],
  );

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    void flush();
  }, [flush]);

  if (loadError) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-20 text-center">
        <WarningCircle size={36} className="text-red-500" />
        <h1 className="text-lg font-semibold">Không tải được khóa học</h1>
        <p className="text-sm text-zinc-500">{loadError}</p>
        <Link
          href={`/courses/${courseSlug}`}
          className="mt-2 inline-flex h-10 items-center rounded-lg border border-zinc-200 px-4 text-sm dark:border-zinc-800"
        >
          Quay lại
        </Link>
      </div>
    );
  }
  if (!course) {
    return <LessonSkeleton />;
  }
  if (!current) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-sm">
        Bài học không tồn tại.{" "}
        <Link href={`/courses/${courseSlug}`} className="underline">
          Quay lại khóa
        </Link>
      </div>
    );
  }

  const completedIds = new Set(
    progress.filter((p) => p.isCompleted).map((p) => p.lessonId),
  );
  const completed = completedIds.size;
  const total = lessonsFlat.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="grid min-h-[calc(100vh-57px)] lg:grid-cols-[320px_1fr_340px]">
      {/* Sidebar */}
      <aside className="hidden border-r border-zinc-200 bg-white lg:flex lg:flex-col dark:border-zinc-800 dark:bg-zinc-950">
        <div className="border-b border-zinc-100 p-5 dark:border-zinc-900">
          <Link
            href={`/courses/${courseSlug}`}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <CaretLeft size={12} />
            Quay lại khóa
          </Link>
          <h2 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug">
            {course.title}
          </h2>
          <div className="mt-4 flex items-center gap-3">
            <ProgressRing pct={pct} />
            <div>
              <p className="text-xs text-zinc-500">Tiến độ</p>
              <p className="text-sm">
                <span className="tabular font-semibold">{completed}</span>
                <span className="tabular text-zinc-400">/{total}</span> bài
              </p>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          {course.chapters.map((ch, chIdx) => {
            const chDone = ch.lessons.filter((l) =>
              completedIds.has(l.id),
            ).length;
            return (
              <div key={ch.id} className="mb-4">
                <div className="mb-2 flex items-center justify-between px-3">
                  <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                    Chương {chIdx + 1}
                  </span>
                  <span className="tabular text-[11px] text-zinc-400">
                    {chDone}/{ch.lessons.length}
                  </span>
                </div>
                <p className="mb-2 px-3 text-sm font-medium">{ch.title}</p>
                <ul className="space-y-0.5">
                  {ch.lessons.map((l) => {
                    const active = l.slug === lessonSlug;
                    const done = completedIds.has(l.id);
                    return (
                      <li key={l.id}>
                        <Link
                          href={`/learn/${courseSlug}/${l.slug}`}
                          className={`flex items-start gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                            active
                              ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                              : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                          }`}
                        >
                          <span className="mt-0.5 shrink-0">
                            {done ? (
                              <CheckCircle
                                size={16}
                                weight="fill"
                                className={
                                  active ? "text-yellow-300" : "text-yellow-500"
                                }
                              />
                            ) : active ? (
                              <PlayCircle size={16} weight="fill" />
                            ) : (
                              <Circle
                                size={16}
                                className="text-zinc-300 dark:text-zinc-600"
                              />
                            )}
                          </span>
                          <span className="flex-1 leading-snug">{l.title}</span>
                          {l.videoDurMin != null && (
                            <span
                              className={`tabular shrink-0 text-[11px] ${
                                active
                                  ? "text-zinc-300"
                                  : "text-zinc-400"
                              }`}
                            >
                              {l.videoDurMin}m
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Video + meta */}
      <section className="flex flex-col bg-zinc-950">
        <div className="bg-black">
          <VideoPlayer
            lessonId={current.lesson.id}
            initialPositionSec={initialPosition}
            onProgress={handleProgress}
          />
        </div>
        <div className="bg-[var(--background)] p-6 sm:p-8">
          <div className="mx-auto max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span>{current.chapter.title}</span>
              <span aria-hidden>·</span>
              <span>
                Bài <span className="tabular">{currentIdx + 1}</span> /{" "}
                <span className="tabular">{total}</span>
              </span>
              {current.lesson.isFreePreview && (
                <Badge variant="yellow" className="ml-1">
                  Xem thử
                </Badge>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              {current.lesson.title}
            </h1>

            <div className="mt-8 flex items-center justify-between gap-4 border-t border-zinc-200 pt-6 dark:border-zinc-800">
              {prevLesson ? (
                <Link
                  href={`/learn/${courseSlug}/${prevLesson.lesson.slug}`}
                  className="group flex flex-1 min-w-0 items-center gap-3 rounded-lg p-3 -m-3 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  <CaretLeft
                    size={18}
                    className="shrink-0 text-zinc-400 transition-transform group-hover:-translate-x-0.5"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500">Bài trước</p>
                    <p className="truncate text-sm font-medium">
                      {prevLesson.lesson.title}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex-1" />
              )}
              {nextLesson ? (
                <Link
                  href={`/learn/${courseSlug}/${nextLesson.lesson.slug}`}
                  className="group flex flex-1 min-w-0 items-center justify-end gap-3 rounded-lg p-3 -m-3 text-right transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500">Bài tiếp theo</p>
                    <p className="truncate text-sm font-medium">
                      {nextLesson.lesson.title}
                    </p>
                  </div>
                  {nextLesson.lesson.isFreePreview ? null : (
                    <Lock size={12} className="shrink-0 text-zinc-400" />
                  )}
                  <CaretRight
                    size={18}
                    className="shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              ) : (
                <div className="flex-1" />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Notes panel */}
      <aside className="hidden border-l border-zinc-200 bg-white p-5 lg:flex lg:flex-col dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mb-3 flex items-center gap-2">
          <Notebook size={16} className="text-zinc-400" />
          <h2 className="text-sm font-semibold">Ghi chú của bạn</h2>
        </div>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ghi chú nhanh tại đây…"
          maxLength={2000}
          className="flex-1 min-h-[240px] resize-none"
        />
        <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
          <span>Tự động lưu sắp ra mắt</span>
          <span className="tabular">{note.length}/2000</span>
        </div>
      </aside>
    </div>
  );
}

function ProgressRing({ pct }: { pct: number }) {
  const r = 16;
  const c = 2 * Math.PI * r;
  const off = c - (pct / 100) * c;
  return (
    <div className="relative inline-flex h-10 w-10 items-center justify-center">
      <svg width="40" height="40" viewBox="0 0 40 40" className="-rotate-90">
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          className="text-zinc-200 dark:text-zinc-800"
        />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          className="text-yellow-500 transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="absolute tabular text-[10px] font-semibold">{pct}%</span>
    </div>
  );
}

function LessonSkeleton() {
  return (
    <div className="grid min-h-[calc(100vh-57px)] lg:grid-cols-[320px_1fr_340px]">
      <div className="hidden border-r border-zinc-200 p-5 lg:block dark:border-zinc-800">
        <div className="h-3 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-3 h-5 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-6 space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-8 w-full rounded bg-zinc-100 dark:bg-zinc-900"
            />
          ))}
        </div>
      </div>
      <div className="bg-zinc-950">
        <div className="aspect-video w-full animate-pulse bg-zinc-900" />
      </div>
      <div className="hidden border-l border-zinc-200 p-5 lg:block dark:border-zinc-800">
        <div className="h-4 w-32 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-4 h-60 w-full rounded bg-zinc-100 dark:bg-zinc-900" />
      </div>
    </div>
  );
}
