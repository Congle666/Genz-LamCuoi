package tests

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
)

// Thêm/sửa/xoá dịch vụ → broadcast "service_changed" tới client đang kết nối.
func TestWebSocketServiceBroadcast(t *testing.T) {
	resetDB(t)
	_, adminTok := createUser(t, "wsadmin@test.com", "secret123", models.RoleAdmin)

	srv := httptest.NewServer(testRouter)
	defer srv.Close()

	conn, _, err := websocket.DefaultDialer.Dial(wsURL(srv.URL, adminTok), nil)
	require.NoError(t, err)
	defer conn.Close()

	time.Sleep(200 * time.Millisecond) // đợi client vào hub

	// Tạo dịch vụ → kích hoạt broadcast.
	rec := doJSON("POST", "/api/services", gin.H{
		"name": "Dịch vụ test", "price": 1000000, "category": "test-cat",
	}, adminTok)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())

	require.NoError(t, conn.SetReadDeadline(time.Now().Add(5*time.Second)))
	_, data, err := conn.ReadMessage()
	require.NoError(t, err)
	var msg struct {
		Type string `json:"type"`
	}
	require.NoError(t, json.Unmarshal(data, &msg))
	require.Equal(t, "service_changed", msg.Type)
}
