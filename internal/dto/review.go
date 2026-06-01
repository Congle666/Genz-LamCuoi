package dto

import (
	"time"

	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type ReviewCreateRequest struct {
	Rating  int    `json:"rating"  binding:"required,min=1,max=5"`
	Comment string `json:"comment" binding:"omitempty,max=2000"`
}

type ReviewListQuery struct {
	Sort string `form:"sort,default=newest" binding:"omitempty,oneof=newest oldest highest lowest"`
	utils.PageQuery
}

// ReviewResponse whitelist trường để KHÔNG leak email/phone của reviewer.
type ReviewResponse struct {
	ID        uint      `json:"id"`
	ServiceID uint      `json:"service_id"`
	UserID    uint      `json:"user_id"`
	UserName  string    `json:"user_name"`
	Rating    int       `json:"rating"`
	Comment   string    `json:"comment"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

func ToReviewResponse(r models.Review) ReviewResponse {
	return ReviewResponse{
		ID:        r.ID,
		ServiceID: r.ServiceID,
		UserID:    r.UserID,
		UserName:  r.User.Name,
		Rating:    r.Rating,
		Comment:   r.Comment,
		CreatedAt: r.CreatedAt,
		UpdatedAt: r.UpdatedAt,
	}
}
