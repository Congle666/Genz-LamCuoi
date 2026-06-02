package models

import "time"

const (
	NotifTimesheetSubmitted   = "timesheet_submitted"    // có ca mới chờ duyệt (gửi leader/admin)
	NotifTimesheetNeedsVerify = "timesheet_needs_verify" // leader đã duyệt, cần admin verify
	NotifTimesheetApproved    = "timesheet_approved"     // ca đã được duyệt (gửi owner)
	NotifTimesheetRejected    = "timesheet_rejected"     // ca bị từ chối (gửi owner)
	NotifPayoutPaid           = "payout_paid"            // đã thanh toán lương (gửi owner)
)

// Notification — thông báo in-app cho 1 người nhận (UserID).
// Tạo tại các bước chấm công/duyệt/trả lương để không bỏ lỡ.
type Notification struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    uint      `gorm:"not null;index:idx_notif_user_read,priority:1" json:"user_id"` // người nhận
	Type      string    `gorm:"size:40;not null" json:"type"`
	Title     string    `gorm:"size:160;not null" json:"title"`
	Message   string    `gorm:"type:text" json:"message"`
	Link      string    `gorm:"size:160" json:"link"`   // route frontend để mở khi click
	RefID     *uint     `gorm:"index" json:"ref_id,omitempty"` // id timesheet/payout liên quan
	Read      bool      `gorm:"column:is_read;not null;default:false;index:idx_notif_user_read,priority:2" json:"read"` // 'read' là reserved word → cột is_read
	CreatedAt time.Time `gorm:"index" json:"created_at"`
}
