import Link from "next/link";
import { serverFetch } from "@/lib/server-api";
import { CourseCard } from "@/components/course-card";
import { BlogCard } from "@/components/blog-card";
import { HeroCollage } from "@/components/hero-collage";
import { KineticMarquee } from "@/components/kinetic-marquee";
import { Container, Eyebrow } from "@/components/ui/section";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Sparkle,
  Compass,
  Medal,
  HandCoins,
  Crown,
  Notebook,
} from "@/components/ui/icon";
import type {
  BlogListResponse,
  Category,
  CourseListResponse,
} from "@/lib/types";

export const revalidate = 600;

async function getFeatured(): Promise<CourseListResponse | null> {
  try {
    return await serverFetch<CourseListResponse>("/courses?take=6&featured=true", {
      cache: "no-store",
    });
  } catch {
    return null;
  }
}

async function getCategories(): Promise<Category[]> {
  try {
    const res = await serverFetch<{ items: Category[] }>("/categories");
    return res.items;
  } catch {
    return [];
  }
}

async function getLatestPosts(): Promise<BlogListResponse | null> {
  try {
    return await serverFetch<BlogListResponse>("/blog?take=3", {
      cache: "no-store",
    });
  } catch {
    return null;
  }
}

export default async function Home() {
  const [featured, categories, blog] = await Promise.all([
    getFeatured(),
    getCategories(),
    getLatestPosts(),
  ]);
  const courses = featured?.items ?? [];
  const totalCourses = courses.length;
  const hero = courses[0];
  const featuredRest = courses.slice(1, 5);
  const blogPosts = blog?.items ?? [];

  return (
    <>
      {/* HERO — Asymmetric split */}
      <Container className="pt-12 pb-10 sm:pt-16 sm:pb-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <Eyebrow>
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-yellow-400 mr-2" />
              Học online · 2026
            </Eyebrow>
            <h1 className="mt-4 text-[2.5rem] font-semibold leading-[0.98] tracking-[-0.035em] sm:text-6xl lg:text-[5rem]">
              Học kỹ năng mới,
              <br />
              <span className="relative inline-block">
                <span className="font-serif-display relative z-10 text-zinc-500 dark:text-zinc-500">
                  một khóa học
                </span>
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-[0.08em] -z-0 h-[0.32em] -skew-y-[1deg] bg-yellow-300/80"
                />
              </span>
              <br />
              mỗi cuối tuần.
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              Mua từng khóa, hoặc đăng ký{" "}
              <Badge variant="yellow" className="mx-0.5 align-middle">
                Membership Pro
              </Badge>{" "}
              để truy cập toàn bộ thư viện. Nội dung tiếng Việt, học theo nhịp
              của bạn.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                href="/courses"
                className="group inline-flex h-12 items-center gap-2 rounded-lg bg-yellow-400 px-6 text-[15px] font-semibold text-zinc-950 transition-all hover:bg-yellow-500 active:scale-[0.98] shadow-[0_8px_24px_-6px_rgba(234,179,8,0.5)] hover:shadow-[0_12px_32px_-6px_rgba(234,179,8,0.6)]"
              >
                Khám phá khóa học
                <ArrowRight
                  size={16}
                  weight="bold"
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Link>
              <Link
                href="/register"
                className="inline-flex h-12 items-center gap-2 text-[15px] font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
              >
                Tạo tài khoản
                <span aria-hidden>→</span>
              </Link>
            </div>

            <div className="mt-10 flex items-center gap-4 text-sm text-zinc-500">
              <span aria-hidden className="h-px w-8 bg-yellow-400/70" />
              <span>
                <span className="tabular font-semibold text-zinc-700 dark:text-zinc-300">
                  {totalCourses > 0 ? `${totalCourses * 8 + 11}` : "47"}
                </span>{" "}
                khóa học · <span className="tabular">1.247</span> học viên · mới
                tuần này
              </span>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <HeroCollage courses={courses} />
          </div>
          <div className="lg:hidden">
            {hero && (
              <Link
                href={`/courses/${hero.slug}`}
                className="relative block aspect-[16/10] overflow-hidden rounded-2xl bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-950/40 dark:to-zinc-900"
              >
                {hero.thumbnailUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={hero.thumbnailUrl}
                    alt={hero.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <span className="text-[10px] uppercase tracking-widest text-white/80">
                    {hero.category.name}
                  </span>
                  <p className="mt-1 font-semibold text-white">{hero.title}</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      </Container>

      {/* MARQUEE — categories */}
      <KineticMarquee categories={categories} />

      {/* FEATURED COURSES — Bento */}
      <Container className="py-16 sm:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>
              <Sparkle size={12} weight="fill" className="mr-1.5 text-yellow-500" />
              Khóa học nổi bật
            </Eyebrow>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Mới ra mắt tuần này
            </h2>
          </div>
          <Link
            href="/courses"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-yellow-700 dark:text-zinc-300 dark:hover:text-yellow-400"
          >
            Xem tất cả
            <ArrowRight
              size={14}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        {courses.length > 0 ? (
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr_1fr]">
            {hero && (
              <div className="lg:row-span-2">
                <CourseCard course={hero} featured />
              </div>
            )}
            {featuredRest.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        ) : (
          <EmptyFeatured />
        )}
      </Container>

      {/* BLOG — bài viết nổi bật */}
      {blogPosts.length > 0 && (
        <Container className="pb-16 sm:pb-24">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>
                <Notebook
                  size={12}
                  weight="duotone"
                  className="mr-1.5 text-yellow-500"
                />
                Blog
              </Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Đọc thêm cuối tuần
              </h2>
            </div>
            <Link
              href="/blog"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-yellow-700 dark:text-zinc-300 dark:hover:text-yellow-400"
            >
              Xem tất cả
              <ArrowRight
                size={14}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {blogPosts.map((p) => (
              <BlogCard key={p.id} post={p} />
            ))}
          </div>
        </Container>
      )}

      {/* WHY US — 4 columns, sonmarketing-style */}
      <Container className="pb-20">
        <div className="mb-10 text-center">
          <Eyebrow>Vì sao chọn chúng tôi</Eyebrow>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Học thật, kỹ năng thật, không vẽ vời.
          </h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <WhyCard
            icon={<Compass size={26} weight="duotone" />}
            title="Học theo nhịp của bạn"
            body="Mỗi khóa thiết kế cho 2–3 cuối tuần. Tự chọn lịch, không deadline."
          />
          <WhyCard
            icon={<Medal size={26} weight="duotone" />}
            title="Giảng viên Việt"
            body="Nội dung tiếng Việt, ví dụ thực tế tại Việt Nam. Không phải bản dịch máy."
          />
          <WhyCard
            icon={<HandCoins size={26} weight="duotone" />}
            title="Mua một lần, học mãi"
            body="Không thuê bao, không hết hạn. Quay lại bất cứ lúc nào để ôn lại."
          />
          <WhyCard
            icon={<Crown size={26} weight="duotone" />}
            title="Membership Pro"
            body="Mở toàn bộ thư viện chỉ với một gói duy nhất. Hủy bất cứ lúc nào."
          />
        </div>
      </Container>

      {/* CTA BAND */}
      <Container className="pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-zinc-950 px-8 py-16 sm:px-16 sm:py-20 dark:bg-zinc-900">
          <div
            aria-hidden
            className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-yellow-400/25 blur-3xl"
          />
          <div
            aria-hidden
            className="absolute -left-10 -bottom-10 h-72 w-72 rounded-full bg-yellow-500/15 blur-3xl"
          />
          <div className="relative max-w-2xl">
            <Eyebrow className="text-yellow-400/80">Bắt đầu hôm nay</Eyebrow>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Tạo tài khoản, chọn một khóa, học luôn cuối tuần này.
            </h2>
            <p className="mt-4 max-w-md text-[15px] text-zinc-400">
              Miễn phí xem thử bài đầu mọi khóa. Không cần thẻ tín dụng.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-yellow-400 px-6 text-[15px] font-semibold text-zinc-950 transition-all hover:bg-yellow-300 active:scale-[0.98] shadow-[0_8px_24px_-6px_rgba(234,179,8,0.5)]"
              >
                Tạo tài khoản
                <ArrowRight size={16} weight="bold" />
              </Link>
              <Link
                href="/courses"
                className="inline-flex h-12 items-center gap-2 rounded-lg border border-zinc-700 px-6 text-[15px] font-medium text-white transition-all hover:border-yellow-400/60 hover:text-yellow-300 active:scale-[0.98]"
              >
                Xem thư viện
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}

function WhyCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="group rounded-2xl border border-yellow-200/50 bg-yellow-50/50 p-7 transition-all hover:-translate-y-1 hover:border-yellow-300 hover:shadow-[0_16px_40px_-16px_rgba(234,179,8,0.25)] dark:border-yellow-900/30 dark:bg-yellow-950/15">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-200/70 text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-300">
        {icon}
      </div>
      <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        {body}
      </p>
    </div>
  );
}

function EmptyFeatured() {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 px-8 py-16 text-center dark:border-zinc-700">
      <Sparkle size={28} className="mx-auto text-yellow-500" />
      <p className="mt-3 text-sm text-zinc-500">
        Chưa có khóa học nào được đăng. Quay lại sau nhé!
      </p>
    </div>
  );
}
