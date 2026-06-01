# Phase 01 — Bootstrap & Config

## Context Links

- Parent plan: `./plan.md`
- Research §1, §5, §8: `d:/GenZ-LamCuoi/docs/research/go-gin-stack-research.md`

## Overview

- **Date:** 2026-05-19
- **Priority:** Critical (blocker cho mọi phase sau)
- **Status:** Not started
- **Estimated effort:** 1-2 giờ

## Key Insights

- `go mod init` lấy module path `github.com/genz/lamcuoi` (hoặc tuỳ user — KHÔNG dùng `_` trong path).
- `godotenv` nhẹ hơn `viper` — đủ dùng cho project học tập.
- MySQL DSN format: `user:pass@tcp(host:port)/dbname?charset=utf8mb4&parseTime=True&loc=Local`.
- Phải tạo DB `genz_lamcuoi` thủ công trong XAMPP phpMyAdmin TRƯỚC khi chạy app (Go không tự `CREATE DATABASE`, chỉ `CREATE TABLE`).
- `gin.Default()` đã include logger + recovery middleware — không cần tự viết.

## Requirements

1. Go module khởi tạo, deps cài đầy đủ.
2. Folder structure đúng layout trong `plan.md`.
3. `.env.example` đủ var cho dev + prod.
4. `config.Load()` đọc env, fail-fast nếu thiếu var bắt buộc (`JWT_SECRET`, `DB_*`).
5. `config.NewDB()` mở GORM connection, ping thành công.
6. `main.go` boot Gin server, có route `GET /api/health` trả `{success: true, data: "ok"}`.
7. `go run cmd/api/main.go` phải chạy được, listen port 8080.

## Architecture

### Dependencies (`go.mod`)

```go
require (
    github.com/gin-gonic/gin v1.10.0
    github.com/gin-contrib/cors v1.7.2
    github.com/go-playground/validator/v10 v10.22.0
    github.com/golang-jwt/jwt/v5 v5.2.1
    github.com/joho/godotenv v1.5.1
    golang.org/x/crypto v0.27.0
    gorm.io/driver/mysql v1.5.7
    gorm.io/gorm v1.25.12
)
```

### `.env.example`

```
APP_ENV=development
APP_PORT=8080

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=
DB_NAME=genz_lamcuoi

JWT_SECRET=change-me-please-use-a-32-byte-random-string
JWT_EXPIRY_HOURS=24

CORS_ALLOW_ORIGINS=*
```

### `internal/config/config.go`

```go
package config

type Config struct {
    AppEnv          string
    AppPort         string
    DBHost, DBPort, DBUser, DBPass, DBName string
    JWTSecret       string
    JWTExpiryHours  int
    CORSAllowOrigins string
}

func Load() (*Config, error) {
    _ = godotenv.Load() // ignore if .env missing in prod
    cfg := &Config{ /* read os.Getenv(...) */ }
    if cfg.JWTSecret == "" || cfg.DBName == "" {
        return nil, fmt.Errorf("missing required env vars")
    }
    return cfg, nil
}

func (c *Config) DSN() string {
    return fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
        c.DBUser, c.DBPass, c.DBHost, c.DBPort, c.DBName)
}
```

### `internal/config/database.go`

```go
func NewDB(cfg *Config) (*gorm.DB, error) {
    db, err := gorm.Open(mysql.Open(cfg.DSN()), &gorm.Config{})
    if err != nil { return nil, err }
    sqlDB, _ := db.DB()
    sqlDB.SetMaxOpenConns(25)
    sqlDB.SetMaxIdleConns(5)
    sqlDB.SetConnMaxLifetime(5 * time.Minute)
    return db, nil
}
```

### `internal/utils/response.go`

```go
package utils

type Envelope struct {
    Success bool        `json:"success"`
    Message string      `json:"message"`
    Data    interface{} `json:"data,omitempty"`
    Error   string      `json:"error,omitempty"`
    Meta    *Meta       `json:"meta,omitempty"`
}

type Meta struct {
    Page, Limit, Total, TotalPages int
}

func OK(c *gin.Context, data interface{})         { c.JSON(200, Envelope{Success: true, Message: "OK", Data: data}) }
func Created(c *gin.Context, data interface{})    { c.JSON(201, Envelope{Success: true, Message: "Created", Data: data}) }
func BadRequest(c *gin.Context, msg string)       { c.JSON(400, Envelope{Success: false, Error: msg}) }
func Unauthorized(c *gin.Context, msg string)     { c.JSON(401, Envelope{Success: false, Error: msg}) }
func Forbidden(c *gin.Context, msg string)        { c.JSON(403, Envelope{Success: false, Error: msg}) }
func NotFound(c *gin.Context, msg string)         { c.JSON(404, Envelope{Success: false, Error: msg}) }
func Conflict(c *gin.Context, msg string)         { c.JSON(409, Envelope{Success: false, Error: msg}) }
func ValidationError(c *gin.Context, msg string)  { c.JSON(422, Envelope{Success: false, Error: msg}) }
func InternalError(c *gin.Context, msg string)    { c.JSON(500, Envelope{Success: false, Error: msg}) }
```

### `cmd/api/main.go` (skeleton)

```go
func main() {
    cfg, err := config.Load()
    if err != nil { log.Fatal(err) }

    db, err := config.NewDB(cfg)
    if err != nil { log.Fatal(err) }
    _ = db // used in phase 02

    r := gin.Default()
    r.Use(middleware.CORS(cfg))

    api := r.Group("/api")
    api.GET("/health", func(c *gin.Context) {
        utils.OK(c, gin.H{"status": "ok"})
    })

    log.Printf("listening on :%s", cfg.AppPort)
    r.Run(":" + cfg.AppPort)
}
```

### `internal/middleware/cors.go`

```go
func CORS(cfg *config.Config) gin.HandlerFunc {
    return cors.New(cors.Config{
        AllowOrigins: strings.Split(cfg.CORSAllowOrigins, ","),
        AllowMethods: []string{"GET","POST","PUT","DELETE","PATCH","OPTIONS"},
        AllowHeaders: []string{"Origin","Content-Type","Authorization"},
        AllowCredentials: false,
        MaxAge: 12 * time.Hour,
    })
}
```

## Related Code Files (will create)

- `d:/GenZ-LamCuoi/go.mod`
- `d:/GenZ-LamCuoi/.env.example`
- `d:/GenZ-LamCuoi/.gitignore`
- `d:/GenZ-LamCuoi/README.md`
- `d:/GenZ-LamCuoi/cmd/api/main.go`
- `d:/GenZ-LamCuoi/internal/config/config.go`
- `d:/GenZ-LamCuoi/internal/config/database.go`
- `d:/GenZ-LamCuoi/internal/utils/response.go`
- `d:/GenZ-LamCuoi/internal/middleware/cors.go`
- `d:/GenZ-LamCuoi/migrations/001_create_database.sql` (chứa `CREATE DATABASE IF NOT EXISTS genz_lamcuoi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`)

## Implementation Steps

1. Tạo folder structure trống theo layout trong `plan.md` (tạo tất cả thư mục `internal/*`, `cmd/api`, `migrations`, `tests`).
2. Khởi tạo Go module: `go mod init github.com/genz/lamcuoi`.
3. Cài deps: chạy lần lượt `go get` cho từng dòng trong `go.mod` block ở trên. Hoặc tạo `go.mod` trực tiếp rồi `go mod tidy`.
4. Tạo `.gitignore` (loại trừ `.env`, `*.exe`, `tmp/`, `vendor/`).
5. Tạo `.env.example` (copy block ở trên), hướng dẫn user copy sang `.env` thực.
6. Tạo `migrations/001_create_database.sql` để user chạy 1 lần trong phpMyAdmin.
7. Implement `internal/config/config.go` với struct + `Load()` + `DSN()`.
8. Implement `internal/config/database.go` với `NewDB()` + connection pool config.
9. Implement `internal/utils/response.go` với envelope + helpers.
10. Implement `internal/middleware/cors.go` (CORS từ env).
11. Implement `cmd/api/main.go` skeleton với health endpoint.
12. Trong XAMPP: start MySQL, chạy SQL ở bước 6 để tạo DB.
13. Test: `go run cmd/api/main.go` → `curl http://localhost:8080/api/health` phải trả `{"success":true,...}`.

## Todo List

- [ ] Tạo folder structure
- [ ] `go mod init` + cài deps
- [ ] `.gitignore`, `.env.example`, `README.md` (chỉ note quick start)
- [ ] `migrations/001_create_database.sql`
- [ ] `internal/config/config.go`
- [ ] `internal/config/database.go`
- [ ] `internal/utils/response.go`
- [ ] `internal/middleware/cors.go`
- [ ] `cmd/api/main.go` với health endpoint
- [ ] Verify server boot + health endpoint hoạt động + DB ping OK

## Success Criteria

- `go build ./...` không lỗi.
- `go run cmd/api/main.go` chạy, không panic.
- `curl localhost:8080/api/health` → 200, body `{"success":true,"message":"OK","data":{"status":"ok"}}`.
- DB connect thành công (log không có lỗi).
- `.env` không bị commit (kiểm tra `.gitignore`).

## Risk Assessment

| Risk | Mitigation |
|------|------------|
| MySQL XAMPP chưa start → connection fail | Log rõ lỗi, hướng dẫn trong README |
| Go path conflict (Windows backslash) | Dùng forward slash trong import |
| Port 8080 đã bị chiếm | Cho phép override qua `APP_PORT` env |
| GORM bản mới breaking change | Pin version trong go.mod theo phiên bản trong Architecture |

## Security Considerations

- `.env` PHẢI ở trong `.gitignore`. Chỉ commit `.env.example` không chứa secret.
- `JWT_SECRET` mặc định trong `.env.example` phải là placeholder, kèm note "min 32 chars random".
- DB password rỗng (XAMPP default) chỉ chấp nhận cho dev local — README nhắc rõ.
- CORS `*` chỉ cho dev; production phải override env thành domain cụ thể.

## Next Steps

→ [Phase 02 — Models & Auth](./phase-02-models-auth.md): tạo GORM models, auto-migrate, implement JWT auth flow.
