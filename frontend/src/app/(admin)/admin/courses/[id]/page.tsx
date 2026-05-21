"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { AdminCourseRow } from "@/lib/types";
import { PageHeader } from "@/components/admin/page-header";
import { CourseEditor } from "@/components/admin/course-editor";

export default function EditCoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [course, setCourse] = useState<AdminCourseRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<AdminCourseRow[]>("/admin/courses")
      .then((rows) => {
        const found = rows.find((r) => r.id === id);
        if (!found) setError("Không tìm thấy khóa học");
        else setCourse(found);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Lỗi"));
  }, [id]);

  return (
    <>
      <PageHeader
        title={course ? `Sửa: ${course.title}` : "Đang tải…"}
        back={{ href: "/admin/courses", label: "Danh sách khóa học" }}
        actions={
          course && (
            <Link
              href={`/admin/courses/${course.id}/chapters`}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
            >
              Quản lý chương / bài
            </Link>
          )
        }
      />
      <div className="p-6">
        {error && <div className="text-red-600">{error}</div>}
        {!course && !error && <div>Đang tải…</div>}
        {course && <CourseEditor course={course} />}
      </div>
    </>
  );
}
