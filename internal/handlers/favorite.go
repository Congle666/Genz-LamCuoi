package handlers

import (
	"strconv"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type FavoriteHandler struct {
	DB *gorm.DB
}

func NewFavoriteHandler(db *gorm.DB) *FavoriteHandler {
	return &FavoriteHandler{DB: db}
}

func (h *FavoriteHandler) List(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var favs []models.Favorite
	if err := h.DB.Preload("Service").
		Where("user_id = ?", uid).
		Order("created_at DESC").
		Find(&favs).Error; err != nil {
		utils.InternalError(c, "query failed")
		return
	}
	utils.OK(c, favs)
}

func (h *FavoriteHandler) Add(c *gin.Context) {
	uid := utils.CurrentUserID(c)

	sid64, err := strconv.ParseUint(c.Param("service_id"), 10, 64)
	if err != nil || sid64 == 0 {
		utils.BadRequest(c, "invalid service_id")
		return
	}
	sid := uint(sid64)

	var s models.Service
	if err := h.DB.First(&s, sid).Error; err != nil {
		utils.NotFound(c, "service not found")
		return
	}

	// Idempotent: nếu đã tồn tại, FirstOrCreate trả row hiện có (không tạo duplicate).
	fav := models.Favorite{UserID: uid, ServiceID: sid}
	if err := h.DB.Where("user_id = ? AND service_id = ?", uid, sid).
		FirstOrCreate(&fav).Error; err != nil {
		utils.InternalError(c, "could not add favorite")
		return
	}
	utils.Created(c, fav)
}

func (h *FavoriteHandler) Remove(c *gin.Context) {
	uid := utils.CurrentUserID(c)

	sid64, err := strconv.ParseUint(c.Param("service_id"), 10, 64)
	if err != nil || sid64 == 0 {
		utils.BadRequest(c, "invalid service_id")
		return
	}

	res := h.DB.Where("user_id = ? AND service_id = ?", uid, uint(sid64)).
		Delete(&models.Favorite{})
	if res.Error != nil && res.Error != gorm.ErrRecordNotFound {
		utils.InternalError(c, "could not remove favorite")
		return
	}
	if res.RowsAffected == 0 {
		utils.NotFound(c, "favorite not found")
		return
	}
	utils.OK(c, gin.H{"message": "favorite removed"})
}
