import { PageHeader } from "@/components/admin/page-header";
import { BlogPostEditor } from "@/components/admin/blog-post-editor";

export default function NewBlogPostPage() {
  return (
    <>
      <PageHeader
        title="Viết bài mới"
        back={{ href: "/admin/blog", label: "Danh sách bài viết" }}
      />
      <div className="p-6">
        <BlogPostEditor post={null} />
      </div>
    </>
  );
}
