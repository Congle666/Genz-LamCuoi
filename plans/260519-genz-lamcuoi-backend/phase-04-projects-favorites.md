# Phase 04 — Projects & Favorites

## Context Links

- Parent plan: `./plan.md`
- Prev: `./phase-03-users-services.md`
- Research §2 (Associations & Preload, Transactions): `d:/GenZ-LamCuoi/docs/research/go-gin-stack-research.md`

## Overview

- **Date:** 2026-05-19
- **Priority:** High
- **Status:** Not started
- **Estimated effort:** 4-5 giờ

## Key Insights

- **Authorization scoping**: mọi truy cập project phải scope theo `user_id` của token — KHÔNG để user A đọc project user B.
- `project_services.total_price` = `quantity * service.price` AT TIME của lúc add → snapshot giá. Nếu service đổi giá sau, project cũ giữ giá cũ. Đơn giản, không cần lưu thêm `price_at_addition`.
- `project.budget` là **ngân sách dự kiến** (user nhập tay), **KHÁC** với "tổng chi phí actual" (sum của `total_price` từ project_services). Trả cả 2 trong response detail.
- Favorites: UNIQUE `(user_id, service_id)` đã có từ model phase 02 → duplicate insert sẽ fail constraint → catch và trả 409 (hoặc idempotent 200).
- Transaction cần thiết khi add service vào project (tránh race: tạo project_service nhưng project bị xoá đồng thời) — nhưng cho MVP có thể bỏ qua, dùng FK constraint OnDelete:CASCADE.

## Requirements

### Projects (auth required — user chỉ thao tác project của mình)

1. `GET /api/projects` → list projects của user hiện tại, có pagination.
2. `POST /api/projects` → tạo project mới.
3. `GET /api/projects/:id` → detail, preload `project_services.service`, tính `total_cost`.
4. `PUT /api/projects/:id` → update project_name, wedding_date, location, budget, status.
5. `DELETE /api/projects/:id` → xoá project (cascade xoá project_services).
6. `POST /api/projects/:id/services` → thêm service vào project: body `{service_id, quantity}`. Tự tính `total_price = quantity * service.price`.
7. `DELETE /api/projects/:id/services/:service_id` → gỡ service khỏi project.

### Favorites (auth required)

8. `GET /api/favorites` → list service đã favorite của user hiện tại (preload Service).
9. `POST /api/favorites/:service_id` → add favorite (idempotent: nếu đã tồn tại trả 200).
10. `DELETE /api/favorites/:service_id` → remove favorite.

## Architecture

### Projects DTOs (`internal/dto/project.go`)

```go
type ProjectCreateRequest struct {
    ProjectName string     `json:"project_name" binding:"required,min=2,max=200"`
    WeddingDate *time.Time `json:"wedding_date" binding:"omitempty"`
    Location    string     `json:"location"     binding:"omitempty,max=255"`
    Budget      float64    `json:"budget"       binding:"omitempty,gte=0"`
    Status      string     `json:"status"       binding:"omitempty,oneof=planning confirmed completed cancelled"`
}

type ProjectUpdateRequest = ProjectCreateRequest

type AddServiceToProjectRequest struct {
    ServiceID uint `json:"service_id" binding:"required,gt=0"`
    Quantity  int  `json:"quantity"   binding:"required,gt=0,lte=1000"`
}

type ProjectDetailResponse struct {
    models.Project
    TotalCost float64 `json:"total_cost"` // sum of project_services.total_price
}
```

### Projects handler (`internal/handlers/project.go`)

```go
type ProjectHandler struct{ DB *gorm.DB }

func (h *ProjectHandler) List(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    var pq utils.PageQuery
    if err := c.ShouldBindQuery(&pq); err != nil { utils.ValidationError(c, err.Error()); return }

    q := h.DB.Model(&models.Project{}).Where("user_id = ?", uid)
    var total int64; q.Count(&total)

    var items []models.Project
    q.Order("created_at DESC").Limit(pq.Limit).Offset(pq.Offset()).Find(&items)
    utils.Paginated(c, items, pq.Page, pq.Limit, total)
}

func (h *ProjectHandler) Create(c *gin.Context) {
    var req dto.ProjectCreateRequest
    if err := c.ShouldBindJSON(&req); err != nil { utils.ValidationError(c, err.Error()); return }
    uid := utils.CurrentUserID(c)
    p := models.Project{
        UserID: uid, ProjectName: req.ProjectName, WeddingDate: req.WeddingDate,
        Location: req.Location, Budget: req.Budget,
        Status: defaultStr(req.Status, "planning"),
    }
    if err := h.DB.Create(&p).Error; err != nil { utils.InternalError(c, err.Error()); return }
    utils.Created(c, p)
}

func (h *ProjectHandler) Get(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    var p models.Project
    err := h.DB.Preload("ProjectServices.Service").
        Where("id = ? AND user_id = ?", c.Param("id"), uid).First(&p).Error
    if err != nil { utils.NotFound(c, "project not found"); return }

    var total float64
    for _, ps := range p.ProjectServices { total += ps.TotalPrice }
    utils.OK(c, dto.ProjectDetailResponse{Project: p, TotalCost: total})
}

func (h *ProjectHandler) Update(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    var p models.Project
    if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), uid).First(&p).Error; err != nil {
        utils.NotFound(c, "project not found"); return
    }
    var req dto.ProjectUpdateRequest
    if err := c.ShouldBindJSON(&req); err != nil { utils.ValidationError(c, err.Error()); return }
    h.DB.Model(&p).Updates(map[string]any{
        "project_name": req.ProjectName, "wedding_date": req.WeddingDate,
        "location": req.Location, "budget": req.Budget,
        "status": defaultStr(req.Status, p.Status),
    })
    utils.OK(c, p)
}

func (h *ProjectHandler) Delete(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    res := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), uid).Delete(&models.Project{})
    if res.RowsAffected == 0 { utils.NotFound(c, "project not found"); return }
    c.Status(204)
}

func (h *ProjectHandler) AddService(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    var p models.Project
    if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), uid).First(&p).Error; err != nil {
        utils.NotFound(c, "project not found"); return
    }
    var req dto.AddServiceToProjectRequest
    if err := c.ShouldBindJSON(&req); err != nil { utils.ValidationError(c, err.Error()); return }
    var s models.Service
    if err := h.DB.First(&s, req.ServiceID).Error; err != nil { utils.NotFound(c, "service not found"); return }

    ps := models.ProjectService{
        ProjectID: p.ID, ServiceID: s.ID,
        Quantity: req.Quantity, TotalPrice: float64(req.Quantity) * s.Price,
    }
    if err := h.DB.Create(&ps).Error; err != nil { utils.InternalError(c, err.Error()); return }
    utils.Created(c, ps)
}

func (h *ProjectHandler) RemoveService(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    // verify ownership in one query
    res := h.DB.Where(
        "project_id IN (SELECT id FROM projects WHERE id = ? AND user_id = ?) AND service_id = ?",
        c.Param("id"), uid, c.Param("service_id"),
    ).Delete(&models.ProjectService{})
    if res.RowsAffected == 0 { utils.NotFound(c, "not found"); return }
    c.Status(204)
}

func defaultStr(v, fallback string) string { if v == "" { return fallback }; return v }
```

### Favorites handler (`internal/handlers/favorite.go`)

```go
type FavoriteHandler struct{ DB *gorm.DB }

func (h *FavoriteHandler) List(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    var favs []models.Favorite
    h.DB.Preload("Service").Where("user_id = ?", uid).Order("created_at DESC").Find(&favs)
    utils.OK(c, favs)
}

func (h *FavoriteHandler) Add(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    sid64, err := strconv.ParseUint(c.Param("service_id"), 10, 64)
    if err != nil { utils.BadRequest(c, "invalid service_id"); return }
    sid := uint(sid64)

    var s models.Service
    if err := h.DB.First(&s, sid).Error; err != nil { utils.NotFound(c, "service not found"); return }

    fav := models.Favorite{UserID: uid, ServiceID: sid}
    // ON CONFLICT-style idempotent insert
    err = h.DB.Where("user_id = ? AND service_id = ?", uid, sid).
        FirstOrCreate(&fav).Error
    if err != nil { utils.InternalError(c, err.Error()); return }
    utils.Created(c, fav)
}

func (h *FavoriteHandler) Remove(c *gin.Context) {
    uid := utils.CurrentUserID(c)
    res := h.DB.Where("user_id = ? AND service_id = ?", uid, c.Param("service_id")).
        Delete(&models.Favorite{})
    if res.RowsAffected == 0 { utils.NotFound(c, "favorite not found"); return }
    c.Status(204)
}
```

### Routes (update `internal/routes/routes.go`)

```go
projectH  := &handlers.ProjectHandler{DB: db}
favoriteH := &handlers.FavoriteHandler{DB: db}

authed := api.Group("/", middleware.JWT(cfg))
{
    // ... users routes ...

    authed.GET("/projects",        projectH.List)
    authed.POST("/projects",       projectH.Create)
    authed.GET("/projects/:id",    projectH.Get)
    authed.PUT("/projects/:id",    projectH.Update)
    authed.DELETE("/projects/:id", projectH.Delete)
    authed.POST("/projects/:id/services",                projectH.AddService)
    authed.DELETE("/projects/:id/services/:service_id",  projectH.RemoveService)

    authed.GET("/favorites",                favoriteH.List)
    authed.POST("/favorites/:service_id",   favoriteH.Add)
    authed.DELETE("/favorites/:service_id", favoriteH.Remove)
}
```

## Related Code Files (will create)

- `d:/GenZ-LamCuoi/internal/dto/project.go`
- `d:/GenZ-LamCuoi/internal/handlers/project.go`
- `d:/GenZ-LamCuoi/internal/handlers/favorite.go`
- `d:/GenZ-LamCuoi/internal/routes/routes.go` (update — append project + favorite routes)

## Implementation Steps

1. Implement DTOs `internal/dto/project.go`.
2. Implement `internal/handlers/project.go` với 7 methods.
3. Implement `internal/handlers/favorite.go` với 3 methods.
4. Update `internal/routes/routes.go` append routes vào group `authed`.
5. Test flow end-to-end với 2 user accounts (A và B):
   - User A login, create project P1 → 201.
   - User A `POST /api/projects/P1/services` với `service_id=1, quantity=2` → 201, `total_price = 2 * price`.
   - User A `GET /api/projects/P1` → response có `project_services` preloaded + `total_cost`.
   - User B login, `GET /api/projects/P1` → 404 (scoping).
   - User A favorite service 1 → 201; favorite lại → 201 (idempotent), không duplicate trong DB.
   - User A `DELETE /api/favorites/1` → 204; lại DELETE → 404.

## Todo List

- [ ] `internal/dto/project.go` (Create, Update, AddService, DetailResponse)
- [ ] `internal/handlers/project.go` (List, Create, Get, Update, Delete, AddService, RemoveService)
- [ ] `internal/handlers/favorite.go` (List, Add, Remove)
- [ ] Update routes file
- [ ] Test cross-user authorization (User A KHÔNG đọc/sửa được project của User B)
- [ ] Test `total_cost` đúng sau khi thêm/xoá service
- [ ] Test favorites idempotency (không tạo duplicate row trong DB)
- [ ] Verify CASCADE: xoá project → project_services cũng bị xoá

## Success Criteria

- User chỉ thấy projects của mình trong `GET /api/projects`.
- `GET /api/projects/:id` của user khác → 404 (KHÔNG 403 — tránh leak existence).
- Sau `POST /projects/:id/services` với quantity=3 và service.price=500000, `project_services.total_price = 1500000`.
- `total_cost` trong detail = sum của tất cả `project_services.total_price`.
- DELETE project xoá cả các row trong `project_services` (verify trong phpMyAdmin).
- Add cùng favorite 2 lần → vẫn chỉ 1 row trong DB.
- `POST /favorites/:service_id` với service không tồn tại → 404.

## Risk Assessment

| Risk | Mitigation |
|------|------------|
| User B truy cập project user A | Mọi query thêm `WHERE user_id = ?` |
| Race condition: 2 request add cùng service đồng thời tạo 2 row trùng | Có thể chấp nhận cho MVP; nếu cần UNIQUE thì thêm composite `(project_id, service_id)` |
| Quantity âm hoặc 0 | DTO `gt=0` validation |
| Service bị xoá nhưng project_services vẫn ref | Model `OnDelete:RESTRICT` chặn xoá service đang được sử dụng |
| Status arbitrary string | DTO `oneof=planning confirmed completed cancelled` |

## Security Considerations

- **Authorization at row level**: mọi query project phải `WHERE user_id = ?` — KHÔNG dùng pattern "fetch then check". Pattern "fetch then check" để lộ existence qua timing.
- Trả 404 thay vì 403 khi project không thuộc user → tránh information disclosure.
- Validate `service_id` tồn tại TRƯỚC khi tạo favorite/project_service → tránh dangling FK.
- `oneof` validator chặn arbitrary status injection.

## Next Steps

→ [Phase 05 — Reviews](./phase-05-reviews.md)
