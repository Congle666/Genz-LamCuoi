package handlers

import (
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type AdminProjectsHandler struct {
	DB *gorm.DB
}

func NewAdminProjectsHandler(db *gorm.DB) *AdminProjectsHandler {
	return &AdminProjectsHandler{DB: db}
}

// GET /api/admin/projects?page=1&limit=20&status=&q=
func (h *AdminProjectsHandler) List(c *gin.Context) {
	var pq utils.PageQuery
	if err := c.ShouldBindQuery(&pq); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	status := c.Query("status")
	q := c.Query("q")

	base := h.DB.Model(&models.Project{}).Preload("User")
	if status != "" {
		base = base.Where("status = ?", status)
	}
	if q != "" {
		like := "%" + q + "%"
		base = base.Where("project_name LIKE ? OR location LIKE ?", like, like)
	}

	var total int64
	base.Count(&total)

	var items []models.Project
	if err := base.Order("created_at DESC").Limit(pq.Limit).Offset(pq.Offset()).Find(&items).Error; err != nil {
		utils.InternalError(c, "query failed")
		return
	}
	utils.Paginated(c, items, pq.Page, pq.Limit, total)
}

// PUT /api/admin/projects/:id/status — admin có thể đổi status
func (h *AdminProjectsHandler) UpdateStatus(c *gin.Context) {
	var req struct {
		Status string `json:"status" binding:"required,oneof=planning confirmed completed cancelled"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	res := h.DB.Model(&models.Project{}).Where("id = ?", c.Param("id")).Update("status", req.Status)
	if res.Error != nil {
		utils.InternalError(c, "update failed")
		return
	}
	if res.RowsAffected == 0 {
		utils.NotFound(c, "project not found")
		return
	}
	utils.OK(c, gin.H{"message": "status updated"})
}

// DELETE /api/admin/projects/:id
func (h *AdminProjectsHandler) Delete(c *gin.Context) {
	res := h.DB.Delete(&models.Project{}, c.Param("id"))
	if res.RowsAffected == 0 {
		utils.NotFound(c, "project not found")
		return
	}
	utils.OK(c, gin.H{"message": "project deleted"})
}
