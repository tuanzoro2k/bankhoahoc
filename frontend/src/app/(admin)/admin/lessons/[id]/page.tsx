"use client";

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, uploadFile } from "@/lib/api-client";
import type { AdminLessonDetail, UploadResponse } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { useToast } from "@/components/admin/toast";

export default function LessonEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const videoRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);

  const [lesson, setLesson] = useState<AdminLessonDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState<"VIDEO" | "TEXT" | "QUIZ">("VIDEO");
  const [contentMd, setContentMd] = useState("");
  const [videoKey, setVideoKey] = useState<string | null>(null);
  const [videoDurMin, setVideoDurMin] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [isFreePreview, setIsFreePreview] = useState(false);

  useEffect(() => {
    api
      .get<AdminLessonDetail>(`/admin/lessons/${id}`)
      .then((l) => {
        setLesson(l);
        setTitle(l.title);
        setSlug(l.slug);
        setType(l.type);
        setContentMd(l.contentMd ?? "");
        setVideoKey(l.videoKey);
        setVideoDurMin(l.videoDurMin != null ? String(l.videoDurMin) : "");
        setAttachmentUrl(l.attachmentUrl);
        setIsFreePreview(l.isFreePreview);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, [id]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/admin/lessons/${id}`, {
        title,
        slug,
        type,
        contentMd: contentMd || undefined,
        videoKey: videoKey || undefined,
        videoDurMin: videoDurMin ? Number.parseInt(videoDurMin, 10) : undefined,
        attachmentUrl: attachmentUrl || undefined,
        isFreePreview,
      });
      toast.success("Đã lưu");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setSaving(false);
    }
  }

  async function onUploadVideo(file: File) {
    if (file.size > 500 * 1024 * 1024) {
      toast.error("Video quá lớn (max 500MB)");
      return;
    }
    setUploadingVideo(true);
    try {
      const res = await uploadFile<UploadResponse>(
        "/admin/uploads/lesson-video",
        file,
      );
      setVideoKey(res.key);
      toast.success("Upload video xong — nhớ bấm Lưu để gắn vào bài");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload thất bại");
    } finally {
      setUploadingVideo(false);
      if (videoRef.current) videoRef.current.value = "";
    }
  }

  async function onUploadDoc(file: File) {
    if (file.size > 50 * 1024 * 1024) {
      toast.error("File quá lớn (max 50MB)");
      return;
    }
    setUploadingDoc(true);
    try {
      const res = await uploadFile<UploadResponse>(
        "/admin/uploads/lesson-doc",
        file,
      );
      setAttachmentUrl(res.url);
      toast.success("Upload tài liệu xong");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload thất bại");
    } finally {
      setUploadingDoc(false);
      if (docRef.current) docRef.current.value = "";
    }
  }

  return (
    <>
      <PageHeader
        title={lesson ? `Sửa bài: ${lesson.title}` : "Đang tải…"}
        back={
          lesson
            ? {
                href: `/admin/courses/${lesson.chapter.courseId}/chapters`,
                label: "Quay lại danh sách bài",
              }
            : undefined
        }
        actions={
          lesson && (
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
            >
              Đóng
            </button>
          )
        }
      />
      <div className="p-6 max-w-3xl">
        {error && <div className="text-red-600">{error}</div>}
        {!lesson && !error && <div>Đang tải…</div>}
        {lesson && (
          <form onSubmit={onSave} className="space-y-5">
            <Field label="Tiêu đề" required>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className={INPUT}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Slug" required>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  required
                  pattern="^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$"
                  className={INPUT + " font-mono"}
                />
              </Field>
              <Field label="Loại bài">
                <select
                  value={type}
                  onChange={(e) =>
                    setType(e.target.value as "VIDEO" | "TEXT" | "QUIZ")
                  }
                  className={INPUT}
                >
                  <option value="VIDEO">Video</option>
                  <option value="TEXT">Text</option>
                  <option value="QUIZ">Quiz</option>
                </select>
              </Field>
            </div>

            {type === "VIDEO" && (
              <Field label="Video">
                <div className="flex items-center gap-3">
                  <div className="text-xs text-zinc-500 font-mono break-all flex-1">
                    {videoKey ? `Key: ${videoKey}` : "Chưa có video"}
                  </div>
                  <button
                    type="button"
                    onClick={() => videoRef.current?.click()}
                    disabled={uploadingVideo}
                    className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    {uploadingVideo ? "Đang tải…" : videoKey ? "Thay video" : "Tải video"}
                  </button>
                </div>
                <input
                  ref={videoRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onUploadVideo(f);
                  }}
                />
                <div className="mt-2">
                  <input
                    type="number"
                    min={0}
                    value={videoDurMin}
                    onChange={(e) => setVideoDurMin(e.target.value)}
                    placeholder="Thời lượng (phút)"
                    className={INPUT}
                  />
                </div>
              </Field>
            )}

            {(type === "TEXT" || type === "QUIZ") && (
              <Field label="Nội dung (Markdown)">
                <textarea
                  value={contentMd}
                  onChange={(e) => setContentMd(e.target.value)}
                  rows={10}
                  className={INPUT + " font-mono text-xs leading-relaxed"}
                />
              </Field>
            )}

            <Field label="Tài liệu đính kèm">
              <div className="flex items-center gap-3">
                {attachmentUrl ? (
                  <a
                    href={attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-blue-600 hover:underline break-all flex-1"
                  >
                    {attachmentUrl}
                  </a>
                ) : (
                  <div className="text-xs text-zinc-500 flex-1">Chưa có tài liệu</div>
                )}
                <button
                  type="button"
                  onClick={() => docRef.current?.click()}
                  disabled={uploadingDoc}
                  className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 disabled:opacity-50 whitespace-nowrap"
                >
                  {uploadingDoc ? "Đang tải…" : "Tải PDF/DOCX"}
                </button>
                {attachmentUrl && (
                  <button
                    type="button"
                    onClick={() => setAttachmentUrl(null)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Xóa
                  </button>
                )}
              </div>
              <input
                ref={docRef}
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onUploadDoc(f);
                }}
              />
            </Field>

            <Field label="Tùy chọn">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={isFreePreview}
                  onChange={(e) => setIsFreePreview(e.target.checked)}
                />
                Cho phép xem miễn phí (preview)
              </label>
            </Field>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
              >
                {saving ? "Đang lưu…" : "Lưu thay đổi"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

const INPUT =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:bg-zinc-900 dark:border-zinc-700 dark:focus:border-white";

function Field({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="block">
      <div className="text-sm font-medium mb-1">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </div>
      {children}
    </label>
  );
}
