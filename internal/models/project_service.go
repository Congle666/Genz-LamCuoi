package models

type ProjectService struct {
	ID         uint    `gorm:"primaryKey" json:"id"`
	ProjectID  uint    `gorm:"not null;index" json:"project_id"`
	ServiceID  uint    `gorm:"not null;index" json:"service_id"`
	Quantity   int     `gorm:"not null;default:1" json:"quantity"`
	TotalPrice float64 `gorm:"type:decimal(14,2);not null;default:0" json:"total_price"`

	Service Service `gorm:"foreignKey:ServiceID;constraint:OnDelete:RESTRICT" json:"service,omitempty"`
}
