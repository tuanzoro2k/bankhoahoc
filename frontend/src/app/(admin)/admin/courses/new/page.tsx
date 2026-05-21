import { PageHeader } from "@/components/admin/page-header";
import { CourseEditor } from "@/components/admin/course-editor";

export default function NewCoursePage() {
  return (
    <>
      <PageHeader
        title="Tạo khóa học mới"
        back={{ href: "/admin/courses", label: "Danh sách khóa học" }}
      />
      <div className="p-6">
        <CourseEditor course={null} />
      </div>
    </>
  );
}
