# Phase 01 — Backend

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** 🟡 todo

## Requirements
1. **Upload**: `POST /api/admin/uploads` (AdminOnly), multipart field `file`. Validate: size ≤5MB; content-type ảnh (jpeg/png/webp/gif qua http.DetectContentType). Lưu `./uploads/<randhex>.<ext>`. Trả `{url:"/api/uploads/<name>"}`.
2. **Static**: `api.Static("/uploads", "./uploads")` (public xem ảnh). Tạo thư mục lúc start.
3. **DTO**: bỏ ràng buộc `url` ở `image_url` (cho phép path `/api/uploads/...`), giữ `max=500`.
4. **WS Broadcast**: thêm `(*Hub) Broadcast(msg)` gửi mọi client. Service Create/Update/Delete → `ws.Default.Broadcast({type:"service_changed"})`.

## Architecture
- handlers/upload.go: UploadHandler{Dir, PublicPrefix}; Upload(c) dùng c.SaveUploadedFile sau khi detect type; randhex crypto/rand.
- ws/hub.go: Broadcast (RLock loop tất cả client).
- service.go: broadcast sau create/update/delete (helper serviceChanged()).
- main.go: os.MkdirAll("uploads"). routes: static + admin upload route. .gitignore: /uploads.

## Related code files
- internal/handlers/{upload.go(new),service.go}, internal/ws/hub.go, internal/dto/service.go, internal/routes/routes.go, cmd/api/main.go, .gitignore

## Implementation Steps
1. ws Broadcast.
2. upload.go handler.
3. DTO relax.
4. service.go broadcast.
5. routes (static + upload) + main mkdir + gitignore.
6. go build.

## Todo
- [ ] ws Broadcast
- [ ] upload handler + route + static
- [ ] DTO relax + service broadcast
- [ ] build

## Success Criteria
- Upload ảnh hợp lệ → 201 {url}; non-image/too-big → 422; staff → 403. Serve /api/uploads OK. Create/update/delete broadcast.

## Security
- Upload AdminOnly. Validate type (chống upload file lạ) + giới hạn size. Tên file random (chống đoán/đè). Serve tĩnh read-only.

## Next → phase-02-frontend.md
