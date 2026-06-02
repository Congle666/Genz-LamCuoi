package tests

import (
	"bytes"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
)

func pngBytes() []byte {
	// Chữ ký PNG (http.DetectContentType nhận diện image/png) + padding.
	sig := []byte{0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}
	return append(sig, make([]byte, 64)...)
}

func doUpload(t *testing.T, token, filename string, content []byte) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	w := multipart.NewWriter(&buf)
	fw, err := w.CreateFormFile("file", filename)
	require.NoError(t, err)
	_, err = fw.Write(content)
	require.NoError(t, err)
	require.NoError(t, w.Close())

	req := httptest.NewRequest("POST", "/api/admin/uploads", &buf)
	req.Header.Set("Content-Type", w.FormDataContentType())
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	testRouter.ServeHTTP(rec, req)
	return rec
}

func TestUploadImageValidAndServe(t *testing.T) {
	resetDB(t)
	_, adminTok := createUser(t, "upadmin@test.com", "secret123", models.RoleAdmin)

	png := pngBytes()
	rec := doUpload(t, adminTok, "pic.png", png)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())

	var resp struct {
		URL string `json:"url"`
	}
	e := parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &resp))
	require.True(t, strings.HasPrefix(resp.URL, "/api/uploads/"), "url=%s", resp.URL)
	require.True(t, strings.HasSuffix(resp.URL, ".png"))

	name := strings.TrimPrefix(resp.URL, "/api/uploads/")
	path := filepath.Join("uploads", name)
	defer os.Remove(path)
	_, err := os.Stat(path)
	require.NoError(t, err, "file phải tồn tại trên đĩa")

	// Serve lại ảnh.
	greq := httptest.NewRequest("GET", resp.URL, nil)
	grec := httptest.NewRecorder()
	testRouter.ServeHTTP(grec, greq)
	require.Equal(t, http.StatusOK, grec.Code)
	require.Equal(t, len(png), grec.Body.Len())
}

func TestUploadRejectsNonImage(t *testing.T) {
	resetDB(t)
	_, adminTok := createUser(t, "upadmin2@test.com", "secret123", models.RoleAdmin)

	rec := doUpload(t, adminTok, "note.txt", []byte("day la van ban thuong khong phai anh"))
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code, "body=%s", rec.Body.String())
}

func TestUploadForbiddenForStaff(t *testing.T) {
	resetDB(t)
	_, staffTok := createUser(t, "upstaff@test.com", "secret123", models.RoleStaff)

	rec := doUpload(t, staffTok, "pic.png", pngBytes())
	require.Equal(t, http.StatusForbidden, rec.Code, "body=%s", rec.Body.String())
}
