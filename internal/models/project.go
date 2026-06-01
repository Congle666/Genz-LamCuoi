package models

import "time"

type Project struct {
	ID          uint       `gorm:"primaryKey" json:"id"`
	UserID      uint       `gorm:"not null;index" json:"user_id"`
	ProjectName string     `gorm:"size:200;not null" json:"project_name"`
	WeddingDate *time.Time `json:"wedding_date"`
	Location    string     `gorm:"size:255" json:"location"`
	Budget      float64    `gorm:"type:decimal(14,2);default:0" json:"budget"`
	Status      string     `gorm:"size:20;default:'planning';not null" json:"status"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	User            User             `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"-"`
	ProjectServices []ProjectService `gorm:"foreignKey:ProjectID;constraint:OnDelete:CASCADE" json:"project_services,omitempty"`
}
