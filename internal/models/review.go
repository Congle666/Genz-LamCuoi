package models

import "time"

type Review struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	ServiceID uint      `gorm:"not null;index;uniqueIndex:uniq_user_service" json:"service_id"`
	UserID    uint      `gorm:"not null;index;uniqueIndex:uniq_user_service" json:"user_id"`
	Rating    int       `gorm:"not null" json:"rating"` // 1..5
	Comment   string    `gorm:"type:text" json:"comment"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	User    User    `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"user,omitempty"`
	Service Service `gorm:"foreignKey:ServiceID;constraint:OnDelete:CASCADE" json:"-"`
}
