package handlers

import (
	"errors"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type ProjectHandler struct {
	DB *gorm.DB
}

func NewProjectHandler(db *gorm.DB) *ProjectHandler {
	return &ProjectHandler{DB: db}
}

func (h *ProjectHandler) List(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var pq utils.PageQuery
	if err := c.ShouldBindQuery(&pq); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	q := h.DB.Model(&models.Project{}).Where("user_id = ?", uid)
	var total int64
	if err := q.Count(&total).Error; err != nil {
		utils.InternalError(c, "count failed")
		return
	}

	var items []models.Project
	if err := q.Order("created_at DESC").Limit(pq.Limit).Offset(pq.Offset()).Find(&items).Error; err != nil {
		utils.InternalError(c, "query failed")
		return
	}
	utils.Paginated(c, items, pq.Page, pq.Limit, total)
}

func (h *ProjectHandler) Create(c *gin.Context) {
	var req dto.ProjectCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	uid := utils.CurrentUserID(c)

	status := req.Status
	if status == "" {
		status = "planning"
	}
	p := models.Project{
		UserID:      uid,
		ProjectName: req.ProjectName,
		WeddingDate: req.WeddingDate,
		Location:    req.Location,
		Budget:      req.Budget,
		Status:      status,
	}
	if err := h.DB.Create(&p).Error; err != nil {
		utils.InternalError(c, "could not create project")
		return
	}
	utils.Created(c, p)
}

func (h *ProjectHandler) Get(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var p models.Project
	err := h.DB.Preload("ProjectServices.Service").
		Where("id = ? AND user_id = ?", c.Param("id"), uid).First(&p).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.NotFound(c, "project not found")
			return
		}
		utils.InternalError(c, "database error")
		return
	}

	var total float64
	for _, ps := range p.ProjectServices {
		total += ps.TotalPrice
	}
	utils.OK(c, gin.H{
		"project":    p,
		"total_cost": total,
	})
}

func (h *ProjectHandler) Update(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var p models.Project
	if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), uid).First(&p).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.NotFound(c, "project not found")
			return
		}
		utils.InternalError(c, "database error")
		return
	}

	var req dto.ProjectUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	status := req.Status
	if status == "" {
		status = p.Status
	}
	if err := h.DB.Model(&p).Updates(map[string]interface{}{
		"project_name": req.ProjectName,
		"wedding_date": req.WeddingDate,
		"location":     req.Location,
		"budget":       req.Budget,
		"status":       status,
	}).Error; err != nil {
		utils.InternalError(c, "could not update project")
		return
	}
	utils.OK(c, p)
}

func (h *ProjectHandler) Delete(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	res := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), uid).Delete(&models.Project{})
	if res.Error != nil {
		utils.InternalError(c, "could not delete project")
		return
	}
	if res.RowsAffected == 0 {
		utils.NotFound(c, "project not found")
		return
	}
	utils.OK(c, gin.H{"message": "project deleted"})
}

func (h *ProjectHandler) AddService(c *gin.Context) {
	uid := utils.CurrentUserID(c)

	var p models.Project
	if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), uid).First(&p).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.NotFound(c, "project not found")
			return
		}
		utils.InternalError(c, "database error")
		return
	}

	var req dto.AddServiceToProjectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	var s models.Service
	if err := h.DB.First(&s, req.ServiceID).Error; err != nil {
		utils.NotFound(c, "service not found")
		return
	}

	ps := models.ProjectService{
		ProjectID:  p.ID,
		ServiceID:  s.ID,
		Quantity:   req.Quantity,
		TotalPrice: float64(req.Quantity) * s.Price,
	}
	if err := h.DB.Create(&ps).Error; err != nil {
		utils.InternalError(c, "could not add service to project")
		return
	}
	utils.Created(c, ps)
}

func (h *ProjectHandler) RemoveService(c *gin.Context) {
	uid := utils.CurrentUserID(c)

	// Verify ownership of project trước khi delete project_service.
	var p models.Project
	if err := h.DB.Where("id = ? AND user_id = ?", c.Param("id"), uid).First(&p).Error; err != nil {
		utils.NotFound(c, "project not found")
		return
	}

	res := h.DB.Where("project_id = ? AND service_id = ?", p.ID, c.Param("service_id")).
		Delete(&models.ProjectService{})
	if res.Error != nil {
		utils.InternalError(c, "could not remove service")
		return
	}
	if res.RowsAffected == 0 {
		utils.NotFound(c, "service not in this project")
		return
	}
	utils.OK(c, gin.H{"message": "service removed from project"})
}
