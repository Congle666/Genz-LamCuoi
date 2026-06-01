package middleware

import (
	"strings"

	"github.com/gin-gonic/gin"

	"github.com/genz/lamcuoi/internal/config"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

func JWT(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		h := c.GetHeader("Authorization")
		if h == "" || !strings.HasPrefix(h, "Bearer ") {
			utils.Unauthorized(c, "missing bearer token")
			return
		}
		tokenStr := strings.TrimSpace(strings.TrimPrefix(h, "Bearer "))
		if tokenStr == "" {
			utils.Unauthorized(c, "empty token")
			return
		}
		claims, err := utils.ParseToken(cfg, tokenStr)
		if err != nil {
			utils.Unauthorized(c, "invalid or expired token")
			return
		}
		c.Set("user_id", claims.UserID)
		c.Set("email", claims.Email)
		c.Set("role", claims.Role)
		c.Next()
	}
}

func AdminOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		if utils.CurrentRole(c) != models.RoleAdmin {
			utils.Forbidden(c, "admin only")
			return
		}
		c.Next()
	}
}

// StaffOnly — staff, leader, hoặc admin đều OK (chặn 'user' không có hồ sơ nhân viên).
func StaffOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		role := utils.CurrentRole(c)
		if role != models.RoleStaff && role != models.RoleLeader && role != models.RoleAdmin {
			utils.Forbidden(c, "chỉ nhân viên mới truy cập được")
			return
		}
		c.Next()
	}
}

// LeaderOrAdmin — leader hoặc admin.
func LeaderOrAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		role := utils.CurrentRole(c)
		if role != models.RoleLeader && role != models.RoleAdmin {
			utils.Forbidden(c, "leader hoặc admin only")
			return
		}
		c.Next()
	}
}
