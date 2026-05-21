"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { api } from "@/lib/api-client";
import type { AdminChapter, AdminLessonSummary } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { useConfirm, useToast } from "@/components/admin/toast";

interface CourseFull {
  id: string;
  title: string;
  slug: string;
  chapters: AdminChapter[];
}

export default function ChaptersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [course, setCourse] = useState<CourseFull | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const toast = useToast();
  const confirm = useConfirm();

  const load = useCallback(() => {
    api
      .get<CourseFull>(`/admin/courses/${id}`)
      .then(setCourse)
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function addChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!newChapterTitle.trim()) return;
    try {
      await api.post(`/admin/courses/${id}/chapters`, {
        title: newChapterTitle.trim(),
        sortOrder: course?.chapters.length ?? 0,
      });
      setNewChapterTitle("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function deleteChapter(c: AdminChapter) {
    const ok = await confirm.ask({
      title: `Xóa chương "${c.title}"?`,
      message: "Tất cả bài học trong chương cũng bị xóa.",
      danger: true,
      confirmLabel: "Xóa",
    });
    if (!ok) return;
    try {
      await api.del(`/admin/chapters/${c.id}`);
      toast.success("Đã xóa chương");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function renameChapter(c: AdminChapter) {
    const next = window.prompt("Tên chương mới:", c.title);
    if (!next || next === c.title) return;
    try {
      await api.patch(`/admin/chapters/${c.id}`, { title: next });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function reorderChapters(items: AdminChapter[]) {
    setCourse((prev) => (prev ? { ...prev, chapters: items } : prev));
    try {
      await api.patch("/admin/chapters/reorder", {
        items: items.map((c, idx) => ({ id: c.id, sortOrder: idx })),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
      load();
    }
  }

  async function reorderLessons(chapterId: string, lessons: AdminLessonSummary[]) {
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            chapters: prev.chapters.map((c) =>
              c.id === chapterId ? { ...c, lessons } : c,
            ),
          }
        : prev,
    );
    try {
      await api.patch("/admin/lessons/reorder", {
        items: lessons.map((l, idx) => ({
          id: l.id,
          chapterId,
          sortOrder: idx,
        })),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
      load();
    }
  }

  return (
    <>
      <PageHeader
        title={course ? `Nội dung: ${course.title}` : "Đang tải…"}
        back={{ href: "/admin/courses", label: "Danh sách khóa học" }}
        actions={
          course && (
            <Link
              href={`/admin/courses/${course.id}`}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
            >
              Sửa thông tin
            </Link>
          )
        }
      />
      <div className="p-6 max-w-4xl">
        {error && <div className="text-red-600">{error}</div>}
        {!course && !error && <div>Đang tải…</div>}
        {course && (
          <>
            <form onSubmit={addChapter} className="mb-4 flex gap-2">
              <input
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="Tên chương mới…"
                className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:bg-zinc-900 dark:border-zinc-700"
              />
              <button
                type="submit"
                className="rounded-md bg-zinc-900 px-3 py-2 text-sm text-white dark:bg-white dark:text-zinc-900"
              >
                + Thêm chương
              </button>
            </form>

            <ChaptersList
              chapters={course.chapters}
              courseId={course.id}
              onChange={reorderChapters}
              onRename={renameChapter}
              onDelete={deleteChapter}
              onReload={load}
              onReorderLessons={reorderLessons}
            />
          </>
        )}
      </div>
    </>
  );
}

// -------------------- Chapters list --------------------

function ChaptersList({
  chapters,
  courseId,
  onChange,
  onRename,
  onDelete,
  onReload,
  onReorderLessons,
}: {
  chapters: AdminChapter[];
  courseId: string;
  onChange: (items: AdminChapter[]) => void;
  onRename: (c: AdminChapter) => void;
  onDelete: (c: AdminChapter) => void;
  onReload: () => void;
  onReorderLessons: (chapterId: string, lessons: AdminLessonSummary[]) => void;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = chapters.findIndex((c) => c.id === active.id);
    const newIndex = chapters.findIndex((c) => c.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    onChange(arrayMove(chapters, oldIndex, newIndex));
  }

  if (chapters.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center text-sm text-zinc-500">
        Chưa có chương nào. Thêm chương đầu tiên bên trên.
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={chapters.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-3">
          {chapters.map((c) => (
            <SortableChapterItem
              key={c.id}
              chapter={c}
              courseId={courseId}
              onRename={() => onRename(c)}
              onDelete={() => onDelete(c)}
              onReload={onReload}
              onReorderLessons={(items) => onReorderLessons(c.id, items)}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableChapterItem({
  chapter,
  courseId,
  onRename,
  onDelete,
  onReload,
  onReorderLessons,
}: {
  chapter: AdminChapter;
  courseId: string;
  onRename: () => void;
  onDelete: () => void;
  onReload: () => void;
  onReorderLessons: (lessons: AdminLessonSummary[]) => void;
}) {
  const sortable = useSortable({ id: chapter.id });
  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
    opacity: sortable.isDragging ? 0.7 : 1,
  };

  // dnd-kit returns plain callbacks/objects but the new react-hooks/refs rule
  // mistakes `.setNodeRef` / `.attributes` / `.listeners` for ref-value access.
  /* eslint-disable react-hooks/refs */
  return (
    <li
      ref={sortable.setNodeRef}
      style={style}
      className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-100 dark:border-zinc-800">
        <button
          type="button"
          {...sortable.attributes}
          {...sortable.listeners}
          className="cursor-grab text-zinc-400 px-1"
          aria-label="Kéo để sắp xếp"
        >
          ⋮⋮
        </button>
        <div className="flex-1 font-medium">{chapter.title}</div>
        <button onClick={onRename} className="text-xs text-zinc-600 hover:underline dark:text-zinc-300">
          Đổi tên
        </button>
        <button onClick={onDelete} className="text-xs text-red-600 hover:underline">
          Xóa
        </button>
      </div>
      <LessonsBlock
        chapter={chapter}
        courseId={courseId}
        onReload={onReload}
        onReorder={onReorderLessons}
      />
    </li>
  );
  /* eslint-enable react-hooks/refs */
}

// -------------------- Lessons inside a chapter --------------------

function LessonsBlock({
  chapter,
  courseId,
  onReload,
  onReorder,
}: {
  chapter: AdminChapter;
  courseId: string;
  onReload: () => void;
  onReorder: (lessons: AdminLessonSummary[]) => void;
}) {
  const lessons = chapter.lessons ?? [];
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const toast = useToast();
  const confirm = useConfirm();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  async function addLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newSlug.trim()) return;
    try {
      await api.post(`/admin/chapters/${chapter.id}/lessons`, {
        title: newTitle.trim(),
        slug: newSlug.trim(),
        type: "VIDEO",
        sortOrder: lessons.length,
      });
      setNewTitle("");
      setNewSlug("");
      onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  async function removeLesson(l: AdminLessonSummary) {
    const ok = await confirm.ask({
      title: `Xóa bài "${l.title}"?`,
      danger: true,
      confirmLabel: "Xóa",
    });
    if (!ok) return;
    try {
      await api.del(`/admin/lessons/${l.id}`);
      toast.success("Đã xóa bài");
      onReload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    }
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = lessons.findIndex((l) => l.id === active.id);
    const newIndex = lessons.findIndex((l) => l.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    onReorder(arrayMove(lessons, oldIndex, newIndex));
  }

  void courseId;

  return (
    <div className="px-3 py-2">
      {lessons.length === 0 ? (
        <div className="text-xs text-zinc-500 py-2 text-center">
          Chưa có bài học.
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={lessons.map((l) => l.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="space-y-1">
              {lessons.map((l) => (
                <SortableLessonItem
                  key={l.id}
                  lesson={l}
                  onDelete={() => removeLesson(l)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      <form onSubmit={addLesson} className="mt-2 grid grid-cols-[1fr_180px_auto] gap-2">
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Tên bài học…"
          className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:bg-zinc-900 dark:border-zinc-700"
        />
        <input
          value={newSlug}
          onChange={(e) => setNewSlug(e.target.value.toLowerCase())}
          placeholder="slug-bai-hoc"
          pattern="^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$"
          className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm font-mono dark:bg-zinc-900 dark:border-zinc-700"
        />
        <button
          type="submit"
          className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-700"
        >
          + Bài
        </button>
      </form>
    </div>
  );
}

function SortableLessonItem({
  lesson,
  onDelete,
}: {
  lesson: AdminLessonSummary;
  onDelete: () => void;
}) {
  const sortable = useSortable({ id: lesson.id });
  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
    opacity: sortable.isDragging ? 0.7 : 1,
  };

  return (
    <li
      // eslint-disable-next-line react-hooks/refs
      ref={sortable.setNodeRef}
      style={style}
      className="flex items-center gap-2 rounded-md bg-zinc-50 dark:bg-zinc-800/40 px-2 py-1.5 text-sm"
    >
      <button
        type="button"
        // eslint-disable-next-line react-hooks/refs
        {...sortable.attributes}
        // eslint-disable-next-line react-hooks/refs
        {...sortable.listeners}
        className="cursor-grab text-zinc-400"
        aria-label="Kéo để sắp xếp"
      >
        ⋮⋮
      </button>
      <span className="flex-1">
        <span className="text-xs text-zinc-500 mr-1">{lesson.type}</span>
        {lesson.title}
        {lesson.isFreePreview && (
          <span className="ml-2 text-xs text-emerald-700 dark:text-emerald-400">
            (preview)
          </span>
        )}
      </span>
      <Link
        href={`/admin/lessons/${lesson.id}`}
        className="text-xs text-zinc-600 hover:underline dark:text-zinc-300"
      >
        Sửa
      </Link>
      <button onClick={onDelete} className="text-xs text-red-600 hover:underline">
        Xóa
      </button>
    </li>
  );
}
