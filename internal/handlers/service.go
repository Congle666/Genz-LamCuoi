package handlers

import (
	"encoding/json"
	"errors"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
	"github.com/genz/lamcuoi/internal/ws"
)

// broadcastServiceChanged báo mọi client (admin) rằng danh sách dịch vụ đã đổi → tự cập nhật.
func broadcastServiceChanged() {
	if payload, err := json.Marshal(gin.H{"type": "service_changed"}); err == nil {
		ws.Default.Broadcast(payload)
	}
}

// validImageURL chỉ cho phép ảnh upload nội bộ (/api/uploads/...) hoặc URL http(s).
// Chống lưu chuỗi tùy ý (vd javascript:) rồi render ở trang public.
func validImageURL(s string) bool {
	if s == "" {
		return true
	}
	return strings.HasPrefix(s, "/api/uploads/") || strings.HasPrefix(s, "http://") || strings.HasPrefix(s, "https://")
}

type ServiceHandler struct {
	DB *gorm.DB
}

func NewServiceHandler(db *gorm.DB) *ServiceHandler {
	return &ServiceHandler{DB: db}
}

func (h *ServiceHandler) List(c *gin.Context) {
	var f dto.ServiceFilter
	if err := c.ShouldBindQuery(&f); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	q := h.DB.Model(&models.Service{})
	if f.Category != "" {
		q = q.Where("category = ?", f.Category)
	}
	if f.MinPrice > 0 {
		q = q.Where("price >= ?", f.MinPrice)
	}
	if f.MaxPrice > 0 {
		q = q.Where("price <= ?", f.MaxPrice)
	}
	if f.Q != "" {
		like := "%" + f.Q + "%"
		q = q.Where("name LIKE ? OR description LIKE ? OR provider LIKE ?", like, like, like)
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		utils.InternalError(c, "count failed")
		return
	}

	switch f.Sort {
	case "price_asc":
		q = q.Order("price ASC")
	case "price_desc":
		q = q.Order("price DESC")
	default:
		q = q.Order("created_at DESC")
	}

	var items []models.Service
	if err := q.Limit(f.Limit).Offset(f.Offset()).Find(&items).Error; err != nil {
		utils.InternalError(c, "query failed")
		return
	}
	utils.Paginated(c, items, f.Page, f.Limit, total)
}

func (h *ServiceHandler) Get(c *gin.Context) {
	id := c.Param("id")
	var s models.Service
	if err := h.DB.First(&s, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.NotFound(c, "service not found")
			return
		}
		utils.InternalError(c, "database error")
		return
	}
	utils.OK(c, s)
}

func (h *ServiceHandler) Create(c *gin.Context) {
	var req dto.ServiceCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	if !validImageURL(req.ImageURL) {
		utils.ValidationError(c, "ảnh không hợp lệ (chỉ nhận ảnh upload hoặc URL http/https)")
		return
	}
	s := models.Service{
		Name:        req.Name,
		Description: req.Description,
		Price:       req.Price,
		Category:    req.Category,
		Provider:    req.Provider,
		ImageURL:    req.ImageURL,
	}
	if err := h.DB.Create(&s).Error; err != nil {
		utils.InternalError(c, "could not create service")
		return
	}
	broadcastServiceChanged()
	utils.Created(c, s)
}

func (h *ServiceHandler) Update(c *gin.Context) {
	id := c.Param("id")
	var s models.Service
	if err := h.DB.First(&s, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.NotFound(c, "service not found")
			return
		}
		utils.InternalError(c, "database error")
		return
	}

	var req dto.ServiceUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	if !validImageURL(req.ImageURL) {
		utils.ValidationError(c, "ảnh không hợp lệ (chỉ nhận ảnh upload hoặc URL http/https)")
		return
	}

	if err := h.DB.Model(&s).Updates(map[string]interface{}{
		"name":        req.Name,
		"description": req.Description,
		"price":       req.Price,
		"category":    req.Category,
		"provider":    req.Provider,
		"image_url":   req.ImageURL,
	}).Error; err != nil {
		utils.InternalError(c, "could not update service")
		return
	}
	broadcastServiceChanged()
	utils.OK(c, s)
}

func (h *ServiceHandler) Delete(c *gin.Context) {
	id := c.Param("id")
	res := h.DB.Delete(&models.Service{}, id)
	if res.Error != nil {
		utils.InternalError(c, "could not delete service")
		return
	}
	if res.RowsAffected == 0 {
		utils.NotFound(c, "service not found")
		return
	}
	broadcastServiceChanged()
	utils.OK(c, gin.H{"message": "service deleted", "id": id})
}
