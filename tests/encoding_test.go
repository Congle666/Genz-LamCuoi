package tests

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
)

// TestRegisterPreservesVietnameseUTF8 chốt rằng tên tiếng Việt có dấu đi qua
// API thật (register → DB → response → GET profile) KHÔNG bị hỏng mã hoá.
// Đây là regression guard cho sự cố mojibake do seed bằng shell Windows.
func TestRegisterPreservesVietnameseUTF8(t *testing.T) {
	resetDB(t)

	name := "Nguyễn Văn Đặc Biệt Ếệ Ổ"
	rec := doJSON("POST", "/api/auth/register", gin.H{
		"email":    "viet@test.com",
		"password": "secret123",
		"name":     name,
	}, "")
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())

	var data struct {
		Token string `json:"token"`
		User  struct {
			ID   uint   `json:"id"`
			Name string `json:"name"`
		} `json:"user"`
	}
	e := parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &data))

	// 1) Response giữ nguyên dấu.
	require.Equal(t, name, data.User.Name)

	// 2) DB lưu đúng UTF-8 (đọc lại trực tiếp).
	var u models.User
	require.NoError(t, testDB.First(&u, data.User.ID).Error)
	require.Equal(t, name, u.Name)

	// 3) GET profile trả đúng dấu.
	pr := doJSON("GET", "/api/users/profile", nil, data.Token)
	require.Equal(t, http.StatusOK, pr.Code, "body=%s", pr.Body.String())
	var prof struct {
		Name string `json:"name"`
	}
	e = parseEnvelope(t, pr)
	require.NoError(t, json.Unmarshal(e.Data, &prof))
	require.Equal(t, name, prof.Name)
}
