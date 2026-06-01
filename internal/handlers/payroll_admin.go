package handlers

import (
	"errors"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type PayrollAdminHandler struct {
	DB *gorm.DB
}

func NewPayrollAdminHandler(db *gorm.DB) *PayrollAdminHandler {
	return &PayrollAdminHandler{DB: db}
}

// ===== TEAMS =====

func (h *PayrollAdminHandler) ListTeams(c *gin.Context) {
	var teams []models.Team
	if err := h.DB.Preload("Leader").Preload("Members.User").Order("created_at DESC").Find(&teams).Error; err != nil {
		utils.InternalError(c, "query failed")
		return
	}
	utils.OK(c, teams)
}

func (h *PayrollAdminHandler) CreateTeam(c *gin.Context) {
	var req dto.TeamCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	t := models.Team{Name: req.Name, Description: req.Description, LeaderUserID: req.LeaderUserID}
	if err := h.DB.Create(&t).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	// Nếu có leader → upsert role thành "leader"
	if req.LeaderUserID != nil {
		h.DB.Model(&models.User{}).Where("id = ?", *req.LeaderUserID).Update("role", models.RoleLeader)
	}
	utils.Created(c, t)
}

func (h *PayrollAdminHandler) UpdateTeam(c *gin.Context) {
	var req dto.TeamUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	var t models.Team
	if err := h.DB.First(&t, c.Param("id")).Error; err != nil {
		utils.NotFound(c, "team not found")
		return
	}
	t.Name = req.Name
	t.Description = req.Description
	t.LeaderUserID = req.LeaderUserID
	if err := h.DB.Save(&t).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	if req.LeaderUserID != nil {
		h.DB.Model(&models.User{}).Where("id = ?", *req.LeaderUserID).Update("role", models.RoleLeader)
	}
	utils.OK(c, t)
}

func (h *PayrollAdminHandler) DeleteTeam(c *gin.Context) {
	res := h.DB.Delete(&models.Team{}, c.Param("id"))
	if res.RowsAffected == 0 {
		utils.NotFound(c, "team not found")
		return
	}
	// Unassign members
	h.DB.Model(&models.StaffProfile{}).Where("team_id = ?", c.Param("id")).Update("team_id", nil)
	utils.OK(c, gin.H{"message": "team deleted"})
}

// ===== STAFF PROFILES =====

func (h *PayrollAdminHandler) ListStaffProfiles(c *gin.Context) {
	var profiles []models.StaffProfile
	if err := h.DB.Preload("User").Preload("Team").Order("created_at DESC").Find(&profiles).Error; err != nil {
		utils.InternalError(c, "query failed")
		return
	}
	utils.OK(c, profiles)
}

func (h *PayrollAdminHandler) UpsertStaffProfile(c *gin.Context) {
	var req dto.StaffProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	// Verify user exists
	var u models.User
	if err := h.DB.First(&u, req.UserID).Error; err != nil {
		utils.NotFound(c, "user not found")
		return
	}

	// Default values
	ot := 1.5
	if req.OTMultiplier != nil {
		ot = *req.OTMultiplier
	}
	startH := 9
	if req.WorkStartHour != nil {
		startH = *req.WorkStartHour
	}
	endH := 18
	if req.WorkEndHour != nil {
		endH = *req.WorkEndHour
	}
	if endH <= startH {
		utils.ValidationError(c, "giờ kết thúc hành chính phải sau giờ bắt đầu")
		return
	}

	var existing models.StaffProfile
	err := h.DB.Where("user_id = ?", req.UserID).First(&existing).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		// Create new
		sp := models.StaffProfile{
			UserID:        req.UserID,
			TeamID:        req.TeamID,
			HourlyRate:    req.HourlyRate,
			OTMultiplier:  ot,
			WorkStartHour: startH,
			WorkEndHour:   endH,
		}
		if err := h.DB.Create(&sp).Error; err != nil {
			utils.InternalError(c, err.Error())
			return
		}
		// Update user role to staff if currently user (don't override admin/leader)
		if u.Role == models.RoleUser {
			h.DB.Model(&u).Update("role", models.RoleStaff)
		}
		utils.Created(c, sp)
		return
	}

	// Update existing
	existing.TeamID = req.TeamID
	existing.HourlyRate = req.HourlyRate
	existing.OTMultiplier = ot
	existing.WorkStartHour = startH
	existing.WorkEndHour = endH
	if err := h.DB.Save(&existing).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	if u.Role == models.RoleUser {
		h.DB.Model(&u).Update("role", models.RoleStaff)
	}
	utils.OK(c, existing)
}

func (h *PayrollAdminHandler) DeleteStaffProfile(c *gin.Context) {
	res := h.DB.Where("user_id = ?", c.Param("user_id")).Delete(&models.StaffProfile{})
	if res.RowsAffected == 0 {
		utils.NotFound(c, "profile not found")
		return
	}
	utils.OK(c, gin.H{"message": "profile deleted"})
}

func (h *PayrollAdminHandler) CreateStaffInvite(c *gin.Context) {
	var req dto.StaffInviteCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	if req.TeamID != nil {
		var team models.Team
		if err := h.DB.First(&team, *req.TeamID).Error; err != nil {
			utils.NotFound(c, "team not found")
			return
		}
	}

	ot := 1.5
	if req.OTMultiplier != nil {
		ot = *req.OTMultiplier
	}
	startH := 9
	if req.WorkStartHour != nil {
		startH = *req.WorkStartHour
	}
	endH := 18
	if req.WorkEndHour != nil {
		endH = *req.WorkEndHour
	}
	if endH <= startH {
		utils.ValidationError(c, "giờ kết thúc hành chính phải sau giờ bắt đầu")
		return
	}

	maxUses := 1
	if req.MaxUses != nil {
		maxUses = *req.MaxUses
	}
	if req.Role == models.RoleLeader {
		maxUses = 1
	}

	expiresInDays := 14
	if req.ExpiresInDays != nil {
		expiresInDays = *req.ExpiresInDays
	}

	token, err := utils.GenerateInviteToken()
	if err != nil {
		utils.InternalError(c, "could not generate invite token")
		return
	}

	invite := models.StaffInvite{
		TokenHash:       utils.HashInviteToken(token),
		Role:            req.Role,
		TeamID:          req.TeamID,
		HourlyRate:      req.HourlyRate,
		OTMultiplier:    ot,
		WorkStartHour:   startH,
		WorkEndHour:     endH,
		MaxUses:         maxUses,
		ExpiresAt:       time.Now().AddDate(0, 0, expiresInDays),
		CreatedByUserID: utils.CurrentUserID(c),
	}
	if err := h.DB.Create(&invite).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}

	utils.Created(c, dto.StaffInviteResponse{
		ID:            invite.ID,
		Token:         token,
		Role:          invite.Role,
		TeamID:        invite.TeamID,
		HourlyRate:    invite.HourlyRate,
		OTMultiplier:  invite.OTMultiplier,
		WorkStartHour: invite.WorkStartHour,
		WorkEndHour:   invite.WorkEndHour,
		MaxUses:       invite.MaxUses,
		UsedCount:     invite.UsedCount,
		ExpiresAt:     invite.ExpiresAt,
	})
}
