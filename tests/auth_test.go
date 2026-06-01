package tests

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"
)

func TestRegister_Success(t *testing.T) {
	resetDB(t)
	rec := doJSON("POST", "/api/auth/register", gin.H{
		"email":    "alice@test.com",
		"password": "secret123",
		"name":     "Alice",
		"phone":    "0901234567",
	}, "")
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())

	e := parseEnvelope(t, rec)
	require.True(t, e.Success)

	var data struct {
		Token string `json:"token"`
		User  struct {
			ID    uint   `json:"id"`
			Email string `json:"email"`
			Role  string `json:"role"`
		} `json:"user"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &data))
	require.NotEmpty(t, data.Token)
	require.Equal(t, "alice@test.com", data.User.Email)
	require.Equal(t, "user", data.User.Role)

	// Password phải KHÔNG xuất hiện trong response.
	require.NotContains(t, rec.Body.String(), "secret123")
	require.NotContains(t, rec.Body.String(), `"password"`)
}

func TestRegister_DuplicateEmail(t *testing.T) {
	resetDB(t)
	createUser(t, "dup@test.com", "x", "user")

	rec := doJSON("POST", "/api/auth/register", gin.H{
		"email":    "dup@test.com",
		"password": "secret123",
		"name":     "Bob",
	}, "")
	require.Equal(t, http.StatusConflict, rec.Code, "body=%s", rec.Body.String())
}

func TestRegister_InvalidEmail(t *testing.T) {
	resetDB(t)
	rec := doJSON("POST", "/api/auth/register", gin.H{
		"email":    "not-an-email",
		"password": "secret123",
		"name":     "X",
	}, "")
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code)
}

func TestRegister_PasswordTooShort(t *testing.T) {
	resetDB(t)
	rec := doJSON("POST", "/api/auth/register", gin.H{
		"email":    "x@test.com",
		"password": "abc",
		"name":     "X",
	}, "")
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code)
}

func TestLogin_Success(t *testing.T) {
	resetDB(t)
	createUser(t, "login@test.com", "secret123", "user")

	rec := doJSON("POST", "/api/auth/login", gin.H{
		"email":    "login@test.com",
		"password": "secret123",
	}, "")
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())

	e := parseEnvelope(t, rec)
	var data struct {
		Token string `json:"token"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &data))
	require.NotEmpty(t, data.Token)
}

func TestLogin_WrongPassword(t *testing.T) {
	resetDB(t)
	createUser(t, "wrong@test.com", "secret123", "user")

	rec := doJSON("POST", "/api/auth/login", gin.H{
		"email":    "wrong@test.com",
		"password": "WRONG",
	}, "")
	require.Equal(t, http.StatusUnauthorized, rec.Code)
}

func TestLogin_UserNotExists(t *testing.T) {
	resetDB(t)
	rec := doJSON("POST", "/api/auth/login", gin.H{
		"email":    "ghost@test.com",
		"password": "anything",
	}, "")
	require.Equal(t, http.StatusUnauthorized, rec.Code)
}

func TestLogout_WithoutToken(t *testing.T) {
	resetDB(t)
	rec := doJSON("POST", "/api/auth/logout", nil, "")
	require.Equal(t, http.StatusUnauthorized, rec.Code)
}

func TestLogout_WithToken(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "out@test.com", "secret123", "user")

	rec := doJSON("POST", "/api/auth/logout", nil, tok)
	require.Equal(t, http.StatusOK, rec.Code)
}
