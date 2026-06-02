package models

import "time"

// StaffProfile — hồ sơ lương + giờ làm của 1 nhân viên (staff hoặc leader).
// PK = user_id (1 user có 1 profile).
type StaffProfile struct {
	UserID         uint      `gorm:"primaryKey" json:"user_id"`
	TeamID         *uint     `gorm:"index" json:"team_id"` // có thể chưa assign team
	HourlyRate     float64   `gorm:"type:decimal(10,2);not null;default:0" json:"hourly_rate"`
	OTMultiplier   float64   `gorm:"type:decimal(4,2);not null;default:1.5" json:"ot_multiplier"`
	WorkStartHour  int       `gorm:"not null;default:9" json:"work_start_hour"`  // 0..23
	WorkEndHour    int       `gorm:"not null;default:18" json:"work_end_hour"`   // 0..23

	// Thông tin nhận lương (VietQR) — staff/leader tự nhập, dùng để admin chuyển khoản.
	BankBin         string `gorm:"size:10" json:"bank_bin"`          // mã BIN ngân hàng VietQR (vd 970436)
	BankAccountNo   string `gorm:"size:30" json:"bank_account_no"`   // số tài khoản
	BankAccountName string `gorm:"size:100" json:"bank_account_name"` // tên chủ tài khoản (in hoa không dấu)

	JoinedAt       time.Time `json:"joined_at"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`

	User User  `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"user,omitempty"`
	Team *Team `gorm:"foreignKey:TeamID" json:"team,omitempty"`
}
