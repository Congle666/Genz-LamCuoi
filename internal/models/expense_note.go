package models

import "time"

const (
	ExpenseTypeIncome  = "income"  // thu (tiền khách trả, hoàn ứng...)
	ExpenseTypeExpense = "expense" // chi (mua đồ, ăn uống, di chuyển...)
)

// ExpenseNote — ghi chú thu/chi phát sinh trong quá trình làm.
// CHỈ ghi audit, KHÔNG cộng/trừ vào lương (theo yêu cầu user).
type ExpenseNote struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	UserID       uint      `gorm:"not null;index" json:"user_id"`
	TimesheetID  *uint     `gorm:"index" json:"timesheet_id"` // optional: có thể gắn vào 1 timesheet hoặc đứng độc lập
	Type         string    `gorm:"size:20;not null" json:"type"` // income | expense
	Amount       float64   `gorm:"type:decimal(12,2);not null" json:"amount"`
	Description  string    `gorm:"type:text" json:"description"`
	OccurredAt   time.Time `gorm:"type:date;not null;index" json:"occurred_at"`
	CreatedAt    time.Time `json:"created_at"`

	User User `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"-"`
}
