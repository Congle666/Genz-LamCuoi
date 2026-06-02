package models

import "time"

const (
	PayoutPeriodWeek  = "week"
	PayoutPeriodMonth = "month"
)

// Payout — bản ghi 1 lần trả lương cho 1 nhân viên trong 1 kỳ (tuần hoặc tháng).
// Admin chốt lương → snapshot số liệu + thông tin ngân hàng tại thời điểm trả (immutable).
// Unique theo (user, period_type, period_from, period_to) → 1 kỳ chỉ trả 1 lần (chống double-pay).
type Payout struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	UserID     uint      `gorm:"not null;uniqueIndex:idx_payout_period,priority:1" json:"user_id"`
	PeriodType string    `gorm:"size:10;not null;uniqueIndex:idx_payout_period,priority:2" json:"period_type"` // week | month
	PeriodFrom time.Time `gorm:"type:date;not null;uniqueIndex:idx_payout_period,priority:3" json:"period_from"`
	PeriodTo   time.Time `gorm:"type:date;not null;uniqueIndex:idx_payout_period,priority:4" json:"period_to"`

	// Snapshot lương tại lúc trả.
	GrossSalary  float64 `gorm:"type:decimal(12,2);not null;default:0" json:"gross_salary"`
	TotalIncome  float64 `gorm:"type:decimal(12,2);not null;default:0" json:"total_income"`
	TotalExpense float64 `gorm:"type:decimal(12,2);not null;default:0" json:"total_expense"`
	NetSalary    float64 `gorm:"type:decimal(12,2);not null;default:0" json:"net_salary"`

	// Snapshot thông tin ngân hàng tại lúc trả.
	BankBin         string `gorm:"size:10" json:"bank_bin"`
	BankAccountNo   string `gorm:"size:30" json:"bank_account_no"`
	BankAccountName string `gorm:"size:100" json:"bank_account_name"`

	Note         string     `gorm:"type:text" json:"note"`
	PaidByUserID *uint      `gorm:"index" json:"paid_by_user_id,omitempty"`
	PaidAt       time.Time  `json:"paid_at"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`

	User   User  `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"user,omitempty"`
	PaidBy *User `gorm:"foreignKey:PaidByUserID" json:"paid_by,omitempty"`
}
