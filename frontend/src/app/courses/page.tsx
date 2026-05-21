import Link from "next/link";
import { serverFetch } from "@/lib/server-api";
import { CourseCard } from "@/components/course-card";
import { Container, Eyebrow } from "@/components/ui/section";
import { MagnifyingGlass, Sparkle, ArrowRight } from "@/components/ui/icon";
import type { Category, CourseListResponse } from "@/lib/types";

interface PageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
    cursor?: string;
  }>;
}

async function getCategories(): Promise<Category[]> {
  try {
    const res = await serverFetch<{ items: Category[] }>("/categories");
    return res.items;
  } catch {
    return [];
  }
}

async function getCourses(qs: URLSearchParams): Promise<CourseListResponse> {
  try {
    return await serverFetch<CourseListResponse>(`/courses?${qs.toString()}`);
  } catch {
    return { items: [], nextCursor: null };
  }
}

export default async function CoursesPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  if (sp.category) qs.set("category", sp.category);
  if (sp.q) qs.set("q", sp.q);
  if (sp.cursor) qs.set("cursor", sp.cursor);
  qs.set("take", "12");

  const [categories, list] = await Promise.all([getCategories(), getCourses(qs)]);
  const activeCategory = categories.find((c) => c.slug === sp.category);

  return (
    <>
      <Container className="pt-12 pb-8 sm:pt-16">
        <Eyebrow>Thư viện · {list.items.length}+ khóa học</Eyebrow>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
          {activeCategory
            ? activeCategory.name
            : sp.q
            ? `Kết quả cho "${sp.q}"`
            : "Tất cả khóa học"}
        </h1>
        <p className="mt-3 max-w-xl text-[15px] text-zinc-600 dark:text-zinc-400">
          Chọn chủ đề bạn quan tâm. Mỗi khóa được thiết kế gọn gàng để học xong
          trong vài cuối tuần.
        </p>
      </Container>

      {/* Sticky filter bar */}
      <div className="sticky top-[57px] z-20 border-b border-zinc-200/70 bg-[var(--background)]/85 backdrop-blur-md dark:border-zinc-800/70">
        <Container className="py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form className="relative flex-1 max-w-md">
              <MagnifyingGlass
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                name="q"
                defaultValue={sp.q ?? ""}
                placeholder="Tìm khóa học, chủ đề…"
                className="h-10 w-full rounded-full border border-zinc-200 bg-white pl-10 pr-4 text-sm outline-none transition-[border-color,box-shadow] focus:border-zinc-950 focus:ring-2 focus:ring-yellow-400/30 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-zinc-100"
              />
              {sp.category && (
                <input type="hidden" name="category" value={sp.category} />
              )}
            </form>

            <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
              <div className="flex w-max items-center gap-2">
                <CategoryChip
                  active={!sp.category}
                  href={{ pathname: "/courses", query: sp.q ? { q: sp.q } : {} }}
                  label="Tất cả"
                />
                {categories.map((c) => (
                  <CategoryChip
                    key={c.id}
                    active={sp.category === c.slug}
                    href={{
                      pathname: "/courses",
                      query: { category: c.slug, ...(sp.q ? { q: sp.q } : {}) },
                    }}
                    label={c.name}
                  />
                ))}
              </div>
            </div>
          </div>
        </Container>
      </div>

      <Container className="py-12">
        {list.items.length === 0 ? (
          <EmptyResults hasFilter={!!sp.category || !!sp.q} />
        ) : (
          <>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {list.items.map((c) => (
                <CourseCard key={c.id} course={c} />
              ))}
            </div>
            {list.nextCursor && (
              <div className="mt-14 flex justify-center">
                <Link
                  href={{
                    pathname: "/courses",
                    query: {
                      ...(sp.category ? { category: sp.category } : {}),
                      ...(sp.q ? { q: sp.q } : {}),
                      cursor: list.nextCursor,
                    },
                  }}
                  className="group inline-flex h-11 items-center gap-2 rounded-full border border-zinc-300 bg-white px-6 text-sm font-medium transition-all hover:border-zinc-950 hover:shadow-sm active:scale-[0.98] dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-100"
                >
                  Tải thêm
                  <ArrowRight
                    size={14}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            )}
          </>
        )}
      </Container>
    </>
  );
}

function CategoryChip({
  active,
  href,
  label,
}: {
  active: boolean;
  href: Parameters<typeof Link>[0]["href"];
  label: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex h-9 shrink-0 items-center rounded-full px-4 text-sm transition-all ${
        active
          ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
          : "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white"
      }`}
    >
      {label}
    </Link>
  );
}

function EmptyResults({ hasFilter }: { hasFilter: boolean }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300">
        <Sparkle size={22} weight="duotone" />
      </div>
      <h2 className="mt-5 text-xl font-semibold">Không tìm thấy khóa học</h2>
      <p className="mt-2 text-sm text-zinc-500">
        {hasFilter
          ? "Thử bỏ bộ lọc hoặc tìm với từ khóa khác."
          : "Chưa có khóa học nào được đăng. Quay lại sau nhé."}
      </p>
      {hasFilter && (
        <Link
          href="/courses"
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-zinc-950 px-5 text-sm font-medium text-white active:scale-[0.98] dark:bg-white dark:text-zinc-950"
        >
          Xem tất cả khóa học
        </Link>
      )}
    </div>
  );
}
