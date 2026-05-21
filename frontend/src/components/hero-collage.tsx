"use client";

import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import type { CourseCardData } from "@/lib/types";

interface HeroCollageProps {
  courses: CourseCardData[];
}

export function HeroCollage({ courses }: HeroCollageProps) {
  // Mouse parallax
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 80, damping: 20 });
  const smy = useSpring(my, { stiffness: 80, damping: 20 });

  const r1x = useTransform(smx, (v) => v * 12);
  const r1y = useTransform(smy, (v) => v * 12);
  const r2x = useTransform(smx, (v) => v * -8);
  const r2y = useTransform(smy, (v) => v * -8);
  const r3x = useTransform(smx, (v) => v * 6);
  const r3y = useTransform(smy, (v) => v * 6);

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mx.set(px);
    my.set(py);
  }
  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  const [a, b, c, d] = padCourses(courses, 4);

  return (
    <div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative aspect-[4/5] w-full select-none [perspective:1000px]"
    >
      <motion.div
        style={{ x: r1x, y: r1y }}
        className="absolute left-0 top-0 h-[62%] w-[58%] -rotate-[3deg] overflow-hidden rounded-2xl bg-gradient-to-br from-yellow-50 to-yellow-100 shadow-[0_24px_60px_-20px_rgba(24,24,27,0.25)] ring-1 ring-yellow-200/40 dark:from-yellow-950/40 dark:to-zinc-900"
      >
        <CollageTile course={a} large />
        {/* Stamp sticker */}
        <span
          aria-hidden
          className="pointer-events-none absolute left-3 top-3 z-10 inline-flex h-14 w-14 -rotate-[8deg] items-center justify-center rounded-full bg-yellow-400 text-center text-[10px] font-bold uppercase leading-tight tracking-wider text-zinc-950 shadow-[0_6px_16px_-4px_rgba(234,179,8,0.5)] ring-2 ring-zinc-950/10"
        >
          Mới
          <br />
          2026
        </span>
      </motion.div>

      <motion.div
        style={{ x: r2x, y: r2y }}
        className="absolute right-0 top-[12%] h-[42%] w-[46%] rotate-[5deg] overflow-hidden rounded-2xl bg-gradient-to-br from-amber-100 to-amber-200 shadow-[0_24px_60px_-20px_rgba(234,179,8,0.3)] ring-1 ring-amber-200/40 dark:from-amber-950/40 dark:to-amber-900/40"
      >
        <CollageTile course={b} />
      </motion.div>

      <motion.div
        style={{ x: r3x, y: r3y }}
        className="absolute left-[14%] bottom-0 h-[40%] w-[40%] -rotate-[6deg] overflow-hidden rounded-2xl bg-gradient-to-br from-orange-50 to-amber-100 shadow-[0_24px_60px_-20px_rgba(24,24,27,0.25)] ring-1 ring-orange-100/60 dark:from-zinc-800 dark:to-amber-950/40"
      >
        <CollageTile course={c} />
      </motion.div>

      <motion.div
        style={{ x: r2x, y: r1y }}
        className="absolute right-[4%] bottom-[6%] h-[34%] w-[36%] rotate-[3deg] overflow-hidden rounded-2xl bg-gradient-to-br from-yellow-100 to-amber-200 shadow-[0_24px_60px_-20px_rgba(234,179,8,0.25)] ring-1 ring-yellow-200/40 dark:from-yellow-950/40 dark:to-amber-900/40"
      >
        <CollageTile course={d} />
      </motion.div>
    </div>
  );
}

function CollageTile({
  course,
  large = false,
}: {
  course: CourseCardData | null;
  large?: boolean;
}) {
  if (!course) {
    return (
      <div className="flex h-full w-full items-center justify-center text-zinc-400">
        <span className="text-xs uppercase tracking-widest">khóa học</span>
      </div>
    );
  }
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group relative flex h-full w-full flex-col justify-end p-3 sm:p-4"
    >
      {course.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={course.thumbnailUrl}
          alt={course.title}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/20 to-transparent" />
      <div className="relative">
        <span className="inline-block rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-widest text-white/90 backdrop-blur-sm">
          {course.category.name}
        </span>
        <p
          className={`mt-1.5 font-semibold text-white drop-shadow ${
            large ? "text-sm sm:text-base" : "text-xs sm:text-sm"
          } line-clamp-2`}
        >
          {course.title}
        </p>
      </div>
    </Link>
  );
}

function padCourses(arr: CourseCardData[], n: number): (CourseCardData | null)[] {
  const out: (CourseCardData | null)[] = [];
  for (let i = 0; i < n; i++) out.push(arr[i] ?? null);
  return out;
}
