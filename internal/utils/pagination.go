package utils

import "github.com/gin-gonic/gin"

type PageQuery struct {
	Page  int `form:"page,default=1" binding:"min=1"`
	Limit int `form:"limit,default=10" binding:"min=1,max=100"`
}

func (p PageQuery) Offset() int {
	if p.Page <= 0 {
		return 0
	}
	return (p.Page - 1) * p.Limit
}

func Paginated(c *gin.Context, data interface{}, page, limit int, total int64) {
	c.JSON(200, Envelope{
		Success: true,
		Message: "OK",
		Data:    data,
		Meta:    NewMeta(page, limit, total),
	})
}
