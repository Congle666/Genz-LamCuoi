package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"

	"github.com/genz/lamcuoi/internal/utils"
)

const maxUploadBytes = 5 << 20 // 5MB

// UploadHandler nhận ảnh upload từ máy (admin), lưu local, trả URL public.
type UploadHandler struct {
	Dir          string // thư mục lưu (vd ./uploads)
	PublicPrefix string // tiền tố URL trả về (vd /api/uploads)
}

func NewUploadHandler(dir, publicPrefix string) *UploadHandler {
	_ = os.MkdirAll(dir, 0o755)
	return &UploadHandler{Dir: dir, PublicPrefix: publicPrefix}
}

// imageExt map content-type ảnh → đuôi file; ok=false nếu không phải ảnh hỗ trợ.
func imageExt(contentType string) (string, bool) {
	switch contentType {
	case "image/jpeg":
		return ".jpg", true
	case "image/png":
		return ".png", true
	case "image/webp":
		return ".webp", true
	case "image/gif":
		return ".gif", true
	default:
		return "", false
	}
}

// POST /api/admin/uploads — field "file". Trả {url}.
func (h *UploadHandler) Upload(c *gin.Context) {
	fileHeader, err := c.FormFile("file")
	if err != nil {
		utils.ValidationError(c, "thiếu file ảnh (field 'file')")
		return
	}
	if fileHeader.Size > maxUploadBytes {
		utils.ValidationError(c, "ảnh tối đa 5MB")
		return
	}

	// Đọc 512 byte đầu để nhận diện loại file thực (không tin đuôi/Content-Type client).
	f, err := fileHeader.Open()
	if err != nil {
		utils.InternalError(c, "không đọc được file")
		return
	}
	head := make([]byte, 512)
	n, _ := f.Read(head)
	_ = f.Close()
	ext, ok := imageExt(http.DetectContentType(head[:n]))
	if !ok {
		utils.ValidationError(c, "chỉ chấp nhận ảnh JPG/PNG/WEBP/GIF")
		return
	}

	name, err := randomName()
	if err != nil {
		utils.InternalError(c, "không tạo được tên file")
		return
	}
	name += ext
	if err := c.SaveUploadedFile(fileHeader, filepath.Join(h.Dir, name)); err != nil {
		utils.InternalError(c, "lưu file thất bại")
		return
	}

	utils.Created(c, gin.H{"url": h.PublicPrefix + "/" + name})
}

// GET /api/uploads/:name — serve 1 file ảnh (chống directory listing + path traversal + nosniff).
func (h *UploadHandler) Serve(c *gin.Context) {
	name := c.Param("name")
	if name == "" || strings.ContainsAny(name, "/\\") || strings.Contains(name, "..") {
		c.Status(http.StatusNotFound)
		return
	}
	c.Header("X-Content-Type-Options", "nosniff")
	c.File(filepath.Join(h.Dir, name))
}

func randomName() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}
