package utils

import (
	"math"

	"github.com/gin-gonic/gin"
)

type Envelope struct {
	Success bool        `json:"success"`
	Message string      `json:"message,omitempty"`
	Data    interface{} `json:"data,omitempty"`
	Error   string      `json:"error,omitempty"`
	Meta    *Meta       `json:"meta,omitempty"`
}

type Meta struct {
	Page       int   `json:"page"`
	Limit      int   `json:"limit"`
	Total      int64 `json:"total"`
	TotalPages int   `json:"total_pages"`
}

func NewMeta(page, limit int, total int64) *Meta {
	tp := 0
	if limit > 0 {
		tp = int(math.Ceil(float64(total) / float64(limit)))
	}
	return &Meta{Page: page, Limit: limit, Total: total, TotalPages: tp}
}

func OK(c *gin.Context, data interface{}) {
	c.JSON(200, Envelope{Success: true, Message: "OK", Data: data})
}

func OKPaginated(c *gin.Context, data interface{}, meta *Meta) {
	c.JSON(200, Envelope{Success: true, Message: "OK", Data: data, Meta: meta})
}

func Created(c *gin.Context, data interface{}) {
	c.JSON(201, Envelope{Success: true, Message: "Created", Data: data})
}

func NoContent(c *gin.Context) {
	c.JSON(200, Envelope{Success: true, Message: "OK"})
}

func BadRequest(c *gin.Context, msg string) {
	c.AbortWithStatusJSON(400, Envelope{Success: false, Error: msg})
}

func Unauthorized(c *gin.Context, msg string) {
	c.AbortWithStatusJSON(401, Envelope{Success: false, Error: msg})
}

func Forbidden(c *gin.Context, msg string) {
	c.AbortWithStatusJSON(403, Envelope{Success: false, Error: msg})
}

func NotFound(c *gin.Context, msg string) {
	c.AbortWithStatusJSON(404, Envelope{Success: false, Error: msg})
}

func Conflict(c *gin.Context, msg string) {
	c.AbortWithStatusJSON(409, Envelope{Success: false, Error: msg})
}

func ValidationError(c *gin.Context, msg string) {
	c.AbortWithStatusJSON(422, Envelope{Success: false, Error: msg})
}

func InternalError(c *gin.Context, msg string) {
	c.AbortWithStatusJSON(500, Envelope{Success: false, Error: msg})
}
