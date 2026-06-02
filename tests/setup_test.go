package tests

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/stretchr/testify/require"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/config"
	"github.com/genz/lamcuoi/internal/middleware"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/routes"
	"github.com/genz/lamcuoi/internal/utils"
)

var (
	testDB     *gorm.DB
	testRouter *gin.Engine
	testCfg    *config.Config
)

func TestMain(m *testing.M) {
	// Try to load .env.test từ project root.
	_, thisFile, _, _ := runtime.Caller(0)
	projectRoot := filepath.Dir(filepath.Dir(thisFile))
	_ = godotenv.Load(filepath.Join(projectRoot, ".env.test"))

	// Default fallbacks nếu .env.test miss biến.
	ensureEnv("APP_ENV", "test")
	ensureEnv("APP_PORT", "0")
	ensureEnv("DB_HOST", "localhost")
	ensureEnv("DB_PORT", "3306")
	ensureEnv("DB_USER", "root")
	ensureEnv("DB_NAME", "genz_lamcuoi_test")
	ensureEnv("JWT_SECRET", "test-secret-key-do-not-use-in-prod-32-chars-padding")
	ensureEnv("JWT_EXPIRY_HOURS", "24")
	ensureEnv("CORS_ALLOW_ORIGINS", "*")
	ensureEnv("GOOGLE_CLIENT_ID", "test-client.apps.googleusercontent.com")

	cfg, err := config.Load()
	if err != nil {
		fmt.Fprintf(os.Stderr, "[testmain] config.Load failed: %v\n", err)
		os.Exit(1)
	}

	// Safety guard: refuse to wipe a non-test DB.
	if !strings.Contains(cfg.DBName, "_test") {
		fmt.Fprintf(os.Stderr, "[testmain] refusing to run tests against DB %q\n", cfg.DBName)
		os.Exit(1)
	}

	db, err := config.NewDB(cfg)
	if err != nil {
		fmt.Fprintf(os.Stderr, "[testmain] db connect failed: %v\n", err)
		os.Exit(1)
	}
	if err := models.AutoMigrate(db); err != nil {
		fmt.Fprintf(os.Stderr, "[testmain] migrate failed: %v\n", err)
		os.Exit(1)
	}

	testCfg = cfg
	testDB = db

	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(middleware.CORS(cfg))
	routes.Register(r, db, cfg)
	testRouter = r

	os.Exit(m.Run())
}

func ensureEnv(key, fallback string) {
	if v, ok := os.LookupEnv(key); !ok || v == "" {
		_ = os.Setenv(key, fallback)
	}
}

// resetDB xoá data trong tất cả bảng theo thứ tự reverse FK.
func resetDB(t *testing.T) {
	t.Helper()
	tables := []string{
		"notifications", "payouts", "staff_invite_redemptions", "staff_invites", "expense_notes", "timesheets", "staff_profiles", "teams",
		"favorites", "reviews", "project_services", "projects", "services", "users",
	}
	for _, tbl := range tables {
		require.NoError(t, testDB.Exec("DELETE FROM "+tbl).Error)
		require.NoError(t, testDB.Exec("ALTER TABLE "+tbl+" AUTO_INCREMENT = 1").Error)
	}
}

// doJSON gọi HTTP request qua httptest và trả về response recorder.
func doJSON(method, path string, body interface{}, token string) *httptest.ResponseRecorder {
	var buf bytes.Buffer
	if body != nil {
		_ = json.NewEncoder(&buf).Encode(body)
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	testRouter.ServeHTTP(rec, req)
	return rec
}

func decode(t *testing.T, rec *httptest.ResponseRecorder, out interface{}) {
	t.Helper()
	require.NoError(t, json.Unmarshal(rec.Body.Bytes(), out), "body=%s", rec.Body.String())
}

// createUser tạo user trực tiếp qua DB (bypass register endpoint) và trả về (id, jwt token).
func createUser(t *testing.T, email, password, role string) (uint, string) {
	t.Helper()
	u := models.User{
		Email:    strings.ToLower(email),
		Password: password,
		Name:     "Test " + email,
		Role:     role,
	}
	require.NoError(t, testDB.Create(&u).Error)
	tok, err := utils.GenerateToken(testCfg, u.ID, u.Email, u.Role)
	require.NoError(t, err)
	return u.ID, tok
}

// createService tạo service trực tiếp qua DB và trả về id.
func createService(t *testing.T, name string, price float64, category string) uint {
	t.Helper()
	s := models.Service{
		Name:     name,
		Price:    price,
		Category: category,
		Provider: "Test Provider",
	}
	require.NoError(t, testDB.Create(&s).Error)
	return s.ID
}

type envelope struct {
	Success bool            `json:"success"`
	Message string          `json:"message"`
	Data    json.RawMessage `json:"data"`
	Error   string          `json:"error"`
	Meta    *struct {
		Page       int   `json:"page"`
		Limit      int   `json:"limit"`
		Total      int64 `json:"total"`
		TotalPages int   `json:"total_pages"`
	} `json:"meta"`
}

func parseEnvelope(t *testing.T, rec *httptest.ResponseRecorder) envelope {
	t.Helper()
	var e envelope
	require.NoError(t, json.Unmarshal(rec.Body.Bytes(), &e), "body=%s", rec.Body.String())
	return e
}
