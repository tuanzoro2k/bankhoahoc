import Link from "next/link";
import { notFound } from "next/navigation";
import { serverFetch } from "@/lib/server-api";
import { Container, Eyebrow } from "@/components/ui/section";
import { Markdown } from "@/components/markdown";
import { ArrowRight, CaretLeft } from "@/components/ui/icon";
import type { BlogPostDetail } from "@/lib/types";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getPost(slug: string): Promise<BlogPostDetail | null> {
  try {
    return await serverFetch<BlogPostDetail>(`/blog/${slug}`);
  } catch {
    return null;
  }
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const date = post.publishedAt ?? post.createdAt;

  return (
    <article>
      <Container className="pt-10 pb-6 max-w-3xl">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
        >
          <CaretLeft size={14} />
          Quay lại Blog
        </Link>
        {post.category && (
          <div className="mt-6">
            <Eyebrow>{post.category.name}</Eyebrow>
          </div>
        )}
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
          {post.title}
        </h1>
        {post.excerpt && (
          <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
            {post.excerpt}
          </p>
        )}
        <div className="mt-6 flex items-center gap-3 text-sm text-zinc-500">
          <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 text-xs font-semibold text-zinc-950">
            {initials(post.author.fullName)}
          </div>
          <div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">
              {post.author.fullName}
            </div>
            <time dateTime={date}>
              {new Date(date).toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </time>
          </div>
        </div>
      </Container>

      {post.coverUrl && (
        <Container className="pb-6 max-w-4xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverUrl}
            alt={post.title}
            className="aspect-[16/9] w-full rounded-2xl object-cover"
          />
        </Container>
      )}

      <Container className="pb-16 max-w-3xl">
        <Markdown>{post.contentMd}</Markdown>

        <div className="mt-16 border-t border-zinc-200 pt-8 dark:border-zinc-800">
          <Link
            href="/blog"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-yellow-700 dark:text-zinc-300 dark:hover:text-yellow-400"
          >
            Xem thêm bài viết khác
            <ArrowRight
              size={14}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </Container>
    </article>
  );
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((s) => s[0])
    .slice(-2)
    .join("")
    .toUpperCase();
}
