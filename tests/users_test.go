package tests

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"
)

func TestUsers_GetProfile_Success(t *testing.T) {
	resetDB(t)
	uid, tok := createUser(t, "profile@test.com", "secret123", "user")

	rec := doJSON("GET", "/api/users/profile", nil, tok)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())

	e := parseEnvelope(t, rec)
	var u struct {
		ID    uint   `json:"id"`
		Email string `json:"email"`
		Name  string `json:"name"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &u))
	require.Equal(t, uid, u.ID)
	require.Equal(t, "profile@test.com", u.Email)
}

func TestUsers_GetProfile_NoAuth(t *testing.T) {
	resetDB(t)
	rec := doJSON("GET", "/api/users/profile", nil, "")
	require.Equal(t, http.StatusUnauthorized, rec.Code)
}

func TestUsers_UpdateProfile_HappyPath(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "upd@test.com", "secret123", "user")

	rec := doJSON("PUT", "/api/users/profile", gin.H{
		"name":    "Updated Name",
		"phone":   "0999999999",
		"address": "123 Le Loi",
	}, tok)
	require.Equal(t, http.StatusOK, rec.Code)
}

func TestUsers_UpdateProfile_DoesNotEscalateRole(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "escal@test.com", "secret123", "user")

	doJSON("PUT", "/api/users/profile", gin.H{
		"name":    "Hacker",
		"role":    "admin",
		"email":   "hacker@evil.com",
		"phone":   "",
		"address": "",
	}, tok)

	rec := doJSON("GET", "/api/users/profile", nil, tok)
	require.Equal(t, http.StatusOK, rec.Code)
	e := parseEnvelope(t, rec)
	var u struct {
		Email string `json:"email"`
		Role  string `json:"role"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &u))
	require.Equal(t, "escal@test.com", u.Email, "email must not change")
	require.Equal(t, "user", u.Role, "role must not escalate")
}

func TestUsers_ChangePassword_WrongOld(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "cp@test.com", "secret123", "user")

	rec := doJSON("PUT", "/api/users/change-password", gin.H{
		"old_password": "WRONG",
		"new_password": "newsecret123",
	}, tok)
	require.Equal(t, http.StatusUnauthorized, rec.Code)
}

func TestUsers_ChangePassword_Success(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "cps@test.com", "secret123", "user")

	rec := doJSON("PUT", "/api/users/change-password", gin.H{
		"old_password": "secret123",
		"new_password": "newsecret456",
	}, tok)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())

	// Verify login với password mới hoạt động.
	rec = doJSON("POST", "/api/auth/login", gin.H{
		"email":    "cps@test.com",
		"password": "newsecret456",
	}, "")
	require.Equal(t, http.StatusOK, rec.Code)

	// Password cũ phải fail.
	rec = doJSON("POST", "/api/auth/login", gin.H{
		"email":    "cps@test.com",
		"password": "secret123",
	}, "")
	require.Equal(t, http.StatusUnauthorized, rec.Code)
}
