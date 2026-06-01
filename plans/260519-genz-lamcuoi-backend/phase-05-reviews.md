# Phase 05 — Reviews

## Context Links

- Parent plan: `./plan.md`
- Prev: `./phase-04-projects-favorites.md`
- Research §2 (composite unique), §7 (response envelope): `d:/GenZ-LamCuoi/docs/research/go-gin-stack-research.md`

## Overview

- **Date:** 2026-05-19
- **Priority:** Medium
- **Status:** Not started
- **Estimated effort:** 2 giờ

## Key Insights

- Composite UNIQUE `(user_id, service_id)` đã có sẵn từ model phase 02 (`uniqueIndex:uniq_user_service`) → DB tự reject duplicate.
- "1 user — 1 review / service" semantics: nếu user POST lần 2, dùng pattern **upsert** (update review cũ) cho UX mượt hơn là trả 409. Đề xuất upsert.
- `GET /api/services/:id/reviews` công khai để khách hàng tham khảo trước khi đăng ký → KHÔNG cần auth.
- Sort options: `newest` (default), `oldest`, `highest` (rating desc, created_at desc tiebreak), `lowest`.
- Preload `User` nhưng chỉ expose `name` của user (KHÔNG email/phone) → tạo response DTO custom.

## Requirements

1. `POST /api/services/:id/reviews` (auth) — body `{rating: 1..5, comment}`. Upsert nếu user đã review service đó.
2. `GET /api/services/:id/reviews` (public) — list reviews của service đó. Query `?sort=newest|oldest|highest|lowest&page=1&limit=10`. Preload user (chỉ tên).
3. Bonus (nếu tiện): `GET /api/services/:id` (đã có ở phase 03) có thể thêm `average_rating` và `review_count` aggregate. Optional — KHÔNG bắt buộc cho phase này.

## Architecture

### DTOs (`internal/dto/review.go`)

```go
type ReviewCreateRequest struct {
    Rating  int    `json:"rating"  binding:"required,min=1,max=5"`
    Comment string `json:"comment" binding:"omitempty,max=2000"`
}

type ReviewListQuery struct {
    Sort string `form:"sort,default=newest" binding:"omitempty,oneof=newest oldest highest lowest"`
    utils.PageQuery
}

// Custom response để chỉ expose user.name
type ReviewResponse struct {
    ID        uint      `json:"id"`
    ServiceID uint      `json:"service_id"`
    UserID    uint      `json:"user_id"`
    UserName  string    `json:"user_name"`
    Rating    int       `json:"rating"`
    Comment   string    `json:"comment"`
    CreatedAt time.Time `json:"created_at"`
}

func ToReviewResponse(r models.Review) ReviewResponse {
    return ReviewResponse{
        ID: r.ID, ServiceID: r.ServiceID, UserID: r.UserID,
        UserName: r.User.Name, Rating: r.Rating, Comment: r.Comment,
        CreatedAt: r.CreatedAt,
    }
}
```

### Handler (`internal/handlers/review.go`)

```go
type ReviewHandler struct{ DB *gorm.DB }

// POST /api/services/:id/reviews — auth required
func (h *ReviewHandler) Create(c *gin.Context) {
    sidStr := c.Param("id")
    sid64, err := strconv.ParseUint(sidStr, 10, 64)
    if err != nil { utils.BadRequest(c, "invalid service id"); return }
    sid := uint(sid64)

    var s models.Service
    if err := h.DB.First(&s, sid).Error; err != nil { utils.NotFound(c, "service not found"); return }

    var req dto.ReviewCreateRequest
    if err := c.ShouldBindJSON(&req); err != nil { utils.ValidationError(c, err.Error()); return }

    uid := utils.CurrentUserID(c)

    // Upsert pattern: find-or-create then update
    var rev models.Review
    h.DB.Where("user_id = ? AND service_id = ?", uid, sid).
        Attrs(models.Review{UserID: uid, ServiceID: sid}).
        FirstOrCreate(&rev)

    rev.Rating = req.Rating
    rev.Comment = req.Comment
    if err := h.DB.Save(&rev).Error; err != nil { utils.InternalError(c, err.Error()); return }

    // re-fetch with user preload for response
    h.DB.Preload("User").First(&rev, rev.ID)
    utils.Created(c, dto.ToReviewResponse(rev))
}

// GET /api/services/:id/reviews — public
func (h *ReviewHandler) List(c *gin.Context) {
    sid := c.Param("id")
    var q dto.ReviewListQuery
    if err := c.ShouldBindQuery(&q); err != nil { utils.ValidationError(c, err.Error()); return }

    base := h.DB.Model(&models.Review{}).Where("service_id = ?", sid)
    var total int64; base.Count(&total)

    switch q.Sort {
    case "oldest":  base = base.Order("created_at ASC")
    case "highest": base = base.Order("rating DESC").Order("created_at DESC")
    case "lowest":  base = base.Order("rating ASC").Order("created_at DESC")
    default:        base = base.Order("created_at DESC") // newest
    }

    var rows []models.Review
    base.Preload("User").Limit(q.Limit).Offset(q.Offset()).Find(&rows)

    items := make([]dto.ReviewResponse, 0, len(rows))
    for _, r := range rows { items = append(items, dto.ToReviewResponse(r)) }
    utils.Paginated(c, items, q.Page, q.Limit, total)
}
```

### Routes (update `internal/routes/routes.go`)

```go
reviewH := &handlers.ReviewHandler{DB: db}

// public read
api.GET("/services/:id/reviews", reviewH.List)

// protected write — add INSIDE the `authed` group from phase 03
authed.POST("/services/:id/reviews", reviewH.Create)
```

## Related Code Files (will create)

- `d:/GenZ-LamCuoi/internal/dto/review.go`
- `d:/GenZ-LamCuoi/internal/handlers/review.go`
- `d:/GenZ-LamCuoi/internal/routes/routes.go` (update)

## Implementation Steps

1. Implement `internal/dto/review.go` (Create request, List query, Response DTO + mapper).
2. Implement `internal/handlers/review.go` (Create với upsert, List với sort).
3. Update `internal/routes/routes.go`:
   - `GET /api/services/:id/reviews` → public (trong group `api`, KHÔNG trong `authed`).
   - `POST /api/services/:id/reviews` → trong group `authed`.
4. Test:
   - Tạo review lần 1: User A → rating 5 → 201, DB có 1 row.
   - Tạo review lần 2 cùng user/service: rating 3 → 201, DB vẫn chỉ 1 row, rating=3.
   - User B review cùng service → 201, DB có 2 rows.
   - Rating ngoài 1-5 → 422.
   - `GET .../reviews?sort=highest` trả review rating cao trước.
   - `GET .../reviews?sort=newest&page=1&limit=2` trả meta đúng.
   - Service không tồn tại → 404.

## Todo List

- [ ] `internal/dto/review.go` (Create, ListQuery, ReviewResponse, mapper)
- [ ] `internal/handlers/review.go` (Create upsert, List sort)
- [ ] Update `internal/routes/routes.go` (public List, protected Create)
- [ ] Test upsert: user review 2 lần chỉ tạo 1 row, update rating/comment
- [ ] Test 4 sort options
- [ ] Test public access (GET không cần token)
- [ ] Test response KHÔNG leak email/phone của reviewer

## Success Criteria

- `POST /reviews` lần 2 của cùng user không tạo duplicate → DB vẫn 1 row.
- Rating < 1 hoặc > 5 → 422.
- `GET /reviews` không cần header Auth → 200.
- Response item chỉ có `user_name`, KHÔNG có `email`, `phone`, `address`, `password`.
- Sort `highest`: list được order rating DESC.
- Pagination meta đúng (total, total_pages).

## Risk Assessment

| Risk | Mitigation |
|------|------------|
| Upsert race: 2 request cùng user/service đồng thời → vẫn fail UNIQUE | DB UNIQUE constraint chặn duplicate; retry-safe (response 500 hoặc 409 hiếm khi xảy ra) |
| Comment chứa HTML/script | Output là JSON, frontend chịu trách nhiệm escape khi render |
| Spam reviews | Rate limiting (out of scope MVP) |
| User xoá rồi tạo lại — review cũ vẫn ref UserID cũ | OK với MVP (KHÔNG có user deletion endpoint) |

## Security Considerations

- Response DTO whitelist trường — KHÔNG return raw `models.Review` (sẽ leak `User.Email`, etc.).
- `service_id` từ URL param verified tồn tại trước khi tạo review.
- Public list endpoint không yêu cầu auth → phải đảm bảo response KHÔNG có PII (đã handle qua DTO).
- Comment length cap 2000 → chống abuse storage.

## Next Steps

→ [Phase 06 — Integration Testing](./phase-06-testing.md)
