package tests

import (
	"encoding/json"
	"net/http"
	"strconv"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
)

func createProject(t *testing.T, tok, name string) uint {
	t.Helper()
	rec := doJSON("POST", "/api/projects", gin.H{"project_name": name}, tok)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())
	e := parseEnvelope(t, rec)
	var p struct {
		ID uint `json:"id"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &p))
	return p.ID
}

func TestProjects_Create_Success(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")

	rec := doJSON("POST", "/api/projects", gin.H{
		"project_name": "Dam cuoi Test",
		"location":     "Hanoi",
		"budget":       50000000,
	}, tok)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())
}

func TestProjects_List_ScopedToUser(t *testing.T) {
	resetDB(t)
	_, tokA := createUser(t, "a@test.com", "p", "user")
	_, tokB := createUser(t, "b@test.com", "p", "user")
	createProject(t, tokA, "Project A")
	createProject(t, tokA, "Project A2")
	createProject(t, tokB, "Project B")

	rec := doJSON("GET", "/api/projects", nil, tokA)
	require.Equal(t, http.StatusOK, rec.Code)
	e := parseEnvelope(t, rec)
	require.EqualValues(t, 2, e.Meta.Total)

	rec = doJSON("GET", "/api/projects", nil, tokB)
	e = parseEnvelope(t, rec)
	require.EqualValues(t, 1, e.Meta.Total)
}

func TestProjects_Get_CrossUser_Returns404(t *testing.T) {
	resetDB(t)
	_, tokA := createUser(t, "a@test.com", "p", "user")
	_, tokB := createUser(t, "b@test.com", "p", "user")
	pid := createProject(t, tokA, "Project A")

	rec := doJSON("GET", "/api/projects/"+strconv.Itoa(int(pid)), nil, tokB)
	require.Equal(t, http.StatusNotFound, rec.Code, "must be 404 not 403 to avoid info disclosure")
}

func TestProjects_Update_CrossUser_404(t *testing.T) {
	resetDB(t)
	_, tokA := createUser(t, "a@test.com", "p", "user")
	_, tokB := createUser(t, "b@test.com", "p", "user")
	pid := createProject(t, tokA, "Project A")

	rec := doJSON("PUT", "/api/projects/"+strconv.Itoa(int(pid)), gin.H{
		"project_name": "Hijacked",
	}, tokB)
	require.Equal(t, http.StatusNotFound, rec.Code)
}

func TestProjects_Delete_CrossUser_404(t *testing.T) {
	resetDB(t)
	_, tokA := createUser(t, "a@test.com", "p", "user")
	_, tokB := createUser(t, "b@test.com", "p", "user")
	pid := createProject(t, tokA, "Project A")

	rec := doJSON("DELETE", "/api/projects/"+strconv.Itoa(int(pid)), nil, tokB)
	require.Equal(t, http.StatusNotFound, rec.Code)
}

func TestProjects_AddService_ComputesTotalPrice(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	sid := createService(t, "Hoa", 500000, "flowers")
	pid := createProject(t, tok, "Wedding")

	rec := doJSON("POST", "/api/projects/"+strconv.Itoa(int(pid))+"/services", gin.H{
		"service_id": sid,
		"quantity":   3,
	}, tok)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())

	e := parseEnvelope(t, rec)
	var ps struct {
		Quantity   int     `json:"quantity"`
		TotalPrice float64 `json:"total_price"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &ps))
	require.Equal(t, 3, ps.Quantity)
	require.Equal(t, 1500000.0, ps.TotalPrice)

	rec = doJSON("GET", "/api/projects/"+strconv.Itoa(int(pid)), nil, tok)
	require.Equal(t, http.StatusOK, rec.Code)
	e = parseEnvelope(t, rec)
	var detail struct {
		TotalCost float64 `json:"total_cost"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &detail))
	require.Equal(t, 1500000.0, detail.TotalCost)
}

func TestProjects_AddService_NonExisting_404(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	pid := createProject(t, tok, "Wedding")

	rec := doJSON("POST", "/api/projects/"+strconv.Itoa(int(pid))+"/services", gin.H{
		"service_id": 999,
		"quantity":   1,
	}, tok)
	require.Equal(t, http.StatusNotFound, rec.Code)
}

func TestProjects_RemoveService_RecomputesTotalCost(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	s1 := createService(t, "S1", 100000, "x")
	s2 := createService(t, "S2", 200000, "x")
	pid := createProject(t, tok, "Wedding")

	doJSON("POST", "/api/projects/"+strconv.Itoa(int(pid))+"/services",
		gin.H{"service_id": s1, "quantity": 1}, tok)
	doJSON("POST", "/api/projects/"+strconv.Itoa(int(pid))+"/services",
		gin.H{"service_id": s2, "quantity": 1}, tok)

	rec := doJSON("DELETE",
		"/api/projects/"+strconv.Itoa(int(pid))+"/services/"+strconv.Itoa(int(s1)),
		nil, tok)
	require.Equal(t, http.StatusOK, rec.Code)

	rec = doJSON("GET", "/api/projects/"+strconv.Itoa(int(pid)), nil, tok)
	e := parseEnvelope(t, rec)
	var detail struct {
		TotalCost float64 `json:"total_cost"`
	}
	require.NoError(t, json.Unmarshal(e.Data, &detail))
	require.Equal(t, 200000.0, detail.TotalCost)
}

func TestProjects_Delete_CascadesProjectServices(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")
	sid := createService(t, "Hoa", 100000, "x")
	pid := createProject(t, tok, "Wedding")

	doJSON("POST", "/api/projects/"+strconv.Itoa(int(pid))+"/services",
		gin.H{"service_id": sid, "quantity": 1}, tok)

	rec := doJSON("DELETE", "/api/projects/"+strconv.Itoa(int(pid)), nil, tok)
	require.Equal(t, http.StatusOK, rec.Code)

	var count int64
	testDB.Model(&models.ProjectService{}).Where("project_id = ?", pid).Count(&count)
	require.EqualValues(t, 0, count, "project_services should cascade delete")
}

func TestProjects_StatusEnum_Invalid422(t *testing.T) {
	resetDB(t)
	_, tok := createUser(t, "a@test.com", "p", "user")

	rec := doJSON("POST", "/api/projects", gin.H{
		"project_name": "X",
		"status":       "not-a-valid-status",
	}, tok)
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code)
}
