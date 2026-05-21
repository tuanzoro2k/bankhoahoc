# IMPLEMENTATION PLAN — Nền tảng bán khóa học online (PostgreSQL + VPS)

> **Tài liệu nguồn**: `plan-postgresql-vps.docx`
> **Mục đích**: Kế hoạch triển khai chi tiết, có code mẫu và DoD, để đội ngũ (hoặc Claude Code) bám theo từng sprint.
> **Cập nhật lần cuối**: 2026-05-12

---

## Mục lục

### Phần A — Tổng quan dự án
- [1. Mục tiêu & phạm vi](#1-mục-tiêu--phạm-vi)
- [2. Tech stack](#2-tech-stack)
- [3. Kiến trúc tổng thể](#3-kiến-trúc-tổng-thể)
- [4. Yêu cầu VPS](#4-yêu-cầu-vps)

### Phần B — Thiết kế kỹ thuật chi tiết
- [5. Cấu trúc thư mục monorepo](#5-cấu-trúc-thư-mục-monorepo)
- [6. Database schema (Prisma)](#6-database-schema-prisma)
- [7. Authentication flow](#7-authentication-flow)
- [8. Backend modules (NestJS)](#8-backend-modules-nestjs)
- [9. Frontend pages (Next.js App Router)](#9-frontend-pages-nextjs-app-router)
- [10. Video streaming](#10-video-streaming)
- [11. Payment flow](#11-payment-flow)
- [12. Membership & cron](#12-membership--cron)
- [13. Redis usage](#13-redis-usage)
- [14. File storage (MinIO)](#14-file-storage-minio)
- [15. Security checklist](#15-security-checklist)

### Phần C — Hạ tầng & vận hành
- [16. Docker setup](#16-docker-setup)
- [17. Nginx config](#17-nginx-config)
- [18. SSL + Domain](#18-ssl--domain)
- [19. Deployment flow](#19-deployment-flow)
- [20. Monitoring](#20-monitoring)
- [21. Backup strategy](#21-backup-strategy)
- [22. Performance optimization](#22-performance-optimization)
- [23. Testing](#23-testing)
- [24. CI/CD](#24-cicd)

### Phần D — Lộ trình thực thi
- [25. Sprint 1 — Infrastructure + PostgreSQL + NestJS bootstrap](#25-sprint-1--infrastructure--postgresql--nestjs-bootstrap)
- [26. Sprint 2 — Authentication + Database seed](#26-sprint-2--authentication--database-seed)
- [27. Sprint 3 — Courses + Learning pages](#27-sprint-3--courses--learning-pages)
- [28. Sprint 4 — Payments + Membership](#28-sprint-4--payments--membership)
- [29. Sprint 5 — Admin CMS](#29-sprint-5--admin-cms)
- [30. Sprint 6 — Monitoring + Production deployment](#30-sprint-6--monitoring--production-deployment)

### Phần E — Phụ lục
- [31. ENV variables](#31-env-variables)
- [32. Lệnh hữu ích](#32-lệnh-hữu-ích)
- [33. Risk register](#33-risk-register)
- [34. Tham chiếu](#34-tham-chiếu)

---

# Phần A — Tổng quan dự án

## 1. Mục tiêu & phạm vi

Xây dựng nền tảng **bán khóa học online self-hosted** chạy hoàn toàn trên VPS riêng, không phụ thuộc Supabase / Vercel / Firebase. Hệ thống cần đáp ứng:

- **Bán khóa học** từng course riêng lẻ (one-time purchase) hoặc qua **Membership Pro** (1 / 3 / 12 tháng).
- **Học video** với video player bảo vệ (signed URL, không cho download trực tiếp).
- **Thanh toán** qua **VNPay** + **MoMo** (sandbox trước, sau đó production).
- **Admin CMS** để quản lý khóa học, học viên, membership, coupon.
- **Toàn quyền kiểm soát hạ tầng**: tự deploy, tự backup, tự monitor.

**Phi mục tiêu (out of scope) cho phiên bản đầu**:
- Live streaming / lớp học trực tiếp.
- Đa ngôn ngữ (chỉ tiếng Việt cho MVP).
- Mobile native app (web responsive là đủ).
- Affiliate / referral system.

---

## 2. Tech stack

| Layer | Công nghệ | Phiên bản đề xuất | Lý do chọn |
|---|---|---|---|
| Frontend | Next.js + TypeScript + TailwindCSS + shadcn/ui | Next.js 15, TS 5.4+ | App Router, RSC, tối ưu SEO + SSR |
| Backend API | NestJS | 10.x | Modular, DI mạnh, hợp dự án vừa-lớn |
| Database | PostgreSQL | 16-alpine | ACID, JSONB, full-text search |
| ORM | Prisma | 5.x | Type-safe, migration tốt, schema rõ ràng |
| Auth | JWT + Refresh Token | jsonwebtoken 9.x | Stateless, dễ scale; refresh token rotation |
| Cache / Queue | Redis | 7-alpine | Cache, rate-limit, BullMQ |
| Object Storage | MinIO (hoặc Bunny Stream cho video) | latest | S3-compatible, self-host được |
| Reverse Proxy | Nginx | 1.27-alpine | SSL termination, gzip, rate-limit |
| Process Manager | PM2 (cho dev) / Docker (cho prod) | 5.x | Restart policy, logs |
| Container | Docker + Docker Compose | 24+ / v2 | Reproducible env |
| OS | Ubuntu Server | 22.04 LTS | Lâu dài, hỗ trợ tới 2027 |
| Payment | VNPay + MoMo | API v2 | Phổ biến tại VN |
| Monitoring | Prometheus + Grafana | latest | Open-source, dashboard mạnh |
| Logging | Winston (NestJS) + Loki (aggregation) | 3.x / 2.x | Structured logs |
| CDN / DNS | Cloudflare | Free plan | DDoS, cache static, DNS quản lý SSL |

---

## 3. Kiến trúc tổng thể

```
┌─────────────────────────────────────────────────────────────────────┐
│                          INTERNET (HTTPS)                           │
│                       │                                             │
│              ┌────────▼────────┐                                    │
│              │   Cloudflare    │  (DNS, DDoS, CDN cache)            │
│              └────────┬────────┘                                    │
└───────────────────────┼─────────────────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────────────────┐
│                        VPS (Ubuntu 22.04)                           │
│                                                                     │
│   ┌──────────────────────────────────────────────────────────────┐  │
│   │                     Docker Network                           │  │
│   │                                                              │  │
│   │   ┌──────────┐ :443/:80                                      │  │
│   │   │  nginx   │◄─────────── public                            │  │
│   │   └────┬─────┘                                               │  │
│   │        │                                                     │  │
│   │   ┌────┴────┐                                                │  │
│   │   ▼         ▼                                                │  │
│   │ ┌────────┐ ┌──────────┐                                      │  │
│   │ │frontend│ │ backend  │                                      │  │
│   │ │Next.js │ │ NestJS   │                                      │  │
│   │ └────────┘ └────┬─────┘                                      │  │
│   │                 │                                            │  │
│   │      ┌──────────┼─────────┬────────────┐                     │  │
│   │      ▼          ▼         ▼            ▼                     │  │
│   │ ┌─────────┐ ┌───────┐ ┌──────┐  ┌──────────────┐             │  │
│   │ │postgres │ │ redis │ │minio │  │ cron-worker  │             │  │
│   │ │   :5432 │ │ :6379 │ │ :9000│  │   (BullMQ)   │             │  │
│   │ └─────────┘ └───────┘ └──────┘  └──────────────┘             │  │
│   │                                                              │  │
│   │   ┌──────────────┐    ┌──────────┐                           │  │
│   │   │  prometheus  │───►│ grafana  │  (internal :3001)         │  │
│   │   └──────────────┘    └──────────┘                           │  │
│   └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│   Volumes: postgres-data/, minio-data/, redis-data/                 │
└─────────────────────────────────────────────────────────────────────┘
```

**Nguyên tắc kiến trúc**:
- Frontend và backend tách riêng, giao tiếp qua REST API (`/api/*`).
- Mọi traffic public đi qua Nginx → SSL termination ở đây.
- Database **không expose** port ra ngoài (chỉ accessible trong Docker network).
- MinIO admin UI (`:9001`) chỉ mở qua subdomain admin, có Basic Auth.
- Grafana / Prometheus chạy nội bộ, mở qua VPN hoặc tunnel khi cần.

---

## 4. Yêu cầu VPS

| Resource | Khuyến nghị | Tối thiểu |
|---|---|---|
| vCPU | 4 | 2 |
| RAM | 8 GB | 4 GB |
| Storage | 160 GB SSD NVMe | 80 GB SSD |
| Bandwidth | 5 TB/tháng | 2 TB/tháng |
| OS | Ubuntu 22.04 LTS | — |

**Provider gợi ý**: Hetzner CPX31 (~€13/tháng), Contabo VPS M, Vultr High Performance, DigitalOcean Premium AMD.

**Setup ban đầu sau khi tạo VPS**:
```bash
# SSH lần đầu, đổi root password
ssh root@<VPS_IP>

# Update system
apt update && apt upgrade -y

# Tạo user mới (không chạy app bằng root)
adduser deploy
usermod -aG sudo deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy

# Disable root SSH + password auth
sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart sshd

# Cài Docker + Compose v2
curl -fsSL https://get.docker.com | sh
usermod -aG docker deploy

# Firewall
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable

# Fail2ban
apt install -y fail2ban
systemctl enable --now fail2ban
```

---

# Phần B — Thiết kế kỹ thuật chi tiết

## 5. Cấu trúc thư mục monorepo

```
bankhoahoc/
├── frontend/                        # Next.js 15 App Router
│   ├── src/
│   │   ├── app/
│   │   │   ├── (marketing)/         # Landing, about
│   │   │   │   └── page.tsx
│   │   │   ├── (shop)/
│   │   │   │   ├── courses/
│   │   │   │   │   ├── page.tsx           # Danh sách course
│   │   │   │   │   └── [slug]/page.tsx    # Chi tiết course
│   │   │   │   └── checkout/page.tsx
│   │   │   ├── (learn)/
│   │   │   │   └── learn/[courseSlug]/[lessonSlug]/page.tsx
│   │   │   ├── (dashboard)/
│   │   │   │   └── dashboard/page.tsx
│   │   │   ├── (admin)/
│   │   │   │   └── admin/...
│   │   │   ├── api/                  # Next.js route handlers (BFF nếu cần)
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   ├── components/
│   │   │   ├── ui/                   # shadcn components
│   │   │   ├── course-card.tsx
│   │   │   ├── video-player.tsx
│   │   │   └── ...
│   │   ├── lib/
│   │   │   ├── api-client.ts         # axios instance gọi backend
│   │   │   ├── auth.ts               # client-side auth helpers
│   │   │   └── utils.ts
│   │   ├── hooks/
│   │   ├── middleware.ts             # Next.js middleware (route protection)
│   │   └── types/
│   ├── public/
│   ├── next.config.mjs
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   └── Dockerfile
│
├── backend/                         # NestJS
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── courses/
│   │   │   ├── chapters/
│   │   │   ├── lessons/
│   │   │   ├── payments/
│   │   │   ├── orders/
│   │   │   ├── memberships/
│   │   │   ├── progress/
│   │   │   ├── coupons/
│   │   │   ├── uploads/
│   │   │   ├── admin/
│   │   │   └── health/
│   │   ├── common/
│   │   │   ├── decorators/
│   │   │   ├── guards/
│   │   │   ├── filters/              # exception filters
│   │   │   ├── interceptors/
│   │   │   └── pipes/
│   │   ├── config/                   # ConfigModule schema (joi)
│   │   ├── prisma/
│   │   │   ├── prisma.module.ts
│   │   │   └── prisma.service.ts
│   │   ├── jobs/                     # BullMQ processors
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── test/
│   ├── nest-cli.json
│   ├── tsconfig.json
│   ├── package.json
│   └── Dockerfile
│
├── infrastructure/
│   ├── nginx/
│   │   ├── default.conf
│   │   ├── ssl-params.conf
│   │   └── certs/                    # mounted vào /etc/letsencrypt
│   ├── prometheus/
│   │   └── prometheus.yml
│   ├── grafana/
│   │   ├── dashboards/
│   │   └── provisioning/
│   └── loki/
│       └── loki-config.yml
│
├── scripts/
│   ├── deploy.sh
│   ├── backup.sh
│   ├── restore.sh
│   └── init-vps.sh
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
│
├── docker-compose.yml                # cho dev
├── docker-compose.prod.yml           # override cho production
├── .env.example
├── .gitignore
├── README.md
└── IMPLEMENTATION_PLAN.md            # file này
```

---

## 6. Database schema (Prisma)

File `backend/prisma/schema.prisma`:

```prisma
// schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============ ENUMS ============

enum Role {
  USER
  ADMIN
}

enum OrderStatus {
  PENDING
  PAID
  FAILED
  REFUNDED
  CANCELED
}

enum PaymentProvider {
  VNPAY
  MOMO
}

enum MembershipTier {
  MONTHLY
  QUARTERLY
  YEARLY
}

enum MembershipStatus {
  ACTIVE
  EXPIRED
  CANCELED
}

enum LessonType {
  VIDEO
  TEXT
  QUIZ
}

// ============ MODELS ============

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  passwordHash  String
  fullName      String
  avatarUrl     String?
  role          Role     @default(USER)
  emailVerified Boolean  @default(false)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  refreshTokens RefreshToken[]
  purchases     Purchase[]
  memberships   Membership[]
  courseAccess  CourseAccess[]
  progress      Progress[]
  orders        Order[]
  notes         Note[]

  @@index([email])
  @@map("users")
}

model RefreshToken {
  id         String   @id @default(cuid())
  userId     String
  tokenHash  String   @unique
  expiresAt  DateTime
  revokedAt  DateTime?
  createdAt  DateTime @default(now())
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("refresh_tokens")
}

model Category {
  id        String   @id @default(cuid())
  slug      String   @unique
  name      String
  iconUrl   String?
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())

  courses   Course[]

  @@map("categories")
}

model Course {
  id            String   @id @default(cuid())
  slug          String   @unique
  title         String
  subtitle      String?
  description   String   @db.Text
  thumbnailUrl  String?
  priceVnd      Int      // số nguyên VND, không dùng float
  discountVnd   Int?     // giá khuyến mãi nếu có
  durationMin   Int      @default(0)
  level         String?  // beginner / intermediate / advanced
  isPublished   Boolean  @default(false)
  isFreePreview Boolean  @default(false)
  categoryId    String
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  publishedAt   DateTime?

  category      Category @relation(fields: [categoryId], references: [id])
  chapters      Chapter[]
  purchases     Purchase[]
  courseAccess  CourseAccess[]
  progress      Progress[]
  notes         Note[]
  orderItems    OrderItem[]

  @@index([categoryId])
  @@index([isPublished, publishedAt])
  @@map("courses")
}

model Chapter {
  id        String   @id @default(cuid())
  courseId  String
  title     String
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())

  course    Course   @relation(fields: [courseId], references: [id], onDelete: Cascade)
  lessons   Lesson[]

  @@index([courseId])
  @@map("chapters")
}

model Lesson {
  id           String     @id @default(cuid())
  chapterId    String
  title        String
  slug         String
  type         LessonType @default(VIDEO)
  videoKey     String?    // MinIO object key hoặc Bunny videoId
  videoDurMin  Int?
  contentMd    String?    @db.Text  // cho TEXT lesson
  attachmentUrl String?
  isFreePreview Boolean   @default(false)
  sortOrder    Int        @default(0)
  createdAt    DateTime   @default(now())

  chapter      Chapter    @relation(fields: [chapterId], references: [id], onDelete: Cascade)
  progress     Progress[]
  notes        Note[]

  @@unique([chapterId, slug])
  @@index([chapterId])
  @@map("lessons")
}

model Purchase {
  id         String   @id @default(cuid())
  userId     String
  courseId   String
  orderId    String   @unique
  pricePaid  Int
  createdAt  DateTime @default(now())

  user       User     @relation(fields: [userId], references: [id])
  course     Course   @relation(fields: [courseId], references: [id])
  order      Order    @relation(fields: [orderId], references: [id])

  @@unique([userId, courseId])
  @@index([userId])
  @@map("purchases")
}

model Membership {
  id        String           @id @default(cuid())
  userId    String
  tier      MembershipTier
  status    MembershipStatus @default(ACTIVE)
  startsAt  DateTime         @default(now())
  expiresAt DateTime
  orderId   String?          @unique
  createdAt DateTime         @default(now())

  user      User             @relation(fields: [userId], references: [id])
  order     Order?           @relation(fields: [orderId], references: [id])

  @@index([userId, status])
  @@index([expiresAt])
  @@map("memberships")
}

// Bảng phụ trợ truy vấn nhanh quyền truy cập course
// Update khi: user mua course (Purchase), hoặc user có Membership ACTIVE
model CourseAccess {
  id        String   @id @default(cuid())
  userId    String
  courseId  String
  source    String   // "PURCHASE" | "MEMBERSHIP"
  expiresAt DateTime?
  createdAt DateTime @default(now())

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  course    Course   @relation(fields: [courseId], references: [id], onDelete: Cascade)

  @@unique([userId, courseId])
  @@index([userId])
  @@map("course_access")
}

model Progress {
  id            String   @id @default(cuid())
  userId        String
  courseId      String
  lessonId      String
  watchedSec    Int      @default(0)
  isCompleted   Boolean  @default(false)
  lastPositionSec Int    @default(0)
  updatedAt     DateTime @updatedAt
  createdAt     DateTime @default(now())

  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  course        Course   @relation(fields: [courseId], references: [id])
  lesson        Lesson   @relation(fields: [lessonId], references: [id])

  @@unique([userId, lessonId])
  @@index([userId, courseId])
  @@map("progress")
}

model Coupon {
  id              String   @id @default(cuid())
  code            String   @unique
  discountPercent Int?
  discountVnd     Int?
  maxUses         Int?
  usedCount       Int      @default(0)
  expiresAt       DateTime?
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())

  orders          Order[]

  @@map("coupons")
}

model Order {
  id              String        @id @default(cuid())
  orderCode       String        @unique  // mã hiển thị, ví dụ ORD20260512XYZ
  userId          String
  totalVnd        Int
  discountVnd     Int           @default(0)
  finalVnd        Int
  status          OrderStatus   @default(PENDING)
  provider        PaymentProvider?
  providerTxnId   String?
  couponId        String?
  paidAt          DateTime?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  user            User          @relation(fields: [userId], references: [id])
  coupon          Coupon?       @relation(fields: [couponId], references: [id])
  items           OrderItem[]
  purchase        Purchase?
  membership      Membership?

  @@index([userId, status])
  @@index([status, createdAt])
  @@map("orders")
}

model OrderItem {
  id           String   @id @default(cuid())
  orderId      String
  // 1 trong 2: courseId hoặc membershipTier
  courseId     String?
  membershipTier MembershipTier?
  unitPriceVnd Int
  quantity     Int      @default(1)

  order        Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  course       Course?  @relation(fields: [courseId], references: [id])

  @@index([orderId])
  @@map("order_items")
}

model Note {
  id        String   @id @default(cuid())
  userId    String
  courseId  String
  lessonId  String
  contentMd String   @db.Text
  positionSec Int?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  course    Course   @relation(fields: [courseId], references: [id])
  lesson    Lesson   @relation(fields: [lessonId], references: [id])

  @@index([userId, lessonId])
  @@map("notes")
}
```

**Lưu ý migration**:
- Sprint 1 chạy `prisma migrate dev --name init` để tạo toàn bộ bảng.
- Mỗi thay đổi schema sau này → migration riêng (`--name add_<feature>`).
- Production dùng `prisma migrate deploy` (không tạo migration mới).

---

## 7. Authentication flow

### Sơ đồ flow

```
LOGIN
─────
Client                                Backend                    DB / Redis
  │                                     │                            │
  │  POST /auth/login {email, pass}     │                            │
  │────────────────────────────────────►│                            │
  │                                     │  SELECT user WHERE email   │
  │                                     │───────────────────────────►│
  │                                     │  bcrypt.compare(pass, hash)│
  │                                     │                            │
  │                                     │  Sign JWT (15m)            │
  │                                     │  Sign Refresh (7d) + hash  │
  │                                     │  INSERT refresh_tokens     │
  │                                     │───────────────────────────►│
  │  Set-Cookie: access_token (HttpOnly)│                            │
  │  Set-Cookie: refresh_token (HttpOnly│                            │
  │◄────────────────────────────────────│                            │

REFRESH (rotation)
──────────────────
  │  POST /auth/refresh                 │                            │
  │────────────────────────────────────►│                            │
  │                                     │  Verify refresh token JWT  │
  │                                     │  Lookup tokenHash in DB    │
  │                                     │───────────────────────────►│
  │                                     │  if revoked → 401          │
  │                                     │  if valid → revoke old +   │
  │                                     │    insert new refresh      │
  │                                     │  issue new access token    │
  │  Set-Cookie: 2 cookies mới          │                            │
  │◄────────────────────────────────────│                            │

LOGOUT
──────
  │  POST /auth/logout                  │                            │
  │────────────────────────────────────►│                            │
  │                                     │  Revoke refresh in DB      │
  │                                     │  Clear cookies             │
  │◄────────────────────────────────────│                            │
```

### JWT Strategy mẫu (`backend/src/modules/auth/jwt.strategy.ts`)

```ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.access_token,
      ]),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: { sub: string; role: 'USER' | 'ADMIN' }) {
    return { id: payload.sub, role: payload.role };
  }
}
```

### Refresh Token rotation (`auth.service.ts` snippet)

```ts
async refresh(refreshTokenJwt: string) {
  const payload = this.jwt.verify(refreshTokenJwt, {
    secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
  });

  const tokenHash = createHash('sha256').update(refreshTokenJwt).digest('hex');
  const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    // Token bị reuse → revoke toàn bộ session của user (token theft detection)
    if (stored?.userId) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    throw new UnauthorizedException('Invalid refresh token');
  }

  await this.prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  return this.issueTokens(payload.sub, payload.role);
}
```

### Cookie options

```ts
const isProd = process.env.NODE_ENV === 'production';

res.cookie('access_token', accessToken, {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  maxAge: 15 * 60 * 1000,           // 15 phút
  path: '/',
});

res.cookie('refresh_token', refreshToken, {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 ngày
  path: '/auth',                     // chỉ gửi tới /auth/*
});
```

### Role-based guard (`common/guards/roles.guard.ts`)

```ts
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[]>('roles', [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required) return true;
    const { user } = ctx.switchToHttp().getRequest();
    return required.includes(user.role);
  }
}

// Sử dụng
@UseGuards(JwtAuthGuard, RolesGuard)
@SetMetadata('roles', ['ADMIN'])
@Post('admin/courses')
createCourse() { ... }
```

### Next.js middleware (`frontend/src/middleware.ts`)

```ts
import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED = ['/dashboard', '/learn', '/admin'];
const ADMIN_ONLY = ['/admin'];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const access = req.cookies.get('access_token')?.value;

  if (PROTECTED.some((p) => pathname.startsWith(p)) && !access) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }
  // Role check chi tiết để backend xử lý — middleware chỉ block khi không có token
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/learn/:path*', '/admin/:path*'],
};
```

---

## 8. Backend modules (NestJS)

| # | Module | Public endpoints | Admin endpoints | Phụ thuộc |
|---|---|---|---|---|
| 1 | **AuthModule** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password` | — | Prisma, JWT, Mail |
| 2 | **UsersModule** | `GET /users/me`, `PATCH /users/me`, `POST /users/me/change-password` | `GET /admin/users`, `PATCH /admin/users/:id`, `DELETE /admin/users/:id` | Prisma |
| 3 | **CoursesModule** | `GET /courses`, `GET /courses/:slug` | `POST /admin/courses`, `PATCH /admin/courses/:id`, `DELETE /admin/courses/:id`, `POST /admin/courses/:id/publish` | Prisma, Uploads |
| 4 | **ChaptersModule** | (đọc qua course detail) | `POST /admin/courses/:courseId/chapters`, `PATCH /admin/chapters/:id`, `DELETE /admin/chapters/:id`, `PATCH /admin/chapters/reorder` | Prisma |
| 5 | **LessonsModule** | `GET /lessons/:id` (yêu cầu access), `GET /lessons/:id/video-token` | `POST /admin/chapters/:chapterId/lessons`, `PATCH /admin/lessons/:id`, `DELETE /admin/lessons/:id` | Prisma, Uploads |
| 6 | **PaymentsModule** | `POST /payments/checkout`, `GET /payments/vnpay/return`, `POST /payments/vnpay/ipn`, `POST /payments/momo/ipn` | — | Prisma, Orders, Memberships |
| 7 | **OrdersModule** | `GET /orders`, `GET /orders/:code` | `GET /admin/orders`, `POST /admin/orders/:id/refund` | Prisma |
| 8 | **MembershipsModule** | `GET /memberships/me`, `POST /memberships/checkout` | `GET /admin/memberships`, `PATCH /admin/memberships/:id` | Prisma, Payments |
| 9 | **ProgressModule** | `GET /progress/courses/:courseId`, `POST /progress/lessons/:lessonId` | — | Prisma |
| 10 | **CouponsModule** | `POST /coupons/validate` | `GET /admin/coupons`, `POST /admin/coupons`, `PATCH /admin/coupons/:id`, `DELETE /admin/coupons/:id` | Prisma |
| 11 | **UploadsModule** | `POST /uploads/avatar` | `POST /admin/uploads/thumbnail`, `POST /admin/uploads/lesson-doc` | MinIO |
| 12 | **AdminModule** | — | `GET /admin/dashboard/stats` (tổng doanh thu, học viên, course) | Prisma |
| 13 | **HealthModule** | `GET /health`, `GET /health/db`, `GET /health/redis` | — | Prisma, Redis |

### DTO mẫu

```ts
// modules/auth/dto/register.dto.ts
export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @Matches(/(?=.*[A-Za-z])(?=.*\d)/, { message: 'Password phải chứa chữ và số' })
  password!: string;

  @IsString()
  @MinLength(2)
  fullName!: string;
}

// modules/courses/dto/create-course.dto.ts
export class CreateCourseDto {
  @IsString() title!: string;
  @IsString() slug!: string;
  @IsOptional() @IsString() subtitle?: string;
  @IsString() description!: string;
  @IsInt() @Min(0) priceVnd!: number;
  @IsOptional() @IsInt() @Min(0) discountVnd?: number;
  @IsString() categoryId!: string;
  @IsOptional() @IsString() thumbnailUrl?: string;
  @IsOptional() @IsString() level?: string;
}
```

---

## 9. Frontend pages (Next.js App Router)

| Route | File | Render | Auth | Mô tả |
|---|---|---|---|---|
| `/` | `app/(marketing)/page.tsx` | ISR (revalidate 1h) | Public | Landing marketing, list course nổi bật |
| `/courses` | `app/(shop)/courses/page.tsx` | SSR | Public | Danh sách + filter category, sort, pagination |
| `/courses/[slug]` | `app/(shop)/courses/[slug]/page.tsx` | ISR (revalidate 10m) | Public | Chi tiết course, syllabus, preview lesson |
| `/checkout` | `app/(shop)/checkout/page.tsx` | CSR | USER | Form checkout, chọn coupon, gọi `/payments/checkout` |
| `/orders/[code]` | `app/(shop)/orders/[code]/page.tsx` | CSR | USER | Trang sau khi pay, hiển thị status |
| `/learn/[courseSlug]/[lessonSlug]` | `app/(learn)/learn/[courseSlug]/[lessonSlug]/page.tsx` | CSR | USER (có access) | Video player + sidebar lesson list + notes |
| `/dashboard` | `app/(dashboard)/dashboard/page.tsx` | CSR | USER | Course đã mua, membership, progress |
| `/admin/...` | `app/(admin)/admin/...` | CSR | ADMIN | Admin CMS (xem mục 29) |
| `/login`, `/register`, `/forgot-password` | `app/(auth)/...` | CSR | Public (redirect nếu đã login) | Form auth |

### Quy ước data fetching

- **SSR / ISR**: dùng `fetch()` trực tiếp tới backend trong RSC, không cần SDK.
- **CSR**: dùng **TanStack Query** + axios với interceptor auto-refresh khi 401.
- **Mutation**: dùng React Hook Form + Zod schema để validate, mutation qua TanStack Query `useMutation`.

```ts
// lib/api-client.ts
import axios from 'axios';
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401 && !err.config._retry) {
      err.config._retry = true;
      try {
        await api.post('/auth/refresh');
        return api(err.config);
      } catch {
        window.location.href = '/login';
      }
    }
    throw err;
  },
);
export default api;
```

---

## 10. Video streaming

### So sánh 2 lựa chọn

| Tiêu chí | **Bunny Stream** (recommended) | **MinIO + Signed URL** |
|---|---|---|
| Setup | API call, không cần infra | Cần chạy MinIO + transcoding tự lo |
| Chi phí | ~$0.005/GB delivered + $1.5/TB storage | Chỉ chi phí VPS bandwidth |
| Quality | Auto multi-bitrate HLS, DRM tùy chọn | Phải tự transcode (FFmpeg) |
| Bảo vệ | Token-signed HLS, anti-leech tự sẵn | Tự generate signed URL |
| Latency | CDN toàn cầu | Phụ thuộc VPS region |
| **Khuyến nghị** | **Production** | Backup / dev / file PDF |

### Code mẫu signed URL cho Bunny Stream

```ts
// modules/lessons/lessons.service.ts
import { createHash } from 'crypto';

generateBunnyToken(videoId: string, userId: string, expiresInSec = 300) {
  const securityKey = this.config.getOrThrow('BUNNY_SECURITY_KEY');
  const expires = Math.floor(Date.now() / 1000) + expiresInSec;
  const allowedIps = ''; // optional: ràng buộc IP
  const tokenInput = `${securityKey}${videoId}${expires}${allowedIps}${userId}`;
  const token = createHash('sha256').update(tokenInput).digest('hex');
  return {
    playbackUrl: `https://iframe.mediadelivery.net/embed/${this.config.get('BUNNY_LIBRARY_ID')}/${videoId}?token=${token}&expires=${expires}`,
    expiresAt: new Date(expires * 1000),
  };
}
```

### Code mẫu signed URL cho MinIO

```ts
import { Client } from 'minio';

async getMinioSignedUrl(objectKey: string, ttlSec = 300) {
  return this.minio.presignedGetObject('lesson-videos', objectKey, ttlSec);
}
```

### Endpoint trao token

```ts
// lessons.controller.ts
@UseGuards(JwtAuthGuard, CourseAccessGuard)  // CourseAccessGuard kiểm CourseAccess table
@Get(':id/video-token')
async getVideoToken(@Param('id') id: string, @CurrentUser() user) {
  return this.lessonsService.issueVideoAccess(id, user.id);
}
```

`CourseAccessGuard` query: `SELECT 1 FROM course_access WHERE userId=? AND courseId=?` → nếu không có → 403.

---

## 11. Payment flow

### Sơ đồ VNPay (sandbox)

```
User                Frontend            Backend             VNPay
 │                      │                  │                   │
 │  Click "Thanh toán"  │                  │                   │
 │─────────────────────►│                  │                   │
 │                      │ POST /payments/  │                   │
 │                      │   checkout       │                   │
 │                      │─────────────────►│                   │
 │                      │                  │ create Order      │
 │                      │                  │ status=PENDING    │
 │                      │                  │ build paymentUrl  │
 │                      │  paymentUrl      │ (HMAC-SHA512)     │
 │                      │◄─────────────────│                   │
 │  Redirect            │                  │                   │
 │◄─────────────────────│                  │                   │
 │  GET paymentUrl      │                  │                   │
 │─────────────────────────────────────────────────────────────►
 │  User pays                                                  │
 │◄─────────────────────────────────────────────────────────────
 │  Redirect /vnpay/return?vnp_*           │                   │
 │─────────────────────►│                  │                   │
 │                      │ GET /payments/   │                   │
 │                      │   vnpay/return   │                   │
 │                      │─────────────────►│                   │
 │                      │                  │ Verify signature  │
 │                      │                  │ (KHÔNG update DB) │
 │                      │  Redirect /orders/[code]             │
 │◄─────────────────────│                  │                   │
 │                                                             │
 │                          ASYNC IPN (server-to-server)       │
 │                      │                  │◄──────────────────│
 │                      │                  │ POST /payments/   │
 │                      │                  │   vnpay/ipn       │
 │                      │                  │ Verify signature  │
 │                      │                  │ Update Order      │
 │                      │                  │ Create Purchase / │
 │                      │                  │   Membership /    │
 │                      │                  │   CourseAccess    │
 │                      │                  │ Respond 00 OK     │
```

### Quy tắc bất di bất dịch

> **Frontend KHÔNG được phép update trạng thái đơn hàng.**
> **Chỉ webhook (IPN) đã verify signature mới được update DB.**

Endpoint `/payments/vnpay/return` chỉ để **redirect user về trang status**, không update gì. Trang `/orders/[code]` poll backend `GET /orders/:code` để xem status.

### Code mẫu controller IPN

```ts
// modules/payments/payments.controller.ts
@Post('vnpay/ipn')
@HttpCode(200)
async vnpayIpn(@Query() query: Record<string, string>) {
  const isValid = this.vnpayService.verifySignature(query);
  if (!isValid) {
    return { RspCode: '97', Message: 'Invalid signature' };
  }

  const order = await this.ordersService.findByOrderCode(query.vnp_TxnRef);
  if (!order) return { RspCode: '01', Message: 'Order not found' };
  if (order.status !== 'PENDING') {
    return { RspCode: '02', Message: 'Order already processed' };
  }
  if (order.finalVnd !== Number(query.vnp_Amount) / 100) {
    return { RspCode: '04', Message: 'Amount mismatch' };
  }

  if (query.vnp_ResponseCode === '00' && query.vnp_TransactionStatus === '00') {
    await this.ordersService.markPaid(order.id, {
      provider: 'VNPAY',
      providerTxnId: query.vnp_TransactionNo,
    });
  } else {
    await this.ordersService.markFailed(order.id);
  }

  return { RspCode: '00', Message: 'Confirm Success' };
}
```

### `markPaid()` — atomic, idempotent

```ts
async markPaid(orderId: string, info: { provider; providerTxnId }) {
  return this.prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order || order.status === 'PAID') return order;

    await tx.order.update({
      where: { id: orderId },
      data: { status: 'PAID', paidAt: new Date(), ...info },
    });

    for (const item of order.items) {
      if (item.courseId) {
        await tx.purchase.create({
          data: { userId: order.userId, courseId: item.courseId, orderId, pricePaid: item.unitPriceVnd },
        });
        await tx.courseAccess.upsert({
          where: { userId_courseId: { userId: order.userId, courseId: item.courseId } },
          create: { userId: order.userId, courseId: item.courseId, source: 'PURCHASE' },
          update: {},
        });
      }
      if (item.membershipTier) {
        const expires = addMonths(new Date(),
          item.membershipTier === 'MONTHLY' ? 1 :
          item.membershipTier === 'QUARTERLY' ? 3 : 12);
        await tx.membership.create({
          data: { userId: order.userId, tier: item.membershipTier, expiresAt: expires, orderId },
        });
        // Grant access tới tất cả course (giải quyết bằng query CourseAccess + check membership)
      }
    }
  });
}
```

---

## 12. Membership & cron

### Gói membership

| Tier | Giá đề xuất (VND) | Thời hạn | Quyền lợi |
|---|---|---|---|
| MONTHLY | 199.000 | 30 ngày | Truy cập tất cả course |
| QUARTERLY | 499.000 | 90 ngày | Truy cập tất cả course + 1 buổi support |
| YEARLY | 1.499.000 | 365 ngày | Truy cập tất cả + giảm 20% course mới |

### Logic kiểm tra access

User có access tới `courseId` khi **một trong** điều kiện đúng:
1. Có row trong `course_access` với `source = 'PURCHASE'`.
2. Có Membership `status = ACTIVE` và `expiresAt > now()`.
3. Course có `isFreePreview = true` hoặc lesson có `isFreePreview = true`.

Helper trong `lessons.service.ts`:
```ts
async hasAccess(userId: string, courseId: string): Promise<boolean> {
  const [access, membership] = await Promise.all([
    this.prisma.courseAccess.findUnique({ where: { userId_courseId: { userId, courseId } } }),
    this.prisma.membership.findFirst({
      where: { userId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
    }),
  ]);
  return !!access || !!membership;
}
```

### Cron expire membership

```ts
// modules/memberships/memberships.cron.ts
@Injectable()
export class MembershipsCron {
  constructor(private prisma: PrismaService, private logger: Logger) {}

  @Cron('0 0 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async expireMemberships() {
    const result = await this.prisma.membership.updateMany({
      where: { status: 'ACTIVE', expiresAt: { lt: new Date() } },
      data: { status: 'EXPIRED' },
    });
    this.logger.log(`Expired ${result.count} memberships`);
  }

  @Cron('0 9 * * *', { timeZone: 'Asia/Ho_Chi_Minh' })
  async notifyExpiringSoon() {
    const in3Days = addDays(new Date(), 3);
    const expiring = await this.prisma.membership.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { gt: new Date(), lt: in3Days },
      },
      include: { user: true },
    });
    for (const m of expiring) {
      await this.mail.send(m.user.email, 'membership-expiring', { membership: m });
    }
  }
}
```

Đăng ký module: `imports: [ScheduleModule.forRoot()]` trong `AppModule`.

---

## 13. Redis usage

### Use case + key naming

| Use case | Key pattern | TTL | Ghi chú |
|---|---|---|---|
| Session cache (user metadata) | `session:user:{userId}` | 15 phút | Cache `User` row để giảm SELECT |
| Rate limiting | `ratelimit:{ip}:{routeKey}` | 1 phút | `@nestjs/throttler` quản lý |
| API cache (course list) | `cache:courses:list:{filterHash}` | 5 phút | Invalidate khi admin publish course mới |
| API cache (course detail) | `cache:course:{slug}` | 10 phút | Invalidate khi admin update |
| Email verification token | `verify:email:{token}` | 24h | One-time |
| Password reset token | `reset:pw:{token}` | 1h | One-time |
| BullMQ queue | `bull:{queueName}:*` | — | BullMQ tự quản lý |

### Module setup

```ts
// app.module.ts
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import { ThrottlerModule } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: async (config: ConfigService) => ({
        store: await redisStore({ url: config.get('REDIS_URL') }),
        ttl: 5 * 60 * 1000,
      }),
      inject: [ConfigService],
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 60 }],   // 60 req/phút mặc định
    }),
    BullModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        connection: { url: config.get('REDIS_URL') },
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

### Cache-aside pattern mẫu

```ts
async getCourseBySlug(slug: string) {
  const key = `cache:course:${slug}`;
  const cached = await this.cache.get<Course>(key);
  if (cached) return cached;

  const course = await this.prisma.course.findUnique({
    where: { slug, isPublished: true },
    include: { chapters: { include: { lessons: true } }, category: true },
  });
  if (!course) throw new NotFoundException();

  await this.cache.set(key, course, 10 * 60 * 1000);
  return course;
}

async invalidateCourse(slug: string) {
  await this.cache.del(`cache:course:${slug}`);
}
```

---

## 14. File storage (MinIO)

### Bucket layout

| Bucket | Visibility | Mục đích |
|---|---|---|
| `thumbnails` | Public read | Thumbnail course, ảnh banner |
| `avatars` | Public read | Avatar user |
| `lesson-docs` | Private | PDF tài liệu, slide |
| `lesson-videos` | Private | (Tùy chọn) MP4 nếu không dùng Bunny |
| `backups` | Private | DB dump (cron daily) |

### Setup MinIO module

```ts
// modules/uploads/minio.provider.ts
import { Client } from 'minio';

export const minioProvider = {
  provide: 'MINIO_CLIENT',
  useFactory: (config: ConfigService) =>
    new Client({
      endPoint: config.getOrThrow('MINIO_ENDPOINT'),
      port: Number(config.get('MINIO_PORT', 9000)),
      useSSL: config.get('MINIO_USE_SSL') === 'true',
      accessKey: config.getOrThrow('MINIO_ACCESS_KEY'),
      secretKey: config.getOrThrow('MINIO_SECRET_KEY'),
    }),
  inject: [ConfigService],
};
```

### Upload endpoint

```ts
@Post('admin/uploads/thumbnail')
@UseInterceptors(FileInterceptor('file', {
  limits: { fileSize: 5 * 1024 * 1024 },  // 5MB
  fileFilter: (req, file, cb) => {
    if (!/^image\/(jpe?g|png|webp)$/.test(file.mimetype)) {
      return cb(new BadRequestException('Only JPG/PNG/WebP'), false);
    }
    cb(null, true);
  },
}))
async uploadThumbnail(@UploadedFile() file: Express.Multer.File) {
  const key = `${cuid()}-${file.originalname}`;
  await this.minio.putObject('thumbnails', key, file.buffer, file.size, {
    'Content-Type': file.mimetype,
  });
  return { url: `${this.config.get('PUBLIC_CDN_URL')}/thumbnails/${key}` };
}
```

### Khởi tạo bucket policy (script)

```bash
# scripts/init-minio.sh
mc alias set local http://minio:9000 $MINIO_ROOT_USER $MINIO_ROOT_PASSWORD
mc mb -p local/thumbnails local/avatars local/lesson-docs local/lesson-videos local/backups
mc anonymous set download local/thumbnails
mc anonymous set download local/avatars
```

---

## 15. Security checklist

- [ ] **Helmet** middleware bật mặc định trong NestJS bootstrap.
- [ ] **CORS** chỉ allow origin frontend production.
- [ ] **Throttler** rate limit toàn cục, override `@SkipThrottle()` cho webhook.
- [ ] **CSRF** cho form (Next.js): dùng `next-csrf` hoặc double-submit cookie.
- [ ] **SQL injection**: Prisma đã parameterized — KHÔNG dùng `$queryRawUnsafe`.
- [ ] **XSS**: sanitize user-generated content (notes, course description) bằng `DOMPurify` trước khi render `dangerouslySetInnerHTML`.
- [ ] **Cookie**: `HttpOnly`, `Secure` (prod), `SameSite=Lax`, `Path` hạn chế.
- [ ] **Signed URL**: TTL ngắn (5 phút cho video, 1h cho PDF).
- [ ] **Webhook verify**: HMAC signature MUST validate trước mọi mutation.
- [ ] **Password**: bcrypt cost 12, tối thiểu 8 ký tự + chữ số.
- [ ] **Rate limit auth**: `/auth/login` giới hạn 5 lần/phút/IP.
- [ ] **Audit log**: log mọi action admin (create/update/delete course, refund).
- [ ] **Secrets**: KHÔNG commit `.env` — chỉ commit `.env.example`.
- [ ] **Dependency scan**: `npm audit --production` trong CI; cập nhật critical vuln trong 7 ngày.

```ts
// main.ts
import helmet from 'helmet';

const app = await NestFactory.create(AppModule, { logger: WinstonLogger });
app.use(helmet({
  contentSecurityPolicy: false,  // tự cấu hình ở Nginx
}));
app.use(cookieParser());
app.enableCors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
});
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
app.useGlobalFilters(new HttpExceptionFilter());
app.useGlobalInterceptors(new LoggingInterceptor());
await app.listen(3001);
```

---

# Phần C — Hạ tầng & vận hành

## 16. Docker setup

### `frontend/Dockerfile`

```dockerfile
# syntax=docker/dockerfile:1.6
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S app && adduser -S app -G app
COPY --from=builder --chown=app:app /app/.next/standalone ./
COPY --from=builder --chown=app:app /app/.next/static ./.next/static
COPY --from=builder --chown=app:app /app/public ./public
USER app
EXPOSE 3000
CMD ["node", "server.js"]
```

> Lưu ý: cần `output: 'standalone'` trong `next.config.mjs`.

### `backend/Dockerfile`

```dockerfile
# syntax=docker/dockerfile:1.6
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build && npm prune --production

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl tini
RUN addgroup -S app && adduser -S app -G app
COPY --from=builder --chown=app:app /app/dist ./dist
COPY --from=builder --chown=app:app /app/node_modules ./node_modules
COPY --from=builder --chown=app:app /app/prisma ./prisma
COPY --from=builder --chown=app:app /app/package.json ./
USER app
EXPOSE 3001
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]
```

### `docker-compose.yml` (dev)

```yaml
services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres-data:/var/lib/postgresql/data
    ports:
      - "127.0.0.1:5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: ["redis-server", "--appendonly", "yes", "--requirepass", "${REDIS_PASSWORD}"]
    volumes:
      - redis-data:/data
    ports:
      - "127.0.0.1:6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "-a", "${REDIS_PASSWORD}", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  minio:
    image: minio/minio:latest
    restart: unless-stopped
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${MINIO_ROOT_USER}
      MINIO_ROOT_PASSWORD: ${MINIO_ROOT_PASSWORD}
    volumes:
      - minio-data:/data
    ports:
      - "127.0.0.1:9000:9000"
      - "127.0.0.1:9001:9001"

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: unless-stopped
    env_file: .env
    depends_on:
      postgres: { condition: service_healthy }
      redis:    { condition: service_healthy }
    ports:
      - "127.0.0.1:3001:3001"

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    restart: unless-stopped
    env_file: .env
    depends_on:
      - backend
    ports:
      - "127.0.0.1:3000:3000"

  nginx:
    image: nginx:1.27-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./infrastructure/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
      - ./infrastructure/nginx/ssl-params.conf:/etc/nginx/ssl-params.conf:ro
      - ./infrastructure/nginx/certs:/etc/letsencrypt:ro
    depends_on:
      - frontend
      - backend

  prometheus:
    image: prom/prometheus:latest
    restart: unless-stopped
    volumes:
      - ./infrastructure/prometheus/prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - prometheus-data:/prometheus
    ports:
      - "127.0.0.1:9090:9090"

  grafana:
    image: grafana/grafana:latest
    restart: unless-stopped
    environment:
      GF_SECURITY_ADMIN_PASSWORD: ${GRAFANA_ADMIN_PASSWORD}
    volumes:
      - grafana-data:/var/lib/grafana
      - ./infrastructure/grafana/provisioning:/etc/grafana/provisioning:ro
    ports:
      - "127.0.0.1:3002:3000"

volumes:
  postgres-data:
  redis-data:
  minio-data:
  prometheus-data:
  grafana-data:
```

### `docker-compose.prod.yml` (override)

```yaml
services:
  backend:
    build:
      args:
        NODE_ENV: production
    environment:
      NODE_ENV: production
    deploy:
      resources:
        limits: { cpus: '2', memory: 2G }
  frontend:
    deploy:
      resources:
        limits: { cpus: '1', memory: 1G }
```

Chạy production: `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d`.

---

## 17. Nginx config

`infrastructure/nginx/default.conf`:

```nginx
upstream frontend_upstream { server frontend:3000; keepalive 32; }
upstream backend_upstream  { server backend:3001;  keepalive 32; }

limit_req_zone $binary_remote_addr zone=api_limit:10m rate=20r/s;
limit_req_zone $binary_remote_addr zone=auth_limit:10m rate=5r/m;

# Redirect HTTP -> HTTPS
server {
    listen 80;
    server_name bankhoahoc.com www.bankhoahoc.com;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://$host$request_uri; }
}

server {
    listen 443 ssl http2;
    server_name bankhoahoc.com www.bankhoahoc.com;

    ssl_certificate     /etc/letsencrypt/live/bankhoahoc.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/bankhoahoc.com/privkey.pem;
    include /etc/nginx/ssl-params.conf;

    client_max_body_size 50m;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/javascript application/xml;
    gzip_min_length 256;

    # Static cache (Next.js _next/static)
    location /_next/static/ {
        proxy_pass http://frontend_upstream;
        proxy_cache_valid 200 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Backend API
    location /api/ {
        limit_req zone=api_limit burst=40 nodelay;
        proxy_pass http://backend_upstream/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Auth tighter rate limit
    location ~ ^/api/auth/(login|register|forgot-password) {
        limit_req zone=auth_limit burst=3 nodelay;
        proxy_pass http://backend_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Webhook không rate limit chặt
    location /api/payments/ {
        proxy_pass http://backend_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 60s;
    }

    # Frontend
    location / {
        proxy_pass http://frontend_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

`infrastructure/nginx/ssl-params.conf`:

```nginx
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers on;
ssl_ciphers ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 1d;
ssl_session_tickets off;
ssl_stapling on;
ssl_stapling_verify on;
add_header Strict-Transport-Security "max-age=63072000" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

---

## 18. SSL + Domain

### Bước 1: Cloudflare DNS

1. Trỏ A record `bankhoahoc.com` → `<VPS_IP>`, tắt proxy (mây xám) tạm thời để Let's Encrypt verify được.
2. Sau khi cài SSL OK → bật lại proxy (mây vàng) với SSL/TLS mode = **Full (strict)**.

### Bước 2: Cài Certbot trên VPS

```bash
# Lần đầu (dùng standalone, dừng nginx tạm)
docker compose stop nginx
docker run --rm -p 80:80 \
  -v $(pwd)/infrastructure/nginx/certs:/etc/letsencrypt \
  certbot/certbot certonly --standalone \
  -d bankhoahoc.com -d www.bankhoahoc.com \
  --email admin@bankhoahoc.com --agree-tos --non-interactive
docker compose up -d nginx
```

### Bước 3: Auto renew (cron host)

```bash
# /etc/cron.d/certbot-renew
0 3 * * * deploy docker run --rm \
  -v /home/deploy/bankhoahoc/infrastructure/nginx/certs:/etc/letsencrypt \
  -v /var/www/certbot:/var/www/certbot \
  certbot/certbot renew --quiet && \
  docker exec bankhoahoc-nginx-1 nginx -s reload
```

---

## 19. Deployment flow

`scripts/deploy.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

cd /home/deploy/bankhoahoc
echo "[$(date)] === Deploy started ==="

git fetch origin main
git reset --hard origin/main

# Build images
docker compose -f docker-compose.yml -f docker-compose.prod.yml build

# Run DB migration (idempotent)
docker compose run --rm backend npx prisma migrate deploy

# Restart services (rolling)
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --remove-orphans

# Cleanup
docker image prune -f

echo "[$(date)] === Deploy finished ==="
```

`chmod +x scripts/deploy.sh`. Trigger từ CI hoặc SSH.

---

## 20. Monitoring

### `infrastructure/prometheus/prometheus.yml`

```yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'node-exporter'
    static_configs:
      - targets: ['node-exporter:9100']

  - job_name: 'nestjs-backend'
    metrics_path: /metrics
    static_configs:
      - targets: ['backend:3001']

  - job_name: 'postgres-exporter'
    static_configs:
      - targets: ['postgres-exporter:9187']

  - job_name: 'redis-exporter'
    static_configs:
      - targets: ['redis-exporter:9121']
```

### NestJS metrics endpoint

Cài `@willsoto/nestjs-prometheus`:
```ts
// app.module.ts
PrometheusModule.register({ defaultMetrics: { enabled: true } }),
```
→ scrape tại `GET /metrics`.

### Dashboard Grafana đề xuất

| ID | Tên | Datasource |
|---|---|---|
| 1860 | Node Exporter Full | Prometheus |
| 9628 | PostgreSQL | Prometheus (postgres-exporter) |
| 763 | Redis | Prometheus (redis-exporter) |
| (custom) | NestJS HTTP | Prometheus, panel: histogram p50/p95/p99 |

### Alerting (cơ bản)

- CPU > 80% trong 5 phút → email admin
- Disk > 85% → email admin
- HTTP 5xx > 1% trong 5 phút → email admin
- Postgres connection > 80/100 → email admin

---

## 21. Backup strategy

### `scripts/backup.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/home/deploy/backups
mkdir -p $BACKUP_DIR

# 1. PostgreSQL dump
docker exec -t bankhoahoc-postgres-1 \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  | gzip > $BACKUP_DIR/db_${TIMESTAMP}.sql.gz

# 2. MinIO data (chỉ bucket lesson-docs, thumbnails đã có CDN)
docker exec bankhoahoc-minio-1 \
  mc mirror local/lesson-docs $BACKUP_DIR/lesson-docs_${TIMESTAMP}/

# 3. Upload lên Backblaze B2 (cần cài b2 CLI)
b2 sync $BACKUP_DIR b2://bankhoahoc-backups/

# 4. Local retention 7 ngày
find $BACKUP_DIR -type f -mtime +7 -delete

# 5. Remote retention 30 ngày — quản lý qua B2 lifecycle rules
```

Cron:
```bash
0 2 * * * /home/deploy/bankhoahoc/scripts/backup.sh >> /var/log/backup.log 2>&1
```

### Restore

```bash
# scripts/restore.sh
gunzip -c $BACKUP_FILE | docker exec -i bankhoahoc-postgres-1 \
  psql -U $POSTGRES_USER -d $POSTGRES_DB
```

**Test restore mỗi quý** trên VPS staging — backup không test = không backup.

---

## 22. Performance optimization

| Tầng | Kỹ thuật | Implementation |
|---|---|---|
| **DB** | Index hợp lý | Đã có `@@index` trong schema (xem mục 6) |
| **DB** | Connection pool | Prisma `connection_limit=10` (per instance) |
| **Cache** | Cache-aside Redis | TTL 5-15 phút, invalidate khi mutation |
| **API** | Pagination cursor-based | `?cursor=<id>&take=20` cho list dài |
| **API** | Compression | Nginx gzip (đã config) |
| **Frontend** | ISR | Landing 1h, course detail 10m |
| **Frontend** | Image optimization | `next/image` + Cloudflare polish |
| **Frontend** | Code splitting | App Router tự lo (RSC + dynamic import) |
| **Frontend** | Font loading | `next/font` với `display: 'swap'` |
| **Asset** | CDN | Cloudflare cache `_next/static`, `thumbnails/*` |
| **Video** | Adaptive bitrate | Bunny Stream tự xử lý |

### Pagination mẫu

```ts
async listCourses(cursor?: string, take = 20) {
  const items = await this.prisma.course.findMany({
    where: { isPublished: true },
    take: take + 1,
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
    orderBy: { publishedAt: 'desc' },
  });
  const hasMore = items.length > take;
  return { items: items.slice(0, take), nextCursor: hasMore ? items[take - 1].id : null };
}
```

---

## 23. Testing

### Pyramid

```
        ┌─────────────┐
        │  E2E (10%)  │  Playwright: critical flows
        └─────────────┘
       ┌──────────────┐
       │ Integration  │  Supertest: controller + DB thật (test DB)
       │   (30%)      │
       └──────────────┘
      ┌────────────────┐
      │   Unit (60%)   │  Jest: service, util, guard
      └────────────────┘
```

### Unit test mẫu (NestJS service)

```ts
// auth.service.spec.ts
describe('AuthService.login', () => {
  it('throws when password wrong', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1', email: 'a@b.c', passwordHash: 'hash', role: 'USER',
    });
    bcrypt.compare = jest.fn().mockResolvedValue(false);
    await expect(service.login({ email: 'a@b.c', password: 'wrong' }))
      .rejects.toThrow(UnauthorizedException);
  });
});
```

### Integration test mẫu (Supertest)

```ts
// courses.e2e-spec.ts
beforeAll(async () => {
  app = await createTestApp();   // nest factory + Prisma test DB
});

it('GET /courses returns published only', async () => {
  await prisma.course.create({ data: { ..., isPublished: true } });
  await prisma.course.create({ data: { ..., isPublished: false } });
  const res = await request(app.getHttpServer()).get('/courses').expect(200);
  expect(res.body.items).toHaveLength(1);
});
```

### E2E test (Playwright)

```ts
// e2e/buy-course.spec.ts
test('user can buy course and access learn page', async ({ page }) => {
  await page.goto('/courses/intro-typescript');
  await page.click('text=Mua khóa học');
  await page.fill('#email', 'test@example.com');
  await page.fill('#password', 'Test1234');
  await page.click('text=Đăng nhập & thanh toán');
  // mock VNPay sandbox URL → simulate IPN
  await mockVnpayWebhook(orderCode);
  await page.goto('/dashboard');
  await expect(page.locator('text=Intro TypeScript')).toBeVisible();
});
```

### Payment flow test checklist

- [ ] Create order → status PENDING
- [ ] Mock VNPay IPN với valid signature → status PAID, Purchase + CourseAccess được tạo
- [ ] Mock IPN với invalid signature → 97 Invalid signature, DB không đổi
- [ ] Mock IPN duplicate → 02 Already processed, không tạo Purchase trùng
- [ ] Mock IPN amount mismatch → 04 Amount mismatch
- [ ] Membership purchase → tạo Membership với expiresAt đúng
- [ ] Cron expire → membership quá hạn → status EXPIRED

---

## 24. CI/CD

### `.github/workflows/ci.yml`

```yaml
name: CI
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_PASSWORD: test
          POSTGRES_DB: bankhoahoc_test
        ports: ['5432:5432']
        options: >-
          --health-cmd "pg_isready -U postgres"
          --health-interval 10s --health-timeout 5s --health-retries 5
      redis:
        image: redis:7-alpine
        ports: ['6379:6379']
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - name: Backend deps + lint + test
        working-directory: backend
        run: |
          npm ci
          npm run lint
          npx prisma migrate deploy
          npm run test
          npm run test:e2e
        env:
          DATABASE_URL: postgresql://postgres:test@localhost:5432/bankhoahoc_test
          REDIS_URL: redis://localhost:6379
      - name: Frontend deps + lint + build
        working-directory: frontend
        run: |
          npm ci
          npm run lint
          npm run build
```

### `.github/workflows/deploy.yml`

```yaml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    needs: [] # depends on CI passing via branch protection
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: SSH deploy
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd /home/deploy/bankhoahoc
            ./scripts/deploy.sh
```

### Rollback chiến lược

```bash
# Tag mỗi release
git tag -a v1.2.3 -m "Release 1.2.3"
git push --tags

# Rollback: checkout tag cũ + chạy lại deploy
ssh deploy@vps "cd ~/bankhoahoc && git checkout v1.2.2 && ./scripts/deploy.sh"
```

---

# Phần D — Lộ trình thực thi (CLAUDE CODE EXECUTION ORDER)

## 25. Sprint 1 — Infrastructure + PostgreSQL + NestJS bootstrap

**Thời lượng**: 5-7 ngày

### Tasks
1. Tạo cấu trúc monorepo `frontend/`, `backend/`, `infrastructure/`, `scripts/`.
2. Init `frontend/` bằng `npx create-next-app@latest --ts --tailwind --eslint --app --src-dir`.
3. Cài shadcn/ui: `npx shadcn@latest init`.
4. Init `backend/` bằng `npx @nestjs/cli new backend`.
5. Cài deps backend chính: `prisma @prisma/client passport-jwt passport-local @nestjs/jwt @nestjs/passport @nestjs/cache-manager cache-manager-redis-yet @nestjs/throttler @nestjs/schedule @nestjs/bullmq bullmq @nestjs/config joi cookie-parser helmet bcrypt class-validator class-transformer @willsoto/nestjs-prometheus minio nodemailer winston nest-winston`.
6. Setup ConfigModule với Joi schema validate env.
7. Viết `prisma/schema.prisma` đầy đủ 13 model + enums (xem mục 6).
8. `npx prisma migrate dev --name init`.
9. Tạo `PrismaModule` + `PrismaService` (extends PrismaClient, `enableShutdownHooks`).
10. Viết `HealthModule` với 3 endpoint: `/health`, `/health/db`, `/health/redis`.
11. `main.ts`: helmet, cookie-parser, ValidationPipe global, CORS, Winston logger.
12. Viết `docker-compose.yml` (postgres + redis + minio + backend + frontend + nginx) — xem mục 16.
13. Viết `infrastructure/nginx/default.conf` cho dev (HTTP only, không SSL).
14. Tạo `.env.example`, `.gitignore`, `README.md` (mô tả cách chạy local).
15. Khởi động: `docker compose up -d` → kiểm `curl localhost/api/health` trả 200.

### Definition of Done
- [ ] `docker compose up -d` chạy thành công, tất cả service `healthy`.
- [ ] `docker exec backend npx prisma migrate status` → "Database schema is up to date".
- [ ] PostgreSQL có đủ 13 bảng (kiểm bằng `\dt` trong `psql`).
- [ ] `curl http://localhost/api/health` trả `{"status":"ok"}`.
- [ ] `curl http://localhost/api/health/db` trả OK.
- [ ] Frontend mặc định Next.js render được tại `http://localhost`.
- [ ] README có hướng dẫn copy `.env.example` → `.env` và chạy.
- [ ] Repo push lên GitHub, branch `main` protected.

---

## 26. Sprint 2 — Authentication + Database seed

**Thời lượng**: 4-5 ngày

### Tasks
1. Viết `AuthModule`: register, login, refresh, logout, forgot-password, reset-password.
2. Implement `JwtStrategy`, `LocalStrategy`, `JwtAuthGuard`, `RolesGuard` (xem mục 7).
3. Refresh token lưu hash vào DB (`refresh_tokens` table) + rotation logic.
4. Cookie HttpOnly Secure SameSite=Lax cho cả access + refresh.
5. Implement `UsersModule`: `GET /users/me`, `PATCH /users/me`, `POST /users/me/change-password`.
6. Viết `prisma/seed.ts`:
   - Admin user: `admin@bankhoahoc.com` / password tạm `Admin@2026` (force change at first login).
   - 5 categories: Lập trình web, Mobile, AI/ML, DevOps, Soft skill.
7. Cấu hình `package.json`: `"prisma": { "seed": "ts-node prisma/seed.ts" }`.
8. `npm run prisma:seed` (alias chạy `prisma db seed`).
9. Tạo Postman collection `bankhoahoc-auth.postman_collection.json` với đầy đủ flow.
10. Viết unit test cho `AuthService` (login, register, refresh rotation, token reuse detection).
11. Viết integration test cho `AuthController` với Supertest.
12. (Frontend) Viết trang `/login`, `/register`, `/forgot-password` cơ bản (chưa cần đẹp).
13. (Frontend) Viết `lib/api-client.ts` với interceptor refresh.
14. (Frontend) Viết `middleware.ts` block `/dashboard`, `/admin` khi chưa login.

### Definition of Done
- [ ] Postman collection chạy 100% xanh: register → login → me → refresh → logout.
- [ ] Refresh token rotation: token cũ bị revoke sau khi refresh.
- [ ] Refresh token reuse → tất cả refresh token của user bị revoke (token theft detection).
- [ ] Admin login bằng credential seed thành công, role=ADMIN.
- [ ] `/users/me` trả 401 khi không có cookie, 200 khi có.
- [ ] `npm run test` (backend) ≥ 80% coverage cho `AuthModule` và `UsersModule`.
- [ ] Frontend redirect `/dashboard` → `/login?next=/dashboard` khi chưa login.

---

## 27. Sprint 3 — Courses + Learning pages

**Thời lượng**: 7-10 ngày

### Tasks (Backend)
1. `CategoriesModule`: `GET /categories` (public, cache 1h).
2. `CoursesModule`:
   - `GET /courses?category=&q=&cursor=&take=` — list public, có filter, cursor pagination.
   - `GET /courses/:slug` — detail public, kèm chapters + lessons (chỉ lesson `isFreePreview` mới có `videoKey`).
   - Cache-aside Redis (xem mục 13).
3. `ChaptersModule`, `LessonsModule` — admin endpoints (sẽ hoàn thiện ở Sprint 5).
4. `LessonsModule.getVideoToken()`:
   - Guard: `JwtAuthGuard` + `CourseAccessGuard`.
   - Query MinIO/Bunny → trả URL signed.
5. `ProgressModule`:
   - `POST /progress/lessons/:lessonId` body `{ watchedSec, lastPositionSec, isCompleted }` — upsert.
   - `GET /progress/courses/:courseId` — list progress của course.
6. Cấu hình BullMQ queue cho async tasks (sẽ dùng ở Sprint 4).

### Tasks (Frontend)
7. Trang landing `/`: hero section, featured courses (gọi `GET /courses?featured=true`), CTA.
8. Trang `/courses`: filter sidebar (category checkbox), course grid, pagination.
9. Trang `/courses/[slug]`: header (title, price, CTA "Mua"), syllabus accordion, instructor info, preview video nếu có lesson `isFreePreview`.
10. Trang `/learn/[courseSlug]/[lessonSlug]`:
    - Sidebar: chapter list + lesson list, đánh dấu lesson đã hoàn thành.
    - Player: video iframe (Bunny) hoặc HTML5 `<video>` (MinIO).
    - Notes panel bên phải.
    - Auto-save progress mỗi 10s (debounced).
11. Trang `/dashboard`: tab "Khóa học của tôi" (purchased + active membership).
12. Component `<VideoPlayer>` reusable.
13. (E2E) Playwright test: login → mua mock → vào học → progress lưu.

### Definition of Done
- [ ] User đã login + có CourseAccess → vào `/learn/...` được, video play.
- [ ] User KHÔNG có access → redirect `/courses/[slug]` với toast "Bạn cần mua khóa học".
- [ ] Progress lưu DB sau mỗi 10s xem video, resume đúng `lastPositionSec` khi quay lại.
- [ ] Trang `/courses` tải < 1s với 100 course mock (TTFB < 300ms).
- [ ] Cache invalidate khi admin update course (test bằng sửa DB trực tiếp + flush cache).
- [ ] Playwright E2E test "buy + learn" pass.

---

## 28. Sprint 4 — Payments + Membership

**Thời lượng**: 6-8 ngày

### Tasks
1. `OrdersModule`:
   - `POST /orders/checkout` body `{ items: [{courseId|membershipTier, quantity}], couponCode? }` → tạo Order PENDING.
   - `GET /orders` (user của mình), `GET /orders/:code`.
2. `CouponsModule`:
   - `POST /coupons/validate` body `{ code, items }` → trả discount + finalVnd.
   - Logic: kiểm `expiresAt`, `maxUses`, áp dụng discount.
3. `PaymentsModule.VnpayService`:
   - `buildPaymentUrl(order)`: query params + HMAC-SHA512 signature.
   - `verifySignature(query)`: re-compute HMAC, so sánh.
4. `PaymentsModule.MomoService`: tương tự VNPay.
5. Endpoints:
   - `POST /payments/checkout` body `{ orderId, provider }` → trả paymentUrl.
   - `GET /payments/vnpay/return` → verify signature → redirect `/orders/[code]` (KHÔNG update DB).
   - `POST /payments/vnpay/ipn` → verify + update DB (xem mục 11).
   - `POST /payments/momo/ipn` → tương tự.
6. `MembershipsModule.cron` — daily job expire (xem mục 12).
7. Email template: order paid, membership expiring soon (3 ngày trước), membership expired.
8. (Frontend) Trang `/checkout`:
   - List item, ô nhập coupon, button "Thanh toán bằng VNPay" / "Thanh toán bằng MoMo".
   - Click → redirect tới paymentUrl.
9. (Frontend) Trang `/orders/[code]`: poll backend mỗi 3s tới khi `status !== PENDING`.
10. Test với VNPay sandbox: `https://sandbox.vnpayment.vn`.
11. Mock IPN test (mục 23 — payment flow checklist).

### Definition of Done
- [ ] Tạo order → redirect VNPay sandbox → pay thành công → IPN trigger → status PAID → Purchase + CourseAccess tạo.
- [ ] User vào `/dashboard` thấy course mới mua.
- [ ] Mua membership MONTHLY → membership status ACTIVE, expiresAt = now + 30 ngày.
- [ ] Cron `expireMemberships` chạy đúng (test bằng cách set expiresAt = past + chạy thủ công).
- [ ] Coupon discount apply đúng, `usedCount` tăng sau khi order PAID.
- [ ] Webhook signature invalid → trả 97 + KHÔNG update DB (kiểm bằng test).
- [ ] Payment flow test checklist (mục 23) pass 100%.

---

## 29. Sprint 5 — Admin CMS

**Thời lượng**: 5-7 ngày

### Tasks (Backend)
1. `AdminModule.dashboardStats()`: tổng doanh thu (paid orders), số học viên, số course, top courses theo lượt mua.
2. Hoàn thiện admin endpoints của `Courses`, `Chapters`, `Lessons` (CRUD + reorder).
3. `UploadsModule`:
   - `POST /admin/uploads/thumbnail` (multipart, max 5MB, image only) — xem mục 14.
   - `POST /admin/uploads/lesson-doc` (multipart, max 50MB, PDF/DOCX).
4. `Admin Memberships`: `GET /admin/memberships`, `PATCH /admin/memberships/:id` (extend expiresAt thủ công).
5. `Admin Coupons`: CRUD đầy đủ.
6. `Admin Orders`: `GET /admin/orders`, `POST /admin/orders/:id/refund` (mark REFUNDED + revoke CourseAccess).
7. `Admin Users`: `GET /admin/users`, `PATCH /admin/users/:id` (đổi role, khóa account).
8. Audit log middleware: ghi lại mọi action admin vào table `audit_logs` (tạo migration mới nếu cần).

### Tasks (Frontend)
9. Layout `/admin/*` riêng: sidebar nav, role check ADMIN.
10. `/admin` dashboard: card thống kê (revenue 30d, học viên mới, course publish).
11. `/admin/courses`: table + create/edit modal. Form CourseEditor: title, slug, description (rich text — tiptap), price, category, thumbnail upload.
12. `/admin/courses/[id]/chapters`: drag-drop chapter + lesson reorder (`@dnd-kit/sortable`).
13. `/admin/lessons/[id]`: form edit lesson, upload video (Bunny direct upload hoặc MinIO presigned PUT), upload attachment.
14. `/admin/users`, `/admin/orders`, `/admin/memberships`, `/admin/coupons`: tables với filter/search.
15. Toast notification + confirm dialog cho destructive actions.

### Definition of Done
- [ ] Admin tạo full course (title → category → thumbnail → 2 chapters → 4 lessons với video) trong < 10 phút thao tác.
- [ ] Publish course → user công khai thấy được tại `/courses`.
- [ ] Drag-drop reorder chapter + lesson lưu DB chính xác.
- [ ] Upload thumbnail 3MB thành công, hiển thị qua CDN.
- [ ] Refund order → CourseAccess bị xóa, user mất quyền học.
- [ ] Audit log có entry cho mọi thao tác admin (kiểm DB).
- [ ] Non-admin truy cập `/admin/*` → 403 (backend) + redirect `/` (frontend).

---

## 30. Sprint 6 — Monitoring + Production deployment

**Thời lượng**: 4-6 ngày

### Tasks
1. Bật Prometheus metrics endpoint NestJS (`/metrics`).
2. Deploy `prometheus`, `grafana`, `node-exporter`, `postgres-exporter`, `redis-exporter` qua Docker Compose.
3. Import Grafana dashboard (1860, 9628, 763 — xem mục 20).
4. Tạo custom NestJS dashboard: HTTP latency p50/p95/p99, request rate, error rate, DB query duration.
5. Cấu hình Loki + Promtail thu log Docker.
6. Setup alerting rules (CPU, disk, 5xx rate, DB pool).
7. Provision VPS production:
   - Chạy `scripts/init-vps.sh` (xem mục 4).
   - Clone repo, copy `.env.production`.
   - Cài SSL Let's Encrypt (mục 18).
8. Setup Cloudflare DNS, bật Full (strict) SSL.
9. Cài đặt CI/CD (mục 24): GitHub Actions tự deploy khi push `main`.
10. Setup cron backup (mục 21) + verify file xuất hiện trên Backblaze B2.
11. Smoke test production:
    - Tạo user thật.
    - Mua 1 course với VNPay sandbox.
    - Vào học, kiểm video play.
    - Kiểm Grafana dashboard có data.
12. Viết runbook cơ bản: cách check log, restart service, restore backup.

### Definition of Done
- [ ] `https://bankhoahoc.com` chạy với SSL hợp lệ (A+ trên SSL Labs).
- [ ] Grafana dashboard xanh, tất cả exporter có data.
- [ ] CI green → auto deploy → service uptime 100% trong quá trình deploy (rolling).
- [ ] Backup file xuất hiện trên Backblaze B2 sáng hôm sau (3:00 AM check).
- [ ] Restore từ backup trên staging thành công.
- [ ] Smoke test pass: user mới đăng ký → mua → học → progress lưu.
- [ ] Runbook commit vào `docs/runbook.md` với ít nhất 5 scenarios.
- [ ] Alerting rule trigger được khi simulate (e.g. tạo load CPU 90%).

---

# Phần E — Phụ lục

## 31. ENV variables

| Tên biến | Mô tả | Ví dụ | Required env |
|---|---|---|---|
| `NODE_ENV` | Môi trường chạy | `development` / `production` | all |
| `PORT_BACKEND` | Cổng NestJS | `3001` | all |
| `PORT_FRONTEND` | Cổng Next.js | `3000` | all |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@postgres:5432/bankhoahoc?schema=public` | all |
| `POSTGRES_USER` | Postgres user | `bankhoahoc` | all |
| `POSTGRES_PASSWORD` | Postgres password | `<random 32 chars>` | all |
| `POSTGRES_DB` | Postgres DB name | `bankhoahoc` | all |
| `REDIS_URL` | Redis connection | `redis://:password@redis:6379` | all |
| `REDIS_PASSWORD` | Redis password | `<random 32 chars>` | all |
| `JWT_SECRET` | Sign access token | `<random 64 chars>` | all |
| `JWT_REFRESH_SECRET` | Sign refresh token | `<random 64 chars>` | all |
| `JWT_ACCESS_TTL` | TTL access token | `15m` | all |
| `JWT_REFRESH_TTL` | TTL refresh token | `7d` | all |
| `FRONTEND_URL` | Origin frontend (CORS) | `https://bankhoahoc.com` | all |
| `NEXT_PUBLIC_API_URL` | URL backend từ frontend | `https://bankhoahoc.com/api` | all |
| `VNPAY_TMN_CODE` | Mã merchant VNPay | `XXXXXXX` | all |
| `VNPAY_HASH_SECRET` | Secret HMAC VNPay | `XXXX` | all |
| `VNPAY_URL` | URL gateway | sandbox/prod URL | all |
| `VNPAY_RETURN_URL` | URL return | `https://bankhoahoc.com/orders/return` | all |
| `MOMO_PARTNER_CODE` | Partner code MoMo | `MOMOXXXX` | all |
| `MOMO_ACCESS_KEY` | Access key MoMo | `XXXX` | all |
| `MOMO_SECRET_KEY` | Secret MoMo | `XXXX` | all |
| `BUNNY_LIBRARY_ID` | Bunny Stream library | `12345` | prod |
| `BUNNY_API_KEY` | Bunny API key | `XXXX` | prod |
| `BUNNY_SECURITY_KEY` | Token signing key | `XXXX` | prod |
| `MINIO_ENDPOINT` | MinIO host | `minio` (Docker) | all |
| `MINIO_PORT` | MinIO port | `9000` | all |
| `MINIO_USE_SSL` | TLS | `false` (dev) | all |
| `MINIO_ROOT_USER` | Root user | `minioadmin` | all |
| `MINIO_ROOT_PASSWORD` | Root password | `<random 32 chars>` | all |
| `MINIO_ACCESS_KEY` | App access key | `<generated>` | all |
| `MINIO_SECRET_KEY` | App secret | `<generated>` | all |
| `PUBLIC_CDN_URL` | URL public assets | `https://cdn.bankhoahoc.com` | prod |
| `MAIL_HOST` | SMTP host | `smtp.resend.com` | all |
| `MAIL_PORT` | SMTP port | `587` | all |
| `MAIL_USER` | SMTP user | `resend` | all |
| `MAIL_PASSWORD` | SMTP password | `re_XXXX` | all |
| `MAIL_FROM` | From address | `noreply@bankhoahoc.com` | all |
| `GRAFANA_ADMIN_PASSWORD` | Admin Grafana | `<random>` | all |
| `B2_KEY_ID` | Backblaze key | `XXXX` | prod |
| `B2_APPLICATION_KEY` | Backblaze secret | `XXXX` | prod |

`.env.example` commit, `.env` thì **KHÔNG**.

---

## 32. Lệnh hữu ích

### Prisma
```bash
# Tạo migration mới
npx prisma migrate dev --name add_xxx

# Apply migration (production)
npx prisma migrate deploy

# Reset DB (dev only — XÓA HẾT data!)
npx prisma migrate reset

# Generate client sau khi sửa schema
npx prisma generate

# Open Prisma Studio
npx prisma studio

# Seed
npx prisma db seed
```

### Docker
```bash
# Xem log realtime
docker compose logs -f backend

# Vào container
docker compose exec backend sh

# Restart 1 service
docker compose restart backend

# Stop + xóa volume (cẩn thận!)
docker compose down -v

# Xem resource usage
docker stats

# Build lại không cache
docker compose build --no-cache backend
```

### PostgreSQL
```bash
# Connect psql
docker compose exec postgres psql -U $POSTGRES_USER $POSTGRES_DB

# Trong psql:
\dt                    # list tables
\d+ users              # describe table
\du                    # list users
SELECT count(*) FROM users;

# Dump
docker compose exec -T postgres pg_dump -U $POSTGRES_USER $POSTGRES_DB > backup.sql

# Restore
docker compose exec -T postgres psql -U $POSTGRES_USER $POSTGRES_DB < backup.sql
```

### Redis
```bash
docker compose exec redis redis-cli -a $REDIS_PASSWORD
# Trong redis-cli:
KEYS cache:*
GET cache:course:my-slug
FLUSHDB     # xóa hết key (cẩn thận)
INFO memory
```

### MinIO
```bash
# Cài client mc
docker run --rm -it --entrypoint=/bin/sh minio/mc

# Trong container
mc alias set local http://minio:9000 $MINIO_ROOT_USER $MINIO_ROOT_PASSWORD
mc ls local/thumbnails
mc cp ./local-file.jpg local/thumbnails/file.jpg
```

---

## 33. Risk register

| # | Rủi ro | Khả năng | Tác động | Mitigation |
|---|---|---|---|---|
| R1 | VPS down | Trung bình | Cao | Backup hàng ngày + script restore < 1h; cân nhắc 2 VPS load balancer khi traffic > 10k DAU |
| R2 | Payment webhook bị spoof | Thấp | Rất cao | HMAC signature verify nghiêm ngặt; idempotency check (mục 11) |
| R3 | Video bị leak (download trực tiếp) | Cao | Trung bình | Bunny Stream signed URL + DRM; KHÔNG dùng `<video src>` raw |
| R4 | DB corruption | Thấp | Rất cao | Daily backup + monthly restore drill |
| R5 | Prisma migration conflict (dev) | Trung bình | Trung bình | Quy ước: chỉ 1 dev tạo migration/lần; PR review schema bắt buộc |
| R6 | Disk full (logs, video tạm) | Trung bình | Cao | Logrotate + alert disk > 75%; dọn `/tmp` cron weekly |
| R7 | Rate limit chặn user thật | Thấp | Trung bình | Limit theo IP hợp lý (60/min); whitelist Cloudflare IP |
| R8 | DDoS | Trung bình | Cao | Cloudflare proxy + Nginx limit_req + UFW |
| R9 | Secret leak qua git | Thấp | Rất cao | `.gitignore` `.env`, scan với `gitleaks` trong CI |
| R10 | VNPay/MoMo API thay đổi | Thấp | Cao | Theo dõi changelog, version lock SDK, test sandbox trước mỗi quý |
| R11 | Memory leak NestJS | Trung bình | Trung bình | Prometheus alert > 1.5GB RAM; restart container weekly (cron) |
| R12 | Coupon abuse (1 user dùng nhiều lần) | Trung bình | Thấp | Constraint `usedCount`; rate limit endpoint `validate` |

---

## 34. Tham chiếu

- **NestJS docs**: https://docs.nestjs.com
- **Prisma docs**: https://www.prisma.io/docs
- **Next.js App Router**: https://nextjs.org/docs/app
- **shadcn/ui**: https://ui.shadcn.com
- **TanStack Query**: https://tanstack.com/query/latest
- **VNPay sandbox**: https://sandbox.vnpayment.vn / docs https://sandbox.vnpayment.vn/apis/
- **MoMo Developer**: https://developers.momo.vn
- **Bunny Stream**: https://docs.bunny.net/docs/stream-getting-started
- **MinIO**: https://min.io/docs/minio/container/index.html
- **Let's Encrypt + Certbot**: https://certbot.eff.org/instructions
- **Grafana dashboards**: https://grafana.com/grafana/dashboards/
- **BullMQ**: https://docs.bullmq.io
- **Helmet**: https://helmetjs.github.io
- **OWASP ASVS**: https://owasp.org/www-project-application-security-verification-standard/

---

> **Kết thúc kế hoạch.** File này nên được review lại sau mỗi sprint và cập nhật khi có quyết định kiến trúc mới. Khi có thay đổi lớn, ghi vào CHANGELOG ở đầu file (chưa có — sẽ thêm sau Sprint 1).
