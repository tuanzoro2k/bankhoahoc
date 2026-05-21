"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import type { AdminCourseRow, Category } from "@/lib/types";
import { ImageUploader } from "./image-uploader";
import { useToast } from "./toast";

interface FormState {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  priceVnd: string;
  discountVnd: string;
  categoryId: string;
  thumbnailUrl: string | null;
  level: string;
  isFreePreview: boolean;
}

function toForm(c: AdminCourseRow): FormState {
  return {
    title: c.title,
    slug: c.slug,
    subtitle: c.subtitle ?? "",
    description: c.description,
    priceVnd: String(c.priceVnd),
    discountVnd: c.discountVnd != null ? String(c.discountVnd) : "",
    categoryId: c.categoryId,
    thumbnailUrl: c.thumbnailUrl,
    level: c.level ?? "",
    isFreePreview: c.isFreePreview,
  };
}

const EMPTY: FormState = {
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  priceVnd: "0",
  discountVnd: "",
  categoryId: "",
  thumbnailUrl: null,
  level: "",
  isFreePreview: false,
};

export function CourseEditor({
  course,
}: {
  course: AdminCourseRow | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(course ? toForm(course) : EMPTY);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ items: Category[] }>("/categories")
      .then((r) => {
        setCategories(r.items);
        if (!course && r.items.length > 0) {
          setForm((f) => (f.categoryId ? f : { ...f, categoryId: r.items[0].id }));
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, [course]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // Auto-generate slug từ title khi tạo mới và slug chưa được sửa thủ công.
  function onTitleChange(v: string) {
    setForm((f) => {
      const autoSlug = !course && (f.slug === "" || f.slug === slugify(f.title));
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
        subtitle: form.subtitle || undefined,
        description: form.description,
        priceVnd: Number.parseInt(form.priceVnd, 10) || 0,
        discountVnd: form.discountVnd
          ? Number.parseInt(form.discountVnd, 10)
          : undefined,
        categoryId: form.categoryId,
        thumbnailUrl: form.thumbnailUrl ?? undefined,
        level: form.level || undefined,
        isFreePreview: form.isFreePreview,
      };
      if (course) {
        await api.patch(`/admin/courses/${course.id}`, payload);
        toast.success("Đã lưu");
      } else {
        const created = await api.post<AdminCourseRow>("/admin/courses", payload);
        toast.success("Đã tạo");
        router.push(`/admin/courses/${created.id}`);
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
        hint="Chỉ chữ thường, số, dấu gạch nối. Ví dụ: lap-trinh-react"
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

      <Field label="Mô tả ngắn (subtitle)">
        <input
          value={form.subtitle}
          onChange={(e) => set("subtitle", e.target.value)}
          className={INPUT}
        />
      </Field>

      <Field label="Mô tả chi tiết (Markdown)" required>
        <textarea
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          required
          rows={10}
          className={INPUT + " font-mono text-xs leading-relaxed"}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Giá (VND)" required>
          <input
            type="number"
            min={0}
            value={form.priceVnd}
            onChange={(e) => set("priceVnd", e.target.value)}
            required
            className={INPUT}
          />
        </Field>
        <Field label="Giá khuyến mãi (VND)" hint="Để trống nếu không có">
          <input
            type="number"
            min={0}
            value={form.discountVnd}
            onChange={(e) => set("discountVnd", e.target.value)}
            className={INPUT}
          />
        </Field>
      </div>

      <Field label="Danh mục" required>
        <select
          value={form.categoryId}
          onChange={(e) => set("categoryId", e.target.value)}
          required
          className={INPUT}
        >
          <option value="">— Chọn —</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Cấp độ (tùy chọn)">
        <input
          value={form.level}
          onChange={(e) => set("level", e.target.value)}
          placeholder="Cơ bản / Trung cấp / Nâng cao"
          className={INPUT}
        />
      </Field>

      <Field label="Ảnh thumbnail">
        <ImageUploader
          endpoint="/admin/uploads/thumbnail"
          value={form.thumbnailUrl}
          onChange={(url) => set("thumbnailUrl", url)}
          label="Tải thumbnail"
        />
      </Field>

      <Field label="Tùy chọn">
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isFreePreview}
            onChange={(e) => set("isFreePreview", e.target.checked)}
          />
          Cho phép xem preview free (bài đầu tiên)
        </label>
      </Field>

      {error && <div className="text-red-600 text-sm">{error}</div>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {saving ? "Đang lưu…" : course ? "Lưu thay đổi" : "Tạo khóa học"}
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
    .slice(0, 80);
}
