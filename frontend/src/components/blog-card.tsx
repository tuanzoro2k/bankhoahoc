import Link from "next/link";
import type { BlogPostCardData } from "@/lib/types";

export function BlogCard({
  post,
  featured = false,
}: {
  post: BlogPostCardData;
  featured?: boolean;
}) {
  const date = post.publishedAt ?? post.createdAt;
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-200/70 transition-all duration-300 hover:-translate-y-1 hover:ring-zinc-300 hover:shadow-[0_16px_40px_-16px_rgba(24,24,27,0.12)] dark:bg-zinc-900 dark:ring-zinc-800 dark:hover:ring-zinc-700"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-900">
        {post.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverUrl}
            alt={post.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-300 dark:text-zinc-700">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 4h12l4 4v12H4z" />
              <path d="M16 4v4h4" />
            </svg>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {post.category && (
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
            {post.category.name}
          </span>
        )}
        <h3
          className={`font-semibold leading-snug line-clamp-2 ${
            featured ? "text-xl" : "text-[15px]"
          }`}
        >
          {post.title}
        </h3>
        {post.excerpt && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
            {post.excerpt}
          </p>
        )}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-500">
          <span>{post.author.fullName}</span>
          <time dateTime={date}>
            {new Date(date).toLocaleDateString("vi-VN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })}
          </time>
        </div>
      </div>
    </Link>
  );
}
