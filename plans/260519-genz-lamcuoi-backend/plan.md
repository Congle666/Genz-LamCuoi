# Plan: GenZ-LamCuoi Backend REST API

**Date:** 2026-05-19
**Stack:** Go 1.22+ / Gin / GORM / MySQL (XAMPP) / JWT / bcrypt / godotenv / validator v10
**Architecture:** Simple layered (handlers → GORM models direct, no repo/service layer)
**Status:** Planning

---

## Context Links

- Research: `d:/GenZ-LamCuoi/docs/research/go-gin-stack-research.md`
- Dev rules: `d:/GenZ-LamCuoi/.claude/workflows/development-rules.md`

## Objective

Backend-only REST API cho nền tảng quản lý dịch vụ trang trí đám cưới. 2 role (`user`, `admin`). 6 nhóm endpoint: auth, users, services, projects (+ project_services), favorites, reviews. KISS: bỏ qua repository/service layer — handlers gọi GORM trực tiếp. YAGNI: không refresh token, không soft delete, không file upload.

## Final Folder Layout

```
genz-lamcuoi/
├── cmd/api/main.go
├── internal/
│   ├── config/       # env + DB connection
│   ├── models/       # GORM models
│   ├── dto/          # request/response structs + validator tags
│   ├── handlers/     # Gin HTTP handlers
│   ├── middleware/   # JWT auth, admin guard, CORS
│   ├── routes/       # router setup
│   └── utils/        # JWT, password, response envelope, pagination
├── migrations/       # bootstrap SQL (CREATE DATABASE)
├── tests/            # integration tests
├── .env.example
├── .gitignore
├── go.mod
└── README.md
```

## Phases

| #  | Phase                                                            | Status      | Depends on |
|----|------------------------------------------------------------------|-------------|------------|
| 01 | [Bootstrap & Config](./phase-01-bootstrap.md)                     | Not started | —          |
| 02 | [Models & Auth (JWT)](./phase-02-models-auth.md)                  | Not started | 01         |
| 03 | [Users & Services CRUD](./phase-03-users-services.md)             | Not started | 02         |
| 04 | [Projects & Favorites](./phase-04-projects-favorites.md)          | Not started | 03         |
| 05 | [Reviews](./phase-05-reviews.md)                                  | Not started | 03         |
| 06 | [Integration Testing](./phase-06-testing.md)                      | Not started | 02-05      |

## Cross-Cutting Conventions

- **Response envelope** (mọi response, kể cả error):
  ```json
  { "success": true, "message": "OK", "data": <any>, "error": "" }
  ```
- **Pagination** (list endpoints): `?page=1&limit=10` → response wrap thêm `meta: {page, limit, total, total_pages}`.
- **JWT** header `Authorization: Bearer <token>`, HS256, expiry 24h, claims: `user_id`, `email`, `role`.
- **Password**: bcrypt cost 12, hash trong `BeforeCreate` hook.
- **Validation**: `validator/v10` qua `c.ShouldBindJSON`, trả về 422 nếu fail.
- **Status codes**: 200 OK, 201 Created, 204 No Content, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable Entity, 500 Internal.

## Unresolved Questions

1. Reviews: cho phép user review cùng service nhiều lần hay chỉ 1 lần? → đề xuất 1 lần (UNIQUE constraint), update thay vì tạo mới.
2. Logout: server-side blacklist hay chỉ client xoá token? → KISS = client-side discard, endpoint chỉ trả 200 OK.
3. Project status: enum cố định (`planning`, `confirmed`, `completed`, `cancelled`) hay free string? → đề xuất enum hard-coded ở DTO layer.
