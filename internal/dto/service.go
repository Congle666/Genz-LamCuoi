package dto

import "github.com/genz/lamcuoi/internal/utils"

type ServiceCreateRequest struct {
	Name        string  `json:"name"        binding:"required,min=2,max=200"`
	Description string  `json:"description" binding:"omitempty"`
	Price       float64 `json:"price"       binding:"required,gt=0"`
	Category    string  `json:"category"    binding:"required,max=50"`
	Provider    string  `json:"provider"    binding:"omitempty,max=100"`
	ImageURL    string  `json:"image_url"   binding:"omitempty,url,max=500"`
}

type ServiceUpdateRequest struct {
	Name        string  `json:"name"        binding:"required,min=2,max=200"`
	Description string  `json:"description" binding:"omitempty"`
	Price       float64 `json:"price"       binding:"required,gt=0"`
	Category    string  `json:"category"    binding:"required,max=50"`
	Provider    string  `json:"provider"    binding:"omitempty,max=100"`
	ImageURL    string  `json:"image_url"   binding:"omitempty,url,max=500"`
}

type ServiceFilter struct {
	Category string  `form:"category"`
	MinPrice float64 `form:"min_price" binding:"omitempty,gte=0"`
	MaxPrice float64 `form:"max_price" binding:"omitempty,gte=0"`
	Q        string  `form:"q"`
	Sort     string  `form:"sort,default=newest" binding:"omitempty,oneof=newest price_asc price_desc"`
	utils.PageQuery
}
