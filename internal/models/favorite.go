package models

import "time"

type Favorite struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    uint      `gorm:"not null;uniqueIndex:uniq_user_service_fav" json:"user_id"`
	ServiceID uint      `gorm:"not null;uniqueIndex:uniq_user_service_fav" json:"service_id"`
	CreatedAt time.Time `json:"created_at"`

	Service Service `gorm:"foreignKey:ServiceID;constraint:OnDelete:CASCADE" json:"service,omitempty"`
}
