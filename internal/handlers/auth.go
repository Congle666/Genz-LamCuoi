package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"google.golang.org/api/idtoken"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/config"
	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type AuthHandler struct {
	DB  *gorm.DB
	Cfg *config.Config
}

func NewAuthHandler(db *gorm.DB, cfg *config.Config) *AuthHandler {
	return &AuthHandler{DB: db, Cfg: cfg}
}

var (
	errStaffInviteInvalid = errors.New("staff invite invalid")
	errStaffInviteExpired = errors.New("staff invite expired")
	errStaffInviteUsedUp  = errors.New("staff invite used up")
)

func (h *AuthHandler) Register(c *gin.Context) {
	var req dto.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	user := models.User{
		Email:    strings.ToLower(strings.TrimSpace(req.Email)),
		Password: req.Password,
		Name:     strings.TrimSpace(req.Name),
		Phone:    strings.TrimSpace(req.Phone),
		Address:  strings.TrimSpace(req.Address),
		Role:     models.RoleUser,
	}

	err := h.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&user).Error; err != nil {
			return err
		}
		if strings.TrimSpace(req.InviteToken) != "" {
			return applyStaffInviteTx(tx, &user, req.InviteToken)
		}
		return nil
	})
	if err != nil {
		if isDuplicateKey(err) {
			utils.Conflict(c, "email already in use")
			return
		}
		if writeStaffInviteError(c, err) {
			return
		}
		utils.InternalError(c, "could not create user")
		return
	}

	token, err := utils.GenerateToken(h.Cfg, user.ID, user.Email, user.Role)
	if err != nil {
		utils.InternalError(c, "could not issue token")
		return
	}
	utils.Created(c, gin.H{"token": token, "user": user})
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req dto.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	var user models.User
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if err := h.DB.Where("email = ?", email).First(&user).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.Unauthorized(c, "invalid credentials")
			return
		}
		utils.InternalError(c, "database error")
		return
	}
	if !user.CheckPassword(req.Password) {
		utils.Unauthorized(c, "invalid credentials")
		return
	}

	if strings.TrimSpace(req.InviteToken) != "" {
		if err := applyStaffInvite(h.DB, &user, req.InviteToken); err != nil {
			writeStaffInviteError(c, err)
			return
		}
	}

	token, err := utils.GenerateToken(h.Cfg, user.ID, user.Email, user.Role)
	if err != nil {
		utils.InternalError(c, "could not issue token")
		return
	}
	utils.OK(c, gin.H{"token": token, "user": user})
}

// POST /api/auth/google — đăng nhập bằng Google (verify ID token từ Google Identity Services).
// Tìm user theo email; chưa có thì tạo mới (password ngẫu nhiên, role user).
func (h *AuthHandler) GoogleLogin(c *gin.Context) {
	if h.Cfg.GoogleClientID == "" {
		utils.InternalError(c, "google login chưa được cấu hình (thiếu GOOGLE_CLIENT_ID)")
		return
	}

	var req struct {
		Credential  string `json:"credential" binding:"required"`
		InviteToken string `json:"invite_token"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	payload, err := idtoken.Validate(c.Request.Context(), req.Credential, h.Cfg.GoogleClientID)
	if err != nil {
		utils.Unauthorized(c, "google token không hợp lệ")
		return
	}
	// idtoken.Validate kiểm audience + chữ ký nhưng KHÔNG kiểm issuer → check thủ công.
	if iss, _ := payload.Claims["iss"].(string); iss != "accounts.google.com" && iss != "https://accounts.google.com" {
		utils.Unauthorized(c, "google token không hợp lệ")
		return
	}

	email, _ := payload.Claims["email"].(string)
	name, _ := payload.Claims["name"].(string)
	emailVerified, _ := payload.Claims["email_verified"].(bool)
	email = strings.ToLower(strings.TrimSpace(email))
	if email == "" || !emailVerified {
		utils.Unauthorized(c, "email google chưa xác thực")
		return
	}

	var user models.User
	err = h.DB.Where("email = ?", email).First(&user).Error
	switch {
	case errors.Is(err, gorm.ErrRecordNotFound):
		// User mới: tạo + áp invite trong 1 transaction (tránh user "mồ côi" nếu invite lỗi).
		if strings.TrimSpace(name) == "" {
			name = email
		}
		user = models.User{
			Email:    email,
			Password: randomPassword(), // user Google không dùng password (đặt ngẫu nhiên)
			Name:     strings.TrimSpace(name),
			Role:     models.RoleUser,
		}
		txErr := h.DB.Transaction(func(tx *gorm.DB) error {
			if err := tx.Create(&user).Error; err != nil {
				return err
			}
			if strings.TrimSpace(req.InviteToken) != "" {
				return applyStaffInviteTx(tx, &user, req.InviteToken)
			}
			return nil
		})
		if txErr != nil {
			if writeStaffInviteError(c, txErr) {
				return
			}
			utils.InternalError(c, "could not create user")
			return
		}
	case err != nil:
		utils.InternalError(c, "database error")
		return
	default:
		// User đã tồn tại: áp invite nếu có.
		if strings.TrimSpace(req.InviteToken) != "" {
			if err := applyStaffInvite(h.DB, &user, req.InviteToken); err != nil {
				writeStaffInviteError(c, err)
				return
			}
		}
	}

	token, err := utils.GenerateToken(h.Cfg, user.ID, user.Email, user.Role)
	if err != nil {
		utils.InternalError(c, "could not issue token")
		return
	}
	utils.OK(c, gin.H{"token": token, "user": user})
}

// randomPassword sinh chuỗi ngẫu nhiên (sẽ được bcrypt-hash ở BeforeCreate).
func randomPassword() string {
	b := make([]byte, 24)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func (h *AuthHandler) Logout(c *gin.Context) {
	// Stateless JWT: client tự xoá token; endpoint chỉ acknowledge.
	utils.OK(c, gin.H{"message": "logged out"})
}

func applyStaffInvite(db *gorm.DB, user *models.User, rawToken string) error {
	return db.Transaction(func(tx *gorm.DB) error {
		return applyStaffInviteTx(tx, user, rawToken)
	})
}

func applyStaffInviteTx(tx *gorm.DB, user *models.User, rawToken string) error {
	hash := utils.HashInviteToken(strings.TrimSpace(rawToken))

	var invite models.StaffInvite
	if err := tx.Where("token_hash = ?", hash).First(&invite).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errStaffInviteInvalid
		}
		return err
	}
	if time.Now().After(invite.ExpiresAt) {
		return errStaffInviteExpired
	}

	var redemption models.StaffInviteRedemption
	alreadyRedeemed := false
	err := tx.Where("staff_invite_id = ? AND user_id = ?", invite.ID, user.ID).First(&redemption).Error
	if err == nil {
		alreadyRedeemed = true
	} else if !errors.Is(err, gorm.ErrRecordNotFound) {
		return err
	}

	if !alreadyRedeemed {
		res := tx.Model(&models.StaffInvite{}).
			Where("id = ? AND used_count < max_uses", invite.ID).
			UpdateColumn("used_count", gorm.Expr("used_count + 1"))
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return errStaffInviteUsedUp
		}

		redemption = models.StaffInviteRedemption{
			StaffInviteID: invite.ID,
			UserID:        user.ID,
		}
		if err := tx.Create(&redemption).Error; err != nil {
			return err
		}
	}

	nextRole := invite.Role
	if user.Role == models.RoleAdmin {
		nextRole = models.RoleAdmin
	}
	if user.Role == models.RoleLeader && invite.Role == models.RoleStaff {
		nextRole = models.RoleLeader
	}
	if err := tx.Model(&models.User{}).Where("id = ?", user.ID).Update("role", nextRole).Error; err != nil {
		return err
	}

	var profile models.StaffProfile
	err = tx.Where("user_id = ?", user.ID).First(&profile).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		profile = models.StaffProfile{
			UserID:        user.ID,
			TeamID:        invite.TeamID,
			HourlyRate:    invite.HourlyRate,
			OTMultiplier:  invite.OTMultiplier,
			WorkStartHour: invite.WorkStartHour,
			WorkEndHour:   invite.WorkEndHour,
		}
		if err := tx.Create(&profile).Error; err != nil {
			return err
		}
	} else if err != nil {
		return err
	} else {
		profile.TeamID = invite.TeamID
		profile.HourlyRate = invite.HourlyRate
		profile.OTMultiplier = invite.OTMultiplier
		profile.WorkStartHour = invite.WorkStartHour
		profile.WorkEndHour = invite.WorkEndHour
		if err := tx.Save(&profile).Error; err != nil {
			return err
		}
	}

	if invite.Role == models.RoleLeader && invite.TeamID != nil {
		if err := tx.Model(&models.Team{}).Where("id = ?", *invite.TeamID).Update("leader_user_id", user.ID).Error; err != nil {
			return err
		}
	}

	return tx.First(user, user.ID).Error
}

func writeStaffInviteError(c *gin.Context, err error) bool {
	switch {
	case errors.Is(err, errStaffInviteInvalid):
		utils.ValidationError(c, "link mời không hợp lệ")
	case errors.Is(err, errStaffInviteExpired):
		utils.ValidationError(c, "link mời đã hết hạn")
	case errors.Is(err, errStaffInviteUsedUp):
		utils.ValidationError(c, "link mời đã hết lượt sử dụng")
	default:
		return false
	}
	return true
}

func isDuplicateKey(err error) bool {
	if err == nil {
		return false
	}
	msg := strings.ToLower(err.Error())
	return strings.Contains(msg, "duplicate") || strings.Contains(msg, "1062")
}
