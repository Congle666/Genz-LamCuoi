package tests

import (
	"encoding/json"
	"net/http"
	"strconv"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"
)

func TestServices_List_Public(t *testing.T) {
	resetDB(t)
	createService(t, "Hoa cuoi", 500000, "flowers")
	createService(t, "Quay tiec", 2000000, "catering")

	rec := doJSON("GET", "/api/services", nil, "")
	require.Equal(t, http.StatusOK, rec.Code)

	e := parseEnvelope(t, rec)
	require.NotNil(t, e.Meta)
	require.EqualValues(t, 2, e.Meta.Total)
	require.Equal(t, 1, e.Meta.TotalPages)
}

func TestServices_Get_NotFound(t *testing.T) {
	resetDB(t)
	rec := doJSON("GET", "/api/services/999", nil, "")
	require.Equal(t, http.StatusNotFound, rec.Code)
}

func TestServices_Create_RequiresAdmin(t *testing.T) {
	resetDB(t)
	_, userTok := createUser(t, "user@test.com", "p", "user")

	rec := doJSON("POST", "/api/services", gin.H{
		"name":     "Decor",
		"price":    100000,
		"category": "decor",
	}, userTok)
	require.Equal(t, http.StatusForbidden, rec.Code)
}

func TestServices_Create_Admin_Success(t *testing.T) {
	resetDB(t)
	_, adminTok := createUser(t, "admin@test.com", "p", "admin")

	rec := doJSON("POST", "/api/services", gin.H{
		"name":     "Decor",
		"price":    100000,
		"category": "decor",
		"provider": "ABC Co",
	}, adminTok)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())
}

func TestServices_Create_ValidationFail(t *testing.T) {
	resetDB(t)
	_, adminTok := createUser(t, "admin@test.com", "p", "admin")

	rec := doJSON("POST", "/api/services", gin.H{}, adminTok)
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code)
}

func TestServices_Update_Admin(t *testing.T) {
	resetDB(t)
	_, adminTok := createUser(t, "admin@test.com", "p", "admin")
	sid := createService(t, "Old", 100, "x")

	rec := doJSON("PUT", "/api/services/"+strconv.Itoa(int(sid)), gin.H{
		"name":     "New Name",
		"price":    200,
		"category": "y",
	}, adminTok)
	require.Equal(t, http.StatusOK, rec.Code)
}

func TestServices_Delete_Admin(t *testing.T) {
	resetDB(t)
	_, adminTok := createUser(t, "admin@test.com", "p", "admin")
	sid := createService(t, "ToDelete", 100, "x")

	rec := doJSON("DELETE", "/api/services/"+strconv.Itoa(int(sid)), nil, adminTok)
	require.Equal(t, http.StatusOK, rec.Code)

	rec = doJSON("GET", "/api/services/"+strconv.Itoa(int(sid)), nil, "")
	require.Equal(t, http.StatusNotFound, rec.Code)
}

func TestServices_Delete_NotFound(t *testing.T) {
	resetDB(t)
	_, adminTok := createUser(t, "admin@test.com", "p", "admin")

	rec := doJSON("DELETE", "/api/services/999", nil, adminTok)
	require.Equal(t, http.StatusNotFound, rec.Code)
}

func TestServices_Filter_ByCategory(t *testing.T) {
	resetDB(t)
	createService(t, "A flowers", 100, "flowers")
	createService(t, "B catering", 200, "catering")
	createService(t, "C flowers", 300, "flowers")

	rec := doJSON("GET", "/api/services?category=flowers", nil, "")
	require.Equal(t, http.StatusOK, rec.Code)

	e := parseEnvelope(t, rec)
	require.EqualValues(t, 2, e.Meta.Total)
}

func TestServices_Filter_PriceRange(t *testing.T) {
	resetDB(t)
	createService(t, "Cheap", 100, "x")
	createService(t, "Mid", 500, "x")
	createService(t, "Expensive", 2000, "x")

	rec := doJSON("GET", "/api/services?min_price=200&max_price=1000", nil, "")
	require.Equal(t, http.StatusOK, rec.Code)
	e := parseEnvelope(t, rec)
	require.EqualValues(t, 1, e.Meta.Total)
}

func TestServices_Sort_PriceAsc(t *testing.T) {
	resetDB(t)
	createService(t, "B", 500, "x")
	createService(t, "A", 100, "x")
	createService(t, "C", 300, "x")

	rec := doJSON("GET", "/api/services?sort=price_asc", nil, "")
	require.Equal(t, http.StatusOK, rec.Code)

	e := parseEnvelope(t, rec)
	var items []struct {
		Price float64 `json:"price"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &items))
	require.Len(t, items, 3)
	require.Equal(t, 100.0, items[0].Price)
	require.Equal(t, 300.0, items[1].Price)
	require.Equal(t, 500.0, items[2].Price)
}

func TestServices_Pagination(t *testing.T) {
	resetDB(t)
	for i := 0; i < 15; i++ {
		createService(t, "S"+strconv.Itoa(i), float64(100*i+100), "x")
	}

	rec := doJSON("GET", "/api/services?page=2&limit=5", nil, "")
	require.Equal(t, http.StatusOK, rec.Code)
	e := parseEnvelope(t, rec)
	require.EqualValues(t, 15, e.Meta.Total)
	require.Equal(t, 5, e.Meta.Limit)
	require.Equal(t, 2, e.Meta.Page)
	require.Equal(t, 3, e.Meta.TotalPages)
}

func TestServices_Search_Keyword(t *testing.T) {
	resetDB(t)
	createService(t, "Hoa hong", 100, "flowers")
	createService(t, "Hoa cuc", 200, "flowers")
	createService(t, "Banh kem", 300, "cake")

	rec := doJSON("GET", "/api/services?q=hoa", nil, "")
	require.Equal(t, http.StatusOK, rec.Code)
	e := parseEnvelope(t, rec)
	require.EqualValues(t, 2, e.Meta.Total)
}
