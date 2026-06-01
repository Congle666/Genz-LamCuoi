# Phase 06 — Integration Testing

## Context Links

- Parent plan: `./plan.md`
- Prev phases: 01-05 (tất cả endpoints đã có)
- Research §9 (transaction rollback): `d:/GenZ-LamCuoi/docs/research/go-gin-stack-research.md`

## Overview

- **Date:** 2026-05-19
- **Priority:** Medium-High (yêu cầu để chứng minh code đúng)
- **Status:** Not started
- **Estimated effort:** 4-5 giờ

## Key Insights

- **Integration test > unit test** cho project size này — verify handler+GORM+DB cùng lúc tốn ít công sức hơn mock layer.
- DB test riêng (`genz_lamcuoi_test`) — KHÔNG dùng DB dev → tránh nhiễm data. User PHẢI tạo DB này thủ công trong XAMPP (giống DB chính).
- **Truncate strategy** (DELETE tất cả rows trong `setup`) đơn giản hơn transaction rollback per-test khi có nested transactions của handler. Trade-off: chậm hơn nhưng dễ debug.
- `httptest.NewRecorder` + `router.ServeHTTP` cho phép test full HTTP layer mà không cần listen port.
- `stretchr/testify` cung cấp `assert.Equal`, `assert.JSONEq` rất tiện.

## Requirements

1. Tạo DB test riêng `genz_lamcuoi_test` (manual setup).
2. Test helper `tests/setup.go`:
   - Connect test DB, auto-migrate.
   - Truncate all tables giữa các test.
   - Build Gin router với routes giống production.
   - Helper tạo user/admin + lấy JWT token.
3. Integration test cho từng nhóm endpoint:
   - `tests/auth_test.go` — register, login, logout, duplicate email.
   - `tests/users_test.go` — profile, change password.
   - `tests/services_test.go` — CRUD, filter, admin guard.
   - `tests/projects_test.go` — CRUD + add/remove service, cross-user 404.
   - `tests/favorites_test.go` — add, list, remove, idempotency.
   - `tests/reviews_test.go` — create, upsert, list with sort.
4. Coverage target: ≥ 70% trên `internal/handlers` package.

## Architecture

### `.env.test` (giống `.env` nhưng DB khác)

```
APP_ENV=test
APP_PORT=0
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=
DB_NAME=genz_lamcuoi_test
JWT_SECRET=test-secret-key-do-not-use-in-prod-32-chars
JWT_EXPIRY_HOURS=24
CORS_ALLOW_ORIGINS=*
```

### `tests/setup.go`

```go
package tests

import (
    "bytes"
    "encoding/json"
    "net/http"
    "net/http/httptest"
    "testing"

    "github.com/gin-gonic/gin"
    "github.com/joho/godotenv"
    "github.com/stretchr/testify/require"
    "gorm.io/gorm"

    "github.com/genz/lamcuoi/internal/config"
    "github.com/genz/lamcuoi/internal/models"
    "github.com/genz/lamcuoi/internal/routes"
)

var (
    testDB     *gorm.DB
    testRouter *gin.Engine
    testCfg    *config.Config
)

func TestMain(m *testing.M) {
    _ = godotenv.Load("../.env.test")
    cfg, err := config.Load()
    if err != nil { panic(err) }
    db, err := config.NewDB(cfg)
    if err != nil { panic(err) }
    if err := models.AutoMigrate(db); err != nil { panic(err) }

    testCfg, testDB = cfg, db
    gin.SetMode(gin.TestMode)
    testRouter = gin.New()
    routes.Register(testRouter, testDB, testCfg)

    code := m.Run()
    os.Exit(code)
}

func resetDB(t *testing.T) {
    t.Helper()
    // Order matters due to FK constraints
    tables := []string{"favorites", "reviews", "project_services", "projects", "services", "users"}
    for _, tbl := range tables {
        require.NoError(t, testDB.Exec("DELETE FROM "+tbl).Error)
    }
}

// HTTP helpers ----------------------------------------------------------

func doJSON(method, path string, body any, token string) *httptest.ResponseRecorder {
    var buf bytes.Buffer
    if body != nil { _ = json.NewEncoder(&buf).Encode(body) }
    req := httptest.NewRequest(method, path, &buf)
    req.Header.Set("Content-Type", "application/json")
    if token != "" { req.Header.Set("Authorization", "Bearer "+token) }
    rec := httptest.NewRecorder()
    testRouter.ServeHTTP(rec, req)
    return rec
}

func decode(t *testing.T, rec *httptest.ResponseRecorder, out any) {
    t.Helper()
    require.NoError(t, json.Unmarshal(rec.Body.Bytes(), out))
}

// Fixture helpers -------------------------------------------------------

func createUser(t *testing.T, email, password, role string) (uint, string) {
    t.Helper()
    u := models.User{Email: email, Password: password, Name: "Test " + email, Role: role}
    require.NoError(t, testDB.Create(&u).Error)
    tok, err := utils.GenerateToken(testCfg, u.ID, u.Email, u.Role)
    require.NoError(t, err)
    return u.ID, tok
}

func createService(t *testing.T, name string, price float64, category string) uint {
    t.Helper()
    s := models.Service{Name: name, Price: price, Category: category}
    require.NoError(t, testDB.Create(&s).Error)
    return s.ID
}
```

### Sample test file: `tests/auth_test.go`

```go
func TestRegister_Success(t *testing.T) {
    resetDB(t)
    rec := doJSON("POST", "/api/auth/register", gin.H{
        "email": "a@b.com", "password": "secret123", "name": "Alice",
    }, "")
    require.Equal(t, http.StatusCreated, rec.Code)

    var resp struct {
        Success bool `json:"success"`
        Data struct {
            Token string `json:"token"`
            User  struct{ ID uint; Email, Role string } `json:"user"`
        } `json:"data"`
    }
    decode(t, rec, &resp)
    require.True(t, resp.Success)
    require.NotEmpty(t, resp.Data.Token)
    require.Equal(t, "a@b.com", resp.Data.User.Email)
    require.Equal(t, "user", resp.Data.User.Role)
}

func TestRegister_DuplicateEmail(t *testing.T) {
    resetDB(t)
    createUser(t, "dup@b.com", "x", "user")
    rec := doJSON("POST", "/api/auth/register", gin.H{
        "email": "dup@b.com", "password": "secret123", "name": "Bob",
    }, "")
    require.Equal(t, http.StatusConflict, rec.Code)
}

func TestLogin_Success(t *testing.T) {
    resetDB(t)
    // password will be hashed by BeforeCreate hook
    _, _ = createUser(t, "login@b.com", "secret123", "user")
    rec := doJSON("POST", "/api/auth/login", gin.H{
        "email": "login@b.com", "password": "secret123",
    }, "")
    require.Equal(t, http.StatusOK, rec.Code)
}

func TestLogin_WrongPassword(t *testing.T) {
    resetDB(t)
    createUser(t, "x@b.com", "secret123", "user")
    rec := doJSON("POST", "/api/auth/login", gin.H{
        "email": "x@b.com", "password": "WRONG",
    }, "")
    require.Equal(t, http.StatusUnauthorized, rec.Code)
}
```

### Sample test file: `tests/services_test.go`

```go
func TestServices_List_Public(t *testing.T) {
    resetDB(t)
    createService(t, "Hoa cuoi", 500000, "flowers")
    createService(t, "Quay tiec", 2000000, "catering")

    rec := doJSON("GET", "/api/services?page=1&limit=10", nil, "")
    require.Equal(t, http.StatusOK, rec.Code)
}

func TestServices_Create_AdminOnly(t *testing.T) {
    resetDB(t)
    _, userTok  := createUser(t, "u@x.com", "p", "user")
    _, adminTok := createUser(t, "a@x.com", "p", "admin")

    payload := gin.H{"name": "Trang tri", "price": 100000, "category": "decor"}

    rec := doJSON("POST", "/api/services", payload, userTok)
    require.Equal(t, http.StatusForbidden, rec.Code)

    rec = doJSON("POST", "/api/services", payload, adminTok)
    require.Equal(t, http.StatusCreated, rec.Code)
}

func TestServices_Filter_ByCategory(t *testing.T) {
    resetDB(t)
    createService(t, "A", 100, "flowers")
    createService(t, "B", 200, "catering")
    createService(t, "C", 300, "flowers")

    rec := doJSON("GET", "/api/services?category=flowers", nil, "")
    require.Equal(t, http.StatusOK, rec.Code)
    // assert response data has 2 items, meta.total == 2
}
```

### Sample test file: `tests/projects_test.go`

```go
func TestProjects_CrossUser_NotFound(t *testing.T) {
    resetDB(t)
    uidA, tokA := createUser(t, "a@x.com", "p", "user")
    _, tokB    := createUser(t, "b@x.com", "p", "user")

    // A creates project
    rec := doJSON("POST", "/api/projects", gin.H{"project_name": "Wedding A"}, tokA)
    require.Equal(t, http.StatusCreated, rec.Code)
    var created struct{ Data struct{ ID uint } `json:"data"` }
    decode(t, rec, &created)

    // B tries to read → 404 (not 403)
    rec = doJSON("GET", "/api/projects/"+strconv.Itoa(int(created.Data.ID)), nil, tokB)
    require.Equal(t, http.StatusNotFound, rec.Code)
    _ = uidA
}

func TestProjects_AddService_ComputesTotal(t *testing.T) {
    resetDB(t)
    _, tok := createUser(t, "a@x.com", "p", "user")
    sid := createService(t, "Hoa", 500000, "flowers")

    rec := doJSON("POST", "/api/projects", gin.H{"project_name": "W"}, tok)
    var created struct{ Data struct{ ID uint } `json:"data"` }
    decode(t, rec, &created)
    pid := strconv.Itoa(int(created.Data.ID))

    rec = doJSON("POST", "/api/projects/"+pid+"/services",
        gin.H{"service_id": sid, "quantity": 3}, tok)
    require.Equal(t, http.StatusCreated, rec.Code)

    rec = doJSON("GET", "/api/projects/"+pid, nil, tok)
    var detail struct {
        Data struct {
            TotalCost float64 `json:"total_cost"`
        } `json:"data"`
    }
    decode(t, rec, &detail)
    require.Equal(t, 1500000.0, detail.Data.TotalCost)
}
```

### Sample test file: `tests/reviews_test.go`

```go
func TestReviews_Upsert_OnSecondPost(t *testing.T) {
    resetDB(t)
    _, tok := createUser(t, "a@x.com", "p", "user")
    sid := createService(t, "Hoa", 500000, "flowers")

    path := "/api/services/" + strconv.Itoa(int(sid)) + "/reviews"
    rec := doJSON("POST", path, gin.H{"rating": 5, "comment": "great"}, tok)
    require.Equal(t, http.StatusCreated, rec.Code)

    rec = doJSON("POST", path, gin.H{"rating": 3, "comment": "ok"}, tok)
    require.Equal(t, http.StatusCreated, rec.Code)

    var count int64
    testDB.Model(&models.Review{}).Count(&count)
    require.Equal(t, int64(1), count) // upsert, not insert
}

func TestReviews_List_PublicNoLeak(t *testing.T) {
    resetDB(t)
    uid, tok := createUser(t, "secret@x.com", "p", "user")
    sid := createService(t, "Hoa", 500000, "flowers")
    doJSON("POST", "/api/services/"+strconv.Itoa(int(sid))+"/reviews",
        gin.H{"rating": 5, "comment": "x"}, tok)

    rec := doJSON("GET", "/api/services/"+strconv.Itoa(int(sid))+"/reviews", nil, "")
    require.Equal(t, http.StatusOK, rec.Code)
    require.NotContains(t, rec.Body.String(), "secret@x.com") // no email leak
    require.NotContains(t, rec.Body.String(), "password")
    _ = uid
}
```

## Related Code Files (will create)

- `d:/GenZ-LamCuoi/.env.test`
- `d:/GenZ-LamCuoi/tests/setup.go`
- `d:/GenZ-LamCuoi/tests/auth_test.go`
- `d:/GenZ-LamCuoi/tests/users_test.go`
- `d:/GenZ-LamCuoi/tests/services_test.go`
- `d:/GenZ-LamCuoi/tests/projects_test.go`
- `d:/GenZ-LamCuoi/tests/favorites_test.go`
- `d:/GenZ-LamCuoi/tests/reviews_test.go`
- `d:/GenZ-LamCuoi/migrations/002_create_test_database.sql` (chứa `CREATE DATABASE IF NOT EXISTS genz_lamcuoi_test ...`)

## Implementation Steps

1. Cài deps test: `go get github.com/stretchr/testify`.
2. Trong XAMPP: tạo DB `genz_lamcuoi_test` (chạy `migrations/002_create_test_database.sql`).
3. Tạo `.env.test` (đảm bảo trong `.gitignore`).
4. Implement `tests/setup.go`: `TestMain`, `resetDB`, HTTP helpers, fixture helpers.
5. Implement `tests/auth_test.go` — ≥ 4 test (register success, register dup, login success, login wrong password).
6. Implement `tests/users_test.go` — get profile (auth + unauth), update profile, change password wrong old.
7. Implement `tests/services_test.go` — list public, get by id, create admin-only, update, delete, filter category, filter price range, sort, pagination meta.
8. Implement `tests/projects_test.go` — CRUD, cross-user 404, add service computes total, remove service, delete cascades.
9. Implement `tests/favorites_test.go` — add, list, remove, idempotency double-add.
10. Implement `tests/reviews_test.go` — create, upsert single-row, list sort newest/highest, no email leak.
11. Run `go test ./tests/... -v` — tất cả pass.
12. Generate coverage: `go test ./... -coverprofile=coverage.out -coverpkg=./internal/...` → check ≥ 70%.

## Todo List

- [ ] Cài `testify`
- [ ] Tạo DB `genz_lamcuoi_test` trong XAMPP
- [ ] `.env.test` (đảm bảo `.gitignore` cover)
- [ ] `tests/setup.go` với TestMain + helpers
- [ ] `tests/auth_test.go` (≥ 4 case)
- [ ] `tests/users_test.go` (≥ 3 case)
- [ ] `tests/services_test.go` (≥ 6 case incl. filter/sort/paginate/admin guard)
- [ ] `tests/projects_test.go` (≥ 5 case incl. cross-user, total compute, cascade)
- [ ] `tests/favorites_test.go` (≥ 3 case incl. idempotency)
- [ ] `tests/reviews_test.go` (≥ 3 case incl. upsert, no leak)
- [ ] `go test ./tests/... -v` all pass
- [ ] Coverage ≥ 70% trên `internal/handlers`

## Success Criteria

- `go test ./tests/... -v` exit code 0.
- Mỗi test bắt đầu bằng `resetDB(t)` → không phụ thuộc thứ tự execution.
- Test cross-user trả 404 (KHÔNG 403).
- Test upsert review chứng minh DB chỉ có 1 row.
- Test password not exposed: `response.Body` không chứa `password` field.
- Coverage report show ≥ 70% trên handlers.
- Test run dưới 30 giây.

## Risk Assessment

| Risk | Mitigation |
|------|------------|
| Tests xài DB dev → mất dữ liệu | Hard-code path `.env.test`; PANIC trong `TestMain` nếu `DB_NAME` không chứa `_test` |
| Tests chạy song song gây race | Mặc định Go test trong cùng package chạy serial; KHÔNG dùng `t.Parallel()` |
| Bcrypt 12 rounds × N test → slow | Có thể giảm cost xuống 4 trong `.env.test` (cần override config) — optional |
| FK error khi truncate users trước projects | `resetDB` thứ tự reverse FK: favorites → reviews → project_services → projects → services → users |
| `httptest` không gọi middleware đúng | Đảm bảo `routes.Register` apply đầy đủ middleware giống production |

## Security Considerations

- `.env.test` MUST in `.gitignore`.
- Test JWT secret riêng (KHÔNG dùng prod secret).
- Test DB riêng — tránh xoá data thật.
- Test verify "no email/password leak" trong public response.
- Test verify cross-user authorization (User A KHÔNG đọc/sửa được tài nguyên của User B).

## Next Steps

→ Hoàn tất MVP. Optional improvements (không nằm trong scope plan này):
   - Rate limiting middleware (e.g. `ulule/limiter`).
   - File upload cho service images (S3 or local disk).
   - Email verification flow + forgot password.
   - Refresh token rotation.
   - Structured logging với zap.
   - OpenAPI/Swagger doc generation (`swaggo/swag`).
   - Soft delete cho services/reviews với `gorm.DeletedAt`.
   - CI workflow (GitHub Actions chạy `go test`, lint với `golangci-lint`).
