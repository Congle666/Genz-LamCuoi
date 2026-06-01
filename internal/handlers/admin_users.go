package handlers

import (
	"errors"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type AdminUsersHandler struct {
	DB *gorm.DB
}

func NewAdminUsersHandler(db *gorm.DB) *AdminUsersHandler {
	return &AdminUsersHandler{DB: db}
}

// GET /api/admin/users?page=1&limit=20&q=...
func (h *AdminUsersHandler) List(c *gin.Context) {
	var pq utils.PageQuery
	if err := c.ShouldBindQuery(&pq); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	q := c.Query("q")
	role := c.Query("role")

	base := h.DB.Model(&models.User{})
	if q != "" {
		like := "%" + q + "%"
		base = base.Where("email LIKE ? OR name LIKE ? OR phone LIKE ?", like, like, like)
	}
	if role != "" {
		switch role {
		case models.RoleUser, models.RoleAdmin, models.RoleStaff, models.RoleLeader:
			base = base.Where("role = ?", role)
		default:
			utils.ValidationError(c, "invalid role")
			return
		}
	}

	var total int64
	if err := base.Count(&total).Error; err != nil {
		utils.InternalError(c, "count failed")
		return
	}

	type row struct {
		ID            uint
		Email         string
		Name          string
		Phone         string
		Role          string
		ProjectsCount int64
		TotalBudget   float64
		CreatedAt     string
	}
	var rs []row
	err := base.
		Select(`users.id, users.email, users.name, users.phone, users.role,
			COALESCE(COUNT(DISTINCT projects.id), 0) AS projects_count,
			COALESCE(SUM(DISTINCT projects.budget), 0) AS total_budget,
			users.created_at`).
		Joins("LEFT JOIN projects ON projects.user_id = users.id").
		Group("users.id, users.email, users.name, users.phone, users.role, users.created_at").
		Order("users.created_at DESC").
		Limit(pq.Limit).
		Offset(pq.Offset()).
		Scan(&rs).Error
	if err != nil {
		utils.InternalError(c, "query failed")
		return
	}

	out := make([]dto.AdminUserRow, 0, len(rs))
	for _, r := range rs {
		out = append(out, dto.AdminUserRow{
			ID:            r.ID,
			Email:         r.Email,
			Name:          r.Name,
			Phone:         r.Phone,
			Role:          r.Role,
			ProjectsCount: r.ProjectsCount,
			TotalBudget:   r.TotalBudget,
			CreatedAt:     r.CreatedAt,
		})
	}
	utils.Paginated(c, out, pq.Page, pq.Limit, total)
}

// PUT /api/admin/users/:id/role
func (h *AdminUsersHandler) UpdateRole(c *gin.Context) {
	var req dto.UpdateUserRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	currentUserID := utils.CurrentUserID(c)
	idStr := c.Param("id")

	var u models.User
	if err := h.DB.First(&u, idStr).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.NotFound(c, "user not found")
			return
		}
		utils.InternalError(c, "database error")
		return
	}

	// Prevent self-demotion to avoid lockout
	if u.ID == currentUserID && req.Role != "admin" {
		utils.BadRequest(c, "không thể tự hạ quyền admin của chính bạn")
		return
	}

	if err := h.DB.Model(&u).Update("role", req.Role).Error; err != nil {
		utils.InternalError(c, "update failed")
		return
	}
	utils.OK(c, gin.H{"message": "role updated", "user_id": u.ID, "role": req.Role})
}

// DELETE /api/admin/users/:id
func (h *AdminUsersHandler) Delete(c *gin.Context) {
	currentUserID := utils.CurrentUserID(c)
	idStr := c.Param("id")

	var u models.User
	if err := h.DB.First(&u, idStr).Error; err != nil {
		utils.NotFound(c, "user not found")
		return
	}
	if u.ID == currentUserID {
		utils.BadRequest(c, "không thể xoá chính bạn")
		return
	}
	if err := h.DB.Delete(&u).Error; err != nil {
		utils.InternalError(c, "delete failed")
		return
	}
	utils.OK(c, gin.H{"message": "user deleted"})
}
