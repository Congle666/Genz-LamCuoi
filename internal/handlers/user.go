package handlers

import (
	"errors"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type UserHandler struct {
	DB *gorm.DB
}

func NewUserHandler(db *gorm.DB) *UserHandler {
	return &UserHandler{DB: db}
}

func (h *UserHandler) GetProfile(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var u models.User
	if err := h.DB.First(&u, uid).Error; err != nil {
		utils.NotFound(c, "user not found")
		return
	}
	utils.OK(c, u)
}

func (h *UserHandler) UpdateProfile(c *gin.Context) {
	var req dto.UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	uid := utils.CurrentUserID(c)

	// Whitelist tường minh - không cho email/password/role escalate.
	if err := h.DB.Model(&models.User{}).Where("id = ?", uid).Updates(map[string]interface{}{
		"name":    req.Name,
		"phone":   req.Phone,
		"address": req.Address,
	}).Error; err != nil {
		utils.InternalError(c, "could not update profile")
		return
	}

	var u models.User
	if err := h.DB.First(&u, uid).Error; err != nil {
		utils.NotFound(c, "user not found")
		return
	}
	utils.OK(c, u)
}

func (h *UserHandler) ChangePassword(c *gin.Context) {
	var req dto.ChangePasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	uid := utils.CurrentUserID(c)

	var u models.User
	if err := h.DB.First(&u, uid).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.NotFound(c, "user not found")
			return
		}
		utils.InternalError(c, "database error")
		return
	}

	if !u.CheckPassword(req.OldPassword) {
		utils.Unauthorized(c, "old password incorrect")
		return
	}

	newHash, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), 12)
	if err != nil {
		utils.InternalError(c, "could not hash password")
		return
	}

	// Update password trực tiếp qua column để tránh trigger BeforeUpdate (hash lần 2).
	if err := h.DB.Model(&models.User{}).Where("id = ?", uid).Update("password", string(newHash)).Error; err != nil {
		utils.InternalError(c, "could not update password")
		return
	}

	utils.OK(c, gin.H{"message": "password updated"})
}
