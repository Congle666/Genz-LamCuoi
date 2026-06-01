# GenZ Làm Cưới — Frontend

Frontend cho nền tảng quản lý dịch vụ trang trí đám cưới. SPA chạy độc lập, gọi backend Go Gin qua REST API.

## Stack
- **React 18** + **TypeScript** + **Vite**
- **TailwindCSS** + **Lucide React** icons
- **React Router v6** (routing với code-splitting)
- **TanStack Query v5** (server state + caching)
- **Axios** (HTTP client với JWT interceptor)
- **React Hook Form** + **Zod** (form validation)
- **React Hot Toast** (notifications)

## Quick Start

### 1. Cài đặt deps
```bash
cd d:/GenZ-LamCuoi-FE
npm install
```

### 2. Đảm bảo backend chạy
```bash
cd d:/GenZ-LamCuoi
go run cmd/api/main.go
# → http://localhost:9090
```

### 3. Chạy frontend
```bash
cd d:/GenZ-LamCuoi-FE
npm run dev
# → http://localhost:5173
```

Vite proxy `/api/*` → backend port 9090 (không cần CORS workaround).

### 4. Build production
```bash
npm run build      # → dist/
npm run preview    # preview dist/
```

## Tài khoản demo (sau khi seed)

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@genz.vn | admin1234 |
| User | alice@genz.vn | alice1234 |

Seed admin: chạy SQL `UPDATE users SET role='admin' WHERE email='admin@genz.vn';`
Seed services: chạy file `d:/GenZ-LamCuoi/migrations/002_seed_services.sql`.

## Cấu trúc

```
src/
├── api/                  # axios client + endpoint definitions
├── components/
│   ├── ui/               # Button, Input, Card, Modal, Spinner, Badge, Pagination, StarRating, EmptyState
│   ├── layout/           # Navbar, Footer, MainLayout
│   └── feature/          # ServiceCard, ReviewItem
├── context/              # AuthContext (login/logout/refresh)
├── hooks/                # useFavoriteToggle
├── lib/                  # cn (clsx+tailwind-merge), format (VND, date)
├── pages/                # 9 pages (Home, Services, ServiceDetail, Login, Register, Profile, Projects, ProjectDetail, Favorites, admin/AdminServices)
├── routes/               # ProtectedRoute (auth + admin guard)
├── types/                # API types khớp backend response
├── App.tsx               # Routes definition
├── main.tsx              # Providers: QueryClient, Router, Auth, Toaster
└── index.css             # Tailwind + custom layer
```

## Routes

**Public**
- `/` — Landing page (hero, features, featured services, CTA)
- `/services` — Danh sách dịch vụ (filter category/giá, sort, search, pagination)
- `/services/:id` — Chi tiết dịch vụ + reviews
- `/login`, `/register`

**Auth required**
- `/profile` — Hồ sơ + đổi mật khẩu (2 tabs)
- `/projects` — Danh sách dự án cưới của user
- `/projects/:id` — Chi tiết dự án + add/remove dịch vụ + total cost
- `/favorites` — Dịch vụ đã yêu thích

**Admin only**
- `/admin/services` — CRUD dịch vụ với search + pagination

## API Integration

JWT lưu trong `localStorage` key `genz_token`. Axios interceptor:
- Inject `Authorization: Bearer <token>` cho mọi request
- 401 → auto-clear token + redirect `/login?expired=1`

## Features

- **Toast notifications** mọi action (success/error) qua `react-hot-toast`
- **Form validation** real-time bằng React Hook Form + Zod
- **Code splitting** — mỗi page lazy-load
- **Responsive** mobile + tablet + desktop
- **Search debounce** 350ms trên Services page
- **URL params** đồng bộ filters (share link giữ state)
- **Optimistic UI patterns** qua TanStack Query invalidation
- **Empty states** thân thiện ở mọi list
