package handlers

import (
	"github.com/gin-gonic/gin"

	"github.com/genz/lamcuoi/internal/config"
	"github.com/genz/lamcuoi/internal/utils"
	"github.com/genz/lamcuoi/internal/ws"
)

type WSHandler struct {
	Cfg *config.Config
}

func NewWSHandler(cfg *config.Config) *WSHandler {
	return &WSHandler{Cfg: cfg}
}

// GET /api/ws?token=<jwt> — nâng cấp lên WebSocket cho realtime notifications.
// Auth qua query param vì browser WebSocket không gửi được header Authorization.
func (h *WSHandler) Serve(c *gin.Context) {
	token := c.Query("token")
	if token == "" {
		utils.Unauthorized(c, "missing token")
		return
	}
	claims, err := utils.ParseToken(h.Cfg, token)
	if err != nil {
		utils.Unauthorized(c, "invalid token")
		return
	}
	// Upgrade + đăng ký vào hub; lỗi upgrade thì bỏ qua (đã ghi response).
	_ = ws.ServeWS(c.Writer, c.Request, claims.UserID)
}
