package models

import "time"

// Team — nhóm nhân viên với 1 leader quản lý chấm công + approve timesheets.
type Team struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Name         string    `gorm:"size:100;not null" json:"name"`
	Description  string    `gorm:"type:text" json:"description"`
	LeaderUserID *uint     `gorm:"index" json:"leader_user_id"` // nullable: team có thể chưa có leader
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`

	Leader  *User          `gorm:"foreignKey:LeaderUserID" json:"leader,omitempty"`
	Members []StaffProfile `gorm:"foreignKey:TeamID" json:"members,omitempty"`
}
