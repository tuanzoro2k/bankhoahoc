# bankhoahoc

Nền tảng bán khóa học online self-hosted. Stack: **Next.js + NestJS + PostgreSQL + Redis + MinIO**, tất cả chạy bằng Docker Compose trên VPS.

> Xem [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) để biết kế hoạch đầy đủ 6 sprint.

## Yêu cầu

- Docker 24+ và Docker Compose v2
- Node.js 20+ (chỉ cần khi muốn chạy backend/frontend ngoài Docker)
- Git

## Quick start (local dev)

```bash
# 1. Clone repo và copy env
cp .env.example .env

# 2. Bật toàn bộ stack
docker compose up -d

# 3. Theo dõi log
docker compose logs -f backend frontend nginx

# 4. Mở browser
# Frontend: http://localhost
# API health: http://localhost/api/health
# API DB health: http://localhost/api/health/db
# API Redis health: http://localhost/api/health/redis
# Prometheus metrics: http://localhost/metrics
# MinIO console: http://localhost:9001 (login bằng MINIO_ROOT_USER/MINIO_ROOT_PASSWORD)
```

## Cấu trúc thư mục

```
bankhoahoc/
├── frontend/              # Next.js 16 App Router (sẽ dùng cho UI)
├── backend/               # NestJS 11 + Prisma 6
│   ├── src/
│   │   ├── config/        # Env validation (Joi)
│   │   ├── prisma/        # PrismaModule + PrismaService
│   │   ├── redis/         # RedisModule + RedisService (ioredis)
│   │   └── modules/
│   │       └── health/    # /health, /health/db, /health/redis
│   └── prisma/
│       └── schema.prisma  # 13 model + 6 enum
├── infrastructure/
│   └── nginx/dev.conf     # Reverse proxy cho dev (HTTP only)
├── scripts/               # deploy.sh, backup.sh, ... (sẽ thêm ở Sprint 6)
├── docker-compose.yml     # postgres + redis + minio + backend + frontend + nginx
├── .env.example
└── IMPLEMENTATION_PLAN.md
```

## Lệnh hữu ích

### Docker
```bash
docker compose up -d              # Bật stack
docker compose down               # Tắt (giữ data)
docker compose down -v            # Tắt + xóa volume (XÓA DATA!)
docker compose logs -f backend    # Xem log realtime
docker compose ps                 # Trạng thái container
docker compose restart backend    # Restart 1 service
docker compose build backend      # Rebuild image
```

### Prisma (cần Postgres đang chạy)
```bash
cd backend

# Tạo migration mới sau khi sửa schema.prisma
DATABASE_URL="postgresql://bankhoahoc:changeme_postgres_dev@localhost:5432/bankhoahoc?schema=public" \
  npx prisma migrate dev --name add_xxx

# Apply migrations đã có (production)
DATABASE_URL="..." npx prisma migrate deploy

# Mở Prisma Studio (UI xem data)
DATABASE_URL="..." npx prisma studio

# Generate Prisma client sau khi sửa schema
DATABASE_URL="..." npx prisma generate
```

> **Production deploy** (qua Docker): chạy migrate trong container backend:
> ```bash
> docker compose run --rm backend npx prisma migrate deploy
> ```

### Postgres
```bash
# Connect psql trong container
docker exec -it bankhoahoc-postgres-1 psql -U bankhoahoc -d bankhoahoc

# Trong psql:
\dt                       # list tables
\d+ users                 # describe table
SELECT count(*) FROM users;

# Dump
docker exec -t bankhoahoc-postgres-1 pg_dump -U bankhoahoc bankhoahoc > backup.sql
```

### Redis
```bash
docker exec -it bankhoahoc-redis-1 redis-cli -a changeme_redis_dev
# Trong redis-cli: KEYS *, GET key, FLUSHDB
```

## Tiến độ Sprint

- [x] **Sprint 1**: Infrastructure + PostgreSQL + NestJS bootstrap
- [x] **Sprint 2**: Authentication + Database seed
- [x] **Sprint 3**: Courses + Learning pages
- [ ] Sprint 4: Payments + Membership
- [x] **Sprint 5**: Admin CMS (Orders/Memberships/Coupons để Sprint 4 — phụ thuộc payment flow)
- [ ] Sprint 6: Monitoring + Production deployment

### Admin CMS

Sau khi seed (`npm run prisma:seed` trong `backend/`), đăng nhập với `admin@bankhoahoc.com` / `Admin@2026` rồi truy cập:

- `http://localhost/admin` — dashboard thống kê
- `/admin/courses` — quản lý khóa học (CRUD, publish/unpublish, upload thumbnail)
- `/admin/courses/[id]/chapters` — chương + bài với drag-drop reorder
- `/admin/lessons/[id]` — sửa bài, upload video / tài liệu PDF/DOCX
- `/admin/categories` — quản lý danh mục
- `/admin/users` — đổi role / xóa user
- `/admin/audit-logs` — log thao tác admin (write methods)

## Troubleshooting

**Port 80 đã bị chiếm?** Đổi mapping trong `docker-compose.yml` từ `"80:80"` sang `"8080:80"` rồi truy cập `http://localhost:8080`.

**Prisma migration báo connection refused?** Đảm bảo `docker compose ps` thấy `postgres` `(healthy)`. Nếu cần đợi: `docker compose up -d postgres && sleep 10`.

**Health check 503?** Xem log container: `docker compose logs backend`.

**Reset hoàn toàn local DB?** `docker compose down -v` rồi `docker compose up -d` (sẽ mất hết data).
