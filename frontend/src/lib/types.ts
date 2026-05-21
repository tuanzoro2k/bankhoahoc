export type Role = "USER" | "ADMIN";

export interface PublicUser {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  role: Role;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  iconUrl: string | null;
  sortOrder: number;
}

export interface CourseCardData {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  thumbnailUrl: string | null;
  priceVnd: number;
  discountVnd: number | null;
  durationMin: number;
  level: string | null;
  publishedAt: string | null;
  category: { id: string; slug: string; name: string };
}

export interface CourseListResponse {
  items: CourseCardData[];
  nextCursor: string | null;
}

export interface LessonSummary {
  id: string;
  slug: string;
  title: string;
  type: "VIDEO" | "TEXT" | "QUIZ";
  videoDurMin: number | null;
  isFreePreview: boolean;
  sortOrder: number;
}

export interface ChapterDetail {
  id: string;
  title: string;
  sortOrder: number;
  lessons: LessonSummary[];
}

export interface CourseDetail extends CourseCardData {
  description: string;
  isFreePreview: boolean;
  chapters: ChapterDetail[];
}

export interface ProgressRow {
  lessonId: string;
  watchedSec: number;
  lastPositionSec: number;
  isCompleted: boolean;
  updatedAt: string;
}

// ============ ADMIN ============

export interface AdminCourseRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  thumbnailUrl: string | null;
  priceVnd: number;
  discountVnd: number | null;
  durationMin: number;
  level: string | null;
  isPublished: boolean;
  isFreePreview: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  categoryId: string;
  category: { id: string; slug: string; name: string };
}

export interface AdminChapter {
  id: string;
  courseId: string;
  title: string;
  sortOrder: number;
  createdAt: string;
  lessons?: AdminLessonSummary[];
}

export interface AdminLessonSummary {
  id: string;
  chapterId: string;
  title: string;
  slug: string;
  type: "VIDEO" | "TEXT" | "QUIZ";
  videoKey: string | null;
  videoDurMin: number | null;
  attachmentUrl: string | null;
  isFreePreview: boolean;
  sortOrder: number;
}

export interface AdminLessonDetail extends AdminLessonSummary {
  contentMd: string | null;
  createdAt: string;
  chapter: { id: string; courseId: string; title: string };
}

export interface AdminUserRow {
  id: string;
  email: string | null;
  fullName: string;
  avatarUrl: string | null;
  role: Role;
  emailVerified: boolean;
  createdAt: string;
}

export interface AdminUsersResponse {
  items: AdminUserRow[];
  nextCursor: string | null;
}

export interface AdminDashboardStats {
  users: { total: number; admins: number; new30d: number };
  courses: { total: number; published: number; draft: number; new30d: number };
  content: { chapters: number; lessons: number };
  revenue: { total30dVnd: number; ordersPaid30d: number };
  coursesByCategory: Array<{
    category: { id: string; name: string; slug: string };
    count: number;
  }>;
  latestCourses: Array<{
    id: string;
    slug: string;
    title: string;
    isPublished: boolean;
    publishedAt: string | null;
    createdAt: string;
  }>;
  latestUsers: Array<{
    id: string;
    email: string | null;
    fullName: string;
    role: Role;
    createdAt: string;
  }>;
}

export interface UploadResponse {
  bucket: string;
  key: string;
  url: string | null;
}

// ============ BLOG ============

export interface BlogAuthor {
  id: string;
  fullName: string;
  avatarUrl: string | null;
}

export interface BlogPostCardData {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
  viewCount: number;
  category: { id: string; slug: string; name: string } | null;
  author: BlogAuthor;
}

export interface BlogPostDetail extends BlogPostCardData {
  contentMd: string;
  updatedAt: string;
}

export interface BlogListResponse {
  items: BlogPostCardData[];
  nextCursor: string | null;
}

export interface AdminBlogPostRow extends BlogPostCardData {
  isPublished: boolean;
  updatedAt: string;
}

export interface AdminBlogPostDetail extends AdminBlogPostRow {
  contentMd: string;
  categoryId: string | null;
  authorId: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  method: string;
  path: string;
  targetType: string | null;
  targetId: string | null;
  statusCode: number;
  ip: string | null;
  userAgent: string | null;
  metadata: unknown;
  createdAt: string;
}
