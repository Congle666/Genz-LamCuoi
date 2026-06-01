package handlers

import (
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type AdminReviewsHandler struct {
	DB *gorm.DB
}

func NewAdminReviewsHandler(db *gorm.DB) *AdminReviewsHandler {
	return &AdminReviewsHandler{DB: db}
}

// GET /api/admin/reviews?page=1&limit=20
func (h *AdminReviewsHandler) List(c *gin.Context) {
	var pq utils.PageQuery
	if err := c.ShouldBindQuery(&pq); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	base := h.DB.Model(&models.Review{}).Preload("User").Preload("Service")
	var total int64
	base.Count(&total)

	var items []models.Review
	if err := base.Order("created_at DESC").Limit(pq.Limit).Offset(pq.Offset()).Find(&items).Error; err != nil {
		utils.InternalError(c, "query failed")
		return
	}
	utils.Paginated(c, items, pq.Page, pq.Limit, total)
}

// DELETE /api/admin/reviews/:id — moderate (delete spam/inappropriate)
func (h *AdminReviewsHandler) Delete(c *gin.Context) {
	res := h.DB.Delete(&models.Review{}, c.Param("id"))
	if res.RowsAffected == 0 {
		utils.NotFound(c, "review not found")
		return
	}
	utils.OK(c, gin.H{"message": "review deleted"})
}
