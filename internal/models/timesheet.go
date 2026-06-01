package models

import "time"

const (
	TimesheetStatusPending        = "pending"
	TimesheetStatusLeaderApproved = "leader_approved"
	TimesheetStatusApproved       = "approved"
	TimesheetStatusRejected       = "rejected"
)

// Timesheet — bản chấm công 1 ngày của 1 nhân viên.
// Staff tự tạo (status=pending) → Leader approve/reject.
// Lương chỉ tính trên status=approved.
type Timesheet struct {
	ID     uint  `gorm:"primaryKey" json:"id"`
	UserID uint  `gorm:"not null;index" json:"user_id"`
	TeamID *uint `gorm:"index" json:"team_id"` // denormalized snapshot tại lúc create

	// Ngày làm việc (date only, ignore time).
	WorkDate time.Time `gorm:"type:date;not null;index:idx_user_date,priority:2" json:"work_date"`

	// Clock in/out là DATETIME (date + time HH:MM).
	ClockIn  time.Time `gorm:"not null" json:"clock_in"`
	ClockOut time.Time `gorm:"not null" json:"clock_out"`

	// Computed khi save (BeforeSave).
	HoursRegular float64 `gorm:"type:decimal(5,2);not null;default:0" json:"hours_regular"`
	HoursOT      float64 `gorm:"type:decimal(5,2);not null;default:0" json:"hours_ot"`

	// Snapshot rate tại lúc approve (immutable sau approve).
	HourlyRateSnapshot   float64 `gorm:"type:decimal(10,2);not null;default:0" json:"hourly_rate_snapshot"`
	OTMultiplierSnapshot float64 `gorm:"type:decimal(4,2);not null;default:0" json:"ot_multiplier_snapshot"`
	TotalSalary          float64 `gorm:"type:decimal(12,2);not null;default:0" json:"total_salary"`

	Note string `gorm:"type:text" json:"note"`

	Status           string     `gorm:"size:20;not null;default:'pending';index" json:"status"`
	ApprovedByUserID *uint      `gorm:"index" json:"approved_by_user_id,omitempty"`
	ApprovedAt       *time.Time `json:"approved_at,omitempty"`
	RejectionReason  string     `gorm:"type:text" json:"rejection_reason,omitempty"`

	CreatedAt time.Time `gorm:"index:idx_user_date,priority:1" json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	User       User          `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"user,omitempty"`
	Team       *Team         `gorm:"foreignKey:TeamID" json:"team,omitempty"`
	ApprovedBy *User         `gorm:"foreignKey:ApprovedByUserID" json:"approved_by,omitempty"`
	Expenses   []ExpenseNote `gorm:"foreignKey:TimesheetID" json:"expenses,omitempty"`
}
