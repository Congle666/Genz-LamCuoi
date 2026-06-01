package dto

import "time"

// ===== TEAM =====
type TeamCreateRequest struct {
	Name         string `json:"name" binding:"required,min=2,max=100"`
	Description  string `json:"description" binding:"omitempty,max=500"`
	LeaderUserID *uint  `json:"leader_user_id" binding:"omitempty"`
}

type TeamUpdateRequest struct {
	Name         string `json:"name" binding:"required,min=2,max=100"`
	Description  string `json:"description" binding:"omitempty,max=500"`
	LeaderUserID *uint  `json:"leader_user_id"`
}

// ===== STAFF PROFILE =====
type StaffProfileRequest struct {
	UserID        uint     `json:"user_id" binding:"required"`
	TeamID        *uint    `json:"team_id"`
	HourlyRate    float64  `json:"hourly_rate" binding:"required,gte=0"`
	OTMultiplier  *float64 `json:"ot_multiplier" binding:"omitempty,gte=1"`
	WorkStartHour *int     `json:"work_start_hour" binding:"omitempty,gte=0,lte=23"`
	WorkEndHour   *int     `json:"work_end_hour" binding:"omitempty,gte=0,lte=23"`
}

type StaffInviteCreateRequest struct {
	Role          string   `json:"role" binding:"required,oneof=staff leader"`
	TeamID        *uint    `json:"team_id"`
	HourlyRate    float64  `json:"hourly_rate" binding:"required,gte=0"`
	OTMultiplier  *float64 `json:"ot_multiplier" binding:"omitempty,gte=1"`
	WorkStartHour *int     `json:"work_start_hour" binding:"omitempty,gte=0,lte=23"`
	WorkEndHour   *int     `json:"work_end_hour" binding:"omitempty,gte=0,lte=23"`
	MaxUses       *int     `json:"max_uses" binding:"omitempty,gte=1,lte=500"`
	ExpiresInDays *int     `json:"expires_in_days" binding:"omitempty,gte=1,lte=365"`
}

type StaffInviteResponse struct {
	ID            uint      `json:"id"`
	Token         string    `json:"token"`
	Role          string    `json:"role"`
	TeamID        *uint     `json:"team_id"`
	HourlyRate    float64   `json:"hourly_rate"`
	OTMultiplier  float64   `json:"ot_multiplier"`
	WorkStartHour int       `json:"work_start_hour"`
	WorkEndHour   int       `json:"work_end_hour"`
	MaxUses       int       `json:"max_uses"`
	UsedCount     int       `json:"used_count"`
	ExpiresAt     time.Time `json:"expires_at"`
}

// ===== TIMESHEET =====
type TimesheetCreateRequest struct {
	WorkDate string   `json:"work_date" binding:"required"` // "2025-05-25"
	ClockIn  string   `json:"clock_in" binding:"required"`  // "08:30" hoặc "2025-05-25T08:30:00Z"
	ClockOut string   `json:"clock_out" binding:"required"`
	TeamID   *uint    `json:"team_id" binding:"omitempty"`
	HoursOT  *float64 `json:"hours_ot" binding:"omitempty,gte=0"`
	Note     string   `json:"note" binding:"omitempty,max=1000"`
}

type TimesheetRejectRequest struct {
	Reason string `json:"reason" binding:"required,max=500"`
}

// ===== EXPENSE NOTE =====
type ExpenseNoteRequest struct {
	TimesheetID *uint   `json:"timesheet_id"`
	Type        string  `json:"type" binding:"required,oneof=income expense"`
	Amount      float64 `json:"amount" binding:"required,gt=0"`
	Description string  `json:"description" binding:"omitempty,max=500"`
	OccurredAt  string  `json:"occurred_at" binding:"required"` // "2025-05-25"
}

// ===== PAYROLL SUMMARY =====
type PayrollSummary struct {
	UserID            uint              `json:"user_id"`
	UserName          string            `json:"user_name"`
	HourlyRate        float64           `json:"hourly_rate"`
	OTMultiplier      float64           `json:"ot_multiplier"`
	PeriodFrom        time.Time         `json:"period_from"`
	PeriodTo          time.Time         `json:"period_to"`
	TotalRegularHours float64           `json:"total_regular_hours"`
	TotalOTHours      float64           `json:"total_ot_hours"`
	RegularSalary     float64           `json:"regular_salary"`
	OTSalary          float64           `json:"ot_salary"`
	GrossSalary       float64           `json:"gross_salary"`
	TotalIncome       float64           `json:"total_income"`  // thưởng, hoàn ứng — cộng vào lương
	TotalExpense      float64           `json:"total_expense"` // mượn, ứng trước — trừ khỏi lương
	NetSalary         float64           `json:"net_salary"`    // = gross + income - expense
	ApprovedCount     int               `json:"approved_count"`
	PendingCount      int               `json:"pending_count"`
	Breakdown         []PayrollDayItem  `json:"breakdown"`
	Expenses          []ExpenseNoteItem `json:"expenses"`
}

type ExpenseNoteItem struct {
	ID          uint    `json:"id"`
	Type        string  `json:"type"`
	Amount      float64 `json:"amount"`
	Description string  `json:"description"`
	OccurredAt  string  `json:"occurred_at"`
}

type PayrollDayItem struct {
	Date         string  `json:"date"`
	ClockIn      string  `json:"clock_in"`
	ClockOut     string  `json:"clock_out"`
	RegularHours float64 `json:"regular_hours"`
	OTHours      float64 `json:"ot_hours"`
	Salary       float64 `json:"salary"`
	Status       string  `json:"status"`
	TimesheetID  uint    `json:"timesheet_id"`
}
