import Link from "next/link";
import { notFound } from "next/navigation";
import { serverFetch } from "@/lib/server-api";
import type { CourseDetail } from "@/lib/types";
import { formatDuration, formatVnd } from "@/lib/format";
import { ChapterAccordion } from "@/components/accordion";
import { Container, Eyebrow } from "@/components/ui/section";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Check,
  Play,
  Clock,
  GraduationCap,
  Books,
  ChartLineUp,
} from "@/components/ui/icon";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 600;

async function getCourse(slug: string): Promise<CourseDetail | null> {
  try {
    return await serverFetch<CourseDetail>(`/courses/${slug}`);
  } catch {
    return null;
  }
}

export default async function CourseDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) notFound();

  const effective = course.discountVnd ?? course.priceVnd;
  const hasDiscount =
    course.discountVnd != null && course.discountVnd < course.priceVnd;
  const discountPct = hasDiscount
    ? Math.round((1 - (course.discountVnd as number) / course.priceVnd) * 100)
    : 0;

  const previewLesson = course.chapters
    .flatMap((ch) => ch.lessons.map((l) => ({ ch, l })))
    .find(({ l }) => l.isFreePreview);

  const lessonCount = course.chapters.reduce(
    (sum, ch) => sum + ch.lessons.length,
    0,
  );

  return (
    <>
      {/* HERO with blurred bg from thumbnail */}
      <div className="relative overflow-hidden border-b border-zinc-200/70 dark:border-zinc-800/70">
        {course.thumbnailUrl && (
          <div className="pointer-events-none absolute inset-0 opacity-20 dark:opacity-15">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={course.thumbnailUrl}
              alt=""
              aria-hidden
              className="h-full w-full scale-125 object-cover blur-3xl"
            />
          </div>
        )}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-transparent via-[var(--background)]/30 to-[var(--background)]"
        />
        <Container className="relative pt-12 pb-16 sm:pt-16">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Link href="/courses" className="hover:text-zinc-900 dark:hover:text-zinc-100">
              Khóa học
            </Link>
            <span aria-hidden>/</span>
            <Link
              href={`/courses?category=${course.category.slug}`}
              className="hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              {course.category.name}
            </Link>
          </div>

          <div className="mt-4 max-w-3xl">
            <Eyebrow>{course.category.name}</Eyebrow>
            <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
              {course.title}
            </h1>
            {course.subtitle && (
              <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
                {course.subtitle}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Books size={14} className="text-zinc-400" />
                <span className="tabular">{course.chapters.length}</span> chương
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap size={14} className="text-zinc-400" />
                <span className="tabular">{lessonCount}</span> bài
              </span>
              {course.durationMin > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} className="text-zinc-400" />
                  {formatDuration(course.durationMin)}
                </span>
              )}
              {course.level && (
                <span className="inline-flex items-center gap-1.5">
                  <ChartLineUp size={14} className="text-zinc-400" />
                  {course.level}
                </span>
              )}
            </div>
          </div>
        </Container>
      </div>

      <Container className="py-12">
        <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-14">
          <article className="min-w-0">
            <section>
              <h2 className="mb-4 text-xl font-semibold tracking-tight">
                Giới thiệu
              </h2>
              <div className="prose prose-zinc dark:prose-invert max-w-none whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                {course.description || (
                  <span className="text-zinc-500">
                    Mô tả khóa học đang được cập nhật.
                  </span>
                )}
              </div>
            </section>

            <section className="mt-12">
              <div className="mb-5 flex items-end justify-between">
                <h2 className="text-xl font-semibold tracking-tight">
                  Nội dung khóa học
                </h2>
                <span className="text-xs text-zinc-500">
                  <span className="tabular">{course.chapters.length}</span>{" "}
                  chương · <span className="tabular">{lessonCount}</span> bài
                </span>
              </div>
              <ChapterAccordion
                chapters={course.chapters}
                courseSlug={course.slug}
              />
            </section>
          </article>

          {/* Sticky pricing card (desktop) */}
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <div className="rounded-2xl border border-zinc-200/70 bg-white p-7 shadow-[0_8px_24px_-12px_rgba(24,24,27,0.08)] dark:border-zinc-800/70 dark:bg-zinc-900">
                <div className="flex items-baseline gap-2.5">
                  <span className="tabular text-3xl font-semibold">
                    {formatVnd(effective)}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="tabular text-sm text-zinc-400 line-through">
                        {formatVnd(course.priceVnd)}
                      </span>
                      <Badge variant="yellow">-{discountPct}%</Badge>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-zinc-500">
                  Học mãi mãi · không phí ẩn
                </p>

                <Link
                  href={`/checkout?course=${course.slug}`}
                  className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-yellow-400 text-[15px] font-semibold text-zinc-950 transition-all hover:bg-yellow-500 active:scale-[0.98] shadow-[0_8px_24px_-6px_rgba(234,179,8,0.5)] hover:shadow-[0_12px_32px_-6px_rgba(234,179,8,0.6)]"
                >
                  Mua khóa học
                  <ArrowRight size={16} />
                </Link>

                {previewLesson && (
                  <Link
                    href={`/learn/${course.slug}/${previewLesson.l.slug}`}
                    className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 text-sm font-medium transition-all hover:border-zinc-400 hover:bg-zinc-50 active:scale-[0.98] dark:border-zinc-800 dark:hover:bg-zinc-800"
                  >
                    <Play size={14} weight="fill" />
                    Xem thử bài đầu
                  </Link>
                )}

                <ul className="mt-7 space-y-2.5 border-t border-zinc-100 pt-6 text-sm dark:border-zinc-800">
                  <TrustItem>Học mãi mãi, không hết hạn</TrustItem>
                  <TrustItem>Cập nhật miễn phí khi có bài mới</TrustItem>
                  <TrustItem>Hỗ trợ qua email trong 30 ngày</TrustItem>
                  <TrustItem>Hoàn tiền trong 7 ngày nếu không hài lòng</TrustItem>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </Container>

      {/* Mobile sticky bottom-sheet pricing */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="tabular text-lg font-semibold">
                {formatVnd(effective)}
              </span>
              {hasDiscount && (
                <span className="tabular text-xs text-zinc-400 line-through">
                  {formatVnd(course.priceVnd)}
                </span>
              )}
            </div>
            {hasDiscount && (
              <p className="text-[11px] font-medium text-yellow-700 dark:text-yellow-400">
                Tiết kiệm {discountPct}%
              </p>
            )}
          </div>
          <Link
            href={`/checkout?course=${course.slug}`}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-yellow-400 px-5 text-sm font-semibold text-zinc-950 active:scale-[0.98] shadow-[0_6px_20px_-6px_rgba(234,179,8,0.5)]"
          >
            Mua ngay
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
      <div aria-hidden className="h-20 lg:hidden" />
    </>
  );
}

function TrustItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-zinc-700 dark:text-zinc-300">
      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300">
        <Check size={10} weight="bold" />
      </span>
      <span>{children}</span>
    </li>
  );
}
