import Link from "next/link";
import type { CourseCardData } from "@/lib/types";
import { formatVnd } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export function CourseCard({
  course,
  featured = false,
}: {
  course: CourseCardData;
  featured?: boolean;
}) {
  const effective = course.discountVnd ?? course.priceVnd;
  const hasDiscount =
    course.discountVnd != null && course.discountVnd < course.priceVnd;
  const discountPct = hasDiscount
    ? Math.round((1 - (course.discountVnd as number) / course.priceVnd) * 100)
    : 0;

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-200/70 transition-all duration-300 hover:-translate-y-1 hover:ring-zinc-300 hover:shadow-[0_16px_40px_-16px_rgba(24,24,27,0.12)] dark:bg-zinc-900 dark:ring-zinc-800 dark:hover:ring-zinc-700"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-900">
        {course.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-300 dark:text-zinc-700">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M4 6h16v12H4z" />
              <path d="M10 10l4 2-4 2v-4z" />
            </svg>
          </div>
        )}
        {hasDiscount && (
          <div className="absolute top-3 right-3">
            <Badge
              variant="yellow"
              className="border border-yellow-300/60 shadow-sm"
            >
              -{discountPct}%
            </Badge>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
          {course.category.name}
        </span>
        <h3
          className={`font-semibold leading-snug line-clamp-2 ${
            featured ? "text-xl" : "text-[15px]"
          }`}
        >
          {course.title}
        </h3>
        {course.subtitle && !featured && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
            {course.subtitle}
          </p>
        )}
        <div className="mt-auto pt-3 flex items-baseline gap-2 border-t border-zinc-100 dark:border-zinc-800">
          <span className="tabular font-semibold text-zinc-950 dark:text-zinc-100">
            {formatVnd(effective)}
          </span>
          {hasDiscount && (
            <span className="tabular text-xs text-zinc-400 line-through">
              {formatVnd(course.priceVnd)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
