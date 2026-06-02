package tests

import (
	"net/http"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"
)

// Credential không phải ID token hợp lệ → 401 (idtoken.Validate fail).
func TestGoogleLoginInvalidToken(t *testing.T) {
	resetDB(t)
	rec := doJSON("POST", "/api/auth/google", gin.H{"credential": "khong-phai-token"}, "")
	require.Equal(t, http.StatusUnauthorized, rec.Code, "body=%s", rec.Body.String())
}

// Thiếu credential → 422.
func TestGoogleLoginMissingCredential(t *testing.T) {
	resetDB(t)
	rec := doJSON("POST", "/api/auth/google", gin.H{}, "")
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code, "body=%s", rec.Body.String())
}
