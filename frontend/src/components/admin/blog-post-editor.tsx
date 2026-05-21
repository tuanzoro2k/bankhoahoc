"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import type { AdminBlogPostDetail, Category } from "@/lib/types";
import { ImageUploader } from "./image-uploader";
import { useToast } from "./toast";

interface FormState {
  title: string;
  slug: string;
  excerpt: string;
  contentMd: string;
  coverUrl: string | null;
  categoryId: string;
  isPublished: boolean;
}

function toForm(p: AdminBlogPostDetail): FormState {
  return {
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt ?? "",
    contentMd: p.contentMd,
    coverUrl: p.coverUrl,
    categoryId: p.categoryId ?? "",
    isPublished: p.isPublished,
  };
}

const EMPTY: FormState = {
  title: "",
  slug: "",
  excerpt: "",
  contentMd: "",
  coverUrl: null,
  categoryId: "",
  isPublished: false,
};

export function BlogPostEditor({
  post,
}: {
  post: AdminBlogPostDetail | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(post ? toForm(post) : EMPTY);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ items: Category[] }>("/categories")
      .then((r) => setCategories(r.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, []);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function onTitleChange(v: string) {
    setForm((f) => {
      const autoSlug = !post && (f.slug === "" || f.slug === slugify(f.title));
      return {
        ...f,
        title: v,
        slug: autoSlug ? slugify(v) : f.slug,
      };
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title,
        slug: form.slug,
        excerpt: form.excerpt || undefined,
        contentMd: form.contentMd,
        coverUrl: form.coverUrl ?? undefined,
        categoryId: form.categoryId || undefined,
        isPublished: form.isPublished,
      };
      if (post) {
        await api.patch(`/admin/blog/${post.id}`, payload);
        toast.success("Đã lưu");
      } else {
        const created = await api.post<AdminBlogPostDetail>(
          "/admin/blog",
          payload,
        );
        toast.success("Đã tạo");
        router.push(`/admin/blog/${created.id}`);
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-6">
      <Field label="Tiêu đề" required>
        <input
          value={form.title}
          onChange={(e) => onTitleChange(e.target.value)}
          required
          className={INPUT}
        />
      </Field>

      <Field
        label="Slug (URL)"
        hint="Chỉ chữ thường, số, dấu gạch nối. Ví dụ: kien-thuc-facebook-ads"
        required
      >
        <input
          value={form.slug}
          onChange={(e) => set("slug", e.target.value)}
          required
          pattern="^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$"
          className={INPUT + " font-mono"}
        />
      </Field>

      <Field label="Tóm tắt (excerpt)" hint="Hiển thị trên card; max 500 ký tự">
        <textarea
          value={form.excerpt}
          onChange={(e) => set("excerpt", e.target.value)}
          rows={3}
          maxLength={500}
          className={INPUT}
        />
      </Field>

      <Field label="Nội dung (Markdown)" required>
        <textarea
          value={form.contentMd}
          onChange={(e) => set("contentMd", e.target.value)}
          required
          rows={18}
          placeholder={"# Tiêu đề\n\nNội dung bài viết viết bằng Markdown…"}
          className={INPUT + " font-mono text-xs leading-relaxed"}
        />
      </Field>

      <Field label="Danh mục">
        <select
          value={form.categoryId}
          onChange={(e) => set("categoryId", e.target.value)}
          className={INPUT}
        >
          <option value="">— Không phân loại —</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Ảnh bìa">
        <ImageUploader
          endpoint="/admin/uploads/blog-cover"
          value={form.coverUrl}
          onChange={(url) => set("coverUrl", url)}
          label="Tải ảnh bìa"
        />
      </Field>

      <Field label="Trạng thái">
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isPublished}
            onChange={(e) => set("isPublished", e.target.checked)}
          />
          Xuất bản ngay
        </label>
      </Field>

      {error && <div className="text-red-600 text-sm">{error}</div>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {saving ? "Đang lưu…" : post ? "Lưu thay đổi" : "Tạo bài viết"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
        >
          Hủy
        </button>
      </div>
    </form>
  );
}

const INPUT =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:bg-zinc-900 dark:border-zinc-700 dark:focus:border-white";

function Field({
  label,
  children,
  required,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label className="block">
      <div className="text-sm font-medium mb-1">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </div>
      {children}
      {hint && <div className="text-xs text-zinc-500 mt-1">{hint}</div>}
    </label>
  );
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
