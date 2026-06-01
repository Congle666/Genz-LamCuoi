package dto

import "time"

type ProjectCreateRequest struct {
	ProjectName string     `json:"project_name" binding:"required,min=2,max=200"`
	WeddingDate *time.Time `json:"wedding_date" binding:"omitempty"`
	Location    string     `json:"location"     binding:"omitempty,max=255"`
	Budget      float64    `json:"budget"       binding:"omitempty,gte=0"`
	Status      string     `json:"status"       binding:"omitempty,oneof=planning confirmed completed cancelled"`
}

type ProjectUpdateRequest struct {
	ProjectName string     `json:"project_name" binding:"required,min=2,max=200"`
	WeddingDate *time.Time `json:"wedding_date" binding:"omitempty"`
	Location    string     `json:"location"     binding:"omitempty,max=255"`
	Budget      float64    `json:"budget"       binding:"omitempty,gte=0"`
	Status      string     `json:"status"       binding:"omitempty,oneof=planning confirmed completed cancelled"`
}

type AddServiceToProjectRequest struct {
	ServiceID uint `json:"service_id" binding:"required,gt=0"`
	Quantity  int  `json:"quantity"   binding:"required,gt=0,lte=1000"`
}
