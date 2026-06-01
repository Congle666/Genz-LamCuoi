package models

import "time"

// StaffInvite is an admin-created onboarding link for staff/leader access.
// The raw token is only returned once; the database stores a SHA-256 hash.
type StaffInvite struct {
	ID              uint      `gorm:"primaryKey" json:"id"`
	TokenHash       string    `gorm:"size:64;uniqueIndex;not null" json:"-"`
	Role            string    `gorm:"size:20;not null" json:"role"`
	TeamID          *uint     `gorm:"index" json:"team_id"`
	HourlyRate      float64   `gorm:"type:decimal(10,2);not null;default:0" json:"hourly_rate"`
	OTMultiplier    float64   `gorm:"type:decimal(4,2);not null;default:1.5" json:"ot_multiplier"`
	WorkStartHour   int       `gorm:"not null;default:9" json:"work_start_hour"`
	WorkEndHour     int       `gorm:"not null;default:18" json:"work_end_hour"`
	MaxUses         int       `gorm:"not null;default:1" json:"max_uses"`
	UsedCount       int       `gorm:"not null;default:0" json:"used_count"`
	ExpiresAt       time.Time `gorm:"not null;index" json:"expires_at"`
	CreatedByUserID uint      `gorm:"not null;index" json:"created_by_user_id"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Team        *Team                   `gorm:"foreignKey:TeamID" json:"team,omitempty"`
	CreatedBy   User                    `gorm:"foreignKey:CreatedByUserID;constraint:OnDelete:CASCADE" json:"created_by,omitempty"`
	Redemptions []StaffInviteRedemption `gorm:"foreignKey:StaffInviteID" json:"redemptions,omitempty"`
}

type StaffInviteRedemption struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	StaffInviteID uint      `gorm:"not null;uniqueIndex:idx_staff_invite_user" json:"staff_invite_id"`
	UserID        uint      `gorm:"not null;uniqueIndex:idx_staff_invite_user" json:"user_id"`
	CreatedAt     time.Time `json:"created_at"`

	StaffInvite StaffInvite `gorm:"foreignKey:StaffInviteID;constraint:OnDelete:CASCADE" json:"staff_invite,omitempty"`
	User        User        `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"user,omitempty"`
}
