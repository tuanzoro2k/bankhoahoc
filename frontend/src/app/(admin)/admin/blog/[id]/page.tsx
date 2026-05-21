"use client";

import { use, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { AdminBlogPostDetail } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { BlogPostEditor } from "@/components/admin/blog-post-editor";

export default function EditBlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [post, setPost] = useState<AdminBlogPostDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AdminBlogPostDetail>(`/admin/blog/${id}`)
      .then(setPost)
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, [id]);

  return (
    <>
      <PageHeader
        title={post ? `Sửa: ${post.title}` : "Đang tải…"}
        back={{ href: "/admin/blog", label: "Danh sách bài viết" }}
      />
      <div className="p-6">
        {error && <div className="text-red-600">{error}</div>}
        {!post && !error && <div>Đang tải…</div>}
        {post && <BlogPostEditor post={post} />}
      </div>
    </>
  );
}
