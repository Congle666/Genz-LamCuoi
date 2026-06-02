package tests

import (
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/websocket"
	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
)

func wsURL(serverURL, token string) string {
	return "ws" + strings.TrimPrefix(serverURL, "http") + "/api/ws?token=" + token
}

// E2E: dial WS với token hợp lệ → khi staff chấm công, leader nhận push "notification" tức thì.
func TestWebSocketReceivesNotification(t *testing.T) {
	resetDB(t)
	_, _, leaderID, leaderTok, _, staffTok, teamID := setupNotifScenario(t)

	srv := httptest.NewServer(testRouter)
	defer srv.Close()

	conn, _, err := websocket.DefaultDialer.Dial(wsURL(srv.URL, leaderTok), nil)
	require.NoError(t, err)
	defer conn.Close()

	// Đợi client đăng ký vào hub xong rồi mới tạo sự kiện.
	time.Sleep(200 * time.Millisecond)
	createTSForNotif(t, staffTok, "2026-09-01", teamID) // staff chấm công → push tới leader

	require.NoError(t, conn.SetReadDeadline(time.Now().Add(5*time.Second)))
	_, data, err := conn.ReadMessage()
	require.NoError(t, err)

	var msg struct {
		Type string              `json:"type"`
		Data models.Notification `json:"data"`
	}
	require.NoError(t, json.Unmarshal(data, &msg))
	require.Equal(t, "notification", msg.Type)
	require.Equal(t, leaderID, msg.Data.UserID)
	require.Equal(t, models.NotifTimesheetSubmitted, msg.Data.Type)
}

// Token sai → handshake bị từ chối (không upgrade).
func TestWebSocketRejectsBadToken(t *testing.T) {
	srv := httptest.NewServer(testRouter)
	defer srv.Close()

	conn, _, err := websocket.DefaultDialer.Dial(wsURL(srv.URL, "bad.token.value"), nil)
	if conn != nil {
		conn.Close()
	}
	require.Error(t, err)
}
