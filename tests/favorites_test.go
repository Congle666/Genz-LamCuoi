package tests

import (
	"encoding/json"
	"net/http"
	"strconv"
	"testing"

	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
)

func TestFavorites_Add_Success(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	sid := createService(t, "Hoa", 500000, "flowers")

	rec := doJSON("POST", "/api/favorites/"+strconv.Itoa(int(sid)), nil, tok)
	require.Equal(t, http.StatusCreated, rec.Code)
}

func TestFavorites_Add_NonExistingService_404(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")

	rec := doJSON("POST", "/api/favorites/999", nil, tok)
	require.Equal(t, http.StatusNotFound, rec.Code)
}

func TestFavorites_Add_Idempotent(t *testing.T) {
	resetDB(t)
	uid, tok := createUser(t, "a@test.com", "p", "user")
	sid := createService(t, "Hoa", 500000, "flowers")

	for i := 0; i < 3; i++ {
		rec := doJSON("POST", "/api/favorites/"+strconv.Itoa(int(sid)), nil, tok)
		require.Equal(t, http.StatusCreated, rec.Code)
	}

	var count int64
	testDB.Model(&models.Favorite{}).
		Where("user_id = ? AND service_id = ?", uid, sid).
		Count(&count)
	require.EqualValues(t, 1, count, "favorite must be unique per (user, service)")
}

func TestFavorites_List_OnlyOwn(t *testing.T) {
	resetDB(t)
	_, tokA := createUser(t, "a@test.com", "p", "user")
	_, tokB := createUser(t, "b@test.com", "p", "user")
	s1 := createService(t, "S1", 100, "x")
	s2 := createService(t, "S2", 200, "x")

	doJSON("POST", "/api/favorites/"+strconv.Itoa(int(s1)), nil, tokA)
	doJSON("POST", "/api/favorites/"+strconv.Itoa(int(s2)), nil, tokA)
	doJSON("POST", "/api/favorites/"+strconv.Itoa(int(s1)), nil, tokB)

	rec := doJSON("GET", "/api/favorites", nil, tokA)
	require.Equal(t, http.StatusOK, rec.Code)
	e := parseEnvelope(t, rec)
	var items []interface{}
	require.NoError(t, json.Unmarshal(e.Data, &items))
	require.Len(t, items, 2)

	rec = doJSON("GET", "/api/favorites", nil, tokB)
	e = parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &items))
	require.Len(t, items, 1)
}

func TestFavorites_Remove_Success(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	sid := createService(t, "Hoa", 500000, "flowers")

	doJSON("POST", "/api/favorites/"+strconv.Itoa(int(sid)), nil, tok)

	rec := doJSON("DELETE", "/api/favorites/"+strconv.Itoa(int(sid)), nil, tok)
	require.Equal(t, http.StatusOK, rec.Code)

	rec = doJSON("DELETE", "/api/favorites/"+strconv.Itoa(int(sid)), nil, tok)
	require.Equal(t, http.StatusNotFound, rec.Code, "second delete should 404")
}

func TestFavorites_NoAuth_401(t *testing.T) {
	resetDB(t)
	rec := doJSON("GET", "/api/favorites", nil, "")
	require.Equal(t, http.StatusUnauthorized, rec.Code)
}
