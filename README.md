# GenZ Làm Cưới — Full-Stack Wedding Platform

Nền tảng quản lý dịch vụ trang trí đám cưới với **Go Gin backend** + **React frontend**, kết nối qua REST API + JWT.

## 📁 Cấu trúc project (monorepo)

```
d:/GenZ-LamCuoi/
├── cmd/api/main.go              # Backend entry point
├── internal/                    # Backend Go source
│   ├── config/                  # env + DB connection
│   ├── models/                  # GORM models (6 tables)
│   ├── dto/                     # request/response types
│   ├── handlers/                # Gin HTTP handlers
│   ├── middleware/              # JWT auth, CORS, admin guard
│   ├── routes/                  # router setup
│   └── utils/                   # JWT, response envelope, pagination
├── migrations/                  # SQL bootstrap + seed
├── tests/                       # 53 integration tests Go
├── plans/                       # implementation plan docs
├── docs/                        # research, screenshots
├── web/                         # ⭐ Frontend React/TypeScript
│   ├── src/
│   │   ├── api/                 # axios client + endpoints
│   │   ├── components/          # UI + layout + feature components
│   │   ├── context/             # AuthContext
│   │   ├── hooks/               # useFavoriteToggle
│   │   ├── lib/                 # cn, format helpers
│   │   ├── pages/               # 9 pages
│   │   ├── routes/              # ProtectedRoute
│   │   └── types/               # API types
│   ├── package.json
│   └── vite.config.ts
├── go.mod
├── .env.example
└── README.md
```

## 🛠️ Tech Stack

### Backend
- **Go 1.23** + **Gin** (HTTP framework)
- **GORM v2** + **MySQL** (qua XAMPP)
- **JWT v5** (HS256, 24h expiry) + **bcrypt** (cost 12)
- **godotenv** + **validator/v10**

### Frontend (`web/`)
- **React 18** + **TypeScript** + **Vite**
- **TailwindCSS** + **Lucide React** icons
- **React Router v6** (lazy load + code splitting)
- **TanStack Query v5** (server state caching)
- **Axios** (JWT interceptor)
- **React Hook Form** + **Zod** (form validation)
- **React Hot Toast** (notifications)

## 🚀 Quick Start

### 1. Prerequisites
- [Go 1.22+](https://go.dev/dl/)
- [Node.js 18+](https://nodejs.org/)
- [XAMPP](https://www.apachefriends.org/) (MySQL chạy port 3306)

### 2. Tạo database
Mở phpMyAdmin (http://localhost/phpmyadmin) chạy SQL:
```bash
"C:/xampp/mysql/bin/mysql.exe" -u root < migrations/001_create_database.sql
"C:/xampp/mysql/bin/mysql.exe" -u root < migrations/002_seed_services.sql
```

### 3. Cấu hình env backend
```bash
cp .env.example .env
```
Mặc định đã match XAMPP (root, no password). Đổi `JWT_SECRET` nếu cần (≥32 ký tự).

### 4. Chạy Backend (Terminal 1)
```bash
go mod tidy
go run cmd/api/main.go
# → http://localhost:9090
```

### 5. Chạy Frontend (Terminal 2)
```bash
cd web
npm install
npm run dev
# → http://localhost:5173
```

Vite proxy `/api/*` → `localhost:9090` (không cần config CORS).

## 🔐 Tài khoản demo (sau khi seed)
| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@genz.vn | admin1234 |
| User | alice@genz.vn | alice1234 |

Promote admin thủ công:
```sql
UPDATE users SET role='admin' WHERE email='admin@genz.vn';
```

## 📡 API Endpoints (18 endpoints)

### Public
- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/services` (filter/sort/paginate), `GET /api/services/:id`
- `GET /api/services/:id/reviews`

### Auth required
- `POST /api/auth/logout`
- `GET/PUT /api/users/profile`, `PUT /api/users/change-password`
- `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/:id`
- `POST /api/projects/:id/services`, `DELETE /api/projects/:id/services/:service_id`
- `GET /api/favorites`, `POST/DELETE /api/favorites/:service_id`
- `POST /api/services/:id/reviews`

### Admin only
- `POST/PUT/DELETE /api/services/:id`

## 🧪 Testing

### Backend
```bash
# Integration tests (real MySQL, no mocks)
go test ./tests/ -v -count=1

# Coverage
go test ./tests/ -coverpkg=./internal/... -coverprofile=coverage.out
go tool cover -func=coverage.out
# → 70.1%
```

### Full smoke test (88 API cases via HTTP)
```bash
# Backend phải chạy
bash tests/manual_smoke.sh
# → 88 passed / 0 failed
```

### Frontend
```bash
cd web
npx tsc -b              # TypeScript check
npm run build           # Production build
```

## 📦 Build production

### Backend
```bash
go build -o genz-api ./cmd/api
./genz-api
```

### Frontend
```bash
cd web
npm run build           # → web/dist/
npm run preview         # preview locally
```

## 📁 Tài liệu thêm
- `plans/260519-genz-lamcuoi-backend/` — Implementation plan 6 phases
- `docs/research/go-gin-stack-research.md` — Research stack
- `web/README.md` — Frontend-specific guide
- `web/docs/screenshots/` — UI screenshots

## ✨ Features đã implement

### Bảo mật
- Password không leak (bcrypt hash + `json:"-"`)
- JWT validate + auto-logout khi 401
- Admin guard + cross-user 404 (không leak existence)
- Profile update whitelist field (chống escalate role/email)
- Review response DTO (không leak email/phone reviewer)

### UX
- Toast notification mọi action
- Form validation real-time tiếng Việt
- Code splitting lazy load
- URL params sync filter (share link giữ state)
- Search debounce 350ms
- Empty states + skeleton loading
- Responsive mobile-first

### Business logic
- Project total_cost auto-calculate sau khi add/remove services
- Favorite idempotent (POST nhiều lần chỉ tạo 1 row)
- Review upsert (1 user 1 review/service)
- Budget tracker với cảnh báo vượt ngân sách
