# Phase 03 — Users & Services CRUD

## Context Links

- Parent plan: `./plan.md`
- Prev: `./phase-02-models-auth.md`
- Research §6, §7: `d:/GenZ-LamCuoi/docs/research/go-gin-stack-research.md`

## Overview

- **Date:** 2026-05-19
- **Priority:** High (core read APIs cho frontend mock)
- **Status:** Not started
- **Estimated effort:** 3-4 giờ

## Key Insights

- `GET /api/services` là endpoint **public** (không cần JWT) — user phải xem được trước khi đăng ký.
- Filter + search + paginate dùng GORM scope chaining → DRY.
- `PUT /api/users/profile` KHÔNG cho update `email`, `password`, `role` — chỉ name/phone/address. Email đổi cần verification flow (out of scope MVP).
- Change-password phải verify `old_password` trước → tránh stolen-session attack.
- Admin guard chỉ áp lên `POST/PUT/DELETE /api/services/*`, KHÔNG áp lên `GET`.

## Requirements

### Users (auth required)

1. `GET /api/users/profile` → trả user hiện tại (từ JWT).
2. `PUT /api/users/profile` → update name, phone, address (KHÔNG email/password/role).
3. `PUT /api/users/change-password` → body `{old_password, new_password}`, verify old, hash new.

### Services

4. `GET /api/services` (public) → list với filter `?category=&min_price=&max_price=&q=&page=1&limit=10`, sort `?sort=price_asc|price_desc|newest` (default newest).
5. `GET /api/services/:id` (public) → detail.
6. `POST /api/services` (admin) → create.
7. `PUT /api/services/:id` (admin) → update.
8. `DELETE /api/services/:id` (admin) → hard delete (KHÔNG soft delete cho MVP).

## Architecture

### Pagination helper (`internal/utils/pagination.go`)

```go
type PageQuery struct {
    Page  int `form:"page,default=1"  binding:"min=1"`
    Limit int `form:"limit,default=10" binding:"min=1,max=100"`
}

func (p PageQuery) Offset() int { return (p.Page - 1) * p.Limit }

func BuildMeta(page, limit int, total int64) *Meta {
    tp := int((total + int64(limit) - 1) / int64(limit))
    return &Meta{Page: page, Limit: limit, Total: int(total), TotalPages: tp}
}

func Paginated(c *gin.Context, data interface{}, page, limit int, total int64) {
    c.JSON(200, Envelope{
        Success: true, Message: "OK", Data: data,
        Meta: BuildMeta(page, limit, total),
    })
}
```

### Users DTOs (`internal/dto/user.go`)

```go
type UpdateProfileRequest struct {
    Name    string `json:"name"    binding:"required,min=2,max=100"`
    Phone   string `json:"phone"   binding:"omitempty,max=20"`
    Address string `json:"address" binding:"omitempty,max=255"`
}

type ChangePasswordRequest struct {
    OldPassword string `json:"old_password" binding:"required"`
    NewPassword string `json:"new_password" binding:"required,min=6,max=72,nefield=OldPassword"`
}
```

### Users handler (`internal/handlers/user.go`)

```go
type UserHandler struct{ DB *gorm.DB }

func (h *UserHandler) GetProfile(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    var u models.User
    if err := h.DB.First(&u, uid).Error; err != nil { utils.NotFound(c, "user not found"); return }
    utils.OK(c, u)
}

func (h *UserHandler) UpdateProfile(c *gin.Context) {
    var req dto.UpdateProfileRequest
    if err := c.ShouldBindJSON(&req); err != nil { utils.ValidationError(c, err.Error()); return }
    uid := utils.CurrentUserID(c)
    if err := h.DB.Model(&models.User{}).Where("id = ?", uid).Updates(map[string]any{
        "name": req.Name, "phone": req.Phone, "address": req.Address,
    }).Error; err != nil { utils.InternalError(c, err.Error()); return }

    var u models.User; h.DB.First(&u, uid)
    utils.OK(c, u)
}

func (h *UserHandler) ChangePassword(c *gin.Context) {
    var req dto.ChangePasswordRequest
    if err := c.ShouldBindJSON(&req); err != nil { utils.ValidationError(c, err.Error()); return }
    uid := utils.CurrentUserID(c)
    var u models.User
    if err := h.DB.First(&u, uid).Error; err != nil { utils.NotFound(c, "user not found"); return }

    if bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(req.OldPassword)) != nil {
        utils.Unauthorized(c, "old password incorrect"); return
    }
    newHash, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), 12)
    if err != nil { utils.InternalError(c, err.Error()); return }
    h.DB.Model(&u).Update("password", string(newHash))
    utils.OK(c, gin.H{"message": "password updated"})
}
```

### Services DTOs (`internal/dto/service.go`)

```go
type ServiceCreateRequest struct {
    Name        string  `json:"name"        binding:"required,min=2,max=200"`
    Description string  `json:"description" binding:"omitempty"`
    Price       float64 `json:"price"       binding:"required,gt=0"`
    Category    string  `json:"category"    binding:"required,max=50"`
    Provider    string  `json:"provider"    binding:"omitempty,max=100"`
    ImageURL    string  `json:"image_url"   binding:"omitempty,url,max=500"`
}

type ServiceUpdateRequest = ServiceCreateRequest // same shape

type ServiceFilter struct {
    Category string  `form:"category"`
    MinPrice float64 `form:"min_price" binding:"omitempty,gte=0"`
    MaxPrice float64 `form:"max_price" binding:"omitempty,gte=0"`
    Q        string  `form:"q"` // keyword on name/description
    Sort     string  `form:"sort,default=newest"` // newest | price_asc | price_desc
    utils.PageQuery
}
```

### Services handler (`internal/handlers/service.go`)

```go
type ServiceHandler struct{ DB *gorm.DB }

func (h *ServiceHandler) List(c *gin.Context) {
    var f dto.ServiceFilter
    if err := c.ShouldBindQuery(&f); err != nil { utils.ValidationError(c, err.Error()); return }

    q := h.DB.Model(&models.Service{})
    if f.Category != "" { q = q.Where("category = ?", f.Category) }
    if f.MinPrice > 0   { q = q.Where("price >= ?", f.MinPrice) }
    if f.MaxPrice > 0   { q = q.Where("price <= ?", f.MaxPrice) }
    if f.Q != ""        {
        like := "%" + f.Q + "%"
        q = q.Where("name LIKE ? OR description LIKE ?", like, like)
    }

    var total int64
    q.Count(&total)

    switch f.Sort {
    case "price_asc":  q = q.Order("price ASC")
    case "price_desc": q = q.Order("price DESC")
    default:           q = q.Order("created_at DESC")
    }

    var items []models.Service
    q.Limit(f.Limit).Offset(f.Offset()).Find(&items)
    utils.Paginated(c, items, f.Page, f.Limit, total)
}

func (h *ServiceHandler) Get(c *gin.Context) {
    id := c.Param("id")
    var s models.Service
    if err := h.DB.First(&s, id).Error; err != nil { utils.NotFound(c, "service not found"); return }
    utils.OK(c, s)
}

func (h *ServiceHandler) Create(c *gin.Context) {
    var req dto.ServiceCreateRequest
    if err := c.ShouldBindJSON(&req); err != nil { utils.ValidationError(c, err.Error()); return }
    s := models.Service{
        Name: req.Name, Description: req.Description, Price: req.Price,
        Category: req.Category, Provider: req.Provider, ImageURL: req.ImageURL,
    }
    if err := h.DB.Create(&s).Error; err != nil { utils.InternalError(c, err.Error()); return }
    utils.Created(c, s)
}

func (h *ServiceHandler) Update(c *gin.Context) {
    id := c.Param("id")
    var s models.Service
    if err := h.DB.First(&s, id).Error; err != nil { utils.NotFound(c, "service not found"); return }
    var req dto.ServiceUpdateRequest
    if err := c.ShouldBindJSON(&req); err != nil { utils.ValidationError(c, err.Error()); return }
    h.DB.Model(&s).Updates(map[string]any{
        "name": req.Name, "description": req.Description, "price": req.Price,
        "category": req.Category, "provider": req.Provider, "image_url": req.ImageURL,
    })
    utils.OK(c, s)
}

func (h *ServiceHandler) Delete(c *gin.Context) {
    id := c.Param("id")
    res := h.DB.Delete(&models.Service{}, id)
    if res.RowsAffected == 0 { utils.NotFound(c, "service not found"); return }
    c.Status(204)
}
```

### Routes (update `internal/routes/routes.go`)

```go
userH    := &handlers.UserHandler{DB: db}
serviceH := &handlers.ServiceHandler{DB: db}

api := r.Group("/api")
// ... auth routes from phase 02 ...

// public services
api.GET("/services",     serviceH.List)
api.GET("/services/:id", serviceH.Get)

// protected
authed := api.Group("/", middleware.JWT(cfg))
{
    authed.GET("/users/profile",         userH.GetProfile)
    authed.PUT("/users/profile",         userH.UpdateProfile)
    authed.PUT("/users/change-password", userH.ChangePassword)

    admin := authed.Group("/", middleware.AdminOnly())
    {
        admin.POST("/services",       serviceH.Create)
        admin.PUT("/services/:id",    serviceH.Update)
        admin.DELETE("/services/:id", serviceH.Delete)
    }
}
```

## Related Code Files (will create)

- `d:/GenZ-LamCuoi/internal/utils/pagination.go`
- `d:/GenZ-LamCuoi/internal/dto/user.go`
- `d:/GenZ-LamCuoi/internal/dto/service.go`
- `d:/GenZ-LamCuoi/internal/handlers/user.go`
- `d:/GenZ-LamCuoi/internal/handlers/service.go`
- `d:/GenZ-LamCuoi/internal/routes/routes.go` (update)

## Implementation Steps

1. Implement `internal/utils/pagination.go` với `PageQuery`, `BuildMeta`, `Paginated`. Cập nhật `Envelope` (phase 01) đã sẵn có `Meta`.
2. Implement DTOs `internal/dto/user.go` và `internal/dto/service.go`.
3. Implement `internal/handlers/user.go` (3 methods).
4. Implement `internal/handlers/service.go` (5 methods).
5. Update `internal/routes/routes.go` để register tất cả routes với middleware đúng (public / authed / admin).
6. Boot app, test bằng curl:
   - Register + login user thường (role=`user`) → lấy token A.
   - Update profile, change password với token A.
   - `GET /api/services` không cần token → 200, list rỗng ban đầu.
   - `POST /api/services` với token A → 403 (vì không phải admin).
   - Trong phpMyAdmin: `UPDATE users SET role='admin' WHERE id=1;` → re-login lấy token B.
   - `POST /api/services` với token B → 201; PUT/DELETE → OK.
   - Test filter: `GET /api/services?category=catering&min_price=1000000&sort=price_asc&page=1&limit=5`.

## Todo List

- [ ] `internal/utils/pagination.go`
- [ ] `internal/dto/user.go` (UpdateProfile, ChangePassword)
- [ ] `internal/dto/service.go` (Create/Update, Filter)
- [ ] `internal/handlers/user.go` (GetProfile, UpdateProfile, ChangePassword)
- [ ] `internal/handlers/service.go` (List, Get, Create, Update, Delete)
- [ ] Cập nhật `internal/routes/routes.go` với JWT + AdminOnly groups
- [ ] Test 8 endpoints (3 user + 5 service) qua curl/Postman happy path
- [ ] Test admin guard reject role `user` ở 3 endpoint mutation
- [ ] Test filter combos: category-only, price range, q-only, sort, paginate

## Success Criteria

- `GET /api/services` không header → 200, response có `meta`.
- Pagination params bị invalid (`page=0`) → 422.
- `POST /api/services` thiếu `name` → 422.
- `POST /api/services` user thường → 403; admin → 201.
- `PUT /api/services/:id` không tồn tại → 404.
- `DELETE /api/services/:id` thành công → 204 body rỗng.
- `PUT /api/users/profile` KHÔNG được thay đổi email (kể cả gửi field trong body → bị ignore).
- `PUT /api/users/change-password` sai `old_password` → 401.
- `GET /api/services?q=hoa&sort=price_asc` filter đúng.

## Risk Assessment

| Risk | Mitigation |
|------|------------|
| User gửi `email` hoặc `role` trong body update profile → escalate role | Map field tường minh (chỉ `name`, `phone`, `address`) — không dùng `db.Updates(&user)` |
| SQL injection qua filter `q` | GORM placeholder `?` đã safe; KHÔNG concat string |
| Cast `:id` string sang int fail | GORM tự cast; nếu fail thì `First(&s, id)` trả `ErrRecordNotFound` → 404 OK |
| `MinPrice > MaxPrice` không bị catch | Có thể bỏ qua (UI lo); hoặc validator custom (YAGNI) |

## Security Considerations

- `UpdateProfile` whitelist field — KHÔNG dùng `db.Save(&user)` với binding full struct.
- `ChangePassword` re-verify old password → block stolen session.
- AdminOnly middleware đặt sau JWT middleware (group nested).
- Service mutations là admin-only; List/Get public OK vì không có data nhạy cảm.
- Validator `url` cho `image_url` chặn nội dung bậy bạ một phần (nhưng KHÔNG download/scan).

## Next Steps

→ [Phase 04 — Projects & Favorites](./phase-04-projects-favorites.md)
→ [Phase 05 — Reviews](./phase-05-reviews.md) (có thể chạy song song với phase 04)
