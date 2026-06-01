# Phase 02 — Models & Auth (JWT)

## Context Links

- Parent plan: `./plan.md`
- Prev: `./phase-01-bootstrap.md`
- Research §2, §3, §4: `d:/GenZ-LamCuoi/docs/research/go-gin-stack-research.md`

## Overview

- **Date:** 2026-05-19
- **Priority:** Critical (auth là gate cho mọi endpoint protected)
- **Status:** Not started
- **Estimated effort:** 3-4 giờ

## Key Insights

- GORM auto-migrate đủ dùng — KHÔNG cần migration tool riêng (golang-migrate) cho project học.
- `BeforeCreate` hook trên User hash password tự động → tránh hash thủ công ở handler.
- JWT v5 (`golang-jwt/jwt/v5`) dùng `jwt.RegisteredClaims` (không phải `StandardClaims` của v4).
- Logout server-side phức tạp (cần blacklist/Redis) — KISS: chỉ trả 200, client tự xoá token.
- Admin middleware = JWT middleware + check role — KHÔNG được áp dụng admin middleware mà chưa qua JWT trước.

## Requirements

1. 6 GORM models: `User`, `Service`, `Project`, `ProjectService`, `Review`, `Favorite`.
2. Auto-migrate khi boot app.
3. Password hash bcrypt cost 12 qua `BeforeCreate` hook.
4. JWT util: `GenerateToken(userID, email, role)`, `ParseToken(tokenStr) (*Claims, error)`.
5. JWT middleware: extract Bearer token, parse, inject `userID`, `email`, `role` vào `gin.Context`.
6. Admin middleware: chạy SAU JWT middleware, check `role == "admin"` → 403 nếu không.
7. Endpoints:
   - `POST /api/auth/register` → tạo user (role mặc định `user`), trả token + user info.
   - `POST /api/auth/login` → verify email+password, trả token + user info.
   - `POST /api/auth/logout` → 200 OK (no-op server-side).

## Architecture

### Models (`internal/models/*.go`)

```go
// internal/models/user.go
type User struct {
    ID        uint           `gorm:"primaryKey" json:"id"`
    Email     string         `gorm:"size:191;uniqueIndex;not null" json:"email"`
    Password  string         `gorm:"size:255;not null" json:"-"`
    Name      string         `gorm:"size:100;not null" json:"name"`
    Phone     string         `gorm:"size:20" json:"phone"`
    Address   string         `gorm:"size:255" json:"address"`
    Role      string         `gorm:"size:20;default:'user';not null" json:"role"`
    CreatedAt time.Time      `json:"created_at"`
    UpdatedAt time.Time      `json:"updated_at"`
}

func (u *User) BeforeCreate(tx *gorm.DB) error {
    if u.Password != "" && !strings.HasPrefix(u.Password, "$2a$") {
        h, err := bcrypt.GenerateFromPassword([]byte(u.Password), 12)
        if err != nil { return err }
        u.Password = string(h)
    }
    if u.Role == "" { u.Role = "user" }
    return nil
}
```

```go
// internal/models/service.go
type Service struct {
    ID          uint      `gorm:"primaryKey" json:"id"`
    Name        string    `gorm:"size:200;not null" json:"name"`
    Description string    `gorm:"type:text" json:"description"`
    Price       float64   `gorm:"type:decimal(12,2);not null" json:"price"`
    Category    string    `gorm:"size:50;index" json:"category"`
    Provider    string    `gorm:"size:100" json:"provider"`
    ImageURL    string    `gorm:"size:500" json:"image_url"`
    CreatedAt   time.Time `json:"created_at"`
    UpdatedAt   time.Time `json:"updated_at"`
}
```

```go
// internal/models/project.go
type Project struct {
    ID          uint      `gorm:"primaryKey" json:"id"`
    UserID      uint      `gorm:"not null;index" json:"user_id"`
    ProjectName string    `gorm:"size:200;not null" json:"project_name"`
    WeddingDate *time.Time `json:"wedding_date"`
    Location    string    `gorm:"size:255" json:"location"`
    Budget      float64   `gorm:"type:decimal(14,2);default:0" json:"budget"`
    Status      string    `gorm:"size:20;default:'planning'" json:"status"`
    CreatedAt   time.Time `json:"created_at"`
    UpdatedAt   time.Time `json:"updated_at"`

    User            User             `gorm:"constraint:OnDelete:CASCADE" json:"-"`
    ProjectServices []ProjectService `gorm:"foreignKey:ProjectID;constraint:OnDelete:CASCADE" json:"project_services,omitempty"`
}
```

```go
// internal/models/project_service.go
type ProjectService struct {
    ID         uint    `gorm:"primaryKey" json:"id"`
    ProjectID  uint    `gorm:"not null;index" json:"project_id"`
    ServiceID  uint    `gorm:"not null;index" json:"service_id"`
    Quantity   int     `gorm:"not null;default:1" json:"quantity"`
    TotalPrice float64 `gorm:"type:decimal(14,2);not null" json:"total_price"`

    Service Service `gorm:"constraint:OnDelete:RESTRICT" json:"service,omitempty"`
}
```

```go
// internal/models/review.go
type Review struct {
    ID        uint      `gorm:"primaryKey" json:"id"`
    ServiceID uint      `gorm:"not null;index;uniqueIndex:uniq_user_service" json:"service_id"`
    UserID    uint      `gorm:"not null;index;uniqueIndex:uniq_user_service" json:"user_id"`
    Rating    int       `gorm:"not null" json:"rating"` // 1..5
    Comment   string    `gorm:"type:text" json:"comment"`
    CreatedAt time.Time `json:"created_at"`

    User    User    `json:"user,omitempty"`
    Service Service `json:"-"`
}
```

```go
// internal/models/favorite.go
type Favorite struct {
    ID        uint      `gorm:"primaryKey" json:"id"`
    UserID    uint      `gorm:"not null;uniqueIndex:uniq_user_service_fav" json:"user_id"`
    ServiceID uint      `gorm:"not null;uniqueIndex:uniq_user_service_fav" json:"service_id"`
    CreatedAt time.Time `json:"created_at"`

    Service Service `json:"service,omitempty"`
}
```

### Migration helper

```go
// internal/models/migrate.go
func AutoMigrate(db *gorm.DB) error {
    return db.AutoMigrate(
        &User{}, &Service{}, &Project{},
        &ProjectService{}, &Review{}, &Favorite{},
    )
}
```

Gọi trong `main.go` ngay sau `config.NewDB(...)`.

### JWT utils (`internal/utils/jwt.go`)

```go
type Claims struct {
    UserID uint   `json:"user_id"`
    Email  string `json:"email"`
    Role   string `json:"role"`
    jwt.RegisteredClaims
}

func GenerateToken(cfg *config.Config, userID uint, email, role string) (string, error) {
    claims := Claims{
        UserID: userID, Email: email, Role: role,
        RegisteredClaims: jwt.RegisteredClaims{
            ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Duration(cfg.JWTExpiryHours) * time.Hour)),
            IssuedAt:  jwt.NewNumericDate(time.Now()),
            Issuer:    "genz-lamcuoi",
        },
    }
    return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(cfg.JWTSecret))
}

func ParseToken(cfg *config.Config, tokenStr string) (*Claims, error) {
    t, err := jwt.ParseWithClaims(tokenStr, &Claims{}, func(t *jwt.Token) (interface{}, error) {
        if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
            return nil, fmt.Errorf("unexpected signing method")
        }
        return []byte(cfg.JWTSecret), nil
    })
    if err != nil { return nil, err }
    claims, ok := t.Claims.(*Claims)
    if !ok || !t.Valid { return nil, fmt.Errorf("invalid token") }
    return claims, nil
}
```

### Middleware (`internal/middleware/auth.go`)

```go
func JWT(cfg *config.Config) gin.HandlerFunc {
    return func(c *gin.Context) {
        h := c.GetHeader("Authorization")
        if !strings.HasPrefix(h, "Bearer ") {
            utils.Unauthorized(c, "missing bearer token"); c.Abort(); return
        }
        claims, err := utils.ParseToken(cfg, strings.TrimPrefix(h, "Bearer "))
        if err != nil {
            utils.Unauthorized(c, "invalid or expired token"); c.Abort(); return
        }
        c.Set("user_id", claims.UserID)
        c.Set("email",   claims.Email)
        c.Set("role",    claims.Role)
        c.Next()
    }
}

func AdminOnly() gin.HandlerFunc {
    return func(c *gin.Context) {
        if c.GetString("role") != "admin" {
            utils.Forbidden(c, "admin only"); c.Abort(); return
        }
        c.Next()
    }
}
```

Helper để handler lấy user_id:

```go
// internal/utils/ctx.go
func CurrentUserID(c *gin.Context) uint {
    if v, ok := c.Get("user_id"); ok {
        if id, ok := v.(uint); ok { return id }
    }
    return 0
}
```

### Auth handlers (`internal/handlers/auth.go`)

```go
type AuthHandler struct {
    DB  *gorm.DB
    Cfg *config.Config
}

func (h *AuthHandler) Register(c *gin.Context) {
    var req dto.RegisterRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        utils.ValidationError(c, err.Error()); return
    }
    user := models.User{Email: req.Email, Password: req.Password, Name: req.Name, Phone: req.Phone, Address: req.Address}
    if err := h.DB.Create(&user).Error; err != nil {
        // detect duplicate email -> 409
        utils.Conflict(c, "email already in use"); return
    }
    token, _ := utils.GenerateToken(h.Cfg, user.ID, user.Email, user.Role)
    utils.Created(c, gin.H{"token": token, "user": user})
}

func (h *AuthHandler) Login(c *gin.Context) {
    var req dto.LoginRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        utils.ValidationError(c, err.Error()); return
    }
    var user models.User
    if err := h.DB.Where("email = ?", req.Email).First(&user).Error; err != nil {
        utils.Unauthorized(c, "invalid credentials"); return
    }
    if bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)) != nil {
        utils.Unauthorized(c, "invalid credentials"); return
    }
    token, _ := utils.GenerateToken(h.Cfg, user.ID, user.Email, user.Role)
    utils.OK(c, gin.H{"token": token, "user": user})
}

func (h *AuthHandler) Logout(c *gin.Context) {
    utils.OK(c, gin.H{"message": "logged out"})
}
```

### DTOs (`internal/dto/auth.go`)

```go
type RegisterRequest struct {
    Email    string `json:"email"    binding:"required,email,max=191"`
    Password string `json:"password" binding:"required,min=6,max=72"` // bcrypt 72-byte limit
    Name     string `json:"name"     binding:"required,min=2,max=100"`
    Phone    string `json:"phone"    binding:"omitempty,max=20"`
    Address  string `json:"address"  binding:"omitempty,max=255"`
}

type LoginRequest struct {
    Email    string `json:"email"    binding:"required,email"`
    Password string `json:"password" binding:"required"`
}
```

### Routes (`internal/routes/routes.go`)

```go
func Register(r *gin.Engine, db *gorm.DB, cfg *config.Config) {
    authH := &handlers.AuthHandler{DB: db, Cfg: cfg}

    api := r.Group("/api")
    api.GET("/health", func(c *gin.Context) { utils.OK(c, gin.H{"status":"ok"}) })

    auth := api.Group("/auth")
    auth.POST("/register", authH.Register)
    auth.POST("/login",    authH.Login)
    auth.POST("/logout",   middleware.JWT(cfg), authH.Logout)
}
```

## Related Code Files (will create)

- `d:/GenZ-LamCuoi/internal/models/user.go`
- `d:/GenZ-LamCuoi/internal/models/service.go`
- `d:/GenZ-LamCuoi/internal/models/project.go`
- `d:/GenZ-LamCuoi/internal/models/project_service.go`
- `d:/GenZ-LamCuoi/internal/models/review.go`
- `d:/GenZ-LamCuoi/internal/models/favorite.go`
- `d:/GenZ-LamCuoi/internal/models/migrate.go`
- `d:/GenZ-LamCuoi/internal/utils/jwt.go`
- `d:/GenZ-LamCuoi/internal/utils/ctx.go`
- `d:/GenZ-LamCuoi/internal/middleware/auth.go`
- `d:/GenZ-LamCuoi/internal/dto/auth.go`
- `d:/GenZ-LamCuoi/internal/handlers/auth.go`
- `d:/GenZ-LamCuoi/internal/routes/routes.go`
- `d:/GenZ-LamCuoi/cmd/api/main.go` (update — gọi `models.AutoMigrate` + `routes.Register`)

## Implementation Steps

1. Tạo 6 model files trong `internal/models/`, copy struct definitions ở Architecture.
2. Tạo `migrate.go` với hàm `AutoMigrate`.
3. Update `cmd/api/main.go` gọi `models.AutoMigrate(db)` sau khi connect — nếu lỗi, log fatal.
4. Implement `internal/utils/jwt.go` (`Claims`, `GenerateToken`, `ParseToken`).
5. Implement `internal/utils/ctx.go` (`CurrentUserID`, `CurrentRole`).
6. Implement `internal/middleware/auth.go` (`JWT`, `AdminOnly`).
7. Implement `internal/dto/auth.go` (Register + Login request).
8. Implement `internal/handlers/auth.go` (3 methods).
9. Implement `internal/routes/routes.go` để gom route registration, update `main.go` gọi `routes.Register(...)`.
10. Run `go run cmd/api/main.go` → check log GORM migrate (CREATE TABLE) thành công, mở phpMyAdmin verify 6 bảng đã có.
11. Test bằng curl/Postman:
    - `POST /api/auth/register` với body JSON valid → 201 + token.
    - `POST /api/auth/login` cùng email → 200 + token.
    - `POST /api/auth/login` sai password → 401.
    - `POST /api/auth/logout` không header → 401; với header `Bearer <token>` → 200.

## Todo List

- [ ] 6 GORM models + `BeforeCreate` hook trên User
- [ ] `models.AutoMigrate` + call trong `main.go`
- [ ] JWT utils (Generate/Parse)
- [ ] JWT middleware + AdminOnly middleware
- [ ] Auth DTOs (Register, Login)
- [ ] Auth handlers (Register, Login, Logout)
- [ ] Routes file + register trong main
- [ ] Verify migrate tạo đúng schema trong phpMyAdmin
- [ ] Test 3 endpoints qua curl/Postman (happy + error paths)
- [ ] Tạo seed admin user thủ công qua SQL (UPDATE users SET role='admin' WHERE email='...')

## Success Criteria

- 6 bảng được tạo tự động trong DB `genz_lamcuoi`.
- `POST /api/auth/register` với valid input → 201, response chứa token + user (KHÔNG có field `password`).
- Email trùng → 409.
- Validation fail (email sai format, password < 6) → 422.
- `POST /api/auth/login` happy path → 200 + token; sai password → 401; user không tồn tại → 401.
- Decode JWT token tại jwt.io với `JWT_SECRET` → thấy claims `user_id`, `email`, `role`, `exp`, `iat`.
- Protected route (logout) reject nếu thiếu/sai header.

## Risk Assessment

| Risk | Mitigation |
|------|------------|
| Bcrypt 72-byte input limit | Validate `max=72` ở DTO |
| GORM tạo unique index dài hơn 191 chars trên MySQL utf8mb4 | Set `size:191` cho email |
| `BeforeCreate` hash lại password đã hash khi update | Check prefix `$2a$` skip |
| JWT secret quá ngắn → HS256 yếu | Validate ≥ 32 chars trong `config.Load()` |
| Composite unique index trên reviews chặn user review nhiều lần | Đúng intent (xem Unresolved Q1 trong plan) |

## Security Considerations

- Password field `json:"-"` để KHÔNG bao giờ leak ra response.
- Error message login dùng generic "invalid credentials" (không phân biệt email/password sai) → chống user enumeration.
- JWT `exp` bắt buộc — ParseToken sẽ fail nếu expired.
- KHÔNG store JWT trong DB (stateless).
- Bcrypt cost 12 — đủ chậm để chống brute force, đủ nhanh cho login flow (~250ms).
- Seed admin: hướng dẫn user dùng `UPDATE users SET role='admin' WHERE email=?` qua phpMyAdmin (KHÔNG hard-code admin trong code).

## Next Steps

→ [Phase 03 — Users & Services CRUD](./phase-03-users-services.md)
