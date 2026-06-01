package handlers

import (
	"errors"
	"strconv"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type ReviewHandler struct {
	DB *gorm.DB
}

func NewReviewHandler(db *gorm.DB) *ReviewHandler {
	return &ReviewHandler{DB: db}
}

// Create — POST /api/services/:id/reviews (auth)
// Upsert: nếu user đã review service thì update rating/comment, không tạo row mới.
func (h *ReviewHandler) Create(c *gin.Context) {
	sid64, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || sid64 == 0 {
		utils.BadRequest(c, "invalid service id")
		return
	}
	sid := uint(sid64)

	var s models.Service
	if err := h.DB.First(&s, sid).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.NotFound(c, "service not found")
			return
		}
		utils.InternalError(c, "database error")
		return
	}

	var req dto.ReviewCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	uid := utils.CurrentUserID(c)

	var rev models.Review
	if err := h.DB.Where("user_id = ? AND service_id = ?", uid, sid).
		Attrs(models.Review{UserID: uid, ServiceID: sid}).
		FirstOrCreate(&rev).Error; err != nil {
		utils.InternalError(c, "could not save review")
		return
	}

	rev.Rating = req.Rating
	rev.Comment = req.Comment
	if err := h.DB.Save(&rev).Error; err != nil {
		utils.InternalError(c, "could not save review")
		return
	}

	if err := h.DB.Preload("User").First(&rev, rev.ID).Error; err != nil {
		utils.InternalError(c, "could not load review")
		return
	}
	utils.Created(c, dto.ToReviewResponse(rev))
}

// List — GET /api/services/:id/reviews (public)
func (h *ReviewHandler) List(c *gin.Context) {
	sid := c.Param("id")
	var q dto.ReviewListQuery
	if err := c.ShouldBindQuery(&q); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	base := h.DB.Model(&models.Review{}).Where("service_id = ?", sid)

	var total int64
	if err := base.Count(&total).Error; err != nil {
		utils.InternalError(c, "count failed")
		return
	}

	switch q.Sort {
	case "oldest":
		base = base.Order("created_at ASC")
	case "highest":
		base = base.Order("rating DESC").Order("created_at DESC")
	case "lowest":
		base = base.Order("rating ASC").Order("created_at DESC")
	default:
		base = base.Order("created_at DESC")
	}

	var rows []models.Review
	if err := base.Preload("User").Limit(q.Limit).Offset(q.Offset()).Find(&rows).Error; err != nil {
		utils.InternalError(c, "query failed")
		return
	}

	items := make([]dto.ReviewResponse, 0, len(rows))
	for _, r := range rows {
		items = append(items, dto.ToReviewResponse(r))
	}
	utils.Paginated(c, items, q.Page, q.Limit, total)
}
