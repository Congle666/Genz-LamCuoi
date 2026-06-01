package tests

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

func TestReviews_Create_Success(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "rev@test.com", "p", "user")
	sid := createService(t, "Hoa", 500000, "x")

	rec := doJSON("POST", "/api/services/"+strconv.Itoa(int(sid))+"/reviews", gin.H{
		"rating":  5,
		"comment": "tuyet voi",
	}, tok)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())
}

func TestReviews_Create_InvalidRating_422(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	sid := createService(t, "S", 100, "x")

	rec := doJSON("POST", "/api/services/"+strconv.Itoa(int(sid))+"/reviews", gin.H{
		"rating": 6,
	}, tok)
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code)

	rec = doJSON("POST", "/api/services/"+strconv.Itoa(int(sid))+"/reviews", gin.H{
		"rating": 0,
	}, tok)
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code)
}

func TestReviews_Create_NonExistingService_404(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")

	rec := doJSON("POST", "/api/services/999/reviews", gin.H{"rating": 5}, tok)
	require.Equal(t, http.StatusNotFound, rec.Code)
}

func TestReviews_Upsert_SecondPostUpdates(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	sid := createService(t, "S", 100, "x")
	path := "/api/services/" + strconv.Itoa(int(sid)) + "/reviews"

	rec := doJSON("POST", path, gin.H{"rating": 5, "comment": "great"}, tok)
	require.Equal(t, http.StatusCreated, rec.Code)

	rec = doJSON("POST", path, gin.H{"rating": 2, "comment": "changed mind"}, tok)
	require.Equal(t, http.StatusCreated, rec.Code)

	var count int64
	testDB.Model(&models.Review{}).Count(&count)
	require.EqualValues(t, 1, count, "upsert must not duplicate row")

	// Verify rating updated.
	var r models.Review
	require.NoError(t, testDB.First(&r).Error)
	require.Equal(t, 2, r.Rating)
	require.Equal(t, "changed mind", r.Comment)
}

func TestReviews_List_Public_NoAuth(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	sid := createService(t, "S", 100, "x")
	doJSON("POST", "/api/services/"+strconv.Itoa(int(sid))+"/reviews",
		gin.H{"rating": 5, "comment": "x"}, tok)

	rec := doJSON("GET", "/api/services/"+strconv.Itoa(int(sid))+"/reviews", nil, "")
	require.Equal(t, http.StatusOK, rec.Code)
}

func TestReviews_List_NoEmailLeak(t *testing.T) {
	resetDB(t)
	// Tạo user qua DB trực tiếp với name khác email, để xác minh API không leak email.
	u := models.User{
		Email:    "leakcheck@test.com",
		Password: "p",
		Name:     "Public Display Name",
		Phone:    "0901999888",
		Address:  "Secret Address",
		Role:     "user",
	}
	require.NoError(t, testDB.Create(&u).Error)
	tok, err := utils.GenerateToken(testCfg, u.ID, u.Email, u.Role)
	require.NoError(t, err)

	sid := createService(t, "S", 100, "x")
	doJSON("POST", "/api/services/"+strconv.Itoa(int(sid))+"/reviews",
		gin.H{"rating": 5, "comment": "x"}, tok)

	rec := doJSON("GET", "/api/services/"+strconv.Itoa(int(sid))+"/reviews", nil, "")
	require.Equal(t, http.StatusOK, rec.Code)
	body := rec.Body.String()
	require.False(t, strings.Contains(body, "leakcheck@test.com"), "email must not leak in public review list")
	require.False(t, strings.Contains(body, "Secret Address"))
	require.False(t, strings.Contains(body, "0901999888"))
	require.False(t, strings.Contains(body, `"password"`))
	require.True(t, strings.Contains(body, "Public Display Name"), "user_name nên hiển thị được")
}

func TestReviews_List_SortHighest(t *testing.T) {
	resetDB(t)
	_, tokA := createUser(t, "a@test.com", "p", "user")
	_, tokB := createUser(t, "b@test.com", "p", "user")
	_, tokC := createUser(t, "c@test.com", "p", "user")
	sid := createService(t, "S", 100, "x")
	path := "/api/services/" + strconv.Itoa(int(sid)) + "/reviews"

	doJSON("POST", path, gin.H{"rating": 2}, tokA)
	doJSON("POST", path, gin.H{"rating": 5}, tokB)
	doJSON("POST", path, gin.H{"rating": 3}, tokC)

	rec := doJSON("GET", "/api/services/"+strconv.Itoa(int(sid))+"/reviews?sort=highest", nil, "")
	e := parseEnvelope(t, rec)
	var items []struct {
		Rating int `json:"rating"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &items))
	require.Len(t, items, 3)
	require.Equal(t, 5, items[0].Rating)
	require.Equal(t, 3, items[1].Rating)
	require.Equal(t, 2, items[2].Rating)
}

func TestReviews_TwoUsers_TwoRows(t *testing.T) {
	resetDB(t)
	_, tokA := createUser(t, "a@test.com", "p", "user")
	_, tokB := createUser(t, "b@test.com", "p", "user")
	sid := createService(t, "S", 100, "x")
	path := "/api/services/" + strconv.Itoa(int(sid)) + "/reviews"

	doJSON("POST", path, gin.H{"rating": 5}, tokA)
	doJSON("POST", path, gin.H{"rating": 3}, tokB)

	var count int64
	testDB.Model(&models.Review{}).Count(&count)
	require.EqualValues(t, 2, count)
}
