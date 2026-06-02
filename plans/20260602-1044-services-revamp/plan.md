# Dịch vụ: UI rõ ràng + upload ảnh + realtime WebSocket

**Created:** 2026-06-02 10:44 · **Status:** 🟡 In progress

## Mục tiêu
1. **UI**: bảng dịch vụ thêm **thumbnail** + **badge danh mục có màu** (mỗi danh mục 1 màu) + giãn dòng → đỡ rối, dễ phân biệt.
2. **Upload ảnh từ máy**: bỏ ô URL, dùng upload file (lưu local, serve `/api/uploads/...`). Ảnh URL cũ vẫn hiển thị.
3. **WebSocket realtime**: thêm/sửa/xoá dịch vụ → broadcast → mọi tab admin tự cập nhật, không reload.

## Quyết định đã chốt
- Layout: bảng + thumbnail + category badge màu (không phải card grid).
- Ảnh: chỉ upload (preview), không nhập URL. DTO bỏ ràng buộc `url` cho image_url.
- WS: reuse ws.Default + thêm `Broadcast`; FE nghe trong NotificationBell (đã có socket) → invalidate services.

## Nguyên tắc
- Lưu ảnh local `./uploads` (gitignore), serve tĩnh `/api/uploads` (qua vite proxy /api). Validate type ảnh + ≤5MB. DRY: reuse ws hub.

## Phases
| # | Phase | Status | File |
|---|-------|--------|------|
| 01 | Backend — upload endpoint + static + DTO relax + ws Broadcast | 🟡 todo | [phase-01-backend.md](phase-01-backend.md) |
| 02 | Frontend — UI bảng (thumb+badge màu) + upload form + WS handle | ⚪ todo | [phase-02-frontend.md](phase-02-frontend.md) |
| 03 | Tests — upload (valid/invalid/authz) + ws service broadcast + tsc | ⚪ todo | [phase-03-testing.md](phase-03-testing.md) |

## Success Criteria
- Upload ảnh từ máy → preview + lưu được, dịch vụ hiển thị ảnh. Bảng có thumbnail + danh mục màu phân biệt.
- Thêm/sửa/xoá dịch vụ → tab admin khác tự cập nhật tức thì (WS). Tests pass, build/tsc sạch.
