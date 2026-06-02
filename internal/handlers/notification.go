package handlers

import (
	"encoding/json"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
	"github.com/genz/lamcuoi/internal/ws"
)

type NotificationHandler struct {
	DB *gorm.DB
}

func NewNotificationHandler(db *gorm.DB) *NotificationHandler {
	return &NotificationHandler{DB: db}
}

// GET /api/notifications?limit=30 — danh sách TB của chính mình + số chưa đọc.
func (h *NotificationHandler) List(c *gin.Context) {
	uid := utils.CurrentUserID(c)

	limit := 30
	if v := c.Query("limit"); v != "" {
		var n uint
		if _, err := utils.ParseUint(v, &n); err == nil && n > 0 && n <= 100 {
			limit = int(n)
		}
	}

	var items []models.Notification
	if err := h.DB.Where("user_id = ?", uid).
		Order("created_at DESC").Limit(limit).Find(&items).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}

	var unread int64
	h.DB.Model(&models.Notification{}).Where("user_id = ? AND is_read = ?", uid, false).Count(&unread)

	utils.OK(c, gin.H{"items": items, "unread_count": unread})
}

// PUT /api/notifications/:id/read — đánh dấu 1 TB đã đọc (chỉ của mình).
func (h *NotificationHandler) MarkRead(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	res := h.DB.Model(&models.Notification{}).
		Where("id = ? AND user_id = ?", c.Param("id"), uid).
		Update("is_read", true)
	if res.RowsAffected == 0 {
		utils.NotFound(c, "notification not found")
		return
	}
	utils.OK(c, gin.H{"message": "ok"})
}

// PUT /api/notifications/read-all — đánh dấu tất cả TB của mình đã đọc.
func (h *NotificationHandler) MarkAllRead(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	if err := h.DB.Model(&models.Notification{}).
		Where("user_id = ? AND is_read = ?", uid, false).
		Update("is_read", true).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, gin.H{"message": "ok"})
}

// ===== Helpers dùng chung cho các handler khác (emit TB) =====

// createNotifications tạo TB cho nhiều người nhận (đã dedupe, bỏ id 0).
// excludeUserID: thường là người thao tác — không tự gửi cho chính mình.
func createNotifications(db *gorm.DB, recipients []uint, excludeUserID uint, typ, title, message, link string, refID *uint) {
	seen := make(map[uint]bool)
	rows := make([]models.Notification, 0, len(recipients))
	for _, uid := range recipients {
		if uid == 0 || uid == excludeUserID || seen[uid] {
			continue
		}
		seen[uid] = true
		rows = append(rows, models.Notification{
			UserID:  uid,
			Type:    typ,
			Title:   title,
			Message: message,
			Link:    link,
			RefID:   refID,
		})
	}
	if len(rows) == 0 {
		return
	}
	if err := db.Create(&rows).Error; err != nil {
		// Insert lỗi → KHÔNG push (tránh thông báo "ma" không có trong DB).
		return
	}

	// Push realtime qua WebSocket tới từng người nhận (chuông/toast bật ngay).
	for i := range rows {
		payload, err := json.Marshal(gin.H{"type": "notification", "data": rows[i]})
		if err != nil {
			continue
		}
		ws.Default.PushToUser(rows[i].UserID, payload)
	}
}

// adminUserIDs trả về id của tất cả admin (người nhận TB cần verify).
func adminUserIDs(db *gorm.DB) []uint {
	var ids []uint
	db.Model(&models.User{}).Where("role = ?", models.RoleAdmin).Pluck("id", &ids)
	return ids
}

// userName lấy tên hiển thị của 1 user (cho message TB).
func userName(db *gorm.DB, id uint) string {
	var u models.User
	db.Select("name").First(&u, id)
	return u.Name
}

// teamLeaderID trả leader của team (nil nếu không có).
func teamLeaderID(db *gorm.DB, teamID *uint) *uint {
	if teamID == nil {
		return nil
	}
	var team models.Team
	if db.First(&team, *teamID).Error != nil {
		return nil
	}
	return team.LeaderUserID
}
